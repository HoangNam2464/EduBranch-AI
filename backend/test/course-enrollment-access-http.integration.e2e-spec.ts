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
import { CourseController } from "../src/modules/course/course.controller";
import { StudentController } from "../src/modules/course/student.controller";
import { CourseService } from "../src/modules/course/course.service";
import { CaseController } from "../src/modules/case/case.controller";
import { CaseService } from "../src/modules/case/case.service";
import { UserController } from "../src/modules/user/user.controller";
import { UserService } from "../src/modules/user/user.service";
import { AdminController } from "../src/modules/admin/admin.controller";
import { AdminService } from "../src/modules/admin/admin.service";
import { AiHealthService } from "../src/modules/admin/ai-health.service";
import { verifyPostgresOrFailClosed } from "./helpers/require-postgres";

/**
 * RCV-03 / QA-021 (FR-001, FR-002, FR-003): Real HTTP + PostgreSQL 16 matrix for
 * Student course enrollment access, direct PUBLISHED case exception (OPD-001 -> A),
 * DRAFT case INV-01 isolation, and safe projection without implicit enrollment.
 *
 * Strict DB isolation & readiness:
 * - Creates a fresh, uniquely named test database (via QA_ENROLLMENT_TEST_DB or generated name),
 *   never touching `edubranch_ai` or `edubranch_spec007_it`.
 * - Refuses to drop or overwrite any preexisting database.
 * - Fails loudly if PostgreSQL is unreachable or migrations fail (no warn-and-skip false pass).
 */
