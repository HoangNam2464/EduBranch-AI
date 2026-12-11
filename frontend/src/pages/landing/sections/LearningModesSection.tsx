import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CardTitle, CheckList, SectionTitle } from "@/pages/landing/landingShared";
import { LANDING_ANCHORS } from "@/pages/landing/landingConstants";

/**
 * "Hai chế độ học · #hai-che-do" (499:4734): column gap 48, padding 104.
 *  - Heading (820): H2 + Regular 18/28 #696A70, gap 16
 *  - Modes row gap 64: two columns (gap 20) — 180px white visual (radius 20), H3, Regular 15/24
 *    description, points with Icon/check #00A5F5.
 */
interface ModeCopy {
  title: string;
  desc: string;
  points: string[];
}

export function LearningModesSection() {
  const { t } = useTranslation();
  const branching = t("g1.landing.modes.branching", { returnObjects: true }) as ModeCopy;
  const review = t("g1.landing.modes.review", { returnObjects: true }) as ModeCopy;
  return (
    <section id={LANDING_ANCHORS.modes} className="w-full scroll-mt-[72px] py-16 sm:py-24">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:gap-12 sm:px-8 lg:px-12">
        <div className="flex max-w-3xl flex-col gap-4">
          <SectionTitle className="max-sm:text-[28px] max-sm:leading-[36px]">{t("g1.landing.modes.title")}</SectionTitle>
          <p className="text-[16px] leading-7 font-normal text-ink-secondary sm:text-[18px]">{t("g1.landing.modes.subtitle")}</p>
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          <Mode copy={branching} visual={<DecisionPathVisual />} />
          <Mode copy={review} visual={<SubmissionVisual />} />
        </div>
        <div className="flex flex-col gap-2 rounded-eb-lg bg-surface-soft px-5 py-4">
          <CardTitle>Socratic Challenge</CardTitle>
          <p className="text-[15px] leading-6 text-ink-secondary">{t("g5.review.challengeNote")}</p>
        </div>
      </div>
    </section>
  );
}

function Mode({ copy, visual }: { copy: ModeCopy; visual: ReactNode }) {
  return (
    <article className="flex min-w-0 flex-1 flex-col gap-5 rounded-[24px] bg-surface p-6 shadow-eb-card transition-shadow hover:shadow-eb-hover sm:p-8">
      {visual}
      <div className="flex flex-col gap-2.5">
        <CardTitle>{copy.title}</CardTitle>
        <p className="text-[15px] leading-6 font-normal text-ink-secondary">{copy.desc}</p>
      </div>
      <CheckList items={copy.points} iconClassName="text-accent" className="mt-auto pt-1" />
    </article>
  );
}

/** Branching Study diagram framed inside a flat canvas inset block. */
function DecisionPathVisual() {
  const { t } = useTranslation();
  return (
    <div aria-hidden="true" className="relative flex min-h-[180px] w-full items-center overflow-hidden rounded-[16px] border border-line/70 bg-gradient-to-br from-surface-soft to-landing-band/70 p-4">
      <svg width="520" height="180" viewBox="0 0 520 180" fill="none" className="mx-auto h-full w-full max-w-lg">
        <path d="M 60 90 L 180 90" stroke="var(--color-primary)" strokeWidth="3" strokeLinecap="round" />
        <path d="M 180 90 C 220 90 220 40 260 40" stroke="#B8C6DA" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 6" />
        <path d="M 180 90 L 300 90" stroke="var(--color-primary)" strokeWidth="3" strokeLinecap="round" />
        <path d="M 180 90 C 220 90 220 140 260 140" stroke="#B8C6DA" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 6" />
        <path d="M 300 90 C 340 90 340 50 380 50" stroke="#B8C6DA" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 6" />
        <path d="M 300 90 L 440 90" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" />

        {/* Nodes */}
        <circle cx="60" cy="90" r="12" fill="var(--color-primary)" />
        <circle cx="180" cy="90" r="12" fill="var(--color-primary)" />
        <circle cx="300" cy="90" r="12" fill="var(--color-primary)" />
        <circle cx="440" cy="90" r="14" fill="var(--color-accent)" />
        <circle cx="440" cy="90" r="22" stroke="var(--color-accent)" strokeWidth="2" opacity="0.6" />
        <circle cx="260" cy="40" r="7" fill="#D6DFEC" />
        <circle cx="260" cy="140" r="7" fill="#D6DFEC" />
        <circle cx="380" cy="50" r="7" fill="#D6DFEC" />

        {/* Node labels */}
        <text x="60" y="125" textAnchor="middle" fill="var(--color-ink-secondary)" fontSize="11" fontWeight="500">
          {t("g1.landing.modes.branching.diagram.init")}
        </text>
        <text x="180" y="125" textAnchor="middle" fill="var(--color-ink-secondary)" fontSize="11" fontWeight="500">
          {t("g1.landing.modes.branching.diagram.option1")}
        </text>
        <text x="300" y="125" textAnchor="middle" fill="var(--color-ink-secondary)" fontSize="11" fontWeight="500">
          {t("g1.landing.modes.branching.diagram.option2")}
        </text>
        <text x="440" y="130" textAnchor="middle" fill="var(--color-accent)" fontSize="11" fontWeight="600">
          {t("g1.landing.modes.branching.diagram.outcome")}
        </text>
      </svg>
    </div>
  );
}

/** Review Study submission diagram framed inside a matching flat canvas inset block. */
function SubmissionVisual() {
  const { t } = useTranslation();
  return (
    <div aria-hidden="true" className="flex min-h-[180px] w-full flex-col justify-between gap-3 rounded-[16px] border border-line/70 bg-gradient-to-br from-surface-soft to-landing-band/70 p-4">
      <div className="flex flex-col gap-2.5 rounded-eb-lg bg-surface p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12px] leading-4 font-medium text-ink-secondary">{t("g1.landing.modes.review.answerLabel")}</p>
          <span className="rounded-full border border-primary/20 bg-selected px-2.5 py-0.5 text-[12px] font-medium text-primary">
            {t("g1.landing.modes.review.completed")}
          </span>
        </div>
        <span className="h-2 w-full max-w-[340px] rounded-[4px] bg-line-strong/60" />
        <span className="h-2 w-full max-w-[280px] rounded-[4px] bg-line-strong/60" />
        <span className="h-2 w-full max-w-[200px] rounded-[4px] bg-line-strong/60" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="flex items-center gap-2 text-[12px] leading-4 text-ink-secondary">
          <span className="size-2 shrink-0 rounded-full bg-accent motion-safe:animate-pulse" />
          <span>{t("g1.landing.modes.review.sent")}</span>
        </p>
        <span className="text-[12px] font-medium text-primary">
          {t("g1.landing.modes.review.receiveFeedback")}
        </span>
      </div>
    </div>
  );
}
