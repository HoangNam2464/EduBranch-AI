import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { StateButton, type StateAction } from "@/components/feedback/StateButton";

export type StatusTone = "warning" | "info" | "error";

const toneStyles: Record<StatusTone, { tile: string; icon: string }> = {
  warning: { tile: "bg-warning-bg", icon: "text-[#B86800]" },
  info: { tile: "bg-selected", icon: "text-primary" },
  error: { tile: "bg-error-bg", icon: "text-error-text" },
};

export interface StatusPageProps {
  icon: LucideIcon;
  iconStrokeWidth?: number;
  tone: StatusTone;
  code: string;
  title: ReactNode;
  description: ReactNode;
  meta?: ReactNode;
  secondaryAction?: StateAction;
  primaryAction?: StateAction;
  help?: ReactNode;
}

export function StatusPage({
  icon: Icon,
  iconStrokeWidth = 1.5,
  tone,
  code,
  title,
  description,
  meta,
  secondaryAction,
  primaryAction,
  help,
}: StatusPageProps) {
  const styles = toneStyles[tone];
  return (
    <main className="flex min-h-dvh items-center justify-center bg-page px-5 pt-2">
      <div className="flex w-[640px] max-w-full flex-col items-center gap-4 rounded-eb-xl px-10 py-24">
        <div className={`flex size-[72px] shrink-0 items-center justify-center rounded-eb-xl ${styles.tile}`}>
          <Icon aria-hidden="true" size={32} absoluteStrokeWidth strokeWidth={iconStrokeWidth} className={styles.icon} />
        </div>
        <p className="text-[28px] leading-9 font-medium text-primary">{code}</p>
        <h1 className="text-center text-xl leading-7 font-normal tracking-normal text-ink">{title}</h1>
        <p className="w-[520px] max-w-full text-center text-sm leading-5 text-ink-secondary">{description}</p>
        {meta && <p className="text-center text-[12px] leading-4 break-words text-ink-muted">{meta}</p>}
        {(secondaryAction || primaryAction) && (
          <div className="flex flex-wrap justify-center gap-3">
            {secondaryAction && <StateButton action={secondaryAction} variant="secondary" size="md" />}
            {primaryAction && <StateButton action={primaryAction} variant="primary" size="md" />}
          </div>
        )}
        {help && <p className="text-center text-[12px] leading-4 text-ink-muted">{help}</p>}
      </div>
    </main>
  );
}
