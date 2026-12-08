import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, FileText, GitBranch, Sparkles, type LucideIcon } from "lucide-react";
import { cx, FOCUS_RING, SPRING_PILL } from "@/components/ds";
import { buildPath, PATHS, withQuery } from "@/routes/paths";

export type CourseWorkflowTab = "materials" | "cases" | "studio";

export interface CourseWorkflowBarProps {
  courseId: string;
  courseCode?: string | null;
  courseName?: string | null;
  activeTab: CourseWorkflowTab;
  className?: string;
}

export function CourseWorkflowBar({
  courseId,
  courseCode,
  courseName,
  activeTab,
  className,
}: CourseWorkflowBarProps) {
  const { t } = useTranslation();
  const reduced = useReducedMotion() ?? false;

  const tabs: Array<{
    id: CourseWorkflowTab;
    label: string;
    to: string;
    icon: LucideIcon;
    state?: Record<string, string>;
  }> = [
    {
      id: "materials",
      label: t("g2.courses.details.materials"),
      to: buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId }),
      icon: FileText,
    },
    {
      id: "cases",
      label: t("nav.lecturer.cases"),
      to: buildPath(PATHS.LECTURER.COURSE_CASES, { courseId }),
      icon: GitBranch,
    },
    {
      id: "studio",
      label: t("shell.titles.aiStudio"),
      to: withQuery(PATHS.LECTURER.AI_STUDIO, { courseId }),
      icon: Sparkles,
      state: { courseId },
    },
  ];

  return (
    <div
      className={cx(
        "flex flex-wrap items-center justify-between gap-3 rounded-eb-xl bg-surface px-4 py-2.5 shadow-eb-card",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Link
          to={PATHS.LECTURER.COURSES}
          className={cx(
            "inline-flex shrink-0 items-center gap-1.5 rounded-eb-md px-2 py-1 text-[13px] leading-5 font-medium whitespace-nowrap text-ink-secondary transition-colors hover:bg-canvas hover:text-ink",
            FOCUS_RING,
          )}
        >
          <ArrowLeft aria-hidden="true" size={15} strokeWidth={1.75} />
          <span>{t("nav.lecturer.courses")}</span>
        </Link>

        {(courseCode || courseName) && (
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-line" />
        )}

        {courseCode && (
          <span className="shrink-0 rounded-eb-sm bg-selected px-2 py-0.5 text-[12px] leading-4 font-semibold whitespace-nowrap text-link">
            {courseCode}
          </span>
        )}

        {courseName && (
          <span
            className="hidden max-w-[320px] truncate text-[13.5px] leading-5 font-medium text-ink sm:inline lg:max-w-[420px]"
            title={courseName}
          >
            {courseName}
          </span>
        )}
      </div>

      <nav
        aria-label={t("shell.breadcrumb")}
        className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-eb-md bg-canvas p-1"
      >
        {tabs.map((tab) => {
          const active = tab.id === activeTab;
          const Icon = tab.icon;
          return (
            <Link
              key={tab.id}
              to={tab.to}
              state={tab.state}
              aria-current={active ? "page" : undefined}
              className={cx(
                "relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-eb-sm px-3 text-[12.5px] leading-4 font-medium whitespace-nowrap transition-colors select-none",
                active ? "text-ink-inverse" : "text-ink-secondary hover:text-ink",
                FOCUS_RING,
              )}
            >
              {active && (
                <motion.span
                  aria-hidden="true"
                  layoutId={reduced ? undefined : `course-workflow-pill-${courseId}`}
                  transition={SPRING_PILL}
                  className="pointer-events-none absolute inset-0 rounded-eb-sm bg-primary shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_1px_2px_rgb(27_50_83/0.16)]"
                />
              )}
              <Icon aria-hidden="true" size={14} strokeWidth={1.75} className="relative z-10 shrink-0" />
              <span className="relative z-10">{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
