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
import { FOCUS_RING, PublicButton, SPRING_PILL, cx, publicButtonClassName } from "@/components/ds";
import { PATHS } from "@/routes/paths";
import { DISPLAY_FONT, LANDING_ANCHORS } from "@/pages/landing/landingConstants";
import { usePrefersReducedMotion } from "@/pages/landing/usePrefersReducedMotion";

/**
 * 00.2 Hero Section — High-Engagement Automated Branching Study Preview.
 * Styled as a modern, high-polish App Studio Mockup Window:
 * - Hands-free cinematic auto-play with Hover-to-Pause controls
 * - Full pedagogical story arc: Situation -> Option B Chosen -> Consequence -> Next Decision & Terminal Outcome on Attempt 2
 * - Smooth Bezier paths and clean layered design system styling
 */
export function HeroSection() {
  const { t } = useTranslation();

  return (
    <section className="relative w-full overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-[#F3F6FD] to-[#F1F5FB] pt-8 pb-16 transition-colors duration-300 sm:pt-10 sm:pb-20">
      {/* Soft Ambient Light behind Hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-200/40 via-blue-100/20 to-transparent blur-3xl -z-10"
      />

      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-10 px-4 sm:px-8 lg:px-12 xl:min-h-[720px] xl:flex-row xl:gap-12">
        {/* Left Column: Hero Copy & Value Props */}
        <div className="flex w-full min-w-0 flex-1 flex-col gap-5 sm:gap-6">
          {/* Category Chip */}
          <div className="inline-flex max-w-full items-center gap-2 self-start rounded-full border border-line bg-surface-muted/95 px-3.5 py-1.5 text-[12px] font-medium text-primary shadow-xs backdrop-blur-sm sm:text-[13px]">
            <GraduationCap className="h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0">{t("g1.landing.hero.category")}</span>
          </div>

          {/* Heading */}
          <h1
            className={cx(
              "text-[30px] leading-[1.18] font-semibold tracking-[-0.026em] text-ink sm:text-[44px] lg:text-[48px]",
              DISPLAY_FONT,
            )}
          >
            {t("g1.landing.hero.title")}
          </h1>

          {/* Subtitle */}
          <p className="max-w-[560px] text-[15px] leading-7 font-normal text-ink-secondary sm:text-[16px]">
            {t("g1.landing.hero.lead")}
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1 sm:gap-4 sm:pt-2">
            <PublicButton variant="primary" size="md" to={PATHS.AUTH.REGISTER}>
              <span className="flex items-center gap-2">
                <span>{t("g1.landing.hero.register")}</span>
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

          {/* Trust Proof Badges */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-line pt-4 text-[13px] text-ink-secondary">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-success" />
              <span>{t("g1.landing.hero.badges.grounded")}</span>
            </div>
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 shrink-0 text-primary" />
              <span>{t("g1.landing.hero.badges.pedagogical")}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span>{t("g1.landing.hero.badges.approved")}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Studio Mockup Window with Branching Case Player Preview */}
        <div className="w-full max-w-[620px] shrink-0 xl:w-[620px]">
          <StudioMockupWindow />
        </div>
      </div>
    </section>
  );
}

/**
 * Modern App Studio Mockup Window displaying the Branching Decision Tree.
 * Styled with macOS-style titlebar, glassmorphic dark-navy canvas,
 * smooth Bezier curves, and interactive phase navigation.
 */
