import request from "supertest";
import { Pool } from "pg";
import { randomUUID } from "crypto";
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
import { StudentController } from "../src/modules/course/student.controller";
import { CourseService } from "../src/modules/course/course.service";
import { BranchingAttemptController } from "../src/modules/branching-attempt/branching-attempt.controller";
import { BranchingAttemptService } from "../src/modules/branching-attempt/branching-attempt.service";
import { ReasoningController } from "../src/modules/reasoning/reasoning.controller";
import { ReasoningService } from "../src/modules/reasoning/reasoning.service";
import { ReviewStudyController } from "../src/modules/review-study/review-study.controller";
import { ReviewStudyService } from "../src/modules/review-study/review-study.service";
import { verifyPostgresOrFailClosed } from "./helpers/require-postgres";

/**
 * Spec 023 (SLICE-05) — Case Versioning Lineage (`v1, v2...`), Student Routing (`D1–D5`),
 * and Review Study `case_group_id` Uniqueness (`C6`) — Real HTTP + PostgreSQL 16 E2E.
 */
describe("Case Versioning Lineage, Student Routing & Review Study C6 — Real HTTP on PostgreSQL 16 (Spec 023)", () => {
  const base = {
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.POSTGRES_PORT || 5432),
    user: process.env.POSTGRES_USER || "edubranch",
    password: process.env.POSTGRES_PASSWORD || "changeme_db_password",
    connectionTimeoutMillis: 2000,
  };
  const DB_NAME = `edubranch_case_versioning_it_${process.pid}`;
  const SECRET = "case-versioning-it-jwt-secret-at-least-32-characters";

  let pool: Pool | undefined;
  let app: INestApplication | undefined;
  let reachable = false;
  const jwt = new JwtService({ secret: SECRET });

  const u = {
    lectA: randomUUID(),
    lectB: randomUUID(),
    stuA: randomUUID(),
    stuB: randomUUID(),
    admin: randomUUID(),
  };
  const courseA = randomUUID();
  const auth: Record<keyof typeof u, string> = {
    lectA: "",
    lectB: "",
    stuA: "",
    stuB: "",
    admin: "",
  };

  const q = (t: string, p: unknown[] = []) => pool!.query(t, p);
  const http = () => request(app!.getHttpServer());

  beforeAll(async () => {
    const admin0 = new Pool({ ...base, database: "postgres" });
    const ok = await verifyPostgresOrFailClosed(admin0, "case-versioning.integration.e2e-spec");
    if (!ok) {
      await admin0.end().catch(() => undefined);
      return;
    }
    try {
      await admin0.query(`DROP DATABASE IF EXISTS "${DB_NAME}"`);
      await admin0.query(`CREATE DATABASE "${DB_NAME}"`);
      pool = new Pool({ ...base, database: DB_NAME, max: 10 });
      await pool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
      await pool.query("CREATE EXTENSION IF NOT EXISTS vector");
      await new MigrationRunner(pool).run();
      reachable = true;
    } finally {
      await admin0.end().catch(() => undefined);
    }

    const db = { query: (t: string, p?: any[]) => pool!.query(t, p), getClient: () => pool!.connect() };
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule.register({ defaultStrategy: "jwt" })],
      controllers: [
        CaseController,
        CourseController,
        StudentController,
        BranchingAttemptController,
        ReasoningController,
        ReviewStudyController,
      ],
      providers: [
        JwtStrategy,
        AuthService,
        AuditService,
        CaseService,
        CourseService,
        BranchingAttemptService,
        ReasoningService,
        ReviewStudyService,
        { provide: JwtService, useValue: jwt },
        {
          provide: ConfigService,
          useValue: { get: (k: string, d?: any) => (k === "JWT_SECRET" ? SECRET : d) },
        },
        { provide: DatabaseService, useValue: db },
        AiClientService,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    const reflector = app.get(Reflector);
    app.useGlobalGuards(new JwtAuthGuard(reflector), new RolesGuard(reflector));
    await app.listen(0, "127.0.0.1");

    const people: Array<[keyof typeof u, string]> = [
      ["lectA", "LECTURER"],
      ["lectB", "LECTURER"],
      ["stuA", "STUDENT"],
      ["stuB", "STUDENT"],
      ["admin", "ADMIN"],
    ];
    for (const [key, role] of people) {
      await q(
        `INSERT INTO users (id, email, password_hash, full_name, role, lecturer_verification_status)
         VALUES ($1, $2, 'h', $3, $4, $5)`,
        [
          u[key],
          `${key}@uni.edu.vn`,
          key,
          role,
          role === "LECTURER" ? "VERIFIED" : "NOT_APPLICABLE",
        ],
      );
      auth[key] = `Bearer ${jwt.sign({ sub: u[key], email: `${key}@uni.edu.vn`, role })}`;
    }

    await q(
      `INSERT INTO courses (id, name, description, course_code, lecturer_id, invite_code, invite_code_active, is_active)
       VALUES ($1, 'Corporate Governance', 'Spec 023 Course', 'GOV301', $2, 'VER2026A', TRUE, TRUE)`,
      [courseA, u.lectA],
    );
    await q(
      `INSERT INTO course_enrollments (course_id, student_id)
       VALUES ($1, $2), ($1, $3)`,
      [courseA, u.stuA, u.stuB],
    );
  }, 60_000);

  afterAll(async () => {
    await app?.close().catch(() => undefined);
    if (pool) await pool.end().catch(() => undefined);
    if (reachable) {
      const admin0 = new Pool({ ...base, database: "postgres" });
      try {
        await admin0.query(`DROP DATABASE IF EXISTS "${DB_NAME}"`);
      } finally {
        await admin0.end().catch(() => undefined);
      }
    }
  });

  async function seedBranchingPublishedCase(title = "Boardroom Crisis v1") {
    const caseId = randomUUID();
    const nRoot = randomUUID();
    const nMid = randomUUID();
    const nEnd = randomUUID();
    const oRootMid = randomUUID();
    const oRootEnd = randomUUID();
    const oMidEnd1 = randomUUID();
    const oMidEnd2 = randomUUID();

    await q(
      `INSERT INTO cases (id, case_group_id, version, title, description, course_id, created_by, status, learning_mode)
       VALUES ($1, $1, 1, $2, 'Initial branching scenario', $3, $4, 'PUBLISHED', 'BRANCHING_STUDY')`,
      [caseId, title, courseA, u.lectA],
    );
    await q(
      `INSERT INTO case_nodes (id, case_id, situation, is_terminal, node_index) VALUES
         ($1, $4, 'v1 Root situation: Audit discrepancy detected', FALSE, 0),
         ($2, $4, 'v1 Mid situation: Emergency board committee', FALSE, 1),
         ($3, $4, 'v1 Terminal outcome: Transparent restatement completed', TRUE, 2)`,
      [nRoot, nMid, nEnd, caseId],
    );
    await q(
      `INSERT INTO case_options (id, node_id, option_text, consequence, next_node_id) VALUES
         ($1, $5, 'Convene independent audit committee', 'v1 Consequence: Board investigates', $6),
         ($2, $5, 'Disclose immediately to regulators', 'v1 Consequence: Fast regulatory review', $7),
         ($3, $6, 'Issue full restatement', 'v1 Consequence: Investor trust preserved', $7),
         ($4, $6, 'Negotiate remediation timeline', 'v1 Consequence: Supervised compliance plan', $7)`,
      [oRootMid, oRootEnd, oMidEnd1, oMidEnd2, nRoot, nMid, nEnd],
    );
    await q(`UPDATE cases SET root_node_id = $1 WHERE id = $2`, [nRoot, caseId]);

    return {
      caseId,
      nodes: { nRoot, nMid, nEnd },
      options: { oRootMid, oRootEnd, oMidEnd1, oMidEnd2 },
    };
  }

  it("1. BRANCHING_STUDY: enforces D5 revert before attempts, FE-A04 REVIEWED->DRAFT, D1 lock after Student A starts v1, deep-clones v2 DAG with zero cross-version pointers, preserves Student A on v1 through Journey Review & Reflection, and routes Student B to v2", async () => {
    if (!reachable) return;

    const v1 = await seedBranchingPublishedCase("Supply Chain Ethics Case");

    // (a) D5 + FE-A04: While 0 attempts exist on v1, Lecturer can revert PUBLISHED -> DRAFT,
    //     advance DRAFT -> REVIEWED, revert REVIEWED -> DRAFT (FE-A04), and re-publish v1 cleanly.
    expect(
      (
        await http()
          .patch(`/api/v1/cases/${v1.caseId}/status`)
          .set("Authorization", auth.lectA)
          .send({ status: "DRAFT" })
      ).status,
    ).toBe(200);
    expect(
      (
        await http()
          .patch(`/api/v1/cases/${v1.caseId}/status`)
          .set("Authorization", auth.lectA)
          .send({ status: "REVIEWED" })
      ).status,
    ).toBe(200);
    expect(
      (
        await http()
          .patch(`/api/v1/cases/${v1.caseId}/status`)
          .set("Authorization", auth.lectA)
          .send({ status: "DRAFT" })
      ).status,
    ).toBe(200);
    for (const nextStatus of ["REVIEWED", "APPROVED", "PUBLISHED"] as const) {
      expect(
        (
          await http()
            .patch(`/api/v1/cases/${v1.caseId}/status`)
            .set("Authorization", auth.lectA)
            .send({ status: nextStatus })
        ).status,
      ).toBe(200);
    }

    // (b) Student A starts an attempt on v1 and makes 1 step (in-progress at nMid)
    const startA = await http()
      .post(`/api/v1/cases/${v1.caseId}/branching-attempts`)
      .set("Authorization", auth.stuA)
      .send({});
    expect(startA.status).toBe(201);
    const attemptAId = startA.body.data.id as string;
    expect(startA.body.data.currentNode.id).toBe(v1.nodes.nRoot);

    const step1A = await http()
      .post(`/api/v1/branching-attempts/${attemptAId}/step`)
      .set("Authorization", auth.stuA)
      .send({ nodeId: v1.nodes.nRoot, selectedOptionId: v1.options.oRootMid });
    expect(step1A.status).toBe(201);
    expect(step1A.body.data.isCompleted).toBe(false);
    expect(step1A.body.data.currentNode.id).toBe(v1.nodes.nMid);

    // (c) D1: Direct edit / revert to DRAFT on v1 is now strictly blocked with 409
    const revertBlocked = await http()
      .patch(`/api/v1/cases/${v1.caseId}/status`)
      .set("Authorization", auth.lectA)
      .send({ status: "DRAFT" });
    expect(revertBlocked.status).toBe(409);

    const getV1Lect = await http()
      .get(`/api/v1/cases/${v1.caseId}`)
      .set("Authorization", auth.lectA);
    expect(getV1Lect.status).toBe(200);
    expect(getV1Lect.body.data.has_student_activity).toBe(true);
    expect(getV1Lect.body.data.case_group_id).toBe(v1.caseId);

    // (d) RBAC & ownership guards on POST /cases/:id/versions
    expect(
      (await http().post(`/api/v1/cases/${v1.caseId}/versions`).set("Authorization", auth.stuA)).status,
    ).toBe(403);
    expect(
      (await http().post(`/api/v1/cases/${v1.caseId}/versions`).set("Authorization", auth.lectB)).status,
    ).toBe(403);

    // (e) Lecturer A clones v1 -> v2 (DRAFT, version = 2, same case_group_id, parent_case_id = v1.caseId)
    const cloneRes = await http()
      .post(`/api/v1/cases/${v1.caseId}/versions`)
      .set("Authorization", auth.lectA)
      .send({});
    expect(cloneRes.status).toBe(201);
    const v2Data = cloneRes.body.data;
    const v2CaseId = v2Data.id as string;
    expect(v2CaseId).not.toBe(v1.caseId);
    expect(v2Data.case_group_id).toBe(v1.caseId);
    expect(v2Data.parent_case_id).toBe(v1.caseId);
    expect(v2Data.version).toBe(2);
    expect(v2Data.status).toBe("DRAFT");
    expect(v2Data.has_student_activity).toBe(false);

    // Verify 100% UUID remapping: zero v1 node IDs or option IDs appear in v2, and zero v2 next_node_ids point to v1
    const v1NodeSet = new Set<string>([v1.nodes.nRoot, v1.nodes.nMid, v1.nodes.nEnd]);
    const v1OptSet = new Set<string>([v1.options.oRootMid, v1.options.oRootEnd, v1.options.oMidEnd1, v1.options.oMidEnd2]);
    const v2NodeIds = new Set<string>(v2Data.nodes.map((n: any) => String(n.id)));
    expect(v2NodeIds.size).toBe(3);
    expect(v2NodeIds.has(String(v2Data.root_node_id))).toBe(true);
    for (const n of v2Data.nodes) {
      expect(v1NodeSet.has(String(n.id))).toBe(false);
      for (const o of n.options) {
        expect(v1OptSet.has(String(o.id))).toBe(false);
        if (o.next_node_id !== null) {
          expect(v2NodeIds.has(String(o.next_node_id))).toBe(true);
          expect(v1NodeSet.has(String(o.next_node_id))).toBe(false);
        }
      }
    }

    // Duplicate clone while v2 is still DRAFT must return 409 UNPUBLISHED_VERSION_EXISTS with draftCaseId = v2CaseId
    const dupClone = await http()
      .post(`/api/v1/cases/${v1.caseId}/versions`)
      .set("Authorization", auth.lectA)
      .send({});
    expect(dupClone.status).toBe(409);
    expect(dupClone.body.code).toBe("UNPUBLISHED_VERSION_EXISTS");
    expect(dupClone.body.draftCaseId).toBe(v2CaseId);

    // INV-01: Students cannot access DRAFT v2 directly (403) and Course Cases still shows v1 for Student B while v2 is DRAFT
    expect(
      (await http().get(`/api/v1/cases/${v2CaseId}`).set("Authorization", auth.stuB)).status,
    ).toBe(403);
    const stuBWhileDraft = await http()
      .get(`/api/v1/courses/${courseA}/cases`)
      .set("Authorization", auth.stuB);
    expect(stuBWhileDraft.status).toBe(200);
    expect(stuBWhileDraft.body.data.map((c: any) => c.id)).toContain(v1.caseId);
    expect(stuBWhileDraft.body.data.map((c: any) => c.id)).not.toContain(v2CaseId);

    // (f) Lecturer A edits v2 title & root node, then advances v2 through DRAFT -> REVIEWED -> APPROVED -> PUBLISHED
    const editV2 = await http()
      .put(`/api/v1/cases/${v2CaseId}`)
      .set("Authorization", auth.lectA)
      .send({ title: "Supply Chain Ethics Case (Updated v2)" });
    expect(editV2.status).toBe(200);

    for (const nextStatus of ["REVIEWED", "APPROVED", "PUBLISHED"] as const) {
      const stRes = await http()
        .patch(`/api/v1/cases/${v2CaseId}/status`)
        .set("Authorization", auth.lectA)
        .send({ status: nextStatus });
      expect(stRes.status).toBe(200);
    }

    // Verify D3: Both v1 and v2 hold status = 'PUBLISHED' (strict 4-state lifecycle preserved)
    const dbStatuses = await q(
      `SELECT id, version, status FROM cases WHERE case_group_id = $1 ORDER BY version ASC`,
      [v1.caseId],
    );
    expect(dbStatuses.rows).toEqual([
      { id: v1.caseId, version: 1, status: "PUBLISHED" },
      { id: v2CaseId, version: 2, status: "PUBLISHED" },
    ]);

    // (g) D2 + D4 Routing:
    //     - Student A (who already started v1) sees v1 (NOT v2) on BOTH Course Cases and Student Desk!
    const stuACourseCases = await http()
      .get(`/api/v1/courses/${courseA}/cases`)
      .set("Authorization", auth.stuA);
    expect(stuACourseCases.status).toBe(200);
    const stuACaseIds = stuACourseCases.body.data.map((c: any) => c.id);
    expect(stuACaseIds).toContain(v1.caseId);
    expect(stuACaseIds).not.toContain(v2CaseId);

    const stuADesk = await http().get(`/api/v1/student/dashboard`).set("Authorization", auth.stuA);
    expect(stuADesk.status).toBe(200);
    const stuADeskIds = stuADesk.body.data.recentCases.map((c: any) => c.id);
    expect(stuADeskIds).toContain(v1.caseId);
    expect(stuADeskIds).not.toContain(v2CaseId);

    //     - Student A finishes v1 attempt cleanly -> Journey Review -> Retrospective Reasoning -> Reflection!
    const step2A = await http()
      .post(`/api/v1/branching-attempts/${attemptAId}/step`)
      .set("Authorization", auth.stuA)
      .send({ nodeId: v1.nodes.nMid, selectedOptionId: v1.options.oMidEnd1 });
    expect(step2A.status).toBe(201);
    expect(step2A.body.data.isCompleted).toBe(true);
    expect(step2A.body.data.outcomeNodeId).toBe(v1.nodes.nEnd);

    const reviewA = await http()
      .get(`/api/v1/branching-attempts/${attemptAId}`)
      .set("Authorization", auth.stuA);
    expect(reviewA.status).toBe(200);
    expect(reviewA.body.data.isCompleted).toBe(true);
    expect(reviewA.body.data.steps).toHaveLength(2);

    const saveReasoningA = await http()
      .put(`/api/v1/branching-attempts/${attemptAId}/reasoning`)
      .set("Authorization", auth.stuA)
      .send({
        nodeId: v1.nodes.nRoot,
        reasoningText: "Independent board oversight protects fiduciary integrity on v1.",
      });
    expect(saveReasoningA.status).toBe(200);

    const reflectA = await http()
      .post(`/api/v1/branching-attempts/${attemptAId}/reflection`)
      .set("Authorization", auth.stuA)
      .send({
        reflectionText: "Completing v1 after v2 published preserved all original consequences and timeline.",
      });
    expect(reflectA.status).toBe(201);

    //     - Student B (new participant) sees ONLY v2 (NOT v1) on BOTH Course Cases and Student Desk, and plays v2!
    const stuBCourseCases = await http()
      .get(`/api/v1/courses/${courseA}/cases`)
      .set("Authorization", auth.stuB);
    expect(stuBCourseCases.status).toBe(200);
    const stuBCaseIds = stuBCourseCases.body.data.map((c: any) => c.id);
    expect(stuBCaseIds).toContain(v2CaseId);
    expect(stuBCaseIds).not.toContain(v1.caseId);

    const stuBDesk = await http().get(`/api/v1/student/dashboard`).set("Authorization", auth.stuB);
    expect(stuBDesk.status).toBe(200);
    const stuBDeskIds = stuBDesk.body.data.recentCases.map((c: any) => c.id);
    expect(stuBDeskIds).toContain(v2CaseId);
    expect(stuBDeskIds).not.toContain(v1.caseId);

    const startB = await http()
      .post(`/api/v1/cases/${v2CaseId}/branching-attempts`)
      .set("Authorization", auth.stuB)
      .send({});
    expect(startB.status).toBe(201);
    expect(startB.body.data.currentNode.id).toBe(v2Data.root_node_id);

    // (h) GET /cases/:id/versions returns full version history [v2, v1] with activity counts for owning Lecturer & Admin
    expect(
      (await http().get(`/api/v1/cases/${v1.caseId}/versions`).set("Authorization", auth.stuA)).status,
    ).toBe(403);
    expect(
      (await http().get(`/api/v1/cases/${v1.caseId}/versions`).set("Authorization", auth.lectB)).status,
    ).toBe(403);

    for (const token of [auth.lectA, auth.admin]) {
      const verRes = await http()
        .get(`/api/v1/cases/${v1.caseId}/versions`)
        .set("Authorization", token);
      expect(verRes.status).toBe(200);
      expect(verRes.body.data).toHaveLength(2);
      expect(verRes.body.data[0]).toMatchObject({
        id: v2CaseId,
        case_group_id: v1.caseId,
        parent_case_id: v1.caseId,
        version: 2,
        status: "PUBLISHED",
        attempt_count: 1,
        submission_count: 0,
        has_student_activity: true,
        is_latest_published: true,
      });
      expect(verRes.body.data[1]).toMatchObject({
        id: v1.caseId,
        case_group_id: v1.caseId,
        parent_case_id: null,
        version: 1,
        status: "PUBLISHED",
        attempt_count: 1,
        submission_count: 0,
        has_student_activity: true,
        is_latest_published: false,
      });
    }
  });

  it("2. REVIEW_STUDY: enforces C6 (1 submission per student per case_group_id) when v2 is published while routing Student A to v1 and Student B to v2", async () => {
    if (!reachable) return;

    // (a) Lecturer A authors & publishes REVIEW_STUDY rv1
    const createRv1 = await http()
      .post(`/api/v1/cases`)
      .set("Authorization", auth.lectA)
      .send({
        courseId: courseA,
        learningMode: "REVIEW_STUDY",
        title: "Merger Antitrust Review v1",
        description: "Open analytical case v1",
        contextText: "Market concentration data for two regional hospital networks (v1).",
        problemText: "Evaluate antitrust remedies and patient-access trade-offs (v1).",
      });
    expect(createRv1.status).toBe(201);
    const rv1Id = createRv1.body.data.id as string;

    for (const nextStatus of ["REVIEWED", "APPROVED", "PUBLISHED"] as const) {
      expect(
        (
          await http()
            .patch(`/api/v1/cases/${rv1Id}/status`)
            .set("Authorization", auth.lectA)
            .send({ status: nextStatus })
        ).status,
      ).toBe(200);
    }

    // (b) Student A submits on rv1
    const subA = await http()
      .post(`/api/v1/cases/${rv1Id}/review-study/submit`)
      .set("Authorization", auth.stuA)
      .send({
        studentAnalysis: "HHI increases by 450 points in inpatient care.",
        proposedSolution: "Approve conditional divestiture of two outpatient clinics.",
        reasoningText: "Balances clinical efficiency with statutory competition thresholds.",
      });
    expect(subA.status).toBe(201);
    const subAId = subA.body.data.id as string;

    // D1: rv1 now has a submission, so reverting rv1 to DRAFT is blocked with 409
    expect(
      (
        await http()
          .patch(`/api/v1/cases/${rv1Id}/status`)
          .set("Authorization", auth.lectA)
          .send({ status: "DRAFT" })
      ).status,
    ).toBe(409);

    // (c) Lecturer A clones rv1 -> rv2, updates context/problem, and publishes rv2
    const cloneRv2 = await http()
      .post(`/api/v1/cases/${rv1Id}/versions`)
      .set("Authorization", auth.lectA)
      .send({});
    expect(cloneRv2.status).toBe(201);
    const rv2Id = cloneRv2.body.data.id as string;
    expect(cloneRv2.body.data.version).toBe(2);
    expect(cloneRv2.body.data.case_group_id).toBe(rv1Id);

    expect(
      (
        await http()
          .put(`/api/v1/cases/${rv2Id}`)
          .set("Authorization", auth.lectA)
          .send({
            title: "Merger Antitrust Review v2",
            contextText: "Updated 2026 market concentration dataset (v2).",
            problemText: "Evaluate structural vs behavioral remedies under updated guidelines (v2).",
          })
      ).status,
    ).toBe(200);

    for (const nextStatus of ["REVIEWED", "APPROVED", "PUBLISHED"] as const) {
      expect(
        (
          await http()
            .patch(`/api/v1/cases/${rv2Id}/status`)
            .set("Authorization", auth.lectA)
            .send({ status: nextStatus })
        ).status,
      ).toBe(200);
    }

    // (d) Student A sees rv1 (NOT rv2) on Course Cases & Student Desk, can read own rv1 submission (200),
    //     and gets 409 ALREADY_SUBMITTED_IN_CASE_GROUP if attempting to submit on rv2 (C6)!
    const stuACases = await http()
      .get(`/api/v1/courses/${courseA}/cases`)
      .set("Authorization", auth.stuA);
    expect(stuACases.status).toBe(200);
    expect(stuACases.body.data.map((c: any) => c.id)).toContain(rv1Id);
    expect(stuACases.body.data.map((c: any) => c.id)).not.toContain(rv2Id);

    const stuADesk = await http().get(`/api/v1/student/dashboard`).set("Authorization", auth.stuA);
    expect(stuADesk.status).toBe(200);
    expect(stuADesk.body.data.recentCases.map((c: any) => c.id)).toContain(rv1Id);
    expect(stuADesk.body.data.recentCases.map((c: any) => c.id)).not.toContain(rv2Id);

    const getMineRv1 = await http()
      .get(`/api/v1/cases/${rv1Id}/review-study/submissions/me`)
      .set("Authorization", auth.stuA);
    expect(getMineRv1.status).toBe(200);
    expect(getMineRv1.body.data.id).toBe(subAId);

    const duplicateOnRv2 = await http()
      .post(`/api/v1/cases/${rv2Id}/review-study/submit`)
      .set("Authorization", auth.stuA)
      .send({
        proposedSolution: "Attempting second submission on v2",
        reasoningText: "Should be blocked by C6",
      });
    expect(duplicateOnRv2.status).toBe(409);
    expect(duplicateOnRv2.body).toMatchObject({
      statusCode: 409,
      code: "ALREADY_SUBMITTED_IN_CASE_GROUP",
      existingCaseId: rv1Id,
      existingSubmissionId: subAId,
    });

    // (e) Student B (no prior submission in group) sees rv2 (NOT rv1) on Course Cases & Student Desk and submits 201!
    const stuBCases = await http()
      .get(`/api/v1/courses/${courseA}/cases`)
      .set("Authorization", auth.stuB);
    expect(stuBCases.status).toBe(200);
    expect(stuBCases.body.data.map((c: any) => c.id)).toContain(rv2Id);
    expect(stuBCases.body.data.map((c: any) => c.id)).not.toContain(rv1Id);

    const stuBDesk = await http().get(`/api/v1/student/dashboard`).set("Authorization", auth.stuB);
    expect(stuBDesk.status).toBe(200);
    expect(stuBDesk.body.data.recentCases.map((c: any) => c.id)).toContain(rv2Id);
    expect(stuBDesk.body.data.recentCases.map((c: any) => c.id)).not.toContain(rv1Id);

    const subB = await http()
      .post(`/api/v1/cases/${rv2Id}/review-study/submit`)
      .set("Authorization", auth.stuB)
      .send({
        proposedSolution: "Student B behavioral firewall + price-cap remedy on v2.",
        reasoningText: "Grounded in v2 2026 concentration dataset.",
      });
    expect(subB.status).toBe(201);
    expect(subB.body.data.caseId).toBe(rv2Id);
  });

  it("3. Concurrency & State-Machine Regressions (F-QG2-01 & F-QG2-02): prevents AB-BA 40P01 deadlocks on concurrent sibling submit/clone ([201, 409], never 500) and blocks reverting PUBLISHED v1 to DRAFT when v2 exists", async () => {
    if (!reachable) return;

    // Seed a fresh enrolled student C for concurrent C6 submission testing
    const stuCId = randomUUID();
    await q(
      `INSERT INTO users (id, email, password_hash, full_name, role, lecturer_verification_status)
       VALUES ($1, $2, 'h', 'stuC', 'STUDENT', 'NOT_APPLICABLE')`,
      [stuCId, `stuc_${stuCId.slice(0, 8)}@uni.edu.vn`],
    );
    await q(`INSERT INTO course_enrollments (course_id, student_id) VALUES ($1, $2)`, [courseA, stuCId]);
    const stuCAuth = `Bearer ${jwt.sign({ sub: stuCId, email: `stuc_${stuCId.slice(0, 8)}@uni.edu.vn`, role: "STUDENT" })}`;

    // Create & publish REVIEW_STUDY case c1 (v1, 0 student submissions)
    const createC1 = await http()
      .post(`/api/v1/cases`)
      .set("Authorization", auth.lectA)
      .send({
        courseId: courseA,
        learningMode: "REVIEW_STUDY",
        title: "Concurrency & Dual-Draft Guard v1",
        description: "Spec 023 QG2 regression case",
        contextText: "Baseline liquidity stress test parameters (v1).",
        problemText: "Recommend capital buffer allocation under stress scenario (v1).",
      });
    expect(createC1.status).toBe(201);
    const c1v1Id = createC1.body.data.id as string;

    for (const nextStatus of ["REVIEWED", "APPROVED", "PUBLISHED"] as const) {
      expect(
        (
          await http()
            .patch(`/api/v1/cases/${c1v1Id}/status`)
            .set("Authorization", auth.lectA)
            .send({ status: nextStatus })
        ).status,
      ).toBe(200);
    }

    // Clone c1v1 -> c1v2 (status = 'DRAFT', 0 student activity on c1v1)
    const cloneC1V2 = await http()
      .post(`/api/v1/cases/${c1v1Id}/versions`)
      .set("Authorization", auth.lectA)
      .send({});
    expect(cloneC1V2.status).toBe(201);
    const c1v2Id = cloneC1V2.body.data.id as string;

    // (a) F-QG2-02 Part 1: While c1v2 is DRAFT, reverting c1v1 (PUBLISHED -> DRAFT) MUST be rejected with 409 UNPUBLISHED_VERSION_EXISTS
    const revertWhileDraftSibling = await http()
      .patch(`/api/v1/cases/${c1v1Id}/status`)
      .set("Authorization", auth.lectA)
      .send({ status: "DRAFT" });
    expect(revertWhileDraftSibling.status).toBe(409);
    expect(revertWhileDraftSibling.body).toMatchObject({
      statusCode: 409,
      code: "UNPUBLISHED_VERSION_EXISTS",
      draftCaseId: c1v2Id,
    });

    // Publish c1v2 (now both c1v1 and c1v2 are PUBLISHED, still 0 student submissions!)
    for (const nextStatus of ["REVIEWED", "APPROVED", "PUBLISHED"] as const) {
      expect(
        (
          await http()
            .patch(`/api/v1/cases/${c1v2Id}/status`)
            .set("Authorization", auth.lectA)
            .send({ status: nextStatus })
        ).status,
      ).toBe(200);
    }

    // (b) F-QG2-02 Part 2: Even after c1v2 is PUBLISHED (0 drafts, 0 student activity), reverting superseded c1v1 -> DRAFT
    //     MUST be rejected with 409 CASE_VERSION_SUPERSEDED!
    const revertSuperseded = await http()
      .patch(`/api/v1/cases/${c1v1Id}/status`)
      .set("Authorization", auth.lectA)
      .send({ status: "DRAFT" });
    expect(revertSuperseded.status).toBe(409);
    expect(revertSuperseded.body).toMatchObject({
      statusCode: 409,
      code: "CASE_VERSION_SUPERSEDED",
    });

    // (c) F-QG2-01 Part 1: Concurrent sibling clone race Promise.all([createVersion(c1v1), createVersion(c1v2)])
    //     MUST serialize cleanly without 40P01 deadlock and return exact [201, 409] (never 500)!
    const [cloneRaceA, cloneRaceB] = await Promise.all([
      http().post(`/api/v1/cases/${c1v1Id}/versions`).set("Authorization", auth.lectA).send({}),
      http().post(`/api/v1/cases/${c1v2Id}/versions`).set("Authorization", auth.lectA).send({}),
    ]);
    const cloneStatuses = [cloneRaceA.status, cloneRaceB.status].sort((a, b) => a - b);
    expect(cloneStatuses).toEqual([201, 409]);
    const rejectedClone = cloneRaceA.status === 409 ? cloneRaceA : cloneRaceB;
    expect(rejectedClone.body.code).toBe("UNPUBLISHED_VERSION_EXISTS");

    // Verify exactly 1 DRAFT exists in case_group_id (v3)
    const draftsAfterRace = await q(
      `SELECT id, version, status FROM cases WHERE case_group_id = $1 AND status <> 'PUBLISHED'`,
      [c1v1Id],
    );
    expect(draftsAfterRace.rows).toHaveLength(1);
    expect(draftsAfterRace.rows[0].version).toBe(3);

    // (d) F-QG2-01 Part 2: Concurrent cross-version C6 submit race Promise.all([submit(c1v1), submit(c1v2)])
    //     by the same student MUST serialize cleanly without 40P01 deadlock and return exact [201, 409] (never 500)!
    const [subRace1, subRace2] = await Promise.all([
      http()
        .post(`/api/v1/cases/${c1v1Id}/review-study/submit`)
        .set("Authorization", stuCAuth)
        .send({
          proposedSolution: "Concurrent submission targeting v1.",
          reasoningText: "Stress-testing deterministic id ASC group row lock.",
        }),
      http()
        .post(`/api/v1/cases/${c1v2Id}/review-study/submit`)
        .set("Authorization", stuCAuth)
        .send({
          proposedSolution: "Concurrent submission targeting v2.",
          reasoningText: "Stress-testing deterministic id ASC group row lock.",
        }),
    ]);
    const subStatuses = [subRace1.status, subRace2.status].sort((a, b) => a - b);
    expect(subStatuses).toEqual([201, 409]);
    const rejectedSub = subRace1.status === 409 ? subRace1 : subRace2;
    expect(rejectedSub.body.code).toBe("ALREADY_SUBMITTED_IN_CASE_GROUP");

    // Verify strictly 1 submission exists in PostgreSQL for stuC across the entire case_group_id
    const stuCSubs = await q(
      `SELECT s.id, s.case_id
         FROM review_study_submissions s
         JOIN cases c ON c.id = s.case_id
        WHERE c.case_group_id = $1 AND s.student_id = $2`,
      [c1v1Id, stuCId],
    );
    expect(stuCSubs.rows).toHaveLength(1);
  });
});
