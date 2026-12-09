import { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Compass,
  GitBranch,
  ShieldCheck,
  GraduationCap,
  ArrowRight,
} from "lucide-react";
import {
  FOCUS_RING,
  PublicButton,
  SPRING_PILL,
  cleanOptionContent,
  cx,
  publicButtonClassName,
} from "@/components/ds";
import { PATHS, ROLE_HOME } from "@/routes/paths";
import { useAuthStore } from "@/stores/authStore";
import { DISPLAY_FONT, LANDING_ANCHORS } from "@/pages/landing/landingConstants";
import { usePrefersReducedMotion } from "@/pages/landing/usePrefersReducedMotion";

export function HeroSection() {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuthStore();
  const authenticatedHome =
    isAuthenticated && user
      ? user.role === "LECTURER" &&
        (user.lecturerVerificationStatus === "PENDING" ||
          user.lecturerVerificationStatus === "REJECTED")
        ? PATHS.LECTURER.PENDING_VERIFICATION
        : ROLE_HOME[user.role]
      : null;

  return (
    <section className="relative w-full overflow-hidden pt-8 pb-16 transition-colors duration-300 sm:pt-12 sm:pb-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-24 left-1/4 h-[460px] w-[560px] rounded-full bg-accent/[0.08] blur-3xl" />
        <div className="absolute top-1/3 right-1/6 h-[420px] w-[520px] rounded-full bg-primary/[0.07] blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(rgb(42_78_127/0.028)_1px,transparent_1px),linear-gradient(90deg,rgb(42_78_127/0.028)_1px,transparent_1px)] [background-size:64px_64px]" />
      </div>

      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-10 px-4 sm:px-8 lg:px-12 xl:flex-row xl:gap-12">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-5 sm:gap-6">
          <div className="inline-flex max-w-full items-center gap-2 self-start rounded-full border border-primary/18 bg-surface/90 px-3.5 py-1.5 text-[12px] font-medium text-primary shadow-xs backdrop-blur-sm sm:text-[13px]">
            <GraduationCap className="h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0">{t("g1.landing.hero.category")}</span>
          </div>

          <h1
            className={cx(
              "text-[30px] leading-[1.18] font-semibold tracking-[-0.026em] text-ink sm:text-[44px] lg:text-[48px]",
              DISPLAY_FONT,
            )}
          >
            {t("g1.landing.hero.title")}
          </h1>

          <p className="max-w-[560px] text-[15px] leading-7 font-normal text-ink-secondary sm:text-[16px]">
            {t("g1.landing.hero.lead")}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1 sm:gap-4 sm:pt-2">
            <PublicButton
              variant="primary"
              size="md"
              to={authenticatedHome ?? PATHS.AUTH.REGISTER}
              className="shadow-[0_8px_20px_-6px_rgb(42_78_127/0.32)]"
            >
              <span className="flex items-center gap-2">
                <span>{t(authenticatedHome ? "states.forbidden.home" : "g1.landing.hero.register")}</span>
                <ArrowRight size={16} />
              </span>
            </PublicButton>
            <a
              href={`#${LANDING_ANCHORS.how}`}
              className={publicButtonClassName("secondary", "md")}
            >
              {t("g1.landing.hero.howItWorks")}
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-line/90 pt-4 text-[13px] text-ink-secondary">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
              <span>{t("g1.landing.hero.badges.grounded")}</span>
            </div>
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 shrink-0 text-accent" />
              <span>{t("g1.landing.hero.badges.pedagogical")}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span>{t("g1.landing.hero.badges.approved")}</span>
            </div>
          </div>
        </div>

        <div className="relative w-full max-w-[620px] shrink-0 xl:w-[620px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-3 rounded-[28px] bg-gradient-to-br from-primary/10 via-accent/12 to-primary/8 blur-2xl"
          />
          <StudioMockupWindow />
        </div>
      </div>
    </section>
  );
}