function StudioMockupWindow() {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  // Phase 0: Tình huống; Phase 1: Lựa chọn B; Phase 2: Hệ quả; Phase 3: Kết cục lượt 2
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(() => (reducedMotion ? 3 : 1));
  const [isPaused, setIsPaused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const timerRef = useRef<number | null>(null);

  const k = (key: string) => t(`g1.landing.hero.diagram.${key}`);

  // Automated cinematic loop with pause-on-hover and pause-on-manual-select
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

  return (
    <figure
      aria-label={k("ariaLabel")}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative flex w-full max-w-[620px] flex-col overflow-hidden rounded-[20px] border border-white/20 bg-[#162947] text-white shadow-2xl shadow-primary/30 transition-colors duration-300 min-[680px]:h-[620px] min-[680px]:w-[620px] min-[680px]:rounded-[24px]"
    >
      {/* ─── Studio Window Titlebar ─── */}
      <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/5 px-3.5 py-2 backdrop-blur-md sm:h-12 sm:flex-nowrap sm:px-4 sm:py-0">
        {/* Left: Window Dots */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="inline-block size-3 rounded-full border border-black/10 bg-[#FF5F56]" />
            <span className="inline-block size-3 rounded-full border border-black/10 bg-[#FFBD2E]" />
            <span className="inline-block size-3 rounded-full border border-black/10 bg-[#27C93F]" />
          </div>
          <span className="ml-1 flex min-w-0 items-center gap-1.5 text-[12px] font-medium text-white/80 sm:ml-2">
            <GitBranch size={13} className="shrink-0 text-accent" />
            <span className="truncate">{t("g1.brand")}</span>
          </span>
        </div>

        {/* Right: Canonical Learning Mode Badge */}
        <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-[12px] font-medium text-white/80">
          <span className="size-2 rounded-full bg-accent motion-safe:animate-pulse" />
          <span>{t("g1.landing.modes.branching.title")}</span>
        </div>
      </div>

      {/* ─── Studio Canvas Interior ─── */}
      <div className="relative flex flex-col gap-3 overflow-hidden p-4 min-[680px]:block min-[680px]:flex-1 min-[680px]:p-5">
        {/* Subtle dot-grid canvas background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff14_1px,transparent_1px)] [background-size:18px_18px]"
        />

        {/* Dynamic Curved Flow Connectors (Desktop Canvas) */}
        <svg
          aria-hidden="true"
          width="580"
          height="510"
          viewBox="0 0 580 510"
          fill="none"
          className="pointer-events-none absolute inset-0 hidden min-[680px]:block"
        >
          <defs>
            <linearGradient id="active-branch" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#00A5F5" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
            <linearGradient id="outcome-branch" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#00A5F5" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
          </defs>

          {/* Smooth Bezier path to Option A (Left) */}
          <path
            d="M 290 82 C 290 110 100 110 100 134"
            stroke="#FFFFFF"
            strokeOpacity="0.2"
            strokeWidth="2"
            strokeDasharray="4 6"
          />

          {/* Smooth Path to Option B (Center - Active) */}
          <path
            d="M 290 82 L 290 134"
            stroke={phase >= 1 ? "url(#active-branch)" : "#FFFFFF"}
            strokeOpacity={phase >= 1 ? 1 : 0.25}
            strokeWidth={phase >= 1 ? 3 : 2}
            strokeDasharray={phase >= 1 ? undefined : "4 6"}
            className="transition-all duration-500"
          />

          {/* Smooth Bezier path to Option C (Right) */}
          <path
            d="M 290 82 C 290 110 480 110 480 134"
            stroke="#FFFFFF"
            strokeOpacity="0.2"
            strokeWidth="2"
            strokeDasharray="4 6"
          />

          {/* Path from Option B down to Consequence */}
          <path
            d="M 290 252 L 290 278"
            stroke={phase >= 2 ? "url(#active-branch)" : "#FFFFFF"}
            strokeOpacity={phase >= 2 ? 1 : 0.2}
            strokeWidth={phase >= 2 ? 3 : 2}
            strokeDasharray={phase >= 2 ? undefined : "4 6"}
            className="transition-all duration-500"
          />

          {/* Path from Consequence down to Outcome Node (Attempt 2) */}
          <path
            d="M 290 376 L 290 402"
            stroke={phase >= 3 ? "url(#outcome-branch)" : "#FFFFFF"}
            strokeOpacity={phase >= 3 ? 1 : 0.2}
            strokeWidth={phase >= 3 ? 3 : 2}
            strokeDasharray={phase >= 3 ? undefined : "4 6"}
            className="transition-all duration-500"
          />

          {/* Nodes */}
          <circle cx="290" cy="82" r="5" fill="#00A5F5" />
          {phase >= 1 && <circle cx="290" cy="134" r="4.5" fill="#00A5F5" />}
          {phase >= 2 && <circle cx="290" cy="278" r="4.5" fill="#00A5F5" />}
          {phase >= 3 && <circle cx="290" cy="402" r="5.5" fill="#10B981" />}
        </svg>

        {/* 1. TOP NODE: Tình huống nghiệp vụ (Situation) */}
        <div
          className={cx(
            "relative z-10 w-full rounded-[16px] border p-3.5 shadow-lg backdrop-blur-md transition-all duration-500 min-[680px]:absolute min-[680px]:top-2 min-[680px]:left-[50px] min-[680px]:w-[480px]",
            phase === 0 ? "border-accent bg-white/20 min-[680px]:scale-[1.01]" : "border-white/15 bg-white/10",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold tracking-wider text-sky-300 uppercase">
              <span className="size-2 shrink-0 rounded-full bg-accent" />
              <span>
                {k("situationLabel")} · {k("decisionPoint1")}
              </span>
            </span>
            {phase === 0 && !reducedMotion && (
              <span className="flex size-2 shrink-0 rounded-full bg-accent animate-ping" />
            )}
          </div>
          <p className="mt-1 text-[14px] leading-5 font-medium text-white">{k("situation")}</p>
        </div>

        {/* 2. MIDDLE ROW: 3 Option Cards */}
        <div className="relative z-10 grid grid-cols-1 gap-2.5 min-[680px]:contents">
          {/* Option A (Left) */}
          <div className="w-full rounded-[14px] border border-white/12 bg-white/6 p-3 text-left opacity-65 min-[680px]:absolute min-[680px]:top-[134px] min-[680px]:left-[16px] min-[680px]:min-h-[114px] min-[680px]:w-[172px] min-[680px]:opacity-55">
            <p className="text-[12px] leading-4 font-medium text-white/60">{k("optionA")}</p>
            <p className="mt-1 text-[12px] leading-4.5 text-white/80">{k("optionAText")}</p>
          </div>

          {/* Option B (Center - Selected & Highlighted) */}
          <div
            className={cx(
              "w-full rounded-[14px] p-3 text-left shadow-xl transition-all duration-500 min-[680px]:absolute min-[680px]:top-[134px] min-[680px]:left-[204px] min-[680px]:min-h-[114px] min-[680px]:w-[172px]",
              phase >= 1
                ? "z-10 border-2 border-accent bg-white text-slate-900 shadow-accent/20 min-[680px]:scale-[1.04]"
                : "border border-white/20 bg-white/10 text-white",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={cx("text-[12px] leading-4 font-semibold", phase >= 1 ? "text-[#00699E]" : "text-white/60")}>
                {k("chosen")}
              </p>
              {phase >= 1 && (
                <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                  <Check size={11} strokeWidth={2.5} />
                </span>
              )}
            </div>
            <p className={cx("mt-1 text-[12px] leading-4.5 font-medium", phase >= 1 ? "text-slate-900" : "text-white/85")}>
              {k("optionBText")}
            </p>
          </div>

          {/* Option C (Right) */}
          <div className="w-full rounded-[14px] border border-white/12 bg-white/6 p-3 text-left opacity-65 min-[680px]:absolute min-[680px]:top-[134px] min-[680px]:left-[392px] min-[680px]:min-h-[114px] min-[680px]:w-[172px] min-[680px]:opacity-55">
            <p className="text-[12px] leading-4 font-medium text-white/60">{k("optionC")}</p>
            <p className="mt-1 text-[12px] leading-4.5 text-white/80">{k("optionCText")}</p>
          </div>
        </div>

        {/* 3. CONSEQUENCE NODE: Hồi cứu hành trình */}
        <div
          className={cx(
            "relative z-10 w-full rounded-[16px] border p-3.5 shadow-lg backdrop-blur-md transition-all duration-500 min-[680px]:absolute min-[680px]:top-[278px] min-[680px]:left-[50px] min-[680px]:w-[480px]",
            phase >= 2
              ? "border-accent/60 bg-sky-950/50 min-[680px]:scale-[1.01]"
              : "border-white/12 bg-white/6 opacity-50 min-[680px]:opacity-40",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[12px] leading-4 font-semibold text-sky-300">
              <Compass size={13} className="shrink-0 text-accent" />
              <span>{k("consequenceLabel")}</span>
            </p>
            <span className="text-[12px] font-medium text-sky-400/90">
              {k("journeyReview")}
            </span>
          </div>
          <p className="mt-1 text-[13px] leading-5 text-white/90">
            {k("consequence")}
          </p>
        </div>

        {/* 4. ATTEMPT 2 TERMINAL OUTCOME NODE */}
        <div
          className={cx(
            "relative z-10 w-full rounded-[16px] border p-3.5 shadow-xl backdrop-blur-md transition-all duration-500 min-[680px]:absolute min-[680px]:top-[402px] min-[680px]:left-[50px] min-[680px]:w-[480px]",
            phase >= 3
              ? "border-emerald-400/60 bg-emerald-950/60 min-[680px]:scale-[1.01]"
              : "border-white/12 bg-white/6 opacity-45 min-[680px]:opacity-35",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
              <p className="text-[12px] leading-4 font-semibold text-emerald-300">
                {k("attempt2Title")}
              </p>
            </div>
            <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[12px] font-medium text-emerald-300">
              {k("retrospective")}
            </span>
          </div>
          <p className="mt-1 text-[12.5px] leading-4.5 text-white/95">
            {k("attempt2Text")}
          </p>
        </div>
      </div>

      {/* ─── Bottom Interactive Phase Footer ─── */}
      <figcaption className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/25 px-4 py-2 text-[12px] text-white/75 sm:h-11 sm:flex-nowrap sm:px-5 sm:py-0">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="size-2 shrink-0 rounded-full bg-accent motion-safe:animate-pulse" />
          <span className="line-clamp-1 whitespace-normal">{k("caption")}</span>
        </span>
        <div className="flex shrink-0 items-center gap-2.5">
          <div
            role="group"
            aria-label={k("ariaLabel")}
            className="inline-flex items-center gap-0.5 rounded-full border border-white/12 bg-white/8 p-0.5"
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
                    active ? "text-slate-950" : "text-white/70 hover:text-white",
                    FOCUS_RING,
                  )}
                >
                  {active && (
                    <motion.span
                      aria-hidden="true"
                      layoutId={reducedMotion ? undefined : "hero-studio-phase-pill"}
                      transition={SPRING_PILL}
                      className="pointer-events-none absolute inset-0 rounded-full bg-accent shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{p + 1}</span>
                </button>
              );
            })}
          </div>
          <span className="hidden text-[12px] whitespace-nowrap tabular-nums text-white/65 sm:inline">
            {t("g1.landing.hero.diagram.phaseProgress", { current: phase + 1, total: 4 })}
          </span>
        </div>
      </figcaption>
    </figure>
  );
}
