import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Info, LoaderCircle, Mail, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ds";
import {
  authService,
  resolveOAuthCallbackErrorKey,
  validateOAuthBrowserCallback,
  type StoredOAuthBrowserContext,
} from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import { PATHS } from "@/routes/paths";
import { resolveSafeReturnUrl } from "@/utils/navigation";
import {
  FACULTY_CATALOG,
  OTHER_FACULTY_KEY,
  type AuthResponse,
} from "@/types";
import { FormMessage } from "@/pages/auth/components/FormMessage";
import {
  AuthFormHeading,
  AuthPasswordField,
  AuthSelectField,
  AuthSplitLayout,
  AuthSubmitButton,
  AuthTextField,
} from "@/pages/auth/components/AuthLayout";
import { RoleSelector, type RegisterRole } from "@/pages/auth/components/RoleSelector";
import showcaseLogin from "@/pages/auth/assets/showcase-login.webp";

function readStoredOAuthContext(): StoredOAuthBrowserContext {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage?.getItem("edubranch-oauth-context");
    if (!raw) return {};
    return JSON.parse(raw) as StoredOAuthBrowserContext;
  } catch {
    return {};
  }
}

function clearStoredOAuthContext(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage?.removeItem("edubranch-oauth-context");
  } catch {
    // ignore storage access errors
  }
}

/**
 * `/auth/oauth/callback` — Handles Google & Microsoft OIDC callback outcomes:
 *   1. Direct `AUTHENTICATED` session establishment
 *   2. `ONBOARDING_REQUIRED` (role choice + `studentCode` / localized `department`)
 *   3. `LINK_VERIFICATION_REQUIRED` (anti-hijacking ownership check via password or one-time email link)
 *   4. Single-use email link confirmation (`?linkToken=...`)
 */
