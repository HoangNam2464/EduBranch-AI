import { buildPath, PATHS, withQuery } from "@/routes/paths";

export type CourseSwitcherTab = "overview" | "materials" | "cases" | "feedback" | "statistics";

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
