import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Check, CircleCheck, CloudUpload, Compass, FileText, GitBranch, MessageSquare, SquarePen, type LucideIcon } from "lucide-react";
import { cleanOptionContent, cx, FOCUS_RING, optionLetterAt } from "@/components/ds";
import { SectionTitle } from "@/pages/landing/landingShared";
import { LANDING_ANCHORS } from "@/pages/landing/landingConstants";

type StepState = "done" | "active" | "next";

interface StepCopy {
  title: string;
  actor: string;
  desc: string;
  status: string;
}

const STEP_ICONS: { icon: LucideIcon; stroke: number }[] = [
  { icon: CloudUpload, stroke: 1.09 },
  { icon: GitBranch, stroke: 1.5 },
  { icon: CircleCheck, stroke: 0.85 },
  { icon: Compass, stroke: 1.36 },
  { icon: MessageSquare, stroke: 1.36 },
];

export function HowItWorksSection() {
  const { t } = useTranslation();
  const steps = t("g1.landing.how.steps", { returnObjects: true }) as StepCopy[];
  const [current, setCurrent] = useState(0);
  const stateOf = (i: number): StepState => (i < current ? "done" : i === current ? "active" : "next");

  return (
    <section
      id={LANDING_ANCHORS.how}
      className="@container/how relative w-full scroll-mt-[72px] bg-gradient-to-b from-landing-band/35 via-landing-band/70 to-landing-band/35 py-16 sm:py-24"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-8 px-4 @min-[640px]/how:px-8 @min-[1024px]/how:px-12">
        <div className="flex flex-col items-center gap-2 text-center">
          <SectionTitle className="@max-[640px]/how:text-[28px] @max-[640px]/how:leading-[36px]">{t("g1.landing.how.title")}</SectionTitle>
          <p className="text-[15px] leading-6 font-normal text-ink-secondary">{t("g1.landing.how.subtitle")}</p>
        </div>

        <ol aria-label={t("g1.landing.how.stepsLabel")} className="grid w-full grid-cols-1 items-stretch gap-4 @min-[640px]/how:grid-cols-2 @min-[1024px]/how:grid-cols-3 @min-[1280px]/how:flex @min-[1280px]/how:gap-0">
          {steps.map((step, i) => (
            <li key={i} className="flex min-w-0 flex-1">
              {i > 0 && (
                <span className="hidden items-center @min-[1280px]/how:flex">
                  <StepConnector state={i <= current ? "done" : i - 1 === current ? "active" : "next"} />
                </span>
              )}
              <StepCard
                index={i}
                step={step}
                state={stateOf(i)}
                onSelect={() => setCurrent(i)}
              />
            </li>
          ))}
        </ol>

        <p role="status" className="text-center text-[14px] leading-5 text-ink-secondary">
          {steps[current].status}
        </p>
      </div>
    </section>
  );
}

function StepConnector({ state }: { state: StepState }) {
  return (
    <span aria-hidden="true" className="flex w-[30px] shrink-0 px-1 pt-[41px]">
      <svg width="22" height="6" viewBox="0 0 22 6" className="overflow-visible">
        <line
          x1="1"
          y1="3"
          x2="21"
          y2="3"
          strokeWidth="2.5"
          strokeLinecap="round"
          stroke={
            state === "done"
              ? "var(--color-primary)"
              : state === "active"
              ? "var(--color-accent)"
              : "var(--color-line-strong)"
          }
          strokeDasharray={state === "done" ? undefined : "4 4"}
        />
        {state === "active" && (
          <circle cx="11" cy="3" r="3" fill="var(--color-accent)" className="motion-safe:animate-pulse" />
        )}
      </svg>
    </span>
  );
}

function StepCard({
  index,
  step,
  state,
  onSelect,
}: {
  index: number;
  step: StepCopy;
  state: StepState;
  onSelect: () => void;
}) {
  const { t } = useTranslation();
  const { icon: Icon, stroke } = STEP_ICONS[index];
  const active = state === "active";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? "step" : undefined}
      aria-label={t("g1.landing.how.goToStep", { n: index + 1, title: step.title })}
      className={cx(
        "relative flex min-w-0 flex-1 cursor-pointer flex-col gap-3 rounded-[20px] bg-surface p-5 text-left transition-all duration-300 overflow-hidden",
        active
          ? "border-2 border-primary/70 shadow-[0_12px_28px_-6px_rgba(42,78,127,0.16)] @min-[1280px]/how:scale-[1.015] z-10"
          : "border border-line hover:border-line-strong hover:shadow-eb-hover",
        state === "next" && "opacity-75 hover:opacity-100",
        FOCUS_RING,
      )}
    >
      <span className="flex w-full items-center justify-between">
        <span
          className={cx(
            "flex size-11 items-center justify-center rounded-eb-lg transition-colors",
            active ? "bg-primary-subtle text-primary" : "bg-canvas text-ink-muted",
          )}
        >
          <Icon aria-hidden="true" size={22} absoluteStrokeWidth strokeWidth={stroke} />
        </span>
        <span
          className={cx(
            "flex size-[30px] items-center justify-center rounded-full text-[12px] leading-4 font-medium transition-colors",
            state === "next"
              ? "bg-canvas text-ink-muted"
              : active
              ? "bg-accent text-white shadow-sm"
              : "bg-primary text-ink-inverse",
          )}
        >
          {state === "done" ? <Check aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={2.09} /> : index + 1}
        </span>
      </span>

      <span className={cx("text-[14px] leading-5 font-medium transition-colors", active ? "text-primary" : "text-ink")}>
        {step.title}
      </span>
      <span className="self-start rounded-full bg-canvas px-2 py-[3px] text-[12px] leading-4 text-ink-secondary">
        {step.actor}
      </span>
      <span className="text-[12.5px] leading-[18px] text-ink-secondary">{step.desc}</span>

      <span className={cx("mt-auto flex w-full flex-col gap-1.5 rounded-eb-lg p-2.5 transition-colors", active ? "bg-primary-subtle/80" : "bg-canvas")}>
        <StepDemo index={index} state={state} />
      </span>
    </button>
  );
}

