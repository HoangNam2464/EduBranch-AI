import { RateLimiterService } from "../src/modules/auth/rate-limiter/rate-limiter.service";
import { ConfigService } from "@nestjs/config";
import { DatabaseService } from "../src/common/database/database.service";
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
  }, 30_000);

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
  }, 30_000);

  it("shares one atomic auth window between gateway instances", async () => {
    if (!isPostgresReachable) return;
    await runner.run();
    const secret = crypto.randomBytes(32).toString("hex");
    const config = new ConfigService({ JWT_SECRET: secret });
    const clients = [0, 1].map(() => new RateLimiterService(config, pool as unknown as DatabaseService));
    const key = crypto.randomUUID();
    const results = await Promise.all(Array.from({ length: 12 }, (_, i) =>
      clients[i % 2].checkLimit(key, 3, 60000)));
    expect(results.filter(r => r.allowed)).toHaveLength(3);
    expect(new Set(results.map(r => r.resetTime)).size).toBe(1);
    const digest = crypto.createHmac("sha256", secret).update("auth-window:" + key).digest("hex");
    await pool.query("UPDATE auth_rate_windows SET expires_at = now() WHERE digest = $1", [digest]);
    expect((await clients[1].checkLimit(key, 3, 60000)).count).toBe(1);
    await pool.query("DELETE FROM auth_rate_windows WHERE digest = $1", [digest]);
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
  }, 30_000);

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
  }, 30_000);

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
  }, 30_000);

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
      for (const m of allMigs.filter((x) => Number(x.version.slice(1)) < 9)) {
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
  }, 30_000);

  it("6. should verify V10 creates case_generation_requests, preserves HNSW vector index, backfills pre-V10 NULL token_count, and maintains 18 business tables + schema_migrations (Spec 020)", async () => {
    if (!isPostgresReachable) return;

    await runner.run();

    // (a) V1..V10 recorded in schema_migrations
    const migRes = await pool.query("SELECT version FROM schema_migrations");
    const versions = migRes.rows.map((r) => r.version);
    expect(versions).toEqual(
      expect.arrayContaining(["V1", "V2", "V3", "V4", "V5", "V6", "V7", "V8", "V9", "V10"]),
    );

    // (b) Table inventory includes case_generation_requests & schema_migrations (19 in V10, 23 with V11)
    const tablesRes = await pool.query(
      `SELECT table_name
         FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
        ORDER BY table_name ASC`,
    );
    const tableNames = tablesRes.rows.map((r) => r.table_name);
    expect(tableNames).toContain("case_generation_requests");
    expect(tableNames).toContain("schema_migrations");
    expect(tableNames.length).toBeGreaterThanOrEqual(19);

    // (c) Verify document_chunks.embedding_model, composite index, AND HNSW index (F-QG2-08)
    const chunkColsRes = await pool.query(
      `SELECT column_name, is_nullable, column_default
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'document_chunks'
          AND column_name IN ('token_count', 'embedding_model')`,
    );
    const colMap = new Map(chunkColsRes.rows.map((r) => [r.column_name, r]));
    expect(colMap.get("token_count")).toBeDefined();
    expect(colMap.get("embedding_model")?.is_nullable).toBe("NO");
    expect(String(colMap.get("embedding_model")?.column_default)).toContain("gemini-embedding-001");

    const chunkIdxRes = await pool.query(
      `SELECT indexname, indexdef
         FROM pg_indexes
        WHERE schemaname = 'public' AND tablename = 'document_chunks'`,
    );
    const chunkIdxMap = new Map(chunkIdxRes.rows.map((r) => [r.indexname, String(r.indexdef)]));
    expect(chunkIdxMap.has("idx_document_chunks_course_model")).toBe(true);
    expect(chunkIdxMap.has("idx_document_chunks_embedding")).toBe(true);
    expect(chunkIdxMap.get("idx_document_chunks_embedding")).toMatch(/USING hnsw/i);

    // (d) Verify case_generation_requests constraints & indexes on real PostgreSQL 16
    const cgrIdxRes = await pool.query(
      `SELECT indexname
         FROM pg_indexes
        WHERE schemaname = 'public' AND tablename = 'case_generation_requests'`,
    );
    const cgrIdxNames = cgrIdxRes.rows.map((r) => r.indexname);
    expect(cgrIdxNames).toEqual(
      expect.arrayContaining([
        "uq_case_gen_req_lecturer_key",
        "idx_case_gen_req_case_id",
        "idx_case_gen_req_expires_at",
      ]),
    );

    const lectId = crypto.randomUUID();
    const courseId = crypto.randomUUID();
    try {
      await pool.query(
        `INSERT INTO users (id, email, password_hash, full_name, role)
         VALUES ($1, $2, 'h', 'Lect V10', 'LECTURER')`,
        [lectId, `lect_v10_${lectId}@test.local`],
      );
      await pool.query(
        `INSERT INTO courses (id, name, course_code, lecturer_id) VALUES ($1, 'V10 Course', 'V1001', $2)`,
        [courseId, lectId],
      );

      // Reject invalid learning_mode and status via SQL CHECK constraints (23514)
      await expect(
        pool.query(
          `INSERT INTO case_generation_requests (lecturer_id, course_id, idempotency_key, learning_mode, request_fingerprint, status)
           VALUES ($1, $2, 'valid-key-check-1', 'INVALID_MODE', 'fp1', 'IN_PROGRESS')`,
          [lectId, courseId],
        ),
      ).rejects.toMatchObject({ code: "23514" });

      await expect(
        pool.query(
          `INSERT INTO case_generation_requests (lecturer_id, course_id, idempotency_key, learning_mode, request_fingerprint, status)
           VALUES ($1, $2, 'valid-key-check-2', 'REVIEW_STUDY', 'fp1', 'UNKNOWN_STATUS')`,
          [lectId, courseId],
        ),
      ).rejects.toMatchObject({ code: "23514" });

      // Valid insert + UNIQUE (lecturer_id, idempotency_key) enforcement
      await pool.query(
        `INSERT INTO case_generation_requests (lecturer_id, course_id, idempotency_key, learning_mode, request_fingerprint, status)
         VALUES ($1, $2, 'valid-key-0001', 'REVIEW_STUDY', 'fp1', 'IN_PROGRESS')`,
        [lectId, courseId],
      );
      await expect(
        pool.query(
          `INSERT INTO case_generation_requests (lecturer_id, course_id, idempotency_key, learning_mode, request_fingerprint, status)
           VALUES ($1, $2, 'valid-key-0001', 'REVIEW_STUDY', 'fp2', 'IN_PROGRESS')`,
          [lectId, courseId],
        ),
      ).rejects.toMatchObject({ code: "23505" });
    } finally {
      await pool.query(`DELETE FROM case_generation_requests WHERE lecturer_id = $1`, [lectId]);
      await pool.query(`DELETE FROM courses WHERE id = $1`, [courseId]);
      await pool.query(`DELETE FROM users WHERE id = $1`, [lectId]);
    }

    // (e) Genuine pre-V10 upgrade backfill verification on isolated scratch DB (V1..V9 -> seed legacy chunk -> V10)
    const backfillDb = `edubranch_v10_backfill_it_${process.pid}`;
    const adminPool = new Pool({ ...dbConfig, database: "postgres" });
    let bfPool: Pool | undefined;
    try {
      await adminPool.query(`DROP DATABASE IF EXISTS "${backfillDb}"`);
      await adminPool.query(`CREATE DATABASE "${backfillDb}"`);
      bfPool = new Pool({ ...dbConfig, database: backfillDb });
      await bfPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
      await bfPool.query("CREATE EXTENSION IF NOT EXISTS vector");

      const migDir = runner.getMigrationsDirectory();
      const allMigs = runner.discoverMigrations(migDir);
      for (const m of allMigs.filter((x) => Number(x.version.slice(1)) <= 9)) {
        await bfPool.query(fs.readFileSync(m.filepath, "utf8"));
      }

      // Seed a legacy pre-V10 chunk (before token_count and embedding_model columns exist!)
      const bfUser = crypto.randomUUID();
      const bfCourse = crypto.randomUUID();
      const bfMat = crypto.randomUUID();
      const bfChunk = crypto.randomUUID();
      const legacyText44Chars = "A".repeat(44); // CEIL(44 / 4.0) = 11 tokens

      await bfPool.query(
        `INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1, 'bf@test.local', 'h', 'BF', 'LECTURER')`,
        [bfUser],
      );
      await bfPool.query(`INSERT INTO courses (id, name, lecturer_id) VALUES ($1, 'BFC', $2)`, [bfCourse, bfUser]);
      await bfPool.query(
        `INSERT INTO teaching_materials (id, original_filename, stored_object_key, mime_type, size_bytes, course_id, uploaded_by, processing_status, chunk_count)
         VALUES ($1, 'legacy.pdf', 'materials/bf/legacy.pdf', 'application/pdf', 512, $2, $3, 'COMPLETED', 1)`,
        [bfMat, bfCourse, bfUser],
      );
      await bfPool.query(
        `INSERT INTO document_chunks (id, material_id, course_id, chunk_index, chunk_text, embedding)
         VALUES ($1, $2, $3, 0, $4, ('[' || repeat('0.1,', 767) || '0.1]')::vector)`,
        [bfChunk, bfMat, bfCourse, legacyText44Chars],
      );

      // Apply V10 migration SQL onto the V1..V9 database
      const v10File = allMigs.find((x) => x.version === "V10")!;
      await bfPool.query(fs.readFileSync(v10File.filepath, "utf8"));

      const upgraded = await bfPool.query(
        `SELECT token_count, embedding_model FROM document_chunks WHERE id = $1`,
        [bfChunk],
      );
      expect(upgraded.rows[0]).toEqual({
        token_count: 11,
        embedding_model: "gemini-embedding-001",
      });
    } finally {
      if (bfPool) await bfPool.end().catch(() => undefined);
      await adminPool.query(`DROP DATABASE IF EXISTS "${backfillDb}"`).catch(() => undefined);
      await adminPool.end().catch(() => undefined);
    }
  }, 30_000);

  it("7. should verify V11 auth/OAuth/recovery tables, nullable password_hash, pre-V11 LECTURER VERIFIED backfill, and 22 business tables + schema_migrations (Spec 021)", async () => {
    if (!isPostgresReachable) return;

    await runner.run();

    const migRes = await pool.query("SELECT version FROM schema_migrations");
    expect(migRes.rows.map((r) => r.version)).toEqual(
      expect.arrayContaining([
        "V1",
        "V2",
        "V3",
        "V4",
        "V5",
        "V6",
        "V7",
        "V8",
        "V9",
        "V10",
        "V11",
      ]),
    );

    // 22 business tables + schema_migrations = 23 public base tables
    const tablesRes = await pool.query(
      `SELECT table_name
         FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
        ORDER BY table_name ASC`,
    );
    const tableNames = tablesRes.rows.map((r) => r.table_name);
    expect(tableNames).toEqual(
      expect.arrayContaining([
        "auth_sessions",
        "user_oauth_accounts",
        "oauth_link_verifications",
        "password_reset_tokens",
        "schema_migrations",
      ]),
    );
    expect(tableNames.length).toBeGreaterThanOrEqual(23);

    // Verify users columns from V11
    const userColsRes = await pool.query(
      `SELECT column_name, is_nullable
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'users'
          AND column_name IN (
            'password_hash',
            'student_code',
            'department',
            'lecturer_verification_status',
            'lecturer_verified_at',
            'lecturer_verified_by'
          )`,
    );
    const userCols = new Map(userColsRes.rows.map((r) => [r.column_name, r.is_nullable]));
    expect(userCols.get("password_hash")).toBe("YES");
    expect(userCols.get("student_code")).toBe("YES");
    expect(userCols.get("department")).toBe("YES");
    expect(userCols.get("lecturer_verification_status")).toBe("NO");

    // Verify genuine pre-V11 upgrade backfill on isolated scratch DB (V1..V10 -> seed users -> apply V11)
    const v11Db = `edubranch_v11_backfill_it_${process.pid}`;
    const adminPool = new Pool({ ...dbConfig, database: "postgres" });
    let bfPool: Pool | undefined;
    try {
      await adminPool.query(`DROP DATABASE IF EXISTS "${v11Db}"`);
      await adminPool.query(`CREATE DATABASE "${v11Db}"`);
      bfPool = new Pool({ ...dbConfig, database: v11Db });
      await bfPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
      await bfPool.query("CREATE EXTENSION IF NOT EXISTS vector");

      const migDir = runner.getMigrationsDirectory();
      const allMigs = runner.discoverMigrations(migDir);
      for (const m of allMigs.filter((x) => Number(x.version.slice(1)) <= 10)) {
        await bfPool.query(fs.readFileSync(m.filepath, "utf8"));
      }

      const preLectId = crypto.randomUUID();
      const preStuId = crypto.randomUUID();
      await bfPool.query(
        `INSERT INTO users (id, email, password_hash, full_name, role)
         VALUES ($1, 'prelect@test.local', 'h', 'Pre Lect', 'LECTURER'),
                ($2, 'prestu@test.local', 'h', 'Pre Stu', 'STUDENT')`,
        [preLectId, preStuId],
      );

      const v11File = allMigs.find((x) => x.version === "V11")!;
      await bfPool.query(fs.readFileSync(v11File.filepath, "utf8"));

      const upgradedUsers = await bfPool.query(
        `SELECT id, role, lecturer_verification_status, lecturer_verified_at
           FROM users
          WHERE id = ANY($1::uuid[])`,
        [[preLectId, preStuId]],
      );
      const byId = new Map(upgradedUsers.rows.map((r) => [r.id, r]));
      expect(byId.get(preLectId)?.lecturer_verification_status).toBe("VERIFIED");
      expect(byId.get(preLectId)?.lecturer_verified_at).not.toBeNull();
      expect(byId.get(preStuId)?.lecturer_verification_status).toBe("NOT_APPLICABLE");

      // Also verify widened audit_events accepts LECTURER_VERIFIED & LECTURER_REJECTED
      await bfPool.query(
        `INSERT INTO audit_events (event_type, outcome, target_id, meta)
         VALUES ('LECTURER_VERIFIED', 'SUCCESS', $1, '{}'::jsonb),
                ('LECTURER_REJECTED', 'WARNING', $1, '{}'::jsonb)`,
        [preLectId],
      );
    } finally {
      if (bfPool) await bfPool.end().catch(() => undefined);
      await adminPool.query(`DROP DATABASE IF EXISTS "${v11Db}"`).catch(() => undefined);
      await adminPool.end().catch(() => undefined);
    }
  }, 30_000);

  it("8. should verify V12 widens audit_events_event_type_check for COURSE_ARCHIVED/COURSE_RESTORED while keeping courses.course_code nullable for legacy rows (Spec 022)", async () => {
    if (!isPostgresReachable) return;

    await runner.run();

    const migRes = await pool.query("SELECT version FROM schema_migrations");
    expect(migRes.rows.map((r) => r.version)).toEqual(
      expect.arrayContaining([
        "V1",
        "V2",
        "V3",
        "V4",
        "V5",
        "V6",
        "V7",
        "V8",
        "V9",
        "V10",
        "V11",
        "V12",
      ]),
    );

    // courses.course_code MUST remain nullable in SQL so historical NULL rows need no fake code (Spec 022 B1)
    const courseColRes = await pool.query(
      `SELECT is_nullable
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'courses'
          AND column_name = 'course_code'`,
    );
    expect(courseColRes.rows[0]?.is_nullable).toBe("YES");

    // audit_events accepts COURSE_ARCHIVED & COURSE_RESTORED and rejects unknown event types (23514)
    const archivedEvtId = crypto.randomUUID();
    const restoredEvtId = crypto.randomUUID();
    const targetCourseId = crypto.randomUUID();
    try {
      await pool.query(
        `INSERT INTO audit_events (id, event_type, outcome, target_id, meta)
         VALUES ($1, 'COURSE_ARCHIVED', 'SUCCESS', $3, '{"courseCode":"LAW204","courseName":"Corporate Law"}'::jsonb),
                ($2, 'COURSE_RESTORED', 'SUCCESS', $3, '{"courseCode":"LAW204","courseName":"Corporate Law"}'::jsonb)`,
        [archivedEvtId, restoredEvtId, targetCourseId],
      );

      await expect(
        pool.query(
          `INSERT INTO audit_events (event_type, outcome, target_id, meta)
           VALUES ('COURSE_HARD_DELETED', 'SUCCESS', $1, '{}'::jsonb)`,
          [targetCourseId],
        ),
      ).rejects.toMatchObject({ code: "23514" });
    } finally {
      await pool.query(`DELETE FROM audit_events WHERE id = ANY($1::uuid[])`, [[archivedEvtId, restoredEvtId]]);
    }
  }, 30_000);

  it("9. should verify V13 case versioning lineage columns, unique index, default trigger, strict 4-state lifecycle, and pre-V13 backfill (Spec 023)", async () => {
    if (!isPostgresReachable) return;

    await runner.run();

    const migRes = await pool.query("SELECT version FROM schema_migrations");
    expect(migRes.rows.map((r) => r.version)).toEqual(
      expect.arrayContaining([
        "V1",
        "V2",
        "V3",
        "V4",
        "V5",
        "V6",
        "V7",
        "V8",
        "V9",
        "V10",
        "V11",
        "V12",
        "V13",
      ]),
    );

    // (a) Verify cases.case_group_id (NOT NULL) & cases.parent_case_id (nullable)
    const colsRes = await pool.query(
      `SELECT column_name, is_nullable, data_type
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'cases'
          AND column_name IN ('case_group_id', 'parent_case_id')`,
    );
    const colMap = new Map(colsRes.rows.map((r) => [r.column_name, r]));
    expect(colMap.get("case_group_id")?.is_nullable).toBe("NO");
    expect(colMap.get("case_group_id")?.data_type).toBe("uuid");
    expect(colMap.get("parent_case_id")?.is_nullable).toBe("YES");
    expect(colMap.get("parent_case_id")?.data_type).toBe("uuid");

    // (b) Verify uq_cases_group_version and idx_cases_course_group_status indexes
    const idxRes = await pool.query(
      `SELECT indexname
         FROM pg_indexes
        WHERE schemaname = 'public' AND tablename = 'cases'`,
    );
    expect(idxRes.rows.map((r) => r.indexname)).toEqual(
      expect.arrayContaining(["uq_cases_group_version", "idx_cases_course_group_status"]),
    );

    // (c) Verify trigger auto-fills case_group_id = id, uq_cases_group_version blocks duplicate (23505),
    //     and strict 4-state status CHECK rejects any 5th status (23514)
    const lectId = crypto.randomUUID();
    const courseId = crypto.randomUUID();
    const caseV1 = crypto.randomUUID();
    const caseV2Dup = crypto.randomUUID();
    try {
      await pool.query(
        `INSERT INTO users (id, email, password_hash, full_name, role)
         VALUES ($1, $2, 'h', 'Lect V13', 'LECTURER')`,
        [lectId, `lect_v13_${lectId}@test.local`],
      );
      await pool.query(
        `INSERT INTO courses (id, name, course_code, lecturer_id) VALUES ($1, 'V13 Course', 'V1301', $2)`,
        [courseId, lectId],
      );

      // Omitting case_group_id must default cleanly to id via trg_cases_default_case_group_id
      const insV1 = await pool.query(
        `INSERT INTO cases (id, title, course_id, created_by, status, learning_mode, version)
         VALUES ($1, 'V13 Auto Group', $2, $3, 'DRAFT', 'BRANCHING_STUDY', 1)
         RETURNING id, case_group_id, parent_case_id`,
        [caseV1, courseId, lectId],
      );
      expect(insV1.rows[0]).toEqual({
        id: caseV1,
        case_group_id: caseV1,
        parent_case_id: null,
      });

      // Duplicate (case_group_id, version) must fail with 23505
      await expect(
        pool.query(
          `INSERT INTO cases (id, case_group_id, parent_case_id, title, course_id, created_by, status, learning_mode, version)
           VALUES ($1, $2, $2, 'Dup Version 1', $3, $4, 'DRAFT', 'BRANCHING_STUDY', 1)`,
          [caseV2Dup, caseV1, courseId, lectId],
        ),
      ).rejects.toMatchObject({ code: "23505" });

      // Any 5th status (e.g. SUPERSEDED or ARCHIVED) must fail with 23514
      await expect(
        pool.query(
          `INSERT INTO cases (id, title, course_id, created_by, status, learning_mode, version)
           VALUES ($1, 'Invalid Status', $2, $3, 'SUPERSEDED', 'BRANCHING_STUDY', 2)`,
          [crypto.randomUUID(), courseId, lectId],
        ),
      ).rejects.toMatchObject({ code: "23514" });
    } finally {
      await pool.query(`DELETE FROM cases WHERE course_id = $1`, [courseId]);
      await pool.query(`DELETE FROM courses WHERE id = $1`, [courseId]);
      await pool.query(`DELETE FROM users WHERE id = $1`, [lectId]);
    }

    // (d) Genuine pre-V13 upgrade backfill verification on isolated scratch DB (V1..V12 -> seed case -> apply V13)
    const v13Db = `edubranch_v13_backfill_it_${process.pid}`;
    const adminPool = new Pool({ ...dbConfig, database: "postgres" });
    let bfPool: Pool | undefined;
    try {
      await adminPool.query(`DROP DATABASE IF EXISTS "${v13Db}"`);
      await adminPool.query(`CREATE DATABASE "${v13Db}"`);
      bfPool = new Pool({ ...dbConfig, database: v13Db });
      await bfPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
      await bfPool.query("CREATE EXTENSION IF NOT EXISTS vector");

      const migDir = runner.getMigrationsDirectory();
      const allMigs = runner.discoverMigrations(migDir);
      for (const m of allMigs.filter((x) => Number(x.version.slice(1)) <= 12)) {
        await bfPool.query(fs.readFileSync(m.filepath, "utf8"));
      }

      const preLect = crypto.randomUUID();
      const preCourse = crypto.randomUUID();
      const preCase = crypto.randomUUID();
      await bfPool.query(
        `INSERT INTO users (id, email, password_hash, full_name, role)
         VALUES ($1, 'prelect13@test.local', 'h', 'Pre Lect 13', 'LECTURER')`,
        [preLect],
      );
      await bfPool.query(
        `INSERT INTO courses (id, name, lecturer_id) VALUES ($1, 'Pre V13 Course', $2)`,
        [preCourse, preLect],
      );
      await bfPool.query(
        `INSERT INTO cases (id, title, course_id, created_by, status, learning_mode)
         VALUES ($1, 'Legacy V12 Case', $2, $3, 'PUBLISHED', 'REVIEW_STUDY')`,
        [preCase, preCourse, preLect],
      );

      const v13File = allMigs.find((x) => x.version === "V13")!;
      await bfPool.query(fs.readFileSync(v13File.filepath, "utf8"));

      const upgradedCase = await bfPool.query(
        `SELECT id, case_group_id, parent_case_id, version, status FROM cases WHERE id = $1`,
        [preCase],
      );
      expect(upgradedCase.rows[0]).toEqual({
        id: preCase,
        case_group_id: preCase,
        parent_case_id: null,
        version: 1,
        status: "PUBLISHED",
      });
    } finally {
      if (bfPool) await bfPool.end().catch(() => undefined);
      await adminPool.query(`DROP DATABASE IF EXISTS "${v13Db}"`).catch(() => undefined);
      await adminPool.end().catch(() => undefined);
    }
  }, 30_000);

  it("10. should verify V14 adds case_nodes.is_pivotal (DEFAULT FALSE) and cases.max_attempts (nullable >= 1 CHECK) with clean pre-V14 upgrade (Spec 024)", async () => {
    if (!isPostgresReachable) return;

    await runner.run();

    // (a) V1..V14 recorded in schema_migrations
    const migRes = await pool.query("SELECT version FROM schema_migrations");
    const versions = migRes.rows.map((r) => r.version);
    expect(versions).toEqual(
      expect.arrayContaining([
        "V1", "V2", "V3", "V4", "V5", "V6", "V7",
        "V8", "V9", "V10", "V11", "V12", "V13", "V14",
      ]),
    );

    // (b) Column metadata on case_nodes.is_pivotal & cases.max_attempts
    const colRes = await pool.query(
      `SELECT table_name, column_name, data_type, is_nullable, column_default
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND ((table_name = 'case_nodes' AND column_name = 'is_pivotal')
            OR (table_name = 'cases' AND column_name = 'max_attempts'))`,
    );
    const colMap = new Map(colRes.rows.map((r) => [`${r.table_name}.${r.column_name}`, r]));
    expect(colMap.get("case_nodes.is_pivotal")?.data_type).toBe("boolean");
    expect(colMap.get("case_nodes.is_pivotal")?.is_nullable).toBe("NO");
    expect(String(colMap.get("case_nodes.is_pivotal")?.column_default)).toMatch(/false/i);

    expect(colMap.get("cases.max_attempts")?.data_type).toBe("integer");
    expect(colMap.get("cases.max_attempts")?.is_nullable).toBe("YES");

    // (c) Enforce chk_cases_max_attempts_positive (rejects 0 and -1 with 23514; allows NULL and >= 1)
    const lectId = crypto.randomUUID();
    const courseId = crypto.randomUUID();
    const validCaseId = crypto.randomUUID();
    const nodeId = crypto.randomUUID();
    try {
      await pool.query(
        `INSERT INTO users (id, email, password_hash, full_name, role)
         VALUES ($1, $2, 'h', 'Lect V14', 'LECTURER')`,
        [lectId, `lect_v14_${lectId}@test.local`],
      );
      await pool.query(
        `INSERT INTO courses (id, name, course_code, lecturer_id) VALUES ($1, 'V14 Course', 'V1401', $2)`,
        [courseId, lectId],
      );

      for (const badMax of [0, -1]) {
        await expect(
          pool.query(
            `INSERT INTO cases (id, title, course_id, created_by, status, learning_mode, max_attempts)
             VALUES ($1, 'Invalid Max', $2, $3, 'DRAFT', 'BRANCHING_STUDY', $4)`,
            [crypto.randomUUID(), courseId, lectId, badMax],
          ),
        ).rejects.toMatchObject({ code: "23514" });
      }

      const insCase = await pool.query(
        `INSERT INTO cases (id, title, course_id, created_by, status, learning_mode, max_attempts)
         VALUES ($1, 'Valid Max', $2, $3, 'DRAFT', 'BRANCHING_STUDY', 2)
         RETURNING max_attempts`,
        [validCaseId, courseId, lectId],
      );
      expect(insCase.rows[0].max_attempts).toBe(2);

      const insNode = await pool.query(
        `INSERT INTO case_nodes (id, case_id, situation, is_terminal)
         VALUES ($1, $2, 'Default non-pivotal node', FALSE)
         RETURNING is_pivotal`,
        [nodeId, validCaseId],
      );
      expect(insNode.rows[0].is_pivotal).toBe(false);
    } finally {
      await pool.query(`DELETE FROM cases WHERE course_id = $1`, [courseId]);
      await pool.query(`DELETE FROM courses WHERE id = $1`, [courseId]);
      await pool.query(`DELETE FROM users WHERE id = $1`, [lectId]);
    }
  }, 30_000);

  it("11. should verify V15 adds cases.due_at & late_policy, is_late on attempts/submissions, and notifications + notification_deliveries tables (28 public base tables, Spec 025)", async () => {
    if (!isPostgresReachable) return;

    await runner.run();

    // (a) V1..V15 recorded in schema_migrations & 28 public base tables exist
    const migRes = await pool.query("SELECT version FROM schema_migrations");
    expect(migRes.rows.map((r) => r.version)).toEqual(
      expect.arrayContaining([
        "V1", "V2", "V3", "V4", "V5", "V6", "V7", "V8",
        "V9", "V10", "V11", "V12", "V13", "V14", "V15",
      ]),
    );

    const tablesRes = await pool.query(
      `SELECT table_name
         FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
        ORDER BY table_name ASC`,
    );
    const tableNames = tablesRes.rows.map((r) => r.table_name);
    expect(tableNames).toEqual(
      expect.arrayContaining(["notifications", "notification_deliveries", "schema_migrations"]),
    );
    expect(tableNames).toContain("auth_rate_windows");
    expect(tableNames).toContain("subject_catalog");
    expect(tableNames).toContain("case_source_snapshots");
    expect(tableNames).toHaveLength(28);

    // (b) Verify V15 columns on cases, branching_attempts, and review_study_submissions
    const colRes = await pool.query(
      `SELECT table_name, column_name, data_type, is_nullable, column_default
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND ((table_name = 'cases' AND column_name IN ('due_at', 'late_policy'))
            OR (table_name = 'branching_attempts' AND column_name = 'is_late')
            OR (table_name = 'review_study_submissions' AND column_name = 'is_late'))`,
    );
    const colMap = new Map(colRes.rows.map((r) => [`${r.table_name}.${r.column_name}`, r]));
    expect(colMap.get("cases.due_at")?.data_type).toBe("timestamp with time zone");
    expect(colMap.get("cases.due_at")?.is_nullable).toBe("YES");
    expect(colMap.get("cases.late_policy")?.is_nullable).toBe("NO");
    expect(String(colMap.get("cases.late_policy")?.column_default)).toContain("ALLOW_LATE_WITH_TAG");
    expect(colMap.get("branching_attempts.is_late")?.data_type).toBe("boolean");
    expect(colMap.get("branching_attempts.is_late")?.is_nullable).toBe("NO");
    expect(colMap.get("review_study_submissions.is_late")?.data_type).toBe("boolean");
    expect(colMap.get("review_study_submissions.is_late")?.is_nullable).toBe("NO");

    // (c) Enforce chk_cases_late_policy (23514) and uq_notification_delivery_once (23505)
    const lectId = crypto.randomUUID();
    const stuId = crypto.randomUUID();
    const courseId = crypto.randomUUID();
    const caseId = crypto.randomUUID();
    try {
      await pool.query(
        `INSERT INTO users (id, email, password_hash, full_name, role)
         VALUES ($1, $3, 'h', 'Lect V15', 'LECTURER'),
                ($2, $4, 'h', 'Stu V15', 'STUDENT')`,
        [lectId, stuId, `lect_v15_${lectId}@test.local`, `stu_v15_${stuId}@test.local`],
      );
      await pool.query(
        `INSERT INTO courses (id, name, course_code, lecturer_id) VALUES ($1, 'V15 Course', 'V1501', $2)`,
        [courseId, lectId],
      );

      await expect(
        pool.query(
          `INSERT INTO cases (id, title, course_id, created_by, status, learning_mode, late_policy)
           VALUES ($1, 'Invalid Late Policy', $2, $3, 'DRAFT', 'REVIEW_STUDY', 'AUTO_EXTEND')`,
          [crypto.randomUUID(), courseId, lectId],
        ),
      ).rejects.toMatchObject({ code: "23514" });

      await pool.query(
        `INSERT INTO cases (id, title, course_id, created_by, status, learning_mode, due_at, late_policy)
         VALUES ($1, 'V15 Deadline Case', $2, $3, 'PUBLISHED', 'REVIEW_STUDY', NOW() + INTERVAL '12 hours', 'CLOSE_AFTER_DEADLINE')`,
        [caseId, courseId, lectId],
      );

      await pool.query(
        `INSERT INTO notification_deliveries (case_id, user_id, reminder_window, channel)
         VALUES ($1, $2, '24H', 'IN_APP')`,
        [caseId, stuId],
      );

      await expect(
        pool.query(
          `INSERT INTO notification_deliveries (case_id, user_id, reminder_window, channel)
           VALUES ($1, $2, '24H', 'IN_APP')`,
          [caseId, stuId],
        ),
      ).rejects.toMatchObject({ code: "23505" });

      await expect(
        pool.query(
          `INSERT INTO notification_deliveries (case_id, user_id, reminder_window, channel)
           VALUES ($1, $2, '12H', 'IN_APP')`,
          [caseId, stuId],
        ),
      ).rejects.toMatchObject({ code: "23514" });
    } finally {
      await pool.query(`DELETE FROM cases WHERE course_id = $1`, [courseId]);
      await pool.query(`DELETE FROM courses WHERE id = $1`, [courseId]);
      await pool.query(`DELETE FROM users WHERE id = ANY($1::uuid[])`, [[lectId, stuId]]);
    }
  }, 30_000);

  it("12. should verify V17 adds nullable case_options.option_index, non-negative check, multiple historical NULLs, and deferrable unique reorder swaps", async () => {
    if (!isPostgresReachable) return;

    await runner.run();

    const migRes = await pool.query("SELECT version FROM schema_migrations");
    expect(migRes.rows.map((r) => r.version)).toEqual(
      expect.arrayContaining(["V16", "V17"]),
    );

    const colRes = await pool.query(
      `SELECT column_name, data_type, is_nullable
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'case_options'
          AND column_name = 'option_index'`,
    );
    expect(colRes.rows).toHaveLength(1);
    expect(colRes.rows[0].data_type).toBe("integer");
    expect(colRes.rows[0].is_nullable).toBe("YES");

    const lectId = crypto.randomUUID();
    const courseId = crypto.randomUUID();
    const caseId = crypto.randomUUID();
    const nodeId = crypto.randomUUID();
    try {
      await pool.query(
        `INSERT INTO users (id, email, password_hash, full_name, role)
         VALUES ($1, $2, 'h', 'Lect V17', 'LECTURER')`,
        [lectId, `lect_v17_${lectId}@test.local`],
      );
      await pool.query(
        `INSERT INTO courses (id, name, course_code, lecturer_id)
         VALUES ($1, 'V17 Course', 'V1701', $2)`,
        [courseId, lectId],
      );
      await pool.query(
        `INSERT INTO cases (id, title, course_id, created_by, status, learning_mode)
         VALUES ($1, 'V17 Case', $2, $3, 'DRAFT', 'BRANCHING_STUDY')`,
        [caseId, courseId, lectId],
      );
      await pool.query(
        `INSERT INTO case_nodes (id, case_id, situation, is_terminal)
         VALUES ($1, $2, 'V17 Root', FALSE)`,
        [nodeId, caseId],
      );

      // (a) Reject negative option_index (23514)
      await expect(
        pool.query(
          `INSERT INTO case_options (id, node_id, option_text, consequence, option_index)
           VALUES ($1, $2, 'Invalid negative', 'Consequence', -1)`,
          [crypto.randomUUID(), nodeId],
        ),
      ).rejects.toMatchObject({ code: "23514" });

      // (b) Permit multiple NULL historical rows on the same node
      const histA = crypto.randomUUID();
      const histB = crypto.randomUUID();
      await pool.query(
        `INSERT INTO case_options (id, node_id, option_text, consequence, option_index)
         VALUES ($1, $3, 'Historical Null 1', 'Consequence 1', NULL),
                ($2, $3, 'Historical Null 2', 'Consequence 2', NULL)`,
        [histA, histB, nodeId],
      );

      // (c) Permit in-transaction multi-row swap without transient 23505
      const opt0 = crypto.randomUUID();
      const opt1 = crypto.randomUUID();
      await pool.query(
        `INSERT INTO case_options (id, node_id, option_text, consequence, option_index)
         VALUES ($1, $3, 'Option Zero', 'Consequence 0', 0),
                ($2, $3, 'Option One', 'Consequence 1', 1)`,
        [opt0, opt1, nodeId],
      );

      const swapClient = await pool.connect();
      try {
        await swapClient.query("BEGIN");
        await swapClient.query("UPDATE case_options SET option_index = 1 WHERE id = $1", [opt0]);
        await swapClient.query("UPDATE case_options SET option_index = 0 WHERE id = $1", [opt1]);
        await swapClient.query("COMMIT");
      } catch (err) {
        await swapClient.query("ROLLBACK");
        throw err;
      } finally {
        swapClient.release();
      }

      const ordered = await pool.query(
        `SELECT id, option_index
           FROM case_options
          WHERE node_id = $1 AND option_index IS NOT NULL
          ORDER BY option_index ASC NULLS LAST, id ASC`,
        [nodeId],
      );
      expect(ordered.rows).toEqual([
        { id: opt1, option_index: 0 },
        { id: opt0, option_index: 1 },
      ]);

      // (d) Reject duplicate non-null (node_id, option_index) at transaction commit (23505)
      await expect(
        pool.query(
          `INSERT INTO case_options (id, node_id, option_text, consequence, option_index)
           VALUES ($1, $2, 'Duplicate zero', 'Consequence dup', 0)`,
          [crypto.randomUUID(), nodeId],
        ),
      ).rejects.toMatchObject({ code: "23505" });
    } finally {
      await pool.query(`DELETE FROM cases WHERE course_id = $1`, [courseId]);
      await pool.query(`DELETE FROM courses WHERE id = $1`, [courseId]);
      await pool.query(`DELETE FROM users WHERE id = $1`, [lectId]);
    }
  }, 30_000);
});
