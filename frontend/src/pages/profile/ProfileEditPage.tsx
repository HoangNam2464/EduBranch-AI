import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { BookOpen, ChevronRight, KeyRound } from "lucide-react";
import {
  Button,
  Dialog,
  Field,
  SectionHeading,
  StatusPill,
  Toast,
  ToastRegion,
  cx,
  FOCUS_RING,
} from "@/components/ds";
import { ErrorState, SkeletonLine, SkeletonRegion } from "@/components/feedback";
import { PATHS, withQuery } from "@/routes/paths";
import { authService } from "@/services/authService";
import { userService } from "@/services/userService";
import { courseService } from "@/services/courseService";
import type { UserProfile } from "@/services/mappers/user";
import type { EnrolledCourse } from "@/services/mappers/course";
import {
  FACULTY_CATALOG,
  OTHER_FACULTY_KEY,
  resolveDepartmentLabel,
  resolveFacultyKey,
} from "@/types";
import { useAuthStore } from "@/stores/authStore";
import { initialsOf } from "@/layouts/shell/shellRoutes";
import { groupCaseFamilies } from "@/pages/cases/caseUi";
import { formatDate } from "@/pages/profile/components/calendar";
import {
  describeTodo,
  httpStatusOf,
  lecturerTodos,
  materialReadiness,
  useLecturerCourseCases,
  type CourseWithCases,
  type LoadState,
} from "@/pages/statistics/useLecturerCourseCases";

/*
 * Account Profile & Settings — Lecturer, Student, and Admin profile.
 * Data: `GET /users/me` and `PATCH /users/me`.
 * For lecturers: `GET /courses` + `GET /courses/:id/cases` + `GET /courses/:id/materials`.
 * For students: `GET /student/courses`.
 */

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

