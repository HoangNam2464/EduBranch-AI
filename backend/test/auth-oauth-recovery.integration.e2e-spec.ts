import * as http from "http";
import * as net from "net";
import { AddressInfo } from "net";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import * as bcrypt from "bcrypt";
import { createHash, randomUUID } from "crypto";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { Pool } from "pg";
import request from "supertest";
import { AuditModule } from "../src/common/audit/audit.module";
import { DatabaseModule } from "../src/common/database/database.module";
import { DatabaseService } from "../src/common/database/database.service";
import { MigrationRunner } from "../src/common/database/migration-runner";
import { MailModule } from "../src/common/mail/mail.module";
import { AdminModule } from "../src/modules/admin/admin.module";
import { AiHealthService } from "../src/modules/admin/ai-health.service";
import { AuthModule } from "../src/modules/auth/auth.module";
import { JwtAuthGuard } from "../src/modules/auth/jwt-auth.guard";
import { RolesGuard } from "../src/modules/auth/guards/roles.guard";
import { CourseModule } from "../src/modules/course/course.module";
import { UserModule } from "../src/modules/user/user.module";
import { verifyPostgresOrFailClosed } from "./helpers/require-postgres";

interface CapturedEmail {
  to: string[];
  rawData: string;
}

/**
 * Minimal RFC-5321 TCP SMTP capture server so Nodemailer executes real TCP/SMTP
 * delivery in E2E tests without external network dependencies.
 */
function startSmtpCaptureServer(): Promise<{
  port: number;
  messages: CapturedEmail[];
  close: () => Promise<void>;
}> {
  const messages: CapturedEmail[] = [];
  const server = net.createServer((socket) => {
    socket.setEncoding("utf8");
    let inData = false;
    let dataBuf = "";
    let rcpts: string[] = [];
    let lineBuf = "";

    socket.write("220 localhost ESMTP Spec021MailCapture\r\n");

    socket.on("data", (chunk: string) => {
      lineBuf += chunk;
      while (lineBuf.length > 0) {
        if (inData) {
          const endIdx = lineBuf.indexOf("\r\n.\r\n");
          if (endIdx === -1) break;
          dataBuf += lineBuf.slice(0, endIdx);
          lineBuf = lineBuf.slice(endIdx + 5);
          messages.push({ to: [...rcpts], rawData: dataBuf });
          inData = false;
          dataBuf = "";
          socket.write("250 2.0.0 OK queued as spec021-msg\r\n");
          continue;
        }

        const nlIdx = lineBuf.indexOf("\r\n");
        if (nlIdx === -1) break;
        const line = lineBuf.slice(0, nlIdx);
        lineBuf = lineBuf.slice(nlIdx + 2);
        const upper = line.toUpperCase();

        if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
          socket.write("250-localhost\r\n250 8BITMIME\r\n");
        } else if (upper.startsWith("MAIL FROM:")) {
          rcpts = [];
          socket.write("250 2.1.0 OK\r\n");
        } else if (upper.startsWith("RCPT TO:")) {
          const m = line.match(/<([^>]+)>/);
          rcpts.push(m ? m[1] : line.slice(8).trim());
          socket.write("250 2.1.5 OK\r\n");
        } else if (upper === "DATA") {
          inData = true;
          dataBuf = "";
          socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
        } else if (upper === "RSET") {
          rcpts = [];
          socket.write("250 2.0.0 OK\r\n");
        } else if (upper === "NOOP") {
          socket.write("250 2.0.0 OK\r\n");
        } else if (upper === "QUIT") {
          socket.write("221 2.0.0 Bye\r\n");
          socket.end();
        } else {
          socket.write("250 OK\r\n");
        }
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as AddressInfo).port;
      resolve({
        port,
        messages,
        close: () => new Promise<void>((r) => server.close(() => r())),
      });
    });
  });
}

