/**
 * EduBranch AI — Auth Service
 * Handles login, register, stateful session logout, password recovery,
 * and Google / Microsoft OIDC flows.
 */

import { isAxiosError } from "axios";
import apiClient from "@/services/apiClient";
import { useAuthStore } from "@/stores/authStore";
import type {
  AuthResponse,
  LoginRequest,
  OAuthAuthorizeResponse,
  OAuthCompleteOnboardingRequest,
  OAuthExchangeResponse,
  OAuthProvider,
  RegisterRequest,
  User,
} from "@/types";

type Envelope<T> = { status: string; data: T };

export const authService = {
  async login(data: LoginRequest): Promise<AuthResponse> {
    const res = await apiClient.post<Envelope<AuthResponse>>("/auth/login", data);
    return res.data.data;
  },

  async loginAdmin(data: { username: "admin"; password: string; rememberMe: boolean }): Promise<AuthResponse> {
    const res = await apiClient.post<Envelope<AuthResponse>>("/auth/admin/login", data);
    return res.data.data;
  },

  async register(data: RegisterRequest): Promise<AuthResponse> {
    const res = await apiClient.post<Envelope<AuthResponse>>("/auth/register", data);
    return res.data.data;
  },

  async logout(): Promise<{ revoked: boolean }> {
    const token = useAuthStore.getState().accessToken;
    if (!token) {
      return { revoked: false };
    }
    const res = await apiClient.post<Envelope<{ revoked: boolean }>>(
      "/auth/logout",
      {},
      { _retry: true, headers: { Authorization: `Bearer ${token}` } } as any,
    );
    return res.data.data;
  },

  async getAuthMe(): Promise<User> {
    const res = await apiClient.get<Envelope<User>>("/auth/me");
    return res.data.data;
  },

  async getMe(): Promise<User> {
    const res = await apiClient.get<Envelope<User>>("/users/me");
    return res.data.data;
  },

  async forgotPassword(
    email: string,
    locale?: "vi" | "en",
  ): Promise<{ accepted: boolean }> {
    const res = await apiClient.post<Envelope<{ accepted: boolean }>>(
      "/auth/forgot-password",
      {
        email,
        ...(locale ? { locale } : {}),
      },
    );
    return res.data.data;
  },

  async resetPassword(
    token: string,
    newPassword: string,
  ): Promise<{ passwordUpdated: boolean }> {
    const res = await apiClient.post<Envelope<{ passwordUpdated: boolean }>>(
      "/auth/reset-password",
      { token, newPassword },
    );
    return res.data.data;
  },

  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<{ passwordUpdated: boolean }> {
    const res = await apiClient.post<Envelope<{ passwordUpdated: boolean }>>(
      "/auth/change-password",
      { currentPassword, newPassword },
      { _retry: true } as any,
    );
    return res.data.data;
  },

  async getOAuthAuthorizationUrl(
    provider: OAuthProvider,
    params?: {
      redirectUri?: string;
      roleHint?: "STUDENT" | "LECTURER";
      returnUrl?: string;
      rememberMe?: boolean;
    },
  ): Promise<OAuthAuthorizeResponse> {
    const res = await apiClient.get<Envelope<OAuthAuthorizeResponse>>(
      `/auth/oauth/${provider}/authorize`,
      { params },
    );
    return res.data.data;
  },

  async exchangeOAuth(
    provider: OAuthProvider,
    payload: {
      code?: string;
      idToken?: string;
      state?: string;
      redirectUri?: string;
      rememberMe?: boolean;
    },
  ): Promise<OAuthExchangeResponse> {
    const res = await apiClient.post<Envelope<OAuthExchangeResponse>>(
      `/auth/oauth/${provider}/exchange`,
      payload,
    );
    return res.data.data;
  },

  async completeOAuthOnboarding(
    payload: OAuthCompleteOnboardingRequest,
  ): Promise<{ outcome: "AUTHENTICATED" } & AuthResponse> {
    const res = await apiClient.post<Envelope<{ outcome: "AUTHENTICATED" } & AuthResponse>>(
      "/auth/oauth/complete-onboarding",
      payload,
    );
    return res.data.data;
  },

  async verifyOAuthLinkPassword(payload: {
    linkTicket: string;
    password: string;
    rememberMe?: boolean;
  }): Promise<{ outcome: "AUTHENTICATED" } & AuthResponse> {
    const res = await apiClient.post<Envelope<{ outcome: "AUTHENTICATED" } & AuthResponse>>(
      "/auth/oauth/verify-link-password",
      payload,
    );
    return res.data.data;
  },

  async requestOAuthLinkEmail(payload: {
    linkTicket: string;
    locale?: "vi" | "en";
  }): Promise<{ sent: boolean; maskedEmail: string }> {
    const res = await apiClient.post<Envelope<{ sent: boolean; maskedEmail: string }>>(
      "/auth/oauth/request-link-email",
      payload,
    );
    return res.data.data;
  },

  async confirmOAuthLinkEmail(payload: {
    token: string;
    rememberMe?: boolean;
  }): Promise<{ outcome: "AUTHENTICATED" } & AuthResponse> {
    const res = await apiClient.post<Envelope<{ outcome: "AUTHENTICATED" } & AuthResponse>>(
      "/auth/oauth/confirm-link-email",
      payload,
    );
    return res.data.data;
  },
};

