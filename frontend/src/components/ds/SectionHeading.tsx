import type { ElementType, ReactNode } from "react";
import { cx } from "@/components/ds/shared";

/**
 * Shared section & card heading row used across Dashboard, Management, Detail, Editor, and Settings screens.
 */
export interface SectionHeadingProps {
  title: ReactNode;
  subtitle?: ReactNode;
  count?: ReactNode;
  /** Heading element (default h2). */
  as?: ElementType;
  /** id for aria-labelledby on the section. */
  id?: string;
  actions?: ReactNode;
  className?: string;
}

export function SectionHeading({
  title,
  subtitle,
  count,
  as: Heading = "h2",
  id,
  actions,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cx("flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2", className)}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <Heading id={id} className="min-w-0 break-words text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink">
            {title}
          </Heading>
          {count !== undefined && count !== null && (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-selected px-2 py-0.5 text-[12px] leading-4 font-medium tabular-nums text-link">
              {count}
            </span>
          )}
        </div>
        {subtitle && <p className="text-[13px] leading-5 text-ink-secondary">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}
