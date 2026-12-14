import { useTranslation } from "react-i18next";
import { PublicButton } from "@/components/ds";
import { PATHS } from "@/routes/paths";
import { SectionTitle } from "@/pages/landing/landingShared";

/**
 * "Kêu gọi" (499:4944): padding 0 104 104. CTA block #DFEDF9, radius 32, padding 56, gap 48,
 * items centred: copy (H2 + Regular 18/28, gap 12) fills, actions gap 12 (Secondary + Primary MD).
 */
export function CtaSection() {
  const { t } = useTranslation();
  return (
    <section className="w-full pb-10 sm:pb-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        <div className="relative flex flex-col items-start gap-6 overflow-hidden rounded-[24px] border border-primary/14 bg-[linear-gradient(135deg,#EAF2FC_0%,var(--color-selected)_54%,#E5F3FE_100%)] p-6 shadow-eb-card sm:rounded-[32px] sm:p-12 lg:flex-row lg:items-center lg:gap-12 lg:p-14">
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <SectionTitle className="max-sm:text-[28px] max-sm:leading-[36px]">{t("g1.landing.cta.title")}</SectionTitle>
            <p className="text-[16px] leading-7 font-normal text-ink-secondary sm:text-[18px]">{t("g1.landing.cta.subtitle")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <PublicButton variant="secondary" to={PATHS.AUTH.LOGIN}>
              {t("g1.landing.cta.login")}
            </PublicButton>
            <PublicButton variant="primary" to={PATHS.AUTH.REGISTER}>
              {t("g1.landing.cta.register")}
            </PublicButton>
          </div>
        </div>
      </div>
    </section>
  );
}
