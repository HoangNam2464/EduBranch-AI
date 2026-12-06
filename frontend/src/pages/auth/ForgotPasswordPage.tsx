import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { CheckCircle2 } from "lucide-react";
import { Button, LanguageSwitcher, cx, FOCUS_RING } from "@/components/ds";
import { authService } from "@/services/authService";
import { PATHS } from "@/routes/paths";
import { FormMessage } from "@/pages/auth/components/FormMessage";
import {
  AuthFormHeading,
  AuthSplitLayout,
  AuthSubmitButton,
  AuthTextField,
} from "@/pages/auth/components/AuthLayout";
import showcaseImage from "@/pages/auth/assets/showcase-recovery.webp";

/**
 * "Quay lại đăng nhập" (Figma "Account switch" inside "Primary action"):
 * Regular 15/22 text-secondary, centred, 32 below the button.
 */
export function RecoveryBackToLogin() {
  const { t } = useTranslation();
  return (
    <Link
      to={PATHS.AUTH.LOGIN}
      className={cx(
        "rounded-eb-sm text-[15px] leading-[22px] font-normal text-ink-secondary hover:text-ink hover:underline",
        FOCUS_RING,
      )}
    >
      {t("authRecovery.backToLogin")}
    </Link>
  );
}

/**
 * 00.3b · Quên mật khẩu · Nhập email & Đã gửi liên kết (Figma 08, node 483:20016).
 * Spec 021 (#6, A6): wired to `POST /api/v1/auth/forgot-password` with anti-enumeration
 * confirmation state and rate-limit / network error handling.
 */
export function ForgotPasswordPage() {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError(t("g1.errors.emailRequired"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError(t("g1.errors.invalidData"));
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const locale = i18n.resolvedLanguage === "en" ? "en" : "vi";
      await authService.forgotPassword(trimmed, locale);
      setSubmittedEmail(trimmed);
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 429) {
        setError(t("g1.errors.tooManyAttempts"));
      } else if (isAxiosError(err) && !err.response) {
        setError(t("g1.errors.network"));
      } else {
        setError(t("g1.errors.generic"));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout showcaseImage={showcaseImage}>
      {submittedEmail ? (
        <div className="relative flex w-full max-w-[420px] sm:max-w-[440px] flex-col gap-5">
          <LanguageSwitcher className="self-end sm:absolute sm:right-0 sm:top-0" />
          <div className="flex items-center gap-3">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-eb-lg bg-selected text-primary">
              <CheckCircle2 size={22} aria-hidden="true" />
            </span>
            <h1 className="text-[24px] leading-8 font-semibold text-ink">
              {t("authRecovery.forgot.sentTitle")}
            </h1>
          </div>

          <p className="text-[14px] leading-6 text-ink-secondary">
            {t("authRecovery.forgot.sentDescription", { email: submittedEmail })}
          </p>

          <div className="rounded-eb-lg border border-line bg-canvas p-4 text-[13px] leading-5 text-ink-secondary">
            {t("authRecovery.forgot.sentHint")}
          </div>

          <div className="flex w-full flex-col items-center gap-5 pt-2">
            <Button
              variant="secondary"
              size="md"
              className="w-full"
              onClick={() => {
                setSubmittedEmail(null);
                setError(null);
              }}
            >
              {t("authRecovery.forgot.tryAnotherEmail")}
            </Button>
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
            title={t("authRecovery.forgot.title")}
            subtitle={t("authRecovery.forgot.subtitle")}
          />

          {error && <FormMessage tone="error">{error}</FormMessage>}

          <AuthTextField
            id="forgot-email"
            label={t("authRecovery.forgot.emailLabel")}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t("authRecovery.forgot.emailPlaceholder")}
          />

          <div className="flex w-full flex-col items-center gap-8">
            <AuthSubmitButton disabled={loading}>
              {loading ? t("authRecovery.forgot.submitting") : t("authRecovery.forgot.submit")}
            </AuthSubmitButton>
            <RecoveryBackToLogin />
          </div>
        </form>
      )}
    </AuthSplitLayout>
  );
}
