/**
 * EduBranch AI — App shell route logic (pure, unit-tested).
 *
 * Decides, from the current URL, which sidebar menu to show, which item is
 * active and which page title the header shows. Mirrors Figma page EduBranch AI – Screens:
 * - Lecturer: Dashboard · Khóa học · Case Study · Phản hồi sinh viên
 *   (profile 09.1 has no active item).
 * - Student: Bàn học · Khóa học của tôi (consistent 2-item global sidebar across all /student/* routes).
 * - Admin: 8 items (10.x).
 */

import { matchPath } from "react-router-dom";
import { PATHS } from "@/routes/paths";
import type { ShellNavContext } from "@/layouts/shell/ShellTitleContext";
import type { Role } from "@/types";

/** Lucide icon names used by the sidebar (mapped to components in Sidebar.tsx). */
export type ShellIconName =
  | "book-open"
  | "git-branch"
  | "message-square"
  | "chart-column"
  | "layout-dashboard"
  | "key-round"
  | "users"
  | "flask-conical"
  | "file-text"
  | "cpu"
  | "sliders-horizontal"
  | "compass"
  | "rotate-ccw"
  | "square-pen"
  | "pen-line"
  | "user-check";

export interface ShellNavItem {
  id: string;
  labelKey: string;
  icon: ShellIconName;
  /** Target URL; null when the destination does not exist yet (item is disabled). */
  to: string | null;
  active: boolean;
  /** Tooltip / screen-reader hint shown when the item is disabled. */
  disabledHintKey?: string;
}

export interface ShellNav {
  workspaceKey: string;
  items: ShellNavItem[];
}

export interface ShellLocation {
  pathname: string;
  search: string;
}

const startsWithPath = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

const match = (pattern: string, pathname: string) => matchPath({ path: pattern, end: true }, pathname);

function lecturerNav({ pathname }: ShellLocation): ShellNav {
  const L = PATHS.LECTURER;
  const onCaseFeedback = Boolean(match(L.CASE_FEEDBACK, pathname));
  return {
    workspaceKey: "shell.workspace.lecturer",
    items: [
      {
        id: "dashboard",
        labelKey: "shell.titles.lecturerDashboard",
        icon: "layout-dashboard",
        to: L.DASHBOARD,
        active: pathname === L.ROOT || startsWithPath(pathname, L.DASHBOARD),
      },
      {
        id: "courses",
        labelKey: "nav.lecturer.courses",
        icon: "book-open",
        to: L.COURSES,
        active: startsWithPath(pathname, L.COURSES),
      },
      {
        id: "cases",
        labelKey: "nav.lecturer.cases",
        icon: "git-branch",
        to: L.CASES,
        active:
          (startsWithPath(pathname, L.CASES) && !onCaseFeedback) ||
          startsWithPath(pathname, L.AI_STUDIO) ||
          startsWithPath(pathname, L.RUBRIC),
      },
      {
        id: "feedback",
        labelKey: "nav.lecturer.feedback",
        icon: "message-square",
        to: L.FEEDBACK,
        active: startsWithPath(pathname, L.FEEDBACK) || onCaseFeedback,
      },
    ],
  };
}

function adminNav({ pathname }: ShellLocation): ShellNav {
  const A = PATHS.ADMIN;
  const item = (id: string, labelKey: string, icon: ShellIconName, to: string, active = startsWithPath(pathname, to)) => ({
    id,
    labelKey,
    icon,
    to,
    active,
  });
  return {
    workspaceKey: "shell.workspace.admin",
    items: [
      item("dashboard", "nav.admin.dashboard", "layout-dashboard", A.DASHBOARD, pathname === A.ROOT || startsWithPath(pathname, A.DASHBOARD)),
      item("users", "nav.admin.users", "users", A.USERS),
      item("courses", "nav.admin.courses", "book-open", A.COURSES),
      item("cases", "nav.admin.cases", "git-branch", A.CASES),
      item("rubric", "nav.admin.rubric", "flask-conical", A.RUBRIC, startsWithPath(pathname, A.RUBRIC) || startsWithPath(pathname, A.RESEARCH)),
      item("logs", "nav.admin.logs", "file-text", A.LOGS),
      item("aiService", "nav.admin.aiService", "cpu", A.AI_SERVICE),
      item("settings", "nav.admin.settings", "sliders-horizontal", A.SETTINGS),
    ],
  };
}

function studentNav({ pathname }: ShellLocation, _navContext: ShellNavContext = {}): ShellNav {
  const S = PATHS.STUDENT;
  return {
    workspaceKey: "shell.workspace.student",
    items: [
      {
        id: "desk",
        labelKey: "nav.student.desk",
        icon: "layout-dashboard",
        to: S.ROOT,
        active: pathname === S.ROOT || startsWithPath(pathname, S.DESK),
      },
      {
        id: "courses",
        labelKey: "nav.student.courses",
        icon: "book-open",
        to: S.COURSES,
        active: startsWithPath(pathname, S.COURSES) || startsWithPath(pathname, "/student/cases"),
      },
    ],
  };
}

/** Sidebar menu for a role at the given location. */
export function resolveShellNav(role: Role, location: ShellLocation, navContext: ShellNavContext = {}): ShellNav {
  if (role === "LECTURER") return lecturerNav(location);
  if (role === "ADMIN") return adminNav(location);
  return studentNav(location, navContext);
}

