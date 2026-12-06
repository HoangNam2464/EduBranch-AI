import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button, LanguageSwitcher } from "@/components/ds";
import { authService } from "@/services/authService";
import { PATHS } from "@/routes/paths";
import { RecoveryBackToLogin } from "@/pages/auth/ForgotPasswordPage";
import { FormMessage } from "@/pages/auth/components/FormMessage";
import {
  AuthFormHeading,
  AuthPasswordField,
  AuthSplitLayout,
  AuthSubmitButton,
} from "@/pages/auth/components/AuthLayout";
import showcaseImage from "@/pages/auth/assets/showcase-recovery.webp";

/**
 * 00.3c · Mật khẩu mới · Biểu mẫu & Trạng thái hết hạn/hoàn tất (Figma 08, node 483:21621..22430).
 * Spec 021 (#6, A6): wired to `POST /api/v1/auth/reset-password` with single-use token
 * validation, expired-link recovery CTA, and full session revocation.
 */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") ?? "").trim();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [tokenExpired, setTokenExpired] = useState(!token);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) {
      setTokenExpired(true);
      return;
    }
    if (password.length < 8) {
      setError(t("g1.errors.passwordMin"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("g1.errors.passwordMismatch"));
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await authService.resetPassword(token, password);
      setCompleted(true);
    } catch (err) {
      if (isAxiosError(err)) {
        const status = err.response?.status;
        const code = err.response?.data?.code;
        if (status === 400 && (code === "TOKEN_EXPIRED_OR_USED" || token.length < 16)) {
          setTokenExpired(true);
          return;
        }
        if (status === 400) {
          setTokenExpired(true);
          return;
        }
        if (status === 429) {
          setError(t("g1.errors.tooManyAttempts"));
          return;
        }
        if (!err.response) {
          setError(t("g1.errors.network"));
          return;
        }
      }
      setError(t("g1.errors.generic"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout showcaseImage={showcaseImage}>
      {completed ? (
        <div className="relative flex w-full max-w-[420px] sm:max-w-[440px] flex-col gap-5">
          <LanguageSwitcher className="self-end sm:absolute sm:right-0 sm:top-0" />
          <div className="flex items-center gap-3">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-eb-lg bg-selected text-primary">
              <CheckCircle2 size={22} aria-hidden="true" />
            </span>
            <h1 className="text-[24px] leading-8 font-semibold text-ink">
              {t("authRecovery.reset.successTitle")}
            </h1>
          </div>
          <p className="text-[14px] leading-6 text-ink-secondary">
            {t("authRecovery.reset.successDescription")}
          </p>
          <Link to={PATHS.AUTH.LOGIN} className="w-full pt-2">
            <Button variant="primary" size="md" className="w-full">
              {t("authRecovery.reset.signInNow")}
            </Button>
          </Link>
        </div>
      ) : tokenExpired ? (
        <div className="relative flex w-full max-w-[420px] sm:max-w-[440px] flex-col gap-5">
          <LanguageSwitcher className="self-end sm:absolute sm:right-0 sm:top-0" />
          <div className="flex items-center gap-3">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-eb-lg bg-warning-bg text-status-approved-text">
              <AlertCircle size={22} aria-hidden="true" />
            </span>
            <h1 className="text-[24px] leading-8 font-semibold text-ink">
              {t("authRecovery.reset.expiredTitle")}
            </h1>
          </div>
          <p className="text-[14px] leading-6 text-ink-secondary">
            {t("authRecovery.reset.expiredDescription")}
          </p>
          <div className="flex w-full flex-col items-center gap-5 pt-2">
            <Link to={PATHS.AUTH.FORGOT_PASSWORD} className="w-full">
              <Button variant="primary" size="md" className="w-full">
                {t("authRecovery.reset.requestNewLink")}
              </Button>
            </Link>
            <RecoveryBackToLogin />
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="relative flex w-full max-w-[420px] sm:max-w-[440px] flex-col gap-5"
        >
          <LanguageSwitcher className="self-end sm:absolute sm:right-0 sm:top-0" />
          <AuthFormHeading
            title={t("authRecovery.reset.title")}
            subtitle={t("authRecovery.reset.subtitle")}
          />

          {error && <FormMessage tone="error">{error}</FormMessage>}

          <AuthPasswordField
            id="reset-password"
            label={t("authRecovery.reset.passwordLabel")}
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t("authRecovery.reset.passwordPlaceholder")}
          />
          <AuthPasswordField
            id="reset-password-confirm"
            label={t("authRecovery.reset.confirmLabel")}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t("authRecovery.reset.confirmPlaceholder")}
          />

          <div className="flex w-full flex-col items-center gap-8">
            <AuthSubmitButton disabled={loading}>
              {loading ? t("authRecovery.reset.submitting") : t("authRecovery.reset.submit")}
            </AuthSubmitButton>
            <RecoveryBackToLogin />
          </div>
        </form>
      )}
    </AuthSplitLayout>
  );
}
