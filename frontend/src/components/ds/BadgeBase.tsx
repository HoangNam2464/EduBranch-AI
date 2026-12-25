import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cx } from "@/components/ds/shared";

export interface BadgeBaseProps {
  children: ReactNode;
  toneClassName: string;
  dotClassName?: string;
  icon?: LucideIcon;
  iconStrokeWidth?: number;
  iconClassName?: string;
  metricsClassName?: string;
  className?: string;
}

export function BadgeBase({
  children,
  toneClassName,
  dotClassName,
  icon: Icon,
  iconStrokeWidth = 1.333,
  iconClassName,
  metricsClassName,
  className,
}: BadgeBaseProps) {
  return (
    <span
      className={cx(
        "inline-flex min-w-0 max-w-full items-center wrap-anywhere",
        metricsClassName ??
          cx("gap-1 rounded-full py-[3px] pr-2 text-[12px] leading-4 font-medium", Icon ? "pl-1" : "pl-2"),
        toneClassName,
        className,
      )}
    >
      {dotClassName && <span aria-hidden="true" className={cx("size-1.5 shrink-0 rounded-full", dotClassName)} />}
      {Icon && (
        <Icon
          aria-hidden="true"
          size={14}
          absoluteStrokeWidth
          strokeWidth={iconStrokeWidth}
          className={cx("shrink-0", iconClassName)}
        />
      )}
      <span>{children}</span>
    </span>
  );
}
