/**
 * Admin · Bảng điều khiển — Figma page EduBranch AI – Screens, frame 10.2 (535:8436) / 10.2b (544:11248).
 * FE-031: Admin Shell & Admin Dashboard with KPI band and change chips.
 * Data: `GET /admin/overview` (BE-032) and `GET /health` (Admin health check).
 */

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ChevronDown,
  TrendingUp,
} from "lucide-react";
import {
  ErrorState,
  SkeletonLine,
  SkeletonRegion,
  formatClockTime,
  isValidDate,
} from "@/components/feedback";
import { MetricCard } from "@/components/ds/MetricCard";
import { PATHS } from "@/routes/paths";
import { adminHealthService } from "@/services/adminHealthService";
import { adminService } from "@/services/adminService";
import type { HealthState, SystemHealth } from "@/services/mappers/adminHealth";
import type {
  AdminActivityPoint,
  AdminActivityRange,
  AdminOverview,
} from "@/services/mappers/adminOverview";
import { cx, FOCUS_RING } from "@/components/ds";
import { AdminPanel } from "@/pages/admin/components/AdminPanel";
import {
  buildEffectiveAdminAlerts,
  resolveAdminAlertDestination,
} from "@/pages/admin/adminErrorHelper";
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
  const [rangeLoading, setRangeLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setRangeLoading(true);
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

  return {
    state,
    range,
    rangeLoading,
    setRange,
    retry: () => {
      setState({ status: "loading" });
      setAttempt((n) => n + 1);
    },
  };
}

/** Attention Banner (Figma 10.2). */
function AttentionBanner({ alerts }: { alerts: AdminOverview["attentionAlerts"] }) {
  const { t } = useTranslation();
  if (alerts.length === 0) return null;

  const primaryDestination =
    alerts.length === 1
      ? resolveAdminAlertDestination(alerts[0].type)
      : alerts.some((a) => a.type === "pending_lecturer")
        ? resolveAdminAlertDestination("pending_lecturer")
        : PATHS.ADMIN.LOGS;

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-eb-lg border border-warning-border bg-warning-bg px-4 py-3 text-[13px] leading-5 text-warning-text"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <AlertTriangle aria-hidden="true" size={16} strokeWidth={2} className="shrink-0 text-warning" />
          {t("g6.dashboard.attentionTitle", { count: alerts.length })}
        </span>
        {alerts.map((alert) => {
          const text =
            alert.type === "pending_lecturer"
              ? `${t("g6.users.filterVerification.pending")} (${alert.count ?? 0})`
              : alert.type === "general"
                ? alert.message
                : t(`g6.dashboard.alerts.${alert.type}`, { count: alert.count ?? 0 });
          return (
            <span key={alert.id} className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-warning" />
              <Link
                to={resolveAdminAlertDestination(alert.type)}
                className="font-medium underline decoration-warning/60 underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {text}
              </Link>
            </span>
          );
        })}
      </div>
      <Link
        to={primaryDestination}
        className="shrink-0 font-medium text-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {t("g6.dashboard.viewDetails")}
      </Link>
    </div>
  );
}

