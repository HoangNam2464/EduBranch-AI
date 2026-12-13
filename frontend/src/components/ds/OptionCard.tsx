import type { MouseEvent, ReactNode } from "react";
import { cx, FOCUS_RING } from "@/components/ds/shared";

/** Returns the canonical uppercase letter for a 0-based option index (0 -> "A", 1 -> "B", ...). */
export function optionLetterAt(index: number): string {
  return String.fromCharCode(65 + Math.max(0, index));
}

/**
 * Normalizes option display copy so leading markers ("A.", "A)", "A -", "Phương án A:", "- ")
 * are never duplicated alongside the dedicated A/B/C/D key box.
 */
export function cleanOptionContent(raw: string, letter?: string): string {
  let text = (raw ?? "").trim();
  if (!text) return "";
  text = text.replace(/^[-–—•·]+\s*/, "");
  if (letter) {
    const escaped = letter.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const prefixedRole = new RegExp(`^(?:Phương\\s+án|Option|Choice)\\s+${escaped}\\s*[:.)\\-–—·]\\s*`, "i");
    const prefixedKey = new RegExp(`^${escaped}\\s*[:.)\\-–—·]\\s*`, "i");
    text = text.replace(prefixedRole, "").replace(prefixedKey, "");
  }
  text = text
    .replace(/^(?:Phương\s+án|Option|Choice)\s+[A-H]\s*[:.)\-–—·]\s*/i, "")
    .replace(/^[A-D]\s*[.)·:]\s+/, "");
  return text.trim();
}

/**
 * Resolves the canonical uppercase option letter ("A", "B", "C", "D") for a chosen option
 * by matching its ID or normalized text against the node's ordered options, falling back to
 * an explicit leading marker if present.
 */
export function resolveNodeOptionLetter(
  options: ReadonlyArray<{ id?: string; text?: string }> | undefined | null,
  selectedOptionId?: string | null,
  selectedOptionText?: string | null,
): string | null {
  if (Array.isArray(options) && options.length > 0) {
    if (selectedOptionId) {
      const byId = options.findIndex((o) => o.id === selectedOptionId);
      if (byId >= 0) return optionLetterAt(byId);
    }
    if (selectedOptionText) {
      const target = cleanOptionContent(selectedOptionText);
      const byText = options.findIndex((o) => cleanOptionContent(o.text ?? "") === target);
      if (byText >= 0) return optionLetterAt(byText);
    }
  }
  const raw = (selectedOptionText ?? "").trim();
  const roleMatch = raw.match(/^(?:Phương\s+án|Option|Choice)\s+([A-H])\s*[:.)\-–—·]/i);
  if (roleMatch) return roleMatch[1].toUpperCase();
  const keyMatch = raw.match(/^([A-D])\s*[.)·:]\s+/);
  if (keyMatch) return keyMatch[1].toUpperCase();
  return null;
}

export interface OptionCardProps {
  /** Letter in the key box, e.g. "A", "B", "C", "D". */
  optionKey: ReactNode;
  children?: ReactNode;
  selected?: boolean;
  /** Confirmed/committed choice state (e.g. Journey Review or Decision Studio preview), using primary brand color only. */
  confirmed?: boolean;
  disabled?: boolean;
  /** Size preset: "md" for full decision/form choices, "sm" for compact inline previews. */
  size?: "md" | "sm";
  /** Renders a non-interactive container when false (default true). */
  interactive?: boolean;
  /** Optional trailing metadata chip or indicator. */
  trailing?: ReactNode;
  tabIndex?: number;
  onSelect?: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

export function OptionCard({
  optionKey,
  children,
  selected = false,
  confirmed = false,
  disabled = false,
  size = "md",
  interactive = true,
  trailing,
  tabIndex,
  onSelect,
  className,
}: OptionCardProps) {
  const active = selected || confirmed;
  const compact = size === "sm";

  const sharedClasses = cx(
    "group flex w-full items-center text-left transition-[background-color,border-color,box-shadow] duration-150",
    compact ? "gap-2.5 rounded-eb-md border px-3 py-2" : "gap-3.5 rounded-eb-lg border p-3.5 sm:p-4",
    active
      ? "border-primary bg-selected shadow-[inset_0_0_0_1px_var(--color-primary)]"
      : interactive
        ? "border-line-strong bg-surface enabled:hover:border-primary/45 enabled:hover:bg-surface-soft"
        : "border-line bg-surface",
    interactive && "cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
    interactive && FOCUS_RING,
    className,
  );

  const keyBox = (
    <span
      aria-hidden={typeof optionKey === "string" ? undefined : true}
      className={cx(
        "flex shrink-0 items-center justify-center font-semibold select-none transition-colors duration-150",
        compact ? "size-6 rounded-[6px] text-[12px] leading-4" : "size-8 rounded-eb-md text-[14px] leading-5",
        active
          ? "bg-primary text-ink-inverse shadow-xs"
          : interactive
            ? "bg-canvas text-primary group-enabled:group-hover:bg-selected"
            : "bg-canvas text-ink-secondary",
      )}
    >
      {optionKey}
    </span>
  );

  const body = (
    <span
      className={cx(
        "min-w-0 flex-1 whitespace-normal break-words text-ink",
        compact ? "text-[12.5px] leading-[18px]" : "text-[15px] leading-[22px]",
        active ? "font-medium" : "font-normal",
      )}
    >
      {children}
    </span>
  );

  if (!interactive) {
    return (
      <div className={sharedClasses}>
        {keyBox}
        {body}
        {trailing}
      </div>
    );
  }

  return (
    <button
      type="button"
      role="radio"
      tabIndex={tabIndex}
      aria-checked={active}
      disabled={disabled}
      onClick={onSelect}
      className={sharedClasses}
    >
      {keyBox}
      {body}
      {trailing}
    </button>
  );
}
