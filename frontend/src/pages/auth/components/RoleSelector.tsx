import { useId } from "react";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import { cx, FOCUS_RING, SPRING_PILL } from "@/components/ds";

export type RegisterRole = "STUDENT" | "LECTURER";

/**
 * Segmented role switcher for self-registration and OAuth onboarding (`STUDENT` | `LECTURER`)
 * with a 60fps sliding active indicator.
 */
export function RoleSelector({ value, onChange }: { value: RegisterRole; onChange: (role: RegisterRole) => void }) {
  const { t } = useTranslation();
  const groupId = useId();
  const reduced = useReducedMotion() ?? false;
  const roles: { id: RegisterRole; label: string }[] = [
    { id: "STUDENT", label: t("g1.register.roleStudent") },
    { id: "LECTURER", label: t("g1.register.roleLecturer") },
  ];
  return (
    <div className="flex flex-col gap-2">
      <span id="register-role-label" className="text-[12px] leading-4 font-medium text-ink">
        {t("g1.register.roleLabel")}
      </span>
      <div
        role="radiogroup"
        aria-labelledby="register-role-label"
        className="grid grid-cols-2 items-center gap-1.5 rounded-eb-lg bg-canvas p-1"
      >
        {roles.map((r) => {
          const selected = r.id === value;
          return (
            <button
              key={r.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(r.id)}
              className={cx(
                "relative flex h-11 min-w-0 cursor-pointer items-center justify-center rounded-eb-md px-4 text-center text-[14.5px] leading-[22px] transition-colors select-none",
                selected ? "font-medium text-primary" : "font-normal text-ink-secondary hover:text-ink",
                FOCUS_RING,
              )}
            >
              {selected && (
                <motion.span
                  aria-hidden="true"
                  layoutId={reduced ? undefined : `role-selector-pill-${groupId}`}
                  transition={SPRING_PILL}
                  className="pointer-events-none absolute inset-0 rounded-eb-md border border-primary bg-surface shadow-xs"
                />
              )}
              <span className="relative z-10">{r.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
