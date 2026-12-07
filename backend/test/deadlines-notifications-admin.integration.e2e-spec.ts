import request from "supertest";
import * as net from "net";
import { Pool } from "pg";
import { randomUUID } from "crypto";
import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { APP_GUARD, Reflector } from "@nestjs/core";
import { PassportModule } from "@nestjs/passport";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";

import { MigrationRunner } from "../src/common/database/migration-runner";
import { DatabaseService } from "../src/common/database/database.service";
import { AuditService } from "../src/common/audit/audit.service";
import { AiClientService } from "../src/common/ai-client/ai-client.service";
import { MailService } from "../src/common/mail/mail.service";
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
import { LecturerFeedbackController } from "../src/modules/lecturer-feedback/lecturer-feedback.controller";
import { LecturerFeedbackService } from "../src/modules/lecturer-feedback/lecturer-feedback.service";
import { NotificationController } from "../src/modules/notification/notification.controller";
import {
  DEADLINE_REMINDER_LOCK_KEY,
  NotificationService,
} from "../src/modules/notification/notification.service";
import { AdminController } from "../src/modules/admin/admin.controller";
import { AdminService } from "../src/modules/admin/admin.service";
import { AiHealthService } from "../src/modules/admin/ai-health.service";
import { verifyPostgresOrFailClosed } from "./helpers/require-postgres";

interface CapturedSmtpMessage {
  envelopeTo: string[];
  rawData: string;
}

/**
 * Ephemeral local RFC-5321 SMTP server so `MailService.sendMail` executes genuine
 * Nodemailer TCP SMTP delivery without external network dependencies.
 */
