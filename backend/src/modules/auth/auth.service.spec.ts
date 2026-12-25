import { Test, TestingModule } from "@nestjs/testing";
import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { createHash } from "crypto";
import { AuthService } from "./auth.service";
import { DatabaseService } from "../../common/database/database.service";
import { AuditService } from "../../common/audit/audit.service";
import { MailService } from "../../common/mail/mail.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";

describe("AuthService (Spec 021: Sessions, Remember Me, Recovery & Lecturer Pending)", () => {
  let service: AuthService;

  const mockDbService = {
    query: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue("mock-jwt-token"),
  };

  const mockAuditService = {
    record: jest.fn().mockResolvedValue(undefined),
  };

  const mockMailService = {
    sendPasswordResetEmail: jest
      .fn()
      .mockResolvedValue({ resetUrl: "http://localhost:5173/reset-password?token=x", messageId: "m1" }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: DatabaseService, useValue: mockDbService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: MailService, useValue: mockMailService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("keeps Admin email out of login and password recovery", async () => {
    const admin = { role: "ADMIN", email: "owner@example.org", is_active: true };
    mockDbService.query.mockResolvedValueOnce({ rows: [admin] }).mockResolvedValueOnce({ rows: [admin] });
    await expect(service.forgotPassword({ email: admin.email })).resolves.toEqual({ accepted: true });
    expect(mockMailService.sendPasswordResetEmail).not.toHaveBeenCalled();
    await expect(service.login({ email: admin.email, password: "unused" })).rejects.toThrow(UnauthorizedException);
    expect(mockDbService.query).toHaveBeenCalledTimes(2);
  });

  it.each(["STUDENT", "LECTURER"])("rejects %s on admin login before issuing a session", async (role) => {
    mockDbService.query.mockResolvedValueOnce({ rows: [{ role }] });
    await expect(service.loginAdmin({ username: "admin", password: "unused" })).rejects.toThrow(UnauthorizedException);
    expect(mockDbService.query).toHaveBeenCalledWith(expect.any(String), ["admin", true]);
    expect(mockJwtService.sign).not.toHaveBeenCalled();
  });

  it("rejects the admin identifier on the public login route", async () => {
    mockDbService.query.mockResolvedValueOnce({ rows: [{ role: "ADMIN" }] });
    await expect(service.login({ email: "admin", password: "unused" })).rejects.toThrow(UnauthorizedException);
    expect(mockDbService.query).toHaveBeenCalledWith(expect.any(String), ["admin", false]);
    expect(mockJwtService.sign).not.toHaveBeenCalled();
  });

  it("refuses an ambiguous administrator name", async () => {
    mockDbService.query.mockResolvedValueOnce({ rows: [{ role: "ADMIN" }, { role: "ADMIN" }] });
    await expect(service.loginAdmin({ username: "admin", password: "unused" })).rejects.toThrow(UnauthorizedException);
  });

  describe("register (A1, A5, A7)", () => {
    it("registers LECTURER as PENDING with department, BCrypt 12 rounds, and 8h session sid", async () => {
      const dto: RegisterDto = {
        email: "Lecturer@University.EDU.VN",
        password: "StrongPassword123!",
        fullName: "Dr. Nguyen Van A",
        role: "LECTURER",
        department: "computerScience",
      };
      const bcryptHashSpy = jest.spyOn(bcrypt, "hash");

      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "user-uuid-1",
              email: "lecturer@university.edu.vn",
              full_name: "Dr. Nguyen Van A",
              role: "LECTURER",
              student_code: null,
              department: "computerScience",
              lecturer_verification_status: "PENDING",
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] });

      const response = await service.register(dto);

      expect(bcryptHashSpy).toHaveBeenCalledWith("StrongPassword123!", 12);
      expect(mockDbService.query).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining("INSERT INTO users"),
        [
          expect.any(String),
          "lecturer@university.edu.vn",
          expect.any(String),
          "Dr. Nguyen Van A",
          "LECTURER",
          null,
          "computerScience",
          "PENDING",
        ],
      );
      expect(mockDbService.query).toHaveBeenNthCalledWith(
        3,
        expect.stringContaining("INSERT INTO auth_sessions"),
        [expect.any(String), "user-uuid-1", false, null, null, 28800],
      );
      expect(mockJwtService.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          sub: "user-uuid-1",
          email: "lecturer@university.edu.vn",
          role: "LECTURER",
          sid: expect.any(String),
        }),
        { expiresIn: 28800 },
      );
      expect(response.user).toEqual({
        id: "user-uuid-1",
        email: "lecturer@university.edu.vn",
        fullName: "Dr. Nguyen Van A",
        role: "LECTURER",
        studentCode: null,
        department: "computerScience",
        lecturerVerificationStatus: "PENDING",
      });
      bcryptHashSpy.mockRestore();
    });

    it("registers STUDENT as NOT_APPLICABLE with studentCode and rejects missing role fields", async () => {
      await expect(
        service.register({
          email: "stu@uni.edu",
          password: "StudentPass123!",
          fullName: "Tran Thi B",
          role: "STUDENT",
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.register({
          email: "lec@uni.edu",
          password: "LecturerPass123!",
          fullName: "Le Van C",
          role: "LECTURER",
        }),
      ).rejects.toThrow(BadRequestException);

      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "stu-uuid-1",
              email: "stu@uni.edu",
              full_name: "Tran Thi B",
              role: "STUDENT",
              student_code: "29211148001",
              department: null,
              lecturer_verification_status: "NOT_APPLICABLE",
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] });

      const res = await service.register({
        email: "stu@uni.edu",
        password: "StudentPass123!",
        fullName: "Tran Thi B",
        role: "STUDENT",
        studentCode: "29211148001",
      });

      expect(res.user.studentCode).toBe("29211148001");
      expect(res.user.lecturerVerificationStatus).toBe("NOT_APPLICABLE");
    });

    it("throws ConflictException when email already exists", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [{ id: "existing" }] });
      await expect(
        service.register({
          email: "dup@uni.edu",
          password: "StudentPass123!",
          fullName: "Dup User",
          role: "STUDENT",
          studentCode: "29211148002",
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe("login & Remember Me (A7)", () => {
    it("prefers the original demo alias for display while keeping real account priority", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });
      await expect(service.login({ email: "alias@example.test", password: "unused" }))
        .rejects.toBeInstanceOf(UnauthorizedException);
      const sql = mockDbService.query.mock.calls[0][0];
      expect(sql).toContain("COALESCE(legacy_demo_login, demo_login, email) AS email");
      expect(sql).toContain("NOT EXISTS (SELECT 1 FROM users real_user WHERE real_user.email = $1)");
    });

    it("does not issue a JWT if the verified password has already changed", async () => {
      const verifiedHash = await bcrypt.hash("CorrectPassword123!", 4);
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: "u-1", email: "person@example.test", is_active: true, password_hash: verifiedHash }],
        })
        .mockResolvedValueOnce({ rowCount: 0, rows: [] });

      await expect(service.login({ email: "person@example.test", password: "CorrectPassword123!" }))
        .rejects.toBeInstanceOf(UnauthorizedException);
      expect(mockDbService.query).toHaveBeenLastCalledWith(
        expect.stringContaining("WHERE id = $2 AND password_hash = $7 AND is_active = TRUE"),
        [expect.any(String), "u-1", false, null, null, 28800, verifiedHash],
      );
      expect(mockJwtService.sign).not.toHaveBeenCalled();
    });

    it("issues 8h (28800s) session when rememberMe=false and 30d (2592000s) when rememberMe=true", async () => {
      const hashedPassword = await bcrypt.hash("CorrectPassword123!", 4);
      const userRow = {
        id: "user-1",
        email: "user@uni.edu",
        password_hash: hashedPassword,
        full_name: "Nguyen Van A",
        role: "LECTURER",
        is_active: true,
        student_code: null,
        department: "management",
        lecturer_verification_status: "VERIFIED",
      };

      mockDbService.query
        .mockResolvedValueOnce({ rows: [userRow] })
        .mockResolvedValueOnce({ rows: [] });
      const shortRes = await service.login({
        email: "user@uni.edu",
        password: "CorrectPassword123!",
        rememberMe: false,
      });
      expect(shortRes.expiresIn).toBe(28800);
      expect(mockJwtService.sign).toHaveBeenLastCalledWith(
        expect.objectContaining({ sub: "user-1", sid: expect.any(String) }),
        { expiresIn: 28800 },
      );

      mockDbService.query
        .mockResolvedValueOnce({ rows: [userRow] })
        .mockResolvedValueOnce({ rows: [] });
      const longRes = await service.login({
        email: "user@uni.edu",
        password: "CorrectPassword123!",
        rememberMe: true,
      } as LoginDto);
      expect(longRes.expiresIn).toBe(2592000);
      expect(mockJwtService.sign).toHaveBeenLastCalledWith(
        expect.objectContaining({ sub: "user-1", sid: expect.any(String) }),
        { expiresIn: 2592000 },
      );
    });

    it("rejects OAuth-only account (password_hash = null) cleanly with 401 without BCrypt crash", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: "oauth-user",
            email: "oauth@gmail.com",
            password_hash: null,
            full_name: "OAuth User",
            role: "STUDENT",
            is_active: true,
          },
        ],
      });

      await expect(
        service.login({ email: "oauth@gmail.com", password: "AnyPassword123!" }),
      ).rejects.toThrow(new UnauthorizedException("Invalid email or password"));
    });
  });

  describe("validateToken & logout session revocation (A7)", () => {
    it("enforces active auth_sessions row when sid is present and revokes on logout", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: "u-1",
            email: "u@uni.edu",
            full_name: "User 1",
            role: "STUDENT",
            is_active: true,
            student_code: "SV01",
            department: null,
            lecturer_verification_status: "NOT_APPLICABLE",
            session_id: "sess-1",
            session_valid: true,
          },
        ],
      });

      const valid = await service.validateToken({
        sub: "u-1",
        email: "u@uni.edu",
        role: "STUDENT",
        sid: "sess-1",
      });
      expect(valid.sessionId).toBe("sess-1");

      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: "u-1",
            email: "u@uni.edu",
            full_name: "User 1",
            role: "STUDENT",
            is_active: true,
            session_id: "sess-1",
            session_valid: false,
          },
        ],
      });
      await expect(
        service.validateToken({
          sub: "u-1",
          email: "u@uni.edu",
          role: "STUDENT",
          sid: "sess-1",
        }),
      ).rejects.toThrow(UnauthorizedException);

      mockDbService.query.mockResolvedValueOnce({ rows: [] });
      await expect(service.logout("u-1", "sess-1")).resolves.toEqual({ revoked: true });
      expect(mockDbService.query).toHaveBeenLastCalledWith(
        expect.stringContaining("UPDATE auth_sessions"),
        ["sess-1", "u-1"],
      );
    });
  });

  describe("forgotPassword & resetPassword (A6)", () => {
    it("returns anti-enumeration accepted=true for unknown accounts and stores only SHA-256 hash for active accounts", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });
      await expect(service.forgotPassword({ email: "ghost@uni.edu" })).resolves.toEqual({
        accepted: true,
      });
      expect(mockMailService.sendPasswordResetEmail).not.toHaveBeenCalled();

      mockDbService.query
        .mockResolvedValueOnce({
          rows: [
            {
              id: "u-9",
              email: "real@uni.edu",
              full_name: "Real User",
              role: "STUDENT",
              is_active: true,
              preferred_language: "en",
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      await expect(service.forgotPassword({ email: "real@uni.edu" })).resolves.toEqual({
        accepted: true,
      });
      expect(mockMailService.sendPasswordResetEmail).toHaveBeenCalledTimes(1);
      const sentRawToken = mockMailService.sendPasswordResetEmail.mock.calls[0][0].rawToken;
      const expectedHash = createHash("sha256").update(sentRawToken).digest("hex");
      const insertParams = mockDbService.query.mock.calls[3][1];
      expect(insertParams[2]).toBe(expectedHash);
      expect(insertParams[2]).not.toBe(sentRawToken);
    });

    it("consumes valid reset token once, revokes all sessions, and rejects expired/replayed tokens with TOKEN_EXPIRED_OR_USED", async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: "tok-1", user_id: "u-9" }] })
        .mockResolvedValueOnce({ rows: [{ id: "u-9", is_active: true }] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      await expect(
        service.resetPassword({
          token: "a".repeat(64),
          newPassword: "BrandNewPassword123!",
        }),
      ).resolves.toEqual({ passwordUpdated: true });

      expect(mockDbService.query).toHaveBeenNthCalledWith(
        4,
        expect.stringContaining("UPDATE auth_sessions"),
        ["u-9"],
      );

      mockDbService.query.mockResolvedValueOnce({ rows: [] });
      const replayErr = await service
        .resetPassword({
          token: "a".repeat(64),
          newPassword: "BrandNewPassword123!",
        })
        .catch((e) => e);
      expect(replayErr).toBeInstanceOf(BadRequestException);
      expect(replayErr.getResponse()).toMatchObject({ code: "TOKEN_EXPIRED_OR_USED" });
    });

    it("preserves anti-enumeration 200 accepted=true and revokes newly inserted reset token when SMTP fails (F-QG2-03)", async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [
            {
              id: "u-smtp-fail",
              email: "active@uni.edu",
              full_name: "Active User",
              role: "LECTURER",
              is_active: true,
              preferred_language: "vi",
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      mockMailService.sendPasswordResetEmail.mockRejectedValueOnce(
        new Error("ECONNREFUSED 127.0.0.1:1025"),
      );

      await expect(
        service.forgotPassword({ email: "active@uni.edu" }),
      ).resolves.toEqual({ accepted: true });

      const insertedTokenId = mockDbService.query.mock.calls[2][1][0];
      expect(mockDbService.query).toHaveBeenNthCalledWith(
        4,
        expect.stringContaining("UPDATE password_reset_tokens SET consumed_at = NOW() WHERE id = $1"),
        [insertedTokenId],
      );
    });
  });

  describe("changePassword (authenticated in-app password change)", () => {
    it("verifies current password, updates hash, revokes all active sessions, and records audit event", async () => {
      const currentHash = await bcrypt.hash("OldPassword123!", 4);
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: "u-1", is_active: true, password_hash: currentHash }],
        })
        .mockResolvedValueOnce({ rows: [{ id: "u-1" }] })
        .mockResolvedValueOnce({ rows: [] });

      const res = await service.changePassword(
        "u-1",
        { currentPassword: "OldPassword123!", newPassword: "NewPassword456!" },
      );

      expect(res).toEqual({ passwordUpdated: true });
      expect(mockDbService.query).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining("UPDATE users"),
        ["u-1", expect.any(String), currentHash],
      );
      expect(mockDbService.query).toHaveBeenNthCalledWith(
        3,
        expect.stringContaining("WHERE user_id = $1 AND revoked_at IS NULL"),
        ["u-1"],
      );
      expect(mockAuditService.record).toHaveBeenCalledWith({
        type: "SETTINGS_UPDATED",
        outcome: "SUCCESS",
        actorId: "u-1",
        targetId: "u-1",
        meta: { scope: "PASSWORD_CHANGE" },
      });
    });

    it("rejects a concurrent password change whose previously verified hash is stale", async () => {
      const currentHash = await bcrypt.hash("OldPassword123!", 4);
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: "u-1", is_active: true, password_hash: currentHash }] })
        .mockResolvedValueOnce({ rows: [] });

      await expect(service.changePassword("u-1", {
        currentPassword: "OldPassword123!",
        newPassword: "NewPassword456!",
      })).rejects.toBeInstanceOf(BadRequestException);
      expect(mockDbService.query).toHaveBeenCalledTimes(2);
      expect(mockAuditService.record).not.toHaveBeenCalled();
    });

    it("rejects OAuth-only account (null password_hash) with 400 PASSWORD_NOT_SET and wrong currentPassword with 400 INVALID_CURRENT_PASSWORD", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: "u-oauth", is_active: true, password_hash: null }],
      });
      const oauthErr = await service
        .changePassword("u-oauth", {
          currentPassword: "AnyPassword1!",
          newPassword: "NewPassword456!",
        })
        .catch((e) => e);
      expect(oauthErr).toBeInstanceOf(BadRequestException);
      expect(oauthErr.getResponse()).toMatchObject({ code: "PASSWORD_NOT_SET" });

      const currentHash = await bcrypt.hash("RealPassword123!", 4);
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: "u-1", is_active: true, password_hash: currentHash }],
      });
      const badPwdErr = await service
        .changePassword("u-1", {
          currentPassword: "WrongPassword999!",
          newPassword: "NewPassword456!",
        })
        .catch((e) => e);
      expect(badPwdErr).toBeInstanceOf(BadRequestException);
      expect(badPwdErr.getResponse()).toMatchObject({ code: "INVALID_CURRENT_PASSWORD" });
      expect(mockAuditService.record).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "SETTINGS_UPDATED",
          outcome: "WARNING",
          actorId: "u-1",
        }),
      );
    });
  });
});
