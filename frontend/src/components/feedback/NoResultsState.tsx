import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Search, X, type LucideIcon } from "lucide-react";
import { StateCard, StatePanel } from "@/components/feedback/StateCard";

export interface NoResultsStateProps {
  keyword: string;
  onClear?: () => void;
  title?: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  iconStrokeWidth?: number;
  framed?: boolean;
  className?: string;
}

export function NoResultsState({
  keyword,
  onClear,
  title,
  description,
  icon = Search,
  iconStrokeWidth = 1.6,
  framed = true,
  className = "",
}: NoResultsStateProps) {
  const { t } = useTranslation();
  const card = (
    <StateCard
      tone="empty"
      icon={icon}
      iconStrokeWidth={iconStrokeWidth}
      title={title ?? t("states.noResults.title")}
      description={description ?? t("states.noResults.description", { keyword })}
      actionVariant="secondary"
      action={
        onClear
          ? { label: t("states.noResults.clear"), icon: X, iconStrokeWidth: 1.33, onClick: onClear }
          : undefined
      }
      className={framed ? "" : className}
    />
  );

  if (!framed) return <div role="status">{card}</div>;
  return (
    <StatePanel role="status" className={className}>
      {card}
    </StatePanel>
  );
}
