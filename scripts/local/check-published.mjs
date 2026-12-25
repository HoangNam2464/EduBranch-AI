import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const usage = `node scripts/local/check-published.mjs --container NAME (--course-code CODE | --course-id UUID)
  [--db-user USER] [--database NAME]
Checks one class in a read-only transaction. Use --course-id when multiple classes share a code.
Database defaults: edubranch / edubranch_ai.`;

function options() {
  let parsed;
  try {
    parsed = parseArgs({
      tokens: true,
      options: {
        container: { type: "string" },
        "course-code": { type: "string" },
        "course-id": { type: "string" },
        "db-user": { type: "string", default: "edubranch" },
        database: { type: "string", default: "edubranch_ai" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch {
    throw new Error(usage);
  }
  const { values: args, tokens } = parsed;
  if (args.help) return null;
  const names = tokens.filter(token => token.kind === "option").map(token => token.name);
  const code = args["course-code"]?.replace(/\s+/g, "").toUpperCase();
  const id = args["course-id"];
  if (new Set(names).size !== names.length ||
      !/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(args.container ?? "") ||
      ![args["db-user"], args.database].every(name => /^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(name)) ||
      (code === undefined) === (id === undefined) ||
      (code !== undefined && !/^[A-Z0-9][A-Z0-9._-]{0,31}$/.test(code)) ||
      (id !== undefined && !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id))) {
    throw new Error(usage);
  }
  return { container: args.container, user: args["db-user"], database: args.database, code, id };
}

const sql = `
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
WITH selected AS (
  SELECT id FROM courses
  WHERE CASE WHEN :'course_id' <> '' THEN id = NULLIF(:'course_id', '')::uuid
             ELSE upper(regexp_replace(course_code, '[[:space:]]+', '', 'g')) = :'course_code' END
)
SELECT json_build_object('matches', (SELECT count(*) FROM selected), 'cases', json_agg(t)) FROM (
  SELECT c.title, c.learning_mode AS mode, c.root_node_id AS root, c.problem_text AS problem,
    (SELECT json_agg(json_build_object('id',n.id,'terminal',n.is_terminal,'situation',n.situation,
      'edges',(SELECT json_agg(json_build_object('text',o.option_text,'to',o.next_node_id,'effect',o.consequence)
        ORDER BY o.option_index) FROM case_options o WHERE o.node_id=n.id))
        ORDER BY n.node_index) FROM case_nodes n WHERE n.case_id=c.id) AS nodes,
    EXISTS (SELECT 1 FROM case_generation_requests g WHERE g.case_id=c.id AND g.status='COMPLETED') AS generated,
    EXISTS (SELECT 1 FROM audit_events e WHERE e.target_id=c.id AND e.event_type='CASE_GENERATED') AS audited,
    (SELECT count(*) FROM case_source_snapshots s WHERE s.case_id=c.id) AS sources,
    (SELECT count(*) FROM case_source_snapshots s JOIN document_chunks d ON d.id=s.chunk_id
      JOIN teaching_materials m ON m.id=d.material_id
      WHERE s.case_id=c.id AND c.course_id=d.course_id AND c.course_id=m.course_id
        AND s.material_id=d.material_id AND d.chunk_index=s.chunk_index
        AND s.page_number IS NOT DISTINCT FROM d.page_number
        AND d.chunk_text=s.excerpt AND s.chunk_sha256=encode(sha256(convert_to(d.chunk_text,'UTF8')),'hex')
        AND m.processing_status='COMPLETED' AND vector_dims(d.embedding)=768) AS verified
  FROM cases c JOIN selected k ON k.id=c.course_id
  WHERE (SELECT count(*) FROM selected)=1 AND c.status='PUBLISHED' AND c.archived_at IS NULL
  ORDER BY c.learning_mode,c.id
) t;
ROLLBACK;`;

function loadCases({ container, user, database, code, id }) {
  const result = spawnSync("docker", [
    "exec", "-i", container, "psql", "-XAtq", "-w", "-U", user, "-d", database,
    "-v", "ON_ERROR_STOP=1", "-v", "course_code=" + (code ?? ""), "-v", "course_id=" + (id ?? ""),
  ], { input: sql, encoding: "utf8", maxBuffer: 32 * 1024 * 1024, timeout: 60_000 });
  if (result.status !== 0) {
    throw new Error("Read-only query failed. Check Docker, PostgreSQL access and schema migrations.");
  }
  let data;
  try {
    data = JSON.parse(result.stdout);
  } catch {
    throw new Error("Invalid PostgreSQL response");
  }
  assert.ok(data.matches > 0, "No matching class");
  assert.equal(data.matches, 1, "Multiple classes share this code. Specify --course-id.");
  assert.ok(data.cases?.length, "No published cases in this class");
  return data.cases;
}

const normalized = text => (text ?? "").normalize("NFC").toLocaleLowerCase("vi")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function distinct(texts, label) {
  const values = texts.map(normalized);
  assert.ok(values.every(Boolean), label + " has an empty value");
  assert.equal(new Set(values).size, values.length, label + " has duplicate text");
}

function checkTree(row) {
  const nodes = new Map((row.nodes ?? []).map(node => [node.id, node]));
  const decisions = [...nodes.values()].filter(node => !node.terminal);
  assert.ok(nodes.has(row.root) && !nodes.get(row.root).terminal, "Invalid root");
  distinct(decisions.map(node => node.situation), "Decision prompts");

  const visiting = new Set();
  const checked = new Map();
  function visit(id) {
    if (checked.has(id)) return checked.get(id);
    assert.ok(nodes.has(id), "Missing or foreign child node");
    assert.ok(!visiting.has(id), "Cycle detected");
    visiting.add(id);
    const node = nodes.get(id);
    const edges = node.edges ?? [];
    assert.ok(normalized(node.situation), "Empty situation");
    if (node.terminal) {
      assert.equal(edges.length, 0, "Terminal with outgoing choices");
    } else {
      assert.ok(edges.length >= 2 && edges.length <= 4, "Expected 2 to 4 choices");
      distinct(edges.map(edge => edge.text), "Choices");
      distinct(edges.map(edge => edge.effect), "Consequences");
    }
    const paths = edges.map(edge => visit(edge.to));
    const stats = node.terminal ? { min: 0, max: 0, count: 1n } : {
      min: 1 + Math.min(...paths.map(path => path.min)),
      max: 1 + Math.max(...paths.map(path => path.max)),
      count: paths.reduce((sum, path) => sum + path.count, 0n),
    };
    visiting.delete(id);
    checked.set(id, stats);
    return stats;
  }

  const result = visit(row.root);
  assert.equal(checked.size, nodes.size, "Unreachable nodes");
  const forks = decisions.filter(node => new Set(node.edges.map(edge => edge.to)).size > 1).length;
  return ["decisions", decisions.length, "forks", forks, "ends", nodes.size - decisions.length,
    "range", result.min, result.max, "paths", result.count.toString()].join(" ");
}

function checkPublished(rows) {
  distinct(rows.map(row => row.title), "Titles");
  distinct(rows.filter(row => row.mode === "REVIEW_STUDY").map(row => row.problem), "Review questions");
  let problems = 0;
  for (const [index, row] of rows.entries()) {
    const label = "Case #" + (index + 1);
    try {
      assert.equal(row.sources, row.verified, "Source mismatch");
      if (row.generated || row.audited) {
        assert.ok(row.sources > 0, "Generation recorded but no source snapshot for this version");
      }
      assert.ok(["BRANCHING_STUDY", "REVIEW_STUDY"].includes(row.mode), "Unknown study mode");
      const details = row.mode === "REVIEW_STUDY" ? "review" : checkTree(row);
      console.log(label, details, "sources", row.verified);
    } catch (error) {
      problems++;
      console.error(label, error instanceof assert.AssertionError ? error.message : "Invalid case data");
    }
  }
  console.log("Completed generation requests", rows.filter(row => row.generated).length,
    "with both generation and audit evidence", rows.filter(row => row.generated && row.audited).length,
    "without source history", rows.filter(row => !row.sources && !row.generated && !row.audited).length);
  console.log("Published", rows.length, "with stored sources", rows.filter(row => row.sources > 0).length,
    "verified snapshots", rows.reduce((sum, row) => sum + row.verified, 0), "failed", problems);
  if (problems) process.exitCode = 1;
}

try {
  const args = options();
  if (args) checkPublished(loadCases(args));
  else console.log(usage);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
