import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { useAuthStore } from "@/stores/authStore";
import { authService } from "@/services/authService";
import { SocialSignIn } from "@/components/ds";
import { resolveSafeReturnUrl } from "@/utils/navigation";
import { PATHS } from "@/routes/paths";
import type { OAuthProvider } from "@/types";
import { authErrorMessage } from "@/pages/auth/components/authErrors";
import { FormMessage } from "@/pages/auth/components/FormMessage";
import {
  AuthAccountSwitch,
  AuthCheckbox,
  AuthFormHeading,
  AuthPasswordField,
  AuthSplitLayout,
  AuthSubmitButton,
  AuthTextField,
} from "@/pages/auth/components/AuthLayout";
import showcaseImage from "@/pages/auth/assets/showcase-login.webp";

/**
 * Sign-in page (`00.3`) with Remember Me session persistence,
 * Google & Microsoft OIDC sign-in, and unverified Lecturer pending redirect.
 */
export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const login = useAuthStore((s) => s.login);
  const submittingRef = useRef(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const stateFrom = (location.state as { from?: Location | string })?.from;
  const returnUrl = stateFrom
    ? typeof stateFrom === "string"
      ? stateFrom
      : `${stateFrom.pathname}${stateFrom.search || ""}${stateFrom.hash || ""}`
    : null;

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError(t("g1.errors.emailRequired"));
      return;
    }
    if (!email.includes("@")) {
      setError(t("g1.errors.emailInvalid"));
      return;
    }
    if (!password) {
      setError(t("g1.errors.passwordRequired"));
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setError(null);
    setInfoMsg(null);

    try {
      const result = await authService.login({
        email: email.trim(),
        password,
        rememberMe,
      });
      if (result.user.role === "ADMIN") {
        submittingRef.current = false;
        setError(t("g1.errors.invalidCredentials"));
        return;
      }
      login(result.user, result.accessToken, { rememberMe });

      if (
        result.user.role === "LECTURER" &&
        (result.user.lecturerVerificationStatus === "PENDING" ||
          result.user.lecturerVerificationStatus === "REJECTED")
      ) {
        navigate(PATHS.LECTURER.PENDING_VERIFICATION, { replace: true });
        return;
      }

      const destination = resolveSafeReturnUrl(returnUrl, result.user.role);
      navigate(destination, { replace: true });
    } catch (err) {
      submittingRef.current = false;
      setError(authErrorMessage(err, t, "login"));
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: OAuthProvider) => {
    if (loading || oauthLoading) return;
    setOauthLoading(provider);
    setError(null);
    setInfoMsg(null);

    try {
      const redirectUri =
        typeof window !== "undefined"
          ? `${window.location.origin}${PATHS.AUTH.OAUTH_CALLBACK}`
          : undefined;
      const res = await authService.getOAuthAuthorizationUrl(provider, {
        redirectUri,
        rememberMe,
        returnUrl: returnUrl ?? undefined,
      });
      if (typeof window !== "undefined") {
        try {
          window.sessionStorage?.setItem(
            "edubranch-oauth-context",
            JSON.stringify({
              provider,
              expectedState: res.state,
              rememberMe,
              returnUrl: returnUrl ?? null,
            }),
          );
        } catch {
          // ignore storage quota errors
        }
        window.location.assign(res.authorizationUrl);
      }
    } catch (err) {
      if (
        isAxiosError(err) &&
        err.response?.status === 503 &&
        err.response?.data?.code === "OAUTH_PROVIDER_NOT_CONFIGURED"
      ) {
        setInfoMsg(
          t("g1.oauth.providerNotConfigured", {
            provider: provider === "google" ? "Google" : "Microsoft",
          }),
        );
      } else {
        setError(authErrorMessage(err, t, "login"));
      }
      setOauthLoading(null);
    }
  };

  const isBusy = loading || oauthLoading !== null;

  if (isAuthenticated && user && !isBusy && !submittingRef.current) {
    const isUnverifiedLecturer =
      user.role === "LECTURER" &&
      (user.lecturerVerificationStatus === "PENDING" ||
        user.lecturerVerificationStatus === "REJECTED");
    const destination = isUnverifiedLecturer
      ? PATHS.LECTURER.PENDING_VERIFICATION
      : resolveSafeReturnUrl(returnUrl, user.role);
    return <Navigate to={destination} replace />;
  }

  return (
    <AuthSplitLayout showFormBrand showcaseImage={showcaseImage}>
      <form
        onSubmit={handleLogin}
        noValidate
        className="flex w-full xl:max-w-[562px] max-w-[420px] sm:max-w-[440px] flex-col gap-3.5"
      >
        <AuthFormHeading title={t("g1.login.title")} subtitle={t("g1.login.subtitle")} />

        {error && <FormMessage tone="error">{error}</FormMessage>}
        {location.state?.passwordUpdated === true && (
          <FormMessage tone="info">{t("authRecovery.reset.successDescription")}</FormMessage>
        )}
        {infoMsg && <FormMessage tone="info">{infoMsg}</FormMessage>}

        <AuthTextField
          id="login-email"
          label={t("g1.form.email")}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("g1.login.emailPlaceholder")}
        />
        <AuthPasswordField
          id="login-password"
          label={t("g1.form.password")}
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••••"
        />

        <div className="flex h-[22px] items-center justify-between">
          <AuthCheckbox
            label={t("g1.form.rememberMe")}
            checked={rememberMe}
            onChange={setRememberMe}
          />
          <Link
            to={PATHS.AUTH.FORGOT_PASSWORD}
            className="text-[13px] leading-5 font-normal text-link hover:underline"
          >
            {t("g1.login.forgotPassword")}
          </Link>
        </div>

        <AuthSubmitButton disabled={isBusy}>
          {loading ? t("g1.login.submitting") : t("g1.login.submit")}
        </AuthSubmitButton>

        <div className="pt-1">
          <SocialSignIn
            dividerLabel={t("g1.social.divider")}
            googleLabel={t("g1.social.google")}
            microsoftLabel={t("g1.social.microsoft")}
            onGoogle={() => void handleOAuth("google")}
            onMicrosoft={() => void handleOAuth("microsoft")}
          />
        </div>

        <AuthAccountSwitch
          prompt={t("g1.login.noAccount")}
          linkLabel={t("g1.login.registerLink")}
          to={PATHS.AUTH.REGISTER}
          from={returnUrl}
        />
      </form>
    </AuthSplitLayout>
  );
}
