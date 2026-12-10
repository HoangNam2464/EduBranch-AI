import { useId, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cx, FOCUS_RING, SPRING_PILL, SPRING_TOOLTIP } from "@/components/ds";
import type { AdminActivityPoint, WeeklySignupPoint } from "@/services/mappers/adminOverview";

export type ActivityMetricFocus = "ACADEMIC" | "COMPLETIONS" | "PUBLISHED" | "LOGINS" | "ALL";

export interface TrendSeriesLabels {
  academic?: string;
  all: string;
  completions: string;
  logins: string;
  published: string;
  empty: string;
  chartAria: string;
}

function formatShortDay(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

function formatFullDay(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function computeNiceYMax(peak: number): number {
  if (peak <= 4) return 4;
  if (peak <= 8) return 8;
  if (peak <= 12) return 12;
  if (peak <= 20) return 20;
  const niceStep = Math.ceil(peak / 20) * 5;
  return niceStep * 4;
}

export function InteractiveActivityTrendChart({
  series,
  labels,
  loading = false,
}: {
  series: AdminActivityPoint[];
  labels: TrendSeriesLabels;
  loading?: boolean;
}) {
  const reducedMotion = useReducedMotion() ?? false;
  const pillGroupId = useId();
  const [focusMetric, setFocusMetric] = useState<ActivityMetricFocus>("ACADEMIC");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const totals = useMemo(
    () =>
      series.reduce(
        (acc, pt) => ({
          completions: acc.completions + pt.learningCompletions,
          logins: acc.logins + pt.logins,
          published: acc.published + pt.publishedCases,
        }),
        { completions: 0, logins: 0, published: 0 },
      ),
    [series],
  );

  const showCompletions =
    focusMetric === "ACADEMIC" || focusMetric === "ALL" || focusMetric === "COMPLETIONS";
  const showPublished =
    focusMetric === "ACADEMIC" || focusMetric === "ALL" || focusMetric === "PUBLISHED";
  const showLogins = focusMetric === "ALL" || focusMetric === "LOGINS";

  const yMax = useMemo(() => {
    let peak = 0;
    for (const pt of series) {
      if (showCompletions) peak = Math.max(peak, pt.learningCompletions);
      if (showLogins) peak = Math.max(peak, pt.logins);
      if (showPublished) peak = Math.max(peak, pt.publishedCases);
    }
    return computeNiceYMax(peak);
  }, [series, showCompletions, showLogins, showPublished]);

  const ticks = useMemo(() => [yMax, Math.round((yMax * 3) / 4), Math.round(yMax / 2), Math.round(yMax / 4), 0], [yMax]);

  const W = 720;
  const H = 200;
  const PAD_L = 38;
  const PAD_R = 30;
  const PAD_T = 16;
  const PAD_B = 28;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const baseY = PAD_T + plotH;

  const xOf = (idx: number) => {
    if (series.length <= 1) return PAD_L + plotW / 2;
    return PAD_L + (idx / (series.length - 1)) * plotW;
  };
  const yOf = (val: number) => baseY - (Math.min(val, yMax) / Math.max(1, yMax)) * plotH;

  const buildPath = (getter: (pt: AdminActivityPoint) => number) =>
    series.map((pt, idx) => `${idx === 0 ? "M" : "L"}${xOf(idx).toFixed(1)},${yOf(getter(pt)).toFixed(1)}`).join(" ");

  const buildArea = (getter: (pt: AdminActivityPoint) => number) => {
    if (series.length === 0) return "";
    const line = buildPath(getter);
    return `${line} L${xOf(series.length - 1).toFixed(1)},${baseY} L${xOf(0).toFixed(1)},${baseY} Z`;
  };

  const labelStride = series.length > 14 ? 4 : 1;
  const activePoint = hoveredIdx !== null ? series[hoveredIdx] : null;
  const activeX = hoveredIdx !== null ? xOf(hoveredIdx) : 0;
  const hasAnyActivity = totals.completions + totals.logins + totals.published > 0;

  const filterButtons: Array<{
    id: ActivityMetricFocus;
    label: string;
    total?: number;
    dotClass?: string;
  }> = [
    { id: "ACADEMIC", label: labels.completions, total: totals.completions, dotClass: "bg-primary" },
    { id: "PUBLISHED", label: labels.published, total: totals.published, dotClass: "bg-warning" },
    { id: "LOGINS", label: labels.logins, total: totals.logins, dotClass: "bg-accent" },
    { id: "ALL", label: labels.all },
  ];

  return (
    <div className={cx("flex min-w-0 flex-col gap-3 transition-opacity", loading && "opacity-60")}>
      {/* Interactive Metric Isolation Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {filterButtons.map((btn) => {
          const active = focusMetric === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFocusMetric((cur) => (cur === btn.id && btn.id !== "ACADEMIC" ? "ACADEMIC" : btn.id))}
              className={cx(
                "relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] leading-4 font-medium whitespace-nowrap transition-colors",
                active
                  ? "text-link"
                  : "bg-canvas text-ink-secondary hover:bg-surface-hover hover:text-ink",
                FOCUS_RING,
              )}
            >
              {active && (
                <motion.span
                  aria-hidden="true"
                  layoutId={reducedMotion ? undefined : `admin-series-pill-${pillGroupId}`}
                  transition={SPRING_PILL}
                  className="pointer-events-none absolute inset-0 rounded-full bg-selected ring-1 ring-primary/30"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {btn.dotClass && <span aria-hidden="true" className={cx("size-2 shrink-0 rounded-full", btn.dotClass)} />}
                <span>{btn.label}</span>
                {btn.total !== undefined && <span className="font-semibold tabular-nums text-ink">{btn.total}</span>}
              </span>
            </button>
          );
        })}
      </div>

      {series.length === 0 ? (
        <p className="rounded-eb-lg bg-canvas px-4 py-8 text-center text-[13px] text-ink-secondary">{labels.empty}</p>
      ) : (
        <div
          className="relative min-w-0 w-full overflow-hidden select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <svg
            role="img"
            aria-label={labels.chartAria}
            viewBox={`0 0 ${W} ${H}`}
            className="block h-[208px] w-full max-w-full overflow-hidden"
          >
            <defs>
              <linearGradient id="eb-trend-primary" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="eb-trend-accent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.18" />
                <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Horizontal Gridlines & Y-Axis Ticks */}
            {ticks.map((tick, idx) => {
              const y = PAD_T + (idx / 4) * plotH;
              return (
                <g key={`tick-${idx}`}>
                  <line
                    x1={PAD_L}
                    y1={y}
                    x2={W - PAD_R}
                    y2={y}
                    stroke={idx === 4 ? "var(--color-line)" : "var(--color-line-soft)"}
                    strokeWidth={1}
                  />
                  <text
                    x={PAD_L - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-ink-secondary text-[11px] tabular-nums"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Area & Line Series */}
            {showLogins && (
              <>
                <motion.path
                  d={buildArea((p) => p.logins)}
                  fill="url(#eb-trend-accent)"
                  initial={reducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.3 }}
                />
                <motion.path
                  d={buildPath((p) => p.logins)}
                  fill="none"
                  stroke="var(--color-accent)"
                  strokeWidth={2.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={reducedMotion ? false : { pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.45, ease: "easeOut" }}
                />
              </>
            )}

            {showCompletions && (
              <>
                <motion.path
                  d={buildArea((p) => p.learningCompletions)}
                  fill="url(#eb-trend-primary)"
                  initial={reducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.3 }}
                />
                <motion.path
                  d={buildPath((p) => p.learningCompletions)}
                  fill="none"
                  stroke="var(--color-primary)"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={reducedMotion ? false : { pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.5, ease: "easeOut" }}
                />
              </>
            )}

            {showPublished && (
              <motion.path
                d={buildPath((p) => p.publishedCases)}
                fill="none"
                stroke="var(--color-warning)"
                strokeWidth={2}
                strokeDasharray="4 3"
                strokeLinecap="round"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: reducedMotion ? 0 : 0.35 }}
              />
            )}

            {/* Hover Guide Line & Active Data Points */}
            {activePoint && hoveredIdx !== null && (
              <g>
                <line
                  x1={activeX}
                  y1={PAD_T}
                  x2={activeX}
                  y2={baseY}
                  stroke="var(--color-primary)"
                  strokeDasharray="3 3"
                  strokeWidth={1.25}
                />
                {showLogins && (
                  <circle
                    cx={activeX}
                    cy={yOf(activePoint.logins)}
                    r={4.5}
                    fill="var(--color-accent)"
                    stroke="var(--color-surface)"
                    strokeWidth={2}
                  />
                )}
                {showCompletions && (
                  <circle
                    cx={activeX}
                    cy={yOf(activePoint.learningCompletions)}
                    r={5}
                    fill="var(--color-primary)"
                    stroke="var(--color-surface)"
                    strokeWidth={2}
                  />
                )}
                {showPublished && (
                  <circle
                    cx={activeX}
                    cy={yOf(activePoint.publishedCases)}
                    r={4.5}
                    fill="var(--color-warning)"
                    stroke="var(--color-surface)"
                    strokeWidth={2}
                  />
                )}
              </g>
            )}

            {/* X-Axis Labels & Interactive Hover Columns */}
            {series.map((pt, idx) => {
              const cxPos = xOf(idx);
              const colW = series.length > 1 ? plotW / series.length : plotW;
              const isLast = idx === series.length - 1;
              const minEndGap = series.length <= 10 ? 1 : Math.max(2, Math.ceil(labelStride * 0.65));
              const showLabel =
                isLast || (idx % labelStride === 0 && series.length - 1 - idx >= minEndGap);
              const isHovered = hoveredIdx === idx;
              return (
                <g key={pt.date}>
                  {showLabel && (
                    <text
                      x={cxPos}
                      y={H - 6}
                      textAnchor="middle"
                      className={cx(
                        "text-[11px] tabular-nums transition-colors",
                        isHovered ? "fill-primary font-semibold" : "fill-ink-secondary",
                      )}
                    >
                      {formatShortDay(pt.date)}
                    </text>
                  )}
                  <rect
                    x={cxPos - colW / 2}
                    y={PAD_T}
                    width={colW}
                    height={plotH}
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={`${pt.date}: ${labels.completions} ${pt.learningCompletions}, ${labels.logins} ${pt.logins}, ${labels.published} ${pt.publishedCases}`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                    className="cursor-crosshair outline-none"
                  />
                </g>
              );
            })}
          </svg>

          {/* Floating Interactive Tooltip */}
          {activePoint && hoveredIdx !== null && (() => {
            const tooltipLeft = `${Math.min(74, Math.max(8, (activeX / W) * 100))}%`;
            return (
              <motion.div
                role="status"
                initial={reducedMotion ? false : { opacity: 0, scale: 0.97, left: tooltipLeft }}
                animate={reducedMotion ? undefined : { opacity: 1, scale: 1, left: tooltipLeft }}
                transition={SPRING_TOOLTIP}
                style={reducedMotion ? { left: tooltipLeft } : undefined}
                className="pointer-events-none absolute top-2 z-20 w-48 -translate-x-1/2 rounded-eb-md bg-ink px-3 py-2.5 text-[12px] leading-4 text-ink-inverse shadow-eb-dialog"
              >
                <div className="mb-1.5 border-b border-white/15 pb-1 font-semibold tabular-nums">
                  {formatFullDay(activePoint.date)}
                </div>
                <div className="flex flex-col gap-1 tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-white/85">
                      <span className="size-2 rounded-full bg-primary-subtle" />
                      <span className="truncate">{labels.completions}</span>
                    </span>
                    <span className="font-semibold">{activePoint.learningCompletions}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-white/85">
                      <span className="size-2 rounded-full bg-accent" />
                      <span className="truncate">{labels.logins}</span>
                    </span>
                    <span className="font-semibold">{activePoint.logins}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-white/85">
                      <span className="size-2 rounded-full bg-warning" />
                      <span className="truncate">{labels.published}</span>
                    </span>
                    <span className="font-semibold">{activePoint.publishedCases}</span>
                  </div>
                </div>
              </motion.div>
            );
          })()}

          {!hasAnyActivity && (
            <p className="pt-1 text-center text-[12px] text-ink-secondary">{labels.empty}</p>
          )}
        </div>
      )}
    </div>
  );
}

export interface DonutSegmentItem {
  id: string;
  label: string;
  count: number;
  percent: number;
  strokeColor: string;
  dotClass: string;
}

export function InteractiveRoleDonutChart({
  total,
  unitLabel,
  segments,
}: {
  total: number;
  unitLabel: string;
  segments: DonutSegmentItem[];
}) {
  const reducedMotion = useReducedMotion();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;

  const computed = useMemo(() => {
    const sum = segments.reduce((s, item) => s + item.count, 0);
    let offset = 0;
    return segments.map((seg) => {
      const len = sum > 0 ? (seg.count / sum) * circumference : 0;
      const currentOffset = offset;
      offset += len;
      return { ...seg, len, offset: currentOffset };
    });
  }, [segments, circumference]);

  const activeSeg = computed.find((s) => s.id === hoveredId) ?? null;

  return (
    <div className="flex min-w-0 flex-col items-center gap-4 sm:flex-row xl:flex-col 2xl:flex-row">
      <div className="relative size-28 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--color-surface-muted)" strokeWidth={12} />
          {computed.map((seg) => {
            const isActive = hoveredId === seg.id;
            const isDimmed = hoveredId !== null && !isActive;
            return (
              <motion.circle
                key={seg.id}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={seg.strokeColor}
                strokeWidth={isActive ? 14 : 12}
                strokeDasharray={`${seg.len} ${circumference}`}
                strokeDashoffset={-seg.offset}
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: isDimmed ? 0.35 : 1 }}
                transition={{ duration: reducedMotion ? 0 : 0.25 }}
                onMouseEnter={() => setHoveredId(seg.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[18px] leading-5 font-semibold tabular-nums text-ink">
            {activeSeg ? activeSeg.count : total}
          </span>
          <span className="mt-0.5 max-w-[68px] truncate text-[11px] leading-3.5 text-ink-secondary">
            {activeSeg ? `${activeSeg.percent}%` : unitLabel}
          </span>
        </div>
      </div>

      <ul className="flex w-full min-w-0 flex-1 flex-col gap-1.5">
        {computed.map((seg) => {
          const isActive = hoveredId === seg.id;
          return (
            <li key={seg.id}>
              <button
                type="button"
                onMouseEnter={() => setHoveredId(seg.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(seg.id)}
                onBlur={() => setHoveredId(null)}
                className={cx(
                  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-eb-sm px-2 py-1 text-left text-[13px] leading-5 transition-colors",
                  isActive ? "bg-selected text-ink" : "hover:bg-canvas",
                  FOCUS_RING,
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true" className={cx("size-2.5 shrink-0 rounded-full", seg.dotClass)} />
                  <span className="min-w-0 break-words text-ink">{seg.label}</span>
                </span>
                <span className="shrink-0 font-medium whitespace-nowrap tabular-nums text-ink">
                  {seg.count} <span className="text-[12px] font-normal text-ink-secondary">({seg.percent}%)</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function WeeklySignupSparkBars({ points }: { points: WeeklySignupPoint[] }) {
  const reducedMotion = useReducedMotion();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  if (points.length === 0) return null;
  const max = Math.max(1, ...points.map((p) => p.count));
  const active = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div className="flex flex-col gap-2 border-t border-line-soft pt-3">
      <div className="flex items-center justify-between gap-2 text-[12px] leading-4">
        <span className="text-ink-secondary">{active ? formatShortDay(active.weekStart) : "—"}</span>
        <span className="font-semibold tabular-nums text-ink">+{active?.count ?? 0}</span>
      </div>
      <div className="grid h-8 grid-cols-8 items-end gap-1.5">
        {points.slice(-8).map((pt, idx, arr) => {
          const hPct = pt.count === 0 ? 16 : Math.max(24, Math.round((pt.count / max) * 100));
          const isLatest = idx === arr.length - 1;
          const isHovered = hoveredIdx === idx;
          return (
            <button
              key={pt.weekStart || idx}
              type="button"
              aria-label={`${pt.weekStart}: +${pt.count}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              className={cx("flex h-full cursor-pointer items-end outline-none", FOCUS_RING)}
            >
              <motion.span
                initial={reducedMotion ? false : { height: 4 }}
                animate={{ height: `${hPct}%` }}
                transition={{ duration: reducedMotion ? 0 : 0.35 }}
                className={cx(
                  "block w-full rounded-[3px] transition-colors",
                  isHovered || isLatest
                    ? "bg-primary"
                    : pt.count > 0
                      ? "bg-accent/75"
                      : "bg-line",
                )}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
