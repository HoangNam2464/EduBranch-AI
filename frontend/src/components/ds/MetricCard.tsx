import { useId, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AnimatedCount } from "@/components/ds/motion";
import { cx } from "@/components/ds/shared";

/** Pure decision helper for empty metric values (null, undefined, or empty string). */
export function isEmptyMetricValue(value: ReactNode): boolean {
  return value === null || value === undefined || value === "";
}

/**
 * Shared metric cards across Dashboard, Management, and Detail layouts:
 *  - stacked: vertical icon+label row above focal value
 *  - compact: icon tile beside stacked label and value
 *  - tile: taller summary tile filling row height
 *  - inline: compact single-band KPI card with icon left, label middle, value right
 *  - kpi: divided multi-column KPI band item with optional trend/warning pill
 */
export type MetricCardVariant = "stacked" | "compact" | "tile" | "inline" | "kpi";

export interface MetricDelta {
  label: string;
  icon?: LucideIcon;
  iconStrokeWidth?: number;
  tone?: "info" | "warning";
}

export interface MetricCardProps {
  variant?: MetricCardVariant;
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  iconStrokeWidth?: number;
  /** kpi only: trend / alert pill under the value. */
  delta?: MetricDelta;
  /** kpi only: 1px left divider (every metric of the band after the first). */
  divided?: boolean;
  /** Optional reason shown when value is empty (null, undefined, or ""). */
  emptyReason?: string;
  className?: string;
}

const TILE: Record<Exclude<MetricCardVariant, "kpi">, { box: string; icon: number }> = {
  stacked: { box: "size-9 bg-selected", icon: 18 },
  compact: { box: "size-11 bg-selected", icon: 20 },
  tile: { box: "size-10 bg-selected", icon: 18 },
  inline: { box: "size-10 bg-selected", icon: 18 },
};

function IconTile({ variant, icon: Icon, strokeWidth }: { variant: Exclude<MetricCardVariant, "kpi">; icon: LucideIcon; strokeWidth: number }) {
  return (
    <span aria-hidden="true" className={cx("inline-flex shrink-0 items-center justify-center rounded-eb-md", TILE[variant].box)}>
      <Icon size={TILE[variant].icon} absoluteStrokeWidth strokeWidth={strokeWidth} className="text-link" />
    </span>
  );
}

export function MetricCard({
  variant = "stacked",
  label,
  value,
  icon,
  iconStrokeWidth = 1.7,
  delta,
  divided = false,
  emptyReason,
  className,
}: MetricCardProps) {
  const autoId = useId();
  const reasonId = `metric-reason-${autoId}`;
  const isEmpty = isEmptyMetricValue(value);
  const showEmpty = Boolean(emptyReason) && isEmpty;

  const renderedValue = showEmpty ? (
    <>
      <span title={emptyReason} aria-describedby={reasonId}>
        —
      </span>
      <span id={reasonId} className="sr-only">
        {emptyReason}
      </span>
    </>
  ) : (
    <AnimatedCount value={value} />
  );

  if (variant === "kpi") {
    const DeltaIcon = delta?.icon;
    const warning = delta?.tone === "warning";
    return (
      <div className={cx("flex min-w-0 flex-col items-start gap-2 px-6", divided && "border-l border-line", className)}>
        <p className="text-[14px] leading-5 text-ink-secondary">{label}</p>
        <p className="text-[28px] leading-9 font-semibold tabular-nums text-ink">{renderedValue}</p>
        {delta && (
          <p
            className={cx(
              "inline-flex items-center gap-1.5 rounded-full py-1 px-2.5 text-[13px] leading-5 font-medium",
              warning ? "bg-warning-bg text-warning-text" : "bg-primary-subtle text-primary",
            )}
          >
            {DeltaIcon && (
              <DeltaIcon aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={delta.iconStrokeWidth ?? 1.5} className="shrink-0" />
            )}
            <span>{delta.label}</span>
          </p>
        )}
      </div>
    );
  }

  const tile = icon ? <IconTile variant={variant} icon={icon} strokeWidth={iconStrokeWidth} /> : null;

  if (variant === "compact") {
    return (
      <div className={cx("flex min-h-[76px] min-w-0 items-center gap-3.5 rounded-eb-xl bg-surface px-4 py-3.5 shadow-eb-card", className)}>
        {tile}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-[13px] leading-4 text-ink-secondary">{label}</p>
          <p className="text-[22px] leading-7 font-semibold tabular-nums text-ink">{renderedValue}</p>
        </div>
      </div>
    );
  }

  if (variant === "tile") {
    return (
      <div className={cx("flex h-full min-w-0 flex-col justify-between gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card", className)}>
        {tile}
        <div className="flex items-end justify-between gap-2">
          <p className="text-[14px] leading-5 text-ink-secondary">{label}</p>
          <p className="text-[22px] leading-7 font-semibold tabular-nums text-ink">{renderedValue}</p>
        </div>
      </div>
    );
  }

  if (variant === "inline") {
    return (
      <div className={cx("flex min-h-[76px] min-w-0 items-center gap-3.5 rounded-eb-xl bg-surface px-5 py-3 shadow-eb-card", className)}>
        {tile}
        <p className="min-w-0 flex-1 line-clamp-2 text-[14px] leading-[18px] text-ink-secondary">{label}</p>
        <p className="shrink-0 text-[22px] leading-7 font-semibold tabular-nums text-ink">{renderedValue}</p>
      </div>
    );
  }

  return (
    <div className={cx("flex min-w-0 flex-col gap-3 rounded-eb-xl bg-surface p-5 shadow-eb-card", className)}>
      <div className="flex items-center gap-3">
        {tile}
        <p className="min-w-0 flex-1 text-[14px] leading-5 font-medium text-ink-secondary">{label}</p>
      </div>
      <p className="text-[24px] leading-8 font-semibold tabular-nums text-ink">{renderedValue}</p>
    </div>
  );
}
