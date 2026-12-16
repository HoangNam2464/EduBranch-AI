import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  ChartColumn,
  FileText,
  GitBranch,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";
import { cx, FOCUS_RING, SPRING_PILL } from "@/components/ds";
import { PATHS } from "@/routes/paths";
import type { Course } from "@/types";
import { CourseQuickSwitcher } from "@/pages/courses/components/CourseQuickSwitcher";
import { resolveCourseTabTarget, type CourseSwitcherTab } from "@/pages/courses/components/CourseQuickSwitcher.helpers";

export type CourseWorkflowTab = CourseSwitcherTab;

export interface CourseWorkflowBarProps {
  courseId: string;
  courseCode?: string | null;
  courseName?: string | null;
  courses?: Course[];
  activeTab: CourseWorkflowTab;
  className?: string;
}

export function CourseWorkflowBar({
  courseId,
  courseCode,
  courseName,
  courses,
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
  }> = [
    {
      id: "overview",
      label: t("g2.courses.details.title"),
      to: resolveCourseTabTarget(courseId),
      icon: BookOpen,
    },
    {
      id: "materials",
      label: t("g2.courses.details.materials"),
      to: resolveCourseTabTarget(courseId, "materials"),
      icon: FileText,
    },
    {
      id: "cases",
      label: t("g2.courses.details.cases"),
      to: resolveCourseTabTarget(courseId, "cases"),
      icon: GitBranch,
    },
    {
      id: "feedback",
      label: t("nav.lecturer.feedback"),
      to: resolveCourseTabTarget(courseId, "feedback"),
      icon: MessageSquare,
    },
    {
      id: "statistics",
      label: t("nav.lecturer.statistics"),
      to: resolveCourseTabTarget(courseId, "statistics"),
      icon: ChartColumn,
    },
  ];

  return (
    <div
      className={cx(
        "flex flex-wrap items-center justify-between gap-2 rounded-eb-lg bg-surface p-3",
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2 max-sm:w-full">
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

        <span aria-hidden="true" className="hidden h-4 w-px shrink-0 bg-line sm:block" />

        <CourseQuickSwitcher
          className={courseCode && courseName && courseCode.toUpperCase() !== courseName.toUpperCase() ? "max-sm:[&>button>span[title]]:sr-only" : undefined}
          courseId={courseId}
          courseCode={courseCode}
          courseName={courseName}
          courses={courses}
          activeTab={activeTab}
        />
      </div>

      <nav
        aria-label={t("shell.breadcrumb")}
        className="inline-flex max-w-full flex-wrap items-center gap-1"
      >
        {tabs.map((tab) => {
          const active = tab.id === activeTab;
          const Icon = tab.icon;
          return (
            <Link
              key={tab.id}
              to={tab.to}
              aria-current={active ? "page" : undefined}
              className={cx(
                "relative inline-flex min-h-8 min-w-0 flex-auto items-center justify-center gap-1.5 rounded-eb-sm px-2 sm:px-3 text-[12.5px] leading-4 font-medium text-center transition-colors select-none",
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
              <Icon aria-hidden="true" size={14} strokeWidth={1.75} className="relative z-10 hidden shrink-0 sm:block" />
              <span className="relative z-10">{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
