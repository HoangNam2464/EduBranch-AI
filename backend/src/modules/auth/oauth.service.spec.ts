import * as http from "http";
import { AddressInfo } from "net";
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { createHash } from "crypto";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { OAuthService } from "./oauth.service";
import { AuthService } from "./auth.service";

describe("OAuthService (Spec 021: Google/MS OIDC, Role Onboarding & A4 Anti-Hijacking)", () => {
  let jwksServer: http.Server;
  let jwksUri: string;
  let privateKey: any;
  const kid = "spec021-unit-key-1";
  const savedEnv = { ...process.env };

  beforeAll(async () => {
    const pair = await generateKeyPair("RS256");
    privateKey = pair.privateKey;
    const publicJwk = await exportJWK(pair.publicKey);
    publicJwk.kid = kid;
    publicJwk.alg = "RS256";
    publicJwk.use = "sig";

    jwksServer = http.createServer((req, res) => {
      if (req.url === "/jwks") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ keys: [publicJwk] }));
        return;
      }
      res.writeHead(404);
      res.end();
    });
    await new Promise<void>((resolve) => jwksServer.listen(0, "127.0.0.1", resolve));
    const port = (jwksServer.address() as AddressInfo).port;
    jwksUri = `http://127.0.0.1:${port}/jwks`;
  });

  afterAll(async () => {
    process.env = savedEnv;
    await new Promise<void>((resolve) => jwksServer.close(() => resolve()));
  });

  function buildSut() {
    const db = { query: jest.fn() };
    const jwt = new JwtService({ secret: "spec021-unit-jwt-secret-minimum-32-chars" });
    const mail = {
      sendOAuthLinkVerificationEmail: jest
        .fn()
        .mockResolvedValue({ verifyUrl: "http://localhost:5173/auth/oauth/callback?linkToken=x", messageId: "m1" }),
    };
    const audit = { record: jest.fn().mockResolvedValue(undefined) };
    const authService = new AuthService(db as any, jwt, audit as any, mail as any);
    const oauth = new OAuthService(
      db as any,
      jwt,
      authService,
      undefined,
      mail as any,
      audit as any,
    );
    return { db, jwt, mail, audit, authService, oauth };
  }

  beforeEach(() => {
    process.env = {
      ...savedEnv,
      FRONTEND_URL: "http://localhost:5173",
      GOOGLE_CLIENT_ID: "google-test-client-id",
      GOOGLE_CLIENT_SECRET: "google-test-secret",
      GOOGLE_OIDC_JWKS_URI: jwksUri,
      MICROSOFT_CLIENT_ID: "ms-test-client-id",
      MICROSOFT_CLIENT_SECRET: "ms-test-secret",
      MICROSOFT_TENANT_ID: "common",
      MICROSOFT_OIDC_JWKS_URI: jwksUri,
    };
  });

  async function signIdToken(claims: Record<string, unknown>, issuer: string, audience: string) {
    return new SignJWT(claims)
      .setProtectedHeader({ alg: "RS256", kid })
      .setIssuer(issuer)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);
  }

  it("returns 503 OAUTH_PROVIDER_NOT_CONFIGURED when client ID is absent", () => {
    delete process.env.GOOGLE_CLIENT_ID;
    const { oauth } = buildSut();
    const err = (() => {
      try {
        oauth.getAuthorizationUrl("google", {});
      } catch (e) {
        return e;
      }
    })() as any;
    expect(err).toBeInstanceOf(ServiceUnavailableException);
    expect(err.getResponse()).toMatchObject({ code: "OAUTH_PROVIDER_NOT_CONFIGURED" });
  });

  it("verifies Microsoft 'common' tenant tokens for both personal MSA and organizational tenants, rejecting tid/iss mismatch", async () => {
    const { oauth } = buildSut();

    // Personal Microsoft account tenant UUID
    const msaTid = "9188040d-6c67-4c5b-b112-36a304b66dad";
    const personalToken = await signIdToken(
      {
        sub: "ms-personal-sub-1",
        tid: msaTid,
        preferred_username: "learner.personal@outlook.com",
        name: "Personal Learner",
      },
      `https://login.microsoftonline.com/${msaTid}/v2.0`,
      "ms-test-client-id",
    );
    const verifiedPersonal = await oauth.verifyProviderIdToken("MICROSOFT", personalToken);
    expect(verifiedPersonal).toEqual({
      provider: "MICROSOFT",
      providerSubject: "ms-personal-sub-1",
      email: "learner.personal@outlook.com",
      fullName: "Personal Learner",
    });

    // Spoofed tid != iss -> 401 UnauthorizedException
    const spoofedToken = await signIdToken(
      {
        sub: "ms-spoof",
        tid: "11111111-1111-1111-1111-111111111111",
        email: "victim@uni.edu",
      },
      `https://login.microsoftonline.com/${msaTid}/v2.0`,
      "ms-test-client-id",
    );
    await expect(oauth.verifyProviderIdToken("MICROSOFT", spoofedToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it("handles ONBOARDING_REQUIRED (A2) for new Google users and sets LECTURER as PENDING", async () => {
    const { db, oauth } = buildSut();
    const authInit = oauth.getAuthorizationUrl("google", {});
    const nonce = new URL(authInit.authorizationUrl).searchParams.get("nonce")!;
    const idToken = await signIdToken(
      {
        sub: "google-sub-new",
        email: "new.lecturer@gmail.com",
        email_verified: true,
        name: "TS. Le Minh",
        nonce,
      },
      "https://accounts.google.com",
      "google-test-client-id",
    );

    db.query
      .mockResolvedValueOnce({ rows: [] }) // user_oauth_accounts check
      .mockResolvedValueOnce({ rows: [] }); // users email check

    const step1 = await oauth.exchange("google", { idToken, state: authInit.state });
    expect(step1.outcome).toBe("ONBOARDING_REQUIRED");
    if (step1.outcome !== "ONBOARDING_REQUIRED") throw new Error("unexpected");

    db.query
      .mockResolvedValueOnce({ rows: [] }) // recheck email
      .mockResolvedValueOnce({
        rows: [
          {
            id: "lec-oauth-1",
            email: "new.lecturer@gmail.com",
            full_name: "TS. Le Minh",
            role: "LECTURER",
            student_code: null,
            department: "law",
            lecturer_verification_status: "PENDING",
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] }) // insert user_oauth_accounts
      .mockResolvedValueOnce({ rows: [] }); // insert auth_sessions

    const completed = await oauth.completeOnboarding({
      onboardingToken: step1.onboardingToken,
      role: "LECTURER",
      fullName: "TS. Le Minh",
      department: "law",
      rememberMe: true,
    });
    expect(completed.outcome).toBe("AUTHENTICATED");
    expect(completed.expiresIn).toBe(2592000);
    expect(completed.user.lecturerVerificationStatus).toBe("PENDING");
    expect(completed.user.department).toBe("law");
  });

  it("blocks auto-merge on email collision with LINK_VERIFICATION_REQUIRED (A4) and verifies via password or single-use email link", async () => {
    const { db, mail, oauth } = buildSut();
    const passwordHash = await bcrypt.hash("ExistingSecret123!", 4);
    const authInit = oauth.getAuthorizationUrl("google", {});
    const nonce = new URL(authInit.authorizationUrl).searchParams.get("nonce")!;
    const idToken = await signIdToken(
      {
        sub: "google-collide-99",
        email: "sv@vku.udn.vn",
        email_verified: true,
        name: "Sinh Vien VKU",
        nonce,
      },
      "https://accounts.google.com",
      "google-test-client-id",
    );

    db.query
      .mockResolvedValueOnce({ rows: [] }) // no linked oauth row
      .mockResolvedValueOnce({
        rows: [
          {
            id: "existing-u1",
            email: "sv@vku.udn.vn",
            password_hash: passwordHash,
            full_name: "Sinh Vien VKU",
            role: "STUDENT",
            is_active: true,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] }) // no conflicting GOOGLE link
      .mockResolvedValueOnce({ rows: [] }); // insert oauth_link_verifications

    const collision = await oauth.exchange("google", { idToken, state: authInit.state });
    expect(collision).toMatchObject({
      outcome: "LINK_VERIFICATION_REQUIRED",
      provider: "GOOGLE",
      hasPassword: true,
      methods: ["PASSWORD", "EMAIL"],
    });
    if (collision.outcome !== "LINK_VERIFICATION_REQUIRED") throw new Error("unexpected");

    const ticketHash = createHash("sha256").update(collision.linkTicket).digest("hex");

    // Wrong password -> 401 UnauthorizedException
    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: "ver-1",
            user_id: "existing-u1",
            provider: "GOOGLE",
            provider_subject: "google-collide-99",
            provider_email: "sv@vku.udn.vn",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "existing-u1",
            email: "sv@vku.udn.vn",
            password_hash: passwordHash,
            full_name: "Sinh Vien VKU",
            role: "STUDENT",
            is_active: true,
          },
        ],
      });

    await expect(
      oauth.verifyLinkWithPassword({
        linkTicket: collision.linkTicket,
        password: "WrongPassword!",
      }),
    ).rejects.toThrow(UnauthorizedException);

    // Email link verification path
    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: "ver-1",
            user_id: "existing-u1",
            provider: "GOOGLE",
            email: "sv@vku.udn.vn",
            full_name: "Sinh Vien VKU",
            is_active: true,
            preferred_language: "vi",
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] }); // store email_token_hash

    await oauth.requestLinkVerificationEmail({ linkTicket: collision.linkTicket });
    expect(mail.sendOAuthLinkVerificationEmail).toHaveBeenCalledTimes(1);
    const rawEmailToken = mail.sendOAuthLinkVerificationEmail.mock.calls[0][0].rawEmailToken;

    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: "ver-1",
            user_id: "existing-u1",
            provider: "GOOGLE",
            provider_subject: "google-collide-99",
            provider_email: "sv@vku.udn.vn",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "existing-u1",
            email: "sv@vku.udn.vn",
            full_name: "Sinh Vien VKU",
            role: "STUDENT",
            is_active: true,
            student_code: "22IT999",
            department: null,
            lecturer_verification_status: "NOT_APPLICABLE",
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] }) // assertAndLinkOAuthAccount existing links check
      .mockResolvedValueOnce({ rows: [] }) // insert user_oauth_accounts
      .mockResolvedValueOnce({ rows: [] }); // insert auth_sessions

    const confirmed = await oauth.confirmLinkVerificationEmail({
      token: rawEmailToken,
      rememberMe: false,
    });
    expect(confirmed.outcome).toBe("AUTHENTICATED");
    expect(confirmed.user.id).toBe("existing-u1");
    expect(ticketHash).toHaveLength(64);

    // Replay of consumed email token -> 400 TOKEN_EXPIRED_OR_USED
    db.query.mockResolvedValueOnce({ rows: [] });
    await expect(
      oauth.confirmLinkVerificationEmail({ token: rawEmailToken }),
    ).rejects.toThrow(BadRequestException);
  });

  it("enforces signed state on authorization-code exchange and rejects missing or mismatched OIDC nonce (F-QG2-02)", async () => {
    const { oauth } = buildSut();

    // Missing state on code exchange -> 400 BadRequestException (Login CSRF defense)
    await expect(
      oauth.exchange("google", {
        code: "auth-code-without-state",
        redirectUri: "http://localhost:5173/auth/oauth/callback",
      }),
    ).rejects.toThrow(BadRequestException);

    // Mismatched redirectUri vs signed state -> 400 BadRequestException
    const authInit = oauth.getAuthorizationUrl("google", {
      redirectUri: "http://localhost:5173/auth/oauth/callback",
    });
    await expect(
      oauth.exchange("google", {
        code: "auth-code-with-state",
        state: authInit.state,
        redirectUri: "http://evil.example.com/auth/oauth/callback",
      }),
    ).rejects.toThrow(BadRequestException);

    // ID token omitting nonce when expectedNonce is present -> 401 UnauthorizedException (Google & Microsoft)
    const googleNoNonce = await signIdToken(
      {
        sub: "g-sub-nonce",
        email: "nonce@uni.edu",
        email_verified: true,
      },
      "https://accounts.google.com",
      "google-test-client-id",
    );
    await expect(
      oauth.verifyProviderIdToken("GOOGLE", googleNoNonce, "expected-nonce-123"),
    ).rejects.toThrow(UnauthorizedException);

    const msaTid = "9188040d-6c67-4c5b-b112-36a304b66dad";
    const msNoNonce = await signIdToken(
      {
        sub: "ms-sub-nonce",
        tid: msaTid,
        preferred_username: "nonce@outlook.com",
      },
      `https://login.microsoftonline.com/${msaTid}/v2.0`,
      "ms-test-client-id",
    );
    await expect(
      oauth.verifyProviderIdToken("MICROSOFT", msNoNonce, "expected-nonce-123"),
    ).rejects.toThrow(UnauthorizedException);

    // Matching nonce succeeds
    const googleWithNonce = await signIdToken(
      {
        sub: "g-sub-nonce",
        email: "nonce@uni.edu",
        email_verified: true,
        nonce: "expected-nonce-123",
      },
      "https://accounts.google.com",
      "google-test-client-id",
    );
    await expect(
      oauth.verifyProviderIdToken("GOOGLE", googleWithNonce, "expected-nonce-123"),
    ).resolves.toMatchObject({ providerSubject: "g-sub-nonce" });
  });

  it("rejects conflicting OAuth provider/subject links and PG 23505 collisions with 409 ConflictException (F-QG2-04)", async () => {
    const { db, oauth } = buildSut();
    const passwordHash = await bcrypt.hash("OwnerSecret123!", 4);

    // 1. Same (user_id, provider) already linked to a DIFFERENT provider_subject -> 409 ConflictException
    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: "ver-conflict-1",
            user_id: "u-owner",
            provider: "GOOGLE",
            provider_subject: "sub-new-B",
            provider_email: "owner@vku.udn.vn",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "u-owner",
            email: "owner@vku.udn.vn",
            password_hash: passwordHash,
            full_name: "Owner",
            role: "STUDENT",
            is_active: true,
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [{ user_id: "u-owner", provider_subject: "sub-existing-A" }],
      });

    await expect(
      oauth.verifyLinkWithPassword({
        linkTicket: "t".repeat(64),
        password: "OwnerSecret123!",
      }),
    ).rejects.toThrow(ConflictException);

    // 2. Same (provider, provider_subject) already linked to ANOTHER user_id -> 409 ConflictException
    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: "ver-conflict-2",
            user_id: "u-owner",
            provider: "GOOGLE",
            provider_subject: "sub-claimed-by-other",
            provider_email: "owner@vku.udn.vn",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "u-owner",
            email: "owner@vku.udn.vn",
            full_name: "Owner",
            role: "STUDENT",
            is_active: true,
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [{ user_id: "u-other-account", provider_subject: "sub-claimed-by-other" }],
      });

    await expect(
      oauth.confirmLinkVerificationEmail({ token: "e".repeat(64) }),
    ).rejects.toThrow(ConflictException);

    // 3. Concurrent PG 23505 unique constraint violation -> mapped to 409 ConflictException
    const pgUniqueErr = Object.assign(new Error("duplicate key value violates unique constraint"), {
      code: "23505",
    });
    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: "ver-conflict-3",
            user_id: "u-owner",
            provider: "GOOGLE",
            provider_subject: "sub-race",
            provider_email: "owner@vku.udn.vn",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "u-owner",
            email: "owner@vku.udn.vn",
            full_name: "Owner",
            role: "STUDENT",
            is_active: true,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] })
      .mockRejectedValueOnce(pgUniqueErr);

    await expect(
      oauth.confirmLinkVerificationEmail({ token: "f".repeat(64) }),
    ).rejects.toThrow(ConflictException);
  });

  it("enforces state on idToken exchange, blocks ADMIN across all link endpoints, blocks locked accounts, and structures provider errors (EBA-101 / EBA-105)", async () => {
    // 1. Missing client secret without PKCE -> 503 OAUTH_PROVIDER_NOT_CONFIGURED
    delete process.env.GOOGLE_CLIENT_SECRET;
    const { oauth: unconfiguredSecretOAuth } = buildSut();
    expect(() => unconfiguredSecretOAuth.getAuthorizationUrl("google", {})).toThrow(
      ServiceUnavailableException,
    );
    process.env.GOOGLE_CLIENT_SECRET = "google-test-secret";

    const { db, oauth } = buildSut();
    const authInit = oauth.getAuthorizationUrl("google", {});
    const nonce = new URL(authInit.authorizationUrl).searchParams.get("nonce")!;
    const validToken = await signIdToken(
      {
        sub: "g-admin-or-lock",
        email: "admin@vku.udn.vn",
        email_verified: true,
        nonce,
      },
      "https://accounts.google.com",
      "google-test-client-id",
    );

    // 2. OAUTH-03: idToken exchange without signed state -> 400 BadRequestException
    await expect(oauth.exchange("google", { idToken: validToken })).rejects.toThrow(
      BadRequestException,
    );

    // Cross-provider state reuse (Google state sent to Microsoft exchange) -> 400 BadRequestException
    await expect(
      oauth.exchange("microsoft", { code: "ms-code", state: authInit.state }),
    ).rejects.toThrow(BadRequestException);

    // Tampered state signature -> 400 BadRequestException
    await expect(
      oauth.exchange("google", { code: "g-code", state: `${authInit.state}tampered` }),
    ).rejects.toThrow(BadRequestException);

    // 3. OAUTH-02: ADMIN blocked across linked sign-in, email collision, verifyLinkWithPassword, requestLinkVerificationEmail, and confirmLinkVerificationEmail
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: "admin-1",
          email: "admin@vku.udn.vn",
          full_name: "System Admin",
          role: "ADMIN",
          is_active: true,
        },
      ],
    });
    await expect(
      oauth.exchange("google", { idToken: validToken, state: authInit.state }),
    ).rejects.toThrow(ForbiddenException);

    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: "ver-admin",
            user_id: "admin-1",
            provider: "GOOGLE",
            provider_subject: "g-admin-sub",
            provider_email: "admin@vku.udn.vn",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "admin-1",
            email: "admin@vku.udn.vn",
            password_hash: await bcrypt.hash("AdminPass123!", 4),
            full_name: "System Admin",
            role: "ADMIN",
            is_active: true,
          },
        ],
      });
    await expect(
      oauth.verifyLinkWithPassword({
        linkTicket: "a".repeat(64),
        password: "AdminPass123!",
      }),
    ).rejects.toThrow(ForbiddenException);

    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: "ver-admin",
          user_id: "admin-1",
          provider: "GOOGLE",
          email: "admin@vku.udn.vn",
          full_name: "System Admin",
          role: "ADMIN",
          is_active: true,
          preferred_language: "vi",
        },
      ],
    });
    await expect(
      oauth.requestLinkVerificationEmail({ linkTicket: "a".repeat(64) }),
    ).rejects.toThrow(ForbiddenException);

    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: "ver-admin",
            user_id: "admin-1",
            provider: "GOOGLE",
            provider_subject: "g-admin-sub",
            provider_email: "admin@vku.udn.vn",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "admin-1",
            email: "admin@vku.udn.vn",
            full_name: "System Admin",
            role: "ADMIN",
            is_active: true,
          },
        ],
      });
    await expect(
      oauth.confirmLinkVerificationEmail({ token: "b".repeat(64) }),
    ).rejects.toThrow(ForbiddenException);

    // 4. Locked user (is_active = false) blocked on linked sign-in
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: "stu-locked",
          email: "locked@vku.udn.vn",
          full_name: "Locked Student",
          role: "STUDENT",
          is_active: false,
        },
      ],
    });
    await expect(
      oauth.exchange("google", { idToken: validToken, state: authInit.state }),
    ).rejects.toThrow(UnauthorizedException);

    // 5. Upstream token endpoint returning malformed non-JSON body -> structured 502 BadGatewayException (no SyntaxError 500 leak)
    const badJsonServer = http.createServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end("<html>Upstream Gateway HTML Error</html>");
    });
    await new Promise<void>((r) => badJsonServer.listen(0, "127.0.0.1", r));
    const badPort = (badJsonServer.address() as AddressInfo).port;
    process.env.GOOGLE_OIDC_TOKEN_URL = `http://127.0.0.1:${badPort}/token`;
    try {
      const { oauth: badJsonOAuth } = buildSut();
      const badState = badJsonOAuth.getAuthorizationUrl("google", {});
      await expect(
        badJsonOAuth.exchange("google", {
          code: "some-code",
          state: badState.state,
          redirectUri: "http://localhost:5173/auth/oauth/callback",
        }),
      ).rejects.toThrow(BadGatewayException);
    } finally {
      await new Promise<void>((r) => badJsonServer.close(() => r()));
    }
  });
});
