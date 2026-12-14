import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { KeyRound } from "lucide-react";
import {
  Button,
  Dialog,
  Field,
  SectionHeading,
  StatusPill,
  cx,
  FOCUS_RING,
} from "@/components/ds";
import { ErrorState, SkeletonLine, SkeletonRegion } from "@/components/feedback";
import { PATHS } from "@/routes/paths";
import { authService } from "@/services/authService";
import { userService } from "@/services/userService";
import type { UserProfile } from "@/services/mappers/user";
import {
  FACULTY_CATALOG,
  OTHER_FACULTY_KEY,
  resolveDepartmentLabel,
  resolveFacultyKey,
} from "@/types";
import { useAuthStore } from "@/stores/authStore";
import { initialsOf } from "@/layouts/shell/shellRoutes";
import { formatDate } from "@/pages/profile/components/calendar";
import { httpStatusOf, type LoadState } from "@/pages/statistics/useLecturerCourseCases";

function useMyProfile() {
  const [state, setState] = useState<LoadState<UserProfile>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    userService.getMyProfile().then(
      (data) => !cancelled && setState({ status: "ready", data }),
      (error: unknown) => !cancelled && setState({ status: "error", code: httpStatusOf(error), at: new Date() }),
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);
  return {
    state,
    retry: () => {
      setState({ status: "loading" });
      setAttempt((n) => n + 1);
    },
  };
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-eb-xl bg-surface p-6 shadow-eb-card" aria-label={title}>
      <SectionHeading title={title} />
      {children}
    </section>
  );
}

function ChangePasswordDialog({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useTranslation();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setError(null);
      setSaving(false);
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword) {
      setError(t("g1.errors.passwordRequired"));
      return;
    }
    if (newPassword.length < 8) {
      setError(t("g1.errors.passwordMin"));
      return;
    }
    if (new TextEncoder().encode(newPassword).length > 72) {
      setError(t("g1.errors.invalidData"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t("g1.errors.passwordMismatch"));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await authService.changePassword(currentPassword, newPassword);
      onClose();
      onSuccess();
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        if (!err.response || err.response.status >= 502) {
          setError(t("g1.errors.network"));
        } else if (err.response.status === 429) {
          setError(t("g1.errors.tooManyAttempts"));
        } else {
          const code = (err.response.data as { code?: string } | undefined)?.code;
          if (code === "INVALID_CURRENT_PASSWORD" || err.response.status === 401) {
            setError(t("g6.logs.reasons.BAD_PASSWORD"));
          } else if (code === "PASSWORD_NOT_SET") {
            setError(t("authRecovery.unavailable"));
          } else if (err.response.status === 400) {
            setError(t("g1.errors.invalidData"));
          } else {
            setError(t("g1.errors.generic"));
          }
        }
      } else {
        setError(t("g1.errors.generic"));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !saving && onClose()}
      title={t("authRecovery.reset.title")}
      description={t("authRecovery.reset.subtitle")}
      width={480}
      confirmLabel={saving ? t("authRecovery.reset.submitting") : t("authRecovery.reset.submit")}
      confirmDisabled={saving || !currentPassword || !newPassword || !confirmPassword}
      cancelLabel={t("g4.profile.cancel")}
      onConfirm={() => void handleSubmit()}
    >
      <div className="flex flex-col gap-4 py-2">
        {error && (
          <div
            role="alert"
            className="rounded-eb-md border border-error-border bg-error-bg p-3 text-[13px] leading-5 text-error-text"
          >
            {error}
          </div>
        )}
        <Field
          type="password"
          autoComplete="current-password"
          label={t("g1.oauth.currentPasswordLabel")}
          value={currentPassword}
          onChange={(e) => {
            setCurrentPassword(e.target.value);
            if (error) setError(null);
          }}
          maxLength={128}
          required
        />
        <Field
          type="password"
          autoComplete="new-password"
          label={t("authRecovery.reset.passwordLabel")}
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            if (error) setError(null);
          }}
          minLength={8}
          maxLength={128}
          required
        />
        <Field
          type="password"
          autoComplete="new-password"
          label={t("authRecovery.reset.confirmLabel")}
          placeholder={t("authRecovery.reset.confirmPlaceholder")}
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (error) setError(null);
          }}
          minLength={8}
          maxLength={128}
          required
        />
      </div>
    </Dialog>
  );
}

