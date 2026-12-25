import { Fragment, type ReactNode } from "react";
import { ChevronDown, ChevronRight, ChevronUp, Flag, type LucideIcon } from "lucide-react";
import { cx, FOCUS_RING } from "@/components/ds";

export function Card({
  children,
  className,
  as: Tag = "section",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "aside";
  "aria-labelledby"?: string;
  "aria-label"?: string;
  "data-testid"?: string;
}) {
  return (
    <Tag {...rest} className={cx("flex min-w-0 flex-col rounded-eb-xl bg-surface p-5 shadow-eb-card", className)}>
      {children}
    </Tag>
  );
}

export function CardTitle({ children, id, className }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <h2 id={id} className={cx("text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink", className)}>
      {children}
    </h2>
  );
}

export function CaseCover({ badge, icon: Icon, strokeWidth }: { badge: string; icon: LucideIcon; strokeWidth: number }) {
  return (
    <div className="flex items-center gap-3 rounded-eb-lg bg-primary-subtle px-3.5 py-2.5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-eb-md bg-primary text-ink-inverse">
        <Icon aria-hidden="true" size={20} absoluteStrokeWidth strokeWidth={strokeWidth} />
      </span>
      <span className="rounded-full bg-surface px-2.5 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-primary shadow-xs">
        {badge}
      </span>
    </div>
  );
}

export function TagRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}

export interface InfoItem {
  label: ReactNode;
  value: ReactNode;
}

export function InfoPanel({
  rows,
  tone = "canvas",
  className,
}: {
  rows: Array<InfoItem | [InfoItem, InfoItem]>;
  tone?: "selected" | "canvas";
  className?: string;
}) {
  const divider = tone === "selected" ? "bg-canvas" : "bg-line-soft";
  return (
    <div className={cx("flex flex-col gap-3.5 rounded-eb-lg p-4", tone === "selected" ? "bg-selected" : "bg-canvas", className)}>
      {rows.map((row, index) => (
        <Fragment key={index}>
          {index > 0 && <div aria-hidden="true" className={cx("h-px shrink-0", divider)} />}
          {Array.isArray(row) ? (
            <div className="flex gap-4">
              <InfoCell item={row[0]} className="flex-1" />
              <div aria-hidden="true" className={cx("w-px shrink-0 self-stretch", divider)} />
              <InfoCell item={row[1]} className="flex-1" />
            </div>
          ) : (
            <InfoCell item={row} />
          )}
        </Fragment>
      ))}
    </div>
  );
}

function InfoCell({ item, className }: { item: InfoItem; className?: string }) {
  return (
    <dl className={cx("flex min-w-0 flex-col gap-2 text-[14px] leading-5", className)}>
      <dt className="text-ink-secondary">{item.label}</dt>
      <dd className="break-words text-pretty text-ink">{item.value}</dd>
    </dl>
  );
}

export function TextPanel({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-eb-lg bg-canvas p-4 text-[14px] leading-6">
      <h3 className="text-[13px] leading-5 font-medium text-ink">{title}</h3>
      <div className="max-w-[72ch] whitespace-pre-line text-ink-secondary">{children}</div>
    </div>
  );
}

export function SectionPill({
  icon: Icon,
  strokeWidth,
  children,
  muted = false,
}: {
  icon: LucideIcon;
  strokeWidth: number;
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <span
      className={cx(
        "inline-flex max-w-full items-center gap-1.5 rounded-2xl px-[9px] py-[3px] text-[12px] leading-4",
        muted ? "bg-canvas text-ink-secondary" : "bg-selected text-link",
      )}
    >
      <Icon aria-hidden="true" size={10} absoluteStrokeWidth strokeWidth={strokeWidth} />
      {children}
    </span>
  );
}

export function AccordionSection({
  title,
  meta,
  actions,
  expanded,
  onToggle,
  children,
  toggleLabel,
}: {
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  expanded: boolean;
  onToggle?: () => void;
  children?: ReactNode;
  toggleLabel: string;
}) {
  const chevron = expanded ? (
    <ChevronUp aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.5} className="text-ink" />
  ) : (
    <ChevronDown aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.7} className="text-control-icon" />
  );
  const toggle = onToggle ? (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-label={toggleLabel}
      className={cx("inline-flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-sm", FOCUS_RING)}
    >
      {chevron}
    </button>
  ) : null;

  if (!expanded) {
    return (
      <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 rounded-eb-lg border border-selected px-4 py-2">
        <h3 className="min-w-0 flex-[1_1_12rem] text-balance break-words text-[16px] leading-6 font-normal text-ink">{title}</h3>
        {meta}
        {actions}
        {toggle}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4 rounded-eb-lg border border-selected bg-canvas p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className="min-w-0 flex-[1_1_12rem] text-balance break-words text-[16px] leading-6 font-normal text-ink">{title}</h3>
        {meta}
        {actions}
        {toggle}
      </div>
      {children}
    </div>
  );
}