function decodeQuotedPrintable(raw: string): string {
  return raw
    .replace(/=\r?\n/g, "")
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

describe("Spec 021 — Auth, Google/Microsoft OIDC, Password Recovery, Remember Me & Lecturer Verification (Real PG16 HTTP E2E)", () => {
  const dbConfig = {
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.POSTGRES_PORT || 5432),
    database: process.env.POSTGRES_DB || "edubranch_ai",
    user: process.env.POSTGRES_USER || "edubranch",
    password: process.env.POSTGRES_PASSWORD || "changeme_db_password",
    connectionTimeoutMillis: 3000,
  };

  const savedEnv = { ...process.env };
  let pool: Pool;
  let reachable = false;
  let app: INestApplication;
  let smtp: Awaited<ReturnType<typeof startSmtpCaptureServer>>;
  let oidcServer: http.Server;
  let oidcBaseUrl: string;
  let privateKey: any;
  const kid = "spec021-e2e-rs256";
  const codeTokens = new Map<string, string>();

  const createdUserIds: string[] = [];
  const adminId = randomUUID();
  const adminEmail = `admin.spec021.${adminId.slice(0, 8)}@edubranch.local`;
  const adminPassword = "AdminStrongPassword123!";

  async function issueProviderIdToken(
    claims: Record<string, unknown>,
    issuer: string,
    audience: string,
  ): Promise<string> {
    return new SignJWT(claims)
      .setProtectedHeader({ alg: "RS256", kid })
      .setIssuer(issuer)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime("10m")
      .sign(privateKey);
  }

  beforeAll(async () => {
    pool = new Pool(dbConfig);
    reachable = await verifyPostgresOrFailClosed(
      pool,
      "auth-oauth-recovery.integration.e2e-spec",
      `${dbConfig.host}:${dbConfig.port}`,
    );
    if (!reachable) return;

    await new MigrationRunner(pool).run();
    await pool.query("INSERT INTO subject_catalog(code, name) VALUES ('LAW309', 'Test LAW309'), ('FIN401', 'Test FIN401') ON CONFLICT DO NOTHING");

    // 1. Start in-process SMTP capture server
    smtp = await startSmtpCaptureServer();

    // 2. Start in-process RS256 OIDC + JWKS server for Google & Microsoft
    const pair = await generateKeyPair("RS256");
    privateKey = pair.privateKey;
    const publicJwk = await exportJWK(pair.publicKey);
    publicJwk.kid = kid;
    publicJwk.alg = "RS256";
    publicJwk.use = "sig";

    oidcServer = http.createServer((req, res) => {
      if (req.method === "GET" && req.url === "/jwks") {
        res.writeHead(200, { "Content-Type": "application/json", Connection: "close" });
        res.end(JSON.stringify({ keys: [publicJwk] }));
        return;
      }
      if (req.method === "POST" && req.url === "/token") {
        let body = "";
        req.on("data", (c) => (body += c));
        req.on("end", () => {
          const params = new URLSearchParams(body);
          const code = params.get("code") || "";
          const idToken = codeTokens.get(code);
          if (!idToken) {
            res.writeHead(400, { "Content-Type": "application/json", Connection: "close" });
            res.end(JSON.stringify({ error: "invalid_grant" }));
            return;
          }
          codeTokens.delete(code);
          res.writeHead(200, { "Content-Type": "application/json", Connection: "close" });
          res.end(JSON.stringify({ id_token: idToken, token_type: "Bearer" }));
        });
        return;
      }
      res.writeHead(404, { Connection: "close" });
      res.end();
    });
    await new Promise<void>((r) => oidcServer.listen(0, "127.0.0.1", r));
    oidcBaseUrl = `http://127.0.0.1:${(oidcServer.address() as AddressInfo).port}`;

    process.env.JWT_SECRET = "spec021_e2e_jwt_secret_minimum_32_characters_long";
    process.env.AUTH_RATE_LIMIT_MAX_REQUESTS = "500";
    process.env.AUTH_RATE_LIMIT_TTL_MS = "60000";
    process.env.FRONTEND_URL = "http://localhost:5173";
    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = String(smtp.port);
    process.env.SMTP_SECURE = "false";
    process.env.SMTP_USER = "";
    process.env.SMTP_PASS = "";
    process.env.GOOGLE_CLIENT_ID = "google-e2e-client-id";
    process.env.GOOGLE_CLIENT_SECRET = "google-e2e-secret";
    process.env.GOOGLE_REDIRECT_URI = "http://localhost:5173/auth/oauth/callback";
    process.env.GOOGLE_OIDC_AUTH_URL = `${oidcBaseUrl}/google/authorize`;
    process.env.GOOGLE_OIDC_TOKEN_URL = `${oidcBaseUrl}/token`;
    process.env.GOOGLE_OIDC_JWKS_URI = `${oidcBaseUrl}/jwks`;
    process.env.MICROSOFT_CLIENT_ID = "ms-e2e-client-id";
    process.env.MICROSOFT_CLIENT_SECRET = "ms-e2e-secret";
    process.env.MICROSOFT_TENANT_ID = "common";
    process.env.MICROSOFT_REDIRECT_URI = "http://localhost:5173/auth/oauth/callback";
    process.env.MICROSOFT_OIDC_AUTH_URL = `${oidcBaseUrl}/microsoft/authorize`;
    process.env.MICROSOFT_OIDC_TOKEN_URL = `${oidcBaseUrl}/token`;
    process.env.MICROSOFT_OIDC_JWKS_URI = `${oidcBaseUrl}/jwks`;

    // Seed an active ADMIN user for lecturer verification & lock tests
    const adminHash = await bcrypt.hash(adminPassword, 4);
    await pool.query(
      `INSERT INTO users (id, email, password_hash, full_name, role, is_active)
       VALUES ($1, $2, $3, 'Spec021 Admin', 'ADMIN', TRUE)`,
      [adminId, adminEmail, adminHash],
    );
    createdUserIds.push(adminId);

    const mod = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        DatabaseModule,
        AuditModule,
        MailModule,
        AuthModule,
        UserModule,
        CourseModule,
        AdminModule,
      ],
      providers: [
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    })
      .overrideProvider(DatabaseService)
      .useValue({
        query: (text: string, params?: any[]) => pool.query(text, params),
        getClient: () => pool.connect(),
        getPool: () => pool,
      })
      .overrideProvider(AiHealthService)
      .useValue({
        check: async () => ({ status: "UP", provider: "gemini", model: "gemini-3.5-flash" }),
      })
      .compile();

    app = mod.createNestApplication();
    app.setGlobalPrefix("api/v1");
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  }, 45_000);

  afterAll(async () => {
    if (app) await app.close();
    if (oidcServer) {
      oidcServer.closeAllConnections?.();
      await new Promise<void>((r) => oidcServer.close(() => r()));
    }
    if (smtp) await smtp.close();
    if (pool && reachable && createdUserIds.length > 0) {
      await pool.query(`DELETE FROM courses WHERE lecturer_id = ANY($1::uuid[])`, [createdUserIds]);
      await pool.query(`DELETE FROM audit_events WHERE actor_id = ANY($1::uuid[]) OR target_id = ANY($1::uuid[])`, [
        createdUserIds,
      ]);
      await pool.query(`DELETE FROM users WHERE id = ANY($1::uuid[])`, [createdUserIds]);
    }
    if (pool) await pool.end();
    process.env = savedEnv;
  });

  const itDb = (name: string, fn: () => Promise<void>) =>
    it(
      name,
      async () => {
        if (!reachable) return;
        await fn();
      },
      30_000,
    );

  const api = () => request(app.getHttpServer());

  itDb("separates administrator and email logins before issuing sessions", async () => {
    const login = () => api().post("/api/v1/auth/login");
    const admin = () => api().post("/api/v1/auth/admin/login");
    await login().send({ email: "admin", password: adminPassword }).expect(400);
    await login().send({ email: adminEmail, password: adminPassword }).expect(401);
    await admin().send({ username: adminEmail, password: adminPassword }).expect(400);
    await admin().send({ email: "admin", password: adminPassword }).expect(400);
    const sessions = await pool.query("SELECT id FROM auth_sessions WHERE user_id = $1", [adminId]);
    expect(sessions.rows).toHaveLength(0);
    const response = await admin().send({ username: "admin", password: adminPassword }).expect(200);
    expect(response.body.data.user.role).toBe("ADMIN");
  });

  itDb("keeps named demo logins separate from real email identities and recovery", async () => {
    const id = randomUUID();
    const slug = "course" + id.replace(/[^a-f]/g, "");
    const login = slug + "@gmail.com";
    const contact = slug + "@sv.edubranchai.id.vn";
    const password = randomUUID();
    await pool.query(
      "INSERT INTO users (id, email, demo_login, password_hash, full_name, role) VALUES ($1,$2,$3,$4,'Demo Student','STUDENT')",
      [id, contact, login, await bcrypt.hash(password, 4)],
    );
    createdUserIds.push(id);
    const signIn = (email: string) => api().post("/api/v1/auth/login").send({ email, password });
    const response = await signIn(login).expect(200);
    expect(response.body.data.user.id).toBe(id);
    await signIn(contact).expect(401);
    for (const email of [login, contact]) {
      await api().post("/api/v1/auth/forgot-password").send({ email }).expect(200);
    }
    expect((await pool.query("SELECT id FROM password_reset_tokens WHERE user_id=$1", [id])).rowCount).toBe(0);
    const realId = randomUUID();
    await pool.query(
      "INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1,$2,$3,'Independent user','STUDENT')",
      [realId, login, await bcrypt.hash(randomUUID(), 4)],
    );
    createdUserIds.push(realId);
    await signIn(login).expect(401);
  });

  itDb("serializes concurrent claims for the same 11-digit student ID", async () => {
    const studentCode = "00292111480";
    const register = (email: string, code: string) =>
      api().post("/api/v1/auth/register").send({
        email, studentCode: code, role: "STUDENT",
        password: "StudentPassword123!", fullName: "Student Registration",
      });
    const invalid = await register(`invalid.${randomUUID()}@vku.udn.vn`, "AB123");
    expect(invalid.status).toBe(400);
    expect(invalid.body.code).toBe("INVALID_STUDENT_CODE");
    const responses = await Promise.all([
      register(`student.one.${randomUUID()}@vku.udn.vn`, studentCode),
      register(`student.two.${randomUUID()}@vku.udn.vn`, studentCode),
    ]);
    for (const response of responses) {
      if (response.status === 201) createdUserIds.push(response.body.data.user.id);
    }
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    expect(responses.find((response) => response.status === 409)?.body.code).toBe("STUDENT_CODE_TAKEN");
    expect(responses.find((response) => response.status === 201)?.body.data.user.studentCode).toBe(studentCode);
  });

  itDb(
    "US3 (A1, A5): self-registered LECTURER starts PENDING and is blocked 403 LECTURER_NOT_VERIFIED until ADMIN verifies on 10.3; STUDENT persists studentCode",
    async () => {
      // 1. Missing studentCode / department rejected 400
      await api()
        .post("/api/v1/auth/register")
        .send({
          email: "bad.stu@vku.udn.vn",
          password: "Password123!",
          fullName: "Bad Student",
          role: "STUDENT",
        })
        .expect(400);

      await api()
        .post("/api/v1/auth/register")
        .send({
          email: "bad.lec@vku.udn.vn",
          password: "Password123!",
          fullName: "Bad Lecturer",
          role: "LECTURER",
        })
        .expect(400);

      // 2. Register STUDENT with studentCode -> persisted on /users/me and editable via PATCH /users/me
      const stuEmail = `stu.a5.${randomUUID().slice(0, 8)}@vku.udn.vn`;
      const stuReg = await api()
        .post("/api/v1/auth/register")
        .send({
          email: stuEmail,
          password: "StudentPassword123!",
          fullName: "Sinh Vien A5",
          role: "STUDENT",
          studentCode: "29211148456",
        })
        .expect(201);
      createdUserIds.push(stuReg.body.data.user.id);
      expect(stuReg.body.data.user.studentCode).toBe("29211148456");
      expect(stuReg.body.data.user.lecturerVerificationStatus).toBe("NOT_APPLICABLE");

      const stuMe = await api()
        .get("/api/v1/users/me")
        .set("Authorization", `Bearer ${stuReg.body.data.accessToken}`)
        .expect(200);
      expect(stuMe.body.data.studentCode).toBe("29211148456");

      const stuPatched = await api()
        .patch("/api/v1/users/me")
        .set("Authorization", `Bearer ${stuReg.body.data.accessToken}`)
        .send({ studentCode: "29211148457", department: "computerScience" })
        .expect(200);
      expect(stuPatched.body.data.studentCode).toBe("29211148457");
      expect(stuPatched.body.data.department).toBe("computerScience");

      // 3. Register LECTURER with department -> starts PENDING, blocked 403 on POST /courses
      const lecEmail = `lec.a1.${randomUUID().slice(0, 8)}@vku.udn.vn`;
      const lecReg = await api()
        .post("/api/v1/auth/register")
        .send({
          email: lecEmail,
          password: "LecturerPassword123!",
          fullName: "TS. Giảng Viên Mới",
          role: "LECTURER",
          department: "softwareSecurity",
        })
        .expect(201);
      const lecId = lecReg.body.data.user.id;
      const lecToken = lecReg.body.data.accessToken;
      createdUserIds.push(lecId);
      expect(lecReg.body.data.user.lecturerVerificationStatus).toBe("PENDING");
      expect(lecReg.body.data.user.department).toBe("softwareSecurity");

      // GET /auth/me works so pending screen can poll status
      const mePending = await api()
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${lecToken}`)
        .expect(200);
      expect(mePending.body.data.lecturerVerificationStatus).toBe("PENDING");

      // Business endpoint POST /courses (@Roles) AND GET /courses/:courseId (no @Roles) both blocked 403 LECTURER_NOT_VERIFIED (F-QG2-01)
      const blockedCourse = await api()
        .post("/api/v1/courses")
        .set("Authorization", `Bearer ${lecToken}`)
        .send({ name: "Phân tích Rủi ro Tài chính", courseCode: "FIN401" })
        .expect(403);
      expect(blockedCourse.body.code).toBe("LECTURER_NOT_VERIFIED");

      const blockedNonRolesCourse = await api()
        .get(`/api/v1/courses/${randomUUID()}`)
        .set("Authorization", `Bearer ${lecToken}`)
        .expect(403);
      expect(blockedNonRolesCourse.body.code).toBe("LECTURER_NOT_VERIFIED");

      // Student cannot call admin lecturer-verification endpoint (403)
      await api()
        .patch(`/api/v1/admin/users/${lecId}/lecturer-verification`)
        .set("Authorization", `Bearer ${stuReg.body.data.accessToken}`)
        .send({ status: "VERIFIED" })
        .expect(403);

      // 4. Admin logs in, filters PENDING lecturers on /admin/users, and verifies lecturer
      const adminLogin = await api()
        .post("/api/v1/auth/admin/login")
        .send({ username: "admin", password: adminPassword })
        .expect(200);
      const adminToken = adminLogin.body.data.accessToken;

      const pendingList = await api()
        .get("/api/v1/admin/users?verificationStatus=PENDING")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);
      expect(pendingList.body.data.users.some((u: any) => u.id === lecId)).toBe(true);

      const verifiedRes = await api()
        .patch(`/api/v1/admin/users/${lecId}/lecturer-verification`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "VERIFIED" })
        .expect(200);
      expect(verifiedRes.body.data.lecturerVerificationStatus).toBe("VERIFIED");

      const auditCheck = await pool.query(
        `SELECT event_type, outcome FROM audit_events WHERE target_id = $1 AND event_type = 'LECTURER_VERIFIED'`,
        [lecId],
      );
      expect(auditCheck.rows).toHaveLength(1);

      // 5. Same lecturer token now passes RolesGuard immediately, enforces mandatory courseCode (Spec 022 B1), and creates & reads a course (201 / 200)
      await api()
        .post("/api/v1/courses")
        .set("Authorization", `Bearer ${lecToken}`)
        .send({ name: "Phân tích Rủi ro Tài chính", courseCode: "   " })
        .expect(400);

      const createdCourse = await api()
        .post("/api/v1/courses")
        .set("Authorization", `Bearer ${lecToken}`)
        .send({ name: "Phân tích Rủi ro Tài chính", courseCode: "FIN401" })
        .expect(201);
      const createdCourseId = createdCourse.body.data.id;
      expect(
        createdCourse.body.data.course_code ?? createdCourse.body.data.courseCode,
      ).toBe("FIN401");

      await api()
        .get(`/api/v1/courses/${createdCourseId}`)
        .set("Authorization", `Bearer ${lecToken}`)
        .expect(200);

      // 6. Admin rejects lecturer -> non-@Roles GET /courses/:id immediately blocked 403 LECTURER_NOT_VERIFIED while /auth/me & /auth/logout stay 200 (F-QG2-01)
      await api()
        .patch(`/api/v1/admin/users/${lecId}/lecturer-verification`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "REJECTED" })
        .expect(200);

      const rejectedNonRoles = await api()
        .get(`/api/v1/courses/${createdCourseId}`)
        .set("Authorization", `Bearer ${lecToken}`)
        .expect(403);
      expect(rejectedNonRoles.body.code).toBe("LECTURER_NOT_VERIFIED");

      const meRejected = await api()
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${lecToken}`)
        .expect(200);
      expect(meRejected.body.data.lecturerVerificationStatus).toBe("REJECTED");

      await api()
        .post("/api/v1/auth/logout")
        .set("Authorization", `Bearer ${lecToken}`)
        .expect(200);
    },
  );

  itDb(
    "US2 (A6, A7): Remember Me issues 8h vs 30d sessions, POST /auth/logout revokes immediately (401), and Forgot/Reset password delivers single-use SHA-256 link & revokes old sessions",
    async () => {
      const email = `recovery.${randomUUID().slice(0, 8)}@vku.udn.vn`;
      const reg = await api()
        .post("/api/v1/auth/register")
        .send({
          email,
          password: "InitialPassword123!",
          fullName: "Nguyen Khoi Phuc",
          role: "STUDENT",
          studentCode: "29211148777",
        })
        .expect(201);
      const userId = reg.body.data.user.id;
      createdUserIds.push(userId);

      // 1. Remember Me = false (28800s) vs true (2592000s)
      const shortLogin = await api()
        .post("/api/v1/auth/login")
        .send({ email, password: "InitialPassword123!", rememberMe: false })
        .expect(200);
      expect(shortLogin.body.data.expiresIn).toBe(28800);

      const longLogin = await api()
        .post("/api/v1/auth/login")
        .send({ email, password: "InitialPassword123!", rememberMe: true })
        .expect(200);
      expect(longLogin.body.data.expiresIn).toBe(2592000);

      // 2. Logout revokes shortLogin token immediately while longLogin remains active until password reset
      await api()
        .post("/api/v1/auth/logout")
        .set("Authorization", `Bearer ${shortLogin.body.data.accessToken}`)
        .expect(200);

      await api()
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${shortLogin.body.data.accessToken}`)
        .expect(401);

      await api()
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${longLogin.body.data.accessToken}`)
        .expect(200);

      // 3. Forgot password anti-enumeration: unknown email returns 200 accepted:true with 0 emails sent
      const beforeMailCount = smtp.messages.length;
      const unknownForgot = await api()
        .post("/api/v1/auth/forgot-password")
        .send({ email: "nonexistent.account@vku.udn.vn" })
        .expect(200);
      expect(unknownForgot.body).toEqual({ status: "SUCCESS", data: { accepted: true } });
      expect(smtp.messages.length).toBe(beforeMailCount);

      // 4. Forgot password for real active user delivers reset link via SMTP and stores only SHA-256 hash
      const realForgot = await api()
        .post("/api/v1/auth/forgot-password")
        .send({ email, locale: "vi" })
        .expect(200);
      expect(realForgot.body).toEqual({ status: "SUCCESS", data: { accepted: true } });
      expect(smtp.messages.length).toBe(beforeMailCount + 1);

      const capturedBody = decodeQuotedPrintable(
        smtp.messages[smtp.messages.length - 1].rawData,
      );
      const tokenMatch = capturedBody.match(/\/reset-password\?token=([a-f0-9]{64})/i);
      expect(tokenMatch).not.toBeNull();
      const rawToken = tokenMatch![1];

      const storedReset = await pool.query(
        `SELECT token_hash FROM password_reset_tokens WHERE user_id = $1 AND consumed_at IS NULL`,
        [userId],
      );
      expect(storedReset.rows).toHaveLength(1);
      expect(storedReset.rows[0].token_hash).toBe(
        createHash("sha256").update(rawToken).digest("hex"),
      );
      expect(storedReset.rows[0].token_hash).not.toBe(rawToken);

      // 5. Reset password consumes token, revokes longLogin session (401), rejects token replay (400), and allows new login
      await api()
        .post("/api/v1/auth/reset-password")
        .send({ token: rawToken, newPassword: "UpdatedStrongPassword456!" })
        .expect(200);

      await api()
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${longLogin.body.data.accessToken}`)
        .expect(401);

      const replay = await api()
        .post("/api/v1/auth/reset-password")
        .send({ token: rawToken, newPassword: "AnotherPassword789!" })
        .expect(400);
      expect(replay.body.code).toBe("TOKEN_EXPIRED_OR_USED");

      await api()
        .post("/api/v1/auth/login")
        .send({ email, password: "InitialPassword123!" })
        .expect(401);

      await api()
        .post("/api/v1/auth/login")
        .send({ email, password: "UpdatedStrongPassword456!" })
        .expect(200);
    },
  );

  itDb(
    "US1 (#4, #5, A2–A4): Google & Microsoft OIDC exchange, new-user onboarding, and anti-hijacking email collision verification (password + email link)",
    async () => {
      // 1. Missing Client ID -> 503 OAUTH_PROVIDER_NOT_CONFIGURED
      const prevGoogleId = process.env.GOOGLE_CLIENT_ID;
      process.env.GOOGLE_CLIENT_ID = "";
      try {
        const unconfigured = await api()
          .get("/api/v1/auth/oauth/google/authorize")
          .expect(503);
        expect(unconfigured.body.code).toBe("OAUTH_PROVIDER_NOT_CONFIGURED");
      } finally {
        process.env.GOOGLE_CLIENT_ID = prevGoogleId;
      }

      const authorizeWithNonce = async (
        provider: "google" | "microsoft",
        queryString = "",
      ): Promise<{ state: string; nonce: string }> => {
        const res = await api()
          .get(`/api/v1/auth/oauth/${provider}/authorize${queryString}`)
          .expect(200);
        const authUrl = new URL(res.body.data.authorizationUrl as string);
        const nonce = authUrl.searchParams.get("nonce") || "";
        expect(nonce.length).toBeGreaterThan(0);
        return { state: res.body.data.state as string, nonce };
      };

      // 1b. OAuth Login CSRF & OIDC nonce defenses (F-QG2-02): missing state -> 400, missing nonce in ID token -> 401
      await api()
        .post("/api/v1/auth/oauth/google/exchange")
        .send({
          code: "csrf-no-state-code",
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(400);

      const csrfState = await authorizeWithNonce("google");
      const tokenWithoutNonce = await issueProviderIdToken(
        {
          sub: `g-missing-nonce-${randomUUID()}`,
          email: "nonceless@vku.udn.vn",
          email_verified: true,
        },
        "https://accounts.google.com",
        "google-e2e-client-id",
      );
      codeTokens.set("code-missing-nonce", tokenWithoutNonce);
      await api()
        .post("/api/v1/auth/oauth/google/exchange")
        .send({
          code: "code-missing-nonce",
          state: csrfState.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(401);

      // 2. Microsoft OIDC ('common' personal MSA tenant) new user -> ONBOARDING_REQUIRED -> complete-onboarding -> AUTHENTICATED
      const msaTid = "9188040d-6c67-4c5b-b112-36a304b66dad";
      const msAuthInit1 = await authorizeWithNonce(
        "microsoft",
        "?roleHint=STUDENT&rememberMe=true",
      );

      const msEmail = `ms.student.${randomUUID().slice(0, 8)}@outlook.com`;
      const msSub = `ms-sub-${randomUUID()}`;
      const msIdToken = await issueProviderIdToken(
        {
          sub: msSub,
          tid: msaTid,
          preferred_username: msEmail,
          name: "Microsoft Personal Learner",
          nonce: msAuthInit1.nonce,
        },
        `https://login.microsoftonline.com/${msaTid}/v2.0`,
        "ms-e2e-client-id",
      );
      codeTokens.set("ms-auth-code-1", msIdToken);

      const msExchange1 = await api()
        .post("/api/v1/auth/oauth/microsoft/exchange")
        .send({
          code: "ms-auth-code-1",
          state: msAuthInit1.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(200);
      expect(msExchange1.body.data.outcome).toBe("ONBOARDING_REQUIRED");

      const invalidMsOnboard = await api()
        .post("/api/v1/auth/oauth/complete-onboarding")
        .send({
          onboardingToken: msExchange1.body.data.onboardingToken,
          role: "STUDENT",
          fullName: "Microsoft Personal Learner",
          studentCode: "ABC11148888",
          rememberMe: true,
        })
        .expect(400);
      expect(invalidMsOnboard.body.code).toBe("INVALID_STUDENT_CODE");

      const msOnboard = await api()
        .post("/api/v1/auth/oauth/complete-onboarding")
        .send({
          onboardingToken: msExchange1.body.data.onboardingToken,
          role: "STUDENT",
          fullName: "Microsoft Personal Learner",
          studentCode: "29211148888",
          rememberMe: true,
        })
        .expect(201);
      createdUserIds.push(msOnboard.body.data.user.id);
      expect(msOnboard.body.data.outcome).toBe("AUTHENTICATED");
      expect(msOnboard.body.data.expiresIn).toBe(2592000);
      expect(msOnboard.body.data.user.studentCode).toBe("29211148888");

      const duplicateRegistration = await api()
        .post("/api/v1/auth/register")
        .send({
          email: `ms.duplicate.${randomUUID()}@vku.udn.vn`,
          role: "STUDENT",
          fullName: "Duplicate Student Registration",
          studentCode: "29211148888",
          password: "Password123!",
        })
        .expect(409);
      expect(duplicateRegistration.body.code).toBe("STUDENT_CODE_TAKEN");

      // Subsequent Microsoft login for same (provider, sub) -> straight AUTHENTICATED
      const msAuthInit2 = await authorizeWithNonce("microsoft");
      const msIdToken2 = await issueProviderIdToken(
        {
          sub: msSub,
          tid: msaTid,
          preferred_username: msEmail,
          name: "Microsoft Personal Learner",
          nonce: msAuthInit2.nonce,
        },
        `https://login.microsoftonline.com/${msaTid}/v2.0`,
        "ms-e2e-client-id",
      );
      codeTokens.set("ms-auth-code-2", msIdToken2);
      const msExchange2 = await api()
        .post("/api/v1/auth/oauth/microsoft/exchange")
        .send({
          code: "ms-auth-code-2",
          state: msAuthInit2.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(200);
      expect(msExchange2.body.data.outcome).toBe("AUTHENTICATED");
      expect(msExchange2.body.data.user.id).toBe(msOnboard.body.data.user.id);

      // 3. Anti-Hijacking (A4): Create password account, then collide via Google AND Microsoft!
      const collideEmail = `collide.${randomUUID().slice(0, 8)}@vku.udn.vn`;
      const collideReg = await api()
        .post("/api/v1/auth/register")
        .send({
          email: collideEmail,
          password: "AccountOwnerPassword123!",
          fullName: "Chu So Huu Tai Khoan",
          role: "STUDENT",
          studentCode: "29211148555",
        })
        .expect(201);
      const collideUserId = collideReg.body.data.user.id;
      createdUserIds.push(collideUserId);

      // (a) Google collision -> LINK_VERIFICATION_REQUIRED (0 auto-merged rows!) -> verify via password
      const gCollideState = await authorizeWithNonce("google");
      const googleCollideToken = await issueProviderIdToken(
        {
          sub: `google-sub-${randomUUID()}`,
          email: collideEmail,
          email_verified: true,
          name: "Google Claimant",
          nonce: gCollideState.nonce,
        },
        "https://accounts.google.com",
        "google-e2e-client-id",
      );
      codeTokens.set("google-collide-code", googleCollideToken);

      const gCollideRes = await api()
        .post("/api/v1/auth/oauth/google/exchange")
        .send({
          code: "google-collide-code",
          state: gCollideState.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(200);
      expect(gCollideRes.body.data.outcome).toBe("LINK_VERIFICATION_REQUIRED");
      expect(gCollideRes.body.data.accessToken).toBeUndefined();

      const preLinks = await pool.query(
        `SELECT COUNT(*)::int AS n FROM user_oauth_accounts WHERE user_id = $1`,
        [collideUserId],
      );
      expect(preLinks.rows[0].n).toBe(0);

      // Wrong password rejected 401
      await api()
        .post("/api/v1/auth/oauth/verify-link-password")
        .send({
          linkTicket: gCollideRes.body.data.linkTicket,
          password: "AttackerWrongPassword!",
        })
        .expect(401);

      // Correct owner password links GOOGLE and issues session
      const gLinked = await api()
        .post("/api/v1/auth/oauth/verify-link-password")
        .send({
          linkTicket: gCollideRes.body.data.linkTicket,
          password: "AccountOwnerPassword123!",
        })
        .expect(200);
      expect(gLinked.body.data.outcome).toBe("AUTHENTICATED");
      expect(gLinked.body.data.user.id).toBe(collideUserId);

      // (b) Microsoft collision on same account -> verify ownership via single-use SMTP email link!
      const orgTid = "22222222-2222-4222-8222-222222222222";
      const msCollideState = await authorizeWithNonce("microsoft");
      const msCollideToken = await issueProviderIdToken(
        {
          sub: `ms-collide-${randomUUID()}`,
          tid: orgTid,
          email: collideEmail,
          name: "MS Claimant",
          nonce: msCollideState.nonce,
        },
        `https://login.microsoftonline.com/${orgTid}/v2.0`,
        "ms-e2e-client-id",
      );
      codeTokens.set("ms-collide-code", msCollideToken);

      const msCollideRes = await api()
        .post("/api/v1/auth/oauth/microsoft/exchange")
        .send({
          code: "ms-collide-code",
          state: msCollideState.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(200);
      expect(msCollideRes.body.data.outcome).toBe("LINK_VERIFICATION_REQUIRED");

      const mailBefore = smtp.messages.length;
      await api()
        .post("/api/v1/auth/oauth/request-link-email")
        .send({ linkTicket: msCollideRes.body.data.linkTicket, locale: "en" })
        .expect(200);
      expect(smtp.messages.length).toBe(mailBefore + 1);

      const linkEmailBody = decodeQuotedPrintable(
        smtp.messages[smtp.messages.length - 1].rawData,
      );
      const linkMatch = linkEmailBody.match(/linkToken=([a-f0-9]{64})/i);
      expect(linkMatch).not.toBeNull();
      const rawLinkToken = linkMatch![1];

      const msLinked = await api()
        .post("/api/v1/auth/oauth/confirm-link-email")
        .send({ token: rawLinkToken, rememberMe: false })
        .expect(200);
      expect(msLinked.body.data.outcome).toBe("AUTHENTICATED");
      expect(msLinked.body.data.user.id).toBe(collideUserId);

      // Replaying single-use email link token fails 400 TOKEN_EXPIRED_OR_USED
      const linkReplay = await api()
        .post("/api/v1/auth/oauth/confirm-link-email")
        .send({ token: rawLinkToken })
        .expect(400);
      expect(linkReplay.body.code).toBe("TOKEN_EXPIRED_OR_USED");

      const bothLinks = await pool.query(
        `SELECT provider FROM user_oauth_accounts WHERE user_id = $1 ORDER BY provider ASC`,
        [collideUserId],
      );
      expect(bothLinks.rows.map((r) => r.provider)).toEqual(["GOOGLE", "MICROSOFT"]);
    },
  );

  itDb(
    "QA-023 (EBA-101 / EBA-105): verifies Google LECTURER pending gate, CSRF state tampering rejection, ADMIN OAuth exclusion, locked account revocation/block, structured provider errors, and OAuth logout/re-login",
    async () => {
      const authorizeWithNonce = async (
        provider: "google" | "microsoft",
        queryString = "",
      ): Promise<{ state: string; nonce: string }> => {
        const res = await api()
          .get(`/api/v1/auth/oauth/${provider}/authorize${queryString}`)
          .expect(200);
        const authUrl = new URL(res.body.data.authorizationUrl as string);
        const nonce = authUrl.searchParams.get("nonce") || "";
        return { state: res.body.data.state as string, nonce };
      };

      // 1. State tampered, wrong provider state, or idToken without state -> rejected 400 (EBA-105 AC2)
      const gInit = await authorizeWithNonce("google", "?roleHint=LECTURER&rememberMe=false");
      await api()
        .post("/api/v1/auth/oauth/google/exchange")
        .send({
          code: "any-code",
          state: `${gInit.state}tampered`,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(400);

      await api()
        .post("/api/v1/auth/oauth/microsoft/exchange")
        .send({
          code: "any-code",
          state: gInit.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(400);

      const rawBypassToken = await issueProviderIdToken(
        {
          sub: `g-bypass-${randomUUID()}`,
          email: "bypass@vku.udn.vn",
          email_verified: true,
          nonce: gInit.nonce,
        },
        "https://accounts.google.com",
        "google-e2e-client-id",
      );
      await api()
        .post("/api/v1/auth/oauth/google/exchange")
        .send({ idToken: rawBypassToken })
        .expect(400);

      // 2. Provider error (invalid/expired authorization code -> invalid_grant) returns structured 401 without leaking secrets or stack trace (EBA-101 AC4, EBA-105 AC4)
      const providerErrRes = await api()
        .post("/api/v1/auth/oauth/google/exchange")
        .send({
          code: "expired-or-invalid-provider-code",
          state: gInit.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(401);
      const errJson = JSON.stringify(providerErrRes.body);
      expect(providerErrRes.body.statusCode).toBe(401);
      expect(typeof providerErrRes.body.message).toBe("string");
      expect(errJson).not.toContain("google-e2e-secret");
      expect(errJson).not.toContain("ms-e2e-secret");
      expect(errJson).not.toContain("at OAuthService");

      // 3. OAuth NEVER grants ADMIN role:
      //    (a) Existing ADMIN email collision via Google -> 403 Forbidden
      const adminCollideInit = await authorizeWithNonce("google");
      const adminCollideToken = await issueProviderIdToken(
        {
          sub: `g-admin-collide-${randomUUID()}`,
          email: adminEmail,
          email_verified: true,
          name: "Admin OAuth Attempt",
          nonce: adminCollideInit.nonce,
        },
        "https://accounts.google.com",
        "google-e2e-client-id",
      );
      codeTokens.set("code-admin-collide", adminCollideToken);
      await api()
        .post("/api/v1/auth/oauth/google/exchange")
        .send({
          code: "code-admin-collide",
          state: adminCollideInit.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(403);

      //    (b) New OAuth user onboarding attempting role="ADMIN" -> 400 validation failure
      const gLecInit = await authorizeWithNonce("google", "?roleHint=LECTURER&rememberMe=false");
      const gLecEmail = `oauth.lec.${randomUUID().slice(0, 8)}@vku.udn.vn`;
      const gLecSub = `g-lec-sub-${randomUUID()}`;
      const gLecIdToken = await issueProviderIdToken(
        {
          sub: gLecSub,
          email: gLecEmail,
          email_verified: true,
          name: "TS. OAuth Giang Vien",
          nonce: gLecInit.nonce,
        },
        "https://accounts.google.com",
        "google-e2e-client-id",
      );
      codeTokens.set("code-oauth-lec-1", gLecIdToken);
      const gLecEx1 = await api()
        .post("/api/v1/auth/oauth/google/exchange")
        .send({
          code: "code-oauth-lec-1",
          state: gLecInit.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(200);
      expect(gLecEx1.body.data.outcome).toBe("ONBOARDING_REQUIRED");

      await api()
        .post("/api/v1/auth/oauth/complete-onboarding")
        .send({
          onboardingToken: gLecEx1.body.data.onboardingToken,
          role: "ADMIN",
          fullName: "Attempted Admin Escalation",
        })
        .expect(400);

      // 4. Complete onboarding as LECTURER -> starts PENDING (8h session = 28800s), blocked 403 LECTURER_NOT_VERIFIED until Admin verifies
      const gLecOnboard = await api()
        .post("/api/v1/auth/oauth/complete-onboarding")
        .send({
          onboardingToken: gLecEx1.body.data.onboardingToken,
          role: "LECTURER",
          fullName: "TS. OAuth Giang Vien",
          department: "law",
          rememberMe: false,
        })
        .expect(201);
      const gLecId = gLecOnboard.body.data.user.id;
      const gLecJwt1 = gLecOnboard.body.data.accessToken;
      createdUserIds.push(gLecId);
      expect(gLecOnboard.body.data.expiresIn).toBe(28800);
      expect(gLecOnboard.body.data.user.role).toBe("LECTURER");
      expect(gLecOnboard.body.data.user.lecturerVerificationStatus).toBe("PENDING");

      const blockedBeforeVerify = await api()
        .post("/api/v1/courses")
        .set("Authorization", `Bearer ${gLecJwt1}`)
        .send({ name: "Luật Thương mại Quốc tế", courseCode: "LAW309" })
        .expect(403);
      expect(blockedBeforeVerify.body.code).toBe("LECTURER_NOT_VERIFIED");

      // 5. Logout revokes OAuth JWT immediately (401), then re-login via Google OAuth works cleanly
      await api()
        .post("/api/v1/auth/logout")
        .set("Authorization", `Bearer ${gLecJwt1}`)
        .expect(200);

      await api()
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${gLecJwt1}`)
        .expect(401);

      const gLecReloginInit = await authorizeWithNonce("google", "?rememberMe=true");
      const gLecIdToken2 = await issueProviderIdToken(
        {
          sub: gLecSub,
          email: gLecEmail,
          email_verified: true,
          name: "TS. OAuth Giang Vien",
          nonce: gLecReloginInit.nonce,
        },
        "https://accounts.google.com",
        "google-e2e-client-id",
      );
      codeTokens.set("code-oauth-lec-2", gLecIdToken2);
      const gLecRelogin = await api()
        .post("/api/v1/auth/oauth/google/exchange")
        .send({
          code: "code-oauth-lec-2",
          state: gLecReloginInit.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(200);
      expect(gLecRelogin.body.data.outcome).toBe("AUTHENTICATED");
      expect(gLecRelogin.body.data.expiresIn).toBe(2592000);
      const gLecJwt2 = gLecRelogin.body.data.accessToken;

      // 6. Admin locks the OAuth-linked user -> active OAuth session revoked (401) AND new OAuth sign-in blocked (401)
      const adminLogin = await api()
        .post("/api/v1/auth/admin/login")
        .send({ username: "admin", password: adminPassword })
        .expect(200);
      const adminToken = adminLogin.body.data.accessToken;

      await api()
        .patch(`/api/v1/admin/users/${gLecId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "LOCKED" })
        .expect(200);

      await api()
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${gLecJwt2}`)
        .expect(401);

      const gLockedInit = await authorizeWithNonce("google");
      const gLockedToken = await issueProviderIdToken(
        {
          sub: gLecSub,
          email: gLecEmail,
          email_verified: true,
          name: "TS. OAuth Giang Vien",
          nonce: gLockedInit.nonce,
        },
        "https://accounts.google.com",
        "google-e2e-client-id",
      );
      codeTokens.set("code-oauth-lec-locked", gLockedToken);
      await api()
        .post("/api/v1/auth/oauth/google/exchange")
        .send({
          code: "code-oauth-lec-locked",
          state: gLockedInit.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        })
        .expect(401);
    },
  );
});
