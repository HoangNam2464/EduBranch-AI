import { ensureStudentCodeAvailable, registrationStudentCode } from "./student-registration-code";
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { createHash, randomBytes, randomUUID } from "crypto";
import { OAuth2Client } from "google-auth-library";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { DatabaseService } from "../../common/database/database.service";
import { AuditService } from "../../common/audit/audit.service";
import { MailService } from "../../common/mail/mail.service";
import { AuthService, SessionClientMeta, UserAuthRow } from "./auth.service";
import {
  AuthResponse,
  LecturerVerificationStatus,
  OAuthProviderName,
} from "./auth.types";
import {
  OAuthAuthorizeQueryDto,
  OAuthCompleteOnboardingDto,
  OAuthConfirmLinkEmailDto,
  OAuthExchangeDto,
  OAuthRequestLinkEmailDto,
  OAuthVerifyLinkPasswordDto,
} from "./dto/oauth.dto";

const ONBOARDING_TTL_SECONDS = 60 * 10; // 10 minutes
const STATE_TTL_SECONDS = 60 * 10; // 10 minutes
const LINK_TICKET_TTL_MINUTES = 15;

export interface VerifiedOidcIdentity {
  provider: OAuthProviderName;
  providerSubject: string;
  email: string;
  fullName: string;
}

export type OAuthExchangeResult =
  | ({ outcome: "AUTHENTICATED" } & AuthResponse)
  | {
      outcome: "ONBOARDING_REQUIRED";
      onboardingToken: string;
      provider: OAuthProviderName;
      roleHint?: "STUDENT" | "LECTURER";
      profile: {
        email: string;
        fullName: string;
      };
    }
  | {
      outcome: "LINK_VERIFICATION_REQUIRED";
      linkTicket: string;
      maskedEmail: string;
      provider: OAuthProviderName;
      hasPassword: boolean;
      methods: Array<"PASSWORD" | "EMAIL">;
    };

