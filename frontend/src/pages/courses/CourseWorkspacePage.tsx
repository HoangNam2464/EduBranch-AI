import { isAxiosError } from "axios";
import { offeringLabel } from "@/pages/courses/courseLabel";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Archive,
  Ban,
  Check,
  CircleAlert,
  Clock,
  Copy,
  FileText,
  GitBranch,
  KeyRound,
  Pencil,
  Plus,
  RotateCw,
  Users,
} from "lucide-react";
import {
  Avatar,
  Button,
  Dialog,
  FOCUS_RING,
  NoticeBanner,
  SearchField,
  SectionHeading,
  StatusPill,
  Toast,
  ToastRegion,
  cx,
} from "@/components/ds";
import {
  ErrorState,
  NoResultsState,
  SkeletonBlock,
  SkeletonRegion,
  formatDateTime,
  isValidDate,
} from "@/components/feedback";
import { initialsOf } from "@/layouts/shell/shellRoutes";
import { useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { CasesPage } from "@/pages/cases/CasesPage";
import { formatDay, groupCaseFamilies } from "@/pages/cases/caseUi";
import { CourseFormDialog } from "@/pages/courses/CoursesPage";
import { courseDisplayLabel } from "@/pages/courses/Courses.helpers";
import {
  CourseWorkflowBar,
  type CourseWorkflowTab,
} from "@/pages/courses/components/CourseWorkflowBar";
import {
  courseVisual,
  loadCourseInsights,
  summarize,
  type CourseInsights,
} from "@/pages/courses/courseInsights";
import { LecturerFeedbackPage } from "@/pages/feedback/LecturerFeedbackPage";
import { MaterialsPage } from "@/pages/materials/MaterialsPage";
import { StatisticsPage } from "@/pages/statistics/StatisticsPage";
import { httpStatusOf } from "@/pages/statistics/useLecturerCourseCases";
import { buildPath, PATHS, withQuery } from "@/routes/paths";
import { courseService } from "@/services/courseService";
import { resolveDepartmentLabel, type Course, type CourseStudentItem } from "@/types";

const VALID_TABS: readonly CourseWorkflowTab[] = [
  "overview",
  "materials",
  "cases",
  "feedback",
  "statistics",
];

function parseCourseWorkspaceTab(raw: string | null): CourseWorkflowTab {
  if (raw && (VALID_TABS as readonly string[]).includes(raw)) {
    return raw as CourseWorkflowTab;
  }
  return "overview";
}

function InPlaceInviteCodeCard({
  courseId,
  courseActive,
  onErrorToast,
}: {
  courseId: string;
  courseActive: boolean;
  onErrorToast: (msg: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const [code, setCode] = useState<string | null>(null);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [hours, setHours] = useState(2);
  const formatDuration = (duration: number) => {
    const inDays = duration % 24 === 0;
    return new Intl.NumberFormat(i18n.language, {
      style: "unit", unit: inDays ? "day" : "hour", unitDisplay: "long",
    }).format(inDays ? duration / 24 : duration);
  };
  const [expires, setExpires] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!expires || !isActive) return;
    const timer = window.setTimeout(() => { setIsActive(false); setExpired(true); }, Math.max(0, Date.parse(expires) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expires, isActive]);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [confirmRotateOpen, setConfirmRotateOpen] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    courseService
      .getInviteCode(courseId)
      .then((res) => {
        if (!cancelled) {
          setExpired(!!res.expiresAt && !res.isActive && Date.parse(res.expiresAt) <= Date.now());
          setExpires(res.expiresAt ?? null);
          setCode(res.inviteCode);
          setIsActive(res.isActive);
        }
      })
      .catch(() => {
        if (!cancelled) onErrorToast(t("g2.courses.details.loadError"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [courseId, onErrorToast, t]);

  async function handleCopy() {
    if (!code || !isActive) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onErrorToast(t("g2.courses.details.copyError"));
    }
  }

  async function executeRotate() {
    setActionLoading(true);
    try {
      const res = await courseService.rotateInviteCode(courseId, hours);
      setExpired(false);
      setExpires(res.expiresAt ?? null);
      setCode(res.inviteCode);
      setIsActive(res.isActive);
      setConfirmRotateOpen(false);
    } catch {
      onErrorToast(t(code ? "g2.courses.details.rotateError" : "g2.courses.details.createError"));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDisable() {
    setActionLoading(true);
    try {
      const res = await courseService.disableInviteCode(courseId);
      setExpired(false);
      setExpires(res.expiresAt ?? null);
      setCode(res.inviteCode);
      setIsActive(res.isActive);
    } catch {
      onErrorToast(t("g2.courses.details.disableError"));
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="workspace-invite-heading"
      className="flex flex-col justify-between gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-eb-md bg-selected text-link">
              <KeyRound aria-hidden="true" size={16} strokeWidth={1.85} />
            </span>
            <h3 id="workspace-invite-heading" className="text-[15px] leading-5 font-semibold text-ink">
              {t("g2.courses.details.inviteCode")}
            </h3>
          </div>
          {code && (
            <StatusPill tone={isActive ? "success" : "warning"} size="xs">
              {isActive ? t("g6.users.status.active") : t(expired ? "g2.inviteExpired" : "g2.courses.details.codeDisabled")}
            </StatusPill>
          )}
        </div>

        <p className="text-[12.5px] leading-5 text-ink-secondary">
          {t("g2.courses.details.inviteCodeHelp")}
        </p>

        {expires && isActive && (
          <p className="text-sm font-medium text-ink" aria-live="polite">
            {t("g2.inviteUntil", { time: new Date(expires).toLocaleString(i18n.language === "vi" ? "vi-VN" : "en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) })}
          </p>
        )}
        {courseActive && !loading && (
          <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
            {t("g2.inviteDuration")}
            <select value={hours} onChange={e => setHours(Number(e.target.value))} disabled={actionLoading}
              className="h-11 w-full rounded-eb-md border border-line-strong bg-surface px-3 font-normal focus-visible:outline-2 focus-visible:outline-primary">
              {[1, 2, 24, 48, 72].map(value => <option value={value} key={value}>{formatDuration(value)}</option>)}
            </select>
          </label>
        )}
        {loading ? (
          <div className="h-12 animate-pulse rounded-eb-lg bg-canvas" />
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-eb-lg border border-line-soft bg-canvas px-3.5 py-2.5">
            <span
              className={cx(
                "font-mono text-[18px] leading-6 tracking-[0.08em]",
                code
                  ? isActive
                    ? "font-semibold text-primary"
                    : "text-ink-muted line-through"
                  : "font-sans text-[13px] tracking-normal text-ink-muted italic",
              )}
            >
              {code ?? t("g2.courses.details.noCodeYet")}
            </span>
            {code && isActive && (
              <button
                type="button"
                onClick={() => void handleCopy()}
                aria-label={t("g2.courses.details.copyCode")}
                className={cx(
                  "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-eb-md border border-line bg-surface px-2.5 py-1 text-[12px] leading-4 font-medium text-link transition-colors hover:bg-selected",
                  FOCUS_RING,
                )}
              >
                {copied ? (
                  <>
                    <Check aria-hidden="true" size={13} className="text-accent" />
                    <span>{t("g2.courses.details.codeCopied")}</span>
                  </>
                ) : (
                  <>
                    <Copy aria-hidden="true" size={13} />
                    <span>{t("g2.courses.details.copyCode")}</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {courseActive && !loading && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-3">
          {!code ? (
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={Plus}
              disabled={actionLoading}
              onClick={() => void executeRotate()}
            >
              {t("g2.courses.details.createCode")}
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={RotateCw}
                disabled={actionLoading}
                onClick={() => (isActive ? setConfirmRotateOpen(true) : void executeRotate())}
              >
                {t(isActive ? "g2.courses.details.rotateCode" : "g2.courses.details.enableCode")}
              </Button>
              {isActive && (
                <Button
                  variant="ghost"
                  size="sm"
                  leadingIcon={Ban}
                  disabled={actionLoading}
                  onClick={() => void handleDisable()}
                >
                  {t("g2.courses.details.disableCode")}
                </Button>
              )}
            </>
          )}
        </div>
      )}

      <Dialog
        open={confirmRotateOpen}
        onClose={() => !actionLoading && setConfirmRotateOpen(false)}
        title={t("g2.courses.details.rotateCode")}
        description={t("g2.inviteDuration") + " · " + formatDuration(hours)}
        cancelLabel={t("g2.common.cancel")}
        confirmLabel={t("g2.courses.details.rotateCode")}
        onConfirm={() => void executeRotate()}
        confirmDisabled={actionLoading}
      />
    </section>
  );
}

function EnrolledStudentsTableCard({
  courseId,
  initialQuery,
  onCountLoaded,
  onResult,
}: {
  courseId: string;
  initialQuery: string;
  onCountLoaded: (count: number) => void;
  onResult: (notice: { type: "success" | "error"; title: string }) => void;
}) {
  const { t } = useTranslation();
  const [students, setStudents] = useState<CourseStudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [search, setSearch] = useState(initialQuery);

  const [removing, setRemoving] = useState(false);
  async function removeStudent(student: CourseStudentItem) {
    if (removing || !window.confirm(t("g2.courses.details.removeConfirm", { name: student.fullName, email: student.email }))) return;
    setRemoving(true);
    try {
      await courseService.removeStudent(courseId, student.studentId);
      const remaining = students.filter((item) => item.studentId !== student.studentId);
      setStudents(remaining);
      onCountLoaded(remaining.length);
      onResult({ type: "success", title: t("g2.courses.details.removed", { name: student.fullName }) });
    } catch {
      onResult({ type: "error", title: t("g2.courses.details.removeFailed") });
    } finally {
      setRemoving(false);
    }
  }

  const [previousQuery, setPreviousQuery] = useState(initialQuery);
  if (previousQuery !== initialQuery) {
    setPreviousQuery(initialQuery);
    setSearch(initialQuery);
  }

  useEffect(() => {
    let cancelled = false;
    courseService
      .getCourseStudents(courseId)
      .then((list) => {
        if (cancelled) return;
        setStudents(list);
        onCountLoaded(list.length);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [courseId, reloadTick, onCountLoaded]);

  const keyword = search.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!keyword) return students;
    return students.filter((st) => {
      const dept = resolveDepartmentLabel(st.department, t).toLowerCase();
      return (
        st.fullName.toLowerCase().includes(keyword) ||
        st.email.toLowerCase().includes(keyword) ||
        (st.studentCode ?? "").toLowerCase().includes(keyword) ||
        dept.includes(keyword)
      );
    });
  }, [students, keyword, t]);

  return (
    <section
      aria-labelledby="workspace-students-heading"
      className="flex flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading
          id="workspace-students-heading"
          title={t("g6.dashboard.usersByRole.students")}
          count={!loading && !loadError ? filtered.length : undefined}
        />
        {students.length > 0 && (
          <SearchField
            className="w-full sm:w-72"
            label={t("g6.users.searchLabel")}
            placeholder={t("g6.users.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        )}
      </div>

      {loading ? (
        <SkeletonRegion className="flex flex-col gap-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 w-full rounded-eb-md bg-canvas" />
          ))}
        </SkeletonRegion>
      ) : loadError ? (
        <ErrorState
          framed={false}
          title={t("g6.users.loadErrorTitle")}
          onRetry={() => { setLoading(true); setLoadError(false); setReloadTick((k) => k + 1); }}
        />
      ) : students.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-eb-lg bg-canvas py-10 text-center">
          <Users aria-hidden="true" size={24} className="text-ink-muted" />
          <p className="text-[14px] leading-5 font-medium text-ink">
            {t("g6.dashboard.usersByRole.empty")}
          </p>
          <p className="max-w-md text-[12.5px] leading-5 text-ink-secondary">
            {t("g2.courses.details.inviteCodeHelp")}
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <NoResultsState
          framed={false}
          keyword={search.trim()}
          onClear={() => setSearch("")}
        />
      ) : (
        <div className="@container/roster rounded-eb-md">
          <table className="w-full table-fixed text-left text-[13.5px]">
            <thead className="@max-[950px]/roster:sr-only bg-surface-muted text-[12px] font-semibold text-ink-secondary">
              <tr>
                <th className="rounded-l-eb-md px-3.5 py-2.5 whitespace-nowrap">
                  {t("g4.queue.columns.student")}
                </th>
                <th className="w-[128px] px-2.5 py-2.5 whitespace-nowrap">
                  {t("g4.profile.studentCode")}
                </th>
                <th className="w-[210px] px-2.5 py-2.5 whitespace-nowrap">
                  {t("g4.profile.department")}
                </th>
                <th className="w-[124px] px-2.5 py-2.5 text-right whitespace-nowrap">
                  {t("g5.common.completed")}
                </th>
                <th className="w-[116px] px-2.5 py-2.5 text-right whitespace-nowrap">
                  {t("g2.courses.details.statAttempts")}
                </th>
                <th className="w-[120px] px-3.5 py-2.5 text-right whitespace-nowrap">
                  {t("g4.profile.joined")}
                </th>
                <th scope="col" className="w-32 rounded-r-eb-md px-2 py-2.5 text-right">
                  <span className="sr-only">{t("g2.courses.details.remove")}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {filtered.map((student) => {
                const enrolledDate = new Date(student.enrolledAt);
                const formattedEnrolled =
                  formatDay(student.enrolledAt) ||
                  (isValidDate(enrolledDate) ? formatDateTime(enrolledDate) : "—");
                const deptLabel = resolveDepartmentLabel(student.department, t);

                return (
                  <tr key={student.studentId} className="transition-colors hover:bg-surface-hover @max-[950px]/roster:flex @max-[950px]/roster:flex-wrap @max-[950px]/roster:gap-x-3 @max-[950px]/roster:gap-y-1 @max-[950px]/roster:py-2.5 @max-[950px]/roster:[&>td:first-child]:w-full @max-[950px]/roster:[&>td]:text-xs @max-[950px]/roster:[&>td]:gap-1 @max-[950px]/roster:[&>td]:min-w-0 @max-[950px]/roster:[&>td]:p-0">
                    <td className="px-3.5 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar initials={initialsOf(student.fullName) || "—"} size="sm" />
                        <div className="flex min-w-0 flex-col">
                          <span className="wrap-anywhere font-medium text-ink" title={student.fullName}>
                            {student.fullName}
                          </span>
                          <span className="wrap-anywhere text-[12px] leading-4 text-ink-secondary" title={student.email}>
                            {student.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="flex items-baseline justify-between gap-3 wrap-anywhere text-right @min-[950px]/roster:table-cell px-2.5 py-3 text-[13px] tabular-nums text-ink">
                      <span aria-hidden="true" className="text-left text-ink-secondary @min-[950px]/roster:hidden">{t("g4.profile.studentCode")}</span>
                      {student.studentCode || "—"}
                    </td>
                    <td className="flex items-baseline justify-between gap-3 wrap-anywhere text-right @min-[950px]/roster:table-cell px-2.5 py-3 text-[13px] text-ink-secondary">
                      <span aria-hidden="true" className="text-left text-ink-secondary @min-[950px]/roster:hidden">{t("g4.profile.department")}</span>
                      <span className="block wrap-anywhere" title={deptLabel || undefined}>
                        {deptLabel || "—"}
                      </span>
                    </td>
                    <td className="flex items-baseline justify-between gap-3 wrap-anywhere text-right @min-[950px]/roster:table-cell px-2.5 py-3 font-medium tabular-nums text-ink">
                      <span aria-hidden="true" className="text-left text-ink-secondary @min-[950px]/roster:hidden">{t("g5.common.completed")}</span>
                      {student.completedCasesCount}
                    </td>
                    <td className="flex items-baseline justify-between gap-3 wrap-anywhere text-right @min-[950px]/roster:table-cell px-2.5 py-3 tabular-nums text-ink-secondary">
                      <span aria-hidden="true" className="text-left text-ink-secondary @min-[950px]/roster:hidden">{t("g2.courses.details.statAttempts")}</span>
                      {student.totalAttemptsCount}
                    </td>
                    <td className="flex items-baseline justify-between gap-3 wrap-anywhere text-right @min-[950px]/roster:table-cell px-3.5 py-3 text-[12.5px] tabular-nums text-ink-secondary">
                      <span aria-hidden="true" className="text-left text-ink-secondary @min-[950px]/roster:hidden">{t("g4.profile.joined")}</span>
                      {formattedEnrolled}
                    </td>
                    <td className="px-2 py-3 text-right @max-[950px]/roster:ml-auto">
                      <Button size="sm" variant="secondary" disabled={removing}
                        aria-label={t("g2.courses.details.removeNamed", { name: student.fullName })}
                        onClick={() => void removeStudent(student)}>
                        {t("g2.courses.details.remove")}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function CourseWorkspacePage() {
  const { courseId = "" } = useParams<{ courseId: string }>();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();

  const activeTab = parseCourseWorkspaceTab(searchParams.get("tab"));
  const inlineQuery = searchParams.get("q") ?? "";

  const [course, setCourse] = useState<Course | null>(null);
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [insights, setInsights] = useState<CourseInsights | null>(null);
  const [courseIndex, setCourseIndex] = useState(0);
  const [rosterCount, setRosterCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadErrorCode, setLoadErrorCode] = useState<number | undefined>(undefined);
  const [reloadTick, setReloadTick] = useState(0);

  const [editingOpen, setEditingOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const [toast, setToast] = useState<{ type: "success" | "error"; title: string; message?: string } | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useShellTitle(course?.name);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      courseService.getCourseById(courseId),
      loadCourseInsights(courseId),
      courseService.getMyCourses({ includeArchived: true }),
    ])
      .then(([c, ins, allMine]) => {
        if (cancelled) return;
        setCourse(c);
        setInsights(ins);
        setMyCourses(allMine);
        setCourseIndex(Math.max(0, allMine.findIndex((item) => item.id === c.id)));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(true);
        setLoadErrorCode(httpStatusOf(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [courseId, reloadTick]);

  const handleErrorToast = useCallback(
    (msg: string) => {
      setToast({ type: "error", title: t("g2.common.error"), message: msg });
    },
    [t],
  );

  const handleRosterCount = useCallback((count: number) => {
    setRosterCount(count);
  }, []);

  async function confirmArchive() {
    if (!course || archiving) return;
    setArchiving(true);
    setArchiveError(null);
    try {
      const updated = await courseService.archiveCourse(course.id);
      if (!mountedRef.current) return;
      const nextCourse = { ...course, ...updated, active: false };
      setCourse(nextCourse);
      setMyCourses((prev) => prev.map((c) => (c.id === course.id ? nextCourse : c)));
      setArchiveOpen(false);
      setToast({
        type: "success",
        title: t("g2.courses.archiveDialog.successTitle"),
        message: course.courseCode
          ? t("g2.courses.archiveDialog.successMessage", { code: course.courseCode, name: course.name })
          : course.name,
      });
    } catch {
      if (mountedRef.current) setArchiveError(t("g2.courses.archiveDialog.failed"));
    } finally {
      if (mountedRef.current) setArchiving(false);
    }
  }

  async function confirmRestore() {
    if (!course || restoring) return;
    setRestoring(true);
    setRestoreError(null);
    try {
      const updated = await courseService.restoreCourse(course.id);
      if (!mountedRef.current) return;
      const nextCourse = { ...course, ...updated, active: true };
      setCourse(nextCourse);
      setMyCourses((prev) => prev.map((c) => (c.id === course.id ? nextCourse : c)));
      setRestoreOpen(false);
      setToast({
        type: "success",
        title: t("g2.courses.restoreDialog.successTitle"),
        message: t("g2.courses.restoreDialog.successMessage", { label: courseDisplayLabel(updated) }),
      });
    } catch (error) {
      if (mountedRef.current) setRestoreError(t(isAxiosError(error) && error.response?.data?.code === "COURSE_OFFERING_EXISTS"
        ? "g2.duplicateOffering" : "g2.courses.restoreDialog.failed"));
    } finally {
      if (mountedRef.current) setRestoring(false);
    }
  }

  if (loading) {
    return (
      <SkeletonRegion className="flex flex-col gap-5">
        <SkeletonBlock height={56} className="w-full rounded-eb-xl bg-surface" />
        <SkeletonBlock height={200} className="w-full rounded-eb-xl bg-surface" />
        <SkeletonBlock height={300} className="w-full rounded-eb-xl bg-surface" />
      </SkeletonRegion>
    );
  }

  if (loadError || !course) {
    const retry = () => {
      setLoading(true);
      setLoadError(false);
      setLoadErrorCode(undefined);
      setRosterCount(null);
      setReloadTick((k) => k + 1);
    };
    return loadErrorCode === 403 ? (
      <ErrorState
        title={t("states.forbidden.title")}
        description={t("states.forbidden.description")}
        errorCode={403}
        onRetry={retry}
      />
    ) : (
      <ErrorState
        title={t("states.error.courses.title")}
        description={t("states.error.courses.description")}
        errorCode={loadErrorCode}
        onRetry={retry}
      />
    );
  }

  const visual = courseVisual(courseIndex);
  const Icon = visual.icon;
  const summary = insights ? summarize(insights) : undefined;
  const enrolledCount = rosterCount ?? course.enrolledCount ?? 0;
  const attemptsCount = course.attemptsCount ?? 0;
  const documentsCount = summary ? summary.documents : (course.materialsCount ?? 0);
  const readyDocsCount = summary ? summary.ready : (course.materialsReady ?? 0);
  const casesCount = summary ? summary.cases : (course.casesCount ?? 0);
  const publishedCasesCount = summary ? summary.published : (course.publishedCasesCount ?? 0);
  const detailPath = buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId: course.id });

  const attentionItems: Array<{ key: string; label: string; meta: string; to: string; tone: "error" | "warning" | "info" }> = [];
  if (insights) {
    for (const m of insights.materials) {
      if (m.processingStatus === "FAILED") {
        attentionItems.push({
          key: `mat-${m.id}`,
          label: m.originalFilename,
          meta: t("g2.courses.details.failedFile"),
          to: buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: course.id }),
          tone: "error",
        });
      } else if (m.processingStatus === "PENDING" || m.processingStatus === "PROCESSING") {
        attentionItems.push({
          key: `mat-${m.id}`,
          label: m.originalFilename,
          meta: t(m.processingStatus === "PENDING" ? "g2.courses.details.pendingFile" : "g2.courses.details.processingFile"),
          to: buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: course.id }),
          tone: "warning",
        });
      }
    }
    for (const family of groupCaseFamilies(insights.cases)) {
      const pendingCase = family.primary.status !== "PUBLISHED" ? family.primary : family.latestDraft;
      if (!pendingCase || (pendingCase.status !== "DRAFT" && pendingCase.status !== "REVIEWED")) continue;
      attentionItems.push({
        key: `case-${pendingCase.id}`,
        label: pendingCase.title,
        meta: t(pendingCase.status === "DRAFT" ? "g2.courses.details.draftCase" : "g2.courses.details.reviewedCase"),
        to: buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: pendingCase.id }),
        tone: "info",
      });
    }
  }

  let tabBody: ReactNode;
  if (activeTab === "materials") {
    tabBody = <MaterialsPage propCourseId={course.id} hideWorkflowBar />;
  } else if (activeTab === "cases") {
    tabBody = <CasesPage propCourseId={course.id} hideWorkflowBar />;
  } else if (activeTab === "feedback") {
    tabBody = <LecturerFeedbackPage fixedCourseId={course.id} />;
  } else if (activeTab === "statistics") {
    tabBody = <StatisticsPage fixedCourseId={course.id} />;
  } else {
    tabBody = (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section
            aria-labelledby="workspace-overview-heading"
            className="flex flex-col justify-between gap-3 rounded-eb-xl bg-surface p-4 shadow-eb-card"
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-col items-start justify-between gap-3 xl:flex-row xl:flex-wrap">
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-eb-lg bg-primary text-ink-inverse">
                    <Icon aria-hidden="true" size={24} strokeWidth={visual.stroke} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {course.courseCode && <StatusPill tone="info">{course.courseCode}</StatusPill>}
                      <StatusPill tone={course.active ? "success" : "neutral"}>
                        {t(course.active ? "g2.courses.statusActive" : "g2.courses.statusInactive")}
                      </StatusPill>
                    </div>
                    <h2 id="workspace-overview-heading" className="sr-only">
                      {course.name}{offeringLabel(course) && ` · ${offeringLabel(course)}`}
                    </h2>
                  </div>
                </div>

                <div className="flex max-w-full flex-wrap items-center gap-2">
                  {course.active ? (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        leadingIcon={Pencil}
                        onClick={() => setEditingOpen(true)}
                      >
                        {t("g2.courses.editButton")}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        leadingIcon={Archive}
                        onClick={() => {
                          setArchiveError(null);
                          setArchiveOpen(true);
                        }}
                      >
                        {t("g2.courses.archiveButton")}
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        to={withQuery(PATHS.LECTURER.AI_STUDIO, { courseId: course.id })}
                      >
                        {t("g3.studio.title")}
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      leadingIcon={RotateCw}
                      onClick={() => {
                        setRestoreError(null);
                        setRestoreOpen(true);
                      }}
                    >
                      {t("g2.courses.restoreButton")}
                    </Button>
                  )}
                </div>
              </div>

              {!course.active && (
                <NoticeBanner tone="info" compact>
                  {t("g2.courses.archivedReadOnlyNotice")}
                </NoticeBanner>
              )}

              <p className="max-w-[78ch] whitespace-pre-line text-[14px] leading-6 text-ink-secondary">
                {course.description?.trim() ? course.description : t("g2.courses.details.noDescription")}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-line-soft pt-4 sm:grid-cols-4">
              <div className="flex flex-col gap-1 rounded-eb-lg bg-canvas px-3.5 py-2.5">
                <span className="text-[12px] leading-4 text-ink-secondary">
                  {t("g6.dashboard.usersByRole.students")}
                </span>
                <span className="text-[18px] leading-6 font-semibold tabular-nums text-ink">
                  {enrolledCount}
                </span>
              </div>

              <Link
                to={buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: course.id })}
                className={cx(
                  "group flex flex-col gap-1 rounded-eb-lg bg-canvas px-3.5 py-2.5 transition-colors hover:bg-selected/60",
                  FOCUS_RING,
                )}
              >
                <span className="flex items-center gap-1.5 text-[12px] leading-4 text-ink-secondary group-hover:text-link">
                  <FileText aria-hidden="true" size={13} />
                  <span>{t("g2.courses.details.statDocuments")}</span>
                </span>
                <span className="text-[18px] leading-6 font-semibold tabular-nums text-ink">
                  {readyDocsCount}/{documentsCount}
                </span>
              </Link>

              <Link
                to={buildPath(PATHS.LECTURER.COURSE_CASES, { courseId: course.id })}
                className={cx(
                  "group flex flex-col gap-1 rounded-eb-lg bg-canvas px-3.5 py-2.5 transition-colors hover:bg-selected/60",
                  FOCUS_RING,
                )}
              >
                <span className="flex items-center gap-1.5 text-[12px] leading-4 text-ink-secondary group-hover:text-link">
                  <GitBranch aria-hidden="true" size={13} />
                  <span>{t("g2.courses.details.statCases")}</span>
                </span>
                <span className="text-[18px] leading-6 font-semibold tabular-nums text-ink">
                  {publishedCasesCount}/{casesCount}
                </span>
              </Link>

              <Link
                to={withQuery(detailPath, { tab: "statistics" })}
                className={cx(
                  "group flex flex-col gap-1 rounded-eb-lg bg-canvas px-3.5 py-2.5 transition-colors hover:bg-selected/60",
                  FOCUS_RING,
                )}
              >
                <span className="text-[12px] leading-4 text-ink-secondary group-hover:text-link">
                  {t("g2.courses.details.statAttempts")}
                </span>
                <span className="text-[18px] leading-6 font-semibold tabular-nums text-ink">
                  {attemptsCount}
                </span>
              </Link>
            </div>
          </section>

          <InPlaceInviteCodeCard
            courseId={course.id}
            courseActive={course.active}
            onErrorToast={handleErrorToast}
          />
        </div>

        {attentionItems.length > 0 && (
          <section
            aria-label={t("g2.courses.details.attention")}
            className="flex flex-col gap-3 rounded-eb-xl bg-surface p-5 shadow-eb-card"
          >
            <SectionHeading title={t("g2.courses.details.attention")} count={attentionItems.length} />
            <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
              {attentionItems.slice(0, 6).map((att) => (
                <li key={att.key}>
                  <Link
                    to={att.to}
                    className={cx(
                      "flex items-center gap-3 rounded-eb-lg border border-line-soft bg-canvas px-3.5 py-2.5 transition-colors hover:bg-surface-hover",
                      FOCUS_RING,
                    )}
                  >
                    <span
                      className={cx(
                        "flex size-8 shrink-0 items-center justify-center rounded-eb-md",
                        att.tone === "error"
                          ? "bg-error-bg text-danger-hover"
                          : att.tone === "warning"
                            ? "bg-warning-bg text-warning-text"
                            : "bg-selected text-link",
                      )}
                    >
                      {att.tone === "error" ? (
                        <CircleAlert aria-hidden="true" size={15} />
                      ) : att.tone === "warning" ? (
                        <Clock aria-hidden="true" size={15} />
                      ) : (
                        <GitBranch aria-hidden="true" size={15} />
                      )}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="wrap-anywhere text-[13.5px] leading-5 font-medium text-ink">
                        {att.label}
                      </span>
                      <span className="wrap-anywhere text-[12px] leading-4 text-ink-secondary">
                        {att.meta}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <EnrolledStudentsTableCard
          courseId={course.id}
          initialQuery={inlineQuery}
          onCountLoaded={handleRosterCount}
          onResult={setToast}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <CourseWorkflowBar
        courseId={course.id}
        courseCode={course.courseCode}
        courseName={course.name}
        courses={myCourses}
        activeTab={activeTab}
      />

      {tabBody}

      {editingOpen && (
        <CourseFormDialog
          key={course.id}
          mode="edit"
          course={course}
          open
          onClose={() => setEditingOpen(false)}
          onSaved={(updated) => {
            setEditingOpen(false);
            const nextCourse = { ...course, ...updated };
            setCourse(nextCourse);
            setMyCourses((prev) => prev.map((c) => (c.id === updated.id ? nextCourse : c)));
            setToast({
              type: "success",
              title: t("g2.courses.editDialog.successTitle"),
              message: t("g2.courses.editDialog.successMessage", { label: courseDisplayLabel(updated) }),
            });
          }}
        />
      )}

      <Dialog
        open={archiveOpen}
        onClose={() => !archiving && setArchiveOpen(false)}
        type="destructive"
        title={t("g2.courses.archiveDialog.title")}
        description={
          <>
            {t("g2.courses.archiveDialog.message")}
            <br />
            {summary && course.courseCode
              ? t("g2.courses.archiveDialog.summaryCounts", {
                  code: course.courseCode,
                  name: course.name,
                  documents: summary.documents,
                  cases: summary.cases,
                })
              : courseDisplayLabel(course)}
          </>
        }
        cancelLabel={t("g2.common.cancel")}
        confirmLabel={t(archiving ? "g2.courses.archiveDialog.pending" : "g2.courses.archiveDialog.confirm")}
        onConfirm={() => void confirmArchive()}
        confirmDisabled={archiving}
      >
        {archiveError && (
          <p role="alert" className="text-[12px] leading-4 text-error-text">
            {archiveError}
          </p>
        )}
      </Dialog>

      <Dialog
        open={restoreOpen}
        onClose={() => !restoring && setRestoreOpen(false)}
        title={t("g2.courses.restoreDialog.title", { name: courseDisplayLabel(course) })}
        description={t("g2.courses.restoreDialog.message")}
        cancelLabel={t("g2.common.cancel")}
        confirmLabel={t(restoring ? "g2.courses.restoreDialog.pending" : "g2.courses.restoreDialog.confirm")}
        onConfirm={() => void confirmRestore()}
        confirmDisabled={restoring}
      >
        {restoreError && (
          <p role="alert" className="text-[12px] leading-4 text-error-text">
            {restoreError}
          </p>
        )}
      </Dialog>

      {toast && (
        <ToastRegion>
          <Toast
            type={toast.type}
            title={toast.title}
            message={toast.message}
            onClose={() => setToast(null)}
            closeLabel={t("g2.courses.archiveDialog.closeToast")}
          />
        </ToastRegion>
      )}
    </div>
  );
}
