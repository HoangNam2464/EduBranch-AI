import type { ElementType, ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { FileText, type LucideIcon } from "lucide-react";
import { StatusPill, type StatusPillTone } from "@/components/ds/StatusPill";
import { InstructorLine, ThumbnailIcon } from "@/components/ds/courseParts";
import { THUMBNAIL_TONES, type CourseThumbnailTone } from "@/components/ds/courseTones";
import { cx } from "@/components/ds/shared";

export type CourseNoteTone = "error" | "warning" | "info" | "neutral";

const NOTE_TONES: Record<CourseNoteTone, string> = {
  error: "text-error-text",
  warning: "text-warning-text",
  info: "text-note-info",
  neutral: "text-ink-secondary",
};

export interface CourseCardProps {
  title: string;
  code: string;
  academicYear?: string;
  createdOn?: string;
  statusLabel: string;
  statusTone?: StatusPillTone;
  instructorName: string;
  instructorInitials: string;
  thumbnailIcon: LucideIcon;
  thumbnailIconStrokeWidth?: number;
  thumbnailTone?: CourseThumbnailTone;
  documentsLabel: string;
  casesLabel: string;
  casesTone?: CourseNoteTone;
  note?: string;
  noteTone?: CourseNoteTone;
  selected?: boolean;
  onSelect?: () => void;
  to?: string;
  children?: ReactNode;
  titleAs?: ElementType;
  className?: string;
}

export function CourseCard({
  title,
  code,
  academicYear,
  createdOn,
  statusLabel,
  statusTone = "success",
  instructorName,
  instructorInitials,
  thumbnailIcon,
  thumbnailIconStrokeWidth = 1.7,
  thumbnailTone = "subtle",
  documentsLabel,
  casesLabel,
  casesTone = "neutral",
  note,
  noteTone = "error",
  selected = false,
  onSelect,
  to,
  children,
  titleAs: Title = "h3",
  className,
}: CourseCardProps) {
  const stretch = "text-left after:absolute after:inset-0 after:rounded-eb-lg focus-visible:outline-none";
  let titleNode = <>{title}</>;
  if (to !== undefined) {
    titleNode = (
      <Link to={to} aria-label={[title, academicYear].filter(Boolean).join(" · ")} className={cx(stretch, "cursor-pointer")} aria-current={selected ? "true" : undefined}>
        {title}
      </Link>
    );
  } else if (onSelect) {
    titleNode = (
      <button type="button" onClick={onSelect} aria-pressed={selected} className={cx(stretch, "cursor-pointer")}>
        {title}
      </button>
    );
  }

  const reduced = useReducedMotion() ?? false;

  return (
    <motion.article
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cx(
        "relative flex items-start gap-3.5 rounded-eb-lg bg-surface px-4 py-3.5",
        !!children && "h-full flex-wrap content-between",
        selected
          ? "shadow-[inset_0_0_0_1.5px_var(--color-primary)] bg-selected/35"
          : "shadow-eb-card hover:shadow-eb-hover transition-shadow duration-200",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
        className,
      )}
    >
      <div
        className={cx(
          "mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-eb-lg",
          THUMBNAIL_TONES[thumbnailTone].box,
        )}
      >
        <ThumbnailIcon icon={thumbnailIcon} size={22} strokeWidth={thumbnailIconStrokeWidth} tone={thumbnailTone} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className={cx("flex flex-wrap items-center justify-between gap-2", !children && "pr-9")}>
          <div className="flex min-w-0 flex-1 basis-52 flex-wrap items-center gap-2">
            {code && code.trim() !== title.trim() && (
              <StatusPill tone="info" size="xs">
                {code}
              </StatusPill>
            )}
            <Title className="min-w-0 wrap-anywhere text-[15px] leading-5 font-medium tracking-normal text-ink">
              {titleNode}
            </Title>
          </div>
          {academicYear && <span className="min-w-0 break-words text-xs font-medium text-link">{academicYear}</span>}
          <StatusPill tone={statusTone} size="xs">
            {statusLabel}
          </StatusPill>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <InstructorLine name={instructorName} initials={instructorInitials} />
            {createdOn && <span className="text-xs text-ink-secondary">{createdOn}</span>}
          </div>
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 text-[12px] leading-4">
            {documentsLabel && (
              <span className="flex items-center gap-1.5 whitespace-nowrap tabular-nums text-ink-secondary">
                <FileText aria-hidden="true" size={12} absoluteStrokeWidth strokeWidth={1.7} className="shrink-0 text-ink-muted" />
                {documentsLabel}
              </span>
            )}
            {casesLabel && (
              <span className={cx("whitespace-nowrap tabular-nums", NOTE_TONES[casesTone])}>
                {casesLabel}
              </span>
            )}
            {note && (
              <span className={cx("whitespace-nowrap font-medium", NOTE_TONES[noteTone])}>
                {note}
              </span>
            )}
          </div>
        </div>
      </div>
      {children && (
        <div className="relative flex basis-full flex-wrap gap-2 border-t border-line-soft pt-2">
          {children}
        </div>
      )}
    </motion.article>
  );
}
