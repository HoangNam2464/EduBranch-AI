import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx, FOCUS_RING } from "@/components/ds/shared";

export interface PaginationLabels {
  nav: string;
  previous: string;
  next: string;
  page: (page: number) => string;
}

export interface PaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  labels: PaginationLabels;
  className?: string;
}

type PageItem = number | "start-ellipsis" | "end-ellipsis";

function getPageItems(page: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  let start = Math.max(2, Math.min(page - 1, pageCount - 4));
  let end = Math.min(pageCount - 1, Math.max(page + 1, 5));
  if (start === 3) start = 2;
  if (end === pageCount - 2) end = pageCount - 1;
  const items: PageItem[] = [1];
  if (start > 2) items.push("start-ellipsis");
  for (let p = start; p <= end; p += 1) items.push(p);
  if (end < pageCount - 1) items.push("end-ellipsis");
  items.push(pageCount);
  return items;
}

const CELL = "inline-flex size-8 shrink-0 items-center justify-center rounded-eb-md text-[12px] leading-4 transition-[background-color,transform] duration-150 enabled:active:scale-95 motion-reduce:active:scale-100";

export function Pagination({ page, pageCount, onPageChange, labels, className }: PaginationProps) {
  const count = Math.max(1, pageCount);
  const current = Math.min(Math.max(1, page), count);
  const arrow = (disabled: boolean) =>
    cx(CELL, FOCUS_RING, disabled ? "cursor-not-allowed bg-canvas" : "cursor-pointer bg-selected hover:bg-primary-subtle-hover");

  return (
    <nav aria-label={labels.nav} className={cx("min-w-0 max-w-full", className)}>
      <ul className="flex flex-wrap items-center gap-2">
        <li>
          <button
            type="button"
            className={arrow(current <= 1)}
            disabled={current <= 1}
            aria-label={labels.previous}
            onClick={() => onPageChange(current - 1)}
          >
            <ChevronLeft aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.143} className="text-control-icon" />
          </button>
        </li>
        {getPageItems(current, count).map((item) =>
          typeof item === "number" ? (
            <li key={item}>
              <button
                type="button"
                aria-label={labels.page(item)}
                aria-current={item === current ? "page" : undefined}
                onClick={() => item !== current && onPageChange(item)}
                className={cx(
                  CELL,
                  FOCUS_RING,
                  "cursor-pointer",
                  item === current ? "bg-primary text-ink-inverse" : "bg-selected text-ink hover:bg-primary-subtle-hover",
                )}
              >
                {item}
              </button>
            </li>
          ) : (
            <li key={item} aria-hidden="true" className={cx(CELL, "text-ink-muted")}>
              …
            </li>
          ),
        )}
        <li>
          <button
            type="button"
            className={arrow(current >= count)}
            disabled={current >= count}
            aria-label={labels.next}
            onClick={() => onPageChange(current + 1)}
          >
            <ChevronRight aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.333} className="text-control-icon" />
          </button>
        </li>
      </ul>
    </nav>
  );
}
