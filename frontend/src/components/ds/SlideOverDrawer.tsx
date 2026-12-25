import {
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Maximize2, Minimize2, X } from "lucide-react";
import { FOCUS_RING, cx } from "@/components/ds/shared";
import { SPRING_OVERLAY } from "@/components/ds/motion";

export interface SlideOverDrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  headerBadges?: ReactNode;
  headerActions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  closeLabel: string;
  expandable?: boolean;
  defaultExpanded?: boolean;
  expandLabel?: string;
  collapseLabel?: string;
  widthClassName?: string;
  expandedWidthClassName?: string;
  bodyClassName?: string;
  zIndexClassName?: string;
}

const FOCUSABLE_SELECTOR =
  'a[href],button:not([disabled]):not([tabindex="-1"]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function SlideOverDrawer({
  open,
  onClose,
  title,
  subtitle,
  headerBadges,
  headerActions,
  footer,
  children,
  closeLabel,
  expandable = false,
  defaultExpanded = false,
  expandLabel,
  collapseLabel,
  widthClassName = "w-full max-w-[680px]",
  expandedWidthClassName = "w-full max-w-[1020px]",
  bodyClassName,
  zIndexClassName = "z-50",
}: SlideOverDrawerProps) {
  const reduced = useReducedMotion() ?? false;
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);

  const preset = open ? defaultExpanded : null;
  const [previousPreset, setPreviousPreset] = useState(preset);
  if (previousPreset !== preset) {
    setPreviousPreset(preset);
    setExpanded(defaultExpanded);
  }

  useLayoutEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (closeBtnRef.current ?? panelRef.current)?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      // Wait until React has restored selection and committed the closing panel.
      queueMicrotask(() => {
        if (document.activeElement === document.body || panel?.contains(document.activeElement)) {
          opener?.focus?.({ preventScroll: true });
        }
      });
    };
  }, [open]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (typeof document === "undefined") return null;

  const activeWidth = expandable && expanded ? expandedWidthClassName : widthClassName;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          onKeyDown={handleKeyDown}
          className={cx("fixed inset-0 flex justify-end overflow-hidden", zIndexClassName)}
        >
          <motion.div
            aria-hidden="true"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={reduced ? false : { x: "100%", opacity: 0.92 }}
            animate={{ x: 0, opacity: 1 }}
            exit={reduced ? undefined : { x: "100%", opacity: 0.92 }}
            transition={SPRING_OVERLAY}
            className={cx(
              "relative z-10 flex h-dvh max-h-dvh flex-col border-l border-line bg-surface shadow-eb-dialog outline-none transition-[max-width] duration-200 motion-reduce:transition-none sm:max-w-[94vw]",
              activeWidth,
            )}
          >
            <header className="flex max-h-[40dvh] shrink-0 overflow-y-auto items-start justify-between gap-4 border-b border-line-soft bg-surface px-6 py-4">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                {headerBadges && <div className="flex flex-wrap items-center gap-2">{headerBadges}</div>}
                <h2 id={titleId} className="wrap-anywhere text-[17px] leading-6 font-semibold text-ink">
                  {title}
                </h2>
                {subtitle && <div className="wrap-anywhere text-[13px] leading-5 text-ink-secondary">{subtitle}</div>}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {headerActions}
                {expandable && (
                  <button
                    type="button"
                    onClick={() => setExpanded((prev) => !prev)}
                    aria-label={expanded ? (collapseLabel ?? closeLabel) : (expandLabel ?? closeLabel)}
                    title={expanded ? collapseLabel : expandLabel}
                    className={cx(
                      "hidden size-8 cursor-pointer items-center justify-center rounded-eb-md border border-line-soft bg-canvas text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink md:inline-flex",
                      FOCUS_RING,
                    )}
                  >
                    {expanded ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
                  </button>
                )}
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label={closeLabel}
                  title={closeLabel}
                  className={cx(
                    "inline-flex size-8 cursor-pointer items-center justify-center rounded-eb-md border border-line-soft bg-canvas text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink",
                    FOCUS_RING,
                  )}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </header>

            <div
              className={cx(
                "min-h-0 flex-1 overflow-y-auto px-6 py-5 [scrollbar-width:thin]",
                bodyClassName,
              )}
            >
              {children}
            </div>

            {footer && (
              <footer className="shrink-0 border-t border-line-soft bg-surface px-6 py-3.5">
                {footer}
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