export type OAuthCallbackErrorContext =
  | "exchange"
  | "onboarding"
  | "verifyPassword"
  | "linkEmail";

/**
 * Maps HTTP / network errors on `/auth/oauth/callback` to registered i18n keys.
 */
export function resolveOAuthCallbackErrorKey(
  err: unknown,
  context: OAuthCallbackErrorContext,
): { key: string; params?: Record<string, string>; providerHint?: "Google" | "Microsoft" } {
  if (isAxiosError(err)) {
    if (!err.response) {
      return { key: "g1.errors.network" };
    }
    const status = err.response.status;
    const code = (err.response.data as { code?: string } | undefined)?.code;

    if (code === "STUDENT_CODE_TAKEN") return { key: "g1.errors.studentCodeTaken" };
    if (code === "INVALID_STUDENT_CODE") return { key: "g1.errors.studentCodeFormat" };

    if (status === 503 && code === "OAUTH_PROVIDER_NOT_CONFIGURED") {
      return { key: "g1.oauth.providerNotConfigured" };
    }
    if (status === 429) {
      return { key: "g1.errors.tooManyAttempts" };
    }
    if (status === 409) {
      return { key: "g1.errors.emailTaken" };
    }
    if (status === 401) {
      return {
        key:
          context === "verifyPassword"
            ? "g1.errors.invalidCredentials"
            : "g1.oauth.exchangeFailed",
      };
    }
    if (status === 400) {
      if (context === "onboarding") {
        return { key: "g1.oauth.onboardingExpired" };
      }
      if (context === "exchange") {
        return { key: "g1.oauth.exchangeFailed" };
      }
      return { key: "g1.oauth.linkTokenExpired" };
    }
    if (status >= 502) {
      return { key: "g1.errors.network" };
    }
  }

  return {
    key: context === "exchange" ? "g1.oauth.exchangeFailed" : "g1.errors.generic",
  };
}

export interface StoredOAuthBrowserContext {
  provider?: OAuthProvider;
  expectedState?: string;
  roleHint?: "STUDENT" | "LECTURER";
  rememberMe?: boolean;
  returnUrl?: string | null;
}

export type OAuthBrowserCallbackDecision =
  | {
      kind: "ERROR";
      errorKey:
        | "g1.oauth.cancelledOrFailed"
        | "g1.oauth.missingCallbackParams"
        | "g1.oauth.exchangeFailed";
      clearStoredContext: boolean;
    }
  | {
      kind: "CONFIRM_LINK_EMAIL";
      linkToken: string;
    }
  | {
      kind: "EXCHANGE_CODE";
      provider: OAuthProvider;
      code: string;
      state: string;
    };

/**
 * Validates `/auth/oauth/callback` browser query parameters against the initiating tab's
 * `sessionStorage["edubranch-oauth-context"]` (`OAUTH-01` RFC 6819 §4.4.1.8 Login-CSRF defense):
 * - User cancellation / upstream OAuth error (`?error=access_denied`) -> `g1.oauth.cancelledOrFailed`
 * - Single-use email link verification (`?linkToken=...`) -> `CONFIRM_LINK_EMAIL`
 * - Authorization Code callback (`?code=...&state=...`) -> requires exact match against
 *   `storedContext.expectedState` and `storedContext.provider` (never accepts raw `?idToken=` in URLs).
 */
export function validateOAuthBrowserCallback(input: {
  oauthError?: string | null;
  linkToken?: string | null;
  code?: string | null;
  state?: string | null;
  providerParam?: string | null;
  storedContext?: StoredOAuthBrowserContext | null;
}): OAuthBrowserCallbackDecision {
  const oauthError = (input.oauthError ?? "").trim();
  if (oauthError) {
    return {
      kind: "ERROR",
      errorKey: "g1.oauth.cancelledOrFailed",
      clearStoredContext: true,
    };
  }

  const linkToken = (input.linkToken ?? "").trim();
  if (linkToken) {
    return {
      kind: "CONFIRM_LINK_EMAIL",
      linkToken,
    };
  }

  const code = (input.code ?? "").trim();
  if (!code) {
    return {
      kind: "ERROR",
      errorKey: "g1.oauth.missingCallbackParams",
      clearStoredContext: false,
    };
  }

  const state = (input.state ?? "").trim();
  const expectedState = (input.storedContext?.expectedState ?? "").trim();
  const storedProvider = input.storedContext?.provider;
  const normalizedProviderParam = (input.providerParam ?? "").trim().toLowerCase();

  if (
    !state ||
    !expectedState ||
    state !== expectedState ||
    (storedProvider !== "google" && storedProvider !== "microsoft") ||
    (normalizedProviderParam !== "" && normalizedProviderParam !== storedProvider)
  ) {
    return {
      kind: "ERROR",
      errorKey: "g1.oauth.exchangeFailed",
      clearStoredContext: true,
    };
  }

  return {
    kind: "EXCHANGE_CODE",
    provider: storedProvider,
    code,
    state,
  };
}