/** The "Mini demo" content of each card, with live dynamic states matching pedagogical progression. */
function StepDemo({ index, state }: { index: number; state: StepState }) {
  const { t } = useTranslation();
  const d = (key: string) => t(`g1.landing.how.demo.${key}`);
  const list = (key: string) => t(`g1.landing.how.demo.${key}`, { returnObjects: true }) as string[];

  const isDone = state === "done";
  const isActive = state === "active";
  const isDoneOrActive = isDone || isActive;

  if (index === 0) {
    return (
      <>
        {list("files").map((file) => (
          <span
            key={file}
            className={cx(
              "flex items-center gap-1.5 rounded-eb-md bg-surface px-2 py-[5px] transition-all",
              isActive && "shadow-xs",
            )}
          >
            <FileText aria-hidden="true" size={12} absoluteStrokeWidth strokeWidth={1.7} className="shrink-0 text-ink-muted" />
            <span className="min-w-0 flex-1 text-[12px] leading-4 text-ink truncate">{file}</span>
            <Check
              aria-hidden="true"
              size={12}
              absoluteStrokeWidth
              strokeWidth={2.09}
              className={cx("shrink-0", isDone ? "text-primary" : isActive ? "text-accent motion-safe:animate-pulse" : "text-ink-muted")}
            />
          </span>
        ))}
      </>
    );
  }
  if (index === 1) {
    return (
      <>
        <span className="flex w-full flex-wrap items-center justify-between gap-1 text-[11px] leading-4">
          <span className="min-w-0 text-ink-secondary">
            {isDone ? d("draftGenerated") : d("generating")}
          </span>
          <span className="shrink-0 rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-primary">
            AI Draft
          </span>
        </span>
        <span className="block h-1.5 w-full overflow-hidden rounded-[3px] bg-surface">
          <span
            className={cx(
              "block h-full rounded-[3px] bg-primary transition-all duration-700",
              isDoneOrActive ? "w-full" : "w-0",
            )}
          />
        </span>
        <span className="flex flex-wrap gap-1 pt-0.5">
          {list("nodes").map((node) => (
            <Pill key={node} className={cx("bg-surface text-[12px]", isDoneOrActive && "border border-primary-subtle font-medium")}>
              {node}
            </Pill>
          ))}
        </span>
      </>
    );
  }
  if (index === 2) {
    return (
      <span className="flex flex-col gap-1.5 rounded-eb-md bg-surface px-2.5 py-2 shadow-xs transition-colors">
        <span className="flex items-center gap-1.5 text-[12px] leading-4 font-medium whitespace-nowrap text-ink">
          <CircleCheck size={13} className={cx("shrink-0", isDoneOrActive ? "text-primary" : "text-ink-muted")} />
          <span className="truncate">{d("reviewed")}</span>
        </span>
        <span
          className={cx(
            "inline-flex self-start items-center rounded-full px-2.5 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap transition-colors",
            isDoneOrActive ? "bg-selected text-primary" : "bg-surface-muted text-ink-secondary",
          )}
        >
          {isDone ? d("publishedForClass") : d("done")}
        </span>
      </span>
    );
  }
  if (index === 3) {
    return (
      <>
        {list("options").map((option, i) => {
          const chosen = i === 1;
          const letter = optionLetterAt(i);
          return (
            <span
              key={option}
              className={cx(
                "flex items-center gap-2 rounded-eb-md border px-2 py-1.5 transition-all",
                chosen
                  ? "border-primary bg-selected shadow-2xs"
                  : "border-line bg-surface/85",
              )}
            >
              <span
                className={cx(
                  "flex size-5 shrink-0 items-center justify-center rounded-[5px] text-[11px] leading-4 font-semibold",
                  chosen ? "bg-primary text-ink-inverse" : "bg-canvas text-ink-secondary",
                )}
              >
                {letter}
              </span>
              <span className={cx("min-w-0 flex-1 text-[12px] leading-4 whitespace-normal break-words", chosen ? "font-medium text-ink" : "text-ink-secondary")}>
                {cleanOptionContent(option, letter)}
              </span>
            </span>
          );
        })}
      </>
    );
  }
  return (
    <>
      <span className="flex flex-col gap-0.5 rounded-[10px] bg-surface px-2.5 py-2 shadow-xs border border-line-soft">
        <span className="text-[12px] leading-4 font-semibold text-primary">{d("lecturer")}</span>
        <span className="text-[12px] leading-4 text-ink italic">{d("feedback")}</span>
      </span>
      <span className="flex items-center gap-1.5 rounded-[10px] bg-surface px-2.5 py-1.5 border border-line-soft">
        <SquarePen aria-hidden="true" size={12} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 text-[12px] leading-4 font-medium text-accent">{d("reflection")}</span>
      </span>
    </>
  );
}

function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("rounded-full px-2 py-[3px] text-[12px] leading-4 text-ink-secondary", className)}>{children}</span>;
}
