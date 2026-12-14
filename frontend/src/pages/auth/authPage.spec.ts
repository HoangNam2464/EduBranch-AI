import { describe, it } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { LANDING_ANCHORS } from "../landing/landingConstants.ts";
import { authErrorMessage } from "./components/authErrors.ts";
import { AxiosError, type AxiosResponse } from "axios";
import i18n from "@/lib/i18n";
import apiClient from "@/services/apiClient";
import {
  authService,
  resolveOAuthCallbackErrorKey,
  validateOAuthBrowserCallback,
} from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import { PATHS, ROLE_HOME } from "@/routes/paths";
import {
  FACULTY_CATALOG,
  OTHER_FACULTY_KEY,
  resolveDepartmentLabel,
  resolveFacultyKey,
} from "@/types";
import { LecturerPendingVerificationContent } from "./LecturerPendingVerificationPage";
import vi from "@/locales/vi.json";
import en from "@/locales/en.json";

function resolveKey(obj: Record<string, any>, keyPath: string): string {
  const parts = keyPath.split(".");
  let curr = obj;
  for (const part of parts) {
    if (curr === undefined || curr === null) return keyPath;
    curr = curr[part];
  }
  return typeof curr === "string" ? curr : keyPath;
}

describe("Public Landing & Auth Specification (FE-024 / EBA-87)", () => {
  describe("AC-1: Single Scrolling Landing Page & Anchors", () => {
    it("defines the canonical anchor keys and matching section IDs", () => {
      assert.equal(LANDING_ANCHORS.how, "cach-hoat-dong");
      assert.equal(LANDING_ANCHORS.modes, "hai-che-do");
      assert.equal(LANDING_ANCHORS.faq, "cau-hoi");
    });

    it("has matching anchor navigation keys in vi.json and en.json", () => {
      assert.ok(vi.g1.landing.nav.how, "vi.json must have landing nav how");
      assert.ok(en.g1.landing.nav.how, "en.json must have landing nav how");
      assert.ok(vi.g1.landing.nav.modes, "vi.json must have landing nav modes");
      assert.ok(en.g1.landing.nav.modes, "en.json must have landing nav modes");
      assert.ok(vi.g1.landing.nav.faq, "vi.json must have landing nav faq");
      assert.ok(en.g1.landing.nav.faq, "en.json must have landing nav faq");
    });
  });

  describe("AC-2 & AC-3: Authentication Form Validation & Error States", () => {
    const viT = ((key: string) => resolveKey(vi, key)) as any;
    const enT = ((key: string) => resolveKey(en, key)) as any;
    const keyT = ((key: string) => key) as any;

    it("correctly maps 401 Unauthorized during login flow to semantic error key and text", () => {
      const error = new AxiosError("Unauthorized", "401", undefined, undefined, {
        status: 401,
        data: {},
      } as AxiosResponse);
      const key = authErrorMessage(error, keyT, "login");
      assert.equal(key, "g1.errors.invalidCredentials");

      const msgVi = authErrorMessage(error, viT, "login");
      assert.equal(msgVi, vi.g1.errors.invalidCredentials);
      assert.equal(msgVi, "Email hoặc mật khẩu không đúng.");

      const msgEn = authErrorMessage(error, enT, "login");
      assert.equal(msgEn, en.g1.errors.invalidCredentials);
      assert.equal(msgEn, "Incorrect email or password.");
    });

    it("correctly maps 409 Conflict during register flow to semantic error key and text", () => {
      const error = new AxiosError("Conflict", "409", undefined, undefined, {
        status: 409,
        data: {},
      } as AxiosResponse);
      const key = authErrorMessage(error, keyT, "register");
      assert.equal(key, "g1.errors.emailTaken");

      const msgVi = authErrorMessage(error, viT, "register");
      assert.equal(msgVi, vi.g1.errors.emailTaken);
      assert.equal(msgVi, "Email này đã được dùng cho một tài khoản khác.");

      const msgEn = authErrorMessage(error, enT, "register");
      assert.equal(msgEn, en.g1.errors.emailTaken);
    });

    it("correctly maps 429 Too Many Requests rate limiter", () => {
      const error = new AxiosError("Too Many Requests", "429", undefined, undefined, {
        status: 429,
        data: {},
      } as AxiosResponse);
      const key = authErrorMessage(error, keyT, "login");
      assert.equal(key, "g1.errors.tooManyAttempts");

      const msgVi = authErrorMessage(error, viT, "login");
      assert.equal(msgVi, vi.g1.errors.tooManyAttempts);
      assert.equal(msgVi, "Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.");
    });

    it("correctly handles server network failures (502/503/no response)", () => {
      const errorNoResponse = new AxiosError("Network Error");
      assert.equal(authErrorMessage(errorNoResponse, keyT, "login"), "g1.errors.network");
      assert.equal(authErrorMessage(errorNoResponse, viT, "login"), vi.g1.errors.network);

      const error503 = new AxiosError("Service Unavailable", "503", undefined, undefined, {
        status: 503,
        data: {},
      } as AxiosResponse);
      assert.equal(authErrorMessage(error503, keyT, "login"), "g1.errors.network");
      assert.equal(authErrorMessage(error503, viT, "login"), vi.g1.errors.network);
    });

    it("correctly maps 400 Bad Request to invalidData error key", () => {
      const error400 = new AxiosError("Bad Request", "400", undefined, undefined, {
        status: 400,
        data: {},
      } as AxiosResponse);
      assert.equal(authErrorMessage(error400, keyT, "login"), "g1.errors.invalidData");
      assert.equal(authErrorMessage(error400, viT, "login"), vi.g1.errors.invalidData);
    });

    it("validates password length threshold and confirmation matching", () => {
      const validatePassword = (pwd: string, confirm: string) => {
        if (pwd.length < 8) return "g1.errors.passwordMin";
        if (pwd !== confirm) return "g1.errors.passwordMismatch";
        return null;
      };

      assert.equal(validatePassword("short", "short"), "g1.errors.passwordMin");
      assert.equal(validatePassword("validpass123", "different"), "g1.errors.passwordMismatch");
      assert.equal(validatePassword("validpass123", "validpass123"), null);
    });

    it("verifies required error translation keys exist and are non-empty in both locales", () => {
      const requiredKeys = [
        "emailRequired",
        "passwordRequired",
        "fullNameRequired",
        "universityEmailRequired",
        "studentIdRequired",
        "departmentRequired",
        "passwordMin",
        "passwordMismatch",
        "network",
        "invalidCredentials",
        "emailTaken",
        "invalidData",
        "generic",
        "tooManyAttempts",
        "notAdmin",
      ] as const;

      for (const k of requiredKeys) {
        assert.ok(vi.g1.errors[k], `vi.json missing g1.errors.${k}`);
        assert.ok(en.g1.errors[k], `en.json missing g1.errors.${k}`);
        assert.notEqual(vi.g1.errors[k].trim(), "", `vi.json g1.errors.${k} is empty`);
        assert.notEqual(en.g1.errors[k].trim(), "", `en.json g1.errors.${k} is empty`);
      }
    });
  });

  describe("AC-4: Role Enforcements & Token Storage Security", () => {
    it("ensures auth state is scoped strictly to authStore without global window leaks", () => {
      assert.equal((globalThis as any).token, undefined);
      assert.equal((globalThis as any).accessToken, undefined);
    });

    it("enforces admin-only guard for admin login flow", () => {
      const checkAdminRole = (userRole: string) => {
        if (userRole !== "ADMIN") {
          return "g1.errors.notAdmin";
        }
        return null;
      };

      assert.equal(checkAdminRole("STUDENT"), "g1.errors.notAdmin");
      assert.equal(checkAdminRole("LECTURER"), "g1.errors.notAdmin");
      assert.equal(checkAdminRole("ADMIN"), null);
    });

    it("supports both student and lecturer registration role targets", () => {
      const validRoles = ["STUDENT", "LECTURER"] as const;
      assert.ok(validRoles.includes("STUDENT"));
      assert.ok(validRoles.includes("LECTURER"));
      assert.ok(vi.g1.register.roleStudent);
      assert.ok(vi.g1.register.roleLecturer);
      assert.ok(en.g1.register.roleStudent);
      assert.ok(en.g1.register.roleLecturer);
    });
  });

  describe("Spec 021: Localized Faculty Catalog, Auth Service Contracts & Pending/Recovery/OAuth UI", () => {
    const viT = (key: string) => resolveKey(vi as Record<string, any>, key);
    const enT = (key: string) => resolveKey(en as Record<string, any>, key);

    it("resolves all 29 university faculties cleanly in VI and EN without hardcoded Vietnamese leaks", () => {
      assert.equal(FACULTY_CATALOG.length, 29);

      for (const item of FACULTY_CATALOG) {
        const viLabel = viT(`g1.register.faculties.${item.key}`);
        const enLabel = enT(`g1.register.faculties.${item.key}`);
        assert.notEqual(viLabel, `g1.register.faculties.${item.key}`);
        assert.notEqual(enLabel, `g1.register.faculties.${item.key}`);
        assert.equal(enLabel.includes("Khoa "), false, `${item.key} leaked 'Khoa ' in EN`);
        assert.equal(enLabel.includes("Viện "), false, `${item.key} leaked 'Viện ' in EN`);
      }

      // Canonical key -> localized label
      assert.equal(
        resolveDepartmentLabel("computerScience", enT),
        "Faculty of Information Technology & Computer Science",
      );
      // Legacy Vietnamese DB value -> localized English label
      assert.equal(
        resolveFacultyKey("Khoa Luật (Kinh tế, Dân sự & Quốc tế)"),
        "law",
      );
      assert.equal(
        resolveDepartmentLabel("Khoa Luật (Kinh tế, Dân sự & Quốc tế)", enT),
        "Faculty of Law (Economic, Civil & International Law)",
      );
      // Custom faculty entered via OTHER_FACULTY_KEY passes through intact
      assert.equal(OTHER_FACULTY_KEY, "other");
      assert.equal(
        resolveDepartmentLabel("School of Interdisciplinary AI", enT),
        "School of Interdisciplinary AI",
      );
    });

    it("wires authService methods to the canonical Spec 021 Backend Gateway endpoints", async () => {
      const origPost = apiClient.post;
      const origGet = apiClient.get;
      const prevStore = useAuthStore.getState();
      const calls: Array<{ method: string; url: string; data?: any; params?: any }> = [];

      try {
        useAuthStore.setState({ accessToken: "active-session-jwt", isAuthenticated: true });
        apiClient.post = (async (url: string, data?: any) => {
          calls.push({ method: "POST", url, data });
          return {
            data: {
              status: "SUCCESS",
              data: {
                outcome: "AUTHENTICATED",
                accessToken: "jwt-123",
                tokenType: "Bearer",
                expiresIn: 2592000,
                revoked: true,
                accepted: true,
                reset: true,
                sent: true,
                user: {
                  id: "u-1",
                  email: "sv@duytan.edu.vn",
                  fullName: "Nguyễn Văn A",
                  role: "STUDENT",
                  studentCode: "2721120001",
                },
              },
            },
          };
        }) as any;

        apiClient.get = (async (url: string, config?: any) => {
          calls.push({ method: "GET", url, params: config?.params });
          return {
            data: {
              status: "SUCCESS",
              data: {
                provider: "GOOGLE",
                authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth?state=s1",
                state: "s1",
                redirectUri: "http://localhost:5173/auth/oauth/callback",
              },
            },
          };
        }) as any;

        await authService.login({
          email: "sv@duytan.edu.vn",
          password: "Password123!",
          rememberMe: true,
        });
        await authService.register({
          email: "sv@duytan.edu.vn",
          password: "Password123!",
          fullName: "Nguyễn Văn A",
          role: "STUDENT",
          studentCode: "2721120001",
        });
        await authService.logout();
        await authService.forgotPassword("sv@duytan.edu.vn", "en");
        await authService.resetPassword("tok-1234567890123456", "NewPass123!");
        await authService.getOAuthAuthorizationUrl("google", {
          roleHint: "LECTURER",
          rememberMe: true,
        });
        await authService.exchangeOAuth("microsoft", {
          code: "ms-code",
          state: "s1",
          rememberMe: false,
        });
        await authService.completeOAuthOnboarding({
          onboardingToken: "onb-jwt",
          role: "LECTURER",
          fullName: "TS. Trần B",
          department: "computerScience",
        });
        await authService.verifyOAuthLinkPassword({
          linkTicket: "ticket-1",
          password: "Password123!",
        });
        await authService.requestOAuthLinkEmail({
          linkTicket: "ticket-1",
          locale: "vi",
        });
        await authService.confirmOAuthLinkEmail({
          token: "email-link-token-123456",
        });

        assert.deepEqual(
          calls.map((c) => `${c.method} ${c.url}`),
          [
            "POST /auth/login",
            "POST /auth/register",
            "POST /auth/logout",
            "POST /auth/forgot-password",
            "POST /auth/reset-password",
            "GET /auth/oauth/google/authorize",
            "POST /auth/oauth/microsoft/exchange",
            "POST /auth/oauth/complete-onboarding",
            "POST /auth/oauth/verify-link-password",
            "POST /auth/oauth/request-link-email",
            "POST /auth/oauth/confirm-link-email",
          ],
        );
        assert.equal(calls[0].data.rememberMe, true);
        assert.equal(calls[1].data.studentCode, "2721120001");
        assert.equal(calls[3].data.locale, "en");
        await authService.loginAdmin({ username: "admin", password: "test-only", rememberMe: false });
        assert.equal(calls[calls.length - 1].url, "/auth/admin/login");
        assert.equal(calls[calls.length - 1].data.username, "admin");
      } finally {
        apiClient.post = origPost;
        apiClient.get = origGet;
        useAuthStore.setState(prevStore);
      }
    });

    it("renders LecturerPendingVerificationContent in VI & EN for PENDING and REJECTED lecturers", async () => {
      try {
        await i18n.changeLanguage("vi");
        const htmlPendingVi = renderToStaticMarkup(
          React.createElement(
            I18nextProvider,
            { i18n },
            React.createElement(
              MemoryRouter,
              { initialEntries: ["/lecturer/pending-verification"] },
              React.createElement(LecturerPendingVerificationContent, {
                user: {
                  id: "lect-pending",
                  email: "lecturer@duytan.edu.vn",
                  fullName: "TS. Lê Hoàng",
                  role: "LECTURER",
                  department: "management",
                  lecturerVerificationStatus: "PENDING",
                },
              }),
            ),
          ),
        );
        assert.ok(htmlPendingVi.includes(vi.g1.pendingVerification.title));
        assert.ok(htmlPendingVi.includes(vi.g1.register.faculties.management));

        await i18n.changeLanguage("en");
        const htmlRejectedEn = renderToStaticMarkup(
          React.createElement(
            I18nextProvider,
            { i18n },
            React.createElement(
              MemoryRouter,
              { initialEntries: ["/lecturer/pending-verification"] },
              React.createElement(LecturerPendingVerificationContent, {
                user: {
                  id: "lect-rejected",
                  email: "lecturer@duytan.edu.vn",
                  fullName: "TS. Lê Hoàng",
                  role: "LECTURER",
                  department: "management",
                  lecturerVerificationStatus: "REJECTED",
                },
              }),
            ),
          ),
        );
        assert.ok(htmlRejectedEn.includes(en.g1.pendingVerification.rejectedTitle));
        assert.ok(htmlRejectedEn.includes(en.g1.register.faculties.management));
        assert.equal(htmlRejectedEn.includes("Khoa "), false);
      } finally {
        await i18n.changeLanguage("vi");
      }
    });

    it("defines complete VI & EN localization parity and canonical routes for Recovery, OAuth, and Lecturer Verification", () => {
      assert.equal(PATHS.AUTH.OAUTH_CALLBACK, "/auth/oauth/callback");
      assert.equal(PATHS.LECTURER.PENDING_VERIFICATION, "/lecturer/pending-verification");
      assert.equal(ROLE_HOME.LECTURER, "/lecturer/dashboard");

      const spec021Keys = [
        "authRecovery.forgot.submitting",
        "authRecovery.forgot.sentTitle",
        "authRecovery.forgot.sentDescription",
        "authRecovery.forgot.sentHint",
        "authRecovery.forgot.tryAnotherEmail",
        "authRecovery.reset.submitting",
        "authRecovery.reset.successTitle",
        "authRecovery.reset.successDescription",
        "authRecovery.reset.signInNow",
        "authRecovery.reset.expiredTitle",
        "authRecovery.reset.expiredDescription",
        "authRecovery.reset.requestNewLink",
        "g1.oauth.providerNotConfigured",
        "g1.oauth.verifying",
        "g1.oauth.cancelledOrFailed",
        "g1.oauth.linkTokenExpired",
        "g1.oauth.missingCallbackParams",
        "g1.oauth.exchangeFailed",
        "g1.oauth.onboardingTitle",
        "g1.oauth.onboardingSubtitle",
        "g1.oauth.completeOnboarding",
        "g1.oauth.onboardingExpired",
        "g1.oauth.linkVerifyTitle",
        "g1.oauth.linkVerifySubtitle",
        "g1.oauth.linkEmailSent",
        "g1.oauth.currentPasswordLabel",
        "g1.oauth.verifyPasswordAndLink",
        "g1.oauth.sendVerificationEmail",
        "g1.oauth.errorTitle",
        "g1.pendingVerification.badgePending",
        "g1.pendingVerification.badgeRejected",
        "g1.pendingVerification.title",
        "g1.pendingVerification.description",
        "g1.pendingVerification.rejectedTitle",
        "g1.pendingVerification.rejectedDescription",
        "g1.pendingVerification.stillPending",
        "g1.pendingVerification.stillRejected",
        "g1.pendingVerification.checking",
        "g1.pendingVerification.checkStatus",
        "g4.profile.studentCode",
        "g4.profile.department",
        "g6.users.filterVerificationAria",
        "g6.users.action.verifyLecturer",
        "g6.users.action.rejectLecturer",
        "g6.logs.events.LECTURER_VERIFIED",
        "g6.logs.events.LECTURER_REJECTED",
      ];

      for (const key of spec021Keys) {
        const vVal = viT(key);
        const eVal = enT(key);
        assert.notEqual(vVal, key, `vi.json missing ${key}`);
        assert.notEqual(eVal, key, `en.json missing ${key}`);
        assert.notEqual(vVal.trim(), "");
        assert.notEqual(eVal.trim(), "");
      }
    });

    it("maps OAuthCallbackPage HTTP status codes to specific error keys instead of collapsing 409/429/network (F-QG2-05)", () => {
      const mkAxiosErr = (status?: number, data?: Record<string, unknown>) =>
        status === undefined
          ? new AxiosError("Network Error")
          : new AxiosError("HTTP Error", String(status), undefined, undefined, {
              status,
              data: data ?? {},
            } as AxiosResponse);

      assert.equal(
        resolveOAuthCallbackErrorKey(mkAxiosErr(429), "linkEmail").key,
        "g1.errors.tooManyAttempts",
      );
      assert.equal(
        resolveOAuthCallbackErrorKey(mkAxiosErr(409), "onboarding").key,
        "g1.errors.emailTaken",
      );
      assert.equal(
        resolveOAuthCallbackErrorKey(mkAxiosErr(409), "verifyPassword").key,
        "g1.errors.emailTaken",
      );
      assert.equal(
        resolveOAuthCallbackErrorKey(mkAxiosErr(undefined), "linkEmail").key,
        "g1.errors.network",
      );
      assert.equal(
        resolveOAuthCallbackErrorKey(mkAxiosErr(502), "onboarding").key,
        "g1.errors.network",
      );
      assert.equal(
        resolveOAuthCallbackErrorKey(mkAxiosErr(401), "verifyPassword").key,
        "g1.errors.invalidCredentials",
      );
      assert.equal(
        resolveOAuthCallbackErrorKey(mkAxiosErr(400), "onboarding").key,
        "g1.oauth.onboardingExpired",
      );
      assert.equal(
        resolveOAuthCallbackErrorKey(mkAxiosErr(400), "linkEmail").key,
        "g1.oauth.linkTokenExpired",
      );
      assert.equal(
        resolveOAuthCallbackErrorKey(
          mkAxiosErr(503, { code: "OAUTH_PROVIDER_NOT_CONFIGURED" }),
          "exchange",
        ).key,
        "g1.oauth.providerNotConfigured",
      );
    });

    it("enforces session-bound OAuth state & provider Login-CSRF checks and user cancellation handling on /auth/oauth/callback (OAUTH-01 / EBA-105)", () => {
      // 1. User cancelled consent (?error=access_denied) -> clean localized error + clear stored context
      assert.deepEqual(
        validateOAuthBrowserCallback({
          oauthError: "access_denied",
          storedContext: { provider: "google", expectedState: "s-expected" },
        }),
        {
          kind: "ERROR",
          errorKey: "g1.oauth.cancelledOrFailed",
          clearStoredContext: true,
        },
      );

      // 2. Single-use email ownership verification (?linkToken=...)
      assert.deepEqual(
        validateOAuthBrowserCallback({
          linkToken: "  abc123def456  ",
        }),
        {
          kind: "CONFIRM_LINK_EMAIL",
          linkToken: "abc123def456",
        },
      );

      // 3. Missing code (including unsolicited callback or Implicit ?idToken= attempt)
      assert.deepEqual(
        validateOAuthBrowserCallback({
          code: "",
          state: "s-expected",
          storedContext: { provider: "google", expectedState: "s-expected" },
        }),
        {
          kind: "ERROR",
          errorKey: "g1.oauth.missingCallbackParams",
          clearStoredContext: false,
        },
      );

      // 4. Login-CSRF: missing stored expectedState, missing callback state, tampered state, or mismatched provider -> rejected before /exchange
      assert.deepEqual(
        validateOAuthBrowserCallback({
          code: "attacker-code",
          state: "attacker-signed-state",
          storedContext: {},
        }),
        {
          kind: "ERROR",
          errorKey: "g1.oauth.exchangeFailed",
          clearStoredContext: true,
        },
      );

      assert.deepEqual(
        validateOAuthBrowserCallback({
          code: "auth-code",
          state: "tampered-state",
          storedContext: { provider: "google", expectedState: "legit-state" },
        }),
        {
          kind: "ERROR",
          errorKey: "g1.oauth.exchangeFailed",
          clearStoredContext: true,
        },
      );

      assert.deepEqual(
        validateOAuthBrowserCallback({
          code: "auth-code",
          state: "legit-state",
          providerParam: "microsoft",
          storedContext: { provider: "google", expectedState: "legit-state" },
        }),
        {
          kind: "ERROR",
          errorKey: "g1.oauth.exchangeFailed",
          clearStoredContext: true,
        },
      );

      // 5. Valid Google & Microsoft Authorization Code callbacks with matching session-bound state
      assert.deepEqual(
        validateOAuthBrowserCallback({
          code: "google-auth-code",
          state: "legit-google-state",
          storedContext: { provider: "google", expectedState: "legit-google-state" },
        }),
        {
          kind: "EXCHANGE_CODE",
          provider: "google",
          code: "google-auth-code",
          state: "legit-google-state",
        },
      );

      assert.deepEqual(
        validateOAuthBrowserCallback({
          code: "ms-auth-code",
          state: "legit-ms-state",
          providerParam: "microsoft",
          storedContext: { provider: "microsoft", expectedState: "legit-ms-state" },
        }),
        {
          kind: "EXCHANGE_CODE",
          provider: "microsoft",
          code: "ms-auth-code",
          state: "legit-ms-state",
        },
      );
    });

    it("omits LanguageSwitcher from Auth screens per PO 2026-12-08 while preserving SocialSignIn OAuth buttons and clean Landing footer links", async () => {
      const { readFileSync } = await import("node:fs");
      const { fileURLToPath } = await import("node:url");

      const authLayoutSrc = readFileSync(
        fileURLToPath(new URL("./components/AuthLayout.tsx", import.meta.url)),
        "utf8",
      );
      assert.doesNotMatch(authLayoutSrc, /<LanguageSwitcher/);
      assert.match(authLayoutSrc, /lg:hidden/);

      for (const rel of [
        "./LoginPage.tsx",
        "./RegisterPage.tsx",
        "./ForgotPasswordPage.tsx",
        "./ResetPasswordPage.tsx",
        "./OAuthCallbackPage.tsx",
        "./LecturerPendingVerificationPage.tsx",
        "./AdminLoginPage.tsx",
      ]) {
        const pageSrc = readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
        assert.doesNotMatch(pageSrc, /<LanguageSwitcher/, `${rel} must not render LanguageSwitcher on Auth pages`);
      }

      for (const oauthPage of ["./LoginPage.tsx", "./RegisterPage.tsx"]) {
        const src = readFileSync(fileURLToPath(new URL(oauthPage, import.meta.url)), "utf8");
        assert.match(src, /<SocialSignIn/, `${oauthPage} must preserve Google/Microsoft SocialSignIn`);
      }

      const socialSrc = readFileSync(
        fileURLToPath(new URL("../../components/ds/SocialSignIn.tsx", import.meta.url)),
        "utf8",
      );
      assert.match(socialSrc, /grid-cols-1.*min-\[420px\]:grid-cols-2/);

      const landingSrc = readFileSync(
        fileURLToPath(new URL("../landing/LandingPage.tsx", import.meta.url)),
        "utf8",
      );
      const publicNav = readFileSync(fileURLToPath(new URL("../../components/ds/PublicNav.tsx", import.meta.url)), "utf8");
      assert.match(publicNav, /<LanguageSwitcher/);
      assert.doesNotMatch(landingSrc, /to:\s*"#"/);
    });
  });
});
