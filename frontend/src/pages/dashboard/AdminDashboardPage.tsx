import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCheck,
  Cpu,
  Database,
  FileText,
  GitBranch,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import {
  ErrorState,
  SkeletonLine,
  SkeletonRegion,
  formatClockTime,
  formatDateTime,
  isValidDate,
} from "@/components/feedback";
import { AnimatedCount, Button, cx, FOCUS_RING, SPRING_PILL, StatusPill, TWEEN_DATA } from "@/components/ds";
import {
  InteractiveActivityTrendChart,
  InteractiveRoleDonutChart,
  WeeklySignupSparkBars,
} from "@/components/stats/AdminInteractiveCharts";
import { formatAdminAlertLabel } from "@/layouts/shell/HeaderActions.helpers";
import { PATHS } from "@/routes/paths";
import { adminHealthService } from "@/services/adminHealthService";
import { ADMIN_ALERTS_UPDATED_EVENT, adminService } from "@/services/adminService";
import type { HealthState, SystemHealth } from "@/services/mappers/adminHealth";
import type {
  AdminActivityRange,
  AdminAlertState,
  AdminOverview,
} from "@/services/mappers/adminOverview";
import { AdminPanel } from "@/pages/admin/components/AdminPanel";
import { resolveAdminAlertDestination } from "@/pages/admin/adminErrorHelper";
import { eventLabel, eventMetaLabel } from "@/pages/admin/adminLogLabels";
import { httpStatusOf, type LoadState } from "@/pages/statistics/useLecturerCourseCases";

type HealthLoad =
  | { kind: "loading" }
  | { kind: "ready"; health: SystemHealth }
  | { kind: "error"; code?: number | string; at: Date };

function useSystemHealth() {
  const [state, setState] = useState<HealthLoad>({ kind: "loading" });
  const fetchHealth = useCallback(() => {
    adminHealthService
      .getSystemHealth()
      .then((health) => setState({ kind: "ready", health }))
      .catch((err: { response?: { status?: number }; code?: string }) =>
        setState({ kind: "error", code: err.response?.status ?? err.code, at: new Date() }),
      );
  }, []);
  useEffect(fetchHealth, [fetchHealth]);
  const reload = useCallback(() => {
    setState({ kind: "loading" });
    fetchHealth();
  }, [fetchHealth]);
  return { state, reload };
}

