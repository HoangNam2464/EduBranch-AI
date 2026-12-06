import { Pool } from "pg";
import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import {
  MigrationRunner,
  MIGRATION_LOCK_ID_1,
  MIGRATION_LOCK_ID_2,
} from "../src/common/database/migration-runner";
import { verifyPostgresOrFailClosed } from "./helpers/require-postgres";

/**
 * PostgreSQL Real Integration Test Suite
 *
 * NOTE: This test suite executes against a real PostgreSQL 16 container with pgvector extension.
 * It provides empirical evidence for:
 * 1. Ordered execution of all migrations (V1 to V4)
 * 2. pgvector extension initialization & verification on PostgreSQL 16
 * 3. Idempotency on repeated execution (all applied migrations skipped)
 * 4. Multi-instance concurrency mutual exclusion using PostgreSQL Advisory Lock (0x45445542, 0x52414e43)
 * 5. Tampered migration checksum mismatch detection on real database
 */
describe("PostgreSQL Migration Runner & Advisory Lock (Real PostgreSQL 16 Integration)", () => {
  let pool: Pool;
  let runner: MigrationRunner;
  let isPostgresReachable = false;

  const dbConfig = {
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.POSTGRES_PORT || 5432),
    database: process.env.POSTGRES_DB || "edubranch_ai",
    user: process.env.POSTGRES_USER || "edubranch",
    password: process.env.POSTGRES_PASSWORD || "changeme_db_password",
    connectionTimeoutMillis: 2000,
  };

  beforeAll(async () => {
    pool = new Pool(dbConfig);
    isPostgresReachable = await verifyPostgresOrFailClosed(
      pool,
      "migration.integration.e2e-spec",
      `${dbConfig.host}:${dbConfig.port}`,
    );
    if (isPostgresReachable) {
      runner = new MigrationRunner(pool);
    }
  });

  afterAll(async () => {
    if (pool && isPostgresReachable) {
      await pool.end();
    }
  });

  it("1. should execute all migrations in order and verify pgvector on PostgreSQL 16", async () => {
    if (!isPostgresReachable) {
      console.warn("[Real Integration Test] Skipped test 1: Live PostgreSQL unavailable.");
      return;
    }

    const result = await runner.run();

    console.log(`[Real Integration Test] Migration run result:`, result);
    expect(result.applied.length + result.skipped.length).toBeGreaterThanOrEqual(4);

    // Verify schema_migrations table contents
    const rows = await pool.query("SELECT version, name, checksum, applied_at FROM schema_migrations ORDER BY version ASC");
    expect(rows.rows.length).toBeGreaterThanOrEqual(4);

    // Verify V1 to V4 are recorded with 64-char hex SHA-256 checksums
    const versions = rows.rows.map((r) => r.version);
    expect(versions).toContain("V1");
    expect(versions).toContain("V2");
    expect(versions).toContain("V3");
    expect(versions).toContain("V4");

    for (const row of rows.rows) {
      expect(row.checksum).toMatch(/^[a-f0-9]{64}$/i);
      expect(row.applied_at).toBeDefined();
    }

    // Verify pgvector extension is present in PostgreSQL
    const vectorExt = await pool.query("SELECT extname, extversion FROM pg_extension WHERE extname = 'vector'");
    expect(vectorExt.rows.length).toBe(1);
    expect(vectorExt.rows[0].extname).toBe("vector");
    console.log(`[Real Integration Test] pgvector extension verified: v${vectorExt.rows[0].extversion}`);
  });

  it("2. should be idempotent and skip all already applied migrations on subsequent run", async () => {
    if (!isPostgresReachable) {
      console.warn("[Real Integration Test] Skipped test 2: Live PostgreSQL unavailable.");
      return;
    }

    const secondRun = await runner.run();

    expect(secondRun.applied).toEqual([]);
    expect(secondRun.skipped).toContain("V1");
    expect(secondRun.skipped).toContain("V2");
    expect(secondRun.skipped).toContain("V3");
    expect(secondRun.skipped).toContain("V4");
  });

  it("3. should prevent concurrent execution across multiple instances via PostgreSQL Advisory Lock", async () => {
    if (!isPostgresReachable) {
      console.warn("[Real Integration Test] Skipped test 3: Live PostgreSQL unavailable.");
      return;
    }

    // Acquire two independent connections representing two separate backend instances
    const instanceA = await pool.connect();
    const instanceB = await pool.connect();

    try {
      // Instance A acquires advisory lock with the fixed key pair
      const lockA = await instanceA.query("SELECT pg_try_advisory_lock($1, $2)", [
        MIGRATION_LOCK_ID_1,
        MIGRATION_LOCK_ID_2,
      ]);
      expect(lockA.rows[0].pg_try_advisory_lock).toBe(true);

      // Instance B attempts to acquire the same advisory lock simultaneously -> MUST BE BLOCKED / RETURN FALSE
      const lockB = await instanceB.query("SELECT pg_try_advisory_lock($1, $2)", [
        MIGRATION_LOCK_ID_1,
        MIGRATION_LOCK_ID_2,
      ]);
      expect(lockB.rows[0].pg_try_advisory_lock).toBe(false);

      // Instance A finishes migration and releases the advisory lock
      const unlockA = await instanceA.query("SELECT pg_advisory_unlock($1, $2)", [
        MIGRATION_LOCK_ID_1,
        MIGRATION_LOCK_ID_2,
      ]);
      expect(unlockA.rows[0].pg_advisory_unlock).toBe(true);

      // Instance B now attempts to acquire the lock -> MUST SUCCEED
      const lockBAfterRelease = await instanceB.query("SELECT pg_try_advisory_lock($1, $2)", [
        MIGRATION_LOCK_ID_1,
        MIGRATION_LOCK_ID_2,
      ]);
      expect(lockBAfterRelease.rows[0].pg_try_advisory_lock).toBe(true);

      // Instance B releases lock
      const unlockB = await instanceB.query("SELECT pg_advisory_unlock($1, $2)", [
        MIGRATION_LOCK_ID_1,
        MIGRATION_LOCK_ID_2,
      ]);
      expect(unlockB.rows[0].pg_advisory_unlock).toBe(true);
    } finally {
      instanceA.release();
      instanceB.release();
    }
  });

  it("4. should detect tampered migration checksum and reject execution", async () => {
    if (!isPostgresReachable) {
      console.warn("[Real Integration Test] Skipped test 4: Live PostgreSQL unavailable.");
      return;
    }

    // Read original checksum for V1
    const originalRes = await pool.query("SELECT checksum FROM schema_migrations WHERE version = 'V1'");
    const originalChecksum = originalRes.rows[0].checksum;

    // Tamper with V1 checksum in real database
    const tamperedChecksum = "a".repeat(64);
    await pool.query("UPDATE schema_migrations SET checksum = $1 WHERE version = 'V1'", [tamperedChecksum]);

    try {
      // Runner MUST detect the mismatch and throw an error immediately
      await expect(runner.run()).rejects.toThrow(/Migration checksum mismatch for V1/);
    } finally {
      // Restore valid original checksum
      await pool.query("UPDATE schema_migrations SET checksum = $1 WHERE version = 'V1'", [originalChecksum]);
    }

    // Verify recovery after restoring valid checksum
    const recoveryRun = await runner.run();
    expect(recoveryRun.skipped).toContain("V1");
  });

  it("5. should verify V9 drops all 4 empty legacy V1 tables, enforces UNIQUE partial indexes on lecturer_feedback, and aborts safely if legacy rows exist (T6, BE-A08)", async () => {
    if (!isPostgresReachable) return;

    await runner.run();

    // (a) V1..V9 recorded in schema_migrations
    const migRes = await pool.query("SELECT version FROM schema_migrations ORDER BY version ASC");
    const versions = migRes.rows.map((r) => r.version);
    expect(versions).toEqual(expect.arrayContaining(["V1", "V2", "V3", "V4", "V5", "V6", "V7", "V8", "V9"]));

    // (b) 0 forbidden V1 skeleton tables remain
    const legacyRes = await pool.query(
      `SELECT table_name
         FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = ANY($1::text[])`,
      [["simulation_sessions", "student_arguments", "debate_sessions", "debate_messages"]],
    );
    expect(legacyRes.rows).toEqual([]);

    // (c) Physical UNIQUE partial indexes exist on lecturer_feedback and enforce 23505
    const idxRes = await pool.query(
      `SELECT indexname, indexdef
         FROM pg_indexes
        WHERE schemaname = 'public' AND tablename = 'lecturer_feedback'`,
    );
    const idxNames = idxRes.rows.map((r) => r.indexname);
    expect(idxNames).toContain("uq_feedback_branching_attempt");
    expect(idxNames).toContain("uq_feedback_review_submission");
    expect(idxNames).not.toContain("idx_feedback_attempt_id");
    expect(idxNames).not.toContain("idx_feedback_submission_id");

    const lectId = crypto.randomUUID();
    const stuId = crypto.randomUUID();
    const courseId = crypto.randomUUID();
    const caseBranchId = crypto.randomUUID();
    const caseRevId = crypto.randomUUID();
    const attId = crypto.randomUUID();
    const subId = crypto.randomUUID();
    try {
      await pool.query(
        `INSERT INTO users (id, email, password_hash, full_name, role) VALUES
           ($1, $3, 'h', 'Lect V9', 'LECTURER'),
           ($2, $4, 'h', 'Stu V9', 'STUDENT')`,
        [lectId, stuId, `lect_${lectId}@test.local`, `stu_${stuId}@test.local`],
      );
      await pool.query(`INSERT INTO courses (id, name, course_code, lecturer_id) VALUES ($1, 'V9 C', 'V901', $2)`, [
        courseId,
        lectId,
      ]);
      await pool.query(
        `INSERT INTO cases (id, title, description, course_id, created_by, status, learning_mode) VALUES
           ($1, 'Branch', 'd', $3, $4, 'PUBLISHED', 'BRANCHING_STUDY'),
           ($2, 'Review', 'd', $3, $4, 'PUBLISHED', 'REVIEW_STUDY')`,
        [caseBranchId, caseRevId, courseId, lectId],
      );
      await pool.query(
        `INSERT INTO branching_attempts (id, student_id, case_id, attempt_number, is_completed) VALUES ($1, $2, $3, 1, TRUE)`,
        [attId, stuId, caseBranchId],
      );
      await pool.query(
        `INSERT INTO review_study_submissions (id, student_id, case_id, proposed_solution, reasoning_text)
         VALUES ($1, $2, $3, 'sol', 'reas')`,
        [subId, stuId, caseRevId],
      );
      await pool.query(
        `INSERT INTO lecturer_feedback (id, lecturer_id, branching_attempt_id, feedback_text) VALUES ($1, $2, $3, 'first')`,
        [crypto.randomUUID(), lectId, attId],
      );
      await expect(
        pool.query(
          `INSERT INTO lecturer_feedback (id, lecturer_id, branching_attempt_id, feedback_text) VALUES ($1, $2, $3, 'dup')`,
          [crypto.randomUUID(), lectId, attId],
        ),
      ).rejects.toMatchObject({ code: "23505" });

      await pool.query(
        `INSERT INTO lecturer_feedback (id, lecturer_id, review_submission_id, feedback_text) VALUES ($1, $2, $3, 'first rev')`,
        [crypto.randomUUID(), lectId, subId],
      );
      await expect(
        pool.query(
          `INSERT INTO lecturer_feedback (id, lecturer_id, review_submission_id, feedback_text) VALUES ($1, $2, $3, 'dup rev')`,
          [crypto.randomUUID(), lectId, subId],
        ),
      ).rejects.toMatchObject({ code: "23505" });
    } finally {
      await pool.query(`DELETE FROM lecturer_feedback WHERE lecturer_id = $1`, [lectId]);
      await pool.query(`DELETE FROM review_study_submissions WHERE id = $1`, [subId]);
      await pool.query(`DELETE FROM branching_attempts WHERE id = $1`, [attId]);
      await pool.query(`DELETE FROM cases WHERE id IN ($1, $2)`, [caseBranchId, caseRevId]);
      await pool.query(`DELETE FROM courses WHERE id = $1`, [courseId]);
      await pool.query(`DELETE FROM users WHERE id IN ($1, $2)`, [lectId, stuId]);
    }

    // (d) Negative guard test on isolated scratch DB: V9 MUST abort & rollback when any legacy table has rows
    const guardDb = `edubranch_v9_guard_it_${process.pid}`;
    const adminPool = new Pool({ ...dbConfig, database: "postgres" });
    let guardPool: Pool | undefined;
    try {
      await adminPool.query(`DROP DATABASE IF EXISTS "${guardDb}"`);
      await adminPool.query(`CREATE DATABASE "${guardDb}"`);
      guardPool = new Pool({ ...dbConfig, database: guardDb });
      await guardPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
      await guardPool.query("CREATE EXTENSION IF NOT EXISTS vector");

      const migDir = runner.getMigrationsDirectory();
      const allMigs = runner.discoverMigrations(migDir);
      for (const m of allMigs.filter((x) => x.version !== "V9")) {
        await guardPool.query(fs.readFileSync(m.filepath, "utf8"));
      }
      // Seed 1 row into legacy simulation_sessions
      const gUser = crypto.randomUUID();
      const gCourse = crypto.randomUUID();
      const gCase = crypto.randomUUID();
      await guardPool.query(
        `INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1, 'g@test.local', 'h', 'G', 'STUDENT')`,
        [gUser],
      );
      await guardPool.query(`INSERT INTO courses (id, name, lecturer_id) VALUES ($1, 'GC', $2)`, [gCourse, gUser]);
      await guardPool.query(
        `INSERT INTO cases (id, title, description, course_id, created_by, status) VALUES ($1, 'C', 'D', $2, $3, 'PUBLISHED')`,
        [gCase, gCourse, gUser],
      );
      await guardPool.query(`INSERT INTO simulation_sessions (student_id, case_id) VALUES ($1, $2)`, [gUser, gCase]);

      const v9File = allMigs.find((x) => x.version === "V9")!;
      const v9Sql = fs.readFileSync(v9File.filepath, "utf8");
      await expect(guardPool.query(v9Sql)).rejects.toThrow(/V9 legacy cleanup aborted.*simulation_sessions/i);

      // Verify rollback preserved simulation_sessions and its row intact!
      const stillThere = await guardPool.query(`SELECT COUNT(*)::int AS cnt FROM simulation_sessions`);
      expect(stillThere.rows[0].cnt).toBe(1);
    } finally {
      if (guardPool) await guardPool.end().catch(() => undefined);
      await adminPool.query(`DROP DATABASE IF EXISTS "${guardDb}"`).catch(() => undefined);
      await adminPool.end().catch(() => undefined);
    }
  });
});