function useStudentCourses() {
  const [state, setState] = useState<LoadState<EnrolledCourse[]>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    courseService.getStudentCourses().then(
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

function Card({ title, className, children }: { title?: string; className?: string; children: ReactNode }) {
  return (
    <section className={cx("flex min-w-0 flex-col gap-5 rounded-eb-xl bg-surface p-6 shadow-eb-card", className)} aria-label={title}>
      {title && <SectionHeading title={title} />}
      {children}
    </section>
  );
}

function Note({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("rounded-eb-lg bg-canvas p-4 text-[13px] leading-5 text-ink-secondary", className)}>{children}</p>;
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

function SecurityAndLanguageCard() {
  const { t, i18n } = useTranslation();
  const activeLang: "vi" | "en" = i18n.resolvedLanguage === "en" ? "en" : "vi";
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [passwordToast, setPasswordToast] = useState(false);

  useEffect(() => {
    if (!passwordToast) return;
    const timer = window.setTimeout(() => setPasswordToast(false), 4000);
    return () => window.clearTimeout(timer);
  }, [passwordToast]);

  return (
    <>
      {passwordToast && (
        <ToastRegion>
          <Toast
            type="success"
            title={t("authRecovery.reset.successTitle")}
            onClose={() => setPasswordToast(false)}
            closeLabel={t("g2.common.close")}
          />
        </ToastRegion>
      )}
      <Card title={t("g4.profile.language")}>
        <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-5 text-ink-secondary">{t("g4.profile.languageDesc")}</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => void i18n.changeLanguage("vi")}
              aria-pressed={activeLang === "vi"}
              className={cx(
                "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-eb-md border px-4 py-2 text-[14px] font-medium transition-colors",
                FOCUS_RING,
                activeLang === "vi"
                  ? "border-primary bg-selected text-primary shadow-[inset_0_0_0_0.5px_var(--color-primary)]"
                  : "border-line bg-surface text-ink hover:bg-canvas",
              )}
            >
              {t("g4.profile.languageVi")}
            </button>
            <button
              type="button"
              onClick={() => void i18n.changeLanguage("en")}
              aria-pressed={activeLang === "en"}
              className={cx(
                "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-eb-md border px-4 py-2 text-[14px] font-medium transition-colors",
                FOCUS_RING,
                activeLang === "en"
                  ? "border-primary bg-selected text-primary shadow-[inset_0_0_0_0.5px_var(--color-primary)]"
                  : "border-line bg-surface text-ink hover:bg-canvas",
              )}
            >
              {t("g4.profile.languageEn")}
            </button>
          </div>
        </div>

        <span aria-hidden="true" className="h-px bg-line-soft" />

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
            <span>{t("authRecovery.forgot.title")}</span>
          </button>
        </div>
      </Card>

      <ChangePasswordDialog
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onSuccess={() => setPasswordToast(true)}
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
  const [selectedLang, setSelectedLang] = useState<"vi" | "en">(
    (i18n.resolvedLanguage === "en" ? "en" : "vi") as "vi" | "en",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFullName(profile.fullName);
      setStudentCode(profile.studentCode ?? "");
      const nextDept = initialDepartmentSelection(profile.department);
      setDepartmentKey(nextDept.selectValue);
      setCustomDepartment(nextDept.customValue);
      setSelectedLang((i18n.resolvedLanguage === "en" ? "en" : "vi") as "vi" | "en");
      setError(null);
    }
  }, [open, profile, i18n.resolvedLanguage]);

  const handleLanguageChange = (lang: "vi" | "en") => {
    setSelectedLang(lang);
    void i18n.changeLanguage(lang);
  };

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
          language: selectedLang,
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
      description={t("g4.profile.editProfileDesc")}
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

        <div className="flex flex-col gap-2">
          <label className="text-[13px] font-medium text-ink-secondary">{t("g4.profile.language")}</label>
          <p className="text-[12px] text-ink-secondary">{t("g4.profile.languageDesc")}</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => handleLanguageChange("vi")}
              className={cx(
                "flex flex-1 items-center justify-center gap-2 rounded-eb-md border px-4 py-2 text-[14px] font-medium transition-colors",
                FOCUS_RING,
                selectedLang === "vi"
                  ? "border-primary bg-selected font-semibold text-primary"
                  : "border-line bg-surface text-ink hover:bg-canvas",
              )}
            >
              {t("g4.profile.languageVi")}
            </button>
            <button
              type="button"
              onClick={() => handleLanguageChange("en")}
              className={cx(
                "flex flex-1 items-center justify-center gap-2 rounded-eb-md border px-4 py-2 text-[14px] font-medium transition-colors",
                FOCUS_RING,
                selectedLang === "en"
                  ? "border-primary bg-selected font-semibold text-primary"
                  : "border-line bg-surface text-ink hover:bg-canvas",
              )}
            >
              {t("g4.profile.languageEn")}
            </button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

/* ───────────────────────── Unified Account Card (Lecturer / Student / Admin) ───────────────────────── */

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
  courses,
  onEdit,
}: {
  profile: UserProfile;
  courses: LoadState<CourseWithCases[]> | null;
  onEdit?: () => void;
}) {
  const { t } = useTranslation();
  const role = t(roleLabelKey(profile.role));
  const joined = formatDate(profile.joinedAt);
  const active = courses?.status === "ready" ? courses.data.filter(({ course }) => course.active) : [];
  const codes = active.map(({ course }) => course.courseCode).filter(Boolean).join(" · ");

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

        {courses && (
          <AccountDetailRow label={t("g4.profile.teaching")}>
            {courses.status === "ready" ? (
              <span className="inline-flex flex-wrap items-center gap-2 sm:justify-end">
                <span>{t("g4.profile.teachingCount", { count: active.length })}</span>
                {codes && (
                  <StatusPill tone="info" size="xs">
                    {codes}
                  </StatusPill>
                )}
              </span>
            ) : courses.status === "loading" ? (
              <SkeletonRegion className="inline-flex h-5 items-center">
                <SkeletonLine width={120} size="sm" />
              </SkeletonRegion>
            ) : (
              <span className="text-[12px] leading-4 font-normal text-error-text">
                {t("g4.profile.coursesError")}
              </span>
            )}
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

/* ───────────────────────── 09.1 Lecturer ───────────────────────── */

function MaterialReadiness({ percent }: { percent: number | null }) {
  const { t } = useTranslation();
  const value = percent ?? 0;
  return (
    <span className="flex min-w-0 items-center gap-2 sm:w-[220px] 2xl:w-[250px] 2xl:shrink-0">
      <span
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-label={t("g4.profile.materialsReady", { percent: value })}
        className="relative flex h-5 w-[108px] shrink-0 rounded-full bg-selected p-1"
      >
        {value > 0 && (
          <>
            <span className="h-3 rounded-[10px] bg-accent" style={{ width: `${value}%` }} />
            <span
              aria-hidden="true"
              className="absolute top-[5px] size-2.5 rounded-full border border-accent bg-surface"
              style={{ left: `calc(4px + ${value}px - 7px)` }}
            />
          </>
        )}
      </span>
      <span className="truncate text-[12px] leading-4 tabular-nums text-ink">
        {percent === null ? t("g4.profile.noMaterials") : t("g4.profile.materialsReady", { percent })}
      </span>
    </span>
  );
}

function CourseRow({ item }: { item: CourseWithCases }) {
  const { t } = useTranslation();
  const { course, cases } = item;
  const caseFamilyCount = groupCaseFamilies(cases).length;

  return (
    <li className="flex min-h-20 flex-wrap items-center gap-4 rounded-eb-lg bg-canvas p-4 2xl:flex-nowrap">
      <span aria-hidden="true" className="inline-flex size-12 shrink-0 items-center justify-center rounded-eb-md bg-selected">
        <BookOpen size={20} absoluteStrokeWidth strokeWidth={1.7} className="text-link" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5 2xl:w-[180px] 2xl:flex-none">
        {course.courseCode && (
          <StatusPill tone="info" size="xs">
            {course.courseCode}
          </StatusPill>
        )}
        <p className="line-clamp-2 text-[15px] leading-5 font-medium text-ink">{course.name}</p>
      </div>
      <div className="flex w-full flex-wrap items-center justify-between gap-3 2xl:w-auto 2xl:min-w-0 2xl:flex-1 2xl:flex-nowrap 2xl:justify-end 2xl:gap-5">
        <MaterialReadiness percent={materialReadiness(item.materials)} />
        <span className="flex shrink-0 items-center 2xl:w-24">
          <StatusPill tone={course.active ? "success" : "neutral"} size="xs">
            {t(course.active ? "g4.profile.courseActive" : "g4.profile.courseInactive")}
          </StatusPill>
        </span>
        <p className="text-right text-[15px] leading-5 font-semibold tabular-nums text-link 2xl:w-[120px]">
          {caseFamilyCount > 0 ? t("g4.profile.caseCount", { count: caseFamilyCount }) : t("g4.profile.noCases")}
        </p>
      </div>
    </li>
  );
}

function LecturerProfile({ profile, onEdit }: { profile: UserProfile; onEdit: () => void }) {
  const { t } = useTranslation();
  const { state, retry } = useLecturerCourseCases({ withMaterials: true });

  let courseList: ReactNode;
  if (state.status === "loading") {
    courseList = (
      <SkeletonRegion className="flex h-24 flex-col justify-center gap-2 rounded-eb-lg bg-canvas p-4">
        <SkeletonLine width="30%" />
        <SkeletonLine width="50%" size="sm" />
      </SkeletonRegion>
    );
  } else if (state.status === "error") {
    courseList = (
      <ErrorState
        framed={false}
        title={t("g4.profile.coursesError")}
        onRetry={retry}
        errorCode={state.code}
        occurredAt={state.at}
        className="self-center"
      />
    );
  } else if (state.data.length === 0) {
    courseList = <Note>{t("g4.profile.noCourses")}</Note>;
  } else {
    courseList = (
      <ul className="flex flex-col gap-3">
        {state.data.map((item) => (
          <CourseRow key={item.course.id} item={item} />
        ))}
      </ul>
    );
  }

  const todos = state.status === "ready" ? lecturerTodos(state.data) : [];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
        <AccountCard profile={profile} courses={state} onEdit={onEdit} />
        <Card title={t("g4.profile.teachingTitle")}>{courseList}</Card>
      </div>
      <aside className="flex min-w-0 flex-col gap-5 lg:col-span-5">
        <SecurityAndLanguageCard />
        <Card title={t("g4.profile.todoTitle")}>
          {state.status !== "ready" ? (
            <SkeletonRegion className="flex flex-col gap-2">
              <SkeletonLine width="60%" />
            </SkeletonRegion>
          ) : todos.length === 0 ? (
            <Note>{t("g4.dashboard.todoEmpty")}</Note>
          ) : (
            <ul className="flex flex-col gap-3">
              {todos.map((todo) => {
                const text = describeTodo(todo, t, "profile");
                return (
                  <li key={todo.key} className="flex flex-col gap-2 rounded-eb-lg bg-canvas p-3.5">
                    <span className="flex items-center gap-2">
                      <span aria-hidden="true" className="inline-flex size-5 items-center justify-center rounded-eb-sm bg-selected">
                        <BookOpen size={12} absoluteStrokeWidth strokeWidth={1.2} className="text-link" />
                      </span>
                      <span className="truncate text-[12px] leading-4 text-ink-secondary">{todo.courseName}</span>
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="truncate text-[14px] leading-5 font-medium text-ink">{text.title}</span>
                      <span className="text-[12px] leading-4 text-ink-secondary">{text.meta}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </aside>
    </div>
  );
}

/* ───────────────────────── 09.2 Student ───────────────────────── */

function StudentCourseRow({ item }: { item: EnrolledCourse }) {
  const { t } = useTranslation();
  const hasCounts = typeof item.publishedCasesCount === "number";
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 rounded-eb-lg bg-canvas p-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span aria-hidden="true" className="inline-flex size-11 shrink-0 items-center justify-center rounded-eb-md bg-selected">
          <BookOpen size={20} absoluteStrokeWidth strokeWidth={1.5} className="text-link" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            {item.courseCode && (
              <StatusPill tone="info" size="xs">
                {item.courseCode}
              </StatusPill>
            )}
            <p className="truncate text-[15px] leading-5 font-medium text-ink">{item.name}</p>
          </div>
          {item.lecturerName ? (
            <p className="truncate text-[12px] leading-4 text-ink-secondary">
              {t("g2.courses.details.infoLecturer", { name: item.lecturerName })}
            </p>
          ) : (
            item.description && (
              <p className="line-clamp-1 text-[12px] leading-4 text-ink-secondary">{item.description}</p>
            )
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {hasCounts && (
          <StatusPill tone="neutral" size="xs" className="tabular-nums">
            {`${item.completedCasesCount ?? 0}/${item.publishedCasesCount ?? 0}`}
          </StatusPill>
        )}
        <Button
          size="sm"
          variant="secondary"
          trailingIcon={ChevronRight}
          to={withQuery(PATHS.STUDENT.ROOT, { courseId: item.id })}
        >
          {t("g5.courses.viewCases")}
        </Button>
      </div>
    </li>
  );
}

function StudentProfile({ profile, onEdit }: { profile: UserProfile; onEdit: () => void }) {
  const { t } = useTranslation();
  const { state: coursesState, retry: retryCourses } = useStudentCourses();

  let coursesContent: ReactNode;
  if (coursesState.status === "loading") {
    coursesContent = (
      <SkeletonRegion className="flex h-20 flex-col justify-center gap-2 rounded-eb-lg bg-canvas p-4">
        <SkeletonLine width="30%" />
        <SkeletonLine width="50%" size="sm" />
      </SkeletonRegion>
    );
  } else if (coursesState.status === "error") {
    coursesContent = (
      <ErrorState
        framed={false}
        title={t("g4.profile.coursesError")}
        onRetry={retryCourses}
        errorCode={coursesState.code}
        occurredAt={coursesState.at}
        className="self-center"
      />
    );
  } else if (coursesState.data.length === 0) {
    coursesContent = <Note>{t("g4.profile.noCourses")}</Note>;
  } else {
    coursesContent = (
      <ul className="flex flex-col gap-3">
        {coursesState.data.map((item) => (
          <StudentCourseRow key={item.id} item={item} />
        ))}
      </ul>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 pb-5 lg:grid-cols-12 lg:items-start">
      <div className="min-w-0 lg:col-span-5">
        <AccountCard profile={profile} courses={null} onEdit={onEdit} />
      </div>
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
        <Card title={t("g4.profile.myCoursesTitle")}>{coursesContent}</Card>
        <SecurityAndLanguageCard />
      </div>
    </div>
  );
}

/* ───────────────────────── Page ───────────────────────── */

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
      {profile.role === "LECTURER" ? (
        <LecturerProfile profile={profile} onEdit={() => setIsEditOpen(true)} />
      ) : profile.role === "STUDENT" ? (
        <StudentProfile profile={profile} onEdit={() => setIsEditOpen(true)} />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 lg:col-span-7">
            <AccountCard profile={profile} courses={null} onEdit={() => setIsEditOpen(true)} />
          </div>
          <aside className="min-w-0 lg:col-span-5">
            <SecurityAndLanguageCard />
          </aside>
        </div>
      )}

      <EditProfileDialog
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        profile={profile}
        onProfileUpdated={(updated) => setCurrentProfile(updated)}
      />
    </>
  );
}