function sha256Hex(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  if (local.length <= 2) {
    return `${local[0] ?? "*"}***@${domain}`;
  }
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

@Injectable()
export class OAuthService {
  private readonly logger = new Logger(OAuthService.name);
  private readonly jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly authService: AuthService,
    @Optional() private readonly config?: ConfigService,
    @Optional() private readonly mail?: MailService,
    @Optional() private readonly audit?: AuditService,
  ) {}

  private readEnv(key: string, fallback = ""): string {
    const fromEnv = process.env[key];
    if (fromEnv !== undefined && String(fromEnv).trim() !== "") {
      return String(fromEnv).trim();
    }
    const fromConfig = this.config?.get<string>(key);
    if (fromConfig !== undefined && String(fromConfig).trim() !== "") {
      return String(fromConfig).trim();
    }
    return fallback;
  }

  normalizeProvider(raw: string): OAuthProviderName {
    const upper = String(raw || "").trim().toUpperCase();
    if (upper === "GOOGLE" || upper === "MICROSOFT") {
      return upper;
    }
    throw new BadRequestException(`Unsupported OAuth provider: ${raw}`);
  }

  private getProviderConfig(provider: OAuthProviderName) {
    const frontendUrl = this.readEnv("FRONTEND_URL", "http://localhost:5173").replace(/\/+$/, "");
    const defaultRedirectUri = `${frontendUrl}/auth/oauth/callback`;

    if (provider === "GOOGLE") {
      const clientId = this.readEnv("GOOGLE_CLIENT_ID");
      if (!clientId) {
        throw new ServiceUnavailableException({
          statusCode: 503,
          error: "Service Unavailable",
          code: "OAUTH_PROVIDER_NOT_CONFIGURED",
          message: "Google sign-in is not configured in this environment",
        });
      }
      return {
        provider,
        clientId,
        clientSecret: this.readEnv("GOOGLE_CLIENT_SECRET"),
        redirectUri: this.readEnv("GOOGLE_REDIRECT_URI", defaultRedirectUri),
        authUrl: this.readEnv(
          "GOOGLE_OIDC_AUTH_URL",
          "https://accounts.google.com/o/oauth2/v2/auth",
        ),
        tokenUrl: this.readEnv(
          "GOOGLE_OIDC_TOKEN_URL",
          "https://oauth2.googleapis.com/token",
        ),
        jwksUri: this.readEnv("GOOGLE_OIDC_JWKS_URI", ""),
        issuerOverride: this.readEnv("GOOGLE_OIDC_ISSUER_URL", ""),
      };
    }

    const clientId = this.readEnv("MICROSOFT_CLIENT_ID");
    if (!clientId) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        error: "Service Unavailable",
        code: "OAUTH_PROVIDER_NOT_CONFIGURED",
        message: "Microsoft sign-in is not configured in this environment",
      });
    }
    const tenant = this.readEnv("MICROSOFT_TENANT_ID", "common");
    return {
      provider,
      clientId,
      clientSecret: this.readEnv("MICROSOFT_CLIENT_SECRET"),
      tenant,
      redirectUri: this.readEnv("MICROSOFT_REDIRECT_URI", defaultRedirectUri),
      authUrl: this.readEnv(
        "MICROSOFT_OIDC_AUTH_URL",
        `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/authorize`,
      ),
      tokenUrl: this.readEnv(
        "MICROSOFT_OIDC_TOKEN_URL",
        `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`,
      ),
      jwksUri: this.readEnv(
        "MICROSOFT_OIDC_JWKS_URI",
        `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/discovery/v2.0/keys`,
      ),
      issuerOverride: this.readEnv("MICROSOFT_OIDC_ISSUER_URL", ""),
    };
  }

  private getJwks(jwksUri: string) {
    let cached = this.jwksCache.get(jwksUri);
    if (!cached) {
      cached = createRemoteJWKSet(new URL(jwksUri));
      this.jwksCache.set(jwksUri, cached);
    }
    return cached;
  }

  private resolveAllowedRedirectUri(
    requested: string | undefined,
    defaultRedirectUri: string,
  ): string {
    if (!requested) return defaultRedirectUri;
    try {
      const reqUrl = new URL(requested);
      const defUrl = new URL(defaultRedirectUri);
      if (reqUrl.origin !== defUrl.origin || reqUrl.pathname !== defUrl.pathname) {
        throw new BadRequestException("Invalid OAuth redirectUri");
      }
      return reqUrl.toString();
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException("Invalid OAuth redirectUri");
    }
  }

  getAuthorizationUrl(providerParam: string, query: OAuthAuthorizeQueryDto) {
    const provider = this.normalizeProvider(providerParam);
    const cfg = this.getProviderConfig(provider);
    if (!cfg.clientSecret && !query.codeChallenge) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        error: "Service Unavailable",
        code: "OAUTH_PROVIDER_NOT_CONFIGURED",
        message: `${provider === "GOOGLE" ? "Google" : "Microsoft"} sign-in is not configured in this environment`,
      });
    }
    const redirectUri = this.resolveAllowedRedirectUri(query.redirectUri, cfg.redirectUri);
    const nonce = randomBytes(16).toString("hex");

    const state = this.jwtService.sign(
      {
        purpose: "oauth_state",
        provider,
        redirectUri,
        roleHint: query.roleHint,
        returnUrl: query.returnUrl,
        rememberMe: Boolean(query.rememberMe),
        nonce,
      },
      { expiresIn: STATE_TTL_SECONDS },
    );

    const url = new URL(cfg.authUrl);
    url.searchParams.set("client_id", cfg.clientId);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", state);
    url.searchParams.set("nonce", nonce);
    if (provider === "GOOGLE") {
      url.searchParams.set("prompt", "select_account");
    } else {
      url.searchParams.set("response_mode", "query");
    }
    if (query.codeChallenge) {
      url.searchParams.set("code_challenge", query.codeChallenge);
      url.searchParams.set("code_challenge_method", "S256");
    }

    return {
      provider,
      authorizationUrl: url.toString(),
      state,
      redirectUri,
    };
  }

  private verifyStateToken(
    stateToken: string | undefined,
    expectedProvider: OAuthProviderName,
  ): {
    roleHint?: "STUDENT" | "LECTURER";
    rememberMe?: boolean;
    redirectUri?: string;
    nonce?: string;
  } {
    if (!stateToken) return {};
    try {
      const decoded = this.jwtService.verify(stateToken) as Record<string, any>;
      if (decoded?.purpose !== "oauth_state" || decoded?.provider !== expectedProvider) {
        throw new BadRequestException("Invalid OAuth state parameter");
      }
      return {
        roleHint: decoded.roleHint,
        rememberMe: Boolean(decoded.rememberMe),
        redirectUri: decoded.redirectUri,
        nonce: typeof decoded.nonce === "string" ? decoded.nonce : undefined,
      };
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException("Invalid or expired OAuth state parameter");
    }
  }

  private async exchangeAuthorizationCodeForIdToken(
    provider: OAuthProviderName,
    code: string,
    redirectUri: string,
    codeVerifier?: string,
  ): Promise<string> {
    const cfg = this.getProviderConfig(provider);
    if (!cfg.clientSecret && !codeVerifier) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        error: "Service Unavailable",
        code: "OAUTH_PROVIDER_NOT_CONFIGURED",
        message: `${provider === "GOOGLE" ? "Google" : "Microsoft"} sign-in is not configured in this environment`,
      });
    }
    const body = new URLSearchParams({
      client_id: cfg.clientId,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    });
    if (cfg.clientSecret) {
      body.set("client_secret", cfg.clientSecret);
    }
    if (codeVerifier) {
      body.set("code_verifier", codeVerifier);
    }

    let res: Response;
    try {
      res = await fetch(cfg.tokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
    } catch (err) {
      this.logger.warn(`OAuth token endpoint unreachable for ${provider}: ${String(err)}`);
      throw new BadGatewayException("OAuth provider token endpoint is unreachable");
    }

    if (!res.ok) {
      throw new UnauthorizedException("Invalid or expired OAuth authorization code");
    }

    let tokenPayload: { id_token?: string };
    try {
      tokenPayload = (await res.json()) as { id_token?: string };
    } catch {
      throw new BadGatewayException("Invalid response from OAuth provider token endpoint");
    }
    if (!tokenPayload?.id_token || typeof tokenPayload.id_token !== "string") {
      throw new UnauthorizedException("OAuth provider did not return a valid ID token");
    }
    return tokenPayload.id_token;
  }

  async verifyProviderIdToken(
    provider: OAuthProviderName,
    idToken: string,
    expectedNonce?: string,
  ): Promise<VerifiedOidcIdentity> {
    const cfg = this.getProviderConfig(provider);

    if (provider === "GOOGLE") {
      if (cfg.jwksUri) {
        try {
          const jwks = this.getJwks(cfg.jwksUri);
          const { payload } = await jwtVerify(idToken, jwks, {
            audience: cfg.clientId,
            issuer: cfg.issuerOverride
              ? [cfg.issuerOverride]
              : ["https://accounts.google.com", "accounts.google.com"],
          });
          if (expectedNonce && payload.nonce !== expectedNonce) {
            throw new UnauthorizedException("Google ID token nonce mismatch");
          }
          if (payload.email_verified !== true) {
            throw new UnauthorizedException("Google account email is not verified");
          }
          const sub = typeof payload.sub === "string" ? payload.sub.trim() : "";
          const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
          if (!sub || !email || !email.includes("@")) {
            throw new UnauthorizedException("Google ID token missing subject or email");
          }
          const fullName =
            (typeof payload.name === "string" && payload.name.trim()) ||
            email.split("@")[0];
          return { provider: "GOOGLE", providerSubject: sub, email, fullName };
        } catch (err) {
          if (err instanceof UnauthorizedException) throw err;
          throw new UnauthorizedException("Invalid Google ID token");
        }
      }

      try {
        const oauthClient = new OAuth2Client(cfg.clientId);
        const ticket = await oauthClient.verifyIdToken({
          idToken,
          audience: cfg.clientId,
        });
        const payload = ticket.getPayload();
        if (!payload) {
          throw new UnauthorizedException("Empty Google ID token payload");
        }
        if (expectedNonce && payload.nonce !== expectedNonce) {
          throw new UnauthorizedException("Google ID token nonce mismatch");
        }
        if (payload.email_verified !== true) {
          throw new UnauthorizedException("Google account email is not verified");
        }
        const sub = (payload.sub || "").trim();
        const email = (payload.email || "").trim().toLowerCase();
        if (!sub || !email || !email.includes("@")) {
          throw new UnauthorizedException("Google ID token missing subject or email");
        }
        const fullName = (payload.name || "").trim() || email.split("@")[0];
        return { provider: "GOOGLE", providerSubject: sub, email, fullName };
      } catch (err) {
        if (err instanceof UnauthorizedException) throw err;
        throw new UnauthorizedException("Invalid Google ID token");
      }
    }

    // MICROSOFT Entra v2.0 ('common' supports both organizational & personal MSA tenants per OPT-D A3)
    try {
      const jwks = this.getJwks(cfg.jwksUri);
      const { payload } = await jwtVerify(idToken, jwks, {
        audience: cfg.clientId,
        ...(cfg.issuerOverride ? { issuer: cfg.issuerOverride } : {}),
      });

      if (!cfg.issuerOverride) {
        const iss = typeof payload.iss === "string" ? payload.iss : "";
        const tid = typeof payload.tid === "string" ? payload.tid : "";
        const validCommonIssuer =
          Boolean(tid) &&
          /^https:\/\/login\.microsoftonline\.com\/[0-9a-fA-F-]{36}\/v2\.0$/.test(iss) &&
          iss.toLowerCase() === `https://login.microsoftonline.com/${tid.toLowerCase()}/v2.0`;
        if (!validCommonIssuer) {
          throw new UnauthorizedException("Invalid Microsoft Entra v2.0 token issuer");
        }
      }

      if (expectedNonce && payload.nonce !== expectedNonce) {
        throw new UnauthorizedException("Microsoft ID token nonce mismatch");
      }
      if (payload.email_verified === false) {
        throw new UnauthorizedException("Microsoft account email is not verified");
      }

      const sub = typeof payload.sub === "string" ? payload.sub.trim() : "";
      const rawEmail =
        (typeof payload.email === "string" && payload.email.trim()) ||
        (typeof payload.preferred_username === "string" &&
        payload.preferred_username.includes("@")
          ? payload.preferred_username.trim()
          : "");
      const email = rawEmail.toLowerCase();

      if (!sub || !email || !email.includes("@")) {
        throw new UnauthorizedException("Microsoft ID token missing subject or email");
      }
      const fullName =
        (typeof payload.name === "string" && payload.name.trim()) ||
        email.split("@")[0];

      return { provider: "MICROSOFT", providerSubject: sub, email, fullName };
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException("Invalid Microsoft ID token");
    }
  }

  async exchange(
    providerParam: string,
    dto: OAuthExchangeDto,
    meta?: SessionClientMeta,
  ): Promise<OAuthExchangeResult> {
    const provider = this.normalizeProvider(providerParam);
    const cfg = this.getProviderConfig(provider);

    if (!dto.idToken && !dto.code) {
      throw new BadRequestException("Either code or idToken is required");
    }
    if (!dto.state || !dto.state.trim()) {
      throw new BadRequestException("Missing OAuth state parameter");
    }

    const stateData = this.verifyStateToken(dto.state, provider);
    if (!stateData.nonce) {
      throw new BadRequestException("Invalid OAuth state parameter: missing nonce");
    }

    if (dto.redirectUri && stateData.redirectUri) {
      const normalizedDtoUri = this.resolveAllowedRedirectUri(dto.redirectUri, cfg.redirectUri);
      const normalizedStateUri = this.resolveAllowedRedirectUri(
        stateData.redirectUri,
        cfg.redirectUri,
      );
      if (normalizedDtoUri !== normalizedStateUri) {
        throw new BadRequestException("OAuth redirectUri does not match state");
      }
    }

    const rememberMe = dto.rememberMe ?? stateData.rememberMe ?? false;
    const redirectUri = this.resolveAllowedRedirectUri(
      dto.redirectUri ?? stateData.redirectUri,
      cfg.redirectUri,
    );

    let idToken = dto.idToken;
    if (!idToken) {
      idToken = await this.exchangeAuthorizationCodeForIdToken(
        provider,
        dto.code!,
        redirectUri,
        dto.codeVerifier,
      );
    }

    const identity = await this.verifyProviderIdToken(
      provider,
      idToken,
      stateData.nonce,
    );

    // 1. Check if (provider, provider_subject) is already linked
    const linkedRes = await this.db.query<UserAuthRow>(
      `SELECT u.id, u.email, u.full_name, u.role, u.is_active,
              u.student_code, u.department, u.lecturer_verification_status
         FROM user_oauth_accounts oa
         JOIN users u ON u.id = oa.user_id
        WHERE oa.provider = $1 AND oa.provider_subject = $2 AND u.demo_login IS NULL`,
      [provider, identity.providerSubject],
    );

    if (linkedRes.rows.length > 0) {
      const user = linkedRes.rows[0];
      if (user.role === "ADMIN") {
        throw new ForbiddenException("Administrator accounts must sign in at /admin/login");
      }
      if (user.is_active === false) {
        await this.audit?.record({
          type: "LOGIN_FAILED",
          outcome: "WARNING",
          actorId: user.id,
          meta: { reason: "ACCOUNT_LOCKED" },
        });
        throw new UnauthorizedException("Invalid email or password");
      }

      await this.audit?.record({
        type: "LOGIN_SUCCEEDED",
        outcome: "SUCCESS",
        actorId: user.id,
      });
      const authResponse = await this.authService.issueSessionForUser(user, {
        rememberMe,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      return { outcome: "AUTHENTICATED", ...authResponse };
    }

    // 2. Check if an account with the same email already exists (A4 Anti-Hijacking: NEVER auto-merge!)
    const existingRes = await this.db.query<UserAuthRow>(
      `SELECT id, email, password_hash, full_name, role, is_active
         FROM users
        WHERE email = $1 AND demo_login IS NULL`,
      [identity.email],
    );

    if (existingRes.rows.length > 0) {
      const existingUser = existingRes.rows[0];
      if (existingUser.role === "ADMIN") {
        throw new ForbiddenException(
          "Administrator accounts cannot be linked to external OAuth providers",
        );
      }
      if (existingUser.is_active === false) {
        await this.audit?.record({
          type: "LOGIN_FAILED",
          outcome: "WARNING",
          actorId: existingUser.id,
          meta: { reason: "ACCOUNT_LOCKED" },
        });
        throw new UnauthorizedException("Invalid email or password");
      }

      const conflictingProviderLink = await this.db.query(
        `SELECT id FROM user_oauth_accounts WHERE user_id = $1 AND provider = $2`,
        [existingUser.id, provider],
      );
      if (conflictingProviderLink.rows.length > 0) {
        throw new ConflictException(
          "This account is already linked to a different identity for this provider",
        );
      }

      const rawTicket = randomBytes(32).toString("hex");
      const ticketHash = sha256Hex(rawTicket);
      await this.db.query(
        `INSERT INTO oauth_link_verifications (
           id, user_id, provider, provider_subject, provider_email, ticket_hash, expires_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, NOW() + ($7::int * INTERVAL '1 minute'))`,
        [
          randomUUID(),
          existingUser.id,
          provider,
          identity.providerSubject,
          identity.email,
          ticketHash,
          LINK_TICKET_TTL_MINUTES,
        ],
      );

      const hasPassword = Boolean(existingUser.password_hash);
      return {
        outcome: "LINK_VERIFICATION_REQUIRED",
        linkTicket: rawTicket,
        maskedEmail: maskEmailAddress(existingUser.email),
        provider,
        hasPassword,
        methods: hasPassword ? ["PASSWORD", "EMAIL"] : ["EMAIL"],
      };
    }

    // 3. Brand-new user -> require explicit role selection (A2)
    const onboardingToken = this.jwtService.sign(
      {
        purpose: "oauth_onboarding",
        provider,
        sub: identity.providerSubject,
        email: identity.email,
        fullName: identity.fullName,
      },
      { expiresIn: ONBOARDING_TTL_SECONDS },
    );

    return {
      outcome: "ONBOARDING_REQUIRED",
      onboardingToken,
      provider,
      ...(stateData.roleHint ? { roleHint: stateData.roleHint } : {}),
      profile: {
        email: identity.email,
        fullName: identity.fullName,
      },
    };
  }

  async completeOnboarding(
    dto: OAuthCompleteOnboardingDto,
    meta?: SessionClientMeta,
  ): Promise<{ outcome: "AUTHENTICATED" } & AuthResponse> {
    let claims: {
      purpose?: string;
      provider?: OAuthProviderName;
      sub?: string;
      email?: string;
      fullName?: string;
    };
    try {
      claims = this.jwtService.verify(dto.onboardingToken) as any;
    } catch {
      throw new BadRequestException({
        statusCode: 400,
        error: "Bad Request",
        code: "TOKEN_EXPIRED_OR_USED",
        message: "OAuth onboarding session expired; please sign in again",
      });
    }

    if (
      claims?.purpose !== "oauth_onboarding" ||
      (claims.provider !== "GOOGLE" && claims.provider !== "MICROSOFT") ||
      !claims.sub ||
      !claims.email
    ) {
      throw new BadRequestException("Invalid OAuth onboarding token");
    }

    const studentCode = registrationStudentCode(dto.role, dto.studentCode);
    const department = dto.department?.trim() || null;
    if (dto.role === "LECTURER" && !department) {
      throw new BadRequestException("Department is required for LECTURER accounts");
    }

    const verificationStatus: LecturerVerificationStatus =
      dto.role === "LECTURER" ? "PENDING" : "NOT_APPLICABLE";

    const executeOnboarding = async (queryable: { query: DatabaseService["query"] }) => {
      await ensureStudentCodeAvailable(queryable, studentCode);
      const existingEmail = await queryable.query("SELECT id FROM users WHERE email = $1", [
        claims.email!.toLowerCase(),
      ]);
      if (existingEmail.rows.length > 0) {
        throw new ConflictException(
          "An account with this email already exists; please verify ownership to link",
        );
      }

      const userId = randomUUID();
      const inserted = await queryable.query<UserAuthRow>(
        `INSERT INTO users (
           id, email, password_hash, full_name, role,
           student_code, department, lecturer_verification_status
         )
         VALUES ($1, $2, NULL, $3, $4, $5, $6, $7)
         RETURNING id, email, full_name, role, student_code, department, lecturer_verification_status`,
        [
          userId,
          claims.email!.toLowerCase(),
          dto.fullName.trim(),
          dto.role,
          studentCode,
          department,
          verificationStatus,
        ],
      );

      await queryable.query(
        `INSERT INTO user_oauth_accounts (id, user_id, provider, provider_subject, provider_email)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          randomUUID(),
          userId,
          claims.provider,
          claims.sub,
          claims.email!.toLowerCase(),
        ],
      );

      const authResponse = await this.authService.issueSessionForUser(
        inserted.rows[0],
        {
          rememberMe: Boolean(dto.rememberMe),
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        },
        queryable,
      );
      return { outcome: "AUTHENTICATED" as const, ...authResponse };
    };

    if (typeof (this.db as any).getClient === "function") {
      const client = await this.db.getClient();
      try {
        await client.query("BEGIN");
        const out = await executeOnboarding(client as any);
        await client.query("COMMIT");
        await this.audit?.record({
          type: "LOGIN_SUCCEEDED",
          outcome: "SUCCESS",
          actorId: out.user.id,
        });
        return out;
      } catch (err: any) {
        await Promise.resolve(client.query("ROLLBACK")).catch(() => undefined);
        if (err?.code === "23505") {
          throw new ConflictException("OAuth account or email is already registered");
        }
        throw err;
      } finally {
        client.release();
      }
    }

    return executeOnboarding(this.db);
  }

  private async assertAndLinkOAuthAccount(
    queryable: { query: DatabaseService["query"] },
    userId: string,
    provider: OAuthProviderName,
    providerSubject: string,
    providerEmail: string,
  ): Promise<void> {
    const existingRes = await queryable.query<{
      user_id: string;
      provider_subject: string;
    }>(
      `SELECT user_id, provider_subject
         FROM user_oauth_accounts
        WHERE (user_id = $1 AND provider = $2)
           OR (provider = $2 AND provider_subject = $3)
        FOR UPDATE`,
      [userId, provider, providerSubject],
    );

    let alreadyLinked = false;
    for (const existing of existingRes?.rows ?? []) {
      if (existing.provider_subject === providerSubject && existing.user_id !== userId) {
        throw new ConflictException(
          "This OAuth account is already linked to another user",
        );
      }
      if (existing.user_id === userId && existing.provider_subject !== providerSubject) {
        throw new ConflictException(
          "This account is already linked to a different identity for this provider",
        );
      }
      if (existing.user_id === userId && existing.provider_subject === providerSubject) {
        alreadyLinked = true;
      }
    }

    if (!alreadyLinked) {
      await queryable.query(
        `INSERT INTO user_oauth_accounts (id, user_id, provider, provider_subject, provider_email)
         VALUES ($1, $2, $3, $4, $5)`,
        [randomUUID(), userId, provider, providerSubject, providerEmail],
      );
    }
  }

  async verifyLinkWithPassword(
    dto: OAuthVerifyLinkPasswordDto,
    meta?: SessionClientMeta,
  ): Promise<{ outcome: "AUTHENTICATED" } & AuthResponse> {
    const ticketHash = sha256Hex(dto.linkTicket.trim());
    let badPasswordUserId: string | null = null;

    const executeLink = async (queryable: { query: DatabaseService["query"] }) => {
      const verRes = await queryable.query<{
        id: string;
        user_id: string;
        provider: OAuthProviderName;
        provider_subject: string;
        provider_email: string;
      }>(
        `SELECT id, user_id, provider, provider_subject, provider_email
           FROM oauth_link_verifications
          WHERE ticket_hash = $1
            AND consumed_at IS NULL
            AND expires_at > NOW()
          FOR UPDATE`,
        [ticketHash],
      );

      if (verRes.rows.length === 0) {
        throw new BadRequestException({
          statusCode: 400,
          error: "Bad Request",
          code: "TOKEN_EXPIRED_OR_USED",
          message: "Account link verification ticket is invalid, expired, or already used",
        });
      }

      const ver = verRes.rows[0];
      const userRes = await queryable.query<UserAuthRow>(
        `SELECT id, email, password_hash, full_name, role, is_active,
                student_code, department, lecturer_verification_status
           FROM users
          WHERE id = $1 AND demo_login IS NULL
          FOR UPDATE`,
        [ver.user_id],
      );

      if (userRes.rows.length === 0 || userRes.rows[0].is_active === false) {
        throw new UnauthorizedException("Invalid email or password");
      }

      const user = userRes.rows[0];
      if (user.role === "ADMIN") {
        throw new ForbiddenException(
          "Administrator accounts cannot sign in or link via external OAuth providers",
        );
      }
      if (!user.password_hash) {
        throw new BadRequestException(
          "This account has no password set; please verify ownership via email link",
        );
      }

      const match = await bcrypt.compare(dto.password, user.password_hash);
      if (!match) {
        badPasswordUserId = user.id;
        throw new UnauthorizedException("Invalid email or password");
      }

      await this.assertAndLinkOAuthAccount(
        queryable,
        user.id,
        ver.provider,
        ver.provider_subject,
        ver.provider_email,
      );
      await queryable.query(
        `UPDATE oauth_link_verifications SET consumed_at = NOW() WHERE id = $1`,
        [ver.id],
      );

      const authResponse = await this.authService.issueSessionForUser(
        user,
        {
          rememberMe: Boolean(dto.rememberMe),
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        },
        queryable,
      );
      return { outcome: "AUTHENTICATED" as const, ...authResponse };
    };

    if (typeof (this.db as any).getClient === "function") {
      const client = await this.db.getClient();
      try {
        await client.query("BEGIN");
        const out = await executeLink(client as any);
        await client.query("COMMIT");
        await this.audit?.record({
          type: "LOGIN_SUCCEEDED",
          outcome: "SUCCESS",
          actorId: out.user.id,
        });
        return out;
      } catch (err: any) {
        await Promise.resolve(client.query("ROLLBACK")).catch(() => undefined);
        if (badPasswordUserId) {
          await this.audit?.record({
            type: "LOGIN_FAILED",
            outcome: "WARNING",
            actorId: badPasswordUserId,
            meta: { reason: "BAD_PASSWORD" },
          });
        }
        if (err?.code === "23505") {
          throw new ConflictException(
            "OAuth account or provider is already linked to a different identity",
          );
        }
        throw err;
      } finally {
        client.release();
      }
    }

    try {
      return await executeLink(this.db);
    } catch (err: any) {
      if (badPasswordUserId) {
        await this.audit?.record({
          type: "LOGIN_FAILED",
          outcome: "WARNING",
          actorId: badPasswordUserId,
          meta: { reason: "BAD_PASSWORD" },
        });
      }
      if (err?.code === "23505") {
        throw new ConflictException(
          "OAuth account or provider is already linked to a different identity",
        );
      }
      throw err;
    }
  }

  async requestLinkVerificationEmail(
    dto: OAuthRequestLinkEmailDto,
  ): Promise<{ sent: boolean; maskedEmail: string }> {
    const ticketHash = sha256Hex(dto.linkTicket.trim());
    const verRes = await this.db.query<{
      id: string;
      user_id: string;
      provider: OAuthProviderName;
      email: string;
      full_name: string;
      role: string;
      is_active: boolean;
      preferred_language: string;
    }>(
      `SELECT v.id, v.user_id, v.provider, u.email, u.full_name, u.role, u.is_active, u.preferred_language
         FROM oauth_link_verifications v
         JOIN users u ON u.id = v.user_id
        WHERE v.ticket_hash = $1
          AND u.demo_login IS NULL
          AND v.consumed_at IS NULL
          AND v.expires_at > NOW()`,
      [ticketHash],
    );

    if (verRes.rows.length === 0 || verRes.rows[0].is_active === false) {
      throw new BadRequestException({
        statusCode: 400,
        error: "Bad Request",
        code: "TOKEN_EXPIRED_OR_USED",
        message: "Account link verification ticket is invalid, expired, or already used",
      });
    }

    const ver = verRes.rows[0];
    if (ver.role === "ADMIN") {
      throw new ForbiddenException(
        "Administrator accounts cannot sign in or link via external OAuth providers",
      );
    }
    const rawEmailToken = randomBytes(32).toString("hex");
    const emailTokenHash = sha256Hex(rawEmailToken);

    await this.db.query(
      `UPDATE oauth_link_verifications
          SET email_token_hash = $2,
              expires_at = NOW() + ($3::int * INTERVAL '1 minute')
        WHERE id = $1`,
      [ver.id, emailTokenHash, LINK_TICKET_TTL_MINUTES],
    );

    const locale = dto.locale ?? (ver.preferred_language === "en" ? "en" : "vi");
    await this.mail?.sendOAuthLinkVerificationEmail({
      to: ver.email,
      fullName: ver.full_name,
      provider: ver.provider,
      rawEmailToken,
      locale,
      expiresMinutes: LINK_TICKET_TTL_MINUTES,
    });

    return {
      sent: true,
      maskedEmail: maskEmailAddress(ver.email),
    };
  }

  async confirmLinkVerificationEmail(
    dto: OAuthConfirmLinkEmailDto,
    meta?: SessionClientMeta,
  ): Promise<{ outcome: "AUTHENTICATED" } & AuthResponse> {
    const emailTokenHash = sha256Hex(dto.token.trim());

    const executeConfirm = async (queryable: { query: DatabaseService["query"] }) => {
      const consumed = await queryable.query<{
        id: string;
        user_id: string;
        provider: OAuthProviderName;
        provider_subject: string;
        provider_email: string;
      }>(
        `UPDATE oauth_link_verifications
            SET consumed_at = NOW()
          WHERE email_token_hash = $1
            AND consumed_at IS NULL
            AND expires_at > NOW()
        RETURNING id, user_id, provider, provider_subject, provider_email`,
        [emailTokenHash],
      );

      if (consumed.rows.length === 0) {
        throw new BadRequestException({
          statusCode: 400,
          error: "Bad Request",
          code: "TOKEN_EXPIRED_OR_USED",
          message: "Email verification link is invalid, expired, or has already been used",
        });
      }

      const ver = consumed.rows[0];
      const userRes = await queryable.query<UserAuthRow>(
        `SELECT id, email, full_name, role, is_active,
                student_code, department, lecturer_verification_status
           FROM users
          WHERE id = $1 AND demo_login IS NULL
          FOR UPDATE`,
        [ver.user_id],
      );

      if (userRes.rows.length === 0 || userRes.rows[0].is_active === false) {
        throw new UnauthorizedException("Account is unavailable");
      }

      const user = userRes.rows[0];
      if (user.role === "ADMIN") {
        throw new ForbiddenException(
          "Administrator accounts cannot sign in or link via external OAuth providers",
        );
      }
      await this.assertAndLinkOAuthAccount(
        queryable,
        user.id,
        ver.provider,
        ver.provider_subject,
        ver.provider_email,
      );

      const authResponse = await this.authService.issueSessionForUser(
        user,
        {
          rememberMe: Boolean(dto.rememberMe),
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        },
        queryable,
      );
      return { outcome: "AUTHENTICATED" as const, ...authResponse };
    };

    if (typeof (this.db as any).getClient === "function") {
      const client = await this.db.getClient();
      try {
        await client.query("BEGIN");
        const out = await executeConfirm(client as any);
        await client.query("COMMIT");
        await this.audit?.record({
          type: "LOGIN_SUCCEEDED",
          outcome: "SUCCESS",
          actorId: out.user.id,
        });
        return out;
      } catch (err: any) {
        await Promise.resolve(client.query("ROLLBACK")).catch(() => undefined);
        if (err?.code === "23505") {
          throw new ConflictException(
            "OAuth account or provider is already linked to a different identity",
          );
        }
        throw err;
      } finally {
        client.release();
      }
    }

    try {
      return await executeConfirm(this.db);
    } catch (err: any) {
      if (err?.code === "23505") {
        throw new ConflictException(
          "OAuth account or provider is already linked to a different identity",
        );
      }
      throw err;
    }
  }
}
