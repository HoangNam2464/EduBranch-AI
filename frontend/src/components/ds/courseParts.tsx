import type { LucideIcon } from "lucide-react";
import { cx } from "@/components/ds/shared";
import { THUMBNAIL_TONES, type CourseThumbnailTone } from "@/components/ds/courseTones";

export function ThumbnailIcon({ icon: Icon, size, strokeWidth, tone }: { icon: LucideIcon; size: number; strokeWidth: number; tone: CourseThumbnailTone }) {
  return <Icon aria-hidden="true" size={size} absoluteStrokeWidth strokeWidth={strokeWidth} className={cx("shrink-0", THUMBNAIL_TONES[tone].icon)} />;
}

export function InstructorLine({ name, initials, avatarTone = "subtle" }: { name: string; initials: string; avatarTone?: "subtle" | "accent" }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        className={cx(
          "inline-flex size-6 shrink-0 select-none items-center justify-center",
          avatarTone === "accent"
            ? "rounded-eb-sm bg-accent text-[12px] leading-3 font-semibold text-ink-inverse"
            : "rounded-[7px] bg-selected text-[12px] leading-4 font-normal text-link",
        )}
      >
        {initials}
      </span>
      <span className="wrap-anywhere text-[14px] leading-5 text-ink-secondary" title={name}>
        {name}
      </span>
    </span>
  );
}
