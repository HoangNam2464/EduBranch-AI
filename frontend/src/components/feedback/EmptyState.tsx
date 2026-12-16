import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { StateCard, StatePanel } from "@/components/feedback/StateCard";
import type { StateAction, StateButtonVariant } from "@/components/feedback/StateButton";

export interface EmptyStateProps {
  icon: LucideIcon;
  iconStrokeWidth?: number;
  title: ReactNode;
  description?: ReactNode;
  action?: StateAction;
  actionVariant?: StateButtonVariant;
  framed?: boolean;
  className?: string;
}

export function EmptyState({ framed = true, className = "", ...card }: EmptyStateProps) {
  if (!framed) return <StateCard tone="empty" className={className} {...card} />;
  return (
    <StatePanel className={className}>
      <StateCard tone="empty" {...card} />
    </StatePanel>
  );
}
