import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CircleAlert, Info, ShieldAlert, type LucideIcon } from "lucide-react";
import { BadgeBase } from "@/components/ds/BadgeBase";
import { cx } from "@/components/ds/shared";

/**
 * Ad-hoc status / level / difficulty pills drawn by hand on page EduBranch AI – Screens (not instances of the
 * page-02 badge sets). Measured on 02.1, 02.4, 03.1, 04.1, 04.2, 05.3, 05.8, 07.3, 09.1, 10.3.
 *
 * Sizes (label Roboto Regular unless `weight="medium"`):
 *  - xs  h20  padding 2/8            12/16  radius 20   (09.1 "Badge")
 *  - sm  h22  padding 3/8 (3/8/3/4 + icon, gap 4)  12/16  radius ≥11 = pill
 *        (02.1 "Badge" CS402 / Đang dạy, 02.4 "Difficulty badge", 05.8 "Status badge")
 *        weight medium → padding 3/10 (04.2 / 05.3 "Badge")
 *  - md  h26  padding 5/8, gap 5     12/16  radius 99   (03.1 / 07.3 "Status badge", 03.1 "AI badge")
 *  - lg  h26  padding 3/8/3/4, gap 4 14/20  radius 12   (04.1 / 10.3 "Status badge" with icon)
 * Icon: 14x14 Lucide, stroke as measured (clock 1.51, circle-check 0.85, lock 1.7).
 *
 * Tones (fill / label / default icon):
 *  - neutral        #EEF2F9 / #696A70 / label   (status/draft-*, ai/*)
 *  - info           #DFEDF9 / #2A4E7F / #00A5F5 (bg/selected + text/link, status/reviewed-*)
 *  - success        #E1F7E9 / #007A2D / label   (status/published-*, semantic/success-*)
 *  - success-strong #E1F7E9 / #00B343 / label   (05.2–05.6 "Status": status/published-dot text)
 *  - warning        #FFF1DE / #9A5700 / #F58A00 (status/approved-*, semantic/warning-*)
 *  - error          #FFE5E5 / #D11F1F / label   (semantic/error-*)
 */
export type StatusPillTone = "neutral" | "info" | "success" | "success-strong" | "warning" | "error";
export type StatusPillSize = "xs" | "sm" | "md" | "lg";

const TONES: Record<StatusPillTone, { tone: string; icon: string }> = {
  neutral: { tone: "bg-surface-muted text-ink-secondary", icon: "" },
  info: { tone: "bg-selected text-link", icon: "text-accent" },
  success: { tone: "bg-success-bg text-success-text", icon: "" },
  "success-strong": { tone: "bg-success-bg text-success-text", icon: "" },
  warning: { tone: "bg-warning-bg text-warning-text", icon: "text-warning" },
  error: { tone: "bg-error-bg text-danger-hover", icon: "" },
};

function metrics(size: StatusPillSize, hasIcon: boolean, medium: boolean): string {
  const weight = medium ? "font-medium" : "font-normal";
  switch (size) {
    case "xs":
      return cx("gap-1 rounded-full py-0.5 px-2 text-[12px] leading-4", weight);
    case "md":
      return cx("gap-[5px] rounded-full py-[5px] px-2 text-[12px] leading-4", weight);
    case "lg":
      return cx("gap-1 rounded-eb-lg py-[3px] pr-2 text-[14px] leading-5", hasIcon ? "pl-1" : "pl-2", weight);
    case "sm":
    default:
      return cx(
        "gap-1 rounded-full py-[3px] text-[12px] leading-4",
        medium ? "px-2.5" : hasIcon ? "pl-1 pr-2" : "px-2",
        weight,
      );
  }
}

export interface StatusPillProps {
  children: ReactNode;
  tone?: StatusPillTone;
  size?: StatusPillSize;
  /** "medium" = Roboto Medium label with 10px side padding (04.2 / 05.3 "Badge"). */
  weight?: "regular" | "medium";
  icon?: LucideIcon;
  /** Absolute stroke (px) measured on the Figma icon instance. */
  iconStrokeWidth?: number;
  /** Overrides the tone's icon colour (e.g. `text-success` on 05.8). */
  iconClassName?: string;
  className?: string;
}

