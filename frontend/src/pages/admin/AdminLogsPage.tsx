import { useAdminSearch } from "./useAdminSearch";
/**
 * Admin · Nhật ký hệ thống — Figma page EduBranch AI – Screens, frame 10.9 (536:7923).
 *
 * Data source (`adminService.getSystemLogs`).
 * 4 KPI metric cards, filters by search/eventType/timeRange, straight column alignment,
 * log detail dialog, loading/empty/error states, and pagination.
 */

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  Calendar,
  LogIn,
  ScrollText,
  UserRound,
} from "lucide-react";
import {
  Dialog,
  FilterControl,
  MetricCard,
  Pagination,
  SearchField,
  SectionHeading,
  cx,
} from "@/components/ds";
import { EmptyState, ErrorState, SkeletonRegion, formatDateTime, isValidDate } from "@/components/feedback";
import {
  ADMIN_LOG_EVENT_GROUPS,
  ADMIN_LOG_TIME_RANGES,
  adminService,
  type AdminLogEventGroup,
  type AdminLogOrder,
  type AdminLogTimeRange,
  type AdminSystemLogItem,
} from "@/services/adminService";
import { initialsOf } from "@/layouts/shell/shellRoutes";
import { mapAdminHttpErrorToKey } from "@/pages/admin/adminErrorHelper";
import {
  eventLabel,
  eventMetaLabel,
  parseAdminLogsSearchParams,
  type AdminLogOutcomeFilter,
} from "@/pages/admin/adminLogLabels";

/** The API sends ISO timestamps; show local "dd/mm/yyyy HH:mm", or "—" when the value is not a date. */
function shownTime(iso: string): string {
  const date = new Date(iso);
  return isValidDate(date) ? formatDateTime(date) : "—";
}

