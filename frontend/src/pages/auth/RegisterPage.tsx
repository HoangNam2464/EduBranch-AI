import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import {
  FACULTY_CATALOG,
  OTHER_FACULTY_KEY,
  type OAuthProvider,
  type RegisterRequest,
} from "@/types";
import { NoticeBanner, SocialSignIn } from "@/components/ds";
import { resolveSafeReturnUrl } from "@/utils/navigation";
import { PATHS } from "@/routes/paths";
import { authErrorMessage } from "@/pages/auth/components/authErrors";
import { FormMessage } from "@/pages/auth/components/FormMessage";
import {
  AuthAccountSwitch,
  AuthFormHeading,
  AuthPasswordField,
  AuthSelectField,
  AuthSplitLayout,
  AuthSubmitButton,
  AuthTextField,
} from "@/pages/auth/components/AuthLayout";
import { RoleSelector, type RegisterRole } from "@/pages/auth/components/RoleSelector";
import showcaseStudent from "@/pages/auth/assets/showcase-register-student.webp";
import showcaseLecturer from "@/pages/auth/assets/showcase-register-lecturer.webp";

export function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const login = useAuthStore((s) => s.login);

  // The role lives in the URL (?role=lecturer|student) so 00.4 / 00.5 are linkable.
  const role: RegisterRole =
    searchParams.get("role")?.toUpperCase() === "LECTURER" ? "LECTURER" : "STUDENT";

  const [form, setForm] = useState<RegisterRequest>({
    email: "",
    password: "",
    fullName: "",
    role: "STUDENT",
  });

  const [studentId, setStudentId] = useState("");
  const [department, setDepartment] = useState("");
  const [customDepartment, setCustomDepartment] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<{ id: string; key: string } | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const emailSuggestion = form.email.trim().match(/^([^@\s]+)@(?:gmil|gmai|gmail)\.(?:com|con)$/i) && !/@gmail\.com$/i.test(form.email.trim())
    ? form.email.trim().replace(/@[^@]+$/, "@gmail.com")
    : null;

  const handleRoleChange = (newRole: RegisterRole) => {
    setSearchParams({ role: newRole.toLowerCase() }, { state: returnUrl ? { from: returnUrl } : undefined });
    setError(null);
    setFieldError(null);
  };

  const stateFrom = (location.state as { from?: Location | string })?.from;
  const returnUrl = stateFrom
    ? typeof stateFrom === "string"
      ? stateFrom
      : `${stateFrom.pathname}${stateFrom.search || ""}${stateFrom.hash || ""}`
    : null;

  function errorFor(id: string) {
    return fieldError?.id === id ? t(fieldError.key) : undefined;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading || oauthLoading) return;
    const formElement = e.currentTarget;
    const showError = (id: string, key: string) => {
      setError(null);
      setFieldError({ id, key });
      formElement.querySelector<HTMLElement>("#" + id)?.focus();
    };

    if (!form.fullName.trim()) {
      showError("register-fullname", "g1.errors.fullNameRequired");
      return;
    }
    if (!form.email.trim()) {
      showError("register-email", "g1.errors.emailRequired");
      return;
    }
    if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(form.email.trim())) {
      showError("register-email", "g1.errors.emailInvalid");
      return;
    }
    if (role === "STUDENT" && !studentId.trim()) {
      showError("register-student-id", "g1.errors.studentIdRequired");
      return;
    }
    if (role === "STUDENT" && !/^[0-9]{11}$/.test(studentId.trim())) {
      showError("register-student-id", "g1.errors.studentCodeFormat");
      return;
    }
    const finalDepartment =
      department === OTHER_FACULTY_KEY ? customDepartment.trim() : department.trim();
    if (role === "LECTURER" && !finalDepartment) {
      showError(
        department === OTHER_FACULTY_KEY
          ? "register-custom-department"
          : "register-department",
        "g1.errors.departmentRequired",
      );
      return;
    }
    if (form.password.length < 8) {
      showError("register-password", "g1.errors.passwordMin");
      return;
    }
    if (form.password !== confirmPassword) {
      showError("register-confirm-password", "g1.errors.passwordMismatch");
      return;
    }

    setFieldError(null);
    setLoading(true);
    setError(null);
    setInfoMsg(null);

    try {
      const result = await authService.register({
        email: form.email.trim(),
        password: form.password,
        fullName: form.fullName.trim(),
        role,
        ...(role === "STUDENT" ? { studentCode: studentId.trim() } : {}),
        ...(role === "LECTURER" ? { department: finalDepartment } : {}),
      });
      login(result.user, result.accessToken, { rememberMe: false });

      if (
        result.user.role === "LECTURER" &&
        result.user.lecturerVerificationStatus !== "VERIFIED"
      ) {
        navigate(PATHS.LECTURER.PENDING_VERIFICATION, { replace: true });
        return;
      }

      const destination = resolveSafeReturnUrl(returnUrl, result.user.role);
      navigate(destination, { replace: true });
    } catch (err) {
      if (isAxiosError(err)) {
        const response = err.response?.data as { code?: string; message?: unknown } | undefined;
        if (response?.code === "STUDENT_CODE_TAKEN" || response?.code === "INVALID_STUDENT_CODE") {
          showError("register-student-id", response.code === "STUDENT_CODE_TAKEN"
            ? "g1.errors.studentCodeTaken"
            : "g1.errors.studentCodeFormat");
          return;
        }
        if (err.response?.status === 409) {
          showError("register-email", "g1.errors.emailTaken");
          return;
        }
        if (Array.isArray(response?.message) && response.message.includes("Invalid email format")) {
          showError("register-email", "g1.errors.emailInvalid");
          return;
        }
      }
      setError(authErrorMessage(err, t, "register"));
    } finally {
      setLoading(false);
    }
  }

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
        roleHint: role,
        returnUrl: returnUrl ?? undefined,
      });
      if (typeof window !== "undefined") {
        try {
          window.sessionStorage?.setItem(
            "edubranch-oauth-context",
            JSON.stringify({
              provider,
              expectedState: res.state,
              roleHint: role,
              rememberMe: false,
              returnUrl: returnUrl ?? null,
            }),
          );
        } catch {
          // ignore storage errors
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
        setError(authErrorMessage(err, t, "register"));
      }
      setOauthLoading(null);
    }
  };

  const isStudent = role === "STUDENT";
  const isBusy = loading || oauthLoading !== null;

  useEffect(() => {
    for (const src of [showcaseStudent, showcaseLecturer]) {
      const img = new Image();
      img.src = src;
    }
  }, []);

  return (
    <AuthSplitLayout showFormBrand showcaseImage={isStudent ? showcaseStudent : showcaseLecturer} topAligned>
      <form
        onSubmit={handleSubmit}
        noValidate
        onChange={(event) => {
          if (
            fieldError &&
            event.target instanceof HTMLElement &&
            event.target.id === fieldError.id
          ) {
            setFieldError(null);
          }
        }}
        className="flex w-full xl:max-w-[562px] max-w-[460px] sm:max-w-[480px] flex-col gap-2.5"
      >
        <AuthFormHeading
          title={t("g1.register.title")}
          subtitle={isStudent ? t("g1.register.subtitleStudent") : t("g1.register.subtitleLecturer")}
          subtitleClassName="min-h-[40px] sm:min-h-[48px] xl:text-balance"
        />

        {error && <FormMessage tone="error">{error}</FormMessage>}
        {infoMsg && <FormMessage tone="info">{infoMsg}</FormMessage>}

        <RoleSelector value={role} onChange={handleRoleChange} disabled={isBusy} />

        <div className="flex flex-col gap-4 sm:flex-row">
          <AuthTextField
            id="register-fullname"
            error={errorFor("register-fullname")}
            label={t("g1.form.fullName")}
            type="text"
            autoComplete="name"
            required
            value={form.fullName}
            onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
            placeholder={t("g1.register.fullNamePlaceholder")}
          />
          <AuthTextField
            id="register-email"
            error={errorFor("register-email")}
            label={t("g1.form.email")}
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            placeholder={t("g1.register.emailPlaceholder")}
          />
        </div>

        {emailSuggestion && !errorFor("register-email") && (
          <button
            type="button"
            className="self-end rounded text-sm text-link underline focus-visible:outline-2"
            onClick={() => setForm((prev) => ({ ...prev, email: emailSuggestion }))}
          >
            {t("g1.errors.emailSuggestion", { email: emailSuggestion })}
          </button>
        )}

        {isStudent ? (
          <AuthTextField
            id="register-student-id"
            error={errorFor("register-student-id")}
            label={t("g1.register.studentId")}
            type="text"
            required
            inputMode="numeric"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <AuthSelectField
              id="register-department"
              error={errorFor("register-department")}
              label={t("g1.register.department")}
              required
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                if (
                  fieldError?.id === "register-department" ||
                  fieldError?.id === "register-custom-department"
                ) {
                  setFieldError(null);
                }
                if (e.target.value !== OTHER_FACULTY_KEY) {
                  setCustomDepartment("");
                }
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
                id="register-custom-department"
                error={errorFor("register-custom-department")}
                label={t("g1.register.customDepartmentLabel")}
                type="text"
                required
                value={customDepartment}
                onChange={(e) => setCustomDepartment(e.target.value)}
                placeholder={t("g1.register.customDepartmentPlaceholder")}
              />
            )}
          </div>
        )}

        <div className="flex flex-col gap-4 sm:flex-row">
          <AuthPasswordField
            id="register-password"
            error={errorFor("register-password")}
            label={t("g1.form.password")}
            autoComplete="new-password"
            required
            value={form.password}
            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            placeholder={t("g1.register.passwordPlaceholder")}
          />
          <AuthPasswordField
            id="register-confirm-password"
            error={errorFor("register-confirm-password")}
            label={t("g1.register.confirmPassword")}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={t("g1.register.confirmPasswordPlaceholder")}
          />
        </div>

        {!isStudent && (
          <NoticeBanner tone="warning" compact>
            {t("g1.register.lecturerNote")}
          </NoticeBanner>
        )}

        <AuthSubmitButton disabled={isBusy}>
          {loading ? t("g1.register.submitting") : t("g1.register.submit")}
        </AuthSubmitButton>

        <div>
          <SocialSignIn
            dividerLabel={t("g1.social.divider")}
            googleLabel={t("g1.social.google")}
            microsoftLabel={t("g1.social.microsoft")}
            onGoogle={() => void handleOAuth("google")}
            onMicrosoft={() => void handleOAuth("microsoft")}
          />
        </div>

        <AuthAccountSwitch
          prompt={t("g1.register.haveAccount")}
          linkLabel={t("g1.register.loginLink")}
          to={PATHS.AUTH.LOGIN}
          from={returnUrl}
        />
      </form>
    </AuthSplitLayout>
  );
}
