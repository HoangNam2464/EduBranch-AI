/**
 * EduBranch AI — Course Service
 * Lecturer course operations (backend `CourseController`, prefix /courses): list, read,
 * create, update, archive, restore, and invite-code management.
 * Student course operations: join by invite code, my courses, and student desk dashboard.
 */

import apiClient from "@/services/apiClient";
import { PATHS, buildPath } from "@/routes/paths";
import { Course } from "@/types";
import { toCourse, type CourseRow, type EnrolledCourse } from "@/services/mappers/course";
import { invalidateLecturerCourseCases } from "@/pages/statistics/useLecturerCourseCases";

export interface CreateCourseRequest {
  name: string;
  description?: string;
  courseCode: string;
}

export interface UpdateCourseRequest {
  name?: string;
  description?: string;
  courseCode: string;
}

export type CourseFormValidationIssue = "nameRequired" | "codeRequired" | "codeMaxLength";

export interface ValidatedCourseFormResult {
  valid: boolean;
  errors: {
    name?: CourseFormValidationIssue;
    code?: CourseFormValidationIssue;
  };
  payload: {
    name: string;
    courseCode: string;
    description?: string;
  };
}

/**
 * Shared client-side validation & normalization for Create / Edit Course modals (Spec 022 B1).
 * Enforces trimmed `name` (>= 2 chars) and mandatory trimmed `courseCode` (1..32 chars).
 */
export function validateCourseModalInput(raw: {
  name: string;
  courseCode: string;
  description?: string;
}): ValidatedCourseFormResult {
  const trimmedName = (raw.name ?? "").trim();
  const trimmedCode = (raw.courseCode ?? "").trim();
  const trimmedDescription = (raw.description ?? "").trim();

  const errors: ValidatedCourseFormResult["errors"] = {};
  if (trimmedName.length < 2) {
    errors.name = "nameRequired";
  }
  if (trimmedCode.length === 0) {
    errors.code = "codeRequired";
  } else if (trimmedCode.length > 32) {
    errors.code = "codeMaxLength";
  }

  return {
    valid: !errors.name && !errors.code,
    errors,
    payload: {
      name: trimmedName,
      courseCode: trimmedCode,
      description: trimmedDescription || undefined,
    },
  };
}

export interface StudentDashboardCase {
  id: string;
  title: string;
  description: string | null;
  learning_mode: string;
  learningMode?: string;
  course_id: string;
  status: string;
  course_name: string;
  course_code: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Resolves the direct Student Desk destination for a published case (`UI-SD-02` / `RUN-03`):
 * `REVIEW_STUDY` cases open `/student/cases/:caseId/review-study` directly instead of routing
 * through `/branching-play`.
 */
export function resolveStudentDeskCasePath(caseItem: {
  id: string;
  learning_mode?: string | null;
  learningMode?: string | null;
}): string {
  const mode = (caseItem.learning_mode ?? caseItem.learningMode ?? "BRANCHING_STUDY").toUpperCase();
  return mode === "REVIEW_STUDY"
    ? buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId: caseItem.id })
    : buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: caseItem.id });
}

export interface StudentDashboardAttempt {
  id: string;
  case_id: string;
  attempt_number: number;
  current_node_id: string;
  is_completed: boolean;
  started_at: string;
  completed_at: string | null;
  case_title: string;
  course_name: string;
}

export interface StudentDashboardData {
  enrolledCourses: EnrolledCourse[];
  recentCases: StudentDashboardCase[];
  activeCases: StudentDashboardAttempt[];
  stats: {
    totalEnrolled: number;
    totalActiveCases: number;
    totalPublishedCases: number;
  };
}

interface StudentDashboardRow {
  enrolledCourses: CourseRow[];
  recentCases: StudentDashboardCase[];
  activeCases: StudentDashboardAttempt[];
  stats: {
    totalEnrolled: number;
    totalActiveCases: number;
    totalPublishedCases: number;
  };
}

export interface InviteCodeResult {
  inviteCode: string | null;
  isActive: boolean;
}

type Envelope<T> = { status: string; data: T };

