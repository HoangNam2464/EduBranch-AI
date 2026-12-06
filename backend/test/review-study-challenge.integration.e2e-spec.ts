import request from "supertest";
import { Pool } from "pg";
import { randomBytes, randomUUID } from "crypto";
import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PassportModule } from "@nestjs/passport";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";

import { MigrationRunner } from "../src/common/database/migration-runner";
import { DatabaseService } from "../src/common/database/database.service";
import { AuditService } from "../src/common/audit/audit.service";
import { AiClientService } from "../src/common/ai-client/ai-client.service";
import { JwtAuthGuard } from "../src/modules/auth/jwt-auth.guard";
import { RolesGuard } from "../src/modules/auth/guards/roles.guard";
import { JwtStrategy } from "../src/modules/auth/jwt.strategy";
import { AuthService } from "../src/modules/auth/auth.service";
import { CaseController } from "../src/modules/case/case.controller";
import { CaseService } from "../src/modules/case/case.service";
import { CourseController } from "../src/modules/course/course.controller";
import { CourseService } from "../src/modules/course/course.service";
import { ReviewStudyController } from "../src/modules/review-study/review-study.controller";
import { ReviewStudyService } from "../src/modules/review-study/review-study.service";
import { LecturerFeedbackController } from "../src/modules/lecturer-feedback/lecturer-feedback.controller";
import { LecturerFeedbackService } from "../src/modules/lecturer-feedback/lecturer-feedback.service";
import { ChallengeSupportController } from "../src/modules/challenge-support/challenge-support.controller";
import { ChallengeSupportService } from "../src/modules/challenge-support/challenge-support.service";
import { BranchingAttemptController } from "../src/modules/branching-attempt/branching-attempt.controller";
import { BranchingAttemptService } from "../src/modules/branching-attempt/branching-attempt.service";
import { verifyPostgresOrFailClosed } from "./helpers/require-postgres";

/**
 * RCV-04 Real PostgreSQL 16 + Real NestJS HTTP Integration Suite [T020]
 *
 * Fail-closed when PostgreSQL is unavailable (Quickstart §3 DB-absent guard).
 * Generates a fresh per-suite isolated database (`rcv04_it_<hex>`) via validated
 * quoted PostgreSQL identifiers; never drops preexisting databases and never touches `edubranch_ai`.
 *
 * Covers:
 *  1. Manual REVIEW_STUDY authoring (POST /cases), editing (PUT /cases/:id), lifecycle guards (400 blank context/problem), 0 CASE_GENERATED audit rows.
 *  2. Student submission (D4-13 optional studentAnalysis -> NULL), RCV-03 direct-link parity, lecturer qualitative feedback (owner check), student reflection (premature/valid/duplicate/concurrent).
 *  3. Quickstart §7 E3/E4/E5 PG16 matrix (own/published, wrong owner 403, unpublished 404 INV-01).
 *  4. ReviewStudy D5 lock: PUBLISHED -> DRAFT blocked (409) when submissions exist, both FOR UPDATE lock acquisition orders via separate PG clients + barriers, edit-vs-approve race.
 *  5. Dual-mode AI Challenge Support (reasoningId XOR reviewSubmissionId), 400/403/404/409/502, course_id forwarding, concurrent create (23505 winner), Round 2 concurrent cap, reply-vs-complete race, upstream 502 zero-partial-DB-writes.
 */
const ISOLATED_DB_PATTERN = /^rcv04_it_[0-9a-f]{12}$/;

function buildFreshIsolatedDbName(): string {
  const name = `rcv04_it_${randomBytes(6).toString("hex")}`;
  if (!ISOLATED_DB_PATTERN.test(name)) {
    throw new Error(`Invalid isolated database identifier: ${name}`);
  }
  return name;
}

function quotePgIdentifier(ident: string): string {
  if (!ISOLATED_DB_PATTERN.test(ident)) {
    throw new Error(`Refusing unsafe PostgreSQL identifier: ${ident}`);
  }
  return `"${ident}"`;
}