/** Dải 4 chỉ số KPI (Figma 10.2, AC-3). */
function KpiBand({ kpis }: { kpis: AdminOverview["kpis"] }) {
  const { t } = useTranslation();
  const currentMonth = new Date().getMonth() + 1;

  return (
    <section
      aria-label="KPI overview"
      className="grid grid-cols-2 gap-y-5 rounded-eb-xl bg-surface p-6 shadow-eb-card xl:grid-cols-4 xl:gap-y-0"
    >
      {/* 1. Người dùng */}
      <MetricCard
        variant="kpi"
        label={t("g6.dashboard.kpi.users")}
        value={kpis.totalUsers}
        delta={{
          label: t("g6.dashboard.kpi.growthThisMonth", {
            count: kpis.userGrowthThisMonth,
            month: currentMonth,
          }),
          icon: TrendingUp,
          tone: "info",
        }}
      />

      {/* 2. Khóa học đang mở */}
      <MetricCard
        variant="kpi"
        divided
        label={t("g6.dashboard.kpi.openCourses")}
        value={kpis.openCourses}
        delta={{
          label: t("g6.dashboard.kpi.growthThisMonth", {
            count: kpis.courseGrowthThisMonth,
            month: currentMonth,
          }),
          icon: TrendingUp,
          tone: "info",
        }}
      />

      {/* 3. Case đã xuất bản */}
      {/* 2 x 2 below 1280 px: the left column of the second row has no divider. */}
      <MetricCard
        variant="kpi"
        className="xl:border-l xl:border-line"
        label={t("g6.dashboard.kpi.publishedCases")}
        value={kpis.publishedCases}
        delta={{
          label: t("g6.dashboard.kpi.growthThisMonth", {
            count: kpis.caseGrowthThisMonth,
            month: currentMonth,
          }),
          icon: TrendingUp,
          tone: "info",
        }}
      />

      {/* 4. Lượt sinh case AI */}
      <div className="flex min-w-0 flex-col items-start gap-2 border-l border-line px-6">
        <p className="text-[14px] leading-5 text-ink-secondary">{t("g6.dashboard.kpi.aiGenerations")}</p>
        <p className="text-[28px] leading-9 font-semibold tabular-nums text-ink">{kpis.aiCaseGenerations}</p>
        {kpis.aiCaseFailures > 0 ? (
          <Link
            to={`${PATHS.ADMIN.LOGS}?filter=case_generation_error`}
            className="inline-flex items-center gap-1.5 rounded-full bg-warning-bg px-2.5 py-1 text-[13px] leading-5 font-medium text-warning-text hover:opacity-90"
          >
            <AlertTriangle aria-hidden="true" size={14} strokeWidth={1.7} className="shrink-0 text-warning" />
            <span>{t("g6.dashboard.kpi.aiErrors", { count: kpis.aiCaseFailures })}</span>
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-subtle px-2.5 py-1 text-[13px] leading-5 font-medium text-primary">
            <TrendingUp aria-hidden="true" size={14} strokeWidth={1.7} className="shrink-0" />
            <span>{t("g6.dashboard.kpi.noAiErrors")}</span>
          </span>
        )}
      </div>
    </section>
  );
}

