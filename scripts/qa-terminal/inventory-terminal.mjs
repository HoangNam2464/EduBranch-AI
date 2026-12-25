#!/usr/bin/env node
import { createRequire } from "node:module";
import { writeFile } from "node:fs/promises";
const require = createRequire(new URL("../../backend/package.json", import.meta.url));
const { Client } = require("pg");

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, i, all) => {
  if (i % 2 === 0) pairs.push([arg.replace(/^--/, ""), all[i + 1]]);
  return pairs;
}, []));
if (process.argv.includes("--help")) {
  console.log("node scripts/qa-terminal/inventory-terminal.mjs --host HOST --port PORT --database DB --user USER --environment LABEL --revision SHA --out FILE\nPassword comes only from PGPASSWORD. Every target parameter is mandatory. Reads run in a READ ONLY transaction; no repair.");
  process.exit(0);
}
for (const key of ["host", "port", "database", "user", "environment", "revision", "out"]) {
  if (!args[key] || args[key].startsWith("--")) throw new Error(`Explicit --${key} is required`);
}
if (!/^\d+$/.test(args.port)) throw new Error("Invalid explicit port");
const client = new Client({ host: args.host, port: Number(args.port), database: args.database, user: args.user,
  password: process.env.PGPASSWORD, connectionTimeoutMillis: 5000 });
try {
  await client.connect();
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const identity = (await client.query("SELECT current_database() AS database, current_setting('transaction_read_only') AS read_only, version() AS version")).rows[0];
  const cases = (await client.query("SELECT id, status, root_node_id FROM cases WHERE learning_mode = 'BRANCHING_STUDY'")).rows;
  const nodes = (await client.query("SELECT n.id,n.case_id,n.is_terminal FROM case_nodes n JOIN cases c ON c.id=n.case_id WHERE c.learning_mode='BRANCHING_STUDY'")).rows;
  const options = (await client.query("SELECT o.id,o.node_id,o.next_node_id FROM case_options o JOIN case_nodes n ON n.id=o.node_id JOIN cases c ON c.id=n.case_id WHERE c.learning_mode='BRANCHING_STUDY'")).rows;
  const attempts = (await client.query("SELECT a.id,a.case_id,a.current_node_id,a.outcome_node_id,a.is_completed FROM branching_attempts a JOIN cases c ON c.id=a.case_id WHERE c.learning_mode='BRANCHING_STUDY'")).rows;
  const byId = new Map(nodes.map(n => [n.id, n]));
  const outgoing = new Map();
  for (const option of options) outgoing.set(option.node_id, [...(outgoing.get(option.node_id) ?? []), option]);
  const violations = {};
  const add = (type, id) => { (violations[type] ??= new Set()).add(id); };
  for (const n of nodes) {
    const edges = outgoing.get(n.id) ?? [];
    if (n.is_terminal !== (edges.length === 0)) add("terminal_flag_options", n.id);
    if (!n.is_terminal && (edges.length < 2 || edges.length > 4)) add("decision_option_count", n.id);
    for (const o of edges) {
      if (!o.next_node_id) add("null_target", o.id);
      else if (!byId.has(o.next_node_id)) add("missing_or_foreign_target", o.id);
      else if (byId.get(o.next_node_id).case_id !== n.case_id) add("cross_case_target", o.id);
    }
  }
  const statuses = {};
  for (const c of cases) {
    statuses[c.status] = (statuses[c.status] ?? 0) + 1;
    const own = nodes.filter(n => n.case_id === c.id);
    if (own.length < 2) add("fewer_than_two_nodes", c.id);
    if (!own.some(n => n.is_terminal && !(outgoing.get(n.id) ?? []).length)) add("no_explicit_terminal", c.id);
    if (byId.get(c.root_node_id)?.case_id !== c.id) { add("invalid_root", c.id); continue; }
    const colour = new Map();
    const visit = id => {
      if (colour.get(id) === 1) { add("cycle", c.id); return; }
      if (colour.get(id) === 2) return;
      colour.set(id, 1);
      for (const o of outgoing.get(id) ?? []) if (byId.get(o.next_node_id)?.case_id === c.id) visit(o.next_node_id);
      colour.set(id, 2);
    };
    visit(c.root_node_id);
    for (const n of own) if (!colour.has(n.id)) add("orphan", n.id);
  }
  for (const a of attempts) {
    if (byId.get(a.current_node_id)?.case_id !== a.case_id) add("invalid_attempt_current", a.id);
    const outcome = byId.get(a.outcome_node_id);
    if (a.is_completed ? !outcome || outcome.case_id !== a.case_id || !outcome.is_terminal ||
        (outgoing.get(outcome.id) ?? []).length !== 0 || a.current_node_id !== a.outcome_node_id : a.outcome_node_id !== null) add("invalid_attempt_outcome", a.id);
  }
  await client.query("ROLLBACK");
  await writeFile(args.out, JSON.stringify({ environment: args.environment, host: args.host, port: Number(args.port),
    database: identity.database, readOnly: identity.read_only, version: identity.version, revision: args.revision,
    date: new Date().toISOString(), counts: { cases: cases.length, nodes: nodes.length, options: options.length, attempts: attempts.length }, statuses,
    violations: Object.fromEntries(Object.entries(violations).map(([type, ids]) => [type, { count: ids.size, ids: [...ids].sort() }])),
    otherEnvironments: "UNKNOWN; only this explicit target was inspected" }, null, 2));
  console.log("Read-only inventory written; no repair performed.");
} catch {
  // Avoid pg errors containing credentials, connection strings or student content.
  process.stderr.write("Inventory failed; no evidence of a complete inventory. Check the explicit target and access locally.\n");
  process.exitCode = 1;
} finally { await client.end().catch(() => {}); }
