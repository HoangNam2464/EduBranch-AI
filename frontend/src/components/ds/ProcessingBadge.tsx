import type { ReactNode } from "react";
import { CircleCheck, CircleX, Clock, LoaderCircle, type LucideIcon } from "lucide-react";
import { BadgeBase } from "@/components/ds/BadgeBase";

export type ProcessingStatus = "pending" | "processing" | "completed" | "failed";

const TONES: Record<ProcessingStatus, { tone: string; icon: LucideIcon; stroke: number; iconColor: string }> = {
  pending: { tone: "bg-warning-bg text-warning-text", icon: Clock, stroke: 1.511, iconColor: "text-warning" },
  processing: { tone: "bg-selected text-link", icon: LoaderCircle, stroke: 1.333, iconColor: "text-accent" },
  completed: { tone: "bg-success-bg text-success-text", icon: CircleCheck, stroke: 0.85, iconColor: "text-success" },
  failed: { tone: "bg-error-bg text-danger-hover", icon: CircleX, stroke: 1.143, iconColor: "text-error" },
};

export interface ProcessingBadgeProps {
  status: ProcessingStatus;
  children: ReactNode;
  className?: string;
}

export function ProcessingBadge({ status, children, className }: ProcessingBadgeProps) {
  const t = TONES[status];
  return (
    <BadgeBase toneClassName={t.tone} icon={t.icon} iconStrokeWidth={t.stroke} iconClassName={t.iconColor} className={className}>
      {children}
    </BadgeBase>
  );
}
