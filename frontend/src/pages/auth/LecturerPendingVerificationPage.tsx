import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Clock from "lucide-react/icons/clock";
import LogOut from "lucide-react/icons/log-out";
import RefreshCw from "lucide-react/icons/refresh-cw";
import ShieldAlert from "lucide-react/icons/shield-alert";
import { Button } from "@/components/ds/Button";
import { LanguageSwitcher } from "@/components/ds/LanguageSwitcher";
import { StatusPill } from "@/components/ds/StatusPill";
import { LogoMark } from "@/components/brand/LogoMark";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import { PATHS } from "@/routes/paths";
import { resolveDepartmentLabel, type User } from "@/types";

export interface LecturerPendingVerificationContentProps {
  user: User | null;
  checking?: boolean;
  statusMessage?: string | null;
  onRefreshStatus?: () => void;
  onSignOut?: () => void;
}

export function LecturerPendingVerificationContent({
  user,
  checking = false,
  statusMessage = null,
  onRefreshStatus,
  onSignOut,
}: LecturerPendingVerificationContentProps) {
  const { t } = useTranslation();
  const isRejected = user?.lecturerVerificationStatus === "REJECTED";
  const departmentLabel = resolveDepartmentLabel(user?.department, t);

  return (
    <div className="flex min-h-screen flex-col bg-canvas px-4 py-6 sm:px-8">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-lg font-medium text-ink">{t("common.appName")}</span>
        </div>
        <LanguageSwitcher />
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center py-8">
        <section className="flex w-full flex-col gap-6 rounded-eb-xl bg-surface p-6 sm:p-8 shadow-eb-card">
          <div className="flex items-start justify-between gap-4">
            <span
              className={`inline-flex size-12 shrink-0 items-center justify-center rounded-eb-lg ${
                isRejected
                  ? "bg-error-bg text-error-text"
                  : "bg-warning-bg text-status-approved-text"
              }`}
            >
              {isRejected ? (
                <ShieldAlert size={24} aria-hidden="true" />
              ) : (
                <Clock size={24} aria-hidden="true" />
              )}
            </span>
            <StatusPill tone={isRejected ? "error" : "warning"} size="sm">
              {isRejected
                ? t("g1.pendingVerification.badgeRejected")
                : t("g1.pendingVerification.badgePending")}
            </StatusPill>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="text-[22px] leading-7 font-semibold text-ink">
              {isRejected
                ? t("g1.pendingVerification.rejectedTitle")
                : t("g1.pendingVerification.title")}
            </h1>
            <p className="text-[14px] leading-6 text-ink-secondary">
              {isRejected
                ? t("g1.pendingVerification.rejectedDescription")
                : t("g1.pendingVerification.description")}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 rounded-eb-lg border border-line bg-canvas p-4 text-[13px] leading-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-ink-secondary">{t("g1.form.fullName")}</span>
              <span className="truncate font-medium text-ink">{user?.fullName ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-ink-secondary">{t("g1.form.email")}</span>
              <span className="truncate font-medium text-ink">{user?.email ?? "—"}</span>
            </div>
            {departmentLabel && (
              <div className="flex items-center justify-between gap-3">
                <span className="shrink-0 text-ink-secondary">{t("g1.register.department")}</span>
                <span className="truncate text-right font-medium text-ink">
                  {departmentLabel}
                </span>
              </div>
            )}
          </div>

          {statusMessage && (
            <p className="rounded-eb-md bg-selected px-3.5 py-2.5 text-[13px] leading-5 text-primary">
              {statusMessage}
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              variant="primary"
              size="md"
              leadingIcon={RefreshCw}
              disabled={checking}
              onClick={onRefreshStatus}
              className="flex-1"
            >
              {checking
                ? t("g1.pendingVerification.checking")
                : t("g1.pendingVerification.checkStatus")}
            </Button>
            <Button
              variant="secondary"
              size="md"
              leadingIcon={LogOut}
              onClick={onSignOut}
            >
              {t("common.logout")}
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}

/**
 * `/lecturer/pending-verification` — Dedicated gate screen for self-registered
 * Lecturers awaiting Administrator verification (`Spec 021 A1 / OPD-008`).
 * All Lecturer business endpoints & routes remain locked (`403 LECTURER_NOT_VERIFIED`)
 * until an Administrator approves the account on `10.3`.
 */
export function LecturerPendingVerificationPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuthStore();
  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (user?.role === "LECTURER" && user.lecturerVerificationStatus === "VERIFIED") {
    return <Navigate to={PATHS.LECTURER.DASHBOARD} replace />;
  }

  const handleRefreshStatus = async () => {
    setChecking(true);
    setStatusMessage(null);
    try {
      const latest = await authService.getAuthMe();
      setUser(latest);
      if (latest.lecturerVerificationStatus === "VERIFIED") {
        navigate(PATHS.LECTURER.DASHBOARD, { replace: true });
        return;
      }
      setStatusMessage(
        latest.lecturerVerificationStatus === "REJECTED"
          ? t("g1.pendingVerification.stillRejected")
          : t("g1.pendingVerification.stillPending"),
      );
    } catch {
      setStatusMessage(t("g1.errors.network"));
    } finally {
      setChecking(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore if session already expired
    }
    logout();
    navigate(PATHS.AUTH.LOGIN, { replace: true });
  };

  return (
    <LecturerPendingVerificationContent
      user={user}
      checking={checking}
      statusMessage={statusMessage}
      onRefreshStatus={() => void handleRefreshStatus()}
      onSignOut={() => void handleSignOut()}
    />
  );
}
