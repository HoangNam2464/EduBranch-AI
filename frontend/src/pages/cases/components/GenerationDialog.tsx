import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Clock, LoaderCircle } from "lucide-react";

/*
 * 03.2 "Đang sinh case nháp" — progress dialog over 03.1 while POST /cases/generate runs.
 * Displays a real live elapsed-seconds counter (1s, 2s, 3s... — ZERO fake percentage progress bar)
 * so lecturers have transparent feedback throughout a 15–40s Gemini 3.5 Flash generation (`PX-C`).
 */
export function GenerationDialog({ open, materialCount }: { open: boolean; materialCount: number }) {
  const { t } = useTranslation();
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

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
      <div aria-hidden="true" className="fixed inset-0 bg-ink/45" />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-busy="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="relative flex w-[520px] max-w-full flex-col gap-4 rounded-eb-xl bg-surface p-6 shadow-eb-dialog outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-eb-md bg-selected text-link">
              <LoaderCircle size={20} absoluteStrokeWidth strokeWidth={1.33} className="motion-safe:animate-spin" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 id={titleId} className="text-[20px] leading-7 font-normal text-ink">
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
        <ol className="flex flex-col gap-3">
          {steps.map((label) => (
            <li key={label} className="flex items-center gap-3 rounded-eb-lg bg-canvas px-3.5 py-3">
              <Clock aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.51} className="shrink-0 text-ink-secondary" />
              <span className="min-w-0 flex-1 text-[14px] leading-5 text-ink">{label}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>,
    document.body,
  );
}