async function startEphemeralSmtpServer(): Promise<{
  port: number;
  messages: CapturedSmtpMessage[];
  close: () => Promise<void>;
}> {
  const messages: CapturedSmtpMessage[] = [];
  const server = net.createServer((socket) => {
    socket.setEncoding("utf8");
    socket.write("220 localhost ESMTP EduBranchTest\r\n");

    let buffer = "";
    let inData = false;
    let dataBuf = "";
    let rcpts: string[] = [];

    socket.on("data", (chunk: string) => {
      buffer += chunk;
      while (buffer.length > 0) {
        if (inData) {
          const endIdx = buffer.indexOf("\r\n.\r\n");
          if (endIdx === -1) break;
          dataBuf += buffer.slice(0, endIdx);
          buffer = buffer.slice(endIdx + 5);
          messages.push({ envelopeTo: [...rcpts], rawData: dataBuf });
          inData = false;
          dataBuf = "";
          socket.write("250 2.0.0 OK queued\r\n");
          continue;
        }

        const lineIdx = buffer.indexOf("\r\n");
        if (lineIdx === -1) break;
        const line = buffer.slice(0, lineIdx);
        buffer = buffer.slice(lineIdx + 2);
        const upper = line.toUpperCase();

        if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
          socket.write("250-localhost\r\n250 SIZE 10485760\r\n");
        } else if (upper.startsWith("MAIL FROM:")) {
          rcpts = [];
          socket.write("250 2.1.0 OK\r\n");
        } else if (upper.startsWith("RCPT TO:")) {
          rcpts.push(line.slice(8).trim());
          socket.write("250 2.1.5 OK\r\n");
        } else if (upper === "DATA") {
          inData = true;
          dataBuf = "";
          socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
        } else if (upper.startsWith("RSET")) {
          rcpts = [];
          socket.write("250 2.0.0 OK\r\n");
        } else if (upper.startsWith("NOOP")) {
          socket.write("250 2.0.0 OK\r\n");
        } else if (upper.startsWith("QUIT")) {
          socket.write("221 2.0.0 Bye\r\n");
          socket.end();
        } else {
          socket.write("250 OK\r\n");
        }
      }
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;

  return {
    port,
    messages,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  };
}

/**
 * Spec 025 (`SLICE-07`) — Deadlines (`E4`), Late Policies (`E6` / `CHK003`),
 * Deduplicated `24H`/`2H` Reminders (`E5` / `CHK002`), and Admin `7d`/`30d` Real Activity Chart
 * + User Status `lockedUsers` KPI (`E3` / `CHK001` / `CHK004` / `FE-A03`) — Real HTTP + PostgreSQL 16 E2E.
 */
describe("Deadlines, Late Policies, 24H/2H Reminders & Admin 7d/30d Activity Chart — Real HTTP on PG16 (Spec 025)", () => {
  const base = {
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.POSTGRES_PORT || 5432),
    user: process.env.POSTGRES_USER || "edubranch",
    password: process.env.POSTGRES_PASSWORD || "changeme_db_password",
    connectionTimeoutMillis: 2000,
  };
  const DB_NAME = `edubranch_spec025_it_${process.pid}`;
  const SECRET = "spec025-deadlines-notifications-admin-jwt-secret-32chars";

  let pool: Pool | undefined;
  let app: INestApplication | undefined;
  let notificationService: NotificationService | undefined;
  let smtp: Awaited<ReturnType<typeof startEphemeralSmtpServer>> | undefined;
  let reachable = false;
  const jwt = new JwtService({ secret: SECRET });

  const prevSmtpHost = process.env.SMTP_HOST;
  const prevSmtpPort = process.env.SMTP_PORT;
  const prevSmtpSecure = process.env.SMTP_SECURE;

  const u = {
    admin: randomUUID(),
    lectA: randomUUID(),
    stuA: randomUUID(),
    stuB: randomUUID(),
  };
  const courseActive = randomUUID();
  const courseArchived = randomUUID();
  const auth: Record<keyof typeof u, string> = {
    admin: "",
    lectA: "",
    stuA: "",
    stuB: "",
  };

  const q = (t: string, p: unknown[] = []) => pool!.query(t, p);
  const http = () => request(app!.getHttpServer());

  beforeAll(async () => {
    const admin0 = new Pool({ ...base, database: "postgres" });
    const ok = await verifyPostgresOrFailClosed(
      admin0,
      "deadlines-notifications-admin.integration.e2e-spec",
    );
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

    smtp = await startEphemeralSmtpServer();
    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = String(smtp.port);
    process.env.SMTP_SECURE = "false";

    const db = {
      query: (t: string, p?: any[]) => pool!.query(t, p),
      getClient: () => pool!.connect(),
    };

    const configMap: Record<string, any> = {
      JWT_SECRET: SECRET,
      NODE_ENV: "test",
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: String(smtp.port),
      SMTP_SECURE: "false",
      FRONTEND_URL: "http://localhost:5173",
    };

    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule.register({ defaultStrategy: "jwt" })],
      controllers: [
        CaseController,
        CourseController,
        StudentController,
        BranchingAttemptController,
        ReasoningController,
        ReviewStudyController,
        LecturerFeedbackController,
        NotificationController,
        AdminController,
      ],
      providers: [
        Reflector,
        JwtStrategy,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        {
          provide: AuthService,
          useValue: {
            validateToken: async (payload: { sub: string; email?: string; role?: string }) => {
              const r = await pool!.query(
                `SELECT id, email, full_name, role, is_active FROM users WHERE id = $1`,
                [payload.sub],
              );
              const row = r.rows[0];
              if (!row || row.is_active === false) {
                return null;
              }
              return {
                id: row.id,
                email: row.email,
                fullName: row.full_name,
                role: row.role,
              };
            },
          },
        },
        AuditService,
        MailService,
        CaseService,
        CourseService,
        BranchingAttemptService,
        ReasoningService,
        ReviewStudyService,
        LecturerFeedbackService,
        NotificationService,
        AdminService,
        {
          provide: AiHealthService,
          useValue: {
            check: async () => ({
              status: "UP",
              provider: "gemini",
              model: "gemini-3.5-flash",
              version: "1.0.0",
            }),
          },
        },
        { provide: JwtService, useValue: jwt },
        {
          provide: ConfigService,
          useValue: { get: (k: string, d?: any) => (k in configMap ? configMap[k] : d) },
        },
        { provide: DatabaseService, useValue: db },
        AiClientService,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api/v1");
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    notificationService = moduleRef.get(NotificationService);

    await q(
      `INSERT INTO users (id, email, password_hash, full_name, role, preferred_language, lecturer_verification_status)
       VALUES ($1, 'admin025@test.local', 'h', 'Admin 025', 'ADMIN', 'vi', 'NOT_APPLICABLE'),
              ($2, 'lect025@test.local', 'h', 'Lecturer 025', 'LECTURER', 'vi', 'VERIFIED'),
              ($3, 'stua025@test.local', 'h', 'Student A 025', 'STUDENT', 'vi', 'NOT_APPLICABLE'),
              ($4, 'stub025@test.local', 'h', 'Student B 025', 'STUDENT', 'en', 'NOT_APPLICABLE')`,
      [u.admin, u.lectA, u.stuA, u.stuB],
    );
    await q(
      `INSERT INTO courses (id, name, course_code, lecturer_id, is_active)
       VALUES ($1, 'Corporate Governance 025', 'GOV025', $3, TRUE),
              ($2, 'Archived Course 025', 'ARC025', $3, FALSE)`,
      [courseActive, courseArchived, u.lectA],
    );
    await q(
      `INSERT INTO course_enrollments (course_id, student_id)
       VALUES ($1, $3), ($1, $4), ($2, $3)`,
      [courseActive, courseArchived, u.stuA, u.stuB],
    );

    auth.admin = `Bearer ${jwt.sign({ sub: u.admin, email: "admin025@test.local", role: "ADMIN" })}`;
    auth.lectA = `Bearer ${jwt.sign({ sub: u.lectA, email: "lect025@test.local", role: "LECTURER" })}`;
    auth.stuA = `Bearer ${jwt.sign({ sub: u.stuA, email: "stua025@test.local", role: "STUDENT" })}`;
    auth.stuB = `Bearer ${jwt.sign({ sub: u.stuB, email: "stub025@test.local", role: "STUDENT" })}`;
  }, 60_000);

  afterAll(async () => {
    if (prevSmtpHost === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = prevSmtpHost;
    if (prevSmtpPort === undefined) delete process.env.SMTP_PORT;
    else process.env.SMTP_PORT = prevSmtpPort;
    if (prevSmtpSecure === undefined) delete process.env.SMTP_SECURE;
    else process.env.SMTP_SECURE = prevSmtpSecure;

    if (app) await app.close().catch(() => undefined);
    if (smtp) await smtp.close().catch(() => undefined);
    if (pool) await pool.end().catch(() => undefined);
    if (reachable) {
      const admin0 = new Pool({ ...base, database: "postgres" });
      await admin0.query(`DROP DATABASE IF EXISTS "${DB_NAME}"`).catch(() => undefined);
      await admin0.end().catch(() => undefined);
    }
  });

  async function seedBranchingCase(opts: {
    courseId?: string;
    title: string;
    status: "DRAFT" | "PUBLISHED";
    dueAt?: string | null;
    latePolicy?: "ALLOW_LATE_WITH_TAG" | "CLOSE_AFTER_DEADLINE";
  }) {
    const caseId = randomUUID();
    const rootNodeId = randomUUID();
    const termNodeId = randomUUID();
    const optA = randomUUID();
    const optB = randomUUID();

    await q(
      `INSERT INTO cases (id, title, description, course_id, created_by, status, learning_mode, due_at, late_policy)
       VALUES ($1, $2, 'Desc', $3, $4, $5, 'BRANCHING_STUDY', $6, $7)`,
      [
        caseId,
        opts.title,
        opts.courseId ?? courseActive,
        u.lectA,
        opts.status,
        opts.dueAt ?? null,
        opts.latePolicy ?? "ALLOW_LATE_WITH_TAG",
      ],
    );
    await q(
      `INSERT INTO case_nodes (id, case_id, situation, is_terminal, is_pivotal)
       VALUES ($1, $3, 'Root decision node situation', FALSE, FALSE),
              ($2, $3, 'Terminal outcome reached', TRUE, FALSE)`,
      [rootNodeId, termNodeId, caseId],
    );
    await q(`UPDATE cases SET root_node_id = $1 WHERE id = $2`, [rootNodeId, caseId]);
    await q(
      `INSERT INTO case_options (id, node_id, option_text, consequence, next_node_id)
       VALUES ($1, $3, 'Option A', 'Consequence A', $4),
              ($2, $3, 'Option B', 'Consequence B', $4)`,
      [optA, optB, rootNodeId, termNodeId],
    );

    return { caseId, rootNodeId, termNodeId, optA, optB };
  }

  async function seedReviewCase(opts: {
    courseId?: string;
    title: string;
    status: "DRAFT" | "PUBLISHED";
    dueAt?: string | null;
    latePolicy?: "ALLOW_LATE_WITH_TAG" | "CLOSE_AFTER_DEADLINE";
  }) {
    const caseId = randomUUID();
    await q(
      `INSERT INTO cases (id, title, description, context_text, problem_text, course_id, created_by, status, learning_mode, due_at, late_policy)
       VALUES ($1, $2, 'Desc', 'Detailed context text for review case', 'Detailed problem question', $3, $4, $5, 'REVIEW_STUDY', $6, $7)`,
      [
        caseId,
        opts.title,
        opts.courseId ?? courseActive,
        u.lectA,
        opts.status,
        opts.dueAt ?? null,
        opts.latePolicy ?? "ALLOW_LATE_WITH_TAG",
      ],
    );
    return { caseId };
  }

  it("1. persists dueAt & latePolicy via PUT /cases/:id, exposes them to students on PUBLISHED cases without tree leakage, and clones them on POST /cases/:id/versions", async () => {
    if (!reachable) return;

    const { caseId } = await seedBranchingCase({
      title: "Deadline Config & Clone Case",
      status: "DRAFT",
    });
    const targetDue = new Date(Date.now() + 72 * 3_600_000).toISOString();

    const putRes = await http()
      .put(`/api/v1/cases/${caseId}`)
      .set("Authorization", auth.lectA)
      .send({ dueAt: targetDue, latePolicy: "CLOSE_AFTER_DEADLINE" })
      .expect(200);

    expect(putRes.body.data.dueAt).toBe(targetDue);
    expect(putRes.body.data.latePolicy).toBe("CLOSE_AFTER_DEADLINE");

    // Publish v1: DRAFT -> REVIEWED -> APPROVED -> PUBLISHED
    for (const nextStatus of ["REVIEWED", "APPROVED", "PUBLISHED"] as const) {
      await http()
        .patch(`/api/v1/cases/${caseId}/status`)
        .set("Authorization", auth.lectA)
        .send({ status: nextStatus })
        .expect(200);
    }

    // Student read returns dueAt & latePolicy and never leaks decision tree nodes
    const stuGet = await http()
      .get(`/api/v1/cases/${caseId}`)
      .set("Authorization", auth.stuA)
      .expect(200);
    expect(stuGet.body.data.dueAt).toBe(targetDue);
    expect(stuGet.body.data.latePolicy).toBe("CLOSE_AFTER_DEADLINE");
    expect(stuGet.body.data.nodes).toBeUndefined();

    // Clone v2 via POST /cases/:id/versions -> inherits dueAt & latePolicy
    const cloneRes = await http()
      .post(`/api/v1/cases/${caseId}/versions`)
      .set("Authorization", auth.lectA)
      .expect(201);
    expect(cloneRes.body.data.version).toBe(2);
    expect(cloneRes.body.data.dueAt).toBe(targetDue);
    expect(cloneRes.body.data.latePolicy).toBe("CLOSE_AFTER_DEADLINE");

    // Lecturer can clear dueAt on v2 draft by sending null
    const clearRes = await http()
      .put(`/api/v1/cases/${cloneRes.body.data.id}`)
      .set("Authorization", auth.lectA)
      .send({ dueAt: null })
      .expect(200);
    expect(clearRes.body.data.dueAt).toBeNull();
  });

  it("2. enforces CLOSE_AFTER_DEADLINE (403 DEADLINE_CLOSED) on late Branching start/step/reflection and Review Study submit while preserving read & lecturer feedback access (CHK003)", async () => {
    if (!reachable) return;

    const futureDue = new Date(Date.now() + 3_600_000).toISOString();
    const pastDue = new Date(Date.now() - 3_600_000).toISOString();

    const branching = await seedBranchingCase({
      title: "Strict Close Branching Case",
      status: "PUBLISHED",
      dueAt: futureDue,
      latePolicy: "CLOSE_AFTER_DEADLINE",
    });

    // stuA starts an in-progress attempt before deadline; stuB completes an attempt before deadline
    const stuAStart = await http()
      .post(`/api/v1/cases/${branching.caseId}/branching-attempts`)
      .set("Authorization", auth.stuA)
      .expect(201);
    const inProgressAttemptId = stuAStart.body.data.id;

    const stuBStart = await http()
      .post(`/api/v1/cases/${branching.caseId}/branching-attempts`)
      .set("Authorization", auth.stuB)
      .expect(201);
    const completedBeforeDueId = stuBStart.body.data.id;
    await http()
      .post(`/api/v1/branching-attempts/${completedBeforeDueId}/step`)
      .set("Authorization", auth.stuB)
      .send({ nodeId: branching.rootNodeId, selectedOptionId: branching.optA })
      .expect(201);

    // Move case deadline into the past
    await q(`UPDATE cases SET due_at = $1 WHERE id = $2`, [pastDue, branching.caseId]);

    // (a) Starting a new Branching attempt after deadline -> 403 DEADLINE_CLOSED
    const lateStart = await http()
      .post(`/api/v1/cases/${branching.caseId}/branching-attempts`)
      .set("Authorization", auth.stuB)
      .expect(403);
    expect(lateStart.body).toMatchObject({
      code: "DEADLINE_CLOSED",
      dueAt: pastDue,
    });

    // (b) Advancing an in-progress attempt after deadline -> 403 DEADLINE_CLOSED
    const lateStep = await http()
      .post(`/api/v1/branching-attempts/${inProgressAttemptId}/step`)
      .set("Authorization", auth.stuA)
      .send({ nodeId: branching.rootNodeId, selectedOptionId: branching.optA })
      .expect(403);
    expect(lateStep.body.code).toBe("DEADLINE_CLOSED");

    // (c) Submitting reflection after deadline -> 403 DEADLINE_CLOSED
    const lateRefl = await http()
      .post(`/api/v1/branching-attempts/${completedBeforeDueId}/reflection`)
      .set("Authorization", auth.stuB)
      .send({ reflectionText: "Post-deadline reflection attempt that should be rejected cleanly." })
      .expect(403);
    expect(lateRefl.body.code).toBe("DEADLINE_CLOSED");

    // (d) Student can still read previously completed attempt & Lecturer can still post qualitative feedback
    const getCompleted = await http()
      .get(`/api/v1/branching-attempts/${completedBeforeDueId}`)
      .set("Authorization", auth.stuB)
      .expect(200);
    expect(getCompleted.body.data.isCompleted).toBe(true);
    expect(getCompleted.body.data.isLate).toBe(false);

    await http()
      .post(`/api/v1/lecturer-feedback`)
      .set("Authorization", auth.lectA)
      .send({
        branchingAttemptId: completedBeforeDueId,
        feedbackText: "Thấu đáo và bám sát dữ kiện quản trị doanh nghiệp trước thời hạn.",
      })
      .expect(201);

    // (e) Review Study under CLOSE_AFTER_DEADLINE -> 403 DEADLINE_CLOSED
    const review = await seedReviewCase({
      title: "Strict Close Review Study Case",
      status: "PUBLISHED",
      dueAt: pastDue,
      latePolicy: "CLOSE_AFTER_DEADLINE",
    });

    const lateReview = await http()
      .post(`/api/v1/cases/${review.caseId}/review-study/submit`)
      .set("Authorization", auth.stuA)
      .send({
        studentAnalysis: "Late analysis text",
        proposedSolution: "Comprehensive governance restructuring proposal",
        reasoningText: "Grounded in fiduciary duty principles from syllabus",
      })
      .expect(403);
    expect(lateReview.body).toMatchObject({
      code: "DEADLINE_CLOSED",
      dueAt: pastDue,
    });
  });

  it("3. marks late completions & submissions with isLate=true under ALLOW_LATE_WITH_TAG across Branching, Review Study, and Lecturer Feedback Queue (CHK003)", async () => {
    if (!reachable) return;

    const pastDue = new Date(Date.now() - 2 * 3_600_000).toISOString();
    const branching = await seedBranchingCase({
      title: "Allow Late Branching Case",
      status: "PUBLISHED",
      dueAt: pastDue,
      latePolicy: "ALLOW_LATE_WITH_TAG",
    });
    const review = await seedReviewCase({
      title: "Allow Late Review Study Case",
      status: "PUBLISHED",
      dueAt: pastDue,
      latePolicy: "ALLOW_LATE_WITH_TAG",
    });

    // Late Branching attempt -> completes with isLate === true & allows reflection
    const startRes = await http()
      .post(`/api/v1/cases/${branching.caseId}/branching-attempts`)
      .set("Authorization", auth.stuA)
      .expect(201);
    const attemptId = startRes.body.data.id;

    await http()
      .post(`/api/v1/branching-attempts/${attemptId}/step`)
      .set("Authorization", auth.stuA)
      .send({ nodeId: branching.rootNodeId, selectedOptionId: branching.optA })
      .expect(201);

    const reflRes = await http()
      .post(`/api/v1/branching-attempts/${attemptId}/reflection`)
      .set("Authorization", auth.stuA)
      .send({
        reflectionText: "Bài phản tư nộp sau hạn nhưng được chấp nhận kèm nhãn Trễ hạn rõ ràng.",
      })
      .expect(201);
    expect(reflRes.body.data.isLate).toBe(true);

    const detailRes = await http()
      .get(`/api/v1/branching-attempts/${attemptId}`)
      .set("Authorization", auth.stuA)
      .expect(200);
    expect(detailRes.body.data.isLate).toBe(true);

    const listRes = await http()
      .get(`/api/v1/cases/${branching.caseId}/attempts`)
      .set("Authorization", auth.stuA)
      .expect(200);
    expect(listRes.body.data[0]?.isLate).toBe(true);

    // Late Review Study submission -> 201 with isLate === true
    const rsRes = await http()
      .post(`/api/v1/cases/${review.caseId}/review-study/submit`)
      .set("Authorization", auth.stuA)
      .send({
        studentAnalysis: "Phân tích tình huống quản trị sau hạn nộp",
        proposedSolution: "Đề xuất cơ chế kiểm soát nội bộ độc lập hai tầng",
        reasoningText: "Lập luận dựa trên chuẩn mực quản trị công ty đại chúng trong học liệu",
      })
      .expect(201);
    expect(rsRes.body.data.isLate).toBe(true);

    const rsDetail = await http()
      .get(`/api/v1/review-study/submissions/${rsRes.body.data.id}`)
      .set("Authorization", auth.stuA)
      .expect(200);
    expect(rsDetail.body.data.isLate).toBe(true);

    // Lecturer Feedback Queue surfaces isLate === true for BOTH Branching & Review Study
    const queueRes = await http()
      .get(`/api/v1/lecturer-feedback/submissions`)
      .set("Authorization", auth.lectA)
      .expect(200);
    const items: any[] = queueRes.body.data.items;
    const queuedBranch = items.find(
      (i) => i.targetType === "BRANCHING_STUDY" && i.targetId === attemptId,
    );
    const queuedReview = items.find(
      (i) => i.targetType === "REVIEW_STUDY" && i.targetId === rsRes.body.data.id,
    );
    expect(queuedBranch?.isLate).toBe(true);
    expect(queuedReview?.isLate).toBe(true);
  });

  it("4. dispatches 24H & 2H In-App + SMTP Email reminders only to incomplete enrolled students in active courses with 0 duplicates across repeated runs & advisory-lock contention (CHK002)", async () => {
    if (!reachable || !notificationService || !smtp) return;

    smtp.messages.length = 0;
    // Use a dynamic future anchor (+30d) so Test 1's (Date.now() + 72h) case never collides with [now, now + 24h]
    const now = new Date(Date.now() + 30 * 86_400_000);
    const dueIn20h = new Date(now.getTime() + 20 * 3_600_000).toISOString();
    const dueIn90m = new Date(now.getTime() + 90 * 60_000).toISOString();

    // Seed active Review Study case due in 20h, where stuB has already submitted and stuA has NOT
    const activeReminderCase = await seedReviewCase({
      courseId: courseActive,
      title: "24H/2H Reminder Target Case",
      status: "PUBLISHED",
      dueAt: dueIn20h,
      latePolicy: "ALLOW_LATE_WITH_TAG",
    });
    await q(
      `INSERT INTO review_study_submissions (id, case_id, student_id, proposed_solution, reasoning_text)
       VALUES ($1, $2, $3, 'Already submitted solution text', 'Already submitted reasoning text')`,
      [randomUUID(), activeReminderCase.caseId, u.stuB],
    );

    // Seed archived-course case due in 20h -> must NOT trigger any reminder
    await seedReviewCase({
      courseId: courseArchived,
      title: "Archived Course Reminder Case",
      status: "PUBLISHED",
      dueAt: dueIn20h,
    });

    // (a) Advisory lock contention check: holding DEADLINE_REMINDER_LOCK_KEY causes scan to skip cleanly
    const lockClient = await pool!.connect();
    try {
      await lockClient.query("SELECT pg_advisory_lock($1)", [DEADLINE_REMINDER_LOCK_KEY]);
      const skippedRun = await notificationService.processDeadlineReminders(now);
      expect(skippedRun).toEqual({
        skipped: true,
        dispatchedInApp: 0,
        dispatchedEmail: 0,
      });
    } finally {
      await lockClient.query("SELECT pg_advisory_unlock($1)", [DEADLINE_REMINDER_LOCK_KEY]);
      lockClient.release();
    }

    // (b) Run processDeadlineReminders 3 times consecutively in 24H window -> 0 duplicates!
    const run1 = await notificationService.processDeadlineReminders(now);
    const run2 = await notificationService.processDeadlineReminders(now);
    const run3 = await notificationService.processDeadlineReminders(now);

    expect(run1).toEqual({ skipped: false, dispatchedInApp: 1, dispatchedEmail: 1 });
    expect(run2).toEqual({ skipped: false, dispatchedInApp: 0, dispatchedEmail: 0 });
    expect(run3).toEqual({ skipped: false, dispatchedInApp: 0, dispatchedEmail: 0 });
    expect(smtp.messages).toHaveLength(1);
    expect(smtp.messages[0].envelopeTo.join(",")).toContain("stua025@test.local");

    // (c) Move case into 2H window & run twice -> dispatches 1 additional 2H In-App + 1 Email, 0 duplicates
    await q(`UPDATE cases SET due_at = $1 WHERE id = $2`, [dueIn90m, activeReminderCase.caseId]);
    const run2hFirst = await notificationService.processDeadlineReminders(now);
    const run2hSecond = await notificationService.processDeadlineReminders(now);

    expect(run2hFirst).toEqual({ skipped: false, dispatchedInApp: 1, dispatchedEmail: 1 });
    expect(run2hSecond).toEqual({ skipped: false, dispatchedInApp: 0, dispatchedEmail: 0 });
    expect(smtp.messages).toHaveLength(2);

    // Completed student stuB received 0 notifications
    const stuBNotifs = await http()
      .get("/api/v1/notifications")
      .set("Authorization", auth.stuB)
      .expect(200);
    expect(stuBNotifs.body.data).toEqual({ items: [], unreadCount: 0 });

    // Incomplete student stuA received 2 notifications (DEADLINE_2H, DEADLINE_24H)
    const stuANotifs = await http()
      .get("/api/v1/notifications")
      .set("Authorization", auth.stuA)
      .expect(200);
    expect(stuANotifs.body.data.unreadCount).toBe(2);
    expect(stuANotifs.body.data.items).toHaveLength(2);
    expect(stuANotifs.body.data.items.map((n: any) => n.type).sort()).toEqual([
      "DEADLINE_REMINDER_24H",
      "DEADLINE_REMINDER_2H",
    ]);
    expect(stuANotifs.body.data.items[0].linkPath).toBe(
      `/student/cases/${activeReminderCase.caseId}/review-study`,
    );

    const firstNotifId = stuANotifs.body.data.items[0].id;

    // Cross-user isolation: stuB cannot mark stuA's notification read (404)
    await http()
      .patch(`/api/v1/notifications/${firstNotifId}/read`)
      .set("Authorization", auth.stuB)
      .expect(404);

    // stuA marks 1 notification read -> unreadCount drops to 1
    const markOne = await http()
      .patch(`/api/v1/notifications/${firstNotifId}/read`)
      .set("Authorization", auth.stuA)
      .expect(200);
    expect(markOne.body.data.unreadCount).toBe(1);
    expect(markOne.body.data.readAt).toBeTruthy();

    // stuA marks remaining notifications read -> HTTP 200, unreadCount === 0
    const markAll = await http()
      .post("/api/v1/notifications/read-all")
      .set("Authorization", auth.stuA)
      .expect(200);
    expect(markAll.body.data).toEqual({ markedCount: 1, unreadCount: 0 });
  });

  it("5. returns accurate 7d & 30d PostgreSQL generate_series activity series on GET /admin/overview and updates lockedUsers KPI on PATCH /admin/users/:id/status (CHK001 & CHK004)", async () => {
    if (!reachable) return;

    // Seed LOGIN_SUCCEEDED today & 15 days ago + published case 15 days ago
    await q(
      `INSERT INTO audit_events (event_type, outcome, actor_id, created_at, meta)
       VALUES ('LOGIN_SUCCEEDED', 'SUCCESS', $1, NOW(), '{}'::jsonb),
              ('LOGIN_SUCCEEDED', 'SUCCESS', $1, NOW() - INTERVAL '15 days', '{}'::jsonb)`,
      [u.stuA],
    );
    const oldPublishedCaseId = randomUUID();
    await q(
      `INSERT INTO cases (id, title, course_id, created_by, status, learning_mode, created_at, updated_at)
       VALUES ($1, '15d Historical Published Case', $2, $3, 'PUBLISHED', 'REVIEW_STUDY', NOW() - INTERVAL '15 days', NOW() - INTERVAL '15 days')`,
      [oldPublishedCaseId, courseActive, u.lectA],
    );

    // (a) 7d range -> continuous 7-day series
    const ov7 = await http()
      .get("/api/v1/admin/overview?range=7d")
      .set("Authorization", auth.admin)
      .expect(200);
    expect(ov7.body.data.activityRange).toBe("7d");
    expect(ov7.body.data.activitySeries).toHaveLength(7);
    const totalLogins7d = ov7.body.data.activitySeries.reduce(
      (sum: number, pt: any) => sum + pt.logins,
      0,
    );
    const totalCompletions7d = ov7.body.data.activitySeries.reduce(
      (sum: number, pt: any) => sum + pt.learningCompletions,
      0,
    );
    expect(totalLogins7d).toBeGreaterThanOrEqual(1);
    expect(totalCompletions7d).toBeGreaterThanOrEqual(3); // 2 branching + 2 review submissions seeded in tests 2–4

    // (b) 30d range -> continuous 30-day series including events 15 days ago
    const ov30 = await http()
      .get("/api/v1/admin/overview?range=30d")
      .set("Authorization", auth.admin)
      .expect(200);
    expect(ov30.body.data.activityRange).toBe("30d");
    expect(ov30.body.data.activitySeries).toHaveLength(30);
    const totalLogins30d = ov30.body.data.activitySeries.reduce(
      (sum: number, pt: any) => sum + pt.logins,
      0,
    );
    const totalPublished30d = ov30.body.data.activitySeries.reduce(
      (sum: number, pt: any) => sum + pt.publishedCases,
      0,
    );
    expect(totalLogins30d).toBeGreaterThan(totalLogins7d);
    expect(totalPublished30d).toBeGreaterThan(
      ov7.body.data.activitySeries.reduce((s: number, pt: any) => s + pt.publishedCases, 0),
    );

    // (c) Invalid range rejected with 400
    await http()
      .get("/api/v1/admin/overview?range=90d")
      .set("Authorization", auth.admin)
      .expect(400);

    // (d) Lock & unlock stuB -> GET /admin/users metrics.lockedUsers reflects change immediately
    const beforeUsers = await http()
      .get("/api/v1/admin/users")
      .set("Authorization", auth.admin)
      .expect(200);
    const initialLocked = beforeUsers.body.data.metrics.lockedUsers;

    const lockRes = await http()
      .patch(`/api/v1/admin/users/${u.stuB}/status`)
      .set("Authorization", auth.admin)
      .send({ status: "LOCKED" })
      .expect(200);
    expect(lockRes.body.data.status).toBe("LOCKED");

    const lockedUsersList = await http()
      .get("/api/v1/admin/users")
      .set("Authorization", auth.admin)
      .expect(200);
    expect(lockedUsersList.body.data.metrics.lockedUsers).toBe(initialLocked + 1);

    const unlockRes = await http()
      .patch(`/api/v1/admin/users/${u.stuB}/status`)
      .set("Authorization", auth.admin)
      .send({ status: "ACTIVE" })
      .expect(200);
    expect(unlockRes.body.data.status).toBe("ACTIVE");

    const unlockedUsersList = await http()
      .get("/api/v1/admin/users")
      .set("Authorization", auth.admin)
      .expect(200);
    expect(unlockedUsersList.body.data.metrics.lockedUsers).toBe(initialLocked);
  });
});