function SecurityCard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  function signInAgain() {
    const { user, logout } = useAuthStore.getState();
    const loginPath = user?.role === "ADMIN" ? PATHS.AUTH.ADMIN_LOGIN : PATHS.AUTH.LOGIN;
    logout();
    navigate(loginPath, { replace: true, state: { passwordUpdated: true } });
  }

  return (
    <>
      <Card title={t("authRecovery.forgot.title")}>
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setChangePasswordOpen(true)}
            className={cx(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-eb-sm py-1 text-[13px] leading-5 font-medium text-link hover:underline",
              FOCUS_RING,
            )}
          >
            <KeyRound size={15} aria-hidden="true" />
            <span>{t("authRecovery.reset.title")}</span>
          </button>
        </div>
      </Card>

      <ChangePasswordDialog
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onSuccess={signInAgain}
      />
    </>
  );
}

function roleLabelKey(role: UserProfile["role"]): string {
  return role === "LECTURER"
    ? "g4.profile.roles.lecturer"
    : role === "STUDENT"
      ? "g4.profile.roles.student"
      : "g4.profile.roles.admin";
}

/** Initials tile used where Figma shows a portrait (the API has no avatar). */
function Portrait({ name, className }: { name: string; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex shrink-0 select-none items-center justify-center bg-selected font-semibold text-link",
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}

/* ───────────────────────── Edit Profile Dialog ───────────────────────── */

interface EditProfileDialogProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  onProfileUpdated: (updated: UserProfile) => void;
}

function initialDepartmentSelection(rawDepartment?: string | null): {
  selectValue: string;
  customValue: string;
} {
  const trimmed = (rawDepartment ?? "").trim();
  if (!trimmed) return { selectValue: "", customValue: "" };
  const matchedKey = resolveFacultyKey(trimmed);
  if (matchedKey && matchedKey !== OTHER_FACULTY_KEY) {
    return { selectValue: matchedKey, customValue: "" };
  }
  return { selectValue: OTHER_FACULTY_KEY, customValue: trimmed };
}

