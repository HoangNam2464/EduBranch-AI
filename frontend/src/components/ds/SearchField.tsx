import type { InputHTMLAttributes, Ref } from "react";
import { Search } from "lucide-react";
import { cx } from "@/components/ds/shared";

export interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "className"> {
  label: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
}

export function SearchField({ label, className, ref, ...inputProps }: SearchFieldProps) {
  return (
    <div
      className={cx(
        "flex h-8 w-[200px] shrink-0 items-center justify-between gap-2 rounded-eb-md border border-line-strong bg-surface px-3 transition-[border-color,box-shadow] duration-200",
        "focus-within:border-focus focus-within:shadow-eb-focus",
        className,
      )}
    >
      <input
        {...inputProps}
        ref={ref}
        type="search"
        aria-label={label}
        className="min-w-0 flex-1 appearance-none bg-transparent p-0 text-[16px] sm:text-[13px] leading-4 text-ink outline-none placeholder:text-ink-secondary [&::-webkit-search-cancel-button]:hidden"
      />
      <Search aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.6} className="shrink-0 text-ink-secondary" />
    </div>
  );
}
