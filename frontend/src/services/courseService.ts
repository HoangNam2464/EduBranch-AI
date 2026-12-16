/**
 * EduBranch AI — Course Service
 * Lecturer course operations (backend `CourseController`, prefix /courses): list, read,
 * create, update, archive, restore, and invite-code management.
 * Student course operations: join by invite code, my courses, and student desk dashboard.
 */

import apiClient from "@/services/apiClient";
import { PATHS, buildPath } from "@/routes/paths";
import type { Course, CourseStudentItem, LatePolicy } from "@/types";
import {
  toCourse,
  toCourseStudent,
  type CourseRow,
  type CourseStudentRow,
  type EnrolledCourse,
} from "@/services/mappers/course";
import { invalidateLecturerCourseCases } from "@/pages/statistics/useLecturerCourseCases";

export interface CreateCourseRequest {
  name: string;
  description?: string;
  courseCode: string;
  academicYear?: number | null;
  sectionCode?: string | null;
  semester?: number | null;
}

export interface UpdateCourseRequest {
  name?: string;
  description?: string;
  courseCode: string;
  academicYear?: number | null;
  sectionCode?: string | null;
  semester?: number | null;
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
 * Shared client-side validation & normalization for Create / Edit Course modals.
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
  courseId?: string;
  status: string;
  course_name: string;
  courseName?: string;
  course_code: string | null;
  courseCode?: string | null;
  due_at?: string | null;
  dueAt?: string | null;
  late_policy?: LatePolicy | string | null;
  latePolicy?: LatePolicy | string | null;
  version?: number;
  case_group_id?: string | null;
  caseGroupId?: string | null;
  is_completed_by_student?: boolean;
  isCompletedByStudent?: boolean;
  has_lecturer_feedback?: boolean;
  hasLecturerFeedback?: boolean;
  latest_completed_attempt_id?: string | null;
  latestCompletedAttemptId?: string | null;
  latest_feedback_attempt_id?: string | null;
  latestFeedbackAttemptId?: string | null;
  review_submission_id?: string | null;
  reviewSubmissionId?: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Resolves the direct Student Desk destination for a published case:
 * `REVIEW_STUDY` cases open `/student/cases/:caseId/review-study` directly instead of routing
 * through `/branching-play`.
 */
export function resolveStudentDeskCasePath(caseItem: {
  id: string;
  learning_mode?: string | null;
  learningMode?: string | null;
  has_lecturer_feedback?: boolean;
  hasLecturerFeedback?: boolean;
  latest_feedback_attempt_id?: string | null;
  latestFeedbackAttemptId?: string | null;
  latest_completed_attempt_id?: string | null;
  latestCompletedAttemptId?: string | null;
}): string {
  const mode = (caseItem.learning_mode ?? caseItem.learningMode ?? "BRANCHING_STUDY").toUpperCase();
  if (mode === "REVIEW_STUDY") {
    return buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId: caseItem.id });
  }
  const hasFeedback = Boolean(caseItem.has_lecturer_feedback ?? caseItem.hasLecturerFeedback);
  const feedbackAttemptId =
    caseItem.latest_feedback_attempt_id ??
    caseItem.latestFeedbackAttemptId ??
    caseItem.latest_completed_attempt_id ??
    caseItem.latestCompletedAttemptId ??
    null;
  if (hasFeedback && feedbackAttemptId) {
    return buildPath(PATHS.STUDENT.BRANCHING_REVIEW, {
      caseId: caseItem.id,
      attemptId: feedbackAttemptId,
    });
  }
  return buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: caseItem.id });
}

/**
 * Resolves the best 1-click destination on Student Desk:
 * - Branching Study with lecturer feedback -> Journey Review of `latest_feedback_attempt_id ?? latest_completed_attempt_id`
 * - Completed Branching Study with attemptId -> Journey Review (`/attempt/:attemptId/review`)
 * - Completed Review Study with lecturer feedback & submissionId -> Review Feedback (`/review-study/:submissionId/feedback`)
 * - Otherwise -> `resolveStudentDeskCasePath(caseItem)`
 */
export function resolveStudentDeskAssignmentPath(caseItem: {
  id: string;
  learning_mode?: string | null;
  learningMode?: string | null;
  is_completed_by_student?: boolean;
  isCompletedByStudent?: boolean;
  has_lecturer_feedback?: boolean;
  hasLecturerFeedback?: boolean;
  latest_completed_attempt_id?: string | null;
  latestCompletedAttemptId?: string | null;
  latest_feedback_attempt_id?: string | null;
  latestFeedbackAttemptId?: string | null;
  review_submission_id?: string | null;
  reviewSubmissionId?: string | null;
}): string {
  const mode = (caseItem.learning_mode ?? caseItem.learningMode ?? "BRANCHING_STUDY").toUpperCase();
  const isCompleted = Boolean(caseItem.is_completed_by_student ?? caseItem.isCompletedByStudent);
  const hasFeedback = Boolean(caseItem.has_lecturer_feedback ?? caseItem.hasLecturerFeedback);
  const completedAttemptId = caseItem.latest_completed_attempt_id ?? caseItem.latestCompletedAttemptId ?? null;
  const feedbackAttemptId = caseItem.latest_feedback_attempt_id ?? caseItem.latestFeedbackAttemptId ?? null;
  const attemptId = hasFeedback ? (feedbackAttemptId ?? completedAttemptId) : completedAttemptId;
  const submissionId = caseItem.review_submission_id ?? caseItem.reviewSubmissionId ?? null;

  if (mode === "REVIEW_STUDY") {
    if (isCompleted && hasFeedback && submissionId) {
      return buildPath(PATHS.STUDENT.REVIEW_FEEDBACK, { caseId: caseItem.id, submissionId });
    }
    return buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId: caseItem.id });
  }
  if ((isCompleted || hasFeedback) && attemptId) {
    return buildPath(PATHS.STUDENT.BRANCHING_REVIEW, { caseId: caseItem.id, attemptId });
  }
  return buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: caseItem.id });
}

