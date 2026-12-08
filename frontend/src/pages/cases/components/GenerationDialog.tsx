import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import { Clock, LoaderCircle } from "lucide-react";
import { LearningModeBadge, SPRING_OVERLAY } from "@/components/ds";
import type { LearningMode } from "@/types";

export interface GenerationDialogProps {
  open: boolean;
  materialCount: number;
  learningMode?: LearningMode;
  topicHint?: string;
}

/*
 * Modal displayed while POST /cases/generate is in flight.
 * Renders a single truthful in-progress state with a real elapsed-seconds counter
 * and the submitted request context (zero timer-simulated stage completions).
 */
export function GenerationDialog({
  open,
  materialCount,
  learningMode = "BRANCHING_STUDY",
  topicHint,
}: GenerationDialogProps) {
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
    const hasDoc = typeof document !== "undefined" && Boolean(document.body);
    const prev = hasDoc ? document.body.style.overflow : "";
    if (hasDoc) document.body.style.overflow = "hidden";
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => {
      if (hasDoc) document.body.style.overflow = prev;
      window.clearInterval(timer);
    };
  }, [open]);

  if (!open) return null;

  const activeStatusLabel =
    materialCount > 0 ? t("g3.generation.stepRetrieve", { count: materialCount }) : t("g3.generation.stepRetrieveNone");
  const trimmedTopic = (topicHint ?? "").trim();

  const dialogContent = (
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
        <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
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

        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-2.5 rounded-eb-lg bg-selected/75 px-4 py-3.5 ring-1 ring-primary/20"
        >
          <div className="flex items-start gap-3">
            <LoaderCircle
              aria-hidden="true"
              size={18}
              strokeWidth={1.85}
              className="mt-0.5 shrink-0 text-primary motion-safe:animate-spin"
            />
            <p className="min-w-0 flex-1 text-[14px] leading-5 font-medium text-ink">
              {activeStatusLabel}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pl-[30px] text-[12.5px] leading-5 text-ink-secondary">
            <LearningModeBadge mode={learningMode === "REVIEW_STUDY" ? "review" : "branching"}>
              {t(learningMode === "REVIEW_STUDY" ? "g3.mode.REVIEW_STUDY" : "g3.mode.BRANCHING_STUDY")}
            </LearningModeBadge>
            {trimmedTopic && (
              <span className="min-w-0 break-words">
                {t("g3.studio.configTopic")}: <strong className="font-medium text-ink">{trimmedTopic}</strong>
              </span>
            )}
          </div>
        </div>

        <p className="rounded-eb-md bg-canvas px-3.5 py-2.5 text-[13px] leading-5 text-ink-secondary">
          {t("g3.studio.aiDraftNote")}
        </p>
      </motion.div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(dialogContent, document.body);
  }
  return dialogContent;
}
