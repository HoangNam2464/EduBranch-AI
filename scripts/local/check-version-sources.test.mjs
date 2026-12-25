import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const read = file => readFileSync(new URL("../../backend/" + file, import.meta.url), "utf8");
const migration = read("migrations/V24__case_source_snapshots.sql");
const projection = read("src/modules/case/case.service.ts")
  .match(/const CASE_GROUNDING_JSON_SQL = `([\s\S]+?AS grounding_json)`;/)?.[1];

test("grounding follows a version, never the latest sibling or a foreign course", () => {
  assert.ok(projection, "Could not locate CASE_GROUNDING_JSON_SQL in the case service");
  const sql = `
  BEGIN;
  DO $$ BEGIN
    IF current_setting('data_directory') NOT LIKE '/tmp/pg_virtualenv.%/data/16/regress'
       OR current_database() <> 'postgres' OR current_user <> 'postgres'
    THEN RAISE EXCEPTION 'isolated PG16 required'; END IF;
  END $$;
  CREATE TABLE cases(id uuid PRIMARY KEY, course_id uuid, case_group_id uuid, parent_case_id uuid);
  CREATE TABLE teaching_materials(id uuid PRIMARY KEY, course_id uuid, original_filename text);
  CREATE TABLE document_chunks(id uuid PRIMARY KEY, material_id uuid, course_id uuid, chunk_text text, chunk_index int, page_number int);
  CREATE TABLE audit_events(target_id uuid, event_type text, meta jsonb, created_at timestamptz);
  SELECT gen_random_uuid() AS course, gen_random_uuid() AS family, gen_random_uuid() AS foreign_course,
         gen_random_uuid() AS manual, gen_random_uuid() AS generated, gen_random_uuid() AS child,
         gen_random_uuid() AS other_course_child, gen_random_uuid() AS other_family_child,
         gen_random_uuid() AS legacy, gen_random_uuid() AS mat, gen_random_uuid() AS foreign_mat,
         gen_random_uuid() AS chunk, gen_random_uuid() AS foreign_chunk \\gset
  INSERT INTO cases VALUES (:'manual',:'course',:'family',NULL),(:'generated',:'course',:'family',NULL);
  INSERT INTO teaching_materials VALUES (:'mat',:'course','course.pdf'),(:'foreign_mat',:'foreign_course','foreign.pdf');
  INSERT INTO document_chunks VALUES (:'chunk',:'mat',:'course','original',0,1),(:'foreign_chunk',:'foreign_mat',:'foreign_course','foreign',0,1);
  INSERT INTO audit_events VALUES (:'generated','CASE_GENERATED',jsonb_build_object(
     'materialIds',jsonb_build_array(:'mat'::text,:'foreign_mat'::text),
     'sourceChunkIds',jsonb_build_array(:'chunk'::text,:'foreign_chunk'::text),
     'model','first','topicHint','original topic'), now());
  ${migration}
  INSERT INTO cases VALUES
    (:'child',:'course',:'family',:'generated'),
    (:'other_course_child',:'foreign_course',:'family',:'generated'),
    (:'other_family_child',:'course',gen_random_uuid(),:'generated'),
    (:'legacy',:'course',:'family',NULL);
  INSERT INTO audit_events VALUES (:'legacy','CASE_GENERATED',jsonb_build_object(
     'materialIds',jsonb_build_array(:'mat'::text,:'foreign_mat'::text),
     'sourceChunkIds',jsonb_build_array(:'chunk'::text,:'foreign_chunk'::text),
     'model','second'), now()+interval '1 hour');
  CREATE TEMP VIEW evidence AS SELECT c.id,${projection} FROM cases c;
  SELECT json_build_array(
    (SELECT count(*) FROM case_source_snapshots WHERE case_id=:'generated'),
    (SELECT count(*) FROM case_source_snapshots WHERE case_id=:'child' AND chunk_id=:'chunk' AND excerpt='original'),
    (SELECT count(*) FROM case_source_snapshots WHERE case_id IN (:'other_course_child',:'other_family_child')));
  SELECT json_build_array(
    (SELECT grounding_json IS NULL FROM evidence WHERE id=:'manual'),
    (SELECT grounding_json->>'model' FROM evidence WHERE id=:'generated'),
    (SELECT grounding_json->>'model' FROM evidence WHERE id=:'child'),
    (SELECT grounding_json->>'topicHint' FROM evidence WHERE id=:'child'),
    (SELECT grounding_json->>'model' FROM evidence WHERE id=:'legacy'),
    (SELECT grounding_json->'materialIds'=jsonb_build_array(:'mat'::text) FROM evidence WHERE id=:'legacy'),
    (SELECT jsonb_array_length(grounding_json->'sourceChunks') FROM evidence WHERE id=:'legacy'),
    (SELECT grounding_json#>>'{sourceChunks,0,chunkId}'=:'chunk' FROM evidence WHERE id=:'legacy'));
  DELETE FROM teaching_materials WHERE id=:'mat';
  SELECT json_build_array(
    (SELECT grounding_json#>>'{sourceChunks,0,chunkText}' FROM evidence WHERE id=:'child'),
    (SELECT grounding_json#>'{sourceChunks,0,available}' FROM evidence WHERE id=:'generated'),
    (SELECT grounding_json IS NULL FROM evidence WHERE id=:'manual'),
    (SELECT count(*) FROM case_source_snapshots WHERE material_id IS NULL AND excerpt IS NULL));
  ROLLBACK;`;
  const out = execFileSync("docker", [
    "run", "--rm", "-i", "--network", "none", "--tmpfs", "/var/lib/postgresql/data",
    "--user", "postgres", "--entrypoint", "pg_virtualenv", "pgvector/pgvector:pg16",
    "-t", "-v", "16", "psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-d", "postgres",
  ], { input: sql, encoding: "utf8" });
  const checks = out.split(/\r?\n/).filter(line => line.startsWith("[")).map(line => JSON.parse(line));
  assert.equal(checks.length, 3);
  assert.deepEqual(checks[0], [1, 1, 0], "Only the same course and case family inherit the source");
  assert.deepEqual(checks[1], [true, "first", "first", "original topic", "second", true, 1, true],
    "Each version exposes only its own course's sources");
  assert.deepEqual(checks[2], [null, false, true, 2], "Deleted material is redacted in both versions");
});
