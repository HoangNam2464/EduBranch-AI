import { useId } from "react";
import { FilterControl } from "@/components/ds/FilterControl";
import { cx } from "@/components/ds/shared";

export interface ResultCountProps {
  leadingLabel: string;
  trailingLabel: string;
  shownCount?: number;
  pageSize: number;
  pageSizeOptions: number[];
  onPageSizeChange: (pageSize: number) => void;
  pageSizeLabel: string;
  className?: string;
}

export function ResultCount({
  leadingLabel,
  trailingLabel,
  shownCount,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  pageSizeLabel,
  className,
}: ResultCountProps) {
  const statusId = useId();
  if (typeof shownCount === "number") {
    return (
      <div className={cx("flex flex-wrap items-center gap-3 text-[14px] leading-5 text-ink-secondary", className)}>
        <span id={statusId} aria-live="polite" className="inline-flex items-center gap-1.5">
          <span>{leadingLabel}</span>
          <strong className="font-semibold tabular-nums text-ink">{shownCount}</strong>
          <span>{trailingLabel}</span>
        </span>
        <span aria-hidden="true" className="hidden h-3.5 w-px bg-line sm:inline-block" />
        <div className="inline-flex items-center gap-2">
          <span className="hidden text-[12.5px] leading-4 text-ink-secondary sm:inline">{pageSizeLabel}</span>
          <FilterControl
            label={pageSizeLabel}
            aria-describedby={statusId}
            value={String(pageSize)}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            options={pageSizeOptions.map((n) => ({ value: String(n), label: String(n) }))}
          />
        </div>
      </div>
    );
  }
  return (
    <div className={cx("flex items-center gap-2 text-[14px] leading-5 text-ink-secondary", className)}>
      <span>{leadingLabel}</span>
      <FilterControl
        label={pageSizeLabel}
        aria-describedby={statusId}
        value={String(pageSize)}
        onChange={(e) => onPageSizeChange(Number(e.target.value))}
        options={pageSizeOptions.map((n) => ({ value: String(n), label: String(n) }))}
      />
      <span id={statusId} aria-live="polite">
        {trailingLabel}
      </span>
    </div>
  );
}
