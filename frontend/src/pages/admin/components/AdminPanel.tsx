import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { LucideIcon } from "lucide-react";
import { SectionHeading, cx } from "@/components/ds";
import { EmptyState } from "@/components/feedback";

/**
 * Shared white section card of the Admin workspace, aligned with the unified Design System surface ladder.
 */
export interface AdminPanelProps {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  variant?: "dashboard" | "page";
  subtitleTone?: "muted" | "secondary";
  gap?: string;
  className?: string;
  children?: ReactNode;
}

export function AdminPanel({
  title,
  subtitle,
  actions,
  variant = "page",
  gap,
  className,
  children,
}: AdminPanelProps) {
  const titleId = useId();
  const dashboard = variant === "dashboard";
  return (
    <section
      aria-labelledby={titleId}
      className={cx(
        "flex min-w-0 flex-col rounded-eb-xl bg-surface shadow-eb-card",
        dashboard ? "p-6" : "p-5",
        gap ?? (dashboard ? "gap-4" : "gap-5"),
        className,
      )}
    >
      <SectionHeading id={titleId} title={title} subtitle={subtitle} actions={actions} />
      {children}
    </section>
  );
}

/**
 * Empty-data placeholder inside an Admin section card.
 */
export interface AdminNoDataProps {
  icon: LucideIcon;
  title?: ReactNode;
  description?: ReactNode | false;
  className?: string;
}

export function AdminNoData({ icon, title, description, className }: AdminNoDataProps) {
  const { t } = useTranslation();
  return (
    <div className={cx("flex flex-1 items-center justify-center", className)}>
      <EmptyState
        framed={false}
        icon={icon}
        iconStrokeWidth={1.7}
        title={title ?? t("g6.noData.title")}
        description={description === false ? undefined : (description ?? t("g6.noData.description"))}
      />
    </div>
  );
}
