import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { FOCUS_RING, SectionHeading, cx } from "@/components/ds";

/*
 * Shared layout primitives for the 3-step AI Studio Case Composer.
 */

/** White card radius 18, padding 20, column gap `gap`. */
export function StudioCard({ title, gap = "gap-5", children, className }: { title: ReactNode; gap?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cx("flex flex-col rounded-eb-xl bg-surface p-5 shadow-eb-card", gap, className)}>
      <SectionHeading title={title} />
      {children}
    </section>
  );
}

export type StepState = "done" | "current" | "upcoming";

/**
 * Step row with optional interactive step selection for completed or reachable steps.
 */
export function StepRow({
  index,
  state,
  onSelect,
  children,
}: {
  index: number;
  state: StepState | "plain";
  onSelect?: () => void;
  children: ReactNode;
}) {
  const tile =
    state === "current" ? "bg-primary text-ink-inverse" : state === "upcoming" ? "bg-surface text-ink-secondary" : "bg-selected text-link";

  const content = (
    <>
      <span
        aria-hidden="true"
        className={cx(
          "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] leading-4 font-medium transition-colors",
          tile,
        )}
      >
        {state === "done" ? <Check size={14} absoluteStrokeWidth strokeWidth={2.09} /> : index}
      </span>
      <span
        className={cx(
          "min-w-0 flex-1 text-left text-[14px] leading-5",
          state === "current" ? "font-medium text-link" : state === "plain" ? "text-ink" : "text-ink-secondary",
        )}
      >
        {children}
      </span>
    </>
  );

  if (onSelect && state !== "current") {
    return (
      <li>
        <button
          type="button"
          onClick={onSelect}
          className={cx(
            "flex w-full cursor-pointer items-center gap-3 rounded-eb-lg bg-canvas px-3.5 py-3 text-left transition-[background-color,transform] duration-150 hover:bg-surface-hover active:scale-[0.99] motion-reduce:active:scale-100",
            FOCUS_RING,
          )}
        >
          {content}
        </button>
      </li>
    );
  }

  return (
    <li
      aria-current={state === "current" ? "step" : undefined}
      className={cx("flex items-center gap-3 rounded-eb-lg px-3.5 py-3", state === "current" ? "bg-selected" : "bg-canvas")}
    >
      {content}
    </li>
  );
}

/** Label/value row of configuration summary cards. */
export function ConfigRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-[120px] shrink-0 text-[12px] leading-4 text-ink-secondary">{label}</dt>
      <dd className="min-w-0 flex-1 text-[14px] leading-5 font-medium break-words text-ink">{children}</dd>
    </div>
  );
}

/**
 * Wizard footer action bar with tactile specular primary button and quiet bordered secondary button.
 */
export function WizardActions({
  status,
  secondaryLabel,
  onSecondary,
  primaryLabel,
  onPrimary,
  primaryDisabled,
}: {
  status: ReactNode;
  secondaryLabel: ReactNode;
  onSecondary: () => void;
  primaryLabel: ReactNode;
  onPrimary: () => void;
  primaryDisabled?: boolean;
}) {
  const base = cx(
    "inline-flex h-11 items-center justify-center rounded-eb-md px-4 text-[14px] leading-5 font-medium whitespace-nowrap transition-[background-color,box-shadow,transform] duration-150 select-none",
    FOCUS_RING,
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-eb-xl bg-surface p-5 shadow-eb-card">
      <p className="text-[14px] leading-5 text-ink-secondary">{status}</p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onSecondary}
          className={cx(
            base,
            "cursor-pointer border border-line-strong bg-surface text-ink hover:bg-canvas active:scale-[0.985] motion-reduce:active:scale-100",
          )}
        >
          {secondaryLabel}
        </button>
        <button
          type="button"
          onClick={onPrimary}
          disabled={primaryDisabled}
          className={cx(
            base,
            primaryDisabled
              ? "cursor-not-allowed bg-primary-disabled text-ink-inverse"
              : "cursor-pointer bg-primary text-ink-inverse shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_3px_rgb(27_50_83/0.2)] hover:bg-primary-hover active:bg-primary-active active:scale-[0.985] motion-reduce:active:scale-100",
          )}
        >
          {primaryLabel}
        </button>
      </div>
    </div>
  );
}
