import { useTranslation } from "react-i18next";
import { GitFork, Inbox } from "lucide-react";
import { cleanOptionContent, cx, optionLetterAt, resolveNodeOptionLetter } from "@/components/ds";
import { getOptionBarColor } from "@/pages/statistics/statisticsHelpers";
import type { BranchingDecisionPointStat } from "@/services/statisticsService";

export interface BranchStatsChartProps {
  decisionPoints?: BranchingDecisionPointStat[];
  totalAttempts?: number;
  isLoading?: boolean;
}

export function BranchStatsChart({
  decisionPoints = [],
  totalAttempts = 0,
  isLoading = false,
}: BranchStatsChartProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label={t("states.loading.label")}
        className="flex flex-col gap-4 p-4"
      >
        {[1, 2, 3].map((idx) => (
          <div key={idx} className="flex flex-col gap-2 rounded-eb-md bg-canvas/60 p-4">
            <div className="h-4 w-1/3 rounded bg-canvas motion-safe:animate-pulse" />
            <div className="h-3 w-full rounded bg-canvas motion-safe:animate-pulse" />
            <div className="h-3 w-4/5 rounded bg-canvas motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  if (decisionPoints.length === 0 || totalAttempts === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
        <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-canvas text-ink-muted">
          <Inbox size={22} />
        </div>
        <p className="text-[13px] font-medium text-ink-secondary">
          {t("g4.stats.branchChart.noBranches")}
        </p>
        <p className="mt-1 text-[12px] text-ink-muted">
          {t("g4.stats.branchChart.emptyCase")}
        </p>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      className="flex flex-col gap-5 overflow-y-auto pr-1 focus-visible:outline-2 focus-visible:outline-focus"
      role="region"
      aria-label={t("g4.stats.branchChart.title")}
    >
      {decisionPoints.map((point) => {
        const options = point.options || [];
        const maxPercent = Math.max(...options.map((o) => o.percentage), 0);
        const pointHeading = `${t("g5.common.decisionPoint", { n: point.nodeIndex + 1 })}: ${point.situation}`;

        return (
          <div
            key={point.nodeId || point.nodeIndex}
            className="flex flex-col gap-3 border-b border-line pb-4"
          >
            <div className="flex flex-col items-start gap-2 border-b border-line pb-2 sm:flex-row sm:justify-between sm:gap-3">
              <div className="flex min-w-0 max-w-full items-start gap-2">
                <div className="flex size-6 shrink-0 items-center justify-center rounded bg-selected text-primary">
                  <GitFork size={14} />
                </div>
                <h4
                  className="min-w-0 text-[13px] leading-6 font-medium break-words text-ink"
                  title={point.situation}
                >
                  {t("g5.common.decisionPoint", { n: point.nodeIndex + 1 })}
                </h4>
              </div>
              <span className="shrink-0 rounded-full border border-line bg-surface px-2 py-0.5 text-[12px] font-medium whitespace-nowrap text-ink-secondary">
                {t("g4.stats.branchChart.selections", { count: point.totalSelections })}
              </span>
            </div>

            <p className="wrap-anywhere text-sm leading-5 text-ink-secondary">{point.situation}</p>
            <details>
              <summary className="cursor-pointer py-2 text-sm font-medium text-link focus-visible:outline-2 focus-visible:outline-focus">{t("g6.dashboard.viewDetails")}</summary>
              <table className="w-full table-fixed text-sm">
                <caption className="sr-only">{pointHeading}</caption>
                <tbody>{options.map((opt, index) => (
                  <tr key={opt.optionId || index} className="border-b border-line">
                    <th scope="row" className="w-1/2 py-2 text-left font-medium wrap-anywhere">{opt.optionText}</th>
                    <td className="text-right tabular-nums">{opt.count}</td>
                    <td className="text-right tabular-nums">{Math.round(opt.percentage)}%</td>
                  </tr>
                ))}</tbody>
              </table>
            </details>
            <div className="flex flex-col gap-3 pt-1">
              {options.map((opt, optIdx) => {
                const isFocal = opt.percentage === maxPercent && maxPercent > 0;
                const barColor = getOptionBarColor(isFocal, optIdx);
                const percentVal = Math.round(opt.percentage);
                const letter =
                  typeof opt.optionIndex === "number" && opt.optionIndex >= 0
                    ? optionLetterAt(opt.optionIndex)
                    : resolveNodeOptionLetter(undefined, null, opt.optionText);
                const cleanText = cleanOptionContent(opt.optionText, letter ?? undefined) || opt.optionText;

                return (
                  <div key={opt.optionId || optIdx} className="flex flex-col gap-1.5">
                    <div className="flex flex-col gap-1.5 text-[12.5px] leading-[18px] sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-2">
                        {letter && (
                          <span
                            className={cx(
                              "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[5px] text-[11px] leading-4 font-semibold",
                              isFocal ? "bg-primary text-ink-inverse" : "bg-surface border border-line text-ink-secondary",
                            )}
                          >
                            {letter}
                          </span>
                        )}
                        <span className="min-w-0 flex-1 whitespace-normal break-words text-ink">
                          {cleanText}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center justify-between gap-2 tabular-nums">
                        <span className="text-[12px] text-ink-secondary">
                          {t("g4.stats.branchChart.selections", { count: opt.count })}
                        </span>
                        <span className="w-10 text-right font-semibold text-ink">
                          {t("g4.stats.branchChart.percent", { percent: percentVal })}
                        </span>
                      </div>
                    </div>

                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                      role="progressbar"
                      aria-valuenow={percentVal}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${opt.optionText}: ${percentVal}%`}
                    >
                      <div
                        className={cx("h-full rounded-full transition-all duration-300", barColor)}
                        style={{ width: `${Math.min(Math.max(opt.percentage, 0), 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
