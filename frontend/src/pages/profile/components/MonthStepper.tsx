import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx, FOCUS_RING } from "@/components/ds";

/**
 * Month navigation control for schedule calendars (07.1, 09.1):
 * Crisp 32x32 (`size-8`) rounded buttons with horizontal `ChevronLeft` / `ChevronRight` icons.
 */
export function MonthStepper({
  onPrevious,
  onNext,
  className,
}: {
  onPrevious: () => void;
  onNext: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const button = cx(
    "inline-flex size-8 cursor-pointer items-center justify-center rounded-eb-md border border-line-soft bg-surface text-ink transition-colors hover:bg-canvas",
    FOCUS_RING,
  );
  return (
    <div className={cx("flex items-center gap-1.5", className)}>
      <button type="button" className={button} aria-label={t("g4.calendar.previousMonth")} onClick={onPrevious}>
        <ChevronLeft aria-hidden="true" size={16} strokeWidth={1.75} />
      </button>
      <button type="button" className={button} aria-label={t("g4.calendar.nextMonth")} onClick={onNext}>
        <ChevronRight aria-hidden="true" size={16} strokeWidth={1.75} />
      </button>
    </div>
  );
}