describe("Course Enrollment & Direct Case Access — real HTTP on PostgreSQL (RCV-03)", () => {
  const FORBIDDEN_DBS = new Set(["edubranch_ai", "postgres", "template0", "template1", "edubranch_spec007_it"]);
  const base = {
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.POSTGRES_PORT || 5432),
    user: process.env.POSTGRES_USER || "edubranch",
    password: process.env.POSTGRES_PASSWORD || "changeme_db_password",
    connectionTimeoutMillis: 2000,
  };
  const DB_NAME =
    process.env.QA_ENROLLMENT_TEST_DB?.trim() ||
    `edubranch_course_access_http_it_${process.pid}_${Date.now()}`;
  const SECRET = "course-enrollment-http-it-jwt-secret-min-32-chars";
  const jwt = new JwtService({ secret: SECRET });

  let pool: Pool | undefined;
  let app: INestApplication | undefined;
  let createdTestDb = false;

  const ids = {
    admin: randomUUID(),
    lectA: randomUUID(),
    lectB: randomUUID(),
    stuEnrolled: randomUUID(),
    stuOutsider: randomUUID(),
    courseA: randomUUID(),
    courseBPublished: randomUUID(),
    courseCDraftOnly: randomUUID(),
    courseDisabledInvite: randomUUID(),
    caseAPublished: randomUUID(),
    caseADraft: randomUUID(),
    caseBPublished: randomUUID(),
    caseCDraft: randomUUID(),
  };

  let authHeader: Record<"admin" | "lectA" | "lectB" | "stuEnrolled" | "stuOutsider", string>;

  const q = (text: string, params: unknown[] = []) => pool!.query(text, params);
  const http = () => request(app!.getHttpServer());
  const as = (who: keyof typeof authHeader) => ({
    get: (path: string) => http().get(`/api/v1${path}`).set("Authorization", authHeader[who]),
    post: (path: string, body?: object) =>
      http().post(`/api/v1${path}`).set("Authorization", authHeader[who]).send(body ?? {}),
    put: (path: string, body?: object) =>
      http().put(`/api/v1${path}`).set("Authorization", authHeader[who]).send(body ?? {}),
    patch: (path: string, body?: object) =>
      http().patch(`/api/v1${path}`).set("Authorization", authHeader[who]).send(body ?? {}),
  });

  beforeAll(async () => {
    if (FORBIDDEN_DBS.has(DB_NAME) || !/^[a-zA-Z0-9_]+$/.test(DB_NAME)) {
      throw new Error(`Unsafe or invalid test DB name "${DB_NAME}". Must be a fresh isolated database.`);
    }

    const adminPool = new Pool({ ...base, database: "postgres" });
    await verifyPostgresOrFailClosed(adminPool, "course-enrollment-access-http.integration.e2e-spec");
    try {
      const existsRes = await adminPool.query("SELECT 1 FROM pg_database WHERE datname = $1", [DB_NAME]);
      if (existsRes.rows.length > 0) {
        throw new Error(`Test DB "${DB_NAME}" already exists; refusing to drop or reuse preexisting database.`);
      }
      await adminPool.query(`CREATE DATABASE "${DB_NAME}"`);
      createdTestDb = true;
    } finally {
      await adminPool.end().catch(() => undefined);
    }

    pool = new Pool({ ...base, database: DB_NAME, max: 10 });
    await new MigrationRunner(pool).run();
    await pool.query("INSERT INTO subject_catalog(code, name) VALUES ('LAW204', 'Test LAW204'), ('HIS101', 'Test HIS101'), ('PR302', 'Test PR302') ON CONFLICT DO NOTHING");

    const db = { query: (t: string, p?: any[]) => pool!.query(t, p), getClient: () => pool!.connect() };
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule.register({ defaultStrategy: "jwt" })],
      controllers: [CourseController, StudentController, CaseController, UserController, AdminController],
      providers: [
        JwtStrategy,
        AuthService,
        AuditService,
        CourseService,
        CaseService,
        UserService,
        AdminService,
        {
          provide: AiHealthService,
          useValue: { check: jest.fn().mockResolvedValue({ status: "UP", provider: "gemini", model: "gemini-3.5-flash" }) },
        },
        { provide: AiClientService, useValue: { generateCase: jest.fn() } },
        { provide: JwtService, useValue: jwt },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, fallback?: string) => (key === "JWT_SECRET" ? SECRET : fallback),
          },
        },
        { provide: DatabaseService, useValue: db },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    const reflector = app.get(Reflector);
    app.useGlobalGuards(new JwtAuthGuard(reflector), new RolesGuard(reflector));
    await app.init();

    const insUser = (uid: string, email: string, name: string, role: string) =>
      q(
        `INSERT INTO users (id, email, password_hash, full_name, role, is_active, preferred_language)
         VALUES ($1, $2, 'hash', $3, $4, TRUE, 'vi')`,
        [uid, email, name, role],
      );

    await insUser(ids.admin, "rcv03.admin@test.local", "RCV03 Admin", "ADMIN");
    await insUser(ids.lectA, "rcv03.lecta@test.local", "RCV03 Lecturer A", "LECTURER");
    await insUser(ids.lectB, "rcv03.lectb@test.local", "RCV03 Lecturer B", "LECTURER");
    await insUser(ids.stuEnrolled, "rcv03.stuenrolled@test.local", "RCV03 Student Enrolled", "STUDENT");
    await insUser(ids.stuOutsider, "rcv03.stuoutsider@test.local", "RCV03 Student Outsider", "STUDENT");

    authHeader = {
      admin: `Bearer ${jwt.sign({ sub: ids.admin, email: "rcv03.admin@test.local", role: "ADMIN" })}`,
      lectA: `Bearer ${jwt.sign({ sub: ids.lectA, email: "rcv03.lecta@test.local", role: "LECTURER" })}`,
      lectB: `Bearer ${jwt.sign({ sub: ids.lectB, email: "rcv03.lectb@test.local", role: "LECTURER" })}`,
      stuEnrolled: `Bearer ${jwt.sign({ sub: ids.stuEnrolled, email: "rcv03.stuenrolled@test.local", role: "STUDENT" })}`,
      stuOutsider: `Bearer ${jwt.sign({ sub: ids.stuOutsider, email: "rcv03.stuoutsider@test.local", role: "STUDENT" })}`,
    };

    await q(
      `INSERT INTO courses (id, name, description, course_code, lecturer_id, invite_code, invite_code_active, is_active)
       VALUES
         ($1, 'Course A Enrolled', 'Desc A', 'RCV-A', $5, 'RCV03INVA', TRUE, TRUE),
         ($2, 'Course B Published Unenrolled', 'Desc B', 'RCV-B', $6, 'RCV03INVB', TRUE, TRUE),
         ($3, 'Course C Draft Only', 'Desc C', 'RCV-C', $6, 'RCV03INVC', TRUE, TRUE),
         ($4, 'Course D Disabled Invite', 'Desc D', 'RCV-D', $5, 'RCV03DISA', FALSE, TRUE)`,
      [ids.courseA, ids.courseBPublished, ids.courseCDraftOnly, ids.courseDisabledInvite, ids.lectA, ids.lectB],
    );

    await q(`INSERT INTO course_enrollments (id, course_id, student_id) VALUES ($1, $2, $3)`, [
      randomUUID(),
      ids.courseA,
      ids.stuEnrolled,
    ]);

    const insCase = (caseId: string, courseId: string, creator: string, status: string, title: string) =>
      q(
        `INSERT INTO cases (id, title, description, course_id, created_by, status, learning_mode, context_text, problem_text)
         VALUES ($1, $2, 'Case Description', $3, $4, $5, 'BRANCHING_STUDY', 'Context', 'Problem')`,
        [caseId, title, courseId, creator, status],
      );

    await insCase(ids.caseAPublished, ids.courseA, ids.lectA, "PUBLISHED", "Case A Published");
    await insCase(ids.caseADraft, ids.courseA, ids.lectA, "DRAFT", "Case A Draft");
    await insCase(ids.caseBPublished, ids.courseBPublished, ids.lectB, "PUBLISHED", "Case B Published");
    await insCase(ids.caseCDraft, ids.courseCDraftOnly, ids.lectB, "DRAFT", "Case C Draft");
  }, 60000);

  afterAll(async () => {
    await app?.close().catch(() => undefined);
    await pool?.end().catch(() => undefined);
    if (createdTestDb) {
      const adminPool = new Pool({ ...base, database: "postgres" });
      try {
        await adminPool.query(`DROP DATABASE IF EXISTS "${DB_NAME}"`);
      } finally {
        await adminPool.end().catch(() => undefined);
      }
    }
  });

  it("denies unenrolled student GET /courses/:courseId with 403 even when the course has a PUBLISHED case, and leaves course_enrollments empty", async () => {
    const res = await as("stuOutsider").get(`/courses/${ids.courseBPublished}`).expect(403);
    expect(res.body.data).toBeUndefined();

    const enrollments = await q(
      `SELECT id FROM course_enrollments WHERE course_id = $1 AND student_id = $2`,
      [ids.courseBPublished, ids.stuOutsider],
    );
    expect(enrollments.rows).toHaveLength(0);
  });

  it("denies unenrolled student GET /courses/:courseId on draft-only course with 403 and returns 404 for unknown course", async () => {
    await as("stuOutsider").get(`/courses/${ids.courseCDraftOnly}`).expect(403);
    await as("stuOutsider").get(`/courses/${randomUUID()}`).expect(404);
    await as("stuOutsider").get(`/courses/not-a-uuid`).expect(400);
    await http().get(`/api/v1/courses/${ids.courseA}`).expect(401);
  });

  it("returns 200 safe projection without lecturer_id or invite fields for enrolled student", async () => {
    const res = await as("stuEnrolled").get(`/courses/${ids.courseA}`).expect(200);
    expect(res.body.status).toBe("SUCCESS");
    expect(res.body.data.id).toBe(ids.courseA);
    expect(res.body.data.name).toBe("Course A Enrolled");
    expect(res.body.data.lecturer_id).toBeUndefined();
    expect(res.body.data.invite_code).toBeUndefined();
    expect(res.body.data.invite_code_active).toBeUndefined();
    expect(res.body.data).toMatchObject({
      lecturer_name: "RCV03 Lecturer A",
      published_cases_count: 1,
      completed_cases_count: 0,
      enrolled_at: expect.any(String),
    });
    expect(Object.keys(res.body.data).sort()).toEqual(
      ["id", "name", "description", "course_code", "academic_year", "semester", "section_code", "active", "is_active", "created_at", "updated_at", "enrolled_at", "lecturer_name", "published_cases_count", "completed_cases_count"].sort(),
    );
  });

  it("preserves lecturer owner 200, foreign lecturer 403, and admin 200 on GET /courses/:courseId", async () => {
    const ownerRes = await as("lectA").get(`/courses/${ids.courseA}`).expect(200);
    expect(ownerRes.body.data.lecturer_id).toBe(ids.lectA);

    await as("lectB").get(`/courses/${ids.courseA}`).expect(403);

    const adminRes = await as("admin").get(`/courses/${ids.courseA}`).expect(200);
    expect(adminRes.body.data.lecturer_id).toBe(ids.lectA);

    await as("admin").get(`/courses/${randomUUID()}`).expect(404);
  });

  it("keeps GET /courses/:courseId/cases at 403 for unenrolled student and returns only PUBLISHED cases for enrolled student", async () => {
    await as("stuOutsider").get(`/courses/${ids.courseBPublished}/cases`).expect(403);

    const enrolledCases = await as("stuEnrolled").get(`/courses/${ids.courseA}/cases`).expect(200);
    expect(enrolledCases.body.status).toBe("SUCCESS");
    expect(enrolledCases.body.data).toHaveLength(1);
    expect(enrolledCases.body.data[0].id).toBe(ids.caseAPublished);
    expect(enrolledCases.body.data[0].status).toBe("PUBLISHED");
  });

  it("allows direct GET /cases/:id for PUBLISHED case without enrollment (OPD-001 -> A), creates no implicit enrollment, and keeps course detail 403", async () => {
    const directRes = await as("stuOutsider").get(`/cases/${ids.caseBPublished}`).expect(200);
    expect(directRes.body.status).toBe("SUCCESS");
    expect(directRes.body.data.id).toBe(ids.caseBPublished);
    expect(directRes.body.data.status).toBe("PUBLISHED");
    expect(directRes.body.data.nodes).toBeUndefined();
    expect(directRes.body.data.all_options).toBeUndefined();

    const enrollments = await q(
      `SELECT id FROM course_enrollments WHERE course_id = $1 AND student_id = $2`,
      [ids.courseBPublished, ids.stuOutsider],
    );
    expect(enrollments.rows).toHaveLength(0);

    await as("stuOutsider").get(`/courses/${ids.courseBPublished}`).expect(403);
    await as("stuEnrolled").get(`/cases/${ids.caseADraft}`).expect(403);
    await as("stuOutsider").get(`/cases/${ids.caseCDraft}`).expect(403);
  });

  it("excludes unenrolled courses from /student/courses and /student/dashboard until enrolled via invite code", async () => {
    const beforeCourses = await as("stuOutsider").get("/student/courses").expect(200);
    expect(beforeCourses.body.data).toEqual([]);

    const beforeDashboard = await as("stuOutsider").get("/student/dashboard").expect(200);
    expect(beforeDashboard.body.data.enrolledCourses).toEqual([]);
    expect(beforeDashboard.body.data.recentCases).toEqual([]);

    await as("stuOutsider").post("/courses/enroll", { inviteCode: "NOPE2026" }).expect(404);
    await as("stuOutsider").post("/courses/enroll", { inviteCode: "RCV03DISA" }).expect(410);

    const enrolled = await as("stuOutsider").post("/courses/enroll", { inviteCode: " rcv03invb " }).expect(200);
    expect(enrolled.body.data.id).toBe(ids.courseBPublished);

    await as("stuOutsider").post("/courses/enroll", { inviteCode: "RCV03INVB" }).expect(409);

    const afterDetail = await as("stuOutsider").get(`/courses/${ids.courseBPublished}`).expect(200);
    expect(afterDetail.body.data.id).toBe(ids.courseBPublished);
    expect(afterDetail.body.data.lecturer_id).toBeUndefined();

    const afterCourses = await as("stuOutsider").get("/student/courses").expect(200);
    expect(afterCourses.body.data.map((c: any) => c.id)).toEqual([ids.courseBPublished]);

    const afterDashboard = await as("stuOutsider").get("/student/dashboard").expect(200);
    expect(afterDashboard.body.data.recentCases.map((c: any) => c.id)).toEqual([ids.caseBPublished]);
  });

  it("prevents Student Desk activeCases row multiplication when >= 3 students share a course and shows direct-link PUBLISHED in-progress attempts without auto-enrollment (BE-A01, Q19-1 -> B)", async () => {
    const stuClassmate2 = randomUUID();
    const stuClassmate3 = randomUUID();
    const directCourseId = randomUUID();
    const directCaseId = randomUUID();
    const attEnrolled = randomUUID();
    const attClassmate = randomUUID();
    const attDirect = randomUUID();

    try {
      await q(
        `INSERT INTO users (id, email, password_hash, full_name, role, is_active, preferred_language) VALUES
           ($1, $3, 'hash', 'Classmate Two', 'STUDENT', TRUE, 'vi'),
           ($2, $4, 'hash', 'Classmate Three', 'STUDENT', TRUE, 'vi')`,
        [stuClassmate2, stuClassmate3, `cm2_${stuClassmate2}@test.local`, `cm3_${stuClassmate3}@test.local`],
      );
      // Enroll 2 additional students into courseA so courseA now has >= 3 enrolled students
      await q(`INSERT INTO course_enrollments (course_id, student_id) VALUES ($1, $2), ($1, $3)`, [
        ids.courseA,
        stuClassmate2,
        stuClassmate3,
      ]);

      // Unenrolled active course with a PUBLISHED case accessed via direct link (Q19-1 -> B)
      await q(`INSERT INTO courses (id, name, course_code, lecturer_id, is_active) VALUES ($1, 'Direct Link Course', 'DIR101', $2, TRUE)`, [
        directCourseId,
        ids.lectB,
      ]);
      await q(
        `INSERT INTO cases (id, title, description, course_id, created_by, status, learning_mode)
         VALUES ($1, 'Direct Published Scenario', 'desc', $2, $3, 'PUBLISHED', 'BRANCHING_STUDY')`,
        [directCaseId, directCourseId, ids.lectB],
      );

      // stuEnrolled has 1 in-progress attempt in enrolled courseA + 1 in-progress attempt in unenrolled directCourseId;
      // stuClassmate2 also has 1 in-progress attempt in courseA
      await q(
        `INSERT INTO branching_attempts (id, student_id, case_id, attempt_number, is_completed, started_at) VALUES
           ($1, $4, $6, 1, FALSE, NOW() - INTERVAL '2 minutes'),
           ($2, $5, $6, 1, FALSE, NOW() - INTERVAL '1 minute'),
           ($3, $4, $7, 1, FALSE, NOW())`,
        [attEnrolled, attClassmate, attDirect, ids.stuEnrolled, stuClassmate2, ids.caseAPublished, directCaseId],
      );

      const dashRes = await as("stuEnrolled").get("/student/dashboard").expect(200);
      const data = dashRes.body.data;
      const activeIds = data.activeCases.map((a: any) => a.id);

      // Exactly 2 unique attempts (attDirect first by started_at DESC, then attEnrolled) — ZERO Cartesian duplication and ZERO classmate leak!
      expect(activeIds).toEqual([attDirect, attEnrolled]);
      expect(data.stats.totalActiveCases).toBe(2);

      // Zero implicit enrollment or course-level access widening for directCourseId
      expect(data.enrolledCourses.map((c: any) => c.id)).not.toContain(directCourseId);
      expect(data.recentCases.map((c: any) => c.id)).not.toContain(directCaseId);
      const enrollmentCheck = await q(`SELECT 1 FROM course_enrollments WHERE course_id = $1 AND student_id = $2`, [
        directCourseId,
        ids.stuEnrolled,
      ]);
      expect(enrollmentCheck.rows).toHaveLength(0);
      await as("stuEnrolled").get(`/courses/${directCourseId}`).expect(403);
      await as("stuEnrolled").get(`/courses/${directCourseId}/cases`).expect(403);
    } finally {
      await q(`DELETE FROM branching_attempts WHERE id IN ($1, $2, $3)`, [attEnrolled, attClassmate, attDirect]);
      await q(`DELETE FROM cases WHERE id = $1`, [directCaseId]);
      await q(`DELETE FROM courses WHERE id = $1`, [directCourseId]);
      await q(`DELETE FROM course_enrollments WHERE student_id IN ($1, $2)`, [stuClassmate2, stuClassmate3]);
      await q(`DELETE FROM users WHERE id IN ($1, $2)`, [stuClassmate2, stuClassmate3]);
    }
  });

  // ===========================================================================
  // Spec 022 (OPT-D B1, B2, B5, B6): Mandatory courseCode, Legacy NULL Safety,
  // Lecturer & Admin Archive/Restore, 409 Archived Edit Lock & audit_events
  // ===========================================================================
  describe("Spec 022 — Mandatory courseCode, Legacy NULL Reads, Archive/Restore & audit_events", () => {
    it("enforces mandatory trimmed courseCode on POST /courses & PUT /courses/:id while reading legacy NULL course_code rows without fabricated codes (B1)", async () => {
      const legacyCourseId = randomUUID();
      let createdCourseId: string | undefined;

      try {
        // 1. POST /courses rejects missing, empty, whitespace-only, or >32-char courseCode with 400
        await as("lectA").post("/courses", { name: "Missing Code Course" }).expect(400);
        await as("lectA").post("/courses", { name: "Blank Code Course", courseCode: "   " }).expect(400);
        await as("lectA").post("/courses", { name: "Too Long Code", courseCode: "X".repeat(33) }).expect(400);

        const createRes = await as("lectA")
          .post("/courses", {
            name: "  Pháp luật Thương mại Quốc tế  ",
            courseCode: "  LAW204  ",
            description: "B1 verified course",
          })
          .expect(201);
        createdCourseId = createRes.body.data.id;
        expect(createRes.body.data.name).toBe("Pháp luật Thương mại Quốc tế");
        expect(createRes.body.data.course_code).toBe("LAW204");

        // 2. Seed a historical course row directly in PostgreSQL with course_code = NULL
        await q(
          `INSERT INTO courses (id, name, description, course_code, lecturer_id, is_active)
           VALUES ($1, 'Historical Course Without Code', 'Legacy row', NULL, $2, TRUE)`,
          [legacyCourseId, ids.lectA],
        );
        await q(`INSERT INTO course_enrollments (id, course_id, student_id) VALUES ($1, $2, $3)`, [
          randomUUID(),
          legacyCourseId,
          ids.stuEnrolled,
        ]);

        // Lecturer list & detail, Student list & detail, and Admin list all return null course_code / courseCode (ZERO fake codes!)
        const lectList = await as("lectA").get("/courses").expect(200);
        const lectLegacy = lectList.body.data.find((c: any) => c.id === legacyCourseId);
        expect(lectLegacy).toBeDefined();
        expect(lectLegacy.course_code).toBeNull();

        const lectDetail = await as("lectA").get(`/courses/${legacyCourseId}`).expect(200);
        expect(lectDetail.body.data.course_code).toBeNull();

        const stuList = await as("stuEnrolled").get("/student/courses").expect(200);
        const stuLegacy = stuList.body.data.find((c: any) => c.id === legacyCourseId);
        expect(stuLegacy).toBeDefined();
        expect(stuLegacy.course_code).toBeNull();

        const stuDetail = await as("stuEnrolled").get(`/courses/${legacyCourseId}`).expect(200);
        expect(stuDetail.body.data.course_code).toBeNull();

        const admList = await as("admin").get("/admin/courses?search=Historical").expect(200);
        const admLegacy = admList.body.data.courses.find((c: any) => c.id === legacyCourseId);
        expect(admLegacy).toBeDefined();
        expect(admLegacy.courseCode).toBeNull();

        // 3. Editing the legacy course requires a non-empty courseCode on save (400 until supplied, 200 once supplied)
        await as("lectA").put(`/courses/${legacyCourseId}`, { name: "Edited Legacy" }).expect(400);
        await as("lectA").put(`/courses/${legacyCourseId}`, { name: "Edited Legacy", courseCode: "   " }).expect(400);

        const updatedLegacy = await as("lectA")
          .put(`/courses/${legacyCourseId}`, { name: "Edited Legacy", courseCode: "  HIS101  " })
          .expect(200);
        expect(updatedLegacy.body.data.course_code).toBe("HIS101");
      } finally {
        await q(`DELETE FROM course_enrollments WHERE course_id = $1`, [legacyCourseId]);
        await q(`DELETE FROM courses WHERE id = ANY($1::uuid[])`, [[legacyCourseId, ...(createdCourseId ? [createdCourseId] : [])]]);
      }
    });

    it("supports owner Lecturer & Admin archive/restore, blocks archived PUT with 409 COURSE_ARCHIVED_READ_ONLY, enforces 403 RBAC/ownership, and records COURSE_ARCHIVED/COURSE_RESTORED in audit_events (B2, B5, B6)", async () => {
      const created = await as("lectA")
        .post("/courses", {
          name: "Quản trị Khủng hoảng Truyền thông",
          courseCode: "PR302",
          description: "Archive and restore lifecycle E2E",
        })
        .expect(201);
      const targetCourseId: string = created.body.data.id;

      try {
        // 1. Foreign lecturer & student are denied (403) across both Lecturer and Admin archive/restore endpoints
        await as("lectB").patch(`/courses/${targetCourseId}/archive`).expect(403);
        await as("lectB").patch(`/courses/${targetCourseId}/restore`).expect(403);
        await as("stuEnrolled").patch(`/courses/${targetCourseId}/archive`).expect(403);
        await as("stuEnrolled").patch(`/courses/${targetCourseId}/restore`).expect(403);
        await as("lectA").patch(`/admin/courses/${targetCourseId}/archive`).expect(403);
        await as("lectA").patch(`/admin/courses/${targetCourseId}/restore`).expect(403);
        await as("stuEnrolled").patch(`/admin/courses/${targetCourseId}/archive`).expect(403);

        // 2. Owner Lecturer archives course -> excluded from default GET /courses, included with ?includeArchived=true, and PUT blocked 409
        const lectArch = await as("lectA").patch(`/courses/${targetCourseId}/archive`).expect(200);
        expect(lectArch.body.data.is_active).toBe(false);
        expect(lectArch.body.data.active).toBe(false);

        const activeOnly = await as("lectA").get("/courses").expect(200);
        expect(activeOnly.body.data.some((c: any) => c.id === targetCourseId)).toBe(false);

        const withArchived = await as("lectA").get("/courses?includeArchived=true").expect(200);
        const foundArchived = withArchived.body.data.find((c: any) => c.id === targetCourseId);
        expect(foundArchived).toBeDefined();
        expect(foundArchived.is_active).toBe(false);

        const blockedPut = await as("lectA")
          .put(`/courses/${targetCourseId}`, { name: "Should Fail While Archived", courseCode: "PR302" })
          .expect(409);
        expect(blockedPut.body.code).toBe("COURSE_ARCHIVED_READ_ONLY");

        // 3. Owner Lecturer restores course -> active again, PUT succeeds 200
        const lectRest = await as("lectA").patch(`/courses/${targetCourseId}/restore`).expect(200);
        expect(lectRest.body.data.is_active).toBe(true);
        expect(lectRest.body.data.active).toBe(true);

        const allowedPut = await as("lectA")
          .put(`/courses/${targetCourseId}`, {
            name: "Quản trị Khủng hoảng Truyền thông (Đã mở lại)",
            courseCode: "PR302",
          })
          .expect(200);
        expect(allowedPut.body.data.name).toBe("Quản trị Khủng hoảng Truyền thông (Đã mở lại)");

        // 4. Admin archives course on 10.5 -> status ARCHIVED, PUT blocked 409, COURSE_ARCHIVED logged in audit_events & 10.9 logs
        const admArch = await as("admin").patch(`/admin/courses/${targetCourseId}/archive`).expect(200);
        expect(admArch.body.data).toMatchObject({
          id: targetCourseId,
          courseCode: "PR302",
          status: "ARCHIVED",
          is_active: false,
        });

        await as("lectA")
          .put(`/courses/${targetCourseId}`, { name: "Blocked By Admin Archive", courseCode: "PR302" })
          .expect(409);

        // 5. Admin restores course on 10.5 -> status ACTIVE, COURSE_RESTORED logged in audit_events & 10.9 logs
        const admRest = await as("admin").patch(`/admin/courses/${targetCourseId}/restore`).expect(200);
        expect(admRest.body.data).toMatchObject({
          id: targetCourseId,
          courseCode: "PR302",
          status: "ACTIVE",
          is_active: true,
        });

        const auditRows = await q(
          `SELECT event_type, outcome, actor_id, target_id, meta
             FROM audit_events
            WHERE target_id = $1
            ORDER BY created_at ASC`,
          [targetCourseId],
        );
        expect(auditRows.rows.map((r) => r.event_type)).toEqual(["COURSE_ARCHIVED", "COURSE_RESTORED"]);
        expect(auditRows.rows[0]).toMatchObject({
          outcome: "SUCCESS",
          actor_id: ids.admin,
          target_id: targetCourseId,
          meta: {
            courseCode: "PR302",
            courseName: "Quản trị Khủng hoảng Truyền thông (Đã mở lại)",
          },
        });
        expect(auditRows.rows[1]).toMatchObject({
          outcome: "SUCCESS",
          actor_id: ids.admin,
          target_id: targetCourseId,
        });

        const logsRes = await as("admin")
          .get("/admin/logs?eventType=COURSE_ARCHIVED,COURSE_RESTORED&timeRange=all")
          .expect(200);
        const targetLogs = logsRes.body.data.logs.filter((l: any) => l.eventMeta?.includes("PR302"));
        expect(targetLogs.map((l: any) => l.eventTitle).sort()).toEqual(["COURSE_ARCHIVED", "COURSE_RESTORED"]);
      } finally {
        await q(`DELETE FROM audit_events WHERE target_id = $1`, [targetCourseId]);
        await q(`DELETE FROM courses WHERE id = $1`, [targetCourseId]);
      }
    });
  });
});
