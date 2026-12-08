import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Clock, LoaderCircle } from "lucide-react";
import { cx, SPRING_OVERLAY } from "@/components/ds";

/*
 * Progress dialog displayed while POST /cases/generate executes.
 * Shows deterministic pipeline stages and a real elapsed-seconds counter (zero fake percentage bars).
 */
export function GenerationDialog({ open, materialCount }: { open: boolean; materialCount: number }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion() ?? false;
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!open) {
      setElapsedSeconds(0);
      return;
    }
    setElapsedSeconds(0);
    panelRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => {
      document.body.style.overflow = prev;
      window.clearInterval(timer);
    };
  }, [open]);

  if (!open) return null;

  const steps = [
    materialCount > 0 ? t("g3.generation.stepRetrieve", { count: materialCount }) : t("g3.generation.stepRetrieveNone"),
    t("g3.generation.stepCompose"),
    t("g3.generation.stepValidate"),
  ];
  const activeStepIdx = elapsedSeconds < 4 ? 0 : elapsedSeconds < 16 ? 1 : 2;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
      <motion.div
        aria-hidden="true"
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduced ? 0 : 0.16 }}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
      />
      <motion.div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-busy="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
        animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
        transition={reduced ? { duration: 0.12 } : SPRING_OVERLAY}
        className="relative flex w-[520px] max-w-full flex-col gap-4 rounded-eb-xl bg-surface p-6 shadow-eb-dialog outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-eb-md bg-selected text-link">
              <LoaderCircle size={20} absoluteStrokeWidth strokeWidth={1.5} className="motion-safe:animate-spin" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 id={titleId} className="font-display text-[20px] leading-7 font-semibold tracking-[-0.015em] text-ink">
                {t("g3.generation.title")}
              </h2>
              <p id={descId} className="text-[14px] leading-5 text-ink-secondary">
                {t("g3.generation.description")}
              </p>
            </div>
          </div>
          <span
            role="timer"
            aria-live="off"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-selected px-3 py-1 text-[12px] leading-4 font-medium whitespace-nowrap tabular-nums text-link"
          >
            <Clock aria-hidden="true" size={13} strokeWidth={1.75} />
            <span>
              {t("g3.generation.running")} · {elapsedSeconds}s
            </span>
          </span>
        </div>
        <ol className="flex flex-col gap-2.5">
          {steps.map((label, idx) => {
            const isDone = idx < activeStepIdx;
            const isActive = idx === activeStepIdx;
            return (
              <li
                key={label}
                aria-current={isActive ? "step" : undefined}
                className={cx(
                  "flex items-center gap-3 rounded-eb-lg px-3.5 py-3 transition-colors duration-200",
                  isActive
                    ? "bg-selected/80 ring-1 ring-primary/25"
                    : "bg-canvas",
                )}
              >
                {isDone ? (
                  <span
                    aria-hidden="true"
                    className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-success-bg text-success-text"
                  >
                    <Check size={12} strokeWidth={2.4} />
                  </span>
                ) : isActive ? (
                  <LoaderCircle
                    aria-hidden="true"
                    size={18}
                    strokeWidth={1.85}
                    className="shrink-0 text-primary motion-safe:animate-spin"
                  />
                ) : (
                  <Clock
                    aria-hidden="true"
                    size={18}
                    absoluteStrokeWidth
                    strokeWidth={1.51}
                    className="shrink-0 text-ink-muted"
                  />
                )}
                <span
                  className={cx(
                    "min-w-0 flex-1 text-[14px] leading-5",
                    isActive ? "font-medium text-ink" : isDone ? "text-ink" : "text-ink-secondary",
                  )}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </motion.div>
    </div>,
    document.body,
  );
}
