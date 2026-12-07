import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart2,
  BookOpen,
  Clock,
  CloudUpload,
  ChevronRight,
  FileText,
  GitBranch,
  Plus,
  SquarePen,
  type LucideIcon,
} from "lucide-react";
import { Avatar, Button, FilterControl, MetricCard, StatusTabs, cx } from "@/components/ds";
import { ErrorState, SkeletonLine, SkeletonRegion, formatDateTime, isValidDate } from "@/components/feedback";
import { PATHS, buildPath } from "@/routes/paths";
import { initialsOf } from "@/layouts/shell/shellRoutes";
import { addMonths, buildMonthWeeks, startOfMonth } from "@/pages/profile/components/calendar";
import { MonthStepper } from "@/pages/profile/components/MonthStepper";
import {
  describeTodo,
  lecturerTodos,
  useLecturerCourseCases,
  type LecturerTodo,
  type LoadState,
} from "@/pages/statistics/useLecturerCourseCases";
import { groupCaseFamilies } from "@/pages/cases/caseUi";
import { groupCasesByDay } from "./calendarGrouping";
import { useLecturerDashboard } from "./useLecturerDashboard";
import type { LecturerDashboard } from "@/services/mappers/lecturerDashboard";
import { usePrefersReducedMotion } from "@/pages/landing/usePrefersReducedMotion";
import type { Case } from "@/types";

/*
 * 07.1 Bảng điều khiển (giảng viên) — Figma page EduBranch AI – Screens, node 483:16309.
 * Above-the-fold academic hierarchy (`PX-A` / `PX-B`):
 *  1. 4 KPI Metric Cards (`courses`, `publishedCases`, `draftsInProgress`, `pendingReviews`)
 *  2. Quick Actions Hub (`4` equal-height cards `items-stretch` -> `h-full`)
 *  3. Actionable Queues Grid (`PendingReviews` + `TodoList` side-by-side in 2-col grid)
 *  4. Active Courses Portfolio (real deduplicated case counts & material readiness)
 *  5. Monthly Schedule Calendar (compact at bottom, deduplicated by `caseGroupId`)
 */

const MONTH_VIEW_MIN_WEEKS = 5;

const LINK_FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function formatPendingReviewCaseTitle(caseTitle: string, caseVersion?: number): string {
  const base = (caseTitle ?? "").trim();
  if (!base) return "—";
  return caseVersion && caseVersion > 1 ? `${base} (v${caseVersion})` : base;
}

export function resolveCalendarCasePath(caseItem: Pick<Case, "id">): string {
  return buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: caseItem.id });
}

function QueueCard({
  title,
  count,
  children,
  className,
}: {
  title: string;
  count?: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cx(
        "flex h-full flex-col gap-3 rounded-eb-xl border border-line-soft bg-surface p-5 shadow-eb-card",
        className,
      )}
      aria-label={title}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex min-w-0 items-baseline gap-1.5 text-[16px] leading-6 font-medium text-ink">
          <span className="truncate">{title}</span>
          {count !== undefined && (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-selected px-2 py-0.5 text-[12px] leading-4 font-medium tabular-nums text-link">
              {count}
            </span>
          )}
        </h2>
      </div>
      {children}
    </section>
  );
}

function NoteRow({ children }: { children: ReactNode }) {
  return <p className="rounded-eb-lg bg-canvas px-3.5 py-3 text-[13px] leading-5 text-ink-secondary">{children}</p>;
}