export function StatusPill({
  children,
  tone = "neutral",
  size = "sm",
  weight = "regular",
  icon,
  iconStrokeWidth = 1.5,
  iconClassName,
  className,
}: StatusPillProps) {
  return (
    <BadgeBase
      toneClassName={TONES[tone].tone}
      metricsClassName={metrics(size, Boolean(icon), weight === "medium")}
      icon={icon}
      iconStrokeWidth={iconStrokeWidth}
      iconClassName={iconClassName ?? TONES[tone].icon}
      className={cx("transition-colors duration-200", className)}
    >
      {children}
    </BadgeBase>
  );
}

export type NoticeTone = "important" | "warning" | "error" | "info" | "success";

const NOTICE_STYLES: Record<
  NoticeTone,
  { container: string; iconColor: string; titleColor: string; bodyColor: string; defaultIcon: LucideIcon }
> = {
  important: {
    container: "border-error-border bg-error-bg/75",
    iconColor: "text-error-text",
    titleColor: "text-error-text",
    bodyColor: "text-ink",
    defaultIcon: ShieldAlert,
  },
  warning: {
    container: "border-warning-border bg-warning-bg/85",
    iconColor: "text-warning",
    titleColor: "text-warning-text",
    bodyColor: "text-warning-text",
    defaultIcon: AlertTriangle,
  },
  error: {
    container: "border-error-border bg-error-bg",
    iconColor: "text-error-text",
    titleColor: "text-error-text",
    bodyColor: "text-error-text",
    defaultIcon: CircleAlert,
  },
  info: {
    container: "border-line bg-surface-soft",
    iconColor: "text-primary",
    titleColor: "text-primary",
    bodyColor: "text-ink-secondary",
    defaultIcon: Info,
  },
  success: {
    container: "border-success-border bg-success-bg/85",
    iconColor: "text-success",
    titleColor: "text-success-text",
    bodyColor: "text-success-text",
    defaultIcon: CheckCircle2,
  },
};

export interface NoticeBannerProps {
  tone: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  icon?: LucideIcon;
  actions?: ReactNode;
  compact?: boolean;
  role?: "alert" | "status" | "note";
  className?: string;
  "data-testid"?: string;
}

export function NoticeBanner({
  tone,
  title,
  children,
  icon,
  actions,
  compact = false,
  role,
  className,
  "data-testid": testId,
}: NoticeBannerProps) {
  const cfg = NOTICE_STYLES[tone];
  const Icon = icon ?? cfg.defaultIcon;
  const resolvedRole = role ?? (tone === "error" ? "alert" : tone === "important" ? "note" : "status");

  let resolvedTitle = title;
  let resolvedBody = children;
  if (resolvedTitle === undefined && typeof children === "string") {
    const match = children.match(/^(Lưu ý quan trọng|Lưu ý|Cảnh báo|Hướng dẫn|Gợi ý|Important notice|Important|Warning|Note)\s*:\s*(.+)$/is);
    if (match) {
      resolvedTitle = match[1];
      resolvedBody = match[2];
    }
  }

  return (
    <div
      role={resolvedRole}
      data-testid={testId}
      className={cx(
        "flex rounded-eb-lg border",
        actions
          ? "flex-col items-stretch gap-3 sm:flex-row sm:items-start sm:justify-between"
          : "items-start justify-between gap-3",
        compact ? "px-3 py-2.5 text-[12.5px] leading-[18px]" : "px-4 py-3 text-[13.5px] leading-5",
        cfg.container,
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <Icon aria-hidden="true" size={compact ? 16 : 18} strokeWidth={1.85} className={cx("mt-0.5 shrink-0", cfg.iconColor)} />
        <div className="min-w-0 flex-1">
          {resolvedTitle && <p className={cx("font-semibold", cfg.titleColor)}>{resolvedTitle}</p>}
          {resolvedBody && <div className={cx(resolvedTitle ? "mt-0.5" : "", cfg.bodyColor)}>{resolvedBody}</div>}
        </div>
      </div>
      {actions && <div className="shrink-0 max-sm:pl-7 sm:self-center">{actions}</div>}
    </div>
  );
}
