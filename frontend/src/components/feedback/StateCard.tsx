import type { HTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { StateButton, type StateAction, type StateButtonVariant } from "@/components/feedback/StateButton";

export type StateTone = "empty" | "error";

const toneStyles: Record<StateTone, { box: string; icon: string }> = {
  empty: { box: "bg-selected", icon: "text-primary" },
  error: { box: "bg-error-bg", icon: "text-error-text" },
};

export interface StateCardProps {
  icon: LucideIcon;
  iconStrokeWidth?: number;
  tone?: StateTone;
  title: ReactNode;
  description?: ReactNode;
  action?: StateAction;
  actionVariant?: StateButtonVariant;
  titleAs?: "h2" | "h3" | "p";
  className?: string;
}

export function StateCard({
  icon: Icon,
  iconStrokeWidth = 1.7,
  tone = "empty",
  title,
  description,
  action,
  actionVariant = "primary",
  titleAs: Title = "h2",
  className = "",
}: StateCardProps) {
  const styles = toneStyles[tone];
  return (
    <div
      className={`mx-auto self-center flex w-fit min-w-[min(480px,100%)] max-w-full flex-col items-center gap-3 rounded-eb-xl bg-surface p-8 ${className}`}
    >
      <div className={`flex size-12 shrink-0 items-center justify-center rounded-eb-lg ${styles.box}`}>
        <Icon
          aria-hidden="true"
          size={20}
          absoluteStrokeWidth
          strokeWidth={iconStrokeWidth}
          className={styles.icon}
        />
      </div>
      <Title className="max-w-[416px] text-center text-base leading-6 font-medium tracking-normal text-ink">{title}</Title>
      {description && (
        <p className="w-max max-w-[min(560px,100%)] text-center text-sm leading-5 text-ink-secondary">{description}</p>
      )}
      {action && (
        <div className="pt-2">
          <StateButton action={action} variant={actionVariant} size="sm" />
        </div>
      )}
    </div>
  );
}

export interface StatePanelProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function StatePanel({ children, className = "", ...rest }: StatePanelProps) {
  return (
    <div
      {...rest}
      className={`flex flex-1 flex-col items-center justify-center rounded-eb-xl bg-surface px-6 py-16 shadow-eb-card ${className}`}
    >
      {children}
    </div>
  );
}
