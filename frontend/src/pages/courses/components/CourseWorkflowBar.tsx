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
import { buildPath, PATHS, withQuery } from "@/routes/paths";
import type { Course } from "@/types";
import {
  CourseQuickSwitcher,
  type CourseSwitcherTab,
} from "@/pages/courses/components/CourseQuickSwitcher";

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
  const detailPath = buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId });

  const tabs: Array<{
    id: CourseWorkflowTab;
    label: string;
    to: string;
    icon: LucideIcon;
  }> = [
    {
      id: "overview",
      label: t("g2.courses.details.title"),
      to: detailPath,
      icon: BookOpen,
    },
    {
      id: "materials",
      label: t("g2.courses.details.materials"),
      to: withQuery(detailPath, { tab: "materials" }),
      icon: FileText,
    },
    {
      id: "cases",
      label: t("g2.courses.details.cases"),
      to: withQuery(detailPath, { tab: "cases" }),
      icon: GitBranch,
    },
    {
      id: "feedback",
      label: t("nav.lecturer.feedback"),
      to: withQuery(detailPath, { tab: "feedback" }),
      icon: MessageSquare,
    },
    {
      id: "statistics",
      label: t("nav.lecturer.statistics"),
      to: withQuery(detailPath, { tab: "statistics" }),
      icon: ChartColumn,
    },
  ];

  return (
    <div
      className={cx(
        "flex flex-wrap items-center justify-between gap-3 rounded-eb-xl bg-surface px-4 py-2.5 shadow-eb-card",
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2.5">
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

        <span aria-hidden="true" className="h-4 w-px shrink-0 bg-line" />

        <CourseQuickSwitcher
          courseId={courseId}
          courseCode={courseCode}
          courseName={courseName}
          courses={courses}
          activeTab={activeTab}
        />
      </div>

      <nav
        aria-label={t("shell.breadcrumb")}
        className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-eb-md bg-canvas p-1 [scrollbar-width:none]"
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
