import { useTranslation } from "react-i18next";
import { Dialog } from "@/components/ds";
import type { AttemptSummary } from "@/types";

/**
 * Figma 05.10 "Bắt đầu lượt làm mới?" — Overlays/Dialog (Confirm, 480 wide).
 * A retry creates a NEW attempt row (attempt_number + 1); earlier attempts stay untouched.
 */
export function NewAttemptDialog({
  open,
  onClose,
  onConfirm,
  busy,
  nextNumber,
  previous,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  busy: boolean;
  nextNumber: number;
  previous?: { summary: AttemptSummary; steps?: number };
}) {
  const { t } = useTranslation();
  const prev = previous?.summary;
  const missingReflection = prev?.completed && prev.reflectionStatus !== "SUBMITTED";
  const reflection = t(prev?.reflectionStatus === "SUBMITTED" ? "g5.newAttempt.reflected" : "g5.newAttempt.notReflected");
  const prevLine = !prev
    ? null
    : previous.steps === undefined
      ? t("g5.player.attemptTitle", { n: prev.attemptNumber, status: reflection })
      : t("g5.newAttempt.previous", {
          n: prev.attemptNumber,
          state: t(prev.completed ? "g5.newAttempt.stateCompleted" : "g5.newAttempt.stateInProgress"),
          count: previous.steps,
          reflection,
        });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("g5.newAttempt.title")}
      description={
        <>
          {t("g5.newAttempt.message")}
          {prevLine && (
            <>
              {!missingReflection && <br />}
              <span className={missingReflection ? "mt-2 block rounded-eb-md bg-warning-bg p-3 font-medium text-ink" : undefined}>
                {prevLine}
              </span>
            </>
          )}
        </>
      }
      cancelLabel={t("g5.common.cancel")}
      confirmLabel={t("g5.newAttempt.confirm", { n: nextNumber })}
      onConfirm={onConfirm}
      confirmDisabled={busy}
    />
  );
}