function useAdminOverview() {
  const [range, setRange] = useState<AdminActivityRange>("7d");
  const [state, setState] = useState<LoadState<AdminOverview>>({ status: "loading" });
  const [rangeLoading, setRangeLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminService.getOverview(range).then(
      (data) => {
        if (cancelled) return;
        setState({ status: "ready", data });
        setRangeLoading(false);
      },
      (error: unknown) => {
        if (cancelled) return;
        setRangeLoading(false);
        const code = httpStatusOf(error);
        setState((prev) => (prev.status === "ready" ? prev : { status: "error", code, at: new Date() }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [attempt, range]);

  useEffect(() => {
    function onAlertsUpdated(event: Event) {
      const detail = (event as CustomEvent<AdminAlertState[]>).detail;
      if (!Array.isArray(detail)) return;
      setState((prev) =>
        prev.status === "ready"
          ? { ...prev, data: { ...prev.data, alertStates: detail } }
          : prev,
      );
    }
    window.addEventListener(ADMIN_ALERTS_UPDATED_EVENT, onAlertsUpdated);
    return () => window.removeEventListener(ADMIN_ALERTS_UPDATED_EVENT, onAlertsUpdated);
  }, []);

  const setAlertStates = useCallback((nextAlerts: AdminAlertState[]) => {
    setState((prev) =>
      prev.status === "ready"
        ? { ...prev, data: { ...prev.data, alertStates: nextAlerts } }
        : prev,
    );
  }, []);

  return {
    state,
    range,
    rangeLoading,
    setRange: (next: AdminActivityRange) => {
      if (range === next) return;
      setRangeLoading(true);
      setRange(next);
    },
    setAlertStates,
    retry: () => {
      setRangeLoading(true);
      setState({ status: "loading" });
      setAttempt((n) => n + 1);
    },
  };
}

function formatLogTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return isValidDate(d) ? formatDateTime(d) : "—";
}

function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

/** Group 8: Actionable Unresolved Issues Triage Strip with Persisted PostgreSQL Lifecycle. */
function AlertTriageStrip({
  alertStates,
  onAlertsChanged,
}: {
  alertStates: AdminAlertState[];
  onAlertsChanged: (next: AdminAlertState[]) => void;
}) {
  const { t } = useTranslation();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [ackError, setAckError] = useState(false);
  const [showAcknowledged, setShowAcknowledged] = useState(false);

  if (alertStates.length === 0) return null;

  const unacknowledged = alertStates.filter((a) => !a.acknowledgedAt);
  const acknowledged = alertStates.filter((a) => Boolean(a.acknowledgedAt));
  const allAcknowledged = unacknowledged.length === 0;
  const visibleAlerts = showAcknowledged || allAcknowledged ? alertStates : unacknowledged;
  const primaryTarget = resolveAdminAlertDestination((unacknowledged[0] ?? alertStates[0]).type);

  async function toggleAck(alertIds?: string[], reset = false) {
    const key = alertIds?.join(",") ?? "__all__";
    if (busyId) return;
    setBusyId(key);
    setAckError(false);
    try {
      const res = await adminService.acknowledgeAlerts({ alertIds, reset });
      onAlertsChanged(res.alertStates);
    } catch {
      setAckError(true);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      aria-label={t("g2.courses.details.attention")}
      className={cx(
        "flex min-w-0 flex-col gap-3 rounded-eb-xl bg-surface px-5 py-3.5 shadow-eb-card lg:flex-row lg:items-center lg:justify-between",
        allAcknowledged ? "border border-line" : "border border-warning/30 bg-warning/10!",
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-[13px] leading-5">
        <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold whitespace-nowrap text-ink">
          <AlertTriangle
            aria-hidden="true"
            size={16}
            className={cx("shrink-0", allAcknowledged ? "text-ink-secondary" : "text-warning")}
          />
          <span>
            {t("g6.dashboard.attentionTitle", {
              count: allAcknowledged ? alertStates.length : unacknowledged.length,
            })}
          </span>
        </span>

        {visibleAlerts.map((alert) => {
          const isUnacked = !alert.acknowledgedAt;
          const label = formatAdminAlertLabel(alert, t);
          return (
            <div
              key={alert.id}
              className={cx(
                "inline-flex flex-wrap items-center gap-1.5 rounded-full px-3 py-1",
                isUnacked ? "bg-warning-bg/75" : "bg-canvas",
              )}
            >
              <Link
                to={resolveAdminAlertDestination(alert.type)}
                className={cx(
                  "font-medium hover:underline",
                  isUnacked ? "text-ink" : "text-ink-secondary",
                  FOCUS_RING,
                )}
              >
                {label}
              </Link>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => void toggleAck([alert.id], !isUnacked)}
                aria-label={`${isUnacked ? t("g1.landing.how.demo.done") : t("g2.common.retry")}: ${label}`}
                title={isUnacked ? t("g1.landing.how.demo.done") : t("g2.common.retry")}
                className={cx(
                  "inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors",
                  isUnacked
                    ? "bg-surface text-primary hover:bg-selected"
                    : "text-ink-secondary hover:bg-surface hover:text-ink",
                  FOCUS_RING,
                )}
              >
                {isUnacked ? (
                  <Check size={12} aria-hidden="true" />
                ) : (
                  <RotateCcw size={12} aria-hidden="true" />
                )}
              </button>
            </div>
          );
        })}

        {!allAcknowledged && acknowledged.length > 0 && (
          <button
            type="button"
            onClick={() => setShowAcknowledged((v) => !v)}
            className={cx(
              "cursor-pointer rounded-full bg-canvas px-2.5 py-1 text-[12px] font-medium whitespace-nowrap text-ink-secondary hover:bg-surface-hover hover:text-ink",
              FOCUS_RING,
            )}
          >
            {showAcknowledged
              ? t("g5.common.showLess")
              : `${t("g1.landing.how.demo.done")} (${acknowledged.length})`}
          </button>
        )}

        {ackError && (
          <span role="alert" className="text-[12px] font-medium text-error-text">
            {t("g6.noData.serverError")}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {!allAcknowledged && unacknowledged.length > 1 && (
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={CheckCheck}
            disabled={busyId !== null}
            onClick={() => void toggleAck(undefined, false)}
          >
            {t("g1.landing.how.demo.done")}
          </Button>
        )}
        <Button variant="secondary" size="sm" to={primaryTarget}>
          {t("g6.dashboard.viewDetails")}
        </Button>
      </div>
    </section>
  );
}

/** Group 1: 4 Executive KPI Cards — non-truncating titles + balanced value/pill row. */
function ExecutiveKpiGrid({ overview }: { overview: AdminOverview }) {
  const { t } = useTranslation();
  const { kpis, roleBreakdown, caseBreakdown, materialBreakdown, aiBreakdown } = overview;
  const currentMonth = new Date().getMonth() + 1;

  return (
    <section
      aria-label={t("shell.titles.adminDashboard")}
      className="grid min-w-0 grid-cols-2 items-stretch overflow-hidden rounded-eb-xl bg-surface shadow-eb-card xl:grid-cols-4"
    >
      <div className="flex min-w-0 flex-col gap-2 border-line-soft p-3 even:border-l max-xl:nth-[n+3]:border-t sm:p-5 xl:not-first:border-l">
        <span className="text-[13px] leading-5 font-medium text-ink-secondary">
          {t("g6.dashboard.kpi.users")}
        </span>
        <div className="flex flex-col items-start gap-2">
          <span className="text-[28px] leading-9 font-semibold tabular-nums text-ink">
            <AnimatedCount value={kpis.totalUsers} />
          </span>
          <StatusPill tone="info" size="xs" icon={TrendingUp}>
            {t("g6.dashboard.kpi.growthThisMonth", { count: kpis.userGrowthThisMonth, month: currentMonth })}
          </StatusPill>
        </div>
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] leading-4 tabular-nums text-ink-secondary">
          <span className="whitespace-nowrap">
            {roleBreakdown.studentsCount} {t("g6.dashboard.usersByRole.students")}
          </span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">
            {roleBreakdown.lecturersCount} {t("g6.dashboard.usersByRole.lecturers")}
          </span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">
            {roleBreakdown.adminsCount} {t("g6.dashboard.usersByRole.admins")}
          </span>
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-2 border-line-soft p-3 even:border-l max-xl:nth-[n+3]:border-t sm:p-5 xl:not-first:border-l">
        <span className="text-[13px] leading-5 font-medium text-ink-secondary">
          {t("g6.dashboard.kpi.openCourses")}
        </span>
        <div className="flex flex-col items-start gap-2">
          <span className="text-[28px] leading-9 font-semibold tabular-nums text-ink">
            <AnimatedCount value={kpis.openCourses} />
          </span>
          <StatusPill tone="info" size="xs" icon={TrendingUp}>
            {t("g6.dashboard.kpi.growthThisMonth", { count: kpis.courseGrowthThisMonth, month: currentMonth })}
          </StatusPill>
        </div>
        <span className="text-[12px] leading-4 tabular-nums text-ink-secondary">
          {t("g6.courses.stats.materials", {
            ready: materialBreakdown.completed,
            total: materialBreakdown.total,
          })}
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-2 border-line-soft p-3 even:border-l max-xl:nth-[n+3]:border-t sm:p-5 xl:not-first:border-l">
        <span className="text-[13px] leading-5 font-medium text-ink-secondary">
          {t("g6.dashboard.kpi.publishedCases")}
        </span>
        <div className="flex flex-col items-start gap-2">
          <span className="text-[28px] leading-9 font-semibold tabular-nums text-ink">
            <AnimatedCount value={kpis.publishedCases} />
          </span>
          <StatusPill tone="success" size="xs" icon={TrendingUp}>
            {t("g6.dashboard.kpi.growthThisMonth", { count: kpis.caseGrowthThisMonth, month: currentMonth })}
          </StatusPill>
        </div>
        <span className="text-[12px] leading-4 tabular-nums text-ink-secondary">
          {caseBreakdown.publishedBranching} {t("g6.cases.analytics.modeBranching")} · {caseBreakdown.publishedReview}{" "}
          {t("g6.cases.analytics.modeReview")}
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-2 border-line-soft p-3 even:border-l max-xl:nth-[n+3]:border-t sm:p-5 xl:not-first:border-l">
        <span className="text-[13px] leading-5 font-medium text-ink-secondary">
          {t("g6.dashboard.kpi.aiGenerations")}
        </span>
        <div className="flex flex-col items-start gap-2">
          <span className="text-[28px] leading-9 font-semibold tabular-nums text-ink">
            <AnimatedCount value={kpis.aiCaseGenerations} />
          </span>
          {kpis.aiCaseFailures > 0 ? (
            <Link to={PATHS.ADMIN.AI_SERVICE} className={cx("rounded-full", FOCUS_RING)}>
              <StatusPill tone="warning" size="xs" icon={AlertTriangle}>
                {t("g6.dashboard.kpi.aiErrors", { count: kpis.aiCaseFailures })}
              </StatusPill>
            </Link>
          ) : (
            <StatusPill tone="success" size="xs">
              {t("g6.dashboard.kpi.noAiErrors")}
            </StatusPill>
          )}
        </div>
        <span className="truncate text-[12px] leading-4 tabular-nums text-ink-secondary">
          {[aiBreakdown.provider, aiBreakdown.model, t("g6.logs.filterTime.thirtyDays")]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
    </section>
  );
}

function healthLabel(state: HealthState | undefined, t: (k: string) => string): {
  label: string;
  tone: "success" | "error" | "neutral";
} {
  if (state === "UP") return { label: t("g6.dashboard.health.up"), tone: "success" };
  if (state === "DOWN") return { label: t("g6.dashboard.health.down"), tone: "error" };
  return { label: "—", tone: "neutral" };
}

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const reduced = useReducedMotion() ?? false;
  const { state, range, rangeLoading, setRange, setAlertStates, retry } = useAdminOverview();
  const health = useSystemHealth();

  if (state.status === "loading") {
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-5 pb-6">
        <SkeletonRegion label={t("common.loading")} className="flex flex-col gap-5">
          <div className="grid min-w-0 grid-cols-1 gap-0 overflow-hidden rounded-eb-xl bg-surface shadow-eb-card sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-eb-xl bg-surface p-5 shadow-eb-card">
                <SkeletonLine width="60%" size="sm" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="h-72 rounded-eb-xl bg-surface shadow-eb-card xl:col-span-8" />
            <div className="h-72 rounded-eb-xl bg-surface shadow-eb-card xl:col-span-4" />
          </div>
        </SkeletonRegion>
      </div>
    );
  }

  if (state.status === "error") {
    const key =
      state.code === 403
        ? "g6.noData.forbidden"
        : state.code === undefined
          ? "g6.noData.networkError"
          : "g6.noData.serverError";
    return (
      <div className="flex flex-1 flex-col pb-6">
        <ErrorState
          title={t("g6.dashboard.loadError")}
          description={t(key)}
          onRetry={() => {
            retry();
            health.reload();
          }}
        />
      </div>
    );
  }

  const overview = state.data;
  const {
    alertStates,
    roleBreakdown,
    kpis,
    weeklySignups,
    caseBreakdown,
    materialBreakdown,
    aiBreakdown,
    activitySeries,
    casesByCourse,
    recentLogs,
    systemHealth,
  } = overview;

  const liveAppServer: HealthState | undefined =
    health.state.kind === "ready" ? health.state.health.appServer : systemHealth?.appServer;
  const liveDb: HealthState | undefined =
    health.state.kind === "ready" ? health.state.health.database : systemHealth?.database;
  const liveAi: HealthState | undefined = systemHealth?.aiService;
  const rawCheckedAt = health.state.kind === "ready" ? health.state.health.checkedAt : undefined;
  const checkedDate = rawCheckedAt ? new Date(rawCheckedAt) : null;
  const checkedTime = isValidDate(checkedDate) ? formatClockTime(checkedDate) : null;

  const totalCases = Math.max(1, caseBreakdown.total);
  const totalMaterials = Math.max(1, materialBreakdown.total);
  const totalAiRuns = aiBreakdown.succeeded + aiBreakdown.failedTotal;
  const maxCourseCases = Math.max(1, ...casesByCourse.map((c) => c.totalCount));

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5 pb-6">
      <AlertTriageStrip alertStates={alertStates} onAlertsChanged={setAlertStates} />
      <ExecutiveKpiGrid overview={overview} />

      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,2.25fr)_minmax(320px,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <AdminPanel
            variant="dashboard"
            title={
              range === "7d"
                ? t("g6.dashboard.activity.title")
                : `${t("g6.dashboard.activity.seriesCompletions")} (${t("g6.dashboard.activity.range30d")})`
            }
            subtitle={t("g6.dashboard.activity.subtitle")}
            actions={
              <div
                role="group"
                aria-label={t("g6.dashboard.activity.rangeGroupAria")}
                className="inline-flex items-center rounded-eb-md bg-canvas p-0.5"
              >
                {(["7d", "30d"] as const).map((opt) => {
                  const active = range === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRange(opt)}
                      className={cx(
                        "relative min-w-slot-pill cursor-pointer rounded-[6px] px-2.5 py-1 text-center text-[12px] leading-4 font-medium whitespace-nowrap transition-colors",
                        active ? "text-ink-inverse" : "text-ink-secondary hover:text-ink",
                        FOCUS_RING,
                      )}
                    >
                      {active && (
                        <motion.span
                          aria-hidden="true"
                          layoutId={reduced ? undefined : "admin-activity-range-pill"}
                          transition={SPRING_PILL}
                          className="pointer-events-none absolute inset-0 rounded-[6px] bg-primary shadow-xs"
                        />
                      )}
                      <span className="relative z-10">
                        {t(opt === "7d" ? "g6.dashboard.activity.range7d" : "g6.dashboard.activity.range30d")}
                      </span>
                    </button>
                  );
                })}
              </div>
            }
          >
            <InteractiveActivityTrendChart
              series={activitySeries}
              loading={rangeLoading}
              labels={{
                all: t("g4.common.all"),
                completions: t("g6.dashboard.activity.seriesCompletions"),
                logins: t("g6.dashboard.activity.seriesLogins"),
                published: t("g6.dashboard.activity.seriesPublished"),
                empty: t("g6.dashboard.activity.emptyRange"),
                chartAria: t("g6.dashboard.activity.chartAria", {
                  range: t(range === "7d" ? "g6.dashboard.activity.range7d" : "g6.dashboard.activity.range30d"),
                }),
              }}
            />
          </AdminPanel>
          <AdminPanel
            variant="dashboard"
            title={t("g6.cases.byMode")}
            actions={
              <Link
                to={PATHS.ADMIN.CASES}
                className={cx("inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap text-link hover:underline", FOCUS_RING)}
              >
                <span>{t("g6.cases.library")}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            }
          >
            <div className="flex flex-col gap-3.5 text-[13px]">
              <div className="flex flex-col gap-2">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                  <motion.div
                    initial={reduced ? false : { width: 0 }}
                    animate={{ width: `${pct(caseBreakdown.branching, totalCases)}%` }}
                    transition={reduced ? { duration: 0 } : TWEEN_DATA}
                    className="h-full bg-primary"
                    title={`${t("g6.cases.card.branchingMode")}: ${caseBreakdown.branching}`}
                  />
                  <motion.div
                    initial={reduced ? false : { width: 0 }}
                    animate={{ width: `${pct(caseBreakdown.review, totalCases)}%` }}
                    transition={reduced ? { duration: 0 } : TWEEN_DATA}
                    className="h-full bg-accent"
                    title={`${t("g6.cases.card.reviewMode")}: ${caseBreakdown.review}`}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[12.5px] tabular-nums">
                  <span className="flex items-center gap-1.5 text-ink">
                    <span className="size-2 rounded-full bg-primary" />
                    <span>{t("g6.cases.card.branchingMode")}:</span>
                    <strong className="font-semibold">{caseBreakdown.branching}</strong>
                  </span>
                  <span className="flex items-center gap-1.5 text-ink">
                    <span className="size-2 rounded-full bg-accent" />
                    <span>{t("g6.cases.card.reviewMode")}:</span>
                    <strong className="font-semibold">{caseBreakdown.review}</strong>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-line-soft pt-3 text-[12.5px] tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">{t("g6.cases.status.published")}</span>
                  <span className="font-semibold text-ink">{caseBreakdown.published}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">{t("g6.cases.status.draft")}</span>
                  <span className="font-medium text-ink">{caseBreakdown.draft}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">{t("g6.cases.status.reviewed")}</span>
                  <span className="font-medium text-ink">{caseBreakdown.reviewed}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">{t("g6.cases.status.approved")}</span>
                  <span className="font-medium text-ink">{caseBreakdown.approved}</span>
                </div>
              </div>

              {casesByCourse.length > 0 && (
                <ul className="flex flex-col gap-2 border-t border-line-soft pt-3">
                  {casesByCourse.slice(0, 3).map((course) => (
                    <li key={`${course.courseCode}-${course.courseName}`} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="truncate font-medium text-ink" title={`${course.courseCode} · ${course.courseName}`}>
                          {course.courseCode ? `${course.courseCode} · ${course.courseName}` : course.courseName}
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums text-ink">{course.totalCount}</span>
                      </div>
                      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-canvas">
                        <motion.div
                          initial={reduced ? false : { width: 0 }}
                          animate={{ width: `${Math.round((course.publishedCount / maxCourseCases) * 100)}%` }}
                          transition={reduced ? { duration: 0 } : TWEEN_DATA}
                          className="h-full bg-primary"
                        />
                        <motion.div
                          initial={reduced ? false : { width: 0 }}
                          animate={{ width: `${Math.round((course.draftCount / maxCourseCases) * 100)}%` }}
                          transition={reduced ? { duration: 0 } : TWEEN_DATA}
                          className="h-full bg-accent"
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </AdminPanel>
          <AdminPanel
            variant="dashboard"
            title={t("shell.titles.adminAiService")}
            actions={
              liveAi === "DOWN" ? (
                <StatusPill tone="error" size="xs">
                  {t("g6.dashboard.health.down")}
                </StatusPill>
              ) : aiBreakdown.failedTotal > 0 ? (
                <StatusPill tone="warning" size="xs">
                  {t("g6.logs.status.warning")}
                </StatusPill>
              ) : (
                <StatusPill tone={healthLabel(liveAi, t).tone} size="xs">
                  {healthLabel(liveAi, t).label}
                </StatusPill>
              )
            }
          >
            <div className="flex flex-1 flex-col justify-between gap-3.5 text-[13px]">
              <div className="flex flex-col gap-3.5">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                  {totalAiRuns > 0 && (
                    <>
                      <motion.div
                        initial={reduced ? false : { width: 0 }}
                        animate={{ width: `${pct(aiBreakdown.succeeded, totalAiRuns)}%` }}
                        transition={reduced ? { duration: 0 } : TWEEN_DATA}
                        className="h-full bg-success"
                      />
                      <motion.div
                        initial={reduced ? false : { width: 0 }}
                        animate={{ width: `${pct(aiBreakdown.upstreamFailures, totalAiRuns)}%` }}
                        transition={reduced ? { duration: 0 } : TWEEN_DATA}
                        className="h-full bg-error"
                      />
                      <motion.div
                        initial={reduced ? false : { width: 0 }}
                        animate={{ width: `${pct(aiBreakdown.timeoutFailures, totalAiRuns)}%` }}
                        transition={reduced ? { duration: 0 } : TWEEN_DATA}
                        className="h-full bg-warning"
                      />
                    </>
                  )}
                </div>

                <dl className="flex flex-col divide-y divide-line-soft text-[12.5px] tabular-nums">
                  {(aiBreakdown.provider || aiBreakdown.model) && (
                    <div className="flex items-center justify-between gap-2 py-1.5">
                      <dt className="text-ink-secondary">{t("g6.aiService.config.modelLabel")}</dt>
                      <dd className="truncate font-medium text-ink">
                        {[aiBreakdown.provider, aiBreakdown.model].filter(Boolean).join(" · ")}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 py-1.5">
                    <dt className="flex items-center gap-1.5 text-ink-secondary">
                      <Cpu size={13} aria-hidden="true" className="text-primary" />
                      <span>{t("g6.aiService.kpi.totalGenerated")}</span>
                    </dt>
                    <dd className="font-semibold text-ink">{aiBreakdown.succeeded}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-1.5">
                    <dt className="text-ink-secondary">{t("g6.logs.events.CASE_GENERATION_FAILED")}</dt>
                    <dd className={cx("font-semibold", aiBreakdown.failedTotal > 0 ? "text-error-text" : "text-ink")}>
                      {aiBreakdown.failedTotal}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-1.5">
                    <dt className="text-ink-secondary">{t("g6.aiService.kpi.avgDuration")}</dt>
                    <dd className="font-medium text-ink">
                      {aiBreakdown.succeeded > 0
                        ? t("g6.aiService.kpi.avgDurationValue", { seconds: aiBreakdown.avgDurationSeconds })
                        : "—"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-end border-t border-line-soft pt-2.5">
                <Link
                  to={PATHS.ADMIN.AI_SERVICE}
                  className={cx("inline-flex items-center gap-1 text-[12px] font-medium text-link hover:underline", FOCUS_RING)}
                >
                  <span>{t("g6.dashboard.viewDetails")}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </AdminPanel>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <AdminPanel
            title={t("g6.dashboard.usersByRole.title")}
            subtitle={t("g6.dashboard.usersByRole.subtitle")}
            actions={
              <Link
                to={PATHS.ADMIN.USERS}
                className={cx("inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap text-link hover:underline", FOCUS_RING)}
              >
                <span>{t("g6.dashboard.viewDetails")}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            }
          >
            <div className="flex flex-col gap-3.5">
              {kpis.totalUsers === 0 ? (
                <p className="py-6 text-center text-[13px] text-ink-secondary">{t("g6.dashboard.usersByRole.empty")}</p>
              ) : (
                <InteractiveRoleDonutChart
                  total={kpis.totalUsers}
                  unitLabel={t("g6.dashboard.kpi.users")}
                  segments={[
                    {
                      id: "student",
                      label: t("g6.dashboard.usersByRole.students"),
                      count: roleBreakdown.studentsCount,
                      percent: roleBreakdown.studentPercent,
                      strokeColor: "var(--color-primary)",
                      dotClass: "bg-primary",
                    },
                    {
                      id: "lecturer",
                      label: t("g6.dashboard.usersByRole.lecturers"),
                      count: roleBreakdown.lecturersCount,
                      percent: roleBreakdown.lecturerPercent,
                      strokeColor: "var(--color-accent)",
                      dotClass: "bg-accent",
                    },
                    {
                      id: "admin",
                      label: t("g6.dashboard.usersByRole.admins"),
                      count: roleBreakdown.adminsCount,
                      percent: roleBreakdown.adminPercent,
                      strokeColor: "var(--color-warning)",
                      dotClass: "bg-warning",
                    },
                  ]}
                />
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-3 text-[12px]">
                <StatusPill tone={overview.pendingLecturersCount > 0 ? "warning" : "neutral"} size="xs">
                  {t("g6.users.filterVerification.pending")}: {overview.pendingLecturersCount}
                </StatusPill>
                <StatusPill tone={overview.lockedUsersCount > 0 ? "error" : "neutral"} size="xs">
                  {t("g6.users.filterStatus.locked")}: {overview.lockedUsersCount}
                </StatusPill>
              </div>

              <WeeklySignupSparkBars points={weeklySignups} />
            </div>
          </AdminPanel>
          <AdminPanel
            title={t("g6.dashboard.health.indexing")}
            subtitle={checkedTime ? t("g6.dashboard.health.updatedAt", { time: checkedTime }) : undefined}
            actions={
              <StatusPill tone={materialBreakdown.failed > 0 ? "warning" : "success"} size="xs">
                {materialBreakdown.completed}/{materialBreakdown.total}
              </StatusPill>
            }
          >
            <div className="flex flex-col gap-3.5 text-[13px]">
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                <motion.div
                  initial={reduced ? false : { width: 0 }}
                  animate={{ width: `${pct(materialBreakdown.completed, totalMaterials)}%` }}
                  transition={reduced ? { duration: 0 } : TWEEN_DATA}
                  className="h-full bg-success"
                />
                <motion.div
                  initial={reduced ? false : { width: 0 }}
                  animate={{ width: `${pct(materialBreakdown.processing + materialBreakdown.pending, totalMaterials)}%` }}
                  transition={reduced ? { duration: 0 } : TWEEN_DATA}
                  className="h-full bg-accent"
                />
                <motion.div
                  initial={reduced ? false : { width: 0 }}
                  animate={{ width: `${pct(materialBreakdown.failed, totalMaterials)}%` }}
                  transition={reduced ? { duration: 0 } : TWEEN_DATA}
                  className="h-full bg-error"
                />
              </div>

              <dl className="flex flex-col divide-y divide-line-soft text-[12.5px] tabular-nums">
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <dt className="flex items-center gap-1.5 text-ink-secondary">
                    <FileText size={13} aria-hidden="true" className="text-success" />
                    <span>{t("g6.aiService.kpi.readyMaterials")}</span>
                  </dt>
                  <dd className="font-semibold text-ink">
                    {materialBreakdown.completed} ({pct(materialBreakdown.completed, totalMaterials)}%)
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <dt className="text-ink-secondary">{t("g6.aiService.status.processing")}</dt>
                  <dd className="font-medium text-ink">
                    {materialBreakdown.processing + materialBreakdown.pending}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-1.5">
                  <dt className="truncate text-ink-secondary">
                    {t("g2.materials.statusFailed")}
                    {materialBreakdown.failedCourseCodes.length > 0
                      ? ` (${materialBreakdown.failedCourseCodes.join(", ")})`
                      : ""}
                  </dt>
                  <dd className={cx("shrink-0 font-semibold", materialBreakdown.failed > 0 ? "text-error-text" : "text-ink")}>
                    {materialBreakdown.failed}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-2.5 text-[12px]">
                <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                  <GitBranch size={12} aria-hidden="true" />
                  <span>{t("g6.dashboard.health.appServer")}:</span>
                  <strong className="font-medium text-ink">{healthLabel(liveAppServer, t).label}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                  <Database size={12} aria-hidden="true" />
                  <span>{t("g6.dashboard.health.database")}:</span>
                  <strong className="font-medium text-ink">{healthLabel(liveDb, t).label}</strong>
                </span>
              </div>
            </div>
          </AdminPanel>
          <AdminPanel
            title={t("g6.dashboard.recentLog.title")}
            actions={
              <Link
                to={PATHS.ADMIN.LOGS}
                className={cx("inline-flex items-center gap-1 text-[12.5px] font-medium whitespace-nowrap text-link hover:underline", FOCUS_RING)}
              >
                <span>{t("shell.titles.adminLogs")}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            }
          >
            {recentLogs.length === 0 ? (
              <p className="py-4 text-center text-[13px] text-ink-secondary">{t("g6.dashboard.recentLog.empty")}</p>
            ) : (
              <div className="@container/list overflow-x-auto rounded-eb-md">
                <table className="@max-5xl/list:table-fixed w-full text-left text-[13px]">
                  <thead className="@max-5xl/list:sr-only bg-surface-muted text-[12px] font-semibold text-ink-secondary">
                    <tr>
                      <th className="rounded-l-eb-md px-3.5 py-2.5 whitespace-nowrap">{t("g6.logs.columns.time")}</th>
                      <th className="px-3.5 py-2.5 whitespace-nowrap">{t("g6.logs.columns.event")}</th>
                      <th className="px-3.5 py-2.5 whitespace-nowrap">{t("g6.logs.columns.detail")}</th>
                      <th className="rounded-r-eb-md px-3.5 py-2.5 text-right whitespace-nowrap">{t("g6.logs.columns.result")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {recentLogs.map((log) => {
                      const pillTone =
                        log.tone === "error"
                          ? "error"
                          : log.tone === "warning"
                            ? "warning"
                            : "success";
                      const resultLabel =
                        log.tone === "error"
                          ? t("g6.logs.status.error")
                          : log.tone === "warning"
                            ? t("g2.courses.details.attention")
                            : t("g6.aiService.status.completed");
                      return (
                        <tr key={log.id} className="@max-5xl/list:grid @max-5xl/list:grid-cols-1 @max-5xl/list:gap-1.5 @max-5xl/list:py-3 @max-5xl/list:[&>td]:p-0 @max-5xl/list:[&>td]:text-left @max-5xl/list:[&>td]:whitespace-normal @max-5xl/list:[&>td]:wrap-anywhere transition-colors hover:bg-surface-hover">
                          <td className="px-3.5 py-2.5 whitespace-nowrap tabular-nums text-ink-secondary">
                            {formatLogTime(log.occurredAt)}
                          </td>
                          <td className="px-3.5 py-2.5 font-medium whitespace-nowrap text-ink">
                            {eventLabel(t, log.description)}
                          </td>
                          <td className="@5xl/list:max-w-[460px] @5xl/list:truncate px-3.5 py-2.5 text-ink-secondary">
                            {eventMetaLabel(t, log.meta) || "—"}
                          </td>
                          <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                            <StatusPill tone={pillTone} size="xs">
                              {resultLabel}
                            </StatusPill>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </AdminPanel>
        </div>
      </div>
    </div>
  );
}
