import { offeringLabel } from "@/pages/courses/courseLabel";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen, Check, ChevronDown } from "lucide-react";
import { cx, FOCUS_RING, SPRING_OVERLAY, StatusPill } from "@/components/ds";
import { buildPath, PATHS, withQuery } from "@/routes/paths";
import { courseService } from "@/services/courseService";
import type { Course } from "@/types";

export type CourseSwitcherTab = "overview" | "materials" | "cases" | "feedback" | "statistics";

export interface CourseQuickSwitcherProps {
  courseId: string;
  courseCode?: string | null;
  academicYear?: number | null;
  courseName?: string | null;
  courses?: Course[];
  onSelectCourse?: (nextCourseId: string) => void;
  activeTab?: CourseSwitcherTab;
  allowAllCourses?: boolean;
  allCoursesLabel?: string;
  placeholderLabel?: string;
  className?: string;
}

export function resolveCourseTabTarget(courseId: string, activeTab: CourseSwitcherTab = "overview"): string {
  const detailPath = buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId });
  switch (activeTab) {
    case "materials":
      return buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId });
    case "cases":
      return buildPath(PATHS.LECTURER.COURSE_CASES, { courseId });
    case "feedback":
      return withQuery(detailPath, { tab: "feedback" });
    case "statistics":
      return withQuery(detailPath, { tab: "statistics" });
    case "overview":
    default:
      return detailPath;
  }
}

