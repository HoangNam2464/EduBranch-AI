import type { ReactNode } from "react";
import { BadgeBase } from "@/components/ds/BadgeBase";

export type CaseStatus = "draft" | "reviewed" | "approved" | "published";

const TONES: Record<CaseStatus, { tone: string; dot: string }> = {
  draft: { tone: "bg-surface-muted text-ink-secondary", dot: "bg-ink-muted" },
  reviewed: { tone: "bg-selected text-link", dot: "bg-accent" },
  approved: { tone: "bg-warning-bg text-warning-text", dot: "bg-warning" },
  published: { tone: "bg-success-bg text-success-text", dot: "bg-success" },
};

export interface CaseStatusBadgeProps {
  status: CaseStatus;
  children: ReactNode;
  className?: string;
}

export function CaseStatusBadge({ status, children, className }: CaseStatusBadgeProps) {
  return (
    <BadgeBase toneClassName={TONES[status].tone} dotClassName={TONES[status].dot} className={className}>
      {children}
    </BadgeBase>
  );
}
