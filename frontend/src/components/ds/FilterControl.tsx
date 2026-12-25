import type { Ref, SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cx, FOCUS_RING } from "@/components/ds/shared";

export interface FilterOption {
  value: string;
  label: string;
}

export type FilterControlVariant = "default" | "dense";

export interface FilterControlProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "className" | "size" | "children" | "multiple"> {
  label: string;
  options: FilterOption[];
  variant?: FilterControlVariant;
  className?: string;
  ref?: Ref<HTMLSelectElement>;
}

const VARIANTS: Record<FilterControlVariant, { select: string; icon: string; size: number }> = {
  default: { select: "pr-[38px]", icon: "top-2", size: 16 },
  dense: { select: "pr-[34px]", icon: "top-[9px]", size: 14 },
};

export function FilterControl({ label, options, variant = "default", className, ref, ...selectProps }: FilterControlProps) {
  const v = VARIANTS[variant];
  return (
    <span className={cx("relative inline-flex h-9 min-w-0 max-w-full max-sm:w-full sm:h-8", className)}>
      <select
        title={options.find((option) => option.value === selectProps.value)?.label}
        {...selectProps}
        ref={ref}
        aria-label={label}
        className={cx(
          "h-full w-full max-w-full min-w-0 cursor-pointer truncate appearance-none rounded-eb-md border-0 bg-canvas py-0 pl-3 text-[16px] sm:text-[13px] leading-4 text-ink [field-sizing:content]",
          "disabled:cursor-not-allowed disabled:text-ink-muted",
          v.select,
          FOCUS_RING,
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        size={v.size}
        absoluteStrokeWidth
        strokeWidth={1.7}
        className={cx("pointer-events-none absolute right-3 text-control-icon", v.icon)}
      />
    </span>
  );
}