export interface StudentDashboardAttempt {
  id: string;
  case_id: string;
  caseId?: string;
  attempt_number: number;
  current_node_id: string;
  is_completed: boolean;
  started_at: string;
  completed_at: string | null;
  case_title: string;
  course_name: string;
  course_id?: string;
  courseId?: string;
  course_code?: string | null;
  courseCode?: string | null;
  version?: number;
  due_at?: string | null;
  dueAt?: string | null;
  case_group_id?: string | null;
  caseGroupId?: string | null;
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

export interface Subject { code: string; name: string; active: boolean }

export interface InviteCodeResult {
  expiresAt?: string | null;
  inviteCode: string | null;
  isActive: boolean;
}

type Envelope<T> = { status: string; data: T };

export const courseService = {
  async subjects(): Promise<Subject[]> {
    return (await apiClient.get<Envelope<Subject[]>>("/courses/subjects")).data.data;
  },

  async saveSubject(subject: Subject): Promise<Subject> {
    return (await apiClient.put<Envelope<Subject>>("/courses/subjects", subject)).data.data;
  },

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
   * Restores an archived course (`PATCH /courses/:courseId/restore`, owner lecturer).
   */
  async restoreCourse(courseId: string): Promise<Course> {
    const res = await apiClient.patch<Envelope<CourseRow>>(`/courses/${courseId}/restore`);
    invalidateLecturerCourseCases();
    return toCourse(res.data.data);
  },

  // ============================================================================
  // Student Portal Operations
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
      const dueAt = cs.due_at ?? cs.dueAt ?? null;
      const latePolicy = cs.late_policy ?? cs.latePolicy ?? null;
      const version = typeof cs.version === "number" ? cs.version : Number(cs.version ?? 1) || 1;
      const caseGroupId = cs.case_group_id ?? cs.caseGroupId ?? cs.id;
      const isCompleted = Boolean(cs.is_completed_by_student ?? cs.isCompletedByStudent);
      const hasFeedback = Boolean(cs.has_lecturer_feedback ?? cs.hasLecturerFeedback);
      const latestCompletedAttemptId =
        cs.latest_completed_attempt_id ?? cs.latestCompletedAttemptId ?? null;
      const latestFeedbackAttemptId =
        cs.latest_feedback_attempt_id ?? cs.latestFeedbackAttemptId ?? null;
      const reviewSubmissionId = cs.review_submission_id ?? cs.reviewSubmissionId ?? null;

      return {
        ...cs,
        learning_mode: normalizedMode,
        learningMode: normalizedMode,
        courseId: cs.course_id ?? cs.courseId,
        courseName: cs.course_name ?? cs.courseName,
        courseCode: cs.course_code ?? cs.courseCode ?? null,
        due_at: dueAt,
        dueAt,
        late_policy: latePolicy,
        latePolicy,
        version,
        case_group_id: caseGroupId,
        caseGroupId,
        is_completed_by_student: isCompleted,
        isCompletedByStudent: isCompleted,
        has_lecturer_feedback: hasFeedback,
        hasLecturerFeedback: hasFeedback,
        latest_completed_attempt_id: latestCompletedAttemptId,
        latestCompletedAttemptId,
        latest_feedback_attempt_id: latestFeedbackAttemptId,
        latestFeedbackAttemptId,
        review_submission_id: reviewSubmissionId,
        reviewSubmissionId,
      };
    });
    const activeCases = (res.data.data.activeCases ?? []).map((att) => {
      const courseId = att.course_id ?? att.courseId;
      const courseCode = att.course_code ?? att.courseCode ?? null;
      const dueAt = att.due_at ?? att.dueAt ?? null;
      const version = typeof att.version === "number" ? att.version : Number(att.version ?? 1) || 1;
      const caseGroupId = att.case_group_id ?? att.caseGroupId ?? att.case_id;
      return {
        ...att,
        caseId: att.case_id ?? att.caseId,
        ...(courseId ? { course_id: courseId, courseId } : {}),
        course_code: courseCode,
        courseCode,
        version,
        due_at: dueAt,
        dueAt,
        case_group_id: caseGroupId,
        caseGroupId,
      };
    });
    return {
      enrolledCourses: res.data.data.enrolledCourses.map(toCourse),
      recentCases,
      activeCases,
      stats: res.data.data.stats,
    };
  },

  /** List enrolled students for a course (`GET /courses/:courseId/students`, Lecturer owner / Admin). */
  async getCourseStudents(courseId: string): Promise<CourseStudentItem[]> {
    const res = await apiClient.get<Envelope<CourseStudentRow[]>>(`/courses/${courseId}/students`);
    return (res.data.data ?? []).map(toCourseStudent);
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
  async rotateInviteCode(courseId: string, hours = 2): Promise<InviteCodeResult> {
    const res = await apiClient.post<Envelope<InviteCodeResult>>(`/courses/${courseId}/invite-code`, { hours });
    return res.data.data;
  },

  /** Disable invite code for course (`DELETE /courses/:courseId/invite-code`). */
  async disableInviteCode(courseId: string): Promise<InviteCodeResult> {
    const res = await apiClient.delete<Envelope<InviteCodeResult>>(`/courses/${courseId}/invite-code`);
    return res.data.data;
  },
};