export function OAuthCallbackPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const startedRef = useRef(false);

  const [storedCtx] = useState(readStoredOAuthContext);
  const [rememberMe] = useState<boolean>(Boolean(storedCtx.rememberMe));
  const [returnUrl] = useState<string | null>(storedCtx.returnUrl ?? null);
  const [decision] = useState(() => validateOAuthBrowserCallback({
    oauthError: searchParams.get("error"),
    linkToken: searchParams.get("linkToken"),
    code: searchParams.get("code"),
    state: searchParams.get("state"),
    providerParam: searchParams.get("provider"),
    storedContext: storedCtx,
  }));

  const [step, setStep] = useState<"VERIFYING" | "ONBOARDING" | "LINK_VERIFY" | "ERROR">(
    decision.kind === "ERROR" ? "ERROR" : "VERIFYING",
  );
  const [error, setError] = useState<string | null>(() =>
    decision.kind === "ERROR" ? t(decision.errorKey) : null,
  );

  // Onboarding state
  const [onboardingToken, setOnboardingToken] = useState("");
  const [role, setRole] = useState<RegisterRole>(storedCtx.roleHint ?? "STUDENT");
  const [fullName, setFullName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [department, setDepartment] = useState("");
  const [customDepartment, setCustomDepartment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Link verification state
  const [linkTicket, setLinkTicket] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [linkProviderLabel, setLinkProviderLabel] = useState("Google");
  const [hasPassword, setHasPassword] = useState(true);
  const [linkPassword, setLinkPassword] = useState("");
  const [emailLinkSent, setEmailLinkSent] = useState(false);

  const finishAuthenticated = useCallback((res: AuthResponse) => {
    clearStoredOAuthContext();
    login(res.user, res.accessToken, { rememberMe });
    if (
      res.user.role === "LECTURER" &&
      (res.user.lecturerVerificationStatus === "PENDING" ||
        res.user.lecturerVerificationStatus === "REJECTED")
    ) {
      navigate(PATHS.LECTURER.PENDING_VERIFICATION, { replace: true });
      return;
    }
    navigate(resolveSafeReturnUrl(returnUrl, res.user.role), { replace: true });
  }, [login, navigate, rememberMe, returnUrl]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    if (decision.kind === "ERROR") {
      if (decision.clearStoredContext) {
        clearStoredOAuthContext();
      }
      return;
    }

    if (decision.kind === "CONFIRM_LINK_EMAIL") {
      authService
        .confirmOAuthLinkEmail({ token: decision.linkToken, rememberMe })
        .then((res) => finishAuthenticated(res))
        .catch((err) => {
          const mapped = resolveOAuthCallbackErrorKey(err, "linkEmail");
          setError(t(mapped.key));
          setStep("ERROR");
        });
      return;
    }

    const { provider, code, state } = decision;
    // Consume expectedState immediately before exchange to prevent same-tab callback replay
    clearStoredOAuthContext();

    const redirectUri =
      typeof window !== "undefined"
        ? `${window.location.origin}${PATHS.AUTH.OAUTH_CALLBACK}`
        : undefined;

    authService
      .exchangeOAuth(provider, {
        code,
        state,
        redirectUri,
        rememberMe,
      })
      .then((res) => {
        if (res.outcome === "AUTHENTICATED") {
          finishAuthenticated(res);
          return;
        }
        if (res.outcome === "ONBOARDING_REQUIRED") {
          setOnboardingToken(res.onboardingToken);
          setFullName(res.profile.fullName);
          setProfileEmail(res.profile.email);
          if (res.roleHint) setRole(res.roleHint);
          setStep("ONBOARDING");
          return;
        }
        setLinkTicket(res.linkTicket);
        setMaskedEmail(res.maskedEmail);
        setHasPassword(res.hasPassword);
        setLinkProviderLabel(res.provider === "MICROSOFT" ? "Microsoft" : "Google");
        setStep("LINK_VERIFY");
      })
      .catch((err) => {
        const mapped = resolveOAuthCallbackErrorKey(err, "exchange");
        if (mapped.key === "g1.oauth.providerNotConfigured") {
          setError(
            t(mapped.key, {
              provider: provider === "microsoft" ? "Microsoft" : "Google",
            }),
          );
        } else {
          setError(t(mapped.key));
        }
        setStep("ERROR");
      });
  }, [decision, finishAuthenticated, rememberMe, t]);

  const handleOnboardingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError(t("g1.errors.fullNameRequired"));
      return;
    }
    if (role === "STUDENT" && !studentCode.trim()) {
      setError(t("g1.errors.studentIdRequired"));
      return;
    }
    if (role === "STUDENT" && !/^[0-9]{11}$/.test(studentCode.trim())) {
      setError(t("g1.errors.studentCodeFormat"));
      return;
    }
    const finalDept =
      department === OTHER_FACULTY_KEY ? customDepartment.trim() : department.trim();
    if (role === "LECTURER" && !finalDept) {
      setError(t("g1.errors.departmentRequired"));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await authService.completeOAuthOnboarding({
        onboardingToken,
        role,
        fullName: fullName.trim(),
        ...(role === "STUDENT" ? { studentCode: studentCode.trim() } : {}),
        ...(role === "LECTURER" ? { department: finalDept } : {}),
        rememberMe,
      });
      finishAuthenticated(res);
    } catch (err) {
      const mapped = resolveOAuthCallbackErrorKey(err, "onboarding");
      setError(t(mapped.key));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyLinkPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!linkPassword) {
      setError(t("g1.errors.passwordRequired"));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await authService.verifyOAuthLinkPassword({
        linkTicket,
        password: linkPassword,
        rememberMe,
      });
      finishAuthenticated(res);
    } catch (err) {
      const mapped = resolveOAuthCallbackErrorKey(err, "verifyPassword");
      setError(t(mapped.key));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendLinkEmail = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const locale = i18n.resolvedLanguage === "en" ? "en" : "vi";
      await authService.requestOAuthLinkEmail({ linkTicket, locale });
      setEmailLinkSent(true);
    } catch (err) {
      const mapped = resolveOAuthCallbackErrorKey(err, "linkEmail");
      setError(t(mapped.key));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout showcaseImage={showcaseLogin}>
      <div className="flex w-full max-w-[440px] sm:max-w-[460px] flex-col gap-5">
        {step === "VERIFYING" && (
          <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
            <LoaderCircle
              size={32}
              aria-hidden="true"
              className="text-primary motion-safe:animate-spin"
            />
            <p className="text-[15px] leading-6 font-medium text-ink">
              {t("g1.oauth.verifying")}
            </p>
          </div>
        )}

        {step === "ONBOARDING" && (
          <form onSubmit={handleOnboardingSubmit} noValidate className="flex flex-col gap-3.5">
            <AuthFormHeading
              title={t("g1.oauth.onboardingTitle")}
              subtitle={t("g1.oauth.onboardingSubtitle", { email: profileEmail })}
            />

            {error && <FormMessage tone="error">{error}</FormMessage>}

            <RoleSelector
              value={role}
              onChange={(r) => {
                setRole(r);
                setError(null);
              }}
            />

            <AuthTextField
              id="oauth-fullname"
              label={t("g1.form.fullName")}
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t("g1.register.fullNamePlaceholder")}
            />

            {role === "STUDENT" ? (
              <AuthTextField
                id="oauth-student-code"
                label={t("g1.register.studentId")}
                type="text"
                required
                inputMode="numeric"
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
              />
            ) : (
              <div className="flex flex-col gap-3">
                <AuthSelectField
                  id="oauth-department"
                  label={t("g1.register.department")}
                  required
                  value={department}
                  onChange={(e) => {
                    setDepartment(e.target.value);
                    if (e.target.value !== OTHER_FACULTY_KEY) setCustomDepartment("");
                  }}
                  placeholder={t("g1.register.departmentSelectPlaceholder")}
                  options={FACULTY_CATALOG.map(({ category, key }) => ({
                    category: t("g1.register.facultyCategories." + category),
                    label: t("g1.register.faculties." + key),
                    value: key,
                  }))}
                />
                {department === OTHER_FACULTY_KEY && (
                  <AuthTextField
                    id="oauth-custom-department"
                    label={t("g1.register.customDepartmentLabel")}
                    type="text"
                    required
                    value={customDepartment}
                    onChange={(e) => setCustomDepartment(e.target.value)}
                    placeholder={t("g1.register.customDepartmentPlaceholder")}
                  />
                )}
                <div className="flex gap-2.5 rounded-eb-lg bg-warning-bg px-[14px] py-3">
                  <Info
                    aria-hidden="true"
                    size={16}
                    className="shrink-0 text-status-approved-text"
                  />
                  <p className="min-w-0 flex-1 text-[12px] leading-4 text-ink-secondary">
                    {t("g1.register.lecturerNote")}
                  </p>
                </div>
              </div>
            )}

            <AuthSubmitButton disabled={submitting}>
              {submitting ? t("g1.register.submitting") : t("g1.oauth.completeOnboarding")}
            </AuthSubmitButton>
          </form>
        )}

        {step === "LINK_VERIFY" && (
          <div className="flex flex-col gap-5">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-eb-lg bg-warning-bg text-warning-text">
                <ShieldAlert size={20} aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <h1 className="font-display text-[22px] leading-7 font-semibold tracking-[-0.015em] text-ink">
                  {t("g1.oauth.linkVerifyTitle")}
                </h1>
                <p className="text-[14px] leading-5 text-ink-secondary">
                  {t("g1.oauth.linkVerifySubtitle", {
                    provider: linkProviderLabel,
                    email: maskedEmail,
                  })}
                </p>
              </div>
            </div>

            {error && <FormMessage tone="error">{error}</FormMessage>}
            {emailLinkSent && (
              <FormMessage tone="info">
                {t("g1.oauth.linkEmailSent", { email: maskedEmail })}
              </FormMessage>
            )}

            {hasPassword && (
              <form onSubmit={handleVerifyLinkPassword} noValidate className="flex flex-col gap-4">
                <AuthPasswordField
                  id="oauth-link-password"
                  label={t("g1.oauth.currentPasswordLabel")}
                  autoComplete="current-password"
                  required
                  value={linkPassword}
                  onChange={(e) => {
                    setLinkPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••••"
                />
                <AuthSubmitButton disabled={submitting}>
                  {submitting
                    ? t("g1.login.submitting")
                    : t("g1.oauth.verifyPasswordAndLink", { provider: linkProviderLabel })}
                </AuthSubmitButton>
              </form>
            )}

            <div className="flex flex-col gap-3 border-t border-line pt-4">
              <Button
                variant="secondary"
                size="md"
                leadingIcon={Mail}
                disabled={submitting}
                onClick={() => void handleSendLinkEmail()}
                className="w-full"
              >
                {t("g1.oauth.sendVerificationEmail")}
              </Button>
              <Link
                to={PATHS.AUTH.LOGIN}
                className="self-center text-[14px] leading-5 text-ink-secondary hover:text-ink hover:underline"
              >
                {t("authRecovery.backToLogin")}
              </Link>
            </div>
          </div>
        )}

        {step === "ERROR" && (
          <div className="flex flex-col gap-5 py-4">
            <AuthFormHeading
              title={t("g1.oauth.errorTitle")}
              subtitle={error ?? t("g1.errors.generic")}
            />
            <Link to={PATHS.AUTH.LOGIN} className="w-full">
              <Button variant="primary" size="md" className="w-full">
                {t("authRecovery.backToLogin")}
              </Button>
            </Link>
          </div>
        )}
      </div>
    </AuthSplitLayout>
  );
}