function TodoList({ todos }: { todos: LecturerTodo[] }) {
  const { t } = useTranslation();
  if (todos.length === 0) return <NoteRow>{t("g4.dashboard.todoEmpty")}</NoteRow>;
  return (
    <ul className="flex flex-col gap-2">
      {todos.map((todo) => {
        const desc = describeTodo(todo, t, "dashboard");
        const targetUrl =
          todo.kind === "materialFailed"
            ? todo.courseId
              ? buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: todo.courseId })
              : PATHS.LECTURER.COURSES
            : todo.courseId
              ? buildPath(PATHS.LECTURER.COURSE_CASES, { courseId: todo.courseId })
              : PATHS.LECTURER.CASES;
        return (
          <li key={todo.key}>
            <Link
              to={targetUrl}
              className={cx(
                "group flex items-center justify-between gap-3 rounded-eb-lg bg-canvas px-3.5 py-3 transition-colors hover:bg-surface-hover",
                LINK_FOCUS,
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={cx(
                    "flex size-8 shrink-0 items-center justify-center rounded-eb-md text-[13px] font-semibold tabular-nums",
                    todo.kind === "materialFailed"
                      ? "bg-error-bg text-error-text"
                      : "bg-primary-subtle text-primary",
                  )}
                >
                  {desc.lead}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="truncate text-[14px] leading-5 font-medium text-ink transition-colors group-hover:text-primary">
                    {desc.title}
                  </p>
                  <p className="truncate text-[12px] leading-4 text-ink-secondary">{desc.meta}</p>
                </div>
              </div>
              <ChevronRight size={16} className="shrink-0 text-ink-muted transition-colors group-hover:text-primary" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function PendingReviews({ dash, onRetry }: { dash: LoadState<LecturerDashboard>; onRetry: () => void }) {
  const { t } = useTranslation();
  if (dash.status === "loading") {
    return (
      <SkeletonRegion className="flex flex-col gap-2 rounded-eb-lg bg-canvas px-3.5 py-3">
        <SkeletonLine width="70%" />
        <SkeletonLine width="45%" size="sm" />
      </SkeletonRegion>
    );
  }
  if (dash.status === "error") {
    return (
      <div role="alert" className="flex flex-col items-start gap-2 rounded-eb-lg bg-canvas px-3.5 py-3">
        <p className="text-[12px] leading-4 text-ink-secondary">
          {dash.code === 403 ? t("g4.queue.errors.forbidden") : t("g4.dashboard.loadError")}
        </p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t("g2.common.retry")}
        </Button>
      </div>
    );
  }
  const items = dash.data.pendingItems;
  if (items.length === 0) return <NoteRow>{t("g4.dashboard.pendingEmpty")}</NoteRow>;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => {
        const at = new Date(item.submittedAt);
        const displayCaseTitle = formatPendingReviewCaseTitle(item.caseTitle, item.caseVersion);
        return (
          <li key={item.submissionId}>
            <Link
              to={item.caseId ? buildPath(PATHS.LECTURER.CASE_FEEDBACK, { caseId: item.caseId }) : PATHS.LECTURER.FEEDBACK}
              className={cx(
                "group flex items-center justify-between gap-3 rounded-eb-lg bg-canvas px-3.5 py-3 transition-colors hover:bg-surface-hover",
                LINK_FOCUS,
              )}
            >
              <Avatar initials={initialsOf(item.studentName) || "—"} size="sm" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p
                  className="truncate text-[14px] leading-5 font-medium text-ink transition-colors group-hover:text-primary"
                  title={item.studentName}
                >
                  {item.studentName || "—"}
                </p>
                <p className="flex min-w-0 gap-1 text-[12px] leading-4 text-ink-secondary">
                  <span className="truncate" title={displayCaseTitle}>
                    {displayCaseTitle}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0 whitespace-nowrap">{isValidDate(at) ? formatDateTime(at) : "—"}</span>
                </p>
              </div>
              <ChevronRight size={16} className="shrink-0 text-ink-muted transition-colors group-hover:text-primary" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function MonthView({ month, today, cases }: { month: Date; today: Date; cases: Case[] }) {
  const { t } = useTranslation();
  const weeks = useMemo(() => buildMonthWeeks(month, today, MONTH_VIEW_MIN_WEEKS), [month, today]);
  const weekdays = t("g4.calendar.weekdays", { returnObjects: true }) as string[];

  const casesByDay = useMemo(() => groupCasesByDay(cases), [cases]);

  return (
    <div className="min-w-0 flex-1 rounded-eb-lg bg-canvas px-2 pb-2 ring-1 ring-line-soft ring-inset">
      <table
        className="w-full table-fixed border-separate border-spacing-0"
        aria-label={t("g4.calendar.monthTitle", { month: month.getMonth() + 1, year: month.getFullYear() })}
      >
        <thead>
          <tr>
            {weekdays.map((w) => (
              <th key={w} scope="col" className="h-9 px-1 py-2 text-center text-[12px] leading-4 font-medium text-ink-secondary">
                {w}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0].key}>
              {week.map((d) => {
                const dayCases = casesByDay.get(d.key) ?? [];
                return (
                  <td
                    key={d.key}
                    className="h-24 bg-surface p-2 align-top shadow-[inset_0_0_0_0.5px_var(--color-line-soft)] transition-colors hover:bg-surface-muted/60"
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span
                        aria-current={d.isToday ? "date" : undefined}
                        className={cx(
                          "inline-flex size-5 items-center justify-center rounded-full text-[12px] leading-4 font-medium",
                          d.isToday ? "bg-primary text-white" : d.inMonth ? "text-ink" : "text-ink-muted",
                        )}
                      >
                        {d.day}
                      </span>
                      {d.isToday && (
                        <span className="rounded-full bg-primary-subtle px-1.5 py-0.5 text-[12px] font-medium whitespace-nowrap text-primary">
                          {t("g4.calendar.today")}
                        </span>
                      )}
                    </div>
                    {dayCases.length > 0 && (
                      <div className="flex flex-col gap-1 overflow-hidden">
                        {dayCases.slice(0, 2).map((c) => {
                          const ver = c.version ?? 1;
                          const pillTitle = ver > 1 ? `${c.title} (v${ver})` : c.title;
                          return (
                            <Link
                              key={c.id}
                              to={resolveCalendarCasePath(c)}
                              className={cx(
                                "group flex flex-col gap-0.5 truncate rounded px-2 py-1 text-[12px] leading-tight font-medium transition-colors duration-150",
                                c.status === "PUBLISHED"
                                  ? "bg-primary text-white hover:bg-primary-hover"
                                  : "bg-accent text-white hover:bg-accent/90",
                              )}
                              title={`${pillTitle} (${t(`g3.status.${c.status}`)})`}
                            >
                              <span className="truncate">{pillTitle}</span>
                            </Link>
                          );
                        })}
                        {dayCases.length > 2 && (
                          <span className="px-1 text-[12px] font-medium text-ink-secondary">
                            {t("g4.dashboard.moreCases", { count: dayCases.length - 2 })}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LecturerDashboardPage() {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  const { state, retry } = useLecturerCourseCases({ withMaterials: true });
  const { state: dashState, retry: retryDash } = useLecturerDashboard();
  const dash = dashState.status === "ready" ? dashState.data : null;
  const [today] = useState(() => new Date());
  const [month, setMonth] = useState(() => startOfMonth(today));
  const [mode, setMode] = useState("ALL");
  const [course, setCourse] = useState("ALL");

  const ready = state.status === "ready" ? state.data : null;

  // Deduplicated cases filtered by selected course and learning mode for the calendar
  const filteredCases = useMemo(() => {
    if (!ready) return [];
    const rawCases = ready
      .filter(({ course: c }) => course === "ALL" || c.id === course)
      .flatMap(({ cases }) => cases);
    return groupCaseFamilies(rawCases)
      .map((f) => f.primary)
      .filter((c) => mode === "ALL" || c.learningMode === mode);
  }, [ready, course, mode]);

  const todos = useMemo(() => {
    if (!ready) return [];
    return lecturerTodos(ready.filter(({ course: c }) => course === "ALL" || c.id === course));
  }, [ready, course]);

  if (state.status === "error") {
    return (
      <div className="flex flex-1 flex-col pb-5">
        <ErrorState
          title={t("g4.dashboard.loadError")}
          onRetry={() => {
            retry();
            if (dashState.status === "error") retryDash();
          }}
          errorCode={state.code}
          occurredAt={state.at}
        />
      </div>
    );
  }

  const metricValue = (value: number | null) =>
    value !== null ? value : dashState.status === "error" ? "—" : <SkeletonLine width={16} />;
  const metrics = [
    { icon: BookOpen, stroke: 1.7, label: t("g4.dashboard.metrics.courses"), value: metricValue(dash ? dash.courses : null) },
    { icon: Clock, stroke: 1.5, label: t("g4.dashboard.metrics.published"), value: metricValue(dash ? dash.publishedCases : null) },
    {
      icon: SquarePen,
      stroke: 1.5,
      label: t("g4.dashboard.metrics.drafts"),
      value: metricValue(dash ? (dash.draftsInProgress ?? dash.draftCases) : null),
    },
    { icon: FileText, stroke: 1.7, label: t("g4.dashboard.metrics.pending"), value: metricValue(dash ? dash.pendingReviews : null) },
  ];

  const quickActions: {
    icon: LucideIcon;
    title: string;
    desc: string;
    to: string;
    badge?: string;
  }[] = [
    {
      icon: FileText,
      title: t("g4.dashboard.quickActions.aiStudio.title"),
      desc: t("g4.dashboard.quickActions.aiStudio.desc"),
      to: PATHS.LECTURER.AI_STUDIO,
      badge: t("g4.dashboard.quickActions.aiStudioBadge"),
    },
    {
      icon: CloudUpload,
      title: t("g4.dashboard.quickActions.materials.title"),
      desc: t("g4.dashboard.quickActions.materials.desc"),
      to: PATHS.LECTURER.COURSES,
    },
    {
      icon: Clock,
      title: t("g4.dashboard.quickActions.cases.title"),
      desc: t("g4.dashboard.quickActions.cases.desc"),
      to: PATHS.LECTURER.CASES,
    },
    {
      icon: BarChart2,
      title: t("g4.dashboard.quickActions.stats.title"),
      desc: t("g4.dashboard.quickActions.stats.desc"),
      to: PATHS.LECTURER.STATISTICS,
    },
  ];

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
      className="flex flex-col gap-6"
    >
      {/* 1. 4 KPI Metric Cards */}
      <div className="grid grid-cols-2 gap-5 min-[1440px]:grid-cols-4">
        {metrics.map((m) => (
          <MetricCard
            key={m.label}
            variant="inline"
            icon={m.icon}
            iconStrokeWidth={m.stroke}
            label={m.label}
            value={m.value}
          />
        ))}
      </div>

      {/* 2. Quick Actions Hub (4 equal-height cards) */}
      <section aria-label={t("g4.dashboard.quickActions.title")} className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[18px] leading-6 font-medium text-ink">
              {t("g4.dashboard.quickActions.title")}
            </h2>
            <p className="text-[13px] leading-5 text-ink-secondary">
              {t("g4.dashboard.quickActions.subtitle")}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => (
            <Link
              key={action.title}
              to={action.to}
              className="group flex h-full flex-col justify-between rounded-eb-xl border border-line-soft bg-surface p-5 shadow-eb-card transition-shadow duration-200 hover:shadow-eb-hover"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex size-10 items-center justify-center rounded-eb-lg bg-primary-subtle text-primary">
                    <action.icon size={20} strokeWidth={1.75} />
                  </div>
                  {action.badge && (
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-primary-subtle px-2 py-0.5 text-[12px] font-medium text-primary">
                      {action.badge}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-[15px] font-medium text-ink transition-colors group-hover:text-primary">
                    {action.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-5 text-ink-secondary">{action.desc}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-1 text-[12px] font-medium text-primary">
                <span>{t("g4.dashboard.access")}</span>
                <ArrowRight size={14} />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Actionable Queues Grid (PendingReviews + TodoList side-by-side) */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2">
        <QueueCard title={t("g4.dashboard.pendingTitle")} count={dash ? dash.pendingReviews : undefined}>
          <PendingReviews dash={dashState} onRetry={retryDash} />
        </QueueCard>
        <QueueCard title={t("g4.dashboard.todoTitle")} count={ready ? todos.length : undefined}>
          {ready ? (
            <TodoList todos={todos} />
          ) : (
            <SkeletonRegion className="flex flex-col gap-2 rounded-eb-lg bg-canvas px-3.5 py-3">
              <SkeletonLine width="70%" />
              <SkeletonLine width="45%" size="sm" />
            </SkeletonRegion>
          )}
        </QueueCard>
      </div>

      {/* 4. Active Courses Portfolio */}
      <section aria-label={t("g4.dashboard.coursesSection.title")} className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[18px] leading-6 font-medium text-ink">
              {t("g4.dashboard.coursesSection.title")}
            </h2>
            <p className="text-[13px] leading-5 text-ink-secondary">
              {t("g4.dashboard.coursesSection.subtitle")}
            </p>
          </div>
          <Link
            to={PATHS.LECTURER.COURSES}
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-primary hover:underline"
          >
            <span>{t("g4.dashboard.coursesSection.viewAll")}</span>
            <ChevronRight size={16} />
          </Link>
        </div>

        {ready && ready.length > 0 ? (
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ready.map(({ course: c, cases, materials }) => {
              const families = groupCaseFamilies(cases);
              const totalCases = families.length;
              const pubCount = families.filter((f) => f.primary.status === "PUBLISHED").length;
              const readyMaterials =
                materials?.filter((m) => m.processingStatus === "COMPLETED").length ?? c.materialsReady ?? 0;
              const totalMaterials = materials?.length ?? c.materialsCount ?? 0;

              return (
                <div
                  key={c.id}
                  className="flex h-full flex-col justify-between rounded-eb-xl border border-line-soft bg-surface p-5 shadow-eb-card transition-shadow duration-200 hover:shadow-eb-hover"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-md bg-primary-subtle px-2 py-0.5 text-[12px] font-medium whitespace-nowrap text-primary">
                        {c.courseCode ?? t("g4.dashboard.courseSectionFallback")}
                      </span>
                      <span className="flex items-center gap-1.5 text-[12px] whitespace-nowrap text-ink-secondary">
                        <span className={cx("size-2 rounded-full", c.active ? "bg-success" : "bg-ink-muted")} />
                        {c.active ? t("g4.dashboard.statusActive") : t("g4.dashboard.statusInactive")}
                      </span>
                    </div>
                    <div>
                      <h3 className="line-clamp-1 text-[16px] leading-6 font-medium text-ink">{c.name}</h3>
                      {c.description && (
                        <p className="mt-1 line-clamp-2 max-w-[68ch] text-[13px] leading-5 text-ink-secondary">
                          {c.description}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 border-t border-line-soft pt-2 text-[12px] text-ink-secondary">
                      <span className="flex items-center gap-1.5 whitespace-nowrap">
                        <GitBranch size={14} className="shrink-0 text-primary" />
                        <span>{t("g4.dashboard.casesCount", { total: totalCases, published: pubCount })}</span>
                      </span>
                      <span className="flex items-center gap-1.5 whitespace-nowrap">
                        <FileText size={14} className="shrink-0 text-ink-muted" />
                        <span>{t("g4.dashboard.materialsCount", { ready: readyMaterials, total: totalMaterials })}</span>
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 pt-4">
                    <Link
                      to={buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: c.id })}
                      className="text-[12px] font-medium whitespace-nowrap text-ink-secondary transition-colors hover:text-primary"
                    >
                      {t("g4.dashboard.materialsLink")}
                    </Link>
                    <Link
                      to={buildPath(PATHS.LECTURER.COURSE_CASES, { courseId: c.id })}
                      className="inline-flex items-center gap-1 rounded-md bg-canvas px-3 py-1.5 text-[12px] font-medium whitespace-nowrap text-primary transition-colors hover:bg-primary-subtle"
                    >
                      <span>{t("g4.dashboard.enterCourse")}</span>
                      <ChevronRight size={14} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : ready ? (
          <div className="flex flex-col items-center justify-center rounded-eb-xl border border-line-soft bg-surface p-8 text-center shadow-eb-card">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary-subtle text-primary">
              <BookOpen size={24} />
            </div>
            <h3 className="text-[16px] font-medium text-ink">{t("g4.dashboard.coursesSection.noCoursesTitle")}</h3>
            <p className="mt-1 max-w-md text-[13px] leading-5 text-ink-secondary">
              {t("g4.dashboard.coursesSection.noCoursesDesc")}
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" leadingIcon={Plus} to={PATHS.LECTURER.COURSES}>
                {t("g4.dashboard.coursesSection.createCourse")}
              </Button>
            </div>
          </div>
        ) : (
          <SkeletonRegion className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex h-44 flex-col gap-3 rounded-eb-xl bg-surface p-5 shadow-eb-card">
                <SkeletonLine width="35%" size="sm" />
                <SkeletonLine width="75%" />
                <SkeletonLine width="60%" size="sm" />
              </div>
            ))}
          </SkeletonRegion>
        )}
      </section>

      {/* 5. Monthly Schedule Calendar (compact at bottom, without redundant 1-option Month select) */}
      <section className="flex flex-col gap-3 rounded-eb-xl bg-surface p-5 shadow-eb-card" aria-label={t("g4.dashboard.calendarLabel")}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <p className="text-[16px] leading-6 font-medium text-ink" aria-live="polite">
              {t("g4.calendar.monthTitle", { month: month.getMonth() + 1, year: month.getFullYear() })}
            </p>
            <MonthStepper
              onPrevious={() => setMonth((m) => addMonths(m, -1))}
              onNext={() => setMonth((m) => addMonths(m, 1))}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusTabs
              label={t("g4.dashboard.modeFilter")}
              value={mode}
              onChange={setMode}
              items={[
                { value: "ALL", label: t("g4.common.all") },
                { value: "BRANCHING_STUDY", label: t("g4.common.branching"), tone: "neutral" },
                { value: "REVIEW_STUDY", label: t("g4.common.review"), tone: "neutral" },
              ]}
            />
            <FilterControl
              label={t("g4.dashboard.courseFilter")}
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              options={[
                { value: "ALL", label: t("g4.dashboard.filter") },
                ...(ready ?? []).map(({ course: c }) => ({
                  value: c.id,
                  label: c.courseCode ? `${c.courseCode} · ${c.name}` : c.name,
                })),
              ]}
            />
            <Button variant="primary" size="sm" leadingIcon={Plus} to={PATHS.LECTURER.AI_STUDIO}>
              {t("g4.dashboard.createCase")}
            </Button>
          </div>
        </div>

        <MonthView month={month} today={today} cases={filteredCases} />
      </section>
    </motion.div>
  );
}
