import { cx, FOCUS_RING } from "@/components/ds/shared";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md";

const BASE =
  "inline-flex min-w-0 max-w-full [&>svg]:shrink-0 items-center justify-center gap-2 wrap-anywhere text-center rounded-eb-md font-medium transition-[background-color,box-shadow,transform] duration-150 select-none " +
  FOCUS_RING;

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-8 px-3 py-1 text-[13px] leading-4",
  md: "min-h-10 px-4 py-2 text-[14px] leading-5",
};

const ENABLED: Record<ButtonVariant, string> = {
  primary:
    "cursor-pointer bg-primary text-ink-inverse shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_1px_2px_rgb(27_50_83/0.18)] hover:bg-primary-hover active:bg-primary-active",
  secondary:
    "cursor-pointer bg-primary-subtle text-ink shadow-[inset_0_0_0_1px_rgb(42_78_127/0.12)] hover:shadow-[inset_0_0_0_1px_var(--color-primary)] active:bg-primary-subtle-hover",
  ghost: "cursor-pointer bg-transparent text-link hover:bg-canvas active:bg-surface-hover",
  danger:
    "cursor-pointer bg-danger text-ink-inverse shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_1px_2px_rgb(176_24_24/0.18)] hover:bg-danger-hover active:brightness-95",
};

const DISABLED: Record<ButtonVariant, string> = {
  primary: "cursor-not-allowed bg-primary-disabled text-ink-inverse",
  secondary: "cursor-not-allowed bg-canvas text-ink-muted",
  ghost: "cursor-not-allowed bg-transparent text-ink-muted",
  danger: "cursor-not-allowed bg-error-bg text-error",
};

export function buttonClassName(variant: ButtonVariant, size: ButtonSize, disabled = false): string {
  return cx(BASE, SIZES[size], disabled ? DISABLED[variant] : cx(ENABLED[variant], "active:scale-[0.985] motion-reduce:active:scale-100"));
}

export type PublicButtonVariant = "primary" | "secondary" | "tonal" | "danger" | "ghost";
export type PublicButtonSize = "sm" | "md";

const PUBLIC_BASE =
  "inline-flex min-w-0 max-w-full [&>svg]:shrink-0 cursor-pointer items-center justify-center gap-2 wrap-anywhere text-center rounded-eb-sm font-medium transition-[background-color,box-shadow,transform] duration-150 enabled:active:scale-[0.985] motion-reduce:active:scale-100 select-none " +
  "disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 " +
  FOCUS_RING;

const PUBLIC_SIZES: Record<PublicButtonSize, string> = {
  sm: "min-h-8 px-3 py-1 text-[13px] leading-4",
  md: "min-h-10 px-4 py-2 text-[14px] leading-5",
};

const PUBLIC_VARIANTS: Record<PublicButtonVariant, string> = {
  primary:
    "bg-primary text-ink-inverse shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_3px_rgb(27_50_83/0.2)] hover:bg-primary-hover active:bg-primary-active",
  secondary: "border border-line-strong bg-surface text-ink shadow-[0_1px_2px_rgb(32_33_36/0.04)] hover:bg-surface-muted active:bg-surface-hover",
  tonal: "bg-primary-subtle text-primary hover:bg-primary-subtle-hover active:brightness-95",
  danger:
    "bg-danger text-ink-inverse shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_1px_2px_rgb(176_24_24/0.18)] hover:bg-danger-hover active:brightness-95",
  ghost: "bg-transparent text-ink-secondary hover:bg-surface-muted active:bg-surface-hover",
};

export function publicButtonClassName(variant: PublicButtonVariant, size: PublicButtonSize): string {
  return cx(PUBLIC_BASE, PUBLIC_SIZES[size], PUBLIC_VARIANTS[variant]);
}