describe("RCV-04 Review Study Lifecycle & Dual-Mode Challenge Support — Real PostgreSQL 16 E2E [T020]", () => {
  const DB_NAME = buildFreshIsolatedDbName();
  const QUOTED_DB_NAME = quotePgIdentifier(DB_NAME);

  const base = {
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.POSTGRES_PORT || 5432),
    user: process.env.POSTGRES_USER || "edubranch",
    password: process.env.POSTGRES_PASSWORD || "changeme_db_password",
    connectionTimeoutMillis: 2000,
  };
  const SECRET = "rcv04-integration-e2e-jwt-secret-min-32-chars";

  let pool: Pool | undefined;
  let app: INestApplication | undefined;
  let dbCreated = false;
  const realFetch = global.fetch;
  const fetchStub = jest.fn();
  const jwt = new JwtService({ secret: SECRET });

  const u = {
    lectA: randomUUID(),
    lectB: randomUUID(),
    stuEnrolled: randomUUID(),
    stuDirect: randomUUID(),
    stuOther: randomUUID(),
  };

  const courseActive = randomUUID();
  const courseArchived = randomUUID();
  const courseB = randomUUID();
  const auth: Record<keyof typeof u, string> = {
    lectA: "",
    lectB: "",
    stuEnrolled: "",
    stuDirect: "",
    stuOther: "",
  };

  const q = (text: string, params: unknown[] = []) => pool!.query(text, params);
  const http = () => request(app!.getHttpServer());

  /** Eagerly dispatches a Supertest request so it hits Express/PG immediately before awaiting. */
  function dispatch(req: request.Test): Promise<request.Response> {
    return new Promise((resolve, reject) => {
      req.end((err, res) => {
        if (err && !res) return reject(err);
        resolve(res);
      });
    });
  }

  /** Polls PostgreSQL's real lock wait graph until `expected` backend queries are blocked behind `blockerPid`. */
  async function waitForPgBlockers(blockerPid: number, expected: number, timeoutMs = 5000): Promise<number> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const res = await q(
        `WITH RECURSIVE waiting(pid) AS (
           SELECT pid
           FROM pg_stat_activity
           WHERE datname = current_database()
             AND $1 = ANY(pg_blocking_pids(pid))
           UNION
           SELECT a.pid
           FROM pg_stat_activity a
           JOIN waiting w ON w.pid = ANY(pg_blocking_pids(a.pid))
           WHERE a.datname = current_database()
         )
         SELECT COUNT(*)::int AS n FROM waiting`,
        [blockerPid],
      );
      if (Number(res.rows[0]?.n ?? 0) >= expected) {
        return Number(res.rows[0].n);
      }
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error(`Timed out waiting for ${expected} PG lock waiter(s) behind pid=${blockerPid}`);
  }

  /** Holds a real FOR UPDATE lock on `rowId`, queues two live Gateway requests in order, commits, and returns both HTTP responses. */
  async function runSerializedLockRace(
    lockSql: string,
    rowId: string,
    first: () => request.Test,
    second: () => request.Test,
  ): Promise<[request.Response, request.Response]> {
    const holder = await pool!.connect();
    let firstPromise: Promise<request.Response> | undefined;
    let secondPromise: Promise<request.Response> | undefined;
    try {
      await holder.query("BEGIN");
      const { rows: [{ pid }] } = await holder.query("SELECT pg_backend_pid() AS pid");
      await holder.query(lockSql, [rowId]);

      firstPromise = dispatch(first());
      firstPromise.catch(() => undefined);
      await waitForPgBlockers(pid, 1);

      secondPromise = dispatch(second());
      secondPromise.catch(() => undefined);
      await waitForPgBlockers(pid, 2);

      await holder.query("COMMIT");
      return await Promise.all([firstPromise, secondPromise]);
    } finally {
      await holder.query("ROLLBACK").catch(() => undefined);
      holder.release();
    }
  }

  function mockChallengeAi(counterQuestion: string, roundNumber: number) {
    fetchStub.mockImplementationOnce(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        counter_question: counterQuestion,
        round_number: roundNumber,
        is_final_round: roundNumber >= 2,
      }),
      text: async () =>
        JSON.stringify({
          counter_question: counterQuestion,
          round_number: roundNumber,
          is_final_round: roundNumber >= 2,
        }),
    }));
  }

  async function seedManualReviewCase(opts: {
    courseId?: string;
    lecturerId?: string;
    status?: "DRAFT" | "REVIEWED" | "APPROVED" | "PUBLISHED";
    title?: string;
    contextText?: string;
    problemText?: string;
  }) {
    const id = randomUUID();
    await q(
      `INSERT INTO cases (id, title, description, context_text, problem_text, course_id, created_by, status, learning_mode, root_node_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'REVIEW_STUDY',NULL)`,
      [
        id,
        opts.title ?? `Review Case ${id.slice(0, 6)}`,
        "Case description",
        opts.contextText ?? "Detailed clinical/business context for analysis.",
        opts.problemText ?? "Analyze the primary dilemma and trade-offs.",
        opts.courseId ?? courseActive,
        opts.lecturerId ?? u.lectA,
        opts.status ?? "PUBLISHED",
      ],
    );
    return id;
  }

  async function seedBranchingAttemptAndReasoning(studentId: string, caseStatus = "PUBLISHED") {
    const caseId = randomUUID();
    const rootId = randomUUID();
    const termId = randomUUID();
    const optId = randomUUID();
    const optAltId = randomUUID();
    const attemptId = randomUUID();
    const reasoningId = randomUUID();

    await q(
      `INSERT INTO cases (id, title, description, course_id, created_by, status, learning_mode)
       VALUES ($1,'Branching Case','desc',$2,$3,$4,'BRANCHING_STUDY')`,
      [caseId, courseActive, u.lectA, caseStatus],
    );
    await q(
      `INSERT INTO case_nodes (id, case_id, situation, is_terminal, node_index) VALUES
         ($1,$3,'Root dilemma situation text',FALSE,0),
         ($2,$3,'Terminal outcome situation text',TRUE,1)`,
      [rootId, termId, caseId],
    );
    await q(
      `INSERT INTO case_options (id, node_id, option_text, consequence, next_node_id) VALUES
         ($1,$3,'Option A escalation','Consequence A',$4),
         ($2,$3,'Option B deferral','Consequence B',$4)`,
      [optId, optAltId, rootId, termId],
    );
    await q(`UPDATE cases SET root_node_id = $1 WHERE id = $2`, [rootId, caseId]);
    await q(
      `INSERT INTO branching_attempts (id, student_id, case_id, attempt_number, current_node_id, outcome_node_id, is_completed, completed_at)
       VALUES ($1,$2,$3,1,$4,$4,TRUE,NOW())`,
      [attemptId, studentId, caseId, termId],
    );
    await q(
      `INSERT INTO student_reasoning (id, attempt_id, node_id, selected_option_id, reasoning_text)
       VALUES ($1,$2,$3,$4,$5)`,
      [
        reasoningId,
        attemptId,
        rootId,
        optId,
        "I selected escalation because regulatory deadlines require immediate disclosure.",
      ],
    );

    return { caseId, rootId, termId, optId, attemptId, reasoningId };
  }

  beforeAll(async () => {
    const admin = new Pool({ ...base, database: "postgres" });
    await verifyPostgresOrFailClosed(admin, "review-study-challenge.integration.e2e-spec");
    try {
      await admin.query(`CREATE DATABASE ${QUOTED_DB_NAME}`);
      dbCreated = true;
      pool = new Pool({ ...base, database: DB_NAME, max: 20 });
      await new MigrationRunner(pool).run();
    } finally {
      await admin.end().catch(() => undefined);
    }

    const db = {
      query: (text: string, params?: any[]) => pool!.query(text, params),
      getClient: () => pool!.connect(),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule.register({ defaultStrategy: "jwt" })],
      controllers: [
        CaseController,
        CourseController,
        ReviewStudyController,
        LecturerFeedbackController,
        ChallengeSupportController,
        BranchingAttemptController,
      ],
      providers: [
        JwtStrategy,
        AuthService,
        AuditService,
        CaseService,
        CourseService,
        ReviewStudyService,
        LecturerFeedbackService,
        ChallengeSupportService,
        BranchingAttemptService,
        { provide: JwtService, useValue: jwt },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, def?: any) =>
              key === "JWT_SECRET"
                ? SECRET
                : key === "AI_SERVICE_TIMEOUT_MS"
                  ? 400
                  : def,
          },
        },
        { provide: DatabaseService, useValue: db },
        AiClientService,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    const reflector = app.get(Reflector);
    app.useGlobalGuards(new JwtAuthGuard(reflector), new RolesGuard(reflector));
    await app.init();

    const users: Array<[keyof typeof u, string]> = [
      ["lectA", "LECTURER"],
      ["lectB", "LECTURER"],
      ["stuEnrolled", "STUDENT"],
      ["stuDirect", "STUDENT"],
      ["stuOther", "STUDENT"],
    ];
    for (const [key, role] of users) {
      await q(
        `INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1,$2,'h',$3,$4)`,
        [u[key], `${key}@rcv04.edu`, key, role],
      );
      auth[key] = `Bearer ${jwt.sign({ sub: u[key], email: `${key}@rcv04.edu`, role })}`;
    }

    await q(
      `INSERT INTO courses (id, name, description, course_code, lecturer_id, invite_code, invite_code_active, is_active)
       VALUES
         ($1,'Active Course','d','ACT-101',$4,'ACT101',TRUE,TRUE),
         ($2,'Archived Course','d','ARC-102',$4,'ARC102',FALSE,FALSE),
         ($3,'Other Lecturer Course','d','OTH-201',$5,'OTH201',TRUE,TRUE)`,
      [courseActive, courseArchived, courseB, u.lectA, u.lectB],
    );
    await q(`INSERT INTO course_enrollments (course_id, student_id) VALUES ($1, $2)`, [
      courseActive,
      u.stuEnrolled,
    ]);
  }, 60000);

  afterAll(async () => {
    global.fetch = realFetch;
    await app?.close().catch(() => undefined);
    if (pool) await pool.end().catch(() => undefined);
    if (dbCreated) {
      const admin = new Pool({ ...base, database: "postgres" });
      try {
        await admin.query(
          `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
          [DB_NAME],
        );
        await admin.query(`DROP DATABASE IF EXISTS ${QUOTED_DB_NAME}`);
      } finally {
        await admin.end().catch(() => undefined);
      }
    }
  });

  beforeEach(() => {
    fetchStub.mockReset();
    global.fetch = fetchStub as any;
  });

  afterEach(() => {
    global.fetch = realFetch;
  });

  describe("1. Manual REVIEW_STUDY Authoring, Editing & Lifecycle", () => {
    it("enforces RBAC, archived course 409, DTO bounds, 0 CASE_GENERATED audit rows, context/problem guards, and full transitions", async () => {
      // Student forbidden
      const stuCreate = await http()
        .post("/api/v1/cases")
        .set("Authorization", auth.stuEnrolled)
        .send({ courseId: courseActive, learningMode: "REVIEW_STUDY", title: "Forbidden" });
      expect(stuCreate.status).toBe(403);

      // Non-owner lecturer rejected per contract §1.1 (404 course not found or access denied)
      const lectBCreate = await http()
        .post("/api/v1/cases")
        .set("Authorization", auth.lectB)
        .send({ courseId: courseActive, learningMode: "REVIEW_STUDY", title: "Wrong owner" });
      expect(lectBCreate.status).toBe(404);

      // Archived course 409
      const archivedCreate = await http()
        .post("/api/v1/cases")
        .set("Authorization", auth.lectA)
        .send({ courseId: courseArchived, learningMode: "REVIEW_STUDY", title: "Archived" });
      expect(archivedCreate.status).toBe(409);

      // Invalid DTO bounds (blank title / invalid mode / explicit null / wrong type / over-length — R04-QG2-M01)
      const invalidDto = await http()
        .post("/api/v1/cases")
        .set("Authorization", auth.lectA)
        .send({ courseId: courseActive, learningMode: "BRANCHING_STUDY", title: "   " });
      expect(invalidDto.status).toBe(400);

      for (const field of ["description", "contextText", "problemText"] as const) {
        const nullFieldRes = await http()
          .post("/api/v1/cases")
          .set("Authorization", auth.lectA)
          .send({
            courseId: courseActive,
            learningMode: "REVIEW_STUDY",
            title: `Explicit null ${field}`,
            [field]: null,
          });
        expect(nullFieldRes.status).toBe(400);

        const wrongTypeRes = await http()
          .post("/api/v1/cases")
          .set("Authorization", auth.lectA)
          .send({
            courseId: courseActive,
            learningMode: "REVIEW_STUDY",
            title: `Wrong type ${field}`,
            [field]: 999,
          });
        expect(wrongTypeRes.status).toBe(400);
      }

      const overlongDescRes = await http()
        .post("/api/v1/cases")
        .set("Authorization", auth.lectA)
        .send({
          courseId: courseActive,
          learningMode: "REVIEW_STUDY",
          title: "Overlong description",
          description: "a".repeat(5001),
        });
      expect(overlongDescRes.status).toBe(400);

      // Valid Lecturer Manual Draft create with omitted optional fields
      const created = await http()
        .post("/api/v1/cases")
        .set("Authorization", auth.lectA)
        .send({ courseId: courseActive, learningMode: "REVIEW_STUDY", title: "Manual Review Draft" });
      expect(created.status).toBe(201);
      const caseId = created.body.data.id;
      expect(created.body.data).toMatchObject({
        status: "DRAFT",
        learning_mode: "REVIEW_STUDY",
        root_node_id: null,
      });

      // Valid Lecturer Manual Draft create with all optional strings provided
      const createdWithStrings = await http()
        .post("/api/v1/cases")
        .set("Authorization", auth.lectA)
        .send({
          courseId: courseActive,
          learningMode: "REVIEW_STUDY",
          title: "Manual Review Draft With Strings",
          description: "Short valid description",
          contextText: "Valid context text",
          problemText: "Valid problem text",
        });
      expect(createdWithStrings.status).toBe(201);
      expect(createdWithStrings.body.data).toMatchObject({
        description: "Short valid description",
        context_text: "Valid context text",
        problem_text: "Valid problem text",
      });

      // Zero CASE_GENERATED audit rows
      const auditCount = await q(
        `SELECT COUNT(*)::int AS n FROM audit_events WHERE target_id = $1 AND event_type = 'CASE_GENERATED'`,
        [caseId],
      );
      expect(auditCount.rows[0].n).toBe(0);

      // Cannot advance to REVIEWED with blank context_text / problem_text
      const blankAdvance = await http()
        .patch(`/api/v1/cases/${caseId}/status`)
        .set("Authorization", auth.lectA)
        .send({ status: "REVIEWED" });
      expect(blankAdvance.status).toBe(400);

      // Edit contextText + problemText via PUT /cases/:id
      const updated = await http()
        .put(`/api/v1/cases/${caseId}`)
        .set("Authorization", auth.lectA)
        .send({
          title: "Manual Review Draft Edited",
          contextText: "Background facts on supply chain disruption.",
          problemText: "Propose a resilient mitigation plan.",
        });
      expect(updated.status).toBe(200);
      expect(updated.body.data).toMatchObject({
        title: "Manual Review Draft Edited",
        context_text: "Background facts on supply chain disruption.",
        problem_text: "Propose a resilient mitigation plan.",
      });

      // Mode mismatch: BRANCHING_STUDY rejects contextText / problemText
      const branching = await seedBranchingAttemptAndReasoning(u.stuEnrolled, "DRAFT");
      const modeMismatch = await http()
        .put(`/api/v1/cases/${branching.caseId}`)
        .set("Authorization", auth.lectA)
        .send({ contextText: "Invalid field for branching" });
      expect(modeMismatch.status).toBe(400);

      // Legacy PUT on BRANCHING_STUDY still supports optional/null description per Contract §1.2
      const legacyPutBranching = await http()
        .put(`/api/v1/cases/${branching.caseId}`)
        .set("Authorization", auth.lectA)
        .send({ title: "Branching Legacy Update", description: null });
      expect(legacyPutBranching.status).toBe(200);
      expect(legacyPutBranching.body.data.description).toBeNull();

      // Complete DRAFT -> REVIEWED -> APPROVED -> PUBLISHED
      for (const nextStatus of ["REVIEWED", "APPROVED", "PUBLISHED"] as const) {
        const res = await http()
          .patch(`/api/v1/cases/${caseId}/status`)
          .set("Authorization", auth.lectA)
          .send({ status: nextStatus });
        expect(res.status).toBe(200);
        expect(res.body.data.status).toBe(nextStatus);
      }

      // Edit-vs-Approve race (both orders serialized on real PG FOR UPDATE wait graph, verifying final DB state)
      // Order 1: PUT edit wins lock first -> PATCH APPROVED runs second -> [200, 200], updated context persisted & APPROVED
      const raceCaseEditFirst = await seedManualReviewCase({
        status: "REVIEWED",
        contextText: "Original context A",
      });
      const [editFirstRes, approveSecondRes] = await runSerializedLockRace(
        `SELECT id FROM cases WHERE id = $1 FOR UPDATE`,
        raceCaseEditFirst,
        () =>
          http()
            .put(`/api/v1/cases/${raceCaseEditFirst}`)
            .set("Authorization", auth.lectA)
            .send({ contextText: "Updated context under lock." }),
        () =>
          http()
            .patch(`/api/v1/cases/${raceCaseEditFirst}/status`)
            .set("Authorization", auth.lectA)
            .send({ status: "APPROVED" }),
      );
      expect([editFirstRes.status, approveSecondRes.status]).toEqual([200, 200]);
      const rowEditFirst = (await q(`SELECT status, context_text FROM cases WHERE id = $1`, [raceCaseEditFirst])).rows[0];
      expect(rowEditFirst).toEqual({ status: "APPROVED", context_text: "Updated context under lock." });

      // Order 2: PATCH APPROVED wins lock first -> PUT edit blocked by FOR UPDATE re-check -> [200, 403], original context preserved
      const raceCaseApproveFirst = await seedManualReviewCase({
        status: "REVIEWED",
        contextText: "Original context B",
      });
      const [approveFirstRes, editSecondRes] = await runSerializedLockRace(
        `SELECT id FROM cases WHERE id = $1 FOR UPDATE`,
        raceCaseApproveFirst,
        () =>
          http()
            .patch(`/api/v1/cases/${raceCaseApproveFirst}/status`)
            .set("Authorization", auth.lectA)
            .send({ status: "APPROVED" }),
        () =>
          http()
            .put(`/api/v1/cases/${raceCaseApproveFirst}`)
            .set("Authorization", auth.lectA)
            .send({ contextText: "Stale edit must be rejected." }),
      );
      expect([approveFirstRes.status, editSecondRes.status]).toEqual([200, 403]);
      const rowApproveFirst = (
        await q(`SELECT status, context_text FROM cases WHERE id = $1`, [raceCaseApproveFirst])
      ).rows[0];
      expect(rowApproveFirst).toEqual({ status: "APPROVED", context_text: "Original context B" });
    });
  });

  describe("2. Student Submit (D4-13), Lecturer Feedback, Reflection, RCV-03 Direct-Link & E3/E4/E5 Matrix", () => {
    it("executes full 06.1 -> 06.2 -> 06.3 lifecycle and Quickstart §7 E3/E4/E5 PG16 security matrix", async () => {
      const caseA = await seedManualReviewCase({
        status: "PUBLISHED",
        title: "CASE-A-MARKER",
        contextText: "CASE-A context",
        problemText: "CASE-A problem",
      });
      const caseB = await seedManualReviewCase({
        status: "PUBLISHED",
        title: "CASE-B-MARKER",
        contextText: "CASE-B context",
        problemText: "CASE-B problem",
      });
      const caseUnpub = await seedManualReviewCase({
        status: "DRAFT",
        title: "CASE-UNPUB-MARKER",
        contextText: "SECRET-UNPUB-CONTEXT",
        problemText: "SECRET-UNPUB-PROBLEM",
      });

      // RCV-03 direct-link non-enrolled student can submit to PUBLISHED caseA; studentAnalysis optional (D4-13 -> A)
      const submitA = await http()
        .post(`/api/v1/cases/${caseA}/review-study/submit`)
        .set("Authorization", auth.stuDirect)
        .send({
          proposedSolution: "CASE-A Direct Student Solution text here.",
          reasoningText: "CASE-A Direct Student Reasoning text here.",
        });
      expect(submitA.status).toBe(201);
      const subAId = submitA.body.data.id;
      expect(submitA.body.data.studentAnalysis).toBeNull();
      expect(submitA.body.data.submissionStatus).toBe("SUBMITTED");

      // Duplicate submission -> 409
      const dupSubmit = await http()
        .post(`/api/v1/cases/${caseA}/review-study/submit`)
        .set("Authorization", auth.stuDirect)
        .send({
          proposedSolution: "Duplicate solution text",
          reasoningText: "Duplicate reasoning text",
        });
      expect(dupSubmit.status).toBe(409);

      // Premature reflection before feedback -> 409
      const prematureReflect = await http()
        .post(`/api/v1/review-study/submissions/${subAId}/reflection`)
        .set("Authorization", auth.stuDirect)
        .send({ reflectionText: "Premature reflection must be rejected." });
      expect(prematureReflect.status).toBe(409);

      // Lecturer ownership: lectB -> 403, lectA -> 201
      const wrongLectFb = await http()
        .post("/api/v1/lecturer-feedback")
        .set("Authorization", auth.lectB)
        .send({ reviewSubmissionId: subAId, feedbackText: "Unauthorized feedback text" });
      expect(wrongLectFb.status).toBe(403);

      const lectFb = await http()
        .post("/api/v1/lecturer-feedback")
        .set("Authorization", auth.lectA)
        .send({
          reviewSubmissionId: subAId,
          feedbackText: "FEEDBACK-MARKER-A qualitative commentary.",
        });
      expect(lectFb.status).toBe(201);

      // E3 returns stored caseId/studentId for published own submission
      const e3Own = await http()
        .get(`/api/v1/review-study/submissions/${subAId}`)
        .set("Authorization", auth.stuDirect);
      expect(e3Own.status).toBe(200);
      expect(e3Own.body.data).toMatchObject({
        id: subAId,
        caseId: caseA,
        studentId: u.stuDirect,
        submissionStatus: "REVIEWED",
      });

      // E5 returns stored feedback for own published submission
      const e5Own = await http()
        .get(`/api/v1/review-study/submissions/${subAId}/feedback`)
        .set("Authorization", auth.stuDirect);
      expect(e5Own.status).toBe(200);
      expect(e5Own.body.data.feedback.feedbackText).toContain("FEEDBACK-MARKER-A");

      // Wrong owner on E3/E4/E5 -> 403
      const e3Wrong = await http()
        .get(`/api/v1/review-study/submissions/${subAId}`)
        .set("Authorization", auth.stuOther);
      const e4Wrong = await http()
        .post(`/api/v1/review-study/submissions/${subAId}/reflection`)
        .set("Authorization", auth.stuOther)
        .send({ reflectionText: "Wrong owner reflection attempt." });
      const e5Wrong = await http()
        .get(`/api/v1/review-study/submissions/${subAId}/feedback`)
        .set("Authorization", auth.stuOther);
      expect(e3Wrong.status).toBe(403);
      expect(e4Wrong.status).toBe(403);
      expect(e5Wrong.status).toBe(403);

      // Submit on caseB too (to distinguish caseA vs caseB markers)
      const submitB = await http()
        .post(`/api/v1/cases/${caseB}/review-study/submit`)
        .set("Authorization", auth.stuDirect)
        .send({
          proposedSolution: "CASE-B Solution marker.",
          reasoningText: "CASE-B Reasoning marker.",
        });
      expect(submitB.status).toBe(201);
      expect(submitB.body.data.caseId).toBe(caseB);

      // Unpublished submission target: seed row directly to verify E3/E4/E5 reject 404 per INV-01
      const unpubSubId = randomUUID();
      await q(
        `INSERT INTO review_study_submissions (id, student_id, case_id, proposed_solution, reasoning_text, submission_status)
         VALUES ($1,$2,$3,'Unpub sol text','Unpub reasoning text','REVIEWED')`,
        [unpubSubId, u.stuDirect, caseUnpub],
      );
      expect(
        (await http().get(`/api/v1/review-study/submissions/${unpubSubId}`).set("Authorization", auth.stuDirect)).status,
      ).toBe(404);
      expect(
        (await http().get(`/api/v1/review-study/submissions/${unpubSubId}/feedback`).set("Authorization", auth.stuDirect)).status,
      ).toBe(404);
      expect(
        (
          await http()
            .post(`/api/v1/review-study/submissions/${unpubSubId}/reflection`)
            .set("Authorization", auth.stuDirect)
            .send({ reflectionText: "Should not reflect on DRAFT case." })
        ).status,
      ).toBe(404);

      // Concurrent student reflection on subAId: single 200 REFLECTED winner + 409 loser
      const [ref1, ref2] = await Promise.all([
        http()
          .post(`/api/v1/review-study/submissions/${subAId}/reflection`)
          .set("Authorization", auth.stuDirect)
          .send({ reflectionText: "Concurrent reflection attempt one." }),
        http()
          .post(`/api/v1/review-study/submissions/${subAId}/reflection`)
          .set("Authorization", auth.stuDirect)
          .send({ reflectionText: "Concurrent reflection attempt two." }),
      ]);
      expect([ref1.status, ref2.status].sort()).toEqual([200, 409]);

      // Duplicate reflection after REFLECTED -> 409
      const dupRef = await http()
        .post(`/api/v1/review-study/submissions/${subAId}/reflection`)
        .set("Authorization", auth.stuDirect)
        .send({ reflectionText: "Subsequent duplicate reflection." });
      expect(dupRef.status).toBe(409);
    });
  });

  describe("3. ReviewStudy D5 Publish Lock & Both FOR UPDATE Acquisition Orders", () => {
    it("allows PUBLISHED -> DRAFT with 0 submissions and blocks with 409 when >= 1 submission exists", async () => {
      const emptyCase = await seedManualReviewCase({ status: "PUBLISHED" });
      const revertEmpty = await http()
        .patch(`/api/v1/cases/${emptyCase}/status`)
        .set("Authorization", auth.lectA)
        .send({ status: "DRAFT" });
      expect(revertEmpty.status).toBe(200);
      expect(revertEmpty.body.data.status).toBe("DRAFT");

      const submittedCase = await seedManualReviewCase({ status: "PUBLISHED" });
      const submitRes = await http()
        .post(`/api/v1/cases/${submittedCase}/review-study/submit`)
        .set("Authorization", auth.stuEnrolled)
        .send({
          proposedSolution: "Solution locking case from revert.",
          reasoningText: "Reasoning locking case from revert.",
        });
      expect(submitRes.status).toBe(201);

      const blockedRevert = await http()
        .patch(`/api/v1/cases/${submittedCase}/status`)
        .set("Authorization", auth.lectA)
        .send({ status: "DRAFT" });
      expect(blockedRevert.status).toBe(409);
    });

    it("serializes BOTH FOR UPDATE lock acquisition orders deterministically using real PG wait graph", async () => {
      // Order A: Submit queues first, Revert queues second -> [201, 409]; DB stays PUBLISHED with 1 submission
      const caseOrderA = await seedManualReviewCase({ status: "PUBLISHED" });
      const [submitARes, revertARes] = await runSerializedLockRace(
        `SELECT id FROM cases WHERE id = $1 FOR UPDATE`,
        caseOrderA,
        () =>
          http()
            .post(`/api/v1/cases/${caseOrderA}/review-study/submit`)
            .set("Authorization", auth.stuEnrolled)
            .send({
              proposedSolution: "Order A real Gateway solution text",
              reasoningText: "Order A real Gateway reasoning text",
            }),
        () =>
          http()
            .patch(`/api/v1/cases/${caseOrderA}/status`)
            .set("Authorization", auth.lectA)
            .send({ status: "DRAFT" }),
      );
      expect([submitARes.status, revertARes.status]).toEqual([201, 409]);
      const rowA = (
        await q(
          `SELECT c.status, (SELECT COUNT(*)::int FROM review_study_submissions s WHERE s.case_id = c.id) AS n
           FROM cases c WHERE c.id = $1`,
          [caseOrderA],
        )
      ).rows[0];
      expect(rowA).toEqual({ status: "PUBLISHED", n: 1 });

      // Order B: Revert queues first, Submit queues second -> [200, 404]; DB becomes DRAFT with 0 submissions
      const caseOrderB = await seedManualReviewCase({ status: "PUBLISHED" });
      const [revertBRes, submitBRes] = await runSerializedLockRace(
        `SELECT id FROM cases WHERE id = $1 FOR UPDATE`,
        caseOrderB,
        () =>
          http()
            .patch(`/api/v1/cases/${caseOrderB}/status`)
            .set("Authorization", auth.lectA)
            .send({ status: "DRAFT" }),
        () =>
          http()
            .post(`/api/v1/cases/${caseOrderB}/review-study/submit`)
            .set("Authorization", auth.stuEnrolled)
            .send({
              proposedSolution: "Order B blocked Gateway solution",
              reasoningText: "Order B blocked Gateway reasoning",
            }),
      );
      expect([revertBRes.status, submitBRes.status]).toEqual([200, 404]);
      const rowB = (
        await q(
          `SELECT c.status, (SELECT COUNT(*)::int FROM review_study_submissions s WHERE s.case_id = c.id) AS n
           FROM cases c WHERE c.id = $1`,
          [caseOrderB],
        )
      ).rows[0];
      expect(rowB).toEqual({ status: "DRAFT", n: 0 });
    });
  });

  describe("4. Dual-Mode AI Challenge Support (XOR, Isolation, 2-Round Cap & Races)", () => {
    it("supports both BRANCHING_STUDY and REVIEW_STUDY targets, validates XOR/UUID/ownership/PUBLISHED/caseId, and forwards course_id", async () => {
      const branching = await seedBranchingAttemptAndReasoning(u.stuEnrolled, "PUBLISHED");
      const reviewCase = await seedManualReviewCase({ status: "PUBLISHED" });
      const otherCase = await seedManualReviewCase({ status: "PUBLISHED" });

      const subRes = await http()
        .post(`/api/v1/cases/${reviewCase}/review-study/submit`)
        .set("Authorization", auth.stuEnrolled)
        .send({
          studentAnalysis: "Initial optional analysis",
          proposedSolution: "Adopt dual-supplier redundancy.",
          reasoningText: "Redundancy lowers single-vendor shock exposure.",
        });
      const reviewSubId = subRes.body.data.id;

      // XOR 0 / 2 / malformed UUID / explicit null
      expect(
        (await http().post("/api/v1/challenge-support/sessions").set("Authorization", auth.stuEnrolled).send({})).status,
      ).toBe(400);
      expect(
        (
          await http()
            .post("/api/v1/challenge-support/sessions")
            .set("Authorization", auth.stuEnrolled)
            .send({ reasoningId: branching.reasoningId, reviewSubmissionId: reviewSubId })
        ).status,
      ).toBe(400);
      expect(
        (
          await http()
            .post("/api/v1/challenge-support/sessions")
            .set("Authorization", auth.stuEnrolled)
            .send({ reasoningId: "bad-uuid" })
        ).status,
      ).toBe(400);
      expect(
        (
          await http()
            .post("/api/v1/challenge-support/sessions")
            .set("Authorization", auth.stuEnrolled)
            .send({ reasoningId: null })
        ).status,
      ).toBe(400);
      expect(
        (
          await http()
            .post("/api/v1/challenge-support/sessions")
            .set("Authorization", auth.stuEnrolled)
            .send({ reviewSubmissionId: null })
        ).status,
      ).toBe(400);

      // Wrong-mode target mismatch: review_study_submissions row linked to a BRANCHING_STUDY case -> 400
      const wrongModeSubId = randomUUID();
      await q(
        `INSERT INTO review_study_submissions (id, student_id, case_id, proposed_solution, reasoning_text, submission_status)
         VALUES ($1,$2,$3,'Wrong mode solution text','Wrong mode reasoning text','SUBMITTED')`,
        [wrongModeSubId, u.stuEnrolled, branching.caseId],
      );
      expect(
        (
          await http()
            .post("/api/v1/challenge-support/sessions")
            .set("Authorization", auth.stuEnrolled)
            .send({ reviewSubmissionId: wrongModeSubId })
        ).status,
      ).toBe(400);

      // Mismatched stored join: student_reasoning row whose node_id belongs to a different case -> 404 fail-closed
      const otherBranching = await seedBranchingAttemptAndReasoning(u.stuEnrolled, "PUBLISHED");
      const badJoinReasoningId = randomUUID();
      await q(
        `INSERT INTO student_reasoning (id, attempt_id, node_id, selected_option_id, reasoning_text)
         VALUES ($1,$2,$3,$4,'Cross-case mismatched node join')`,
        [badJoinReasoningId, branching.attemptId, otherBranching.rootId, otherBranching.optId],
      );
      expect(
        (
          await http()
            .post("/api/v1/challenge-support/sessions")
            .set("Authorization", auth.stuEnrolled)
            .send({ reasoningId: badJoinReasoningId })
        ).status,
      ).toBe(404);

      // Wrong owner -> 403
      expect(
        (
          await http()
            .post("/api/v1/challenge-support/sessions")
            .set("Authorization", auth.stuOther)
            .send({ reviewSubmissionId: reviewSubId })
        ).status,
      ).toBe(403);

      // Wrong caseId -> 400
      expect(
        (
          await http()
            .post("/api/v1/challenge-support/sessions")
            .set("Authorization", auth.stuEnrolled)
            .send({ reviewSubmissionId: reviewSubId, caseId: otherCase })
        ).status,
      ).toBe(400);

      // Unpublished case -> 403
      const unpubBranch = await seedBranchingAttemptAndReasoning(u.stuEnrolled, "DRAFT");
      expect(
        (
          await http()
            .post("/api/v1/challenge-support/sessions")
            .set("Authorization", auth.stuEnrolled)
            .send({ reasoningId: unpubBranch.reasoningId })
        ).status,
      ).toBe(403);

      // Branching create -> forwards course_id & returns additive fields
      mockChallengeAi("What evidence supports escalation?", 1);
      const bSessionRes = await http()
        .post("/api/v1/challenge-support/sessions")
        .set("Authorization", auth.stuEnrolled)
        .send({ reasoningId: branching.reasoningId, caseId: branching.caseId });
      expect(bSessionRes.status).toBe(200);
      expect(bSessionRes.body.data).toMatchObject({
        caseId: branching.caseId,
        learningMode: "BRANCHING_STUDY",
        attemptId: branching.attemptId,
        currentRound: 1,
        isCompleted: false,
      });
      const bAiReq = JSON.parse(String(fetchStub.mock.calls[0][1]?.body ?? "{}"));
      expect(bAiReq.course_id).toBe(courseActive);
      expect(bAiReq.reasoning_id).toBe(branching.reasoningId);

      // Review Study create (plus idempotent concurrent duplicate -> single winner session id)
      mockChallengeAi("What is the hidden cost of dual sourcing?", 1);
      mockChallengeAi("Duplicate concurrent call ignored cleanly?", 1);
      const [rCreate1, rCreate2] = await Promise.all([
        http()
          .post("/api/v1/challenge-support/sessions")
          .set("Authorization", auth.stuEnrolled)
          .send({ reviewSubmissionId: reviewSubId, caseId: reviewCase }),
        http()
          .post("/api/v1/challenge-support/sessions")
          .set("Authorization", auth.stuEnrolled)
          .send({ reviewSubmissionId: reviewSubId, caseId: reviewCase }),
      ]);
      expect(rCreate1.status).toBe(200);
      expect(rCreate2.status).toBe(200);
      expect(rCreate1.body.data.id).toBe(rCreate2.body.data.id);
      const rSessionId = rCreate1.body.data.id;
      expect(rCreate1.body.data).toMatchObject({
        caseId: reviewCase,
        learningMode: "REVIEW_STUDY",
        attemptId: null,
        reviewSubmissionId: reviewSubId,
      });

      // Whitespace-only reply rejected with 400
      const wsReply = await http()
        .post(`/api/v1/challenge-support/sessions/${rSessionId}/replies`)
        .set("Authorization", auth.stuEnrolled)
        .send({ reply: "   " });
      expect(wsReply.status).toBe(400);

      // Concurrent Round 2 reply: single 200 winner, loser 409 MAX_ROUNDS_REACHED
      mockChallengeAi("How would you monitor supplier SLA drift?", 2);
      mockChallengeAi("Second concurrent call blocked?", 2);
      const [rep1, rep2] = await Promise.all([
        http()
          .post(`/api/v1/challenge-support/sessions/${rSessionId}/replies`)
          .set("Authorization", auth.stuEnrolled)
          .send({ reply: "Dual sourcing trades unit price for continuity." }),
        http()
          .post(`/api/v1/challenge-support/sessions/${rSessionId}/replies`)
          .set("Authorization", auth.stuEnrolled)
          .send({ reply: "Competing concurrent Round 2 reply." }),
      ]);
      expect([rep1.status, rep2.status].sort()).toEqual([200, 409]);

      // Round 3 rejected with 409 MAX_ROUNDS_REACHED
      const round3 = await http()
        .post(`/api/v1/challenge-support/sessions/${rSessionId}/replies`)
        .set("Authorization", auth.stuEnrolled)
        .send({ reply: "Round 3 forbidden" });
      expect(round3.status).toBe(409);

      // Early complete + subsequent reply -> 409
      const bSessionId = bSessionRes.body.data.id;
      const earlyComplete = await http()
        .post(`/api/v1/challenge-support/sessions/${bSessionId}/complete`)
        .set("Authorization", auth.stuEnrolled);
      expect(earlyComplete.status).toBe(200);
      expect(earlyComplete.body.data).toMatchObject({ currentRound: 1, isCompleted: true });

      const replyAfterComplete = await http()
        .post(`/api/v1/challenge-support/sessions/${bSessionId}/replies`)
        .set("Authorization", auth.stuEnrolled)
        .send({ reply: "Late reply after complete" });
      expect(replyAfterComplete.status).toBe(409);
    });

    it.each([
      ["BRANCHING_STUDY", " 90% ", "What threshold would change your plan?"],
      ["BRANCHING_STUDY", "8/10", "Ngưỡng nào sẽ làm em đổi phương án?"],
      ["REVIEW_STUDY", "0.82", "What threshold would change your plan?"],
      ["REVIEW_STUDY", "15%", "Ngưỡng nào sẽ làm em đổi phương án?"],
    ])("forwards and persists a numeric reply in %s (%s) [R04-QG2-H02]", async (mode, reply, firstQuestion) => {
      let target: { caseId: string; reasoningId?: string; reviewSubmissionId?: string };
      if (mode === "BRANCHING_STUDY") {
        const { caseId, reasoningId } = await seedBranchingAttemptAndReasoning(u.stuEnrolled, "PUBLISHED");
        target = { caseId, reasoningId };
      } else {
        const caseId = await seedManualReviewCase({ status: "PUBLISHED" });
        const submission = await http()
          .post(`/api/v1/cases/${caseId}/review-study/submit`)
          .set("Authorization", auth.stuEnrolled)
          .send({ proposedSolution: "Compare two suppliers.", reasoningText: "Use payment reliability as a criterion." });
        expect(submission.status).toBe(201);
        target = { caseId, reviewSubmissionId: submission.body.data.id };
      }
      mockChallengeAi(firstQuestion, 1);
      const created = await http().post("/api/v1/challenge-support/sessions")
        .set("Authorization", auth.stuEnrolled).send(target);
      expect(created.status).toBe(200);
      const sessionId = created.body.data.id;
      const url = `/api/v1/challenge-support/sessions/${sessionId}/replies`;
      fetchStub.mockClear();
      for (const invalid of ["", " \t\n", "7".repeat(1001), 90, null]) {
        const result = await http().post(url).set("Authorization", auth.stuEnrolled).send({ reply: invalid });
        expect(result.status).toBe(400);
      }
      expect(fetchStub).not.toHaveBeenCalled();
      const secondQuestion = firstQuestion.startsWith("What")
        ? "How would you verify the figure you gave?" : "Em sẽ kiểm chứng số liệu vừa nêu bằng cách nào?";
      mockChallengeAi(secondQuestion, 2);
      const result = await http().post(url).set("Authorization", auth.stuEnrolled).send({ reply });
      expect(result.status).toBe(200);
      expect(result.body.data).toMatchObject({ learningMode: mode, currentRound: 2, isCompleted: true });
      expect(fetchStub).toHaveBeenCalledTimes(1);
      expect(JSON.parse(String(fetchStub.mock.calls[0][1]?.body))).toMatchObject({
        round_number: 2,
        previous_exchange: [
          { role: "CHALLENGE_SUPPORT", content: firstQuestion },
          { role: "STUDENT", content: reply.trim() },
        ],
      });
      const transcript = await q(
        `SELECT role, content FROM challenge_messages WHERE session_id = $1
         ORDER BY round_number, CASE WHEN role = 'STUDENT' THEN 1 ELSE 0 END`,
        [sessionId],
      );
      expect(transcript.rows).toEqual([
        { role: "CHALLENGE_SUPPORT", content: firstQuestion },
        { role: "STUDENT", content: reply.trim() },
        { role: "CHALLENGE_SUPPORT", content: secondQuestion },
      ]);
    });

    it("serializes BOTH reply-vs-complete lock orders on real PG wait graph (R04-QG2-M02)", async () => {
      async function createFreshReviewSession() {
        const cId = await seedManualReviewCase({ status: "PUBLISHED" });
        const sRes = await http()
          .post(`/api/v1/cases/${cId}/review-study/submit`)
          .set("Authorization", auth.stuEnrolled)
          .send({
            proposedSolution: "Solution for reply/complete race.",
            reasoningText: "Reasoning for reply/complete race.",
          });
        expect(sRes.status).toBe(201);
        mockChallengeAi("Round 1 race question?", 1);
        const csRes = await http()
          .post("/api/v1/challenge-support/sessions")
          .set("Authorization", auth.stuEnrolled)
          .send({ reviewSubmissionId: sRes.body.data.id, caseId: cId });
        expect(csRes.status).toBe(200);
        return csRes.body.data.id as string;
      }

      // Order 1: Reply wins lock first, Complete runs second -> [200, 200], round=2, is_completed=true, messages=3
      const sessReplyFirst = await createFreshReviewSession();
      mockChallengeAi("Round 2 race winner question?", 2);
      const [replyFirstRes, completeSecondRes] = await runSerializedLockRace(
        `SELECT id FROM challenge_support_sessions WHERE id = $1 FOR UPDATE`,
        sessReplyFirst,
        () =>
          http()
            .post(`/api/v1/challenge-support/sessions/${sessReplyFirst}/replies`)
            .set("Authorization", auth.stuEnrolled)
            .send({ reply: "Reply queued first on lock." }),
        () =>
          http()
            .post(`/api/v1/challenge-support/sessions/${sessReplyFirst}/complete`)
            .set("Authorization", auth.stuEnrolled),
      );
      expect([replyFirstRes.status, completeSecondRes.status]).toEqual([200, 200]);
      const rowReplyFirst = (
        await q(
          `SELECT s.current_round, s.is_completed,
                  (SELECT COUNT(*)::int FROM challenge_messages m WHERE m.session_id = s.id) AS msg_count
           FROM challenge_support_sessions s WHERE s.id = $1`,
          [sessReplyFirst],
        )
      ).rows[0];
      expect(rowReplyFirst).toEqual({ current_round: 2, is_completed: true, msg_count: 3 });

      // Order 2: Complete wins lock first, Reply fails closed -> [200, 409], round=1, is_completed=true, messages=1
      const sessCompleteFirst = await createFreshReviewSession();
      mockChallengeAi("Round 2 losing reply question?", 2);
      const [completeFirstRes, replySecondRes] = await runSerializedLockRace(
        `SELECT id FROM challenge_support_sessions WHERE id = $1 FOR UPDATE`,
        sessCompleteFirst,
        () =>
          http()
            .post(`/api/v1/challenge-support/sessions/${sessCompleteFirst}/complete`)
            .set("Authorization", auth.stuEnrolled),
        () =>
          http()
            .post(`/api/v1/challenge-support/sessions/${sessCompleteFirst}/replies`)
            .set("Authorization", auth.stuEnrolled)
            .send({ reply: "Reply queued second after complete." }),
      );
      expect([completeFirstRes.status, replySecondRes.status]).toEqual([200, 409]);
      const rowCompleteFirst = (
        await q(
          `SELECT s.current_round, s.is_completed,
                  (SELECT COUNT(*)::int FROM challenge_messages m WHERE m.session_id = s.id) AS msg_count
           FROM challenge_support_sessions s WHERE s.id = $1`,
          [sessCompleteFirst],
        )
      ).rows[0];
      expect(rowCompleteFirst).toEqual({ current_round: 1, is_completed: true, msg_count: 1 });
    });

    it("fails closed with 502 AI_SERVICE_UNAVAILABLE (0 retries on policy rejection) and leaves ZERO partial DB rows in BOTH Round 1 and Round 2", async () => {
      const reviewCase = await seedManualReviewCase({ status: "PUBLISHED" });
      const subRes = await http()
        .post(`/api/v1/cases/${reviewCase}/review-study/submit`)
        .set("Authorization", auth.stuEnrolled)
        .send({
          proposedSolution: "Solution for 502 rollback test.",
          reasoningText: "Reasoning for 502 rollback test.",
        });
      const subId = subRes.body.data.id;

      // Round 1 AI policy rejection (503 CHALLENGE_OUTPUT_REJECTED) -> Gateway 502, strictly 1 AI call, 0 sessions & 0 messages
      fetchStub.mockImplementationOnce(async () => ({
        ok: false,
        status: 503,
        json: async () => ({ detail: { code: "CHALLENGE_OUTPUT_REJECTED" } }),
        text: async () => JSON.stringify({ detail: { code: "CHALLENGE_OUTPUT_REJECTED" } }),
      }));

      const failR1 = await http()
        .post("/api/v1/challenge-support/sessions")
        .set("Authorization", auth.stuEnrolled)
        .send({ reviewSubmissionId: subId, caseId: reviewCase });
      expect(failR1.status).toBe(502);
      expect(failR1.body.code).toBe("AI_SERVICE_UNAVAILABLE");
      expect(fetchStub).toHaveBeenCalledTimes(1);

      const sessionRows = await q(
        `SELECT COUNT(*)::int AS n FROM challenge_support_sessions WHERE review_submission_id = $1`,
        [subId],
      );
      expect(sessionRows.rows[0].n).toBe(0);

      // Now create Round 1 cleanly, then fail Round 2 with 503 CHALLENGE_OUTPUT_REJECTED -> 502, 1 AI call, DB stays R1/incomplete/1 msg
      fetchStub.mockReset();
      mockChallengeAi("What evidence backs your liquidity buffer?", 1);
      const okR1 = await http()
        .post("/api/v1/challenge-support/sessions")
        .set("Authorization", auth.stuEnrolled)
        .send({ reviewSubmissionId: subId, caseId: reviewCase });
      expect(okR1.status).toBe(200);
      const sessionId = okR1.body.data.id;

      fetchStub.mockReset();
      fetchStub.mockImplementationOnce(async () => ({
        ok: false,
        status: 503,
        json: async () => ({ detail: { code: "CHALLENGE_OUTPUT_REJECTED" } }),
        text: async () => JSON.stringify({ detail: { code: "CHALLENGE_OUTPUT_REJECTED" } }),
      }));

      const failR2 = await http()
        .post(`/api/v1/challenge-support/sessions/${sessionId}/replies`)
        .set("Authorization", auth.stuEnrolled)
        .send({ reply: "We maintain 60 days of cash reserves." });
      expect(failR2.status).toBe(502);
      expect(failR2.body.code).toBe("AI_SERVICE_UNAVAILABLE");
      expect(fetchStub).toHaveBeenCalledTimes(1);

      const r2State = (
        await q(
          `SELECT s.current_round, s.is_completed,
                  (SELECT COUNT(*)::int FROM challenge_messages m WHERE m.session_id = s.id) AS msg_count
           FROM challenge_support_sessions s WHERE s.id = $1`,
          [sessionId],
        )
      ).rows[0];
      expect(r2State).toEqual({ current_round: 1, is_completed: false, msg_count: 1 });
    });
  });
});
