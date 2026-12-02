import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

/** Inline form message (no ds/feedback inline-alert component exists yet); token colours only. */
const FORM_MESSAGE_TONES = {
  error: "border-error-border bg-error-bg text-error-text",
  info: "border-primary-subtle-hover bg-info-bg text-info",
} as const;

export type FormMessageTone = keyof typeof FORM_MESSAGE_TONES;

/** Shared by the auth forms (00.3 / 00.4 / 00.5 / 10.1): error → role alert, info → role status. */
export function FormMessage({ tone, children }: { tone: FormMessageTone; children: ReactNode }) {
  const reduced = useReducedMotion() ?? false;
  return (
    <motion.p
      initial={reduced ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-eb-md border p-4 text-sm ${FORM_MESSAGE_TONES[tone]}`}
    >
      {children}
    </motion.p>
  );
}