function EditProfileDialog({ open, onClose, profile, onProfileUpdated }: EditProfileDialogProps) {
  const { t, i18n } = useTranslation();
  const [fullName, setFullName] = useState(profile.fullName);
  const [studentCode, setStudentCode] = useState(profile.studentCode ?? "");
  const initDept = initialDepartmentSelection(profile.department);
  const [departmentKey, setDepartmentKey] = useState(initDept.selectValue);
  const [customDepartment, setCustomDepartment] = useState(initDept.customValue);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFullName(profile.fullName);
      setStudentCode(profile.studentCode ?? "");
      const nextDept = initialDepartmentSelection(profile.department);
      setDepartmentKey(nextDept.selectValue);
      setCustomDepartment(nextDept.customValue);
      setError(null);
    }
  }, [open, profile]);

  const handleSave = async () => {
    const trimmed = fullName.trim();
    if (!trimmed) {
      setError(t("g4.profile.fullNameRequired"));
      return;
    }

    const trimmedStudentCode = studentCode.trim();
    if (profile.role === "STUDENT" && !trimmedStudentCode) {
      setError(t("g1.errors.studentIdRequired"));
      return;
    }

    const finalDepartment =
      departmentKey === OTHER_FACULTY_KEY
        ? customDepartment.trim()
        : departmentKey.trim();
    if (profile.role === "LECTURER" && !finalDepartment) {
      setError(t("g1.errors.departmentRequired"));
      return;
    }

    setSaving(true);
    setError(null);

    try {
      let updatedUser: UserProfile;
      try {
        updatedUser = await userService.updateMyProfile({
          fullName: trimmed,
          language: i18n.resolvedLanguage === "en" ? "en" : "vi",
          ...(profile.role === "STUDENT" && trimmedStudentCode
            ? { studentCode: trimmedStudentCode }
            : {}),
          ...(finalDepartment ? { department: finalDepartment } : {}),
        });
      } catch (err: unknown) {
        const status = httpStatusOf(err);
        if (status === 404 || status === 501 || status === 502) {
          updatedUser = {
            ...profile,
            fullName: trimmed,
            ...(profile.role === "STUDENT" ? { studentCode: trimmedStudentCode } : {}),
            ...(finalDepartment ? { department: finalDepartment } : {}),
          };
        } else {
          throw err;
        }
      }

      onProfileUpdated(updatedUser);
      const currentUser = useAuthStore.getState().user;
      if (currentUser) {
        useAuthStore.getState().setUser({
          ...currentUser,
          fullName: updatedUser.fullName,
          ...(updatedUser.studentCode !== undefined
            ? { studentCode: updatedUser.studentCode }
            : {}),
          ...(updatedUser.department !== undefined
            ? { department: updatedUser.department }
            : {}),
        });
      }
      onClose();
    } catch {
      setError(t("g4.profile.saveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("g4.profile.editProfileTitle")}
      width={520}
      confirmLabel={saving ? t("g4.profile.saving") : t("g4.profile.saveChanges")}
      confirmDisabled={saving || !fullName.trim()}
      cancelLabel={t("g4.profile.cancel")}
      onConfirm={() => void handleSave()}
    >
      <div className="flex flex-col gap-4 py-2">
        {error && (
          <div role="alert" className="rounded-eb-md border border-error-border bg-error-bg p-3 text-[13px] leading-5 text-error-text">
            {error}
          </div>
        )}

        <Field
          label={t("g4.profile.fullName")}
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (error) setError(null);
          }}
          placeholder={t("g4.profile.fullNamePlaceholder")}
          required
        />

        {profile.role === "STUDENT" && (
          <Field
            label={t("g4.profile.studentCode")}
            value={studentCode}
            onChange={(e) => {
              setStudentCode(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t("g1.register.studentIdPlaceholder")}
            required
          />
        )}

        {(profile.role === "LECTURER" || profile.role === "STUDENT") && (
          <div className="flex flex-col gap-2">
            <label htmlFor="profile-department-select" className="text-[13px] font-medium text-ink-secondary">
              {t("g4.profile.department")}
            </label>
            <select
              id="profile-department-select"
              value={departmentKey}
              onChange={(e) => {
                setDepartmentKey(e.target.value);
                if (e.target.value !== OTHER_FACULTY_KEY) setCustomDepartment("");
                if (error) setError(null);
              }}
              className="h-10 w-full rounded-eb-md border border-line-strong bg-surface px-3 text-[14px] text-ink focus:border-accent focus:shadow-eb-focus focus:outline-none"
            >
              <option value="">{t("g1.register.departmentSelectPlaceholder")}</option>
              {FACULTY_CATALOG.map(({ key }) => (
                <option key={key} value={key}>
                  {t(`g1.register.faculties.${key}`)}
                </option>
              ))}
            </select>
            {departmentKey === OTHER_FACULTY_KEY && (
              <Field
                label={t("g1.register.customDepartmentLabel")}
                value={customDepartment}
                onChange={(e) => {
                  setCustomDepartment(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={t("g1.register.customDepartmentPlaceholder")}
                required={profile.role === "LECTURER"}
              />
            )}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label className="text-[13px] font-medium text-ink-secondary">{t("g4.profile.email")}</label>
          <input
            type="text"
            readOnly
            disabled
            value={profile.email}
            className="h-10 w-full cursor-not-allowed select-none rounded-eb-md border border-line-soft bg-canvas px-3 text-[14px] text-ink-muted"
          />
          <p className="text-[12px] text-ink-secondary">{t("g4.profile.emailImmutable")}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[13px] font-medium text-ink-secondary">{t("g4.profile.role")}</label>
          <input
            type="text"
            readOnly
            disabled
            value={t(roleLabelKey(profile.role))}
            className="h-10 w-full cursor-not-allowed select-none rounded-eb-md border border-line-soft bg-canvas px-3 text-[14px] text-ink-muted"
          />
        </div>

      </div>
    </Dialog>
  );
}

function AccountDetailRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <dt className="shrink-0 text-[13px] leading-5 text-ink-secondary">{label}</dt>
      <dd className="min-w-0 text-[14px] leading-5 font-medium text-ink sm:text-right">{children}</dd>
    </div>
  );
}

function AccountCard({
  profile,
  onEdit,
}: {
  profile: UserProfile;
  onEdit?: () => void;
}) {
  const { t } = useTranslation();
  const role = t(roleLabelKey(profile.role));
  const joined = formatDate(profile.joinedAt);

  return (
    <section
      className="flex min-w-0 flex-col gap-5 rounded-eb-xl bg-surface p-6 shadow-eb-card"
      aria-label={t("g4.profile.accountLabel")}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Portrait
            name={profile.fullName}
            className="size-16 rounded-eb-lg text-[22px] leading-7"
          />
          <div className="flex min-w-0 flex-col gap-1.5">
            <h2 className="truncate text-[20px] leading-7 font-semibold tracking-[-0.01em] text-ink">
              {profile.fullName}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="info" size="xs">
                {role}
              </StatusPill>
              {profile.role === "LECTURER" && (
                <StatusPill
                  tone={
                    profile.lecturerVerificationStatus === "PENDING"
                      ? "warning"
                      : profile.lecturerVerificationStatus === "REJECTED"
                        ? "error"
                        : "success"
                  }
                  size="xs"
                >
                  {profile.lecturerVerificationStatus === "PENDING"
                    ? t("g1.pendingVerification.badgePending")
                    : profile.lecturerVerificationStatus === "REJECTED"
                      ? t("g1.pendingVerification.badgeRejected")
                      : t("g6.users.filterVerification.verified")}
                </StatusPill>
              )}
            </div>
          </div>
        </div>

        {onEdit && (
          <Button variant="secondary" size="sm" onClick={onEdit}>
            {t("g4.profile.editProfile")}
          </Button>
        )}
      </div>

      <dl className="divide-y divide-line-soft border-t border-line-soft pt-4">
        <AccountDetailRow label={t("g4.profile.email")}>
          <span className="flex flex-col gap-0.5 sm:items-end">
            <span className="truncate">{profile.email}</span>
            <span className="text-[12px] leading-4 font-normal text-ink-secondary">
              {t("g4.profile.emailImmutable")}
            </span>
          </span>
        </AccountDetailRow>

        {profile.role === "STUDENT" && (
          <AccountDetailRow label={t("g4.profile.studentCode")}>
            <span className="tabular-nums">{profile.studentCode || "—"}</span>
          </AccountDetailRow>
        )}

        {(profile.role === "LECTURER" || Boolean(profile.department)) && (
          <AccountDetailRow label={t("g4.profile.department")}>
            <span>{resolveDepartmentLabel(profile.department, t) || "—"}</span>
          </AccountDetailRow>
        )}

        <AccountDetailRow label={t("g4.profile.role")}>{role}</AccountDetailRow>

        <AccountDetailRow label={t("g4.profile.joined")}>
          <span className="tabular-nums">{joined}</span>
        </AccountDetailRow>
      </dl>
    </section>
  );
}

export function ProfileEditPage() {
  const { t } = useTranslation();
  const { state, retry } = useMyProfile();
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  useEffect(() => {
    if (state.status === "ready") {
      setCurrentProfile(state.data);
    }
  }, [state]);

  if (state.status === "loading" && !currentProfile) {
    return (
      <SkeletonRegion className="flex gap-5 rounded-eb-xl bg-surface p-6 shadow-eb-card">
        <span className="size-16 shrink-0 rounded-eb-lg bg-selected" />
        <span className="flex flex-1 flex-col gap-3">
          <SkeletonLine width="40%" />
          <SkeletonLine width="60%" size="sm" />
        </span>
      </SkeletonRegion>
    );
  }
  if (state.status === "error" && !currentProfile) {
    return (
      <div className="flex flex-1 flex-col pb-5">
        <ErrorState title={t("g4.profile.loadError")} onRetry={retry} errorCode={state.code} occurredAt={state.at} />
      </div>
    );
  }

  const profile = currentProfile ?? (state.status === "ready" ? state.data : null);
  if (!profile) return null;

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <AccountCard profile={profile} onEdit={() => setIsEditOpen(true)} />
        </div>
        <aside className="min-w-0 lg:col-span-5">
          {profile.role !== "ADMIN" && <SecurityCard />}
        </aside>
      </div>

      <EditProfileDialog
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        profile={profile}
        onProfileUpdated={(updated) => setCurrentProfile(updated)}
      />
    </>
  );
}