function StudioMockupWindow() {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(() => (reducedMotion ? 3 : 1));
  const [isPaused, setIsPaused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const timerRef = useRef<number | null>(null);

  const k = (key: string) => t(`g1.landing.hero.diagram.${key}`);

  useEffect(() => {
    if (reducedMotion || isPaused || manualPaused) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = window.setInterval(() => {
      setPhase((p) => ((p + 1) % 4) as 0 | 1 | 2 | 3);
    }, 4200);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [reducedMotion, isPaused, manualPaused]);

  const previewOptions = [
    { letter: "A", text: cleanOptionContent(k("optionAText"), "A"), chosen: false },
    { letter: "B", text: cleanOptionContent(k("optionBText"), "B"), chosen: true },
    { letter: "C", text: cleanOptionContent(k("optionCText"), "C"), chosen: false },
  ];

  return (
    <figure
      aria-label={k("ariaLabel")}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative flex w-full max-w-[620px] flex-col overflow-hidden rounded-[20px] bg-surface/98 text-ink shadow-eb-studio transition-colors duration-300 min-[680px]:rounded-[24px]"
    >
      <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas/85 px-3.5 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
            <span className="inline-block size-2.5 rounded-full bg-primary/22" />
            <span className="inline-block size-2.5 rounded-full bg-primary/36" />
            <span className="inline-block size-2.5 rounded-full bg-accent/55" />
          </div>
          <span className="ml-1 flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold text-primary sm:ml-2">
            <GitBranch size={13} className="shrink-0 text-accent" />
            <span className="truncate">{t("g1.brand")}</span>
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-primary/15 bg-surface px-2.5 py-1 text-[12px] font-medium text-primary shadow-2xs">
          <span className="size-2 rounded-full bg-accent" />
          <span>{t("g1.landing.modes.branching.title")}</span>
        </div>
      </div>

      <div className="relative flex flex-col gap-3.5 bg-[linear-gradient(180deg,var(--color-surface-soft)_0%,#FFFFFF_100%)] p-4 sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(42_78_127/0.09)_1px,transparent_1px)] [background-size:18px_18px]"
        />

        <div
          className={cx(
            "relative z-10 flex flex-col gap-1.5 rounded-[14px] border p-3.5 transition-all duration-300",
            phase === 0
              ? "border-primary/45 bg-surface shadow-[0_6px_18px_-6px_rgb(42_78_127/0.16)]"
              : "border-line bg-surface/95 shadow-2xs",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-primary">
              <span className="size-2 shrink-0 rounded-full bg-accent" />
              <span>{k("situationLabel")}</span>
              <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                {k("decisionPoint1")}
              </span>
            </span>
          </div>
          <p className="text-[13.5px] leading-5 font-medium text-ink">{k("situation")}</p>
        </div>

        <div className="relative z-10 flex flex-col gap-2">
          {previewOptions.map((opt) => {
            const isChosen = opt.chosen && phase >= 1;
            return (
              <div
                key={opt.letter}
                className={cx(
                  "flex items-center gap-3 rounded-eb-lg border px-3 py-2.5 transition-all duration-300",
                  isChosen
                    ? "border-primary bg-selected shadow-[inset_0_0_0_1px_var(--color-primary)]"
                    : "border-line bg-surface/90",
                )}
              >
                <span
                  className={cx(
                    "flex size-7 shrink-0 items-center justify-center rounded-eb-md text-[12.5px] leading-4 font-semibold transition-colors duration-300",
                    isChosen ? "bg-primary text-ink-inverse" : "bg-canvas text-ink-secondary",
                  )}
                >
                  {opt.letter}
                </span>
                <p
                  className={cx(
                    "min-w-0 flex-1 text-[13px] leading-[19px] font-medium whitespace-normal break-words transition-colors duration-300",
                    isChosen ? "text-ink" : "text-ink-secondary",
                  )}
                >
                  {opt.text}
                </p>
                <span
                  aria-hidden="true"
                  className={cx(
                    "inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-ink-inverse transition-opacity duration-300",
                    isChosen ? "opacity-100" : "opacity-0",
                  )}
                >
                  <Check size={12} strokeWidth={2.4} />
                </span>
              </div>
            );
          })}
        </div>

        <div className="relative z-10 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div
            className={cx(
              "flex flex-col gap-1 rounded-[14px] border p-3 transition-all duration-300",
              phase >= 2
                ? "border-accent/40 bg-mode-review-bg/75"
                : "border-line bg-surface/75 opacity-65",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] leading-4 font-semibold text-primary">
                <Compass size={13} className="shrink-0 text-accent" />
                <span>{k("consequenceLabel")}</span>
              </span>
              <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-primary">
                {k("journeyReview")}
              </span>
            </div>
            <p className="text-[12.5px] leading-[18px] text-ink-secondary">{k("consequence")}</p>
          </div>

          <div
            className={cx(
              "flex flex-col gap-1 rounded-[14px] border p-3 transition-all duration-300",
              phase >= 3
                ? "border-primary/35 bg-selected/65"
                : "border-line bg-surface/75 opacity-65",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] leading-4 font-semibold text-primary">
                <CheckCircle2 size={13} className="shrink-0 text-primary" />
                <span>{k("attempt2Title")}</span>
              </span>
              <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-primary">
                {k("retrospective")}
              </span>
            </div>
            <p className="text-[12.5px] leading-[18px] text-ink-secondary">{k("attempt2Text")}</p>
          </div>
        </div>
      </div>

      <figcaption className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas/85 px-4 py-2 text-[12px] text-ink-secondary sm:px-5">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="size-2 shrink-0 rounded-full bg-primary" />
          <span className="min-w-0 break-words">{k("caption")}</span>
        </span>
        <div className="flex shrink-0 items-center gap-2.5">
          <div
            role="group"
            aria-label={k("ariaLabel")}
            className="inline-flex items-center gap-0.5 rounded-full border border-line bg-surface p-0.5"
          >
            {([0, 1, 2, 3] as const).map((p) => {
              const active = phase === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={active}
                  aria-label={t("g1.landing.hero.diagram.phaseProgress", { current: p + 1, total: 4 })}
                  onClick={() => {
                    setPhase(p);
                    setManualPaused(true);
                  }}
                  className={cx(
                    "relative inline-flex size-6 cursor-pointer items-center justify-center rounded-full text-[11.5px] leading-4 font-semibold tabular-nums transition-colors",
                    active ? "text-ink-inverse" : "text-ink-secondary hover:text-ink",
                    FOCUS_RING,
                  )}
                >
                  {active && (
                    <motion.span
                      aria-hidden="true"
                      layoutId={reducedMotion ? undefined : "hero-studio-phase-pill"}
                      transition={SPRING_PILL}
                      className="pointer-events-none absolute inset-0 rounded-full bg-primary shadow-2xs"
                    />
                  )}
                  <span className="relative z-10">{p + 1}</span>
                </button>
              );
            })}
          </div>
          <span className="hidden min-w-slot-counter text-right text-[12px] whitespace-nowrap tabular-nums text-ink-secondary sm:inline">
            {t("g1.landing.hero.diagram.phaseProgress", { current: phase + 1, total: 4 })}
          </span>
        </div>
      </figcaption>
    </figure>
  );
}