/** [pattern, title key] — first match wins; patterns are matched exactly. */
const TITLE_TABLE: Array<[string, string]> = [
  [PATHS.LECTURER.ROOT, "shell.titles.lecturerDashboard"],
  [PATHS.LECTURER.DASHBOARD, "shell.titles.lecturerDashboard"],
  [PATHS.LECTURER.COURSES, "shell.titles.courses"],
  [PATHS.LECTURER.COURSE_DETAIL, "shell.titles.courseDetail"],
  [PATHS.LECTURER.COURSE_MATERIALS, "shell.titles.courseDetail"],
  [PATHS.LECTURER.MATERIAL_SOURCES, "shell.titles.materialSources"],
  [PATHS.LECTURER.COURSE_CASES, "shell.titles.cases"],
  [PATHS.LECTURER.CASES, "shell.titles.cases"],
  [PATHS.LECTURER.AI_STUDIO, "shell.titles.aiStudio"],
  [PATHS.LECTURER.CASE_REVIEW, "shell.titles.caseEditor"],
  [PATHS.LECTURER.CASE_RUBRIC, "shell.titles.rubric"],
  [PATHS.LECTURER.RUBRIC, "shell.titles.rubric"],
  [PATHS.LECTURER.CASE_FEEDBACK, "shell.titles.feedbackQueue"],
  [PATHS.LECTURER.FEEDBACK, "shell.titles.feedbackQueue"],
  [PATHS.LECTURER.FEEDBACK_DETAIL, "shell.titles.feedbackDetail"],
  [PATHS.LECTURER.STATISTICS, "shell.titles.statistics"],
  [PATHS.LECTURER.PROFILE, "shell.titles.profile"],
  [PATHS.LECTURER.SETTINGS, "shell.titles.profile"],

  [PATHS.STUDENT.ROOT, "shell.titles.desk"],
  [PATHS.STUDENT.DESK, "shell.titles.desk"],
  [PATHS.STUDENT.COURSES, "shell.titles.myCourses"],
  [PATHS.STUDENT.COURSE_DETAIL, "shell.titles.courseDetail"],
  [PATHS.STUDENT.HISTORY, "shell.titles.attemptHistory"],
  [PATHS.STUDENT.CASE_HISTORY, "shell.titles.attemptHistory"],
  [PATHS.STUDENT.BRANCHING_PLAY, "shell.titles.case"],
  [PATHS.STUDENT.BRANCHING_REVIEW, "shell.titles.journeyReview"],
  [PATHS.STUDENT.CHALLENGE, "shell.titles.journeyReview"],
  [PATHS.STUDENT.REFLECTION, "shell.titles.reflection"],
  [PATHS.STUDENT.REVIEW_STUDY, "shell.titles.reviewStudy"],
  [PATHS.STUDENT.REVIEW_FEEDBACK, "shell.titles.reviewStudy"],
  [PATHS.STUDENT.PROFILE, "shell.titles.profile"],
  [PATHS.STUDENT.SETTINGS, "shell.titles.profile"],

  [PATHS.ADMIN.ROOT, "shell.titles.adminDashboard"],
  [PATHS.ADMIN.DASHBOARD, "shell.titles.adminDashboard"],
  [PATHS.ADMIN.USERS, "shell.titles.adminUsers"],
  [PATHS.ADMIN.COURSES, "shell.titles.adminCourses"],
  [PATHS.ADMIN.CASES, "shell.titles.adminCases"],
  [PATHS.ADMIN.RUBRIC, "shell.titles.adminRubric"],
  [PATHS.ADMIN.RESEARCH, "shell.titles.adminRubric"],
  [PATHS.ADMIN.CASE_RUBRIC, "shell.titles.adminRubric"],
  [PATHS.ADMIN.LOGS, "shell.titles.adminLogs"],
  [PATHS.ADMIN.AI_SERVICE, "shell.titles.adminAiService"],
  [PATHS.ADMIN.SETTINGS, "shell.titles.adminSettings"],
  [PATHS.ADMIN.PROFILE, "shell.titles.profile"],
];

/**
 * Default header title key for a location. Screens that show a record name
 * (course, case) override it at runtime with useShellTitle().
 */
export function resolveTitleKey({ pathname }: ShellLocation): string | null {
  for (const [pattern, key] of TITLE_TABLE) {
    if (match(pattern, pathname)) return key;
  }
  return null;
}

/** Where "Hồ sơ", "Cài đặt" and sign-out lead for each role. */
export const ROLE_SHELL_LINKS: Record<Role, { profile: string; settings: string; signedOut: string }> = {
  LECTURER: { profile: PATHS.LECTURER.PROFILE, settings: PATHS.LECTURER.SETTINGS, signedOut: PATHS.AUTH.LOGIN },
  STUDENT: { profile: PATHS.STUDENT.PROFILE, settings: PATHS.STUDENT.SETTINGS, signedOut: PATHS.AUTH.LOGIN },
  ADMIN: { profile: PATHS.ADMIN.PROFILE, settings: PATHS.ADMIN.SETTINGS, signedOut: PATHS.AUTH.ADMIN_LOGIN },
};

/** Search placeholder per role (header search, Figma EB/Header Actions). */
export const ROLE_SEARCH_PLACEHOLDER: Record<Role, string> = {
  LECTURER: "shell.searchLabel",
  STUDENT: "shell.searchLabel",
  ADMIN: "shell.search.admin",
};

/** Avatar initials: first + last word of the name, ignoring academic titles. */
export function initialsOf(fullName: string | undefined | null): string {
  const words = (fullName ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .filter((w) => !/^(TS|ThS|PGS|GS|CN|KS)\.?$/i.test(w.replace(/\.$/, "")) && !/\.$/.test(w));
  if (words.length === 0) return "";
  const first = words[0][0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] ?? "" : "";
  return (first + last).toUpperCase();
}
