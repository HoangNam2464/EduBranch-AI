import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ds/Button";
import { SPRING_OVERLAY } from "@/components/ds/motion";
import { cx } from "@/components/ds/shared";

export type DialogType = "confirm" | "destructive";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  type?: DialogType;
  confirmLabel?: ReactNode;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  cancelLabel?: ReactNode;
  actions?: ReactNode;
  balancedActions?: boolean;
  width?: number;
  initialFocusRef?: RefObject<HTMLElement | null>;
  closeOnScrim?: boolean;
  className?: string;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  type = "confirm",
  confirmLabel,
  onConfirm,
  confirmDisabled,
  cancelLabel,
  actions,
  balancedActions = false,
  width = 480,
  initialFocusRef,
  closeOnScrim = true,
  className,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const titleId = useId();
  const descId = useId();
  const reduced = useReducedMotion() ?? false;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const target = initialFocusRef?.current ?? panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel;
    target?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [open, initialFocusRef]);

  if (!open) return null;

  const actionRow =
    actions ??
    (cancelLabel !== undefined || confirmLabel !== undefined ? (
      <>
        {cancelLabel !== undefined && (
          <Button variant="secondary" size="md" onClick={onClose}>
            {cancelLabel}
          </Button>
        )}
        {confirmLabel !== undefined && (
          <Button variant={type === "destructive" ? "danger" : "primary"} size="md" onClick={onConfirm} disabled={confirmDisabled}>
            {confirmLabel}
          </Button>
        )}
      </>
    ) : null);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4">
      <div aria-hidden="true" className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={closeOnScrim ? onClose : undefined} />
      <motion.div
        ref={panelRef}
        initial={reduced ? false : { opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={SPRING_OVERLAY}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        style={{ width }}
        className={cx("relative my-auto flex max-w-full flex-col gap-2 rounded-eb-xl bg-surface p-6 shadow-eb-dialog outline-none", className)}
      >
        <DialogContent titleId={titleId} descId={descId} title={title} description={description}>
          {children}
        </DialogContent>
        {actionRow && (
          <div className={cx(
            "gap-3 pt-4",
            balancedActions
              ? "grid grid-cols-2 [&>button]:h-auto [&>button]:min-h-10 [&>button]:min-w-0 [&>button]:px-2 [&>button]:py-2 [&>button]:whitespace-normal"
              : "flex flex-wrap items-stretch justify-end",
          )}>
            {actionRow}
          </div>
        )}
      </motion.div>
    </div>,
    document.body,
  );
}

function DialogContent({
  titleId,
  descId,
  title,
  description,
  children,
}: {
  titleId?: string;
  descId?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <>
      <h2 id={titleId} className="wrap-anywhere text-[20px] leading-7 font-semibold tracking-[-0.015em] text-ink">
        {title}
      </h2>
      {description && (
        <p id={descId} className="wrap-anywhere text-[14px] leading-5 font-normal text-ink-secondary">
          {description}
        </p>
      )}
      {children}
    </>
  );
}

export function DialogPanelPreview({
  title,
  description,
  actions,
  width = 480,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  width?: number;
}) {
  return (
    <div style={{ width }} className="flex flex-col gap-2 rounded-eb-xl bg-surface p-6 shadow-eb-dialog">
      <DialogContent title={title} description={description} />
      {actions && <div className="flex flex-wrap items-stretch justify-end gap-3 pt-4">{actions}</div>}
    </div>
  );
}
