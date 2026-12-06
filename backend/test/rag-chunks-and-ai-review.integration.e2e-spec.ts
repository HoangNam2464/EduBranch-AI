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
import { MinioService } from "../src/common/minio/minio.service";
import { JwtAuthGuard } from "../src/modules/auth/jwt-auth.guard";
import { RolesGuard } from "../src/modules/auth/guards/roles.guard";
import { JwtStrategy } from "../src/modules/auth/jwt.strategy";
import { AuthService } from "../src/modules/auth/auth.service";
import { MaterialController } from "../src/modules/material/material.controller";
import { MaterialService } from "../src/modules/material/material.service";
import { CaseController } from "../src/modules/case/case.controller";
import { CaseService } from "../src/modules/case/case.service";
import { verifyPostgresOrFailClosed } from "./helpers/require-postgres";

/**
 * Spec 020 — Real HTTP + PostgreSQL 16 Integration Suite:
 * - B4: GET /api/v1/materials/:id/chunks (strict owning-Lecturer RBAC, PDF vs DOCX pageCount, PENDING/FAILED empty chunks)
 * - C7: POST /api/v1/cases/generate with learningMode="REVIEW_STUDY" -> DRAFT persistence + full lifecycle -> PUBLISHED + manual non-regression
 * - T1: Persistent PostgreSQL case_generation_requests idempotency across NestJS app restart, 409 mismatch/in-progress, FAILED & stale >90s retry
 */