export function AdminLogsPage() {
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const initialQueryFilters = parseAdminLogsSearchParams(searchParams);

  const [logs, setLogs] = useState<AdminSystemLogItem[]>([]);
  const [metrics, setMetrics] = useState({
    eventsToday: 0,
    loginCount: 0,
    aiGenerationsCount: 0,
    errorsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [metricsReady, setMetricsReady] = useState(false);
  const kpi = (value: number) => (metricsReady && !loadError ? value : "—");
  const [reloadToken, setReloadToken] = useState(0);

  // Filters
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const query = useAdminSearch(search);
  const [eventFilter, setEventFilter] = useState<"ALL" | AdminLogEventGroup>(
    initialQueryFilters.eventFilter,
  );
  const [outcomeFilter, setOutcomeFilter] = useState<AdminLogOutcomeFilter>(
    initialQueryFilters.outcomeFilter,
  );
  const [timeFilter, setTimeFilter] = useState<AdminLogTimeRange>(
    initialQueryFilters.timeFilter,
  );
  const [sortOrder, setSortOrder] = useState<AdminLogOrder>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;

  const [selectedLog, setSelectedLog] = useState<AdminSystemLogItem | null>(null);

  const [previousParams, setPreviousParams] = useState(searchParams);
  if (previousParams !== searchParams) {
    setPreviousParams(searchParams);
    const parsed = parseAdminLogsSearchParams(searchParams);
    setSearch(searchParams.get("q") ?? "");
    setEventFilter(parsed.eventFilter);
    setOutcomeFilter(parsed.outcomeFilter);
    setTimeFilter(parsed.timeFilter);
    setCurrentPage(1);
  }

  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((k) => k + 1);
  }, []);

  const requestKey = JSON.stringify([query, eventFilter, outcomeFilter, timeFilter, sortOrder, currentPage, reloadToken]);
  const [previousRequest, setPreviousRequest] = useState(requestKey);
  if (previousRequest !== requestKey) {
    setPreviousRequest(requestKey);
    setLoading(true);
    setLoadError(null);
  }
  useEffect(() => {
    if (query === null) return;
    let cancelled = false;
    adminService
      .getSystemLogs({
        search: query || undefined,
        eventTypes: eventFilter === "ALL" ? undefined : ADMIN_LOG_EVENT_GROUPS[eventFilter],
        outcome: outcomeFilter !== "ALL" ? outcomeFilter : undefined,
        timeRange: timeFilter,
        order: sortOrder,
        page: currentPage,
        size: pageSize,
      })
      .then((res) => {
        if (cancelled) return;
        setLoadError(null);
        setLogs(res.logs ?? []);
        setTotal(Number.isFinite(res.total) ? res.total : 0);
        if (res.metrics) {
          setMetrics(res.metrics);
          setMetricsReady(true);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(mapAdminHttpErrorToKey(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, eventFilter, outcomeFilter, timeFilter, sortOrder, currentPage, reloadToken]);

  const displayedLogs = logs;
  const timeLabels: Record<AdminLogTimeRange, string> = {
    today: t("g6.logs.filterTime.today"),
    "24h": new Intl.NumberFormat(i18n.resolvedLanguage, { style: "unit", unit: "hour", unitDisplay: "long" }).format(24),
    "7d": t("g6.logs.filterTime.sevenDays"),
    "30d": t("g6.logs.filterTime.thirtyDays"),
    all: t("g6.logs.filterTime.all"),
  };
  const eventsWindowLabel =
    timeFilter === "today"
      ? t("g6.logs.kpi.eventsToday")
      : `${t("g6.logs.columns.event")} (${timeLabels[timeFilter]})`;


  return (
    <div className="flex flex-1 flex-col gap-5 pb-6">
      {/* 4 KPI Cards (Figma 10.9) */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <MetricCard
          variant="stacked"
          className="max-sm:gap-2 max-sm:p-3 max-sm:[&>div]:flex-wrap max-sm:[&>div]:gap-1.5"
          icon={Calendar}
          label={eventsWindowLabel}
          value={kpi(metrics.eventsToday)}
        />
        <MetricCard
          variant="stacked"
          className="max-sm:gap-2 max-sm:p-3 max-sm:[&>div]:flex-wrap max-sm:[&>div]:gap-1.5"
          icon={LogIn}
          label={t("g6.logs.kpi.loginCount")}
          value={kpi(metrics.loginCount)}
        />
        <MetricCard
          variant="stacked"
          className="max-sm:gap-2 max-sm:p-3 max-sm:[&>div]:flex-wrap max-sm:[&>div]:gap-1.5"
          icon={UserRound}
          label={t("g6.logs.kpi.aiGenerationsCount")}
          value={kpi(metrics.aiGenerationsCount)}
        />
        <MetricCard
          variant="stacked"
          className="max-sm:gap-2 max-sm:p-3 max-sm:[&>div]:flex-wrap max-sm:[&>div]:gap-1.5"
          icon={AlertTriangle}
          label={t("g6.logs.kpi.errorsCount")}
          value={kpi(metrics.errorsCount)}
        />
      </div>

      {/* Unified Logs Management Section (Layout 4) */}
      <section
        aria-labelledby="admin-logs-heading"
        className="flex min-w-0 flex-col gap-5 rounded-eb-xl bg-surface p-5 shadow-eb-card"
      >
        <SectionHeading
          id="admin-logs-heading"
          title={t("shell.titles.adminLogs")}
          count={!loading && !loadError ? total : undefined}
          actions={
            <div className="flex flex-wrap items-center justify-end gap-3">
              <SearchField
                className="w-full sm:w-[240px]"
                label={t("g6.logs.searchPlaceholder")}
                placeholder={t("g6.logs.searchPlaceholder")}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
              <FilterControl
                label={t("g6.logs.filterEventAria")}
                value={eventFilter}
                onChange={(e) => {
                  setEventFilter(e.target.value as "ALL" | AdminLogEventGroup);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "ALL", label: t("g6.logs.filterEvent.all") },
                  { value: "login", label: t("g6.logs.filterEvent.login") },
                  { value: "aiGen", label: t("g6.logs.filterEvent.aiGen") },
                  { value: "material", label: t("g6.logs.filterEvent.material") },
                  { value: "course", label: t("g5.common.course") },
                ]}
              />
              <FilterControl
                label={t("g6.logs.columns.result")}
                value={outcomeFilter}
                onChange={(e) => {
                  setOutcomeFilter(e.target.value as AdminLogOutcomeFilter);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "ALL", label: `${t("g6.logs.columns.result")}: ${t("g4.common.all")}` },
                  { value: "SUCCESS", label: t("g6.logs.status.success") },
                  { value: "WARNING", label: t("g6.logs.status.warning") },
                  { value: "ERROR", label: t("g6.logs.status.error") },
                ]}
              />
              <FilterControl
                label={t("g6.logs.filterTimeAria")}
                value={timeFilter}
                onChange={(e) => {
                  setTimeFilter(e.target.value as AdminLogTimeRange);
                  setCurrentPage(1);
                }}
                options={ADMIN_LOG_TIME_RANGES.map((value) => ({ value, label: timeLabels[value] }))}
              />
              <FilterControl
                label={t("g6.logs.sortAria")}
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value as AdminLogOrder);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "newest", label: t("g6.logs.sort.newest") },
                  { value: "oldest", label: t("g6.logs.sort.oldest") },
                ]}
              />
            </div>
          }
        />

        {loading ? (
          <SkeletonRegion label={t("g6.logs.loading")} className="flex flex-col gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 w-full rounded-eb-md bg-canvas/60" />
            ))}
          </SkeletonRegion>
        ) : loadError ? (
          <ErrorState framed={false} title={t("g6.logs.loadErrorTitle")} description={t(loadError)} onRetry={reload} />
        ) : displayedLogs.length === 0 ? (
          <EmptyState
            framed={false}
            icon={ScrollText}
            title={t("g6.logs.emptyFilteredTitle")}
            description={t("g6.logs.emptyFilteredDescription")}
          />
        ) : (
          <div className="@container/list overflow-x-auto rounded-eb-md">
            <table className="@max-5xl/list:table-fixed w-full text-left text-[14px]">
              <thead className="@max-5xl/list:sr-only bg-surface-muted text-[12px] font-medium text-ink-secondary">
                <tr>
                  <th className="rounded-l-eb-md py-3 pr-4 pl-4">{t("g6.logs.columns.actor")}</th>
                  <th className="px-4 py-3">{t("g6.logs.columns.time")}</th>
                  <th className="min-w-40 px-4 py-3">{t("g6.logs.columns.event")}</th>
                  <th className="hidden px-4 py-3 text-center @5xl/list:table-cell">{t("g6.logs.columns.code")}</th>
                  <th className="px-4 py-3 text-center">{t("g6.logs.columns.detail")}</th>
                  <th className="rounded-r-eb-md py-3 pr-4 pl-4 text-right">{t("g6.logs.columns.result")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {displayedLogs.map((log) => {
                  const isSuccess = log.status === "SUCCESS";
                  const isWarning = log.status === "WARNING";
                  const initials = initialsOf(log.actorName) || "—";

                  return (
                    <tr
                      key={log.id}
                      className="@max-5xl/list:grid @max-5xl/list:grid-cols-1 @max-5xl/list:gap-1.5 @max-5xl/list:py-3 @max-5xl/list:[&>td]:p-0 @max-5xl/list:[&>td]:text-left @max-5xl/list:[&>td]:whitespace-normal @max-5xl/list:[&>td]:wrap-anywhere transition-colors hover:bg-surface-hover/50"
                    >
                      {/* Column 1: Actor */}
                      <td className="py-3.5 pr-4 pl-4">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-[13px] font-semibold text-primary">
                            {initials}
                          </span>
                          <div className="flex min-w-0 flex-col">
                            <span className="font-medium text-ink">{log.actorName || "—"}</span>
                            <span className="text-[12px] text-ink-secondary">{log.actorEmail}</span>
                          </div>
                        </div>
                      </td>

                      {/* Column 2: Timestamp */}
                      <td className="px-4 py-3.5 whitespace-nowrap tabular-nums text-ink-secondary">
                        {shownTime(log.timestamp)}
                      </td>

                      {/* Column 3: Event */}
                      <td className="px-4 py-3.5">
                        <div className="flex min-w-0 flex-col">
                          <span className="font-medium text-ink">{eventLabel(t, log.eventTitle)}</span>
                          {log.eventMeta && (
                            <span className="text-[12px] text-ink-secondary">
                              {eventMetaLabel(t, log.eventMeta)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Column 4: Code */}
                      <td className="hidden px-4 py-3.5 text-center text-[13px] whitespace-nowrap tabular-nums text-ink-secondary @5xl/list:table-cell">
                        {log.code}
                      </td>

                      {/* Column 5: Detail Action */}
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="shrink-0 cursor-pointer rounded-eb-sm border border-line bg-canvas px-2.5 py-1 text-[12px] font-medium whitespace-nowrap text-link transition-colors hover:bg-surface-hover hover:underline"
                        >
                          {t("g6.logs.action.viewDetail")}
                        </button>
                      </td>

                      {/* Column 6: Result Pill */}
                      <td className="py-3.5 pr-4 pl-4 text-right">
                        <span
                          className={cx(
                            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap",
                            isSuccess
                              ? "bg-success-bg text-success-text"
                              : isWarning
                              ? "bg-warning-bg text-warning-text"
                              : "bg-error-bg text-danger-hover",
                          )}
                        >
                          <span
                            className={cx(
                              "size-1.5 rounded-full",
                              isSuccess ? "bg-success" : isWarning ? "bg-warning" : "bg-error",
                            )}
                          />
                          {isSuccess
                            ? t("g6.logs.status.success")
                            : isWarning
                            ? t("g6.logs.status.warning")
                            : t("g6.logs.status.error")}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {total > pageSize && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3 text-[13px] tabular-nums text-ink-secondary">
            <span>
              {t("g6.logs.pagination.showing", {
                shown: Math.min(displayedLogs.length, pageSize),
                total,
              })}
            </span>
            <Pagination
              page={currentPage}
              pageCount={Math.max(1, Math.ceil(total / pageSize))}
              onPageChange={setCurrentPage}
              labels={{
                nav: t("g3.list.pagination"),
                previous: t("g6.logs.pagination.prev"),
                next: t("g6.logs.pagination.next"),
                page: (n) => t("g3.list.page", { page: n }),
              }}
            />
          </div>
        )}
      </section>

      {/* Log Detail Dialog */}
      {selectedLog && (() => {
        const actionText = eventLabel(t, selectedLog.eventTitle);
        const targetText = selectedLog.eventMeta ? eventMetaLabel(t, selectedLog.eventMeta) : "";
        const techText = selectedLog.details ? eventMetaLabel(t, selectedLog.details) : "";
        const distinctTarget = targetText && targetText !== actionText ? targetText : "";
        const distinctTech =
          techText && techText !== actionText && techText !== distinctTarget
            ? `${selectedLog.code} · ${techText}`
            : `${selectedLog.code} · ${t("g6.logs.dialog.noDetails")}`;
        return (
          <Dialog
            open={Boolean(selectedLog)}
            onClose={() => setSelectedLog(null)}
            title={t("g6.logs.dialog.title", { code: selectedLog.code })}
            confirmLabel={t("g6.logs.dialog.close")}
            onConfirm={() => setSelectedLog(null)}
          >
            <div className="flex flex-col gap-3 text-[13px]">
              <div className="flex items-center justify-between gap-3 border-b border-line pb-2">
                <span className="shrink-0 text-ink-secondary">{t("g6.logs.dialog.actor")}</span>
                <span className="text-right font-semibold text-ink">
                  {selectedLog.actorName || "—"}
                  {selectedLog.actorEmail ? ` (${selectedLog.actorEmail})` : ""}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-line pb-2">
                <span className="shrink-0 text-ink-secondary">{t("g6.logs.dialog.time")}</span>
                <span className="font-medium tabular-nums text-ink">{shownTime(selectedLog.timestamp)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-line pb-2">
                <span className="shrink-0 text-ink-secondary">{t("g6.logs.dialog.action")}</span>
                <span className="text-right font-semibold text-ink">{actionText}</span>
              </div>
              {distinctTarget && (
                <div className="flex items-center justify-between gap-3 border-b border-line pb-2">
                  <span className="shrink-0 text-ink-secondary">{t("g6.logs.dialog.target")}</span>
                  <span className="text-right font-medium text-ink">{distinctTarget}</span>
                </div>
              )}
              <div className="flex flex-col gap-1 pt-1">
                <span className="text-ink-secondary">{t("g6.logs.dialog.technicalDetails")}</span>
                <p className="rounded-eb-md bg-canvas p-3 text-[12px] leading-5 break-words tabular-nums text-ink">
                  {distinctTech}
                </p>
              </div>
            </div>
          </Dialog>
        );
      })()}
    </div>
  );
}
