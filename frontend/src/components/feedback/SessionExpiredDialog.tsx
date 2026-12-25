import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { StateButton, type StateActionTarget } from "@/components/feedback/StateButton";

export interface SessionExpiredDialogProps {
  open: boolean;
  signIn: StateActionTarget;
  onClose?: () => void;
}

export function SessionExpiredDialog({ open, signIn, onClose }: SessionExpiredDialogProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const messageId = useId();
  const actionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    actionRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open) return null;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && onClose) {
      event.stopPropagation();
      onClose();
    } else if (event.key === "Tab") {
      event.preventDefault();
      actionRef.current?.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onKeyDown={handleKeyDown}>
      <div aria-hidden="true" className="absolute inset-0 bg-ink opacity-45" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="relative flex w-[480px] max-w-full flex-col gap-2 rounded-eb-xl bg-surface p-6 shadow-[0_16px_40px_rgba(32,33,36,0.16)]"
      >
        <h2 id={titleId} className="text-xl leading-7 font-normal tracking-normal text-ink">
          {t("states.sessionExpired.title")}
        </h2>
        <p id={messageId} className="text-sm leading-5 text-ink-secondary">
          {t("states.sessionExpired.description")}
        </p>
        <div className="flex justify-end gap-3 pt-4">
          <StateButton
            action={{ ...signIn, label: t("states.sessionExpired.signIn") }}
            variant="primary"
            size="md"
            buttonRef={(element) => {
              actionRef.current = element;
            }}
          />
        </div>
      </div>
    </div>
  );
}
