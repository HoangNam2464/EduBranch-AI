import type { ReactNode } from "react";
import { BadgeBase } from "@/components/ds/BadgeBase";

export type SubmissionStatus = "submitted" | "reviewed" | "reflected";

const TONES: Record<SubmissionStatus, { tone: string; dot: string }> = {
  submitted: { tone: "bg-success-bg text-success-text", dot: "bg-success" },
  reviewed: { tone: "bg-warning-bg text-warning-text", dot: "bg-warning" },
  reflected: { tone: "bg-success-bg text-success-text", dot: "bg-success" },
};

export interface SubmissionBadgeProps {
  status: SubmissionStatus;
  children: ReactNode;
  className?: string;
}

export function SubmissionBadge({ status, children, className }: SubmissionBadgeProps) {
  return (
    <BadgeBase toneClassName={TONES[status].tone} dotClassName={TONES[status].dot} className={className}>
      {children}
    </BadgeBase>
  );
}
