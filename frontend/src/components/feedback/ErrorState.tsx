import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CircleAlert, RotateCcw, type LucideIcon } from "lucide-react";
import { StateCard, StatePanel } from "@/components/feedback/StateCard";
import {
  SupportEmailLink,
  type StateAction,
  type StateButtonVariant,
} from "@/components/feedback/StateButton";
import { formatClockTime, isValidDate } from "@/components/feedback/stateFormat";

export interface ErrorStateProps {
  title?: ReactNode;
  description?: ReactNode;
  onRetry?: () => void;
  action?: StateAction;
  actionVariant?: StateButtonVariant;
  errorCode?: string | number;
  occurredAt?: Date;
  icon?: LucideIcon;
  iconStrokeWidth?: number;
  framed?: boolean;
  className?: string;
}

export function ErrorState({
  title,
  description,
  onRetry,
  action,
  actionVariant = "secondary",
  errorCode,
  occurredAt,
  icon = CircleAlert,
  iconStrokeWidth = 1.5,
  framed = true,
  className = "",
}: ErrorStateProps) {
  const { t } = useTranslation();
  const hasCode = errorCode !== undefined && errorCode !== "";
  const codeLine = hasCode
    ? isValidDate(occurredAt)
      ? t("states.error.codeLine", { code: errorCode, time: formatClockTime(occurredAt) })
      : t("states.error.codeLineNoTime", { code: errorCode })
    : null;
  const resolvedAction: StateAction | undefined =
    action ??
    (onRetry
      ? { label: t("states.error.retry"), icon: RotateCcw, iconStrokeWidth: 1.7, onClick: onRetry }
      : undefined);

  const body = (
    <>
      <StateCard
        tone="error"
        icon={icon}
        iconStrokeWidth={iconStrokeWidth}
        title={title ?? t("states.error.title")}
        description={description ?? t("states.error.description")}
        actionVariant={action ? actionVariant : "secondary"}
        action={resolvedAction}
      />
      {codeLine && (
        <p className="text-center text-[12px] leading-4 text-ink-muted">
          {codeLine.trimEnd()}{" "}
          <SupportEmailLink />
        </p>
      )}
    </>
  );

  if (!framed) {
    return (
      <div role="alert" className={`flex flex-col items-center ${className}`}>
        {body}
      </div>
    );
  }
  return (
    <StatePanel role="alert" className={className}>
      {body}
    </StatePanel>
  );
}
