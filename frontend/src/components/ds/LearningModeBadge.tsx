import type { ReactNode } from "react";
import { BadgeBase } from "@/components/ds/BadgeBase";

export type LearningMode = "branching" | "review";

const TONES: Record<LearningMode, string> = {
  branching: "border border-line-strong bg-selected text-primary",
  review: "border border-mode-review-border bg-mode-review-bg text-note-info",
};

export interface LearningModeBadgeProps {
  mode: LearningMode;
  children: ReactNode;
  className?: string;
}

export function LearningModeBadge({ mode, children, className }: LearningModeBadgeProps) {
  return (
    <BadgeBase toneClassName={TONES[mode]} className={className}>
      {children}
    </BadgeBase>
  );
}
