import type { CSSProperties, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { LoaderCircle } from "lucide-react";

type Size = number | string;

const toCss = (value: Size | undefined): string | undefined =>
  value === undefined ? undefined : typeof value === "number" ? `${value}px` : value;

export interface SkeletonLineProps {
  width?: Size;
  size?: "md" | "sm";
  className?: string;
}

export function SkeletonLine({ width, size = "md", className = "" }: SkeletonLineProps) {
  const style: CSSProperties = { width: toCss(width) ?? "100%" };
  return (
    <span
      aria-hidden="true"
      style={style}
      className={`block shrink-0 rounded-full bg-selected motion-safe:animate-pulse ${size === "md" ? "h-3" : "h-[9.6px]"} ${className}`}
    />
  );
}

export interface SkeletonBlockProps {
  width?: Size;
  height?: Size;
  className?: string;
  children?: ReactNode;
}

export function SkeletonBlock({ width, height, className = "rounded-eb-md bg-[#EFF6FF]", children }: SkeletonBlockProps) {
  return (
    <span
      aria-hidden="true"
      style={{ width: toCss(width), height: toCss(height) }}
      className={`flex shrink-0 items-center justify-center motion-safe:animate-pulse ${className}`}
    >
      {children}
    </span>
  );
}

export interface SkeletonCircleProps {
  size?: number;
  className?: string;
}

export function SkeletonCircle({ size = 24, className = "" }: SkeletonCircleProps) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`block shrink-0 rounded-full bg-selected motion-safe:animate-pulse ${className}`}
    />
  );
}

export function SkeletonBadge({ width = 36, className = "bg-canvas" }: { width?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 rounded-[24px] px-2 py-[3px] ${className}`}>
      <SkeletonLine width={width} size="sm" />
    </span>
  );
}

export interface SkeletonRegionProps {
  label?: string;
  className?: string;
  children: ReactNode;
}

export function SkeletonRegion({ label, className = "", children }: SkeletonRegionProps) {
  const { t } = useTranslation();
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label ?? t("states.loading.label")}</span>
      {children}
    </div>
  );
}

const COURSE_META_WIDTHS = [87, 24, 45, 24, 36];

export function CourseCardSkeleton() {
  return (
    <div className="flex items-start gap-3.5 rounded-[14px] bg-surface px-4 py-3.5">
      <SkeletonBlock width={44} height={44} className="rounded-eb-lg" />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 pt-0.5">
        <div className="flex items-center gap-2">
          <SkeletonBadge width={48} />
          <SkeletonLine className="flex-1" />
          <SkeletonBadge width={56} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            <SkeletonBlock width={24} height={24} className="rounded-[7px] bg-canvas">
              <SkeletonLine width={24} size="sm" />
            </SkeletonBlock>
            <SkeletonLine width={119} />
          </div>
          <div className="flex max-w-full flex-wrap items-center gap-2">
            {COURSE_META_WIDTHS.map((width, index) => (
              <SkeletonLine key={index} width={width} size="sm" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export interface CourseListSkeletonProps {
  count?: number;
  loadingLabel?: string;
  className?: string;
}

export function CourseListSkeleton({ count = 4, loadingLabel, className = "" }: CourseListSkeletonProps) {
  const { t } = useTranslation();
  const note = loadingLabel ?? t("states.loading.courseList");
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={`flex flex-col gap-5 ${className}`}>
      <div className="flex flex-col gap-4">
        {Array.from({ length: count }, (_, index) => (
          <CourseCardSkeleton key={index} />
        ))}
      </div>
      <div className="flex rounded-eb-xl bg-surface p-5">
        <div className="flex items-center gap-2">
          <LoaderCircle
            aria-hidden="true"
            size={16}
            absoluteStrokeWidth
            strokeWidth={1.33}
            className="shrink-0 text-primary motion-safe:animate-spin"
          />
          <span className="text-[12px] leading-4 text-ink-secondary">{note}</span>
        </div>
      </div>
    </div>
  );
}