function formatShortDayLabel(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

/** Biểu đồ hoạt động hệ thống 7 ngày / 30 ngày từ dữ liệu PostgreSQL thật (Figma 10.2 / R01 §2 max 3 series). */
function ActivityChartPanel({
  series,
  range,
  loading,
  onRangeChange,
}: {
  series: AdminActivityPoint[];
  range: AdminActivityRange;
  loading: boolean;
  onRangeChange: (next: AdminActivityRange) => void;
}) {
  const { t } = useTranslation();
  const totalLogins = series.reduce((sum, d) => sum + d.logins, 0);
  const totalCompletions = series.reduce((sum, d) => sum + d.learningCompletions, 0);
  const totalPublished = series.reduce((sum, d) => sum + d.publishedCases, 0);
  const grandTotal = totalLogins + totalCompletions + totalPublished;

  const maxDailyValue = Math.max(
    1,
    ...series.map((d) => Math.max(d.logins, d.learningCompletions, d.publishedCases)),
  );
  const yTop = maxDailyValue <= 4 ? 4 : Math.ceil(maxDailyValue / 4) * 4;

  const svgWidth = 640;
  const svgHeight = 200;
  const padLeft = 34;
  const padRight = 12;
  const padTop = 14;
  const padBottom = 30;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;
  const count = Math.max(1, series.length);
  const slotW = plotW / count;
  const labelStride = count > 10 ? 5 : 1;

  const rangeLabel = t(range === "30d" ? "g6.dashboard.activity.range30d" : "g6.dashboard.activity.range7d");

  return (
    <AdminPanel
      variant="dashboard"
      className="flex-1"
      title={t("g6.dashboard.activity.title")}
      subtitle={t("g6.dashboard.activity.subtitle")}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* R01 §2: Strictly 3 series maximum (#2A4E7F primary, #00A5F5 accent, #F58A00 neutral/amber) */}
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] leading-4 text-ink">
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-[#2A4E7F]" />
            <span>{t("g6.dashboard.activity.seriesCompletions")}:</span>
            <span className="font-medium tabular-nums text-ink">{totalCompletions}</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-[#00A5F5]" />
            <span>{t("g6.dashboard.activity.seriesLogins")}:</span>
            <span className="font-medium tabular-nums text-ink">{totalLogins}</span>
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-[#F58A00]" />
            <span>{t("g6.dashboard.activity.seriesPublished")}:</span>
            <span className="font-medium tabular-nums text-ink">{totalPublished}</span>
          </li>
        </ul>

        <div
          role="group"
          aria-label={t("g6.dashboard.activity.rangeGroupAria")}
          className="inline-flex rounded-eb-md border border-line bg-canvas p-0.5"
        >
          {(["7d", "30d"] as const).map((opt) => {
            const active = range === opt;
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                disabled={loading}
                onClick={() => onRangeChange(opt)}
                className={cx(
                  "cursor-pointer rounded-eb-sm px-3 py-1 text-[12px] leading-4 font-medium whitespace-nowrap transition-colors disabled:opacity-60",
                  active ? "bg-primary text-ink-inverse shadow-xs" : "text-ink-secondary hover:text-ink",
                  FOCUS_RING,
                )}
              >
                {t(opt === "30d" ? "g6.dashboard.activity.range30d" : "g6.dashboard.activity.range7d")}
              </button>
            );
          })}
        </div>
      </div>

      {series.length === 0 ? (
        <p className="rounded-eb-lg bg-canvas p-4 text-[12px] leading-4 text-ink-secondary">
          {t("g6.dashboard.activity.unavailable")}
        </p>
      ) : (
        <div className="flex min-w-0 flex-col gap-2">
          <svg
            role="img"
            aria-label={t("g6.dashboard.activity.chartAria", { range: rangeLabel })}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className={cx("h-[200px] w-full select-none", loading && "opacity-70")}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padTop + plotH * (1 - ratio);
              const tickVal = Math.round(yTop * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={svgWidth - padRight}
                    y2={y}
                    stroke="#E1E8F5"
                    strokeDasharray={ratio === 0 ? undefined : "3 3"}
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize={10}
                    fill="#696A70"
                  >
                    {tickVal}
                  </text>
                </g>
              );
            })}

            {series.map((pt, idx) => {
              const groupX = padLeft + idx * slotW;
              const groupPad = Math.max(2, slotW * 0.16);
              const usableW = Math.max(6, slotW - groupPad * 2);
              const barW = Math.max(2, Math.min(14, (usableW - 2) / 3));
              const totalBarsW = barW * 3 + 2;
              const startX = groupX + (slotW - totalBarsW) / 2;

              const hComp = (pt.learningCompletions / yTop) * plotH;
              const hLogin = (pt.logins / yTop) * plotH;
              const hPub = (pt.publishedCases / yTop) * plotH;
              const baseY = padTop + plotH;
              const showDateLabel = idx % labelStride === 0 || idx === series.length - 1;

              return (
                <g key={pt.date}>
                  <title>{`${pt.date}: ${t("g6.dashboard.activity.seriesCompletions")} ${pt.learningCompletions} · ${t("g6.dashboard.activity.seriesLogins")} ${pt.logins} · ${t("g6.dashboard.activity.seriesPublished")} ${pt.publishedCases}`}</title>
                  {hComp > 0 && (
                    <rect
                      x={startX}
                      y={baseY - Math.max(2, hComp)}
                      width={barW}
                      height={Math.max(2, hComp)}
                      rx={2}
                      fill="#2A4E7F"
                    />
                  )}
                  {hLogin > 0 && (
                    <rect
                      x={startX + barW + 1}
                      y={baseY - Math.max(2, hLogin)}
                      width={barW}
                      height={Math.max(2, hLogin)}
                      rx={2}
                      fill="#00A5F5"
                    />
                  )}
                  {hPub > 0 && (
                    <rect
                      x={startX + (barW + 1) * 2}
                      y={baseY - Math.max(2, hPub)}
                      width={barW}
                      height={Math.max(2, hPub)}
                      rx={2}
                      fill="#F58A00"
                    />
                  )}
                  {showDateLabel && (
                    <text
                      x={groupX + slotW / 2}
                      y={svgHeight - 8}
                      textAnchor="middle"
                      fontSize={10}
                      fill="#696A70"
                    >
                      {formatShortDayLabel(pt.date)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          {grandTotal === 0 && (
            <p className="text-[12px] leading-4 text-ink-secondary">
              {t("g6.dashboard.activity.emptyRange")}
            </p>
          )}
        </div>
      )}
    </AdminPanel>
  );
}

/** Donut Chart: Người dùng theo vai trò (Figma 10.2). */
function UsersByRolePanel({ roleBreakdown }: { roleBreakdown: AdminOverview["roleBreakdown"] }) {
  const { t } = useTranslation();
  const students = roleBreakdown.studentPercent;
  const lecturers = roleBreakdown.lecturerPercent;
  const admins = roleBreakdown.adminPercent;
  const total = roleBreakdown.studentsCount + roleBreakdown.lecturersCount + roleBreakdown.adminsCount;

  return (
    <AdminPanel
      variant="dashboard"
      title={t("g6.dashboard.usersByRole.title")}
      subtitle={t("g6.dashboard.usersByRole.subtitle")}
    >
      {total === 0 ? (
        <p className="rounded-eb-lg bg-canvas p-4 text-[12px] leading-4 text-ink-secondary">{t("g6.dashboard.usersByRole.empty")}</p>
      ) : (
      <div className="flex items-center justify-between gap-4 py-2">
        {/* SVG Donut */}
        <div className="relative flex size-[130px] shrink-0 items-center justify-center">
          <svg className="size-full -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="#E1E8F5" strokeWidth="4" />
            {/* Student slice (navy) */}
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              stroke="#2A4E7F"
              strokeWidth="4"
              strokeDasharray={`${students} ${100 - students}`}
              strokeDashoffset="0"
            />
            {/* Lecturer slice (cyan) */}
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              stroke="#00A5F5"
              strokeWidth="4"
              strokeDasharray={`${lecturers} ${100 - lecturers}`}
              strokeDashoffset={`-${students}`}
            />
            {/* Admin slice (amber) */}
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              stroke="#F58A00"
              strokeWidth="4"
              strokeDasharray={`${admins} ${100 - admins}`}
              strokeDashoffset={`-${students + lecturers}`}
            />
          </svg>
          <div className="absolute flex flex-col items-center justify-center text-center">
            <span className="text-[18px] font-semibold tabular-nums text-ink">{total}</span>
            <span className="text-[12px] text-ink-secondary">{t("g6.dashboard.kpi.users")}</span>
          </div>
        </div>

        {/* Legend */}
        <ul className="flex min-w-0 flex-1 flex-col gap-2 text-[12px] leading-4 text-ink">
          <li className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 truncate">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#2A4E7F]" />
              {t("g6.dashboard.usersByRole.students")}
            </span>
            <span className="shrink-0 font-medium text-ink-secondary">{students}%</span>
          </li>
          <li className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 truncate">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#00A5F5]" />
              {t("g6.dashboard.usersByRole.lecturers")}
            </span>
            <span className="shrink-0 font-medium text-ink-secondary">{lecturers}%</span>
          </li>
          <li className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 truncate">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#F58A00]" />
              {t("g6.dashboard.usersByRole.admins")}
            </span>
            <span className="shrink-0 font-medium text-ink-secondary">{admins}%</span>
          </li>
        </ul>
      </div>
      )}
    </AdminPanel>
  );
}

function ServiceRow({ label, state, info }: { label: string; state: HealthState | undefined; info?: string }) {
  const { t } = useTranslation();
  const up = state === "UP";
  const unknown = state === undefined;
  return (
    <li className="flex items-center gap-2.5">
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${unknown ? "bg-line" : up ? "bg-success" : "bg-error"}`} />
      <span className="min-w-0 flex-1 text-[14px] leading-5 text-ink">{label}</span>
      <span className={`shrink-0 text-[12px] leading-4 font-medium ${unknown || up ? "text-ink-secondary" : "text-error-text"}`}>
        {unknown ? "—" : info ?? (up ? t("g6.dashboard.health.up") : t("g6.dashboard.health.down"))}
      </span>
    </li>
  );
}

function SystemHealthCard({ overview }: { overview?: AdminOverview["systemHealth"] }) {
  const { t } = useTranslation();
  const { state, reload } = useSystemHealth();
  const checkedAt = state.kind === "ready" && state.health.checkedAt ? new Date(state.health.checkedAt) : undefined;

  return (
    <AdminPanel
      variant="dashboard"
      gap="gap-3"
      title={t("g6.dashboard.health.title")}
      subtitle={isValidDate(checkedAt) ? t("g6.dashboard.health.updatedAt", { time: formatClockTime(checkedAt) }) : undefined}
    >
      {state.kind === "loading" && (
        <div role="status" aria-label={t("g6.dashboard.health.loading")} className="flex flex-col gap-3 py-1">
          <SkeletonLine width="70%" />
          <SkeletonLine width="55%" />
        </div>
      )}
      {state.kind === "ready" && (
        <ul className="flex flex-col gap-3">
          <ServiceRow label={t("g6.dashboard.health.appServer")} state={state.health.appServer} />
          <ServiceRow label={t("g6.dashboard.health.aiService")} state={overview?.aiService} />
          <ServiceRow
            label={t("g6.dashboard.health.indexing")}
            state={overview?.indexing}
            info={
              overview?.indexing === "UP" && overview.indexingProcessingCount > 0
                ? t("g6.dashboard.health.indexingProcessing", { count: overview.indexingProcessingCount })
                : undefined
            }
          />
          <ServiceRow label={t("g6.dashboard.health.database")} state={state.health.database} />
        </ul>
      )}
      {state.kind === "error" && (
        <ErrorState
          framed={false}
          title={t("g6.dashboard.health.errorTitle")}
          description={t("states.error.description")}
          onRetry={reload}
          errorCode={state.code}
          occurredAt={state.at}
        />
      )}
    </AdminPanel>
  );
}

/** Case theo khóa học (Figma 10.2). */
function CasesByCoursePanel({ courses }: { courses: AdminOverview["casesByCourse"] }) {
  const { t } = useTranslation();
  const sampleCourses = courses;

  return (
    <AdminPanel
      variant="dashboard"
      className="flex-1"
      title={t("g6.dashboard.casesByCourse.title")}
      subtitle={t("g6.dashboard.casesByCourse.subtitle")}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 text-[12px] leading-4 text-ink-secondary">
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full bg-[#2A4E7F]" />
              {t("g6.dashboard.casesByCourse.published")}
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full bg-[#00A5F5]" />
              {t("g6.dashboard.casesByCourse.draft")}
            </span>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-eb-md border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink"
          >
            {t("g6.dashboard.casesByCourse.filterAll")}
            <ChevronDown size={14} className="text-ink-secondary" />
          </button>
        </div>

        <ul className="flex flex-col gap-3">
          {sampleCourses.length === 0 && <p className="rounded-eb-lg bg-canvas p-4 text-[12px] leading-4 text-ink-secondary">{t("g6.dashboard.casesByCourse.empty")}</p>}
          {sampleCourses.map((c) => {
            const hasCases = c.totalCount > 0;
            const pubPercent = hasCases ? Math.round((c.publishedCount / 6) * 100) : 0;
            const dftPercent = hasCases ? Math.round((c.draftCount / 6) * 100) : 0;

            return (
              <li key={c.courseCode} className="flex items-center gap-4 text-[13px] leading-5">
                <span className="w-48 shrink-0 truncate text-ink font-normal">
                  {c.courseCode} · {c.courseName}
                </span>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex min-w-0 flex-1 items-center max-w-[480px]">
                  {hasCases ? (
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-line-soft">
                      {c.publishedCount > 0 && (
                        <div style={{ width: `${pubPercent}%` }} className="h-full bg-[#2A4E7F]" />
                      )}
                      {c.draftCount > 0 && (
                        <div style={{ width: `${dftPercent}%` }} className="h-full bg-[#00A5F5]" />
                      )}
                    </div>
                  ) : (
                    <span className="text-[12px] text-ink-secondary">{t("g6.dashboard.casesByCourse.noCases")}</span>
                  )}
                  </div>
                  <span className="w-6 shrink-0 text-right font-medium text-ink">{c.totalCount}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </AdminPanel>
  );
}

/** Nhật ký gần đây (Figma 10.2). */
function RecentLogsPanel({ logs }: { logs: AdminOverview["recentLogs"] }) {
  const { t } = useTranslation();
  const sampleLogs = logs;

  return (
    <AdminPanel
      variant="dashboard"
      className="w-full shrink-0 xl:w-[360px]"
      title={t("g6.dashboard.recentLog.title")}
      subtitle={t("g6.dashboard.recentLog.subtitle")}
    >
      <ul className="flex flex-col gap-3 py-1">
        {sampleLogs.length === 0 && <p className="rounded-eb-lg bg-canvas p-4 text-[12px] leading-4 text-ink-secondary">{t("g6.dashboard.recentLog.empty")}</p>}
        {sampleLogs.map((log) => {
          const dotColor =
            log.tone === "success"
              ? "bg-success"
              : log.tone === "warning"
                ? "bg-warning"
                : log.tone === "error"
                  ? "bg-error"
                  : "bg-link";

          return (
            <li key={log.id} className="flex items-start gap-2.5">
              <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${dotColor}`} />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="line-clamp-1 text-[13px] leading-5 font-medium text-ink">{eventLabel(t, log.description)}</span>
                <span className="text-[12px] leading-4 text-ink-secondary">{eventMetaLabel(t, log.meta)}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </AdminPanel>
  );
}

/* ───────────────────────── Main Admin Dashboard Page ───────────────────────── */

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const { state, range, rangeLoading, setRange, retry } = useAdminOverview();

  let bannerContent: ReactNode = null;
  let kpiContent: ReactNode = null;
  let mainContent: ReactNode = null;

  if (state.status === "loading") {
    bannerContent = (
      <SkeletonRegion className="flex h-12 w-full rounded-eb-lg bg-surface p-3">
        <SkeletonLine width="60%" />
      </SkeletonRegion>
    );
    kpiContent = (
      <SkeletonRegion className="grid grid-cols-4 gap-4 rounded-eb-xl bg-surface p-6 shadow-eb-card">
        <SkeletonLine width="80%" />
        <SkeletonLine width="80%" />
        <SkeletonLine width="80%" />
        <SkeletonLine width="80%" />
      </SkeletonRegion>
    );
    mainContent = (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-stretch">
          <SkeletonRegion className="h-80 flex-1 rounded-eb-xl bg-surface p-6">
            <SkeletonLine width="40%" />
          </SkeletonRegion>
          <div className="flex w-full shrink-0 flex-col gap-5 xl:w-[360px]">
            <SkeletonRegion className="h-44 rounded-eb-xl bg-surface p-6">
              <SkeletonLine width="50%" />
            </SkeletonRegion>
            <SystemHealthCard />
          </div>
        </div>
      </div>
    );
  } else if (state.status === "error") {
    return (
      <div className="flex flex-1 flex-col pb-5">
        {state.code === 403 ? (
          <ErrorState title={t("states.forbidden.title")} description={t("states.forbidden.description")} errorCode={403} onRetry={retry} />
        ) : (
          <ErrorState title={t("g6.dashboard.loadError")} onRetry={retry} errorCode={state.code} occurredAt={state.at} />
        )}
      </div>
    );
  } else {
    const data = state.data;
    const effectiveAlerts = buildEffectiveAdminAlerts(
      data.attentionAlerts,
      data.pendingLecturersCount,
    );
    bannerContent = <AttentionBanner alerts={effectiveAlerts} />;
    kpiContent = <KpiBand kpis={data.kpis} />;
    mainContent = (
      <>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-stretch">
          <ActivityChartPanel
            series={data.activitySeries}
            range={range}
            loading={rangeLoading}
            onRangeChange={setRange}
          />
          <div className="flex w-full shrink-0 flex-col gap-5 xl:w-[360px]">
            <UsersByRolePanel roleBreakdown={data.roleBreakdown} />
            <SystemHealthCard overview={data.systemHealth} />
          </div>
        </div>

        <div className="flex flex-col gap-5 xl:flex-row xl:items-stretch">
          <CasesByCoursePanel courses={data.casesByCourse} />
          <RecentLogsPanel logs={data.recentLogs} />
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      {bannerContent}
      {kpiContent}
      {mainContent}
    </div>
  );
}
