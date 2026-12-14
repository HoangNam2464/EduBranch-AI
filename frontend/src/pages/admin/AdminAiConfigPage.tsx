import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  Clock,
  Cpu,
  FileCheck2,
} from "lucide-react";
import { Button, MetricCard, StatusPill } from "@/components/ds";
import { AdminPanel } from "@/pages/admin/components/AdminPanel";
import { ErrorState, SkeletonRegion, formatDateTime, isValidDate } from "@/components/feedback";
import { adminService, type AdminAiServiceData } from "@/services/adminService";
import { mapAdminHttpErrorToKey } from "@/pages/admin/adminErrorHelper";
import { eventMetaLabel, sanitizeLogText } from "@/pages/admin/adminLogLabels";

const INITIAL_VISIBLE_LIMIT = 5;

function shownDateTime(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return isValidDate(date) ? formatDateTime(date) : "—";
}

export function AdminAiConfigPage() {
  const { t } = useTranslation();

  const [aiData, setAiData] = useState<AdminAiServiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [showAllGenerations, setShowAllGenerations] = useState(false);
  const [showAllIndexing, setShowAllIndexing] = useState(false);

  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    adminService
      .getAiServiceData()
      .then((data) => {
        if (cancelled) return;
        setAiData(data);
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
  }, [reloadToken]);

  if (loading && !aiData) {
    return (
      <div className="flex flex-1 flex-col gap-5 pb-6">
        <SkeletonRegion label={t("g6.aiService.loading")} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="h-24 rounded-eb-xl bg-surface shadow-eb-card" />
            <div className="h-24 rounded-eb-xl bg-surface shadow-eb-card" />
            <div className="h-24 rounded-eb-xl bg-surface shadow-eb-card" />
          </div>
          <div className="h-96 rounded-eb-xl bg-surface shadow-eb-card" />
        </SkeletonRegion>
      </div>
    );
  }

  if (loadError || !aiData) {
    return (
      <div className="rounded-eb-xl bg-surface p-6 shadow-eb-card">
        <ErrorState
          title={t("g6.aiService.loadErrorTitle")}
          description={t(loadError || "g6.noData.apiUnavailable")}
          onRetry={reload}
        />
      </div>
    );
  }

  const statusPriority = (status: string) =>
    status === "FAILED" ? 0 : status === "PROCESSING" ? 1 : status === "PENDING" ? 2 : 3;
  const sortedIndexing = [...aiData.indexingStatuses].sort(
    (a, b) => statusPriority(a.status) - statusPriority(b.status),
  );

  const visibleGenerations = showAllGenerations
    ? aiData.recentGenerations
    : aiData.recentGenerations.slice(0, INITIAL_VISIBLE_LIMIT);
  const visibleIndexing = showAllIndexing
    ? sortedIndexing
    : sortedIndexing.slice(0, INITIAL_VISIBLE_LIMIT);

  return (
    <div className="flex flex-1 flex-col gap-5 pb-6">
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
            <MetricCard
              variant="stacked"
              className="justify-between px-3! [&>div]:gap-2 max-sm:gap-2 max-sm:py-3"
              icon={Cpu}
              label={`${t("g6.aiService.kpi.totalGenerated")} (${t("g6.logs.filterTime.thirtyDays")})`}
              value={aiData.metrics.totalGenerated}
            />
            <MetricCard
              variant="stacked"
              className="justify-between px-3! [&>div]:gap-2 max-sm:gap-2 max-sm:py-3"
              icon={AlertTriangle}
              label={`${t("g6.logs.events.CASE_GENERATION_FAILED")} (${t("g6.logs.filterTime.thirtyDays")})`}
              value={aiData.metrics.failedTotal ?? 0}
            />
            <MetricCard
              variant="stacked"
              className="justify-between px-3! [&>div]:gap-2 max-sm:gap-2 max-sm:py-3"
              icon={Clock}
              label={`${t("g6.aiService.kpi.avgDuration")} (${t("g6.logs.filterTime.thirtyDays")})`}
              value={
                aiData.metrics.totalGenerated > 0
                  ? t("g6.aiService.kpi.avgDurationValue", { seconds: aiData.metrics.avgDurationSeconds })
                  : "—"
              }
            />
            <MetricCard
              variant="stacked"
              className="justify-between px-3! [&>div]:gap-2 max-sm:gap-2 max-sm:py-3"
              icon={FileCheck2}
              label={t("g6.aiService.kpi.readyMaterials")}
              value={aiData.metrics.readyMaterials}
            />
          </div>

          <AdminPanel
            title={t("g6.aiService.recent.title")}
            subtitle={t("g6.aiService.recent.subtitle")}
          >
            {aiData.recentGenerations.length === 0 ? (
              <p className="py-4 text-center text-[13px] text-ink-secondary">
                {t("g6.aiService.recent.empty")}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="overflow-x-auto rounded-eb-md">
                  <table className="w-full table-fixed text-left text-[13px]">
                    <thead className="max-md:sr-only bg-surface-muted text-[12px] font-semibold text-ink-secondary">
                      <tr>
                        <th className="w-[148px] rounded-l-eb-md px-3.5 py-2.5 whitespace-nowrap">{t("g6.logs.columns.time")}</th>
                        <th className="w-[34%] px-3.5 py-2.5 whitespace-normal">{t("g4.queue.columns.case")}</th>
                        <th className="px-3.5 py-2.5 whitespace-nowrap">{t("g6.logs.columns.detail")}</th>
                        <th className="w-[136px] rounded-r-eb-md px-3.5 py-2.5 text-right whitespace-nowrap">
                          {t("g6.users.columns.status")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-soft">
                      {visibleGenerations.map((gen) => {
                        const rawStatus = (gen as { status?: string }).status;
                        const rawNote = sanitizeLogText(gen.note);
                        const isTimeout =
                          rawStatus === "TIMEOUT" ||
                          Boolean(rawNote && /\b(timeout|http_504|http_408|aborterror)\b/i.test(rawNote));
                        const isFailed =
                          isTimeout ||
                          rawStatus === "FAILED" ||
                          Boolean(rawNote && /\b(error|failed|http_\d{3})\b/i.test(rawNote));
                        const localizedNote =
                          isTimeout
                            ? t("g3.generation.failedTimeout")
                            : eventMetaLabel(t, gen.note) || (isFailed ? t("g3.generation.failedTitle") : "");
                        const durationText = isFailed
                          ? t("g6.aiService.kpi.avgDurationValue", { seconds: gen.durationSeconds })
                          : t("g6.aiService.gen.duration", { seconds: gen.durationSeconds });

                        return (
                          <tr key={gen.id} className="transition-colors hover:bg-surface-hover max-md:grid max-md:grid-cols-1 max-md:gap-1.5 max-md:py-3 max-md:[&>td]:p-0 max-md:[&>td]:text-left">
                            <td className="px-3.5 py-2.5 tabular-nums text-ink-secondary">
                              {shownDateTime(gen.createdAt)}
                            </td>
                            <td className="px-3.5 py-2.5">
                              <div className="flex min-w-0 flex-col gap-0.5">
                                <span className="truncate font-medium text-ink" title={gen.caseTitle}>
                                  {gen.caseTitle || t("g6.logs.events.CASE_GENERATION_FAILED")}
                                </span>
                                <span className="truncate text-[12px] text-ink-secondary">
                                  {[gen.courseCode, gen.lecturerName].filter(Boolean).join(" · ") || "—"}
                                </span>
                              </div>
                            </td>
                            <td className="wrap-anywhere px-3.5 py-2.5 tabular-nums text-ink-secondary" title={localizedNote || undefined}>
                              {durationText}
                              {gen.decisionsCount
                                ? t("g6.aiService.gen.decisions", { count: gen.decisionsCount })
                                : ""}
                              {gen.materialsCitedCount
                                ? t("g6.aiService.gen.materialsCited", { count: gen.materialsCitedCount })
                                : ""}
                              {localizedNote ? ` · ${localizedNote}` : ""}
                            </td>
                            <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                              <StatusPill tone={isTimeout ? "warning" : isFailed ? "error" : "success"} size="xs">
                                {isTimeout
                                  ? t("g6.aiService.status.timeout")
                                  : isFailed
                                    ? t("g6.aiService.status.failed")
                                    : t("g6.aiService.status.completed")}
                              </StatusPill>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {aiData.recentGenerations.length > INITIAL_VISIBLE_LIMIT && (
                  <div className="flex justify-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAllGenerations((open) => !open)}
                    >
                      {showAllGenerations
                        ? t("g5.common.showLess")
                        : `${t("g6.dashboard.viewDetails")} (${aiData.recentGenerations.length})`}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </AdminPanel>

          <AdminPanel
            title={t("g6.aiService.indexing.title")}
            subtitle={t("g6.aiService.indexing.subtitle")}
          >
            {sortedIndexing.length === 0 ? (
              <p className="py-4 text-center text-[13px] text-ink-secondary">
                {t("g6.aiService.indexing.empty")}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="overflow-x-auto rounded-eb-md">
                  <table className="w-full table-fixed text-left text-[13px]">
                    <thead className="max-md:sr-only bg-surface-muted text-[12px] font-semibold text-ink-secondary">
                      <tr>
                        <th className="w-[36%] rounded-l-eb-md px-3.5 py-2.5 whitespace-nowrap">
                          {t("g6.courses.detail.materials")}
                        </th>
                        <th className="w-[108px] px-3.5 py-2.5 whitespace-nowrap">{t("g6.logs.columns.code")}</th>
                        <th className="px-3.5 py-2.5 whitespace-nowrap">{t("g6.logs.columns.detail")}</th>
                        <th className="w-[120px] rounded-r-eb-md px-3.5 py-2.5 text-right whitespace-nowrap">
                          {t("g6.users.columns.status")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-soft">
                      {visibleIndexing.map((idxItem) => {
                        const isCompleted = idxItem.status === "COMPLETED";
                        const isPending = idxItem.status === "PENDING";
                        const isProcessing = idxItem.status === "PROCESSING";
                        const failureDetail =
                          eventMetaLabel(t, idxItem.errorMessage) || t("g6.aiService.idx.failedFallback");

                        return (
                          <tr key={idxItem.id} className="transition-colors hover:bg-surface-hover max-md:grid max-md:grid-cols-1 max-md:gap-1.5 max-md:py-3 max-md:[&>td]:p-0 max-md:[&>td]:text-left">
                            <td className="truncate px-3.5 py-2.5 font-medium text-ink" title={idxItem.filename}>
                              {idxItem.filename}
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              {idxItem.courseCode ? (
                                <StatusPill tone="info" size="xs">
                                  {idxItem.courseCode}
                                </StatusPill>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="truncate px-3.5 py-2.5 text-ink-secondary">
                              {isCompleted
                                ? t("g6.aiService.idx.completed", { count: idxItem.chunksCount ?? 0 })
                                : isPending
                                  ? t("g6.aiService.idx.pending")
                                  : isProcessing
                                    ? typeof idxItem.progressPercent === "number" && idxItem.progressPercent > 0
                                      ? t("g6.aiService.idx.processing", { percent: idxItem.progressPercent })
                                      : t("g6.aiService.status.processing")
                                    : failureDetail}
                            </td>
                            <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                              <StatusPill
                                tone={
                                  isCompleted
                                    ? "success"
                                    : isPending
                                      ? "warning"
                                      : isProcessing
                                        ? "info"
                                        : "error"
                                }
                                size="xs"
                              >
                                {isCompleted
                                  ? t("g6.aiService.status.completed")
                                  : isPending
                                    ? t("g6.aiService.status.pending")
                                    : isProcessing
                                      ? t("g6.aiService.status.processing")
                                      : t("g6.aiService.status.failed")}
                              </StatusPill>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {sortedIndexing.length > INITIAL_VISIBLE_LIMIT && (
                  <div className="flex justify-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAllIndexing((open) => !open)}
                    >
                      {showAllIndexing
                        ? t("g5.common.showLess")
                        : `${t("g6.dashboard.viewDetails")} (${sortedIndexing.length})`}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </AdminPanel>
        </div>
        <AdminPanel
          title={t("g6.aiService.config.title")}
          actions={
            <StatusPill
              tone={
                aiData.config.status === "DOWN"
                  ? "error"
                  : (aiData.metrics.failedTotal ?? 0) > 0
                    ? "warning"
                    : "success"
              }
              size="xs"
            >
              {aiData.config.status === "DOWN"
                ? t("g6.dashboard.health.down")
                : t("g6.aiService.status.active")}
            </StatusPill>
          }
        >
          <div className="grid grid-cols-1 gap-4 text-[13px] sm:grid-cols-3 xl:grid-cols-1">
            <div className="flex flex-col gap-0.5 rounded-eb-md bg-canvas px-3.5 py-2.5">
              <span className="text-[12px] text-ink-secondary">{t("g6.aiService.config.providerLabel")}</span>
              <span className="font-semibold text-ink">
                {aiData.config.provider || t("g6.aiService.config.providerValue")}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 rounded-eb-md bg-canvas px-3.5 py-2.5">
              <span className="text-[12px] text-ink-secondary">{t("g6.aiService.config.modelLabel")}</span>
              <span className="font-semibold tabular-nums text-ink">
                {aiData.config.model || t("g6.aiService.config.modelValue")}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 rounded-eb-md bg-canvas px-3.5 py-2.5">
              <span className="text-[12px] text-ink-secondary">{t("g6.aiService.change.title")}</span>
              <span className="text-[12px] leading-4 text-ink-secondary">
                {t("g6.aiService.change.body")}
              </span>
            </div>
          </div>
        </AdminPanel>
      </div>
    </div>
  );
}