export const courseService = {
  /**
   * Courses owned by the signed-in lecturer (`GET /courses`, LECTURER only).
   * Defaults to active courses (`includeArchived` omitted); pass `{ includeArchived: true }`
   * on Course Management (`02.1`) to display and restore archived courses.
   */
  async getMyCourses(options?: { includeArchived?: boolean }): Promise<Course[]> {
    const res = options?.includeArchived
      ? await apiClient.get<Envelope<CourseRow[]>>("/courses", {
          params: { includeArchived: "true" },
        })
      : await apiClient.get<Envelope<CourseRow[]>>("/courses");
    return res.data.data.map(toCourse);
  },

  async getCourseById(courseId: string): Promise<Course> {
    const res = await apiClient.get<Envelope<CourseRow>>(`/courses/${courseId}`);
    return toCourse(res.data.data);
  },

  async createCourse(data: CreateCourseRequest): Promise<Course> {
    const res = await apiClient.post<Envelope<CourseRow>>("/courses", data);
    invalidateLecturerCourseCases();
    return toCourse(res.data.data);
  },

  async updateCourse(courseId: string, data: UpdateCourseRequest): Promise<Course> {
    const res = await apiClient.put<Envelope<CourseRow>>(`/courses/${courseId}`, data);
    invalidateLecturerCourseCases();
    return toCourse(res.data.data);
  },

  /**
   * Archives a course (`PATCH /courses/:courseId/archive`, owner lecturer, idempotent).
   * Materials and cases are preserved; editing, material uploads, and case generation return 409 until restored.
   */
  async archiveCourse(courseId: string): Promise<Course> {
    const res = await apiClient.patch<Envelope<CourseRow>>(`/courses/${courseId}/archive`);
    invalidateLecturerCourseCases();
    return toCourse(res.data.data);
  },

  /**
   * Restores an archived course (`PATCH /courses/:courseId/restore`, owner lecturer, Spec 022 B6).
   */
  async restoreCourse(courseId: string): Promise<Course> {
    const res = await apiClient.patch<Envelope<CourseRow>>(`/courses/${courseId}/restore`);
    invalidateLecturerCourseCases();
    return toCourse(res.data.data);
  },

  // ============================================================================
  // Student Portal Operations (BE-029 / FE-028)
  // ============================================================================

  /** Enroll current student into course via invite code (`POST /courses/enroll`). */
  async enrollCourse(inviteCode: string): Promise<EnrolledCourse> {
    const res = await apiClient.post<Envelope<CourseRow>>("/courses/enroll", { inviteCode });
    return toCourse(res.data.data);
  },

  /** Get enrolled courses for student (`GET /student/courses`). */
  async getStudentCourses(): Promise<EnrolledCourse[]> {
    const res = await apiClient.get<Envelope<CourseRow[]>>("/student/courses");
    return res.data.data.map(toCourse);
  },

  /** Get student dashboard data (`GET /student/dashboard`). */
  async getStudentDashboard(): Promise<StudentDashboardData> {
    const res = await apiClient.get<Envelope<StudentDashboardRow>>("/student/dashboard");
    const recentCases = (res.data.data.recentCases ?? []).map((cs) => {
      const normalizedMode = cs.learning_mode ?? cs.learningMode ?? "BRANCHING_STUDY";
      return {
        ...cs,
        learning_mode: normalizedMode,
        learningMode: normalizedMode,
      };
    });
    return {
      enrolledCourses: res.data.data.enrolledCourses.map(toCourse),
      recentCases,
      activeCases: res.data.data.activeCases,
      stats: res.data.data.stats,
    };
  },

  // ============================================================================
  // Lecturer Invite Code Operations
  // ============================================================================

  /** Get or generate invite code for course (`GET /courses/:courseId/invite-code`). */
  async getInviteCode(courseId: string): Promise<InviteCodeResult> {
    const res = await apiClient.get<Envelope<InviteCodeResult>>(`/courses/${courseId}/invite-code`);
    return res.data.data;
  },

  /** Rotate invite code for course (`POST /courses/:courseId/invite-code`). */
  async rotateInviteCode(courseId: string): Promise<InviteCodeResult> {
    const res = await apiClient.post<Envelope<InviteCodeResult>>(`/courses/${courseId}/invite-code`);
    return res.data.data;
  },

  /** Disable invite code for course (`DELETE /courses/:courseId/invite-code`). */
  async disableInviteCode(courseId: string): Promise<InviteCodeResult> {
    const res = await apiClient.delete<Envelope<InviteCodeResult>>(`/courses/${courseId}/invite-code`);
    return res.data.data;
  },
};