export function CourseQuickSwitcher({
  courseId,
  courseCode,
  courseName,
  courses: providedCourses,
  onSelectCourse,
  activeTab = "overview",
  allowAllCourses = false,
  allCoursesLabel,
  placeholderLabel,
  className,
}: CourseQuickSwitcherProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const reduced = useReducedMotion() ?? false;
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [fetchedCourses, setFetchedCourses] = useState<Course[] | null>(null);
  const [loading, setLoading] = useState(false);

  const courses = providedCourses ?? fetchedCourses ?? [];

  useEffect(() => {
    if (providedCourses !== undefined || fetchedCourses !== null) return;
    let cancelled = false;
    setLoading(true);
    courseService
      .getMyCourses({ includeArchived: true })
      .then((list) => {
        if (!cancelled) setFetchedCourses(list);
      })
      .catch(() => {
        if (!cancelled) setFetchedCourses([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [providedCourses, fetchedCourses]);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const activeCourse = useMemo(
    () => (courseId ? courses.find((c) => c.id === courseId) : undefined),
    [courses, courseId],
  );

  const displayCode = courseCode ?? activeCourse?.courseCode ?? "";
  const displayName =
    courseName ??
    activeCourse?.name ??
    (allowAllCourses && !courseId
      ? (allCoursesLabel ?? t("g3.list.allCourses"))
      : (placeholderLabel ?? t("g3.studio.coursePlaceholder")));

  function handleSelect(nextId: string) {
    setOpen(false);
    if (nextId === courseId) return;
    if (onSelectCourse) {
      onSelectCourse(nextId);
      return;
    }
    if (nextId) {
      navigate(resolveCourseTabTarget(nextId, activeTab));
    } else {
      navigate(PATHS.LECTURER.COURSES);
    }
  }

  return (
    <div ref={containerRef} className={cx("relative inline-flex min-w-0 max-w-full", className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className={cx(
          "inline-flex h-9 min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-eb-md border px-2.5 text-left transition-colors",
          open
            ? "border-primary bg-selected/70 text-ink shadow-xs"
            : "border-line bg-surface text-ink hover:border-primary/40 hover:bg-canvas",
          FOCUS_RING,
        )}
      >
        <BookOpen aria-hidden="true" size={15} strokeWidth={1.85} className="shrink-0 text-primary" />
        {displayCode && displayCode.toUpperCase() !== displayName.toUpperCase() && (
          <span className="shrink-0 rounded-eb-sm bg-selected px-1.5 py-0.5 text-[11.5px] leading-4 font-semibold whitespace-nowrap text-link">
            {displayCode.toUpperCase()}
          </span>
        )}
        <span
          className={cx(
            "max-w-[200px] truncate text-[13px] leading-5 font-medium sm:max-w-[280px]",
            !courseId && !allowAllCourses ? "text-ink-secondary" : "text-ink",
          )}
          title={[displayName, offeringLabel(activeCourse)].filter(Boolean).join(" · ")}
        >
          {offeringLabel(activeCourse) && `${offeringLabel(activeCourse)} · `}
          {displayCode.toUpperCase() === displayName.toUpperCase() ? displayCode.toUpperCase() : displayName}
        </span>
        <ChevronDown
          aria-hidden="true"
          size={14}
          strokeWidth={1.9}
          className={cx(
            "ml-0.5 shrink-0 text-ink-secondary transition-transform duration-150",
            open && "rotate-180 text-primary",
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="listbox"
            aria-label={t("nav.lecturer.courses")}
            initial={reduced ? false : { opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 2, scale: 0.98 }}
            transition={SPRING_OVERLAY}
            className="absolute top-full left-0 z-40 mt-1.5 flex w-[320px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-eb-lg border border-line bg-surface shadow-eb-dialog"
          >
            <div className="border-b border-line-soft bg-canvas/70 px-3 py-2">
              <p className="text-[11px] leading-4 font-semibold tracking-[0.04em] text-ink-secondary uppercase">
                {t("nav.lecturer.courses")}
              </p>
            </div>

            <div className="flex max-h-[264px] flex-col gap-0.5 overflow-y-auto p-1.5 [scrollbar-width:thin]">
              {allowAllCourses && (
                <button
                  type="button"
                  role="option"
                  aria-selected={!courseId}
                  onClick={() => handleSelect("")}
                  className={cx(
                    "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-eb-md px-2.5 py-2 text-left text-[13px] leading-5 transition-colors",
                    !courseId
                      ? "bg-selected font-semibold text-link"
                      : "text-ink hover:bg-canvas",
                    FOCUS_RING,
                  )}
                >
                  <span className="truncate">{allCoursesLabel ?? t("g3.list.allCourses")}</span>
                  {!courseId && <Check aria-hidden="true" size={14} strokeWidth={2.2} className="shrink-0 text-primary" />}
                </button>
              )}

              {loading && courses.length === 0 ? (
                <p className="px-2.5 py-3 text-[12.5px] leading-4 text-ink-secondary">{t("common.loading")}</p>
              ) : courses.length === 0 ? (
                <p className="px-2.5 py-3 text-[12.5px] leading-4 text-ink-secondary">
                  {t("states.empty.courses.title")}
                </p>
              ) : (
                courses.map((item) => {
                  const selected = item.id === courseId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => handleSelect(item.id)}
                      className={cx(
                        "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-eb-md px-2.5 py-2 text-left transition-colors",
                        selected ? "bg-selected text-link" : "text-ink hover:bg-canvas",
                        FOCUS_RING,
                      )}
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        {item.courseCode && item.courseCode.toUpperCase() !== item.name.toUpperCase() && (
                          <span className="shrink-0 rounded-eb-sm bg-primary-subtle px-1.5 py-0.5 text-[11px] leading-4 font-semibold whitespace-nowrap text-primary">
                            {item.courseCode.toUpperCase()}
                          </span>
                        )}
                        <span className={cx("min-w-0 text-[13px] leading-5", selected ? "font-semibold" : "font-medium")}>
                          <span className="block truncate">{item.courseCode?.toUpperCase() === item.name.toUpperCase() ? item.name.toUpperCase() : item.name}</span>
                          {offeringLabel(item) && <span className="block whitespace-normal break-words text-xs">{offeringLabel(item)}</span>}
                        </span>
                        {!item.active && (
                          <StatusPill tone="neutral" size="xs">
                            {t("g2.courses.statusInactive")}
                          </StatusPill>
                        )}
                      </span>
                      {selected && (
                        <Check aria-hidden="true" size={14} strokeWidth={2.2} className="shrink-0 text-primary" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="border-t border-line-soft bg-canvas/50 px-2 py-1.5">
              <Link
                to={PATHS.LECTURER.COURSES}
                onClick={() => setOpen(false)}
                className={cx(
                  "flex items-center justify-between rounded-eb-md px-2.5 py-1.5 text-[12.5px] leading-4 font-medium text-link transition-colors hover:bg-selected/70",
                  FOCUS_RING,
                )}
              >
                <span>{t("g4.dashboard.coursesSection.viewAll")}</span>
                <ArrowRight aria-hidden="true" size={13} strokeWidth={1.9} />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
