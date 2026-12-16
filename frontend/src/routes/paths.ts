import type { Role } from "@/types";

export const PATHS = {
  HOME: "/",
  SERVER_ERROR: "/500",

  AUTH: {
    LOGIN: "/login",
    REGISTER: "/register",
    FORGOT_PASSWORD: "/forgot-password",
    RESET_PASSWORD: "/reset-password",
    OAUTH_CALLBACK: "/auth/oauth/callback",
    ADMIN_LOGIN: "/admin/login",
  },

  LECTURER: {
    ROOT: "/lecturer",
    DASHBOARD: "/lecturer/dashboard",
    PENDING_VERIFICATION: "/lecturer/pending-verification",
    COURSES: "/lecturer/courses",
    COURSE_DETAIL: "/lecturer/courses/:courseId",
    COURSE_MATERIALS: "/lecturer/courses/:courseId/materials",
    MATERIAL_SOURCES: "/lecturer/courses/:courseId/materials/:materialId/rag",
    COURSE_CASES: "/lecturer/courses/:courseId/cases",
    CASES: "/lecturer/cases",
    AI_STUDIO: "/lecturer/ai-studio",
    CASE_REVIEW: "/lecturer/cases/:caseId/review",
    CASE_RUBRIC: "/lecturer/cases/:caseId/rubric",
    CASE_FEEDBACK: "/lecturer/cases/:caseId/feedback",
    RUBRIC: "/lecturer/rubric",
    FEEDBACK: "/lecturer/feedback",
    FEEDBACK_DETAIL: "/lecturer/feedback/:submissionId",
    STATISTICS: "/lecturer/statistics",
    PROFILE: "/lecturer/profile",
    SETTINGS: "/lecturer/settings",
    FORBIDDEN: "/lecturer/403",
  },

  STUDENT: {
    ROOT: "/student",
    DESK: "/student/desk",
    COURSES: "/student/courses",
    COURSE_DETAIL: "/student/courses/:courseId",
    HISTORY: "/student/history",
    BRANCHING_PLAY: "/student/cases/:caseId/branching-play",
    BRANCHING_REVIEW: "/student/cases/:caseId/attempt/:attemptId/review",
    REFLECTION: "/student/cases/:caseId/attempt/:attemptId/reflect",
    CASE_HISTORY: "/student/cases/:caseId/history",
    REVIEW_STUDY: "/student/cases/:caseId/review-study",
    REVIEW_FEEDBACK: "/student/cases/:caseId/review-study/:submissionId/feedback",
    CHALLENGE: "/student/cases/:caseId/challenge/:sessionId",
    PROFILE: "/student/profile",
    SETTINGS: "/student/settings",
    FORBIDDEN: "/student/403",
  },

  ADMIN: {
    ROOT: "/admin",
    DASHBOARD: "/admin/dashboard",
    USERS: "/admin/users",
    COURSES: "/admin/courses",
    CASES: "/admin/cases",
    RUBRIC: "/admin/rubric",
    RESEARCH: "/admin/research",
    CASE_RUBRIC: "/admin/rubric/:caseId",
    LOGS: "/admin/logs",
    AI_SERVICE: "/admin/ai-service",
    SETTINGS: "/admin/settings",
    PROFILE: "/admin/profile",
    FORBIDDEN: "/admin/403",
  },
} as const;

export const ROLE_HOME: Record<Role, string> = {
  LECTURER: PATHS.LECTURER.DASHBOARD,
  STUDENT: PATHS.STUDENT.ROOT,
  ADMIN: PATHS.ADMIN.DASHBOARD,
};

export const ROLE_ROOT: Record<Role, string> = {
  LECTURER: PATHS.LECTURER.ROOT,
  STUDENT: PATHS.STUDENT.ROOT,
  ADMIN: PATHS.ADMIN.ROOT,
};

type ParamValue = string | number | null | undefined;

export function buildPath(pattern: string, params: Record<string, ParamValue> = {}): string {
  return pattern.replace(/:([A-Za-z0-9_]+)/g, (_, key: string) => {
    const value = params[key];
    if (value === undefined || value === null || value === "") {
      throw new Error(`buildPath: missing param "${key}" for "${pattern}"`);
    }
    return encodeURIComponent(String(value));
  });
}

export function withQuery(path: string, query: Record<string, ParamValue | boolean>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${path}?${qs}` : path;
}
