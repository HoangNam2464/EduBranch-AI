/**
 * CoursesPage — Giảng viên · Quản lý khóa học (Figma page EduBranch AI – Screens: 02.1 list + details,
 * 02.2 create/edit dialog, 02.3 archive & restore dialogs; states 01.1 / 01.2 / 01.3 / 01.8).
 * Courses support soft-archive (`PATCH /courses/:id/archive`) and restore (`PATCH /courses/:id/restore`)
 * for the owning lecturer (`OPD-014`).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import {
  Archive,
  Ban,
  BookOpen,
  Check,
  ChevronRight,
  CircleAlert,
  Clock,
  Copy,
  FileText,
  GitBranch,
  Pencil,
  Plus,
  RotateCw,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  Avatar,
  Button,
  CourseCard,
  Dialog,
  Field,
  FilterControl,
  Pagination,
  ResultCount,
  SearchField,
  SectionHeading,
  StatusPill,
  Toast,
  ToastRegion,
  cx,
  FOCUS_RING,
  type CourseNoteTone,
} from "@/components/ds";
import {
  CourseListSkeleton,
  EmptyState,
  ErrorState,
  NoResultsState,
  SkeletonLine,
  SkeletonRegion,
  formatDateTime,
  isValidDate,
} from "@/components/feedback";
import { httpStatusOf } from "@/pages/statistics/useLecturerCourseCases";
import { useAuthStore } from "@/stores/authStore";
import { initialsOf } from "@/layouts/shell/shellRoutes";
import { courseService, validateCourseModalInput } from "@/services/courseService";
import { PATHS, buildPath } from "@/routes/paths";
import type { Course, CourseStudentItem } from "@/types";
import { formatDay, groupCaseFamilies } from "@/pages/cases/caseUi";
import { courseVisual, loadCourseInsights, summarize, type CourseInsights, type CourseSummary } from "@/pages/courses/courseInsights";

type StatusFilter = "all" | "active" | "inactive";
const PAGE_SIZES = [10, 20, 50];

function courseDisplayLabel(course: { name: string; courseCode?: string }): string {
  return course.courseCode ? `${course.courseCode} · ${course.name}` : course.name;
}

// ── Card figures ─────────────────────────────────────────────────────────────

function cardNote(s: CourseSummary, t: (k: string, o?: Record<string, unknown>) => string): { note?: string; tone: CourseNoteTone } {
  if (s.failed > 0) return { note: t("g2.courses.note.failedFiles", { count: s.failed }), tone: "error" };
  if (s.inProgress > 0) return { note: t("g2.courses.note.processingFiles", { count: s.inProgress }), tone: "info" };
  if (s.reviewed > 0) return { note: t("g2.courses.note.reviewedCases", { count: s.reviewed }), tone: "warning" };
  if (s.drafts > 0) return { note: t("g2.courses.note.draftCases", { count: s.drafts }), tone: "warning" };
  return { tone: "neutral" };
}

// ── Details panel pieces (02.1 "Course Details") ─────────────────────────────

/** "Resource" row: 40x40 tile + two text lines inside a divided list. */
function ResourceRow({
  icon: Icon,
  iconStroke,
  tileClass,
  iconClass,
  title,
  subtitle,
  action,
}: {
  icon: LucideIcon;
  iconStroke: number;
  tileClass: string;
  iconClass: string;
  title: string;
  subtitle: string;
  action: ReactNode;
}) {
  return (
    <li className="flex min-h-[52px] items-center gap-3 py-2">
      <span className={cx("flex size-10 shrink-0 items-center justify-center rounded-eb-md", tileClass)}>
        <Icon aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={iconStroke} className={iconClass} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[14px] leading-5 font-medium text-ink" title={title}>
          {title}
        </span>
        <span className="truncate text-[12px] leading-4 text-ink-secondary">{subtitle}</span>
      </span>
      {action}
    </li>
  );
}

/** 32x32 chevron link of the resource rows. */
function ChevronLink({ to, label, state }: { to: string; label: string; state?: Record<string, unknown> }) {
  return (
    <Link
      to={to}
      state={state}
      aria-label={label}
      className={cx(
        "flex size-8 shrink-0 items-center justify-center rounded-eb-md bg-canvas text-ink-secondary transition-colors hover:bg-surface-hover",
        FOCUS_RING,
      )}
    >
      <ChevronRight aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.33} />
    </Link>
  );
}

