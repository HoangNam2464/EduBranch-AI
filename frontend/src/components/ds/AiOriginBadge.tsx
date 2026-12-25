import type { ReactNode } from "react";
import { BadgeBase } from "@/components/ds/BadgeBase";

export type AiOrigin = "draft" | "assisted";

const DOTS: Record<AiOrigin, string> = {
  draft: "bg-ink-muted",
  assisted: "bg-accent motion-safe:animate-pulse",
};

export interface AiOriginBadgeProps {
  type: AiOrigin;
  children: ReactNode;
  className?: string;
}

export function AiOriginBadge({ type, children, className }: AiOriginBadgeProps) {
  return (
    <BadgeBase toneClassName="bg-surface-muted text-ink-secondary" dotClassName={DOTS[type]} className={className}>
      {children}
    </BadgeBase>
  );
}
