import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Check,
  CheckCircle2,
  Compass,
  GitBranch,
  GraduationCap,
  ArrowRight,
} from "lucide-react";
import {
  FOCUS_RING,
  PublicButton,
  cleanOptionContent,
  cx,
  publicButtonClassName,
} from "@/components/ds";
import { PATHS, ROLE_HOME } from "@/routes/paths";
import { useAuthStore } from "@/stores/authStore";
import { DISPLAY_FONT, LANDING_ANCHORS } from "@/pages/landing/landingConstants";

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
    <section className="@container/hero relative w-full overflow-hidden pt-8 pb-16 transition-colors duration-300 sm:pt-12 sm:pb-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-24 left-1/4 h-[460px] w-[560px] rounded-full bg-accent/[0.08] blur-3xl" />
        <div className="absolute top-1/3 right-1/6 h-[420px] w-[520px] rounded-full bg-primary/[0.07] blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(rgb(42_78_127/0.028)_1px,transparent_1px),linear-gradient(90deg,rgb(42_78_127/0.028)_1px,transparent_1px)] [background-size:64px_64px]" />
      </div>

      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-10 px-4 @min-[640px]/hero:px-8 @min-[1000px]/hero:flex-row @min-[1000px]/hero:gap-8 @min-[1280px]/hero:gap-12 @min-[1280px]/hero:px-12">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-5 @min-[640px]/hero:gap-6">
          <div className="inline-flex max-w-full items-center gap-2 self-start rounded-full border border-primary/18 bg-surface/90 px-3.5 py-1.5 text-[12px] font-medium text-primary shadow-xs backdrop-blur-sm @min-[640px]/hero:text-[13px]">
            <GraduationCap className="h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0">{t("g1.landing.hero.category")}</span>
          </div>

          <h1
            className={cx(
              "text-[30px] leading-[1.18] font-semibold tracking-[-0.026em] text-ink @min-[640px]/hero:text-[44px] @min-[1280px]/hero:text-[48px]",
              DISPLAY_FONT,
            )}
          >
            {t("g1.landing.hero.title")}
          </h1>

          <p className="max-w-[560px] text-[15px] leading-7 font-normal text-ink-secondary @min-[640px]/hero:text-[16px]">
            {t("g1.landing.hero.lead")}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1 @min-[640px]/hero:gap-4 @min-[640px]/hero:pt-2">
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
              <GitBranch className="h-4 w-4 shrink-0 text-accent" />
              <span>{t("g1.landing.hero.badges.pedagogical")}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span>{t("g1.landing.hero.badges.approved")}</span>
            </div>
          </div>
        </div>

        <div className="relative w-full min-w-0 max-w-[620px] @min-[1000px]/hero:basis-[52%]">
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

const PREVIEW_CHOICES = ["A", "B", "C"] as const;
type PreviewChoice = (typeof PREVIEW_CHOICES)[number];

function StudioMockupWindow() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<PreviewChoice | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const firstChoice = useRef<HTMLButtonElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const k = (key: string) => t(`g1.landing.hero.diagram.${key}`);
  const optionText = (choice: PreviewChoice) => cleanOptionContent(k(`option${choice}Text`), choice);

  return (
    <figure
      aria-label={k("ariaLabel")}
      className="relative flex w-full flex-col overflow-hidden rounded-[20px] bg-surface/98 text-ink shadow-eb-studio @min-[680px]/hero:rounded-[24px]"
    >
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas/85 px-3.5 py-2 @min-[640px]/hero:px-4">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-primary">
          <GitBranch aria-hidden="true" size={14} className="shrink-0 text-accent" />
          {t("g1.landing.modes.branching.title")}
        </span>
        <span className="rounded-full bg-surface px-2.5 py-1 text-[12px] font-medium text-primary">
          {t("g1.landing.hero.diagram.phaseProgress", { current: reviewing ? 2 : 1, total: 3 })}
        </span>
      </div>

      <div className="flex flex-col gap-3.5 bg-gradient-to-b from-surface-soft to-surface p-4 @min-[640px]/hero:p-5">
        <div className="flex flex-col gap-1.5 rounded-eb-lg border border-line bg-surface p-3.5">
          <span className="text-[12px] font-semibold text-primary">{k("decisionPoint1")}</span>
          <p className="text-[14px] leading-5 text-ink">{k("situation")}</p>
        </div>

        {reviewing && selected ? (
          <div className="flex flex-col gap-3 rounded-eb-lg border border-line bg-surface p-3.5">
            <h2
              ref={reviewHeading}
              tabIndex={-1}
              className={cx("flex items-center gap-2 text-[15px] font-semibold text-primary", FOCUS_RING)}
            >
              <Compass aria-hidden="true" size={16} />
              {t("g5.player.how.review.title")}
            </h2>
            <p className="text-[14px] leading-6 text-ink">
              <span className="font-semibold">{k("chosen")}</span> {selected}. {optionText(selected)}
            </p>
            <div className="border-t border-line pt-3 text-[14px] leading-6 text-ink-secondary">
              <p className="font-semibold text-primary">{k("consequenceLabel")}</p>
              <p>{selected === "A" ? k("consequenceA") : selected === "C" ? k("consequenceC") : k("consequence")}</p>
            </div>
          </div>
        ) : (
          <div role="group" aria-label={t("g5.player.chooseTitle")} className="flex flex-col gap-2">
            {PREVIEW_CHOICES.map((choice) => (
              <button
                key={choice}
                ref={choice === "A" ? firstChoice : undefined}
                type="button"
                aria-pressed={selected === choice}
                onClick={() => setSelected(choice)}
                className={cx(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-eb-lg border px-3 py-2.5 text-left transition-colors",
                  selected === choice ? "border-primary bg-selected" : "border-line bg-surface hover:border-primary/45",
                  FOCUS_RING,
                )}
              >
                <span className={cx(
                  "flex size-7 shrink-0 items-center justify-center rounded-eb-md text-[13px] font-semibold",
                  selected === choice ? "bg-primary text-ink-inverse" : "bg-canvas text-primary",
                )}>
                  {choice}
                </span>
                <span className="min-w-0 flex-1 text-[13px] leading-5">{optionText(choice)}</span>
                {selected === choice && <Check aria-hidden="true" size={16} className="shrink-0 text-primary" />}
              </button>
            ))}
          </div>
        )}
      </div>

      <figcaption className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas/85 px-4 py-2.5 text-[13px] text-ink-secondary @min-[640px]/hero:px-5">
        <span>{t(reviewing ? "g5.player.pathTitle" : "g5.player.chooseTitle")}</span>
        {reviewing ? (
          <button
            type="button"
            className={publicButtonClassName("secondary", "md")}
            onClick={() => {
              setReviewing(false);
              setSelected(null);
              requestAnimationFrame(() => firstChoice.current?.focus());
            }}
          >
            {t("g5.player.restart")}
          </button>
        ) : (
          <button
            type="button"
            disabled={!selected}
            className={publicButtonClassName("primary", "md")}
            onClick={() => {
              setReviewing(true);
              requestAnimationFrame(() => reviewHeading.current?.focus());
            }}
          >
            {t("g5.player.viewReview")}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