describe("Spec 020: RAG Chunks Inspector, AI Review Study & Persistent Generation Idempotency (Real HTTP + PG16)", () => {
  const base = {
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.POSTGRES_PORT || 5432),
    user: process.env.POSTGRES_USER || "edubranch",
    password: process.env.POSTGRES_PASSWORD || "changeme_db_password",
    connectionTimeoutMillis: 2000,
  };
  const DB_NAME = `edubranch_spec020_e2e_it_${process.pid}`;
  const SECRET = "spec-020-http-e2e-jwt-secret-at-least-32-characters";
  const AI_TIMEOUT_MS = 350;

  let pool: Pool | undefined;
  let app: INestApplication | undefined;
  let reachable = false;

  const realFetch = global.fetch;
  const fetchStub = jest.fn();
  const jwt = new JwtService({ secret: SECRET });

  const u = {
    lectA: randomUUID(),
    lectB: randomUUID(),
    stuEnrolled: randomUUID(),
    admin: randomUUID(),
  };
  const auth: Record<keyof typeof u, string> = {
    lectA: "",
    lectB: "",
    stuEnrolled: "",
    admin: "",
  };

  const courseA = randomUUID();
  const pdfMaterialId = randomUUID();
  const docxMaterialId = randomUUID();
  const pendingMaterialId = randomUUID();
  const failedMaterialId = randomUUID();
  const chunkPdf0 = randomUUID();
  const chunkPdf1 = randomUUID();
  const chunkDocx0 = randomUUID();

  const q = (sql: string, params: unknown[] = []) => pool!.query(sql, params);
  const http = () => request(app!.getHttpServer());
  const aiGenCalls = () =>
    fetchStub.mock.calls.filter(([url]) => String(url).endsWith("/internal/v1/generation/generate-case")).length;

  async function bootstrapAppInstance(): Promise<INestApplication> {
    const db = {
      query: (sql: string, params?: any[]) => pool!.query(sql, params),
      getClient: () => pool!.connect(),
    };
    const mockMinio = {
      putObject: jest.fn(),
      removeObject: jest.fn(),
      getBucketName: () => "edubranch-spec020-test",
      generateSecureObjectKey: (cId: string, name: string) => `materials/${cId}/${randomUUID()}/${name}`,
    };

    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule.register({ defaultStrategy: "jwt" })],
      controllers: [MaterialController, CaseController],
      providers: [
        JwtStrategy,
        AuthService,
        AuditService,
        MaterialService,
        CaseService,
        AiClientService,
        { provide: JwtService, useValue: jwt },
        {
          provide: ConfigService,
          useValue: {
            get: (k: string, d?: any) => {
              if (k === "JWT_SECRET") return SECRET;
              if (k === "AI_SERVICE_TIMEOUT_MS") return AI_TIMEOUT_MS;
              if (k === "AI_CHALLENGE_TIMEOUT_MS") return 300;
              if (k === "AI_SERVICE_URL") return "http://ai-service.internal:8000";
              if (k === "INTERNAL_API_KEY") return "internal-spec020-key";
              return d;
            },
          },
        },
        { provide: DatabaseService, useValue: db },
        { provide: MinioService, useValue: mockMinio },
      ],
    }).compile();

    const instance = moduleRef.createNestApplication();
    instance.setGlobalPrefix("api/v1");
    instance.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    const reflector = instance.get(Reflector);
    instance.useGlobalGuards(new JwtAuthGuard(reflector), new RolesGuard(reflector));
    await instance.init();
    return instance;
  }

  beforeAll(async () => {
    const adminPool = new Pool({ ...base, database: "postgres" });
    const ok = await verifyPostgresOrFailClosed(adminPool, "rag-chunks-and-ai-review.integration.e2e-spec");
    if (!ok) {
      await adminPool.end().catch(() => undefined);
      return;
    }
    try {
      await adminPool.query(`DROP DATABASE IF EXISTS "${DB_NAME}"`);
      await adminPool.query(`CREATE DATABASE "${DB_NAME}"`);
      pool = new Pool({ ...base, database: DB_NAME, max: 10 });
      await new MigrationRunner(pool).run();
      reachable = true;
    } finally {
      await adminPool.end().catch(() => undefined);
    }

    app = await bootstrapAppInstance();

    const people: Array<[keyof typeof u, string]> = [
      ["lectA", "LECTURER"],
      ["lectB", "LECTURER"],
      ["stuEnrolled", "STUDENT"],
      ["admin", "ADMIN"],
    ];
    for (const [key, role] of people) {
      await q(`INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1, $2, 'h', $3, $4)`, [
        u[key],
        `${key}@spec020.edu.vn`,
        key,
        role,
      ]);
      auth[key] = `Bearer ${jwt.sign({ sub: u[key], email: `${key}@spec020.edu.vn`, role })}`;
    }

    await q(
      `INSERT INTO courses (id, name, description, course_code, lecturer_id, invite_code, invite_code_active, is_active)
       VALUES ($1, 'Quản trị rủi ro tài chính', 'Spec 020 course', 'FIN402', $2, 'SPEC020A', TRUE, TRUE)`,
      [courseA, u.lectA],
    );
    await q(`INSERT INTO course_enrollments (course_id, student_id) VALUES ($1, $2)`, [courseA, u.stuEnrolled]);

    // Seed PDF material (COMPLETED, 2 chunks on pages 1 & 4), DOCX material (COMPLETED, 1 chunk with NULL page_number), PENDING & FAILED materials
    await q(
      `INSERT INTO teaching_materials (id, original_filename, stored_object_key, mime_type, size_bytes, course_id, uploaded_by, processing_status, chunk_count, processing_error)
       VALUES
         ($1, 'fin-risk.pdf', 'materials/c/fin-risk.pdf', 'application/pdf', 4096, $5, $6, 'COMPLETED', 2, NULL),
         ($2, 'case-notes.docx', 'materials/c/case-notes.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 2048, $5, $6, 'COMPLETED', 1, NULL),
         ($3, 'queued.pdf', 'materials/c/queued.pdf', 'application/pdf', 1024, $5, $6, 'PENDING', 0, NULL),
         ($4, 'broken.pdf', 'materials/c/broken.pdf', 'application/pdf', 1024, $5, $6, 'FAILED', 0, 'Parser error')`,
      [pdfMaterialId, docxMaterialId, pendingMaterialId, failedMaterialId, courseA, u.lectA],
    );

    const vecLiteral = `('[' || repeat('0.05,', 767) || '0.05]')::vector`;
    await q(
      `INSERT INTO document_chunks (id, material_id, course_id, chunk_index, page_number, token_count, embedding_model, chunk_text, embedding)
       VALUES
         ($1, $4, $6, 1, 4, 520, 'gemini-embedding-001', 'Chương 2: Quản trị thanh khoản và dự trữ bắt buộc trong hệ thống ngân hàng.', ${vecLiteral}),
         ($2, $4, $6, 0, 1, 580, 'gemini-embedding-001', 'Chương 1: Khung phân tích rủi ro lãi suất và kỳ hạn tài sản nợ - có.', ${vecLiteral}),
         ($3, $5, $6, 0, NULL, 440, 'text-embedding-3-small', 'Tài liệu DOCX hướng dẫn thảo luận tình huống mở không phân trang.', ${vecLiteral})`,
      [chunkPdf1, chunkPdf0, chunkDocx0, pdfMaterialId, docxMaterialId, courseA],
    );
  }, 60_000);

  afterAll(async () => {
    global.fetch = realFetch;
    await app?.close().catch(() => undefined);
    if (pool) await pool.end().catch(() => undefined);
    if (reachable) {
      const adminPool = new Pool({ ...base, database: "postgres" });
      try {
        await adminPool.query(`DROP DATABASE IF EXISTS "${DB_NAME}"`);
      } finally {
        await adminPool.end().catch(() => undefined);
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

  const itDb = (name: string, fn: () => Promise<void>) =>
    it(name, async () => {
      if (!reachable) return;
      await fn();
    });

  describe("B4: GET /api/v1/materials/:id/chunks — RBAC & PDF/DOCX/Empty contracts", () => {
    itDb("returns ordered chunks, pageCount, totalTokens, and embeddingModel for owning Lecturer on PDF material", async () => {
      const res = await http().get(`/api/v1/materials/${pdfMaterialId}/chunks`).set("Authorization", auth.lectA);
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("SUCCESS");
      expect(res.body.data).toMatchObject({
        materialId: pdfMaterialId,
        courseId: courseA,
        processingStatus: "COMPLETED",
        chunkCount: 2,
        pageCount: 4,
        totalTokens: 1100,
        embeddingModel: "gemini-embedding-001",
      });
      // Must be ordered by chunk_index ASC even though chunk_index=1 was inserted before chunk_index=0
      expect(res.body.data.chunks.map((c: any) => c.chunkIndex)).toEqual([0, 1]);
      expect(res.body.data.chunks[0]).toMatchObject({
        id: chunkPdf0,
        chunkIndex: 0,
        pageNumber: 1,
        tokenCount: 580,
        embeddingModel: "gemini-embedding-001",
      });
    });

    itDb("returns pageCount: null for DOCX material without page numbers and empty chunks for PENDING/FAILED", async () => {
      const docxRes = await http().get(`/api/v1/materials/${docxMaterialId}/chunks`).set("Authorization", auth.lectA);
      expect(docxRes.status).toBe(200);
      expect(docxRes.body.data).toMatchObject({
        materialId: docxMaterialId,
        chunkCount: 1,
        pageCount: null,
        totalTokens: 440,
        embeddingModel: "text-embedding-3-small",
      });
      expect(docxRes.body.data.chunks[0].pageNumber).toBeNull();

      for (const [id, status] of [
        [pendingMaterialId, "PENDING"],
        [failedMaterialId, "FAILED"],
      ] as const) {
        const emptyRes = await http().get(`/api/v1/materials/${id}/chunks`).set("Authorization", auth.lectA);
        expect(emptyRes.status).toBe(200);
        expect(emptyRes.body.data).toEqual({
          materialId: id,
          courseId: courseA,
          processingStatus: status,
          chunkCount: 0,
          pageCount: null,
          totalTokens: 0,
          embeddingModel: null,
          chunks: [],
        });
      }
    });

    itDb("enforces 400 malformed UUID, 401 unauthenticated, 403 enrolled Student / Admin / non-owner Lecturer, and 404 missing", async () => {
      await http().get("/api/v1/materials/not-a-uuid/chunks").set("Authorization", auth.lectA).expect(400);
      await http().get(`/api/v1/materials/${pdfMaterialId}/chunks`).expect(401);
      await http().get(`/api/v1/materials/${pdfMaterialId}/chunks`).set("Authorization", auth.stuEnrolled).expect(403);
      await http().get(`/api/v1/materials/${pdfMaterialId}/chunks`).set("Authorization", auth.admin).expect(403);
      await http().get(`/api/v1/materials/${pdfMaterialId}/chunks`).set("Authorization", auth.lectB).expect(403);
      await http().get(`/api/v1/materials/${randomUUID()}/chunks`).set("Authorization", auth.lectA).expect(404);
    });
  });

  describe("C7 & T1: AI REVIEW_STUDY generation, lifecycle gate, manual non-regression & PG16 idempotency", () => {
    itDb("generates a DRAFT REVIEW_STUDY case with root_node_id=NULL & 0 nodes, supports full lifecycle to PUBLISHED, and preserves manual POST /cases", async () => {
      const aiPayload = {
        title: "Tình huống rủi ro thanh khoản liên ngân hàng",
        description: "Phân tích khủng hoảng kỳ hạn tài sản nợ - có từ giáo trình FIN402.",
        context_text: "Ngân hàng TMCP Đại Dương đối mặt áp lực rút tiền gửi doanh nghiệp ngắn hạn trong khi danh mục tín dụng trung hạn chiếm 72%.",
        problem_text: "Ban điều hành cần đánh giá những phương án tái cấu trúc nguồn vốn nào để bảo đảm tỷ lệ dự trữ bắt buộc mà không gây hiệu ứng dây chuyền?",
        source_chunks: [chunkPdf0, chunkPdf1],
      };
      fetchStub.mockImplementation(async () => ({
        ok: true,
        status: 200,
        json: async () => aiPayload,
        text: async () => JSON.stringify(aiPayload),
      }));

      const genRes = await http()
        .post("/api/v1/cases/generate")
        .set("Authorization", auth.lectA)
        .send({
          courseId: courseA,
          learningMode: "REVIEW_STUDY",
          materialIds: [pdfMaterialId],
          topicHint: "Rủi ro thanh khoản ngân hàng",
          idempotencyKey: "studio-c7-review-001",
        });

      expect(genRes.status).toBe(201);
      expect(genRes.body.status).toBe("SUCCESS");
      const created = genRes.body.data;
      expect(created.status).toBe("DRAFT");
      expect(created.learning_mode).toBe("REVIEW_STUDY");
      expect(created.root_node_id).toBeNull();
      expect(created.nodes).toEqual([]);
      expect(created.context_text).toContain("Ngân hàng TMCP Đại Dương");
      expect(created.problem_text).toContain("Ban điều hành");
      expect(aiGenCalls()).toBe(1);

      // Verify zero case_nodes rows persisted
      const nodeCnt = await q(`SELECT COUNT(*)::int AS cnt FROM case_nodes WHERE case_id = $1`, [created.id]);
      expect(nodeCnt.rows[0].cnt).toBe(0);

      // INV-01: enrolled student MUST get 403 while DRAFT
      await http().get(`/api/v1/cases/${created.id}`).set("Authorization", auth.stuEnrolled).expect(403);

      // Lecturer transitions DRAFT -> REVIEWED -> APPROVED -> PUBLISHED
      for (const nextStatus of ["REVIEWED", "APPROVED", "PUBLISHED"]) {
        const stRes = await http()
          .patch(`/api/v1/cases/${created.id}/status`)
          .set("Authorization", auth.lectA)
          .send({ status: nextStatus });
        expect(stRes.status).toBe(200);
      }

      // Enrolled student can now read PUBLISHED Review Study case
      const stuRes = await http().get(`/api/v1/cases/${created.id}`).set("Authorization", auth.stuEnrolled);
      expect(stuRes.status).toBe(200);
      expect(stuRes.body.data.learning_mode).toBe("REVIEW_STUDY");

      // Manual POST /api/v1/cases non-regression (0 AI calls)
      fetchStub.mockClear();
      const manualRes = await http()
        .post("/api/v1/cases")
        .set("Authorization", auth.lectA)
        .send({
          courseId: courseA,
          learningMode: "REVIEW_STUDY",
          title: "Tình huống thủ công đối chứng",
          contextText: "Bối cảnh thủ công",
          problemText: "Câu hỏi mở thủ công",
        });
      expect(manualRes.status).toBe(201);
      expect(manualRes.body.data.status).toBe("DRAFT");
      expect(manualRes.body.data.learning_mode).toBe("REVIEW_STUDY");
      expect(aiGenCalls()).toBe(0);
    });

    itDb("replays COMPLETED idempotent request across full NestJS app restart with 0 duplicate cases and rejects parameter mismatch with 409", async () => {
      const idemKey = "studio-restart-replay-001";
      const aiPayload = {
        title: "Case Idempotent Replay",
        description: "Desc",
        context_text: "Context persisted before restart.",
        problem_text: "Open problem persisted before restart.",
        source_chunks: [chunkPdf0],
      };
      fetchStub.mockImplementation(async () => ({
        ok: true,
        status: 200,
        json: async () => aiPayload,
        text: async () => JSON.stringify(aiPayload),
      }));

      const firstRes = await http()
        .post("/api/v1/cases/generate")
        .set("Authorization", auth.lectA)
        .set("Idempotency-Key", idemKey)
        .send({
          courseId: courseA,
          learningMode: "REVIEW_STUDY",
          materialIds: [pdfMaterialId],
          topicHint: "Idempotency test",
        });
      expect(firstRes.status).toBe(201);
      const originalCaseId = firstRes.body.data.id;
      expect(aiGenCalls()).toBe(1);

      // Simulate full Backend Gateway process restart (destroying all RAM state)
      await app!.close();
      app = await bootstrapAppInstance();

      // Replay identical request with Idempotency-Key header -> returns original case with 0 new AI calls
      const replayRes = await http()
        .post("/api/v1/cases/generate")
        .set("Authorization", auth.lectA)
        .set("Idempotency-Key", idemKey)
        .send({
          courseId: courseA,
          learningMode: "REVIEW_STUDY",
          materialIds: [pdfMaterialId],
          topicHint: "Idempotency test",
        });
      expect(replayRes.status).toBe(201);
      expect(replayRes.body.data.id).toBe(originalCaseId);
      expect(aiGenCalls()).toBe(1);

      const caseCountRes = await q(`SELECT COUNT(*)::int AS cnt FROM cases WHERE id = $1`, [originalCaseId]);
      expect(caseCountRes.rows[0].cnt).toBe(1);

      // Reuse same idempotencyKey with altered topicHint -> 409 IDEMPOTENCY_PARAMETER_MISMATCH
      const mismatchRes = await http()
        .post("/api/v1/cases/generate")
        .set("Authorization", auth.lectA)
        .send({
          courseId: courseA,
          learningMode: "REVIEW_STUDY",
          materialIds: [pdfMaterialId],
          topicHint: "Different topic hint",
          idempotencyKey: idemKey,
        });
      expect(mismatchRes.status).toBe(409);
      expect(mismatchRes.body.code).toBe("IDEMPOTENCY_PARAMETER_MISMATCH");
      expect(aiGenCalls()).toBe(1);
    });

    itDb("enforces 409 on active IN_PROGRESS (<90s), marks FAILED on 504 timeout, and allows safe retry on FAILED and stale (>90s) IN_PROGRESS", async () => {
      // 1. Timeout -> 504 Gateway Timeout & status = FAILED, then retry with same key succeeds!
      const retryKey = "studio-timeout-then-retry-01";
      fetchStub.mockImplementationOnce(
        (_url: string, init?: RequestInit) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              const abortErr = new Error("Aborted");
              abortErr.name = "AbortError";
              reject(abortErr);
            });
          }),
      );

      const timeoutRes = await http()
        .post("/api/v1/cases/generate")
        .set("Authorization", auth.lectA)
        .send({
          courseId: courseA,
          learningMode: "REVIEW_STUDY",
          materialIds: [pdfMaterialId],
          idempotencyKey: retryKey,
        });
      expect(timeoutRes.status).toBe(504);

      const failedRow = await q(
        `SELECT status, error_code FROM case_generation_requests WHERE lecturer_id = $1 AND idempotency_key = $2`,
        [u.lectA, retryKey],
      );
      expect(failedRow.rows[0]).toEqual({ status: "FAILED", error_code: "HTTP_504" });

      // Retry with exact same key after FAILED -> succeeds!
      const recoveredPayload = {
        title: "Recovered Review Case",
        description: "Recovered after timeout",
        context_text: "Valid context after retry.",
        problem_text: "Valid open problem after retry.",
        source_chunks: [chunkPdf0],
      };
      fetchStub.mockImplementationOnce(async () => ({
        ok: true,
        status: 200,
        json: async () => recoveredPayload,
        text: async () => JSON.stringify(recoveredPayload),
      }));

      const retryOk = await http()
        .post("/api/v1/cases/generate")
        .set("Authorization", auth.lectA)
        .send({
          courseId: courseA,
          learningMode: "REVIEW_STUDY",
          materialIds: [pdfMaterialId],
          idempotencyKey: retryKey,
        });
      expect(retryOk.status).toBe(201);
      expect(retryOk.body.data.title).toBe("Recovered Review Case");

      // 2. Active (<90s) IN_PROGRESS -> 409 GENERATION_ALREADY_IN_PROGRESS; once >90s stale -> retry succeeds!
      const inProgKey = "studio-inprog-lock-001";
      const fpRow = await q(
        `SELECT request_fingerprint FROM case_generation_requests WHERE lecturer_id = $1 AND idempotency_key = $2`,
        [u.lectA, retryKey],
      );
      const matchingFp = fpRow.rows[0].request_fingerprint;
      await q(
        `INSERT INTO case_generation_requests (lecturer_id, course_id, idempotency_key, learning_mode, request_fingerprint, status, updated_at)
         VALUES ($1, $2, $3, 'REVIEW_STUDY', $4, 'IN_PROGRESS', NOW())`,
        [u.lectA, courseA, inProgKey, matchingFp],
      );

      const activeConflict = await http()
        .post("/api/v1/cases/generate")
        .set("Authorization", auth.lectA)
        .send({
          courseId: courseA,
          learningMode: "REVIEW_STUDY",
          materialIds: [pdfMaterialId],
          idempotencyKey: inProgKey,
        });
      expect(activeConflict.status).toBe(409);
      expect(activeConflict.body.code).toBe("GENERATION_ALREADY_IN_PROGRESS");

      // Age row past 90s stale threshold -> retry resets and completes!
      await q(
        `UPDATE case_generation_requests
            SET updated_at = NOW() - INTERVAL '95 seconds'
          WHERE lecturer_id = $1 AND idempotency_key = $2`,
        [u.lectA, inProgKey],
      );
      fetchStub.mockImplementationOnce(async () => ({
        ok: true,
        status: 200,
        json: async () => recoveredPayload,
        text: async () => JSON.stringify(recoveredPayload),
      }));

      const staleRecovered = await http()
        .post("/api/v1/cases/generate")
        .set("Authorization", auth.lectA)
        .send({
          courseId: courseA,
          learningMode: "REVIEW_STUDY",
          materialIds: [pdfMaterialId],
          idempotencyKey: inProgKey,
        });
      expect(staleRecovered.status).toBe(201);
    });

    itDb(
      "F-QG2-01 & F-QG2-02: enforces 400/403/404/409/422 (with structured code) / 504 on POST /cases/generate REVIEW_STUDY",
      async () => {
        const processingMaterialId = randomUUID();
        await q(
          `INSERT INTO teaching_materials (id, original_filename, stored_object_key, mime_type, size_bytes, course_id, uploaded_by, processing_status, chunk_count)
           VALUES ($1, 'processing-rev.pdf', 'materials/c/processing-rev.pdf', 'application/pdf', 1024, $2, $3, 'PROCESSING', 0)`,
          [processingMaterialId, courseA, u.lectA],
        );

        // 1. 400 Bad Request on empty materialIds: []
        const res400 = await http()
          .post("/api/v1/cases/generate")
          .set("Authorization", auth.lectA)
          .send({
            courseId: courseA,
            learningMode: "REVIEW_STUDY",
            materialIds: [],
          });
        expect(res400.status).toBe(400);

        // 2. 403 Forbidden for non-owning Lecturer, Student, and Admin; 404 NotFound for missing course UUID
        for (const forbiddenToken of [auth.lectB, auth.stuEnrolled, auth.admin]) {
          const res403 = await http()
            .post("/api/v1/cases/generate")
            .set("Authorization", forbiddenToken)
            .send({
              courseId: courseA,
              learningMode: "REVIEW_STUDY",
              materialIds: [pdfMaterialId],
            });
          expect(res403.status).toBe(403);
        }

        const res404 = await http()
          .post("/api/v1/cases/generate")
          .set("Authorization", auth.lectA)
          .send({
            courseId: randomUUID(),
            learningMode: "REVIEW_STUDY",
            materialIds: [pdfMaterialId],
          });
        expect(res404.status).toBe(404);

        // 3. 409 Conflict for PENDING, PROCESSING, and FAILED materials
        for (const unreadyMatId of [pendingMaterialId, processingMaterialId, failedMaterialId]) {
          const res409 = await http()
            .post("/api/v1/cases/generate")
            .set("Authorization", auth.lectA)
            .send({
              courseId: courseA,
              learningMode: "REVIEW_STUDY",
              materialIds: [unreadyMatId],
            });
          expect(res409.status).toBe(409);
        }
        expect(aiGenCalls()).toBe(0);

        // 4. 422 Unprocessable Entity preserving structured code (INSUFFICIENT_GROUNDING & EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED)
        fetchStub.mockImplementationOnce(async () => ({
          ok: false,
          status: 422,
          text: async () =>
            JSON.stringify({
              detail: { code: "INSUFFICIENT_GROUNDING", secret: "do-not-leak" },
            }),
        }));
        const res422Ground = await http()
          .post("/api/v1/cases/generate")
          .set("Authorization", auth.lectA)
          .send({
            courseId: courseA,
            learningMode: "REVIEW_STUDY",
            materialIds: [pdfMaterialId],
            idempotencyKey: "studio-neg-422-ground-01",
          });
        expect(res422Ground.status).toBe(422);
        expect(res422Ground.body.code).toBe("INSUFFICIENT_GROUNDING");
        expect(JSON.stringify(res422Ground.body)).not.toContain("do-not-leak");

        fetchStub.mockImplementationOnce(async () => ({
          ok: false,
          status: 422,
          text: async () =>
            JSON.stringify({
              detail: { code: "EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED" },
            }),
        }));
        const res422Model = await http()
          .post("/api/v1/cases/generate")
          .set("Authorization", auth.lectA)
          .send({
            courseId: courseA,
            learningMode: "REVIEW_STUDY",
            materialIds: [pdfMaterialId],
            idempotencyKey: "studio-neg-422-mismatch-01",
          });
        expect(res422Model.status).toBe(422);
        expect(res422Model.body.code).toBe("EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED");

        // 5. 504 Gateway Timeout on REVIEW_STUDY upstream 504
        fetchStub.mockImplementationOnce(async () => ({
          ok: false,
          status: 504,
          text: async () => JSON.stringify({ detail: { code: "GENERATION_TIMEOUT" } }),
        }));
        const res504 = await http()
          .post("/api/v1/cases/generate")
          .set("Authorization", auth.lectA)
          .send({
            courseId: courseA,
            learningMode: "REVIEW_STUDY",
            materialIds: [pdfMaterialId],
            idempotencyKey: "studio-neg-504-review-01",
          });
        expect(res504.status).toBe(504);
      },
    );
  });
});
