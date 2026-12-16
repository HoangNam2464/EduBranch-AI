import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { SUPPORT_EMAIL } from "@/components/feedback/stateFormat";

export type StateButtonVariant = "primary" | "secondary";
export type StateButtonSize = "sm" | "md";

export type StateActionTarget = { to: string; onClick?: () => void } | { to?: undefined; onClick: () => void };

export type StateAction = StateActionTarget & {
  label: string;
  icon?: LucideIcon;
  iconStrokeWidth?: number;
  iconClassName?: string;
};

export interface StateButtonProps {
  action: StateAction;
  variant?: StateButtonVariant;
  size?: StateButtonSize;
  buttonRef?: (element: HTMLElement | null) => void;
}

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-eb-md font-medium transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const variants: Record<StateButtonVariant, string> = {
  primary: "bg-primary text-ink-inverse hover:bg-primary-hover active:bg-primary-active",
  secondary: "bg-primary-subtle text-ink hover:bg-primary-subtle-hover",
};

const sizes: Record<StateButtonSize, string> = {
  sm: "h-8 px-3 text-[12px] leading-4",
  md: "h-10 px-4 text-sm leading-5",
};

export function StateButton({ action, variant = "primary", size = "md", buttonRef }: StateButtonProps) {
  const { label, icon: Icon, iconStrokeWidth = 1.7, iconClassName = "", to, onClick } = action;
  const className = `${base} ${variants[variant]} ${sizes[size]}`;
  const content: ReactNode = (
    <>
      {Icon && (
        <Icon
          aria-hidden="true"
          size={16}
          absoluteStrokeWidth
          strokeWidth={iconStrokeWidth}
          className={`shrink-0 ${iconClassName}`}
        />
      )}
      <span>{label}</span>
    </>
  );

  if (to !== undefined) {
    return (
      <Link to={to} onClick={onClick} className={className} ref={buttonRef}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className} ref={buttonRef}>
      {content}
    </button>
  );
}

export function SupportEmailLink() {
  return (
    <a
      href={`mailto:${SUPPORT_EMAIL}`}
      className="rounded-eb-sm font-medium text-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {SUPPORT_EMAIL}
    </a>
  );
}
