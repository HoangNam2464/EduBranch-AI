import { useRef, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";
import { PATHS, ROLE_HOME } from "@/routes/paths";
import { authService } from "@/services/authService";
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
import showcaseImage from "@/pages/auth/assets/showcase-admin.webp";

/**
 * 10.1 · Admin · Đăng nhập quản trị (Figma page EduBranch AI – Screens, node 536:9029).
 * Same split layout as 00.3. "Sign in form" 562 wide, column gap 20: heading · username · password
 * · session options · primary action (button, then the account switch 32 below) · an empty
 * "Alternative sign in" block (gap 20 + padding-top 44 + 44 tall, content hidden in Figma) = pb 108.
 */
export function AdminLoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const login = useAuthStore((s) => s.login);
  const submittingRef = useRef(false);

  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (username.trim().toLowerCase() !== "admin") {
      setError(t("g1.errors.notAdmin"));
      return;
    }
    if (!password) {
      setError(t("g1.errors.passwordRequired"));
      return;
    }
    submittingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const result = await authService.loginAdmin({ username: "admin", password, rememberMe });
      // This entry point is for administrators only: never keep a session for another role.
      if (result.user.role !== "ADMIN") {
        submittingRef.current = false;
        setError(t("g1.errors.notAdmin"));
        return;
      }
      login(result.user, result.accessToken, { rememberMe });
      navigate(PATHS.ADMIN.DASHBOARD, { replace: true });
    } catch (err) {
      submittingRef.current = false;
      setError(authErrorMessage(err, t, "admin"));
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated && user && !loading && !submittingRef.current) {
    const isUnverifiedLecturer =
      user.role === "LECTURER" &&
      (user.lecturerVerificationStatus === "PENDING" ||
        user.lecturerVerificationStatus === "REJECTED");
    return (
      <Navigate
        to={isUnverifiedLecturer ? PATHS.LECTURER.PENDING_VERIFICATION : ROLE_HOME[user.role]}
        replace
      />
    );
  }

  return (
    <AuthSplitLayout showcaseImage={showcaseImage} compactShowcase>
      <form onSubmit={handleAdminLogin} noValidate className="flex w-full max-w-[420px] sm:max-w-[440px] flex-col gap-3.5 pb-6 sm:pb-8">
        <AuthFormHeading title={t("g1.admin.title")} subtitle={t("g1.admin.subtitle")} />

        {error && <FormMessage tone="error">{error}</FormMessage>}
        {location.state?.passwordUpdated === true && (
          <FormMessage tone="info">{t("authRecovery.reset.successDescription")}</FormMessage>
        )}

        <AuthTextField
          id="admin-username"
          label={t("g1.landing.footer.account")}
          type="text"
          autoComplete="username"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="admin"
        />
        <AuthPasswordField
          id="admin-password"
          label={t("g1.form.password")}
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••••"
        />

        <div className="flex h-[22px] items-center">
          <AuthCheckbox label={t("g1.form.rememberMe")} checked={rememberMe} onChange={setRememberMe} />
        </div>

        <div className="flex flex-col gap-8">
          <AuthSubmitButton disabled={loading}>{loading ? t("g1.login.submitting") : t("g1.login.submit")}</AuthSubmitButton>
          <AuthAccountSwitch prompt={t("g1.admin.notAdmin")} linkLabel={t("g1.admin.backToLogin")} to={PATHS.AUTH.LOGIN} />
        </div>
      </form>
    </AuthSplitLayout>
  );
}