function CourseRosterSection({
  courseId,
  onCountLoaded,
}: {
  courseId: string;
  onCountLoaded?: (count: number) => void;
}) {
  const { t } = useTranslation();
  const [students, setStudents] = useState<CourseStudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    courseService
      .getCourseStudents(courseId)
      .then((list) => {
        if (cancelled) return;
        setStudents(list);
        onCountLoaded?.(list.length);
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

  return (
    <section className="flex flex-col gap-2.5 border-t border-line-soft pt-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-[14px] leading-5 font-medium text-ink">
          <Users aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-link" />
          <span>{t("g6.dashboard.usersByRole.students")}</span>
        </h4>
        {!loading && !loadError && (
          <span className="shrink-0 whitespace-nowrap rounded-full bg-selected px-2 py-0.5 text-[12px] leading-4 font-medium tabular-nums text-link">
            {students.length}
          </span>
        )}
      </div>

      {loading ? (
        <SkeletonRegion className="flex flex-col gap-2">
          <SkeletonLine width="75%" />
          <SkeletonLine width="55%" size="sm" />
        </SkeletonRegion>
      ) : loadError ? (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-eb-md bg-canvas px-3 py-2">
          <span className="text-[12px] leading-4 text-ink-secondary">{t("g6.users.loadErrorTitle")}</span>
          <Button variant="secondary" size="sm" onClick={() => setReloadTick((n) => n + 1)}>
            {t("g2.common.retry")}
          </Button>
        </div>
      ) : students.length === 0 ? (
        <p className="rounded-eb-md bg-canvas px-3 py-2.5 text-[12px] leading-4 text-ink-secondary">
          {t("g6.dashboard.usersByRole.empty")}
        </p>
      ) : (
        <ul className="flex max-h-44 flex-col gap-2 overflow-y-auto pr-0.5">
          {students.map((student) => {
            const enrolledDate = new Date(student.enrolledAt);
            const formattedEnrolled =
              formatDay(student.enrolledAt) ||
              (isValidDate(enrolledDate) ? formatDateTime(enrolledDate) : "—");
            return (
              <li
                key={student.studentId}
                className="flex items-center justify-between gap-2.5 rounded-eb-md bg-canvas px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar initials={initialsOf(student.fullName) || "—"} size="sm" />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-[13px] leading-5 font-medium text-ink" title={student.fullName}>
                      {student.fullName}
                    </span>
                    <span className="truncate text-[12px] leading-4 text-ink-secondary" title={student.email}>
                      {student.studentCode || student.email}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 whitespace-nowrap text-[12px] leading-4 tabular-nums text-ink-secondary">
                  {formattedEnrolled}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function InviteCodeSection({ courseId, active }: { courseId: string; active: boolean }) {
  const { t } = useTranslation();
  const [code, setCode] = useState<string | null>(null);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  useEffect(() => {
    if (!errorToast) return;
    const timer = window.setTimeout(() => setErrorToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [errorToast]);

  useEffect(() => {
    let unmounted = false;
    setLoading(true);
    courseService
      .getInviteCode(courseId)
      .then((res) => {
        if (!unmounted) {
          setCode(res.inviteCode);
          setIsActive(res.isActive);
        }
      })
      .catch(() => {
        if (!unmounted) {
          setErrorToast(t("g2.courses.details.loadError"));
        }
      })
      .finally(() => {
        if (!unmounted) setLoading(false);
      });
    return () => {
      unmounted = true;
    };
  }, [courseId, t]);

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorToast(t("g2.courses.details.copyError"));
    }
  };

  const handleRotate = async () => {
    setActionLoading(true);
    try {
      const res = await courseService.rotateInviteCode(courseId);
      setCode(res.inviteCode);
      setIsActive(res.isActive);
    } catch {
      setErrorToast(t(code ? "g2.courses.details.rotateError" : "g2.courses.details.createError"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDisable = async () => {
    setActionLoading(true);
    try {
      const res = await courseService.disableInviteCode(courseId);
      setCode(res.inviteCode);
      setIsActive(res.isActive);
    } catch {
      setErrorToast(t("g2.courses.details.disableError"));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <section className="flex flex-col gap-2.5 border-t border-line-soft pt-4">
      <div className="flex items-center justify-between">
        <h4 className="text-[14px] leading-5 font-medium text-ink">{t("g2.courses.details.inviteCode")}</h4>
        {code && !isActive && (
          <span className="rounded-full bg-warning-bg px-2 py-0.5 text-[12px] font-medium text-warning-text">
            {t("g2.courses.details.codeDisabled")}
          </span>
        )}
      </div>
      <p className="text-[12px] leading-4 text-ink-secondary">{t("g2.courses.details.inviteCodeHelp")}</p>

      {loading ? (
        <div className="h-10 animate-pulse rounded-eb-md bg-surface-muted" />
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between rounded-eb-md bg-canvas px-3 py-2">
            <span
              className={cx(
                "font-mono text-[16px] tracking-wider",
                code
                  ? isActive
                    ? "font-semibold text-primary"
                    : "text-ink-muted line-through"
                  : "text-[13px] text-ink-muted italic font-normal",
              )}
            >
              {code ?? t("g2.courses.details.noCodeYet")}
            </span>
            {isActive && code && (
              <button
                type="button"
                onClick={handleCopy}
                disabled={!isActive}
                className={cx("flex items-center gap-1 rounded-eb-xs px-2 py-1 text-[12px] text-link hover:underline", FOCUS_RING)}
                aria-label={t("g2.courses.details.copyCode")}
              >
                {copied ? (
                  <>
                    <Check size={14} className="text-accent" />
                    <span>{t("g2.courses.details.codeCopied")}</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    <span>{t("g2.courses.details.copyCode")}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {active && (
            <div className="flex items-center gap-2 pt-1">
              {!code ? (
                <Button
                  variant="secondary"
                  size="sm"
                  leadingIcon={Plus}
                  onClick={handleRotate}
                  disabled={actionLoading}
                >
                  {t("g2.courses.details.createCode")}
                </Button>
              ) : (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    leadingIcon={RotateCw}
                    onClick={handleRotate}
                    disabled={actionLoading}
                  >
                    {t(isActive ? "g2.courses.details.rotateCode" : "g2.courses.details.enableCode")}
                  </Button>
                  {isActive && (
                    <Button
                      variant="ghost"
                      size="sm"
                      leadingIcon={Ban}
                      onClick={handleDisable}
                      disabled={actionLoading}
                    >
                      {t("g2.courses.details.disableCode")}
                    </Button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {errorToast && (
        <ToastRegion>
          <Toast
            type="error"
            title={t("g2.common.error")}
            message={errorToast}
            onClose={() => setErrorToast(null)}
            closeLabel={t("g2.courses.archiveDialog.closeToast")}
          />
        </ToastRegion>
      )}
    </section>
  );
}

function CourseDetails({
  course,
  index,
  insights,
  onEdit,
  onArchive,
  onRestore,
  onClose,
}: {
  course: Course;
  index: number;
  insights: CourseInsights | undefined;
  onEdit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const visual = courseVisual(index);
  const Icon = visual.icon;
  const summary = insights ? summarize(insights) : undefined;
  const materialsPath = buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: course.id });
  const casesPath = buildPath(PATHS.LECTURER.COURSE_CASES, { courseId: course.id });
  const statusLabel = t(course.active ? "g2.courses.statusActive" : "g2.courses.statusInactive");
  const [rosterCount, setRosterCount] = useState<number | null>(null);

  useEffect(() => {
    setRosterCount(null);
  }, [course.id]);

  const handleRosterCount = useCallback((count: number) => {
    setRosterCount(count);
  }, []);

  const attention: ReactNode[] = [];
  if (insights) {
    for (const m of insights.materials) {
      if (m.processingStatus === "FAILED") {
        attention.push(
          <ResourceRow
            key={m.id}
            icon={CircleAlert}
            iconStroke={1.5}
            tileClass="bg-error-bg"
            iconClass="text-error-text"
            title={m.originalFilename}
            subtitle={t("g2.courses.details.failedFile")}
            action={
              <Button variant="secondary" size="sm" to={materialsPath}>
                {t("g2.courses.details.retry")}
              </Button>
            }
          />,
        );
      } else if (m.processingStatus === "PENDING" || m.processingStatus === "PROCESSING") {
        attention.push(
          <ResourceRow
            key={m.id}
            icon={Clock}
            iconStroke={1.51}
            tileClass="bg-warning-bg"
            iconClass="text-warning-text"
            title={m.originalFilename}
            subtitle={t(m.processingStatus === "PENDING" ? "g2.courses.details.pendingFile" : "g2.courses.details.processingFile")}
            action={<ChevronLink to={materialsPath} label={t("g2.courses.details.openMaterials")} />}
          />,
        );
      }
    }
    for (const family of groupCaseFamilies(insights.cases)) {
      const pendingCase = family.primary.status !== "PUBLISHED" ? family.primary : family.latestDraft;
      if (!pendingCase || (pendingCase.status !== "DRAFT" && pendingCase.status !== "REVIEWED")) continue;
      const displayTitle = pendingCase.title;
      attention.push(
        <ResourceRow
          key={pendingCase.id}
          icon={GitBranch}
          iconStroke={1.5}
          tileClass="bg-selected"
          iconClass="text-link"
          title={displayTitle}
          subtitle={t(pendingCase.status === "DRAFT" ? "g2.courses.details.draftCase" : "g2.courses.details.reviewedCase")}
          action={
            <Button variant="secondary" size="sm" to={buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: pendingCase.id })}>
              {t("g2.courses.details.view")}
            </Button>
          }
        />,
      );
    }
  }

  const enrolledCount = rosterCount ?? course.enrolledCount ?? 0;
  const attemptsCount = course.attemptsCount ?? 0;
  const documentsCount = summary ? summary.documents : (course.materialsCount ?? 0);
  const casesCount = summary ? summary.cases : (course.casesCount ?? 0);

  return (
    <aside
      aria-labelledby="course-details-title"
      className="flex w-full flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card xl:w-[380px] xl:shrink-0 2xl:w-[424px]"
    >
      <SectionHeading
        id="course-details-title"
        title={t("g2.courses.details.title")}
        actions={
          <div className="flex items-center gap-2">
            <Link
              to={materialsPath}
              className={cx(
                "flex h-8 items-center justify-center rounded-eb-md bg-canvas px-3 text-[12px] leading-4 font-medium whitespace-nowrap text-ink transition-colors hover:bg-surface-hover",
                FOCUS_RING,
              )}
            >
              {t("g2.courses.details.open")}
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("g2.courses.details.close")}
              className={cx("flex size-7 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary hover:bg-canvas", FOCUS_RING)}
            >
              <X aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.33} />
            </button>
          </div>
        }
      />

      {/* Cohesive Course Header + 4-Metric Summary Top Block */}
      <div className="flex flex-col gap-3 rounded-eb-lg bg-canvas p-4">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-eb-lg bg-primary text-ink-inverse">
            <Icon aria-hidden="true" size={22} strokeWidth={visual.stroke} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {course.courseCode && <StatusPill tone="info">{course.courseCode}</StatusPill>}
              <StatusPill tone={course.active ? "success" : "neutral"}>{statusLabel}</StatusPill>
            </div>
            <h3 className="text-[16px] leading-6 font-medium text-ink">{course.name}</h3>
          </div>
        </div>
        {course.description && (
          <p className="line-clamp-3 text-[13px] leading-5 text-ink-secondary">{course.description}</p>
        )}
        {course.active ? (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Button variant="secondary" size="sm" leadingIcon={Pencil} onClick={onEdit}>
              {t("g2.courses.editButton")}
            </Button>
            <Button variant="secondary" size="sm" leadingIcon={Archive} onClick={onArchive}>
              {t("g2.courses.archiveButton")}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 pt-0.5">
            <p className="text-[12px] leading-4 text-ink-secondary">{t("g2.courses.archivedReadOnlyNotice")}</p>
            <div>
              <Button variant="primary" size="sm" leadingIcon={RotateCw} onClick={onRestore}>
                {t("g2.courses.restoreButton")}
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2 border-t border-line-soft pt-3">
          {[
            { label: t("g6.dashboard.usersByRole.students"), value: enrolledCount },
            { label: t("g2.courses.details.statAttempts"), value: attemptsCount },
            { label: t("g2.courses.details.statDocuments"), value: documentsCount },
            { label: t("g2.courses.details.statCases"), value: casesCount },
          ].map((stat) => (
            <div key={stat.label} className="flex min-w-0 flex-col items-center gap-0.5 text-center">
              <p className="w-full truncate text-[12px] leading-4 text-ink-secondary" title={stat.label}>
                {stat.label}
              </p>
              <p className="text-[16px] leading-6 font-semibold tabular-nums text-ink">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Resource Links: Course Materials · Case Study · AI Studio */}
      <section className="flex flex-col gap-1 border-t border-line-soft pt-4">
        <h4 className="text-[14px] leading-5 font-medium text-ink">{t("g2.courses.details.goTo")}</h4>
        <ul className="flex flex-col divide-y divide-line-soft">
          <ResourceRow
            icon={FileText}
            iconStroke={1.7}
            tileClass="bg-selected"
            iconClass="text-link"
            title={t("g2.courses.details.materials")}
            subtitle={
              summary
                ? t("g2.courses.details.materialsSummary", {
                    total: summary.documents,
                    ready: summary.ready,
                    failed: summary.failed,
                  })
                : t("g2.courses.documentsReady", {
                    ready: course.materialsReady ?? 0,
                    total: course.materialsCount ?? 0,
                  })
            }
            action={<ChevronLink to={materialsPath} label={t("g2.courses.details.materials")} />}
          />
          <ResourceRow
            icon={GitBranch}
            iconStroke={1.5}
            tileClass="bg-selected"
            iconClass="text-link"
            title={t("g2.courses.details.cases")}
            subtitle={
              summary
                ? (() => {
                    const base = t("g2.courses.details.casesSummary", {
                      total: summary.cases,
                      published: summary.published,
                      drafts: summary.unpublishedCases,
                    });
                    return summary.revisionDrafts > 0
                      ? `${base} (+${t("g2.courses.note.draftCases", { count: summary.revisionDrafts })})`
                      : base;
                  })()
                : course.publishedCasesCount !== undefined && course.draftCasesCount !== undefined
                  ? (() => {
                      const base = t("g2.courses.details.casesSummary", {
                        total: casesCount,
                        published: course.publishedCasesCount,
                        drafts: course.draftCasesCount,
                      });
                      const revCount = course.unpublishedVersionsCount ?? 0;
                      return revCount > 0
                        ? `${base} (+${t("g2.courses.note.draftCases", { count: revCount })})`
                        : base;
                    })()
                  : casesCount > 0
                    ? t("g2.courses.cases", { count: casesCount })
                    : t("g2.courses.noCases")
            }
            action={<ChevronLink to={casesPath} label={t("g2.courses.details.cases")} />}
          />
          {course.active && (
            <ResourceRow
              icon={Sparkles}
              iconStroke={1.7}
              tileClass="bg-primary-subtle"
              iconClass="text-primary"
              title={t("g3.studio.title")}
              subtitle={t("g4.dashboard.quickActions.aiStudio.desc")}
              action={
                <ChevronLink
                  to={PATHS.LECTURER.AI_STUDIO}
                  state={{ courseId: course.id }}
                  label={t("g3.studio.title")}
                />
              }
            />
          )}
        </ul>
      </section>

      <InviteCodeSection courseId={course.id} active={course.active} />

      <CourseRosterSection courseId={course.id} onCountLoaded={handleRosterCount} />

      {attention.length > 0 && (
        <section className="flex flex-col gap-1 border-t border-line-soft pt-4">
          <h4 className="text-[14px] leading-5 font-medium text-ink">{t("g2.courses.details.attention")}</h4>
          <ul className="flex flex-col divide-y divide-line-soft">{attention.slice(0, 3)}</ul>
        </section>
      )}
    </aside>
  );
}

// ── 02.2 Create & Edit course dialogs ─────────────────────────────────────────

function CourseFormDialog({
  mode,
  course,
  open,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  course?: Course;
  open: boolean;
  onClose: () => void;
  onSaved: (course: Course) => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(course?.name ?? "");
  const [code, setCode] = useState(course?.courseCode ?? "");
  const [description, setDescription] = useState(course?.description ?? "");
  const [errors, setErrors] = useState<{ name?: string; code?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const validation = validateCourseModalInput({
      name,
      courseCode: code,
      description,
    });
    const next: typeof errors = {};
    if (validation.errors.name) {
      next.name = t(`g2.courses.createDialog.${validation.errors.name}`);
    }
    if (validation.errors.code) {
      next.code = t(`g2.courses.createDialog.${validation.errors.code}`);
    }
    setErrors(next);
    if (!validation.valid) return;

    setSaving(true);
    try {
      const saved =
        mode === "edit" && course
          ? await courseService.updateCourse(course.id, {
              name: validation.payload.name,
              courseCode: validation.payload.courseCode,
              description: description.trim(),
            })
          : await courseService.createCourse({
              name: validation.payload.name,
              courseCode: validation.payload.courseCode,
              description: validation.payload.description,
            });
      onSaved(saved);
    } catch (err: unknown) {
      const status = isAxiosError(err) ? (err.response?.status ?? 0) : 0;
      if (mode === "edit" && status === 409) {
        setErrors({ form: t("g2.courses.editDialog.archivedConflict") });
      } else {
        setErrors({
          form: t(mode === "edit" ? "g2.courses.editDialog.failed" : "g2.courses.createDialog.failed"),
        });
      }
    } finally {
      setSaving(false);
    }
  }

  const formId = mode === "edit" ? "edit-course-form" : "create-course-form";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={560}
      title={t(mode === "edit" ? "g2.courses.editDialog.title" : "g2.courses.createDialog.title")}
      description={t(mode === "edit" ? "g2.courses.editDialog.description" : "g2.courses.createDialog.description")}
      actions={
        <>
          <Button variant="secondary" size="md" onClick={onClose}>
            {t("g2.common.cancel")}
          </Button>
          <Button variant="primary" size="md" type="submit" form={formId} disabled={saving}>
            {t(
              mode === "edit"
                ? saving
                  ? "g2.courses.editDialog.saving"
                  : "g2.courses.editDialog.submit"
                : "g2.courses.createDialog.submit",
            )}
          </Button>
        </>
      }
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t("g2.common.close")}
        className={cx("absolute top-6 right-6 flex size-5 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary", FOCUS_RING)}
      >
        <X aria-hidden="true" size={20} absoluteStrokeWidth strokeWidth={1.33} />
      </button>
      <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label={t("g2.courses.createDialog.name")}
          placeholder={t("g2.courses.createDialog.namePlaceholder")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          maxLength={200}
          required
        />
        <Field
          label={t("g2.courses.createDialog.code")}
          placeholder={t("g2.courses.createDialog.codePlaceholder")}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          error={errors.code}
          maxLength={32}
          required
        />
        <Field
          multiline
          label={t("g2.courses.createDialog.about")}
          placeholder={t("g2.courses.createDialog.aboutPlaceholder")}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
        />
        {errors.form && (
          <p role="alert" className="text-[12px] leading-4 text-error-text">
            {errors.form}
          </p>
        )}
      </form>
    </Dialog>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export function CoursesPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const lecturerName = user?.fullName ?? "";
  const lecturerInitials = initialsOf(lecturerName);

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadErrorCode, setLoadErrorCode] = useState<number | undefined>(undefined);
  const [insights, setInsights] = useState<Record<string, CourseInsights>>({});

  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSearch(searchParams.get("q") ?? "");
    setPage(1);
  }, [searchParams]);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsClosed, setDetailsClosed] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [toArchive, setToArchive] = useState<Course | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  const [toRestore, setToRestore] = useState<Course | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const [feedbackToast, setFeedbackToast] = useState<{ title: string; message: string } | null>(null);

  const openArchiveId = useRef<string | null>(null);
  const openRestoreId = useRef<string | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!feedbackToast) return;
    const timer = window.setTimeout(() => setFeedbackToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [feedbackToast]);

  function openArchive(course: Course) {
    openArchiveId.current = course.id;
    setArchiveError(null);
    setToArchive(course);
  }

  function closeArchive() {
    openArchiveId.current = null;
    setToArchive(null);
  }

  function openRestore(course: Course) {
    openRestoreId.current = course.id;
    setRestoreError(null);
    setToRestore(course);
  }

  function closeRestore() {
    openRestoreId.current = null;
    setToRestore(null);
  }

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setLoadErrorCode(undefined);
    try {
      setCourses(await courseService.getMyCourses({ includeArchived: true }));
    } catch (error) {
      setLoadError(true);
      setLoadErrorCode(httpStatusOf(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    courseService
      .getMyCourses({ includeArchived: true })
      .then((list) => !cancelled && setCourses(list))
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadError(true);
        setLoadErrorCode(httpStatusOf(error));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const keyword = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      courses.filter(
        (c) =>
          (status === "all" || (status === "active") === c.active) &&
          (!keyword || c.name.toLowerCase().includes(keyword) || (c.courseCode ?? "").toLowerCase().includes(keyword)),
      ),
    [courses, status, keyword],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selected = detailsClosed ? null : (pageItems.find((c) => c.id === selectedId) ?? pageItems[0] ?? null);

  const missing = pageItems.filter((c) => !insights[c.id]).map((c) => c.id).join(",");
  useEffect(() => {
    if (!missing) return;
    let cancelled = false;
    void Promise.allSettled(missing.split(",").map(async (id) => [id, await loadCourseInsights(id)] as const)).then((results) => {
      if (cancelled) return;
      const loaded = Object.fromEntries(results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])));
      setInsights((prev) => ({ ...prev, ...loaded }));
    });
    return () => {
      cancelled = true;
    };
  }, [missing]);

  async function confirmArchive() {
    const course = toArchive;
    if (!course || archivingId) return;
    setArchivingId(course.id);
    setArchiveError(null);
    try {
      const result = await courseService.archiveCourse(course.id);
      if (!mounted.current) return;
      setCourses((prev) =>
        prev.map((c) => (c.id === course.id ? { ...c, ...result, active: false } : c)),
      );
      setFeedbackToast({
        title: t("g2.courses.archiveDialog.successTitle"),
        message: course.courseCode
          ? t("g2.courses.archiveDialog.successMessage", { code: course.courseCode, name: course.name })
          : course.name,
      });
      if (openArchiveId.current === course.id) closeArchive();
    } catch {
      if (!mounted.current || openArchiveId.current !== course.id) return;
      setArchiveError(t("g2.courses.archiveDialog.failed"));
    } finally {
      if (mounted.current) setArchivingId(null);
    }
  }

  async function confirmRestore() {
    const course = toRestore;
    if (!course || restoringId) return;
    setRestoringId(course.id);
    setRestoreError(null);
    try {
      const result = await courseService.restoreCourse(course.id);
      if (!mounted.current) return;
      setCourses((prev) =>
        prev.map((c) => (c.id === course.id ? { ...c, ...result, active: true } : c)),
      );
      setFeedbackToast({
        title: t("g2.courses.restoreDialog.successTitle"),
        message: t("g2.courses.restoreDialog.successMessage", { label: courseDisplayLabel(result) }),
      });
      if (openRestoreId.current === course.id) closeRestore();
    } catch {
      if (!mounted.current || openRestoreId.current !== course.id) return;
      setRestoreError(t("g2.courses.restoreDialog.failed"));
    } finally {
      if (mounted.current) setRestoringId(null);
    }
  }

  const archiveSummary = toArchive ? (insights[toArchive.id] ? summarize(insights[toArchive.id]) : undefined) : undefined;
  const showDetails = !loading && !loadError && selected !== null;

  let listBody: ReactNode;
  if (loading) {
    listBody = <CourseListSkeleton loadingLabel={t("states.loading.courseList")} />;
  } else if (loadError) {
    listBody =
      loadErrorCode === 403 ? (
        <ErrorState title={t("states.forbidden.title")} description={t("states.forbidden.description")} errorCode={403} onRetry={() => void loadCourses()} />
      ) : (
        <ErrorState title={t("states.error.courses.title")} description={t("states.error.courses.description")} errorCode={loadErrorCode} onRetry={() => void loadCourses()} />
      );
  } else if (courses.length === 0) {
    listBody = (
      <EmptyState
        icon={BookOpen}
        title={t("states.empty.courses.title")}
        description={t("states.empty.courses.description")}
        action={{ label: t("states.empty.courses.action"), icon: Plus, onClick: () => setCreateOpen(true) }}
      />
    );
  } else if (filtered.length === 0) {
    listBody = (
      <NoResultsState
        keyword={search.trim()}
        title={t("states.noResults.courses.title")}
        description={t("states.noResults.courses.description", { keyword: search.trim() })}
        onClear={() => {
          setSearch("");
          setStatus("all");
        }}
      />
    );
  } else {
    listBody = (
      <>
        <ul className="flex flex-col gap-2.5">
          {pageItems.map((course) => {
            const index = courses.indexOf(course);
            const visual = courseVisual(index);
            const ins = insights[course.id];
            const s = ins ? summarize(ins) : undefined;
            const note = s ? cardNote(s, t) : { tone: "neutral" as const };
            return (
              <li key={course.id} className="group relative">
                <CourseCard
                  title={course.name}
                  code={course.courseCode ?? ""}
                  statusLabel={t(course.active ? "g2.courses.statusActive" : "g2.courses.statusInactive")}
                  statusTone={course.active ? "success" : "neutral"}
                  instructorName={lecturerName}
                  instructorInitials={lecturerInitials}
                  thumbnailIcon={visual.icon}
                  thumbnailIconStrokeWidth={visual.stroke}
                  thumbnailTone={visual.tone}
                  documentsLabel={
                    s
                      ? t("g2.courses.documentsReady", { ready: s.ready, total: s.documents })
                      : course.materialsCount !== undefined
                        ? t("g2.courses.documentsReady", {
                            ready: course.materialsReady ?? 0,
                            total: course.materialsCount,
                          })
                        : ""
                  }
                  casesLabel={
                    s
                      ? s.cases > 0
                        ? t("g2.courses.cases", { count: s.cases })
                        : t("g2.courses.noCases")
                      : course.casesCount !== undefined
                        ? course.casesCount > 0
                          ? t("g2.courses.cases", { count: course.casesCount })
                          : t("g2.courses.noCases")
                        : ""
                  }
                  note={note.note}
                  noteTone={note.tone}
                  selected={selected?.id === course.id}
                  onSelect={() => {
                    setSelectedId(course.id);
                    setDetailsClosed(false);
                  }}
                />
                {course.active ? (
                  <button
                    type="button"
                    onClick={() => openArchive(course)}
                    aria-label={t("g2.courses.archiveAction", { name: course.name })}
                    className={cx(
                      "absolute top-3 right-3.5 z-10 flex size-7 cursor-pointer items-center justify-center rounded-eb-sm border border-line-soft bg-canvas text-ink-secondary opacity-0 transition-all hover:bg-error-bg hover:text-error-text",
                      "group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100",
                      FOCUS_RING,
                    )}
                  >
                    <Archive aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={1.51} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openRestore(course)}
                    aria-label={t("g2.courses.restoreAction", { name: course.name })}
                    className={cx(
                      "absolute top-3 right-3.5 z-10 flex size-7 cursor-pointer items-center justify-center rounded-eb-sm border border-line-soft bg-canvas text-link opacity-0 transition-all hover:bg-selected",
                      "group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100",
                      FOCUS_RING,
                    )}
                  >
                    <RotateCw aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={1.51} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {filtered.length > pageSize && (
          <div className="flex items-center justify-between rounded-eb-xl bg-surface p-5 shadow-eb-card">
            <ResultCount
              leadingLabel={t("g2.courses.resultLeading")}
              trailingLabel={t("g2.courses.resultTrailing", { count: filtered.length })}
              pageSize={pageSize}
              pageSizeOptions={PAGE_SIZES}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              pageSizeLabel={t("g2.courses.pageSizeLabel")}
            />
            <Pagination
              page={currentPage}
              pageCount={pageCount}
              onPageChange={setPage}
              labels={{
                nav: t("g2.courses.paginationNav"),
                previous: t("g2.courses.previousPage"),
                next: t("g2.courses.nextPage"),
                page: (n) => t("g2.courses.pageN", { page: n }),
              }}
            />
          </div>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
      <section aria-labelledby="course-list-title" className="flex min-w-0 flex-1 flex-col gap-5">
        <div className="flex flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card">
          <SectionHeading
            id="course-list-title"
            title={t("g2.courses.listTitle")}
            count={!loading && !loadError ? filtered.length : undefined}
            actions={
              <Button variant="primary" size="sm" leadingIcon={Plus} onClick={() => setCreateOpen(true)}>
                {t("g2.courses.create")}
              </Button>
            }
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchField
              className="w-full sm:w-64"
              label={t("g2.courses.searchLabel")}
              placeholder={t("g2.courses.searchPlaceholder")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <FilterControl
              label={t("g2.courses.statusFilterLabel")}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as StatusFilter);
                setPage(1);
              }}
              options={[
                { value: "all", label: t("g2.courses.statusAll") },
                { value: "active", label: t("g2.courses.statusActive") },
                { value: "inactive", label: t("g2.courses.statusInactive") },
              ]}
            />
          </div>
        </div>
        {listBody}
      </section>

      {showDetails && selected && (
        <CourseDetails
          course={selected}
          index={courses.indexOf(selected)}
          insights={insights[selected.id]}
          onEdit={() => setEditingCourse(selected)}
          onArchive={() => openArchive(selected)}
          onRestore={() => openRestore(selected)}
          onClose={() => setDetailsClosed(true)}
        />
      )}

      {createOpen && (
        <CourseFormDialog
          mode="create"
          open
          onClose={() => setCreateOpen(false)}
          onSaved={(course) => {
            setCreateOpen(false);
            setCourses((prev) => [course, ...prev]);
            setSelectedId(course.id);
            setDetailsClosed(false);
            setPage(1);
          }}
        />
      )}

      {editingCourse && (
        <CourseFormDialog
          key={editingCourse.id}
          mode="edit"
          course={editingCourse}
          open
          onClose={() => setEditingCourse(null)}
          onSaved={(updated) => {
            setEditingCourse(null);
            setCourses((prev) => prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)));
            setFeedbackToast({
              title: t("g2.courses.editDialog.successTitle"),
              message: t("g2.courses.editDialog.successMessage", { label: courseDisplayLabel(updated) }),
            });
          }}
        />
      )}

      {/* 02.3: archive confirmation */}
      <Dialog
        open={toArchive !== null}
        onClose={closeArchive}
        type="destructive"
        title={t("g2.courses.archiveDialog.title")}
        description={
          toArchive && (
            <>
              {t("g2.courses.archiveDialog.message")}
              <br />
              {archiveSummary && toArchive.courseCode
                ? t("g2.courses.archiveDialog.summaryCounts", {
                    code: toArchive.courseCode,
                    name: toArchive.name,
                    documents: archiveSummary.documents,
                    cases: archiveSummary.cases,
                  })
                : courseDisplayLabel(toArchive)}
            </>
          )
        }
        cancelLabel={t("g2.common.cancel")}
        confirmLabel={t(archivingId !== null && archivingId === toArchive?.id ? "g2.courses.archiveDialog.pending" : "g2.courses.archiveDialog.confirm")}
        onConfirm={() => void confirmArchive()}
        confirmDisabled={archivingId !== null}
      >
        {archiveError && (
          <p role="alert" className="text-[12px] leading-4 text-error-text">
            {archiveError}
          </p>
        )}
      </Dialog>

      {/* Restore confirmation */}
      <Dialog
        open={toRestore !== null}
        onClose={closeRestore}
        title={toRestore ? t("g2.courses.restoreDialog.title", { name: courseDisplayLabel(toRestore) }) : ""}
        description={toRestore ? t("g2.courses.restoreDialog.message") : undefined}
        cancelLabel={t("g2.common.cancel")}
        confirmLabel={t(restoringId !== null && restoringId === toRestore?.id ? "g2.courses.restoreDialog.pending" : "g2.courses.restoreDialog.confirm")}
        onConfirm={() => void confirmRestore()}
        confirmDisabled={restoringId !== null}
      >
        {restoreError && (
          <p role="alert" className="text-[12px] leading-4 text-error-text">
            {restoreError}
          </p>
        )}
      </Dialog>

      {feedbackToast && (
        <ToastRegion>
          <Toast
            type="success"
            title={feedbackToast.title}
            message={feedbackToast.message}
            onClose={() => setFeedbackToast(null)}
            closeLabel={t("g2.courses.archiveDialog.closeToast")}
          />
        </ToastRegion>
      )}
    </div>
  );
}
