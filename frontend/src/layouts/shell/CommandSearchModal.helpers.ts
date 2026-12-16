import { matchPath } from "react-router-dom";
import type { ShellIconName } from "@/layouts/shell/shellRoutes";
import { PATHS, withQuery } from "@/routes/paths";
import type { Role } from "@/types";

export interface CommandItem {
  id: string;
  group: "filter" | "nav" | "courses" | "cases" | "users";
  title: string;
  subtitle?: string;
  badge?: string;
  to: string;
  shellIcon?: ShellIconName;
}

const INLINE_QUERY_PATTERNS: readonly string[] = [
  PATHS.ADMIN.COURSES,
  PATHS.ADMIN.CASES,
  PATHS.ADMIN.USERS,
  PATHS.LECTURER.COURSES,
  PATHS.LECTURER.COURSE_DETAIL,
  PATHS.LECTURER.CASES,
  PATHS.LECTURER.COURSE_CASES,
  PATHS.STUDENT.ROOT,
  PATHS.STUDENT.DESK,
  PATHS.STUDENT.COURSES,
];

export function supportsInlineQueryFilter(pathname: string): boolean {
  return INLINE_QUERY_PATTERNS.some((pattern) => Boolean(matchPath({ path: pattern, end: true }, pathname)));
}

export function buildRoleNavCommands(
  role: Role,
  t: (key: string) => string,
): CommandItem[] {
  if (role === "ADMIN") {
    const A = PATHS.ADMIN;
    return [
      { id: "nav-admin-dashboard", group: "nav", title: t("shell.titles.adminDashboard"), to: A.DASHBOARD, shellIcon: "layout-dashboard" },
      { id: "nav-admin-users", group: "nav", title: t("shell.titles.adminUsers"), to: A.USERS, shellIcon: "users" },
      { id: "nav-admin-courses", group: "nav", title: t("shell.titles.adminCourses"), to: A.COURSES, shellIcon: "book-open" },
      { id: "nav-admin-cases", group: "nav", title: t("shell.titles.adminCases"), to: A.CASES, shellIcon: "git-branch" },
      { id: "nav-admin-rubric", group: "nav", title: t("shell.titles.adminRubric"), to: A.RUBRIC, shellIcon: "flask-conical" },
      { id: "nav-admin-logs", group: "nav", title: t("shell.titles.adminLogs"), to: A.LOGS, shellIcon: "file-text" },
      { id: "nav-admin-ai", group: "nav", title: t("shell.titles.adminAiService"), to: A.AI_SERVICE, shellIcon: "cpu" },
      { id: "nav-admin-settings", group: "nav", title: t("shell.titles.adminSettings"), to: A.SETTINGS, shellIcon: "sliders-horizontal" },
      { id: "nav-admin-profile", group: "nav", title: t("shell.titles.profile"), to: A.PROFILE, shellIcon: "user-check" },
    ];
  }

  if (role === "LECTURER") {
    const L = PATHS.LECTURER;
    return [
      { id: "nav-lec-dashboard", group: "nav", title: t("shell.titles.lecturerDashboard"), to: L.DASHBOARD, shellIcon: "layout-dashboard" },
      { id: "nav-lec-courses", group: "nav", title: t("shell.titles.courses"), to: L.COURSES, shellIcon: "book-open" },
      { id: "nav-lec-studio", group: "nav", title: t("shell.titles.aiStudio"), to: L.AI_STUDIO, shellIcon: "cpu" },
      { id: "nav-lec-cases", group: "nav", title: t("shell.titles.cases"), to: L.CASES, shellIcon: "git-branch" },
      { id: "nav-lec-feedback", group: "nav", title: t("shell.titles.feedbackQueue"), to: L.FEEDBACK, shellIcon: "message-square" },
      { id: "nav-lec-stats", group: "nav", title: t("shell.titles.statistics"), to: L.STATISTICS, shellIcon: "chart-column" },
      { id: "nav-lec-rubric", group: "nav", title: t("shell.titles.rubric"), to: L.RUBRIC, shellIcon: "flask-conical" },
      { id: "nav-lec-profile", group: "nav", title: t("shell.titles.profile"), to: L.PROFILE, shellIcon: "user-check" },
    ];
  }

  const S = PATHS.STUDENT;
  return [
    { id: "nav-stu-desk", group: "nav", title: t("shell.titles.desk"), to: S.ROOT, shellIcon: "layout-dashboard" },
    { id: "nav-stu-courses", group: "nav", title: t("shell.titles.myCourses"), to: S.COURSES, shellIcon: "book-open" },
    { id: "nav-stu-join", group: "nav", title: t("shell.titles.joinClass"), to: withQuery(S.COURSES, { join: true }), shellIcon: "key-round" },
    { id: "nav-stu-profile", group: "nav", title: t("shell.titles.profile"), to: S.PROFILE, shellIcon: "user-check" },
  ];
}