export function SubPanel({ title, children, className }: { title: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cx("flex min-w-0 flex-col rounded-eb-md bg-surface p-2", className)}>
      <div className="flex h-[35px] shrink-0 items-center pl-3 text-[12px] leading-4 font-medium text-ink-secondary">{title}</div>
      <div aria-hidden="true" className="h-px shrink-0 bg-line-soft" />
      {children}
    </div>
  );
}

export function LessonRow({
  icon: Icon,
  strokeWidth,
  title,
  meta,
  active,
  activeTone = "canvas",
  className,
}: {
  icon: LucideIcon;
  strokeWidth: number;
  title: ReactNode;
  meta?: ReactNode;
  active?: boolean;
  activeTone?: "canvas" | "selected";
  className?: string;
}) {
  return (
    <span
      className={cx(
        "flex min-h-11 w-full items-center gap-3 rounded-eb-md border px-3 py-2.5 text-left",
        active ? cx("border-selected", activeTone === "selected" ? "bg-selected" : "bg-canvas") : "border-transparent",
        className,
      )}
    >
      <Icon aria-hidden="true" size={12} absoluteStrokeWidth strokeWidth={strokeWidth} className="shrink-0 text-link" />
      <span className="min-w-0 flex-1 text-[12px] leading-4 text-ink">{title}</span>
      {meta && <span className="shrink-0 text-[12px] leading-[14px] text-ink-secondary">{meta}</span>}
    </span>
  );
}

export function ListRow({
  tile,
  title,
  subtitle,
  trailing,
}: {
  tile: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-eb-lg bg-canvas px-3.5 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-eb-md bg-selected text-link">{tile}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[14px] leading-5 font-medium text-ink">{title}</span>
        {subtitle && <span className="text-[12px] leading-4 text-ink-secondary">{subtitle}</span>}
      </span>
      {trailing}
    </div>
  );
}

export function JourneyPath({
  number,
  steps,
  outcome,
  note,
  status,
  statusTone,
  inProgress = false,
  label,
}: {
  number: number;
  steps: string[];
  outcome?: string;
  note?: string;
  status: string;
  statusTone: "success" | "info";
  inProgress?: boolean;
  label: string;
}) {
  return (
    <div aria-label={label} role="group" className="flex flex-wrap items-center gap-2 rounded-eb-lg bg-canvas p-3">
      <span
        className={cx(
          "flex size-8 shrink-0 items-center justify-center rounded-eb-md text-[12px] leading-4 font-medium tabular-nums",
          inProgress ? "bg-selected text-link" : "bg-primary text-ink-inverse",
        )}
      >
        {number}
      </span>
      {steps.map((text, index) => (
        <Fragment key={index}>
          {index > 0 && <ChevronRight aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={1.333} className="shrink-0 text-ink-secondary" />}
          <span className="flex min-w-0 items-center gap-1.5 rounded-eb-sm bg-surface py-[5px] pr-2.5 pl-1.5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded bg-selected text-[12px] leading-4 font-medium tabular-nums text-link">
              {index + 1}
            </span>
            <span className="min-w-0 truncate text-[14px] leading-5 text-ink">{text}</span>
          </span>
        </Fragment>
      ))}
      {outcome !== undefined && (
        <>
          {steps.length > 0 && (
            <ChevronRight aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={1.333} className="shrink-0 text-ink-secondary" />
          )}
          <span className="flex min-w-0 items-center gap-1.5 rounded-eb-sm bg-selected py-[5px] pr-2.5 pl-2">
            <Flag aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={1.943} className="shrink-0 text-link" />
            <span className="min-w-0 truncate text-[14px] leading-5 font-medium text-link">{outcome}</span>
          </span>
        </>
      )}
      {note && <span className="text-[12px] leading-4 text-ink-secondary">{note}</span>}
      <span className="min-w-6 flex-1" />
      <span className={cx("text-[12px] leading-4 font-medium", statusTone === "success" ? "text-success-text" : "text-link")}>
        {status}
      </span>
    </div>
  );
}

export function ActionBar({ start, note, end }: { start: ReactNode; note?: ReactNode; end?: ReactNode }) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card">
      <div className="flex shrink-0 items-center gap-2">{start}</div>
      {note && <p className="min-w-0 text-center text-[12px] leading-4 text-ink-secondary">{note}</p>}
      <div className="flex shrink-0 items-center gap-2">{end}</div>
    </div>
  );
}

export function KeyValueList({ rows }: { rows: Array<{ label: ReactNode; value: ReactNode }> }) {
  return (
    <ul className="flex flex-col divide-y divide-line-soft">
      {rows.map((row, index) => (
        <li key={index} className="py-2.5 first:pt-0 last:pb-0 text-[14px] leading-5">
          <span className="text-ink-secondary">{row.label}: </span>
          <span className="text-ink">{row.value}</span>
        </li>
      ))}
    </ul>
  );
}
