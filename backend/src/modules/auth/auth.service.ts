import { ensureStudentCodeAvailable, registrationStudentCode } from "./student-registration-code";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  Optional,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { createHash, randomBytes, randomUUID } from "crypto";
import { DatabaseService } from "../../common/database/database.service";
import { AuditService } from "../../common/audit/audit.service";
import { MailService } from "../../common/mail/mail.service";
import { RegisterDto } from "./dto/register.dto";
import { AdminLoginDto, LoginDto } from "./dto/login.dto";
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from "./dto/password-recovery.dto";
import {
  AuthResponse,
  AuthUserSummary,
  JwtPayload,
  LecturerVerificationStatus,
  Role,
} from "./auth.types";

export const BCRYPT_ROUNDS = 12;
export const JWT_SHORT_TTL_SECONDS = 60 * 60 * 8; // 8 hours (28,800s)
export const JWT_REMEMBER_ME_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days (2,592,000s)
export const PASSWORD_RESET_TTL_MINUTES = 30;

export interface SessionClientMeta {
  rememberMe?: boolean;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface UserAuthRow {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  is_active?: boolean;
  password_hash?: string | null;
  student_code?: string | null;
  department?: string | null;
  lecturer_verification_status?: LecturerVerificationStatus;
  preferred_language?: string | null;
}

function sha256Hex(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

function normalizeVerificationStatus(
  role: string,
  rawStatus?: string | null,
): LecturerVerificationStatus {
  if (
    rawStatus === "NOT_APPLICABLE" ||
    rawStatus === "PENDING" ||
    rawStatus === "VERIFIED" ||
    rawStatus === "REJECTED"
  ) {
    return rawStatus;
  }
  return role === "LECTURER" ? "VERIFIED" : "NOT_APPLICABLE";
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
    @Optional() private readonly audit?: AuditService,
    @Optional() private readonly mail?: MailService,
  ) {}

  async register(dto: RegisterDto, meta?: SessionClientMeta): Promise<AuthResponse> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const trimmedName = dto.fullName.trim();
    const studentCode = registrationStudentCode(dto.role, dto.studentCode);
    const department = dto.department?.trim() || null;

    if (dto.role === "LECTURER" && !department) {
      throw new BadRequestException("Department is required for LECTURER accounts");
    }

    const existing = await this.db.query(
      "SELECT id FROM users WHERE email = $1",
      [normalizedEmail],
    );
    if (existing.rows.length > 0) {
      throw new ConflictException("An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const userId = randomUUID();
    const verificationStatus: LecturerVerificationStatus =
      dto.role === "LECTURER" ? "PENDING" : "NOT_APPLICABLE";

    const runInsertAndSession = async (queryable: { query: DatabaseService["query"] }) => {
      await ensureStudentCodeAvailable(queryable, studentCode);
      const result = await queryable.query<UserAuthRow>(
        `INSERT INTO users (
           id, email, password_hash, full_name, role,
           student_code, department, lecturer_verification_status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, email, full_name, role, student_code, department, lecturer_verification_status`,
        [
          userId,
          normalizedEmail,
          passwordHash,
          trimmedName,
          dto.role,
          studentCode,
          department,
          verificationStatus,
        ],
      );
      const user = result.rows[0];
      return this.issueSessionForUser(
        user,
        { rememberMe: false, ipAddress: meta?.ipAddress, userAgent: meta?.userAgent },
        queryable,
      );
    };

    let response: AuthResponse;
    if (typeof (this.db as any).getClient === "function") {
      const client = await this.db.getClient();
      try {
        await client.query("BEGIN");
        response = await runInsertAndSession(client as any);
        await client.query("COMMIT");
      } catch (err: any) {
        await Promise.resolve(client.query("ROLLBACK")).catch(() => undefined);
        if (err?.code === "23505") {
          throw new ConflictException("An account with this email already exists");
        }
        throw err;
      } finally {
        client.release();
      }
    } else {
      response = await runInsertAndSession(this.db);
    }

    this.logger.log(`New user registered: ${response.user.email} (${response.user.role})`);
    return response;
  }

  async login(dto: LoginDto, meta?: SessionClientMeta): Promise<AuthResponse> {
    return this.passwordLogin(dto.email.trim().toLowerCase(), dto, false, meta);
  }

  async loginAdmin(dto: AdminLoginDto, meta?: SessionClientMeta): Promise<AuthResponse> {
    return this.passwordLogin(dto.username, dto, true, meta);
  }

  private async passwordLogin(
    identifier: string,
    dto: LoginDto | AdminLoginDto,
    admin: boolean,
    meta?: SessionClientMeta,
  ): Promise<AuthResponse> {
    const result = await this.db.query<UserAuthRow>(
      `SELECT id, COALESCE(demo_login, email) AS email, password_hash, full_name, role, is_active,
              student_code, department, lecturer_verification_status
         FROM users
        WHERE ($2 AND $1 = 'admin' AND role = 'ADMIN')
           OR (NOT $2 AND role IN ('STUDENT', 'LECTURER') AND (
                 (demo_login IS NULL AND email = $1)
                 OR (demo_login = $1 AND NOT EXISTS (SELECT 1 FROM users real_user WHERE real_user.email = $1))
               ))
        LIMIT 2`,
      [identifier, admin],
    );

    if (result.rows.length !== 1 || (result.rows[0].role === "ADMIN") !== admin) {
      await this.audit?.record({
        type: "LOGIN_FAILED",
        outcome: "WARNING",
        meta: { reason: "UNKNOWN_ACCOUNT" },
      });
      throw new UnauthorizedException("Invalid email or password");
    }

    const user = result.rows[0];

    // Accounts created via OAuth have password_hash = NULL until a password is set.
    if (!user.password_hash) {
      await this.audit?.record({
        type: "LOGIN_FAILED",
        outcome: "WARNING",
        actorId: user.id,
        meta: { reason: "BAD_PASSWORD" },
      });
      throw new UnauthorizedException("Invalid email or password");
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password_hash);
    if (!passwordMatch) {
      await this.audit?.record({
        type: "LOGIN_FAILED",
        outcome: "WARNING",
        actorId: user.id,
        meta: { reason: "BAD_PASSWORD" },
      });
      throw new UnauthorizedException("Invalid email or password");
    }

    // Locked accounts get the same generic message: the lock state is not disclosed.
    if (user.is_active === false) {
      await this.audit?.record({
        type: "LOGIN_FAILED",
        outcome: "WARNING",
        actorId: user.id,
        meta: { reason: "ACCOUNT_LOCKED" },
      });
      throw new UnauthorizedException("Invalid email or password");
    }

    const response = await this.issueSessionForUser(user, {
      rememberMe: Boolean(dto.rememberMe),
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    }, this.db, user.password_hash);
    await this.audit?.record({
      type: "LOGIN_SUCCEEDED",
      outcome: "SUCCESS",
      actorId: user.id,
    });
    this.logger.log(`User logged in: ${user.email} (rememberMe=${Boolean(dto.rememberMe)})`);
    return response;
  }

  async validateToken(
    payload: JwtPayload,
  ): Promise<AuthUserSummary & { sessionId?: string }> {
    if (payload.sid) {
      const result = await this.db.query<
        UserAuthRow & { session_id: string | null; session_valid: boolean | null }
      >(
        `SELECT u.id, COALESCE(u.demo_login, u.email) AS email, u.full_name, u.role, u.is_active,
                u.student_code, u.department, u.lecturer_verification_status,
                s.id AS session_id,
                (s.revoked_at IS NULL AND s.expires_at > NOW()) AS session_valid
           FROM users u
           LEFT JOIN auth_sessions s ON s.id = $2 AND s.user_id = u.id
          WHERE u.id = $1`,
        [payload.sub, payload.sid],
      );

      if (result.rows.length === 0) {
        throw new UnauthorizedException("User not found");
      }
      const row = result.rows[0];
      if (row.is_active === false) {
        throw new UnauthorizedException("Account is locked");
      }
      if (!row.session_id || row.session_valid !== true) {
        throw new UnauthorizedException("Session expired or revoked");
      }
      return {
        ...this.toUserSummary(row),
        sessionId: payload.sid,
      };
    }

    const result = await this.db.query<UserAuthRow>(
      `SELECT id, COALESCE(demo_login, email) AS email, full_name, role, is_active,
              student_code, department, lecturer_verification_status
         FROM users
        WHERE id = $1`,
      [payload.sub],
    );
    if (result.rows.length === 0) {
      throw new UnauthorizedException("User not found");
    }
    if (result.rows[0].is_active === false) {
      throw new UnauthorizedException("Account is locked");
    }
    return this.toUserSummary(result.rows[0]);
  }

  async logout(userId: string, sessionId?: string): Promise<{ revoked: boolean }> {
    if (sessionId) {
      await this.db.query(
        `UPDATE auth_sessions
            SET revoked_at = NOW()
          WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL`,
        [sessionId, userId],
      );
    } else {
      await this.db.query(
        `UPDATE auth_sessions
            SET revoked_at = NOW()
          WHERE user_id = $1 AND revoked_at IS NULL`,
        [userId],
      );
    }
    return { revoked: true };
  }

  async revokeAllUserSessions(
    userId: string,
    queryable: { query: DatabaseService["query"] } = this.db,
  ): Promise<void> {
    await queryable.query(
      `UPDATE auth_sessions
          SET revoked_at = NOW()
        WHERE user_id = $1 AND revoked_at IS NULL`,
      [userId],
    );
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ accepted: boolean }> {
    const email = dto.email.trim().toLowerCase();
    const res = await this.db.query<UserAuthRow>(
      `SELECT id, email, full_name, role, is_active, preferred_language
         FROM users
        WHERE email = $1 AND demo_login IS NULL`,
      [email],
    );

    // Anti-enumeration: identical 200 response for unknown or locked accounts.
    if (!res.rows.length || res.rows[0].is_active === false || res.rows[0].role === "ADMIN") {
      return { accepted: true };
    }

    const user = res.rows[0];
    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = sha256Hex(rawToken);
    const tokenId = randomUUID();

    await this.db.query(
      `UPDATE password_reset_tokens
          SET consumed_at = NOW()
        WHERE user_id = $1 AND consumed_at IS NULL`,
      [user.id],
    );
    await this.db.query(
      `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at)
       VALUES ($1, $2, $3, NOW() + ($4::int * INTERVAL '1 minute'))`,
      [tokenId, user.id, tokenHash, PASSWORD_RESET_TTL_MINUTES],
    );

    const locale =
      dto.locale ?? (user.preferred_language === "en" ? "en" : "vi");
    try {
      await this.mail?.sendPasswordResetEmail({
        to: user.email,
        fullName: user.full_name,
        rawToken,
        locale,
        expiresMinutes: PASSWORD_RESET_TTL_MINUTES,
      });
    } catch (err: unknown) {
      await Promise.resolve(
        this.db.query(
          `UPDATE password_reset_tokens SET consumed_at = NOW() WHERE id = $1`,
          [tokenId],
        ),
      ).catch(() => undefined);
      const safeReason = err instanceof Error ? err.name : "MailDeliveryError";
      this.logger.error(
        `Password reset email delivery failed for userId=${user.id} (${safeReason}); reset token revoked`,
      );
    }

    return { accepted: true };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ passwordUpdated: boolean }> {
    const tokenHash = sha256Hex(dto.token.trim());
    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);

    const invalidOrExpired = () =>
      new BadRequestException({
        statusCode: 400,
        error: "Bad Request",
        code: "TOKEN_EXPIRED_OR_USED",
        message: "Password reset link is invalid, expired, or has already been used",
      });

    const executeReset = async (queryable: { query: DatabaseService["query"] }) => {
      const consumed = await queryable.query<{ id: string; user_id: string }>(
        `UPDATE password_reset_tokens
            SET consumed_at = NOW()
          WHERE token_hash = $1
            AND consumed_at IS NULL
            AND expires_at > NOW()
        RETURNING id, user_id`,
        [tokenHash],
      );

      if (consumed.rows.length === 0) {
        throw invalidOrExpired();
      }

      const userId = consumed.rows[0].user_id;
      const userRes = await queryable.query<{ id: string; is_active: boolean }>(
        `SELECT id, is_active FROM users WHERE id = $1 AND role <> 'ADMIN' AND demo_login IS NULL FOR UPDATE`,
        [userId],
      );
      if (userRes.rows.length === 0 || userRes.rows[0].is_active === false) {
        throw invalidOrExpired();
      }

      await queryable.query(
        `UPDATE users SET password_hash = $2, updated_at = NOW() WHERE id = $1`,
        [userId, passwordHash],
      );
      await this.revokeAllUserSessions(userId, queryable);
      return { passwordUpdated: true };
    };

    if (typeof (this.db as any).getClient === "function") {
      const client = await this.db.getClient();
      try {
        await client.query("BEGIN");
        const out = await executeReset(client as any);
        await client.query("COMMIT");
        return out;
      } catch (err) {
        await Promise.resolve(client.query("ROLLBACK")).catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }
    }

    return executeReset(this.db);
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ passwordUpdated: boolean }> {
    const userRes = await this.db.query<{
      id: string;
      is_active?: boolean;
      password_hash?: string | null;
    }>(
      `SELECT id, is_active, password_hash
         FROM users
        WHERE id = $1 AND role <> 'ADMIN'`,
      [userId],
    );

    if (userRes.rows.length === 0 || userRes.rows[0].is_active === false) {
      throw new UnauthorizedException("Account is unavailable");
    }

    const user = userRes.rows[0];
    if (!user.password_hash) {
      throw new BadRequestException({
        statusCode: 400,
        error: "Bad Request",
        code: "PASSWORD_NOT_SET",
        message: "This account uses external sign-in and has no password set",
      });
    }

    const matches = await bcrypt.compare(dto.currentPassword, user.password_hash);
    if (!matches) {
      await this.audit?.record({
        type: "SETTINGS_UPDATED",
        outcome: "WARNING",
        actorId: userId,
        targetId: userId,
        meta: { scope: "PASSWORD_CHANGE", reason: "BAD_PASSWORD" },
      });
      throw new BadRequestException({
        statusCode: 400,
        error: "Bad Request",
        code: "INVALID_CURRENT_PASSWORD",
        message: "Current password is incorrect",
      });
    }

    const nextHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    const executeUpdate = async (queryable: { query: DatabaseService["query"] }) => {
      const updated = await queryable.query(
        `UPDATE users
            SET password_hash = $2, updated_at = NOW()
          WHERE id = $1 AND password_hash = $3 AND is_active = TRUE AND role <> 'ADMIN'
          RETURNING id`,
        [userId, nextHash, user.password_hash],
      );
      if (updated.rows.length === 0) {
        throw new BadRequestException({ code: "INVALID_CURRENT_PASSWORD", message: "Current password is incorrect" });
      }
      await this.revokeAllUserSessions(userId, queryable);
    };

    if (typeof (this.db as any).getClient === "function") {
      const client = await this.db.getClient();
      try {
        await client.query("BEGIN");
        await executeUpdate(client as any);
        await client.query("COMMIT");
      } catch (err) {
        await Promise.resolve(client.query("ROLLBACK")).catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }
    } else {
      await executeUpdate(this.db);
    }

    await this.audit?.record({
      type: "SETTINGS_UPDATED",
      outcome: "SUCCESS",
      actorId: userId,
      targetId: userId,
      meta: { scope: "PASSWORD_CHANGE" },
    });

    return { passwordUpdated: true };
  }

  async issueSessionForUser(
    user: UserAuthRow,
    options?: SessionClientMeta,
    queryable: { query: DatabaseService["query"] } = this.db,
    verifiedPasswordHash?: string,
  ): Promise<AuthResponse> {
    const rememberMe = Boolean(options?.rememberMe);
    const expiresIn = rememberMe ? JWT_REMEMBER_ME_TTL_SECONDS : JWT_SHORT_TTL_SECONDS;
    const sessionId = randomUUID();
    const ipAddress = options?.ipAddress ? String(options.ipAddress).slice(0, 64) : null;
    const userAgent = options?.userAgent ? String(options.userAgent).slice(0, 512) : null;

    const values = "$1, $2, $3, $4, $5, NOW() + ($6::int * INTERVAL '1 second')";
    // Serialize password-based sign-in with password updates before creating a session.
    const sessionSource = verifiedPasswordHash === undefined
      ? `VALUES (${values})`
      : `SELECT ${values} FROM users
          WHERE id = $2 AND password_hash = $7 AND is_active = TRUE
          FOR UPDATE`;
    const params = [sessionId, user.id, rememberMe, ipAddress, userAgent, expiresIn];
    const inserted = await queryable.query(
      `INSERT INTO auth_sessions (id, user_id, remember_me, ip_address, user_agent, expires_at)
       ${sessionSource}`,
      verifiedPasswordHash === undefined ? params : [...params, verifiedPasswordHash],
    );
    if (inserted.rowCount === 0) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      sid: sessionId,
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn,
    });

    return {
      accessToken,
      tokenType: "Bearer",
      expiresIn,
      user: this.toUserSummary(user),
    };
  }

  toUserSummary(user: UserAuthRow): AuthUserSummary {
    return {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      studentCode: user.student_code ?? null,
      department: user.department ?? null,
      lecturerVerificationStatus: normalizeVerificationStatus(
        user.role,
        user.lecturer_verification_status,
      ),
    };
  }
}
