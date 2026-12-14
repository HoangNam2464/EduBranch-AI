import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BookOpen, ChevronDown, Database, GraduationCap, SquarePen, type LucideIcon } from "lucide-react";
import { cx, FOCUS_RING, TWEEN_REVEAL } from "@/components/ds";
import { CardTitle, SectionTitle } from "@/pages/landing/landingShared";
import { LANDING_ANCHORS } from "@/pages/landing/landingConstants";

interface Question {
  q: string;
  a: string;
}
interface Group {
  title: string;
  questions: Question[];
}

const GROUP_ICONS: { icon: LucideIcon; stroke: number }[] = [
  { icon: BookOpen, stroke: 1.7 },
  { icon: SquarePen, stroke: 1.51 },
  { icon: GraduationCap, stroke: 1.36 },
  { icon: Database, stroke: 2 },
];

export function FaqSection() {
  const { t } = useTranslation();
  const reduced = useReducedMotion() ?? false;
  const searchId = useId();
  const groups = t("g1.landing.faq.groups", { returnObjects: true }) as Group[];
  const [open, setOpen] = useState<Set<string>>(() => new Set(["0-0"]));

  const toggle = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <section id={LANDING_ANCHORS.faq} className="w-full scroll-mt-[72px] py-16 sm:py-24">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-10 px-4 sm:px-8 lg:px-12">
        <div className="flex w-full max-w-[720px] flex-col items-center gap-5">
          <div className="flex w-full flex-col gap-4 text-center">
            <SectionTitle className="max-sm:text-[28px] max-sm:leading-[36px]">{t("g1.landing.faq.title")}</SectionTitle>
            <p className="text-[16px] leading-7 font-normal text-ink-secondary sm:text-[18px]">{t("g1.landing.faq.subtitle")}</p>
          </div>
        </div>

        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2">
          {groups.map((group, groupIndex) => {
            const { icon: Icon, stroke } = GROUP_ICONS[groupIndex];
            return (
              <article key={group.title} className="flex flex-col gap-3 rounded-[16px] bg-surface p-6 shadow-eb-card">
                <header className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-eb-lg bg-primary-subtle">
                    <Icon aria-hidden="true" size={20} absoluteStrokeWidth strokeWidth={stroke} className="text-primary" />
                  </span>
                  <CardTitle>{group.title}</CardTitle>
                </header>
                <div className="flex flex-col">
                  {group.questions.map((item, index) => {
                    const key = `${groupIndex}-${index}`;
                    const expanded = open.has(key);
                    const panelId = `faq-${searchId}-${key}`;
                    return (
                      <div
                        key={key}
                        className={cx("flex flex-col gap-3 py-[22px]", index < group.questions.length - 1 && "border-b border-line")}
                      >
                        <h4 className="m-0">
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={panelId}
                            onClick={() => toggle(key)}
                            className={cx("flex w-full cursor-pointer items-center gap-4 rounded-eb-sm text-left", FOCUS_RING)}
                          >
                            <span className="min-w-0 flex-1 text-[18px] leading-[26px] font-medium tracking-normal text-ink">{item.q}</span>
                            <ChevronDown
                              aria-hidden="true"
                              size={20}
                              absoluteStrokeWidth
                              strokeWidth={1.7}
                              className={cx("shrink-0 text-ink-secondary transition-transform", expanded && "rotate-180")}
                            />
                          </button>
                        </h4>
                        <AnimatePresence initial={false}>
                          {expanded && (
                            <motion.div
                              key="answer"
                              id={panelId}
                              initial={reduced ? false : { opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                              transition={reduced ? { duration: 0 } : TWEEN_REVEAL}
                              className="overflow-hidden pr-0 sm:pr-10"
                            >
                              <p className="pt-1 text-[15px] leading-6 text-ink-secondary">{item.a}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
