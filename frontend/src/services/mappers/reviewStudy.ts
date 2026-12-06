import type { LecturerFeedback, ReflectionStatus, ReviewStudySubmission, SubmissionStatus } from "@/types";

export interface LecturerFeedbackWireRow {
  id: string;
  lecturer_id?: string;
  lecturerId?: string;
  lecturer_name?: string | null;
  lecturerName?: string | null;
  branching_attempt_id?: string | null;
  branchingAttemptId?: string | null;
  review_submission_id?: string | null;
  reviewSubmissionId?: string | null;
  feedback_text?: string;
  feedbackText?: string;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
}

export function toLecturerFeedback(row: LecturerFeedbackWireRow | null | undefined): LecturerFeedback | null {
  if (!row) return null;
  const lecturerName = row.lecturerName !== undefined ? row.lecturerName : row.lecturer_name;
  const branchingAttemptId = row.branchingAttemptId ?? row.branching_attempt_id;
  const reviewSubmissionId = row.reviewSubmissionId ?? row.review_submission_id;
  const updatedAt = row.updatedAt ?? row.updated_at;
  return {
    id: row.id,
    lecturerId: row.lecturerId ?? row.lecturer_id ?? "",
    ...(lecturerName !== undefined ? { lecturerName: lecturerName ?? null } : {}),
    ...(branchingAttemptId ? { branchingAttemptId } : {}),
    ...(reviewSubmissionId ? { reviewSubmissionId } : {}),
    feedbackText: row.feedbackText ?? row.feedback_text ?? "",
    createdAt: row.createdAt ?? row.created_at ?? "",
    ...(updatedAt ? { updatedAt } : {}),
  };
}

/**
 * Raw wire format for review_study_submissions row / API payload.
 * Supports both snake_case (direct DB projection) and camelCase (DTO projection).
 */
export interface ReviewStudySubmissionRow {
  id: string;
  student_id?: string;
  studentId?: string;
  case_id?: string;
  caseId?: string;
  student_analysis?: string | null;
  studentAnalysis?: string | null;
  proposed_solution?: string;
  proposedSolution?: string;
  reasoning_text?: string;
  reasoningText?: string;
  submission_status?: SubmissionStatus;
  submissionStatus?: SubmissionStatus;
  is_late?: boolean;
  isLate?: boolean;
  reflection_text?: string | null;
  reflectionText?: string | null;
  reflection_status?: ReflectionStatus;
  reflectionStatus?: ReflectionStatus;
  reflection_submitted_at?: string | null;
  reflectionSubmittedAt?: string | null;
  submitted_at?: string;
  submittedAt?: string;
}

/**
 * Converts a backend Review Study submission row to the domain model.
 * Never invents submittedAt; missing required submittedAt throws an error.
 */
export function toReviewStudySubmission(row: ReviewStudySubmissionRow): ReviewStudySubmission {
  const submittedAt = row.submittedAt ?? row.submitted_at;
  if (!submittedAt) {
    throw new Error("Missing required field: submittedAt");
  }

  const hasIsLate = row.isLate !== undefined || row.is_late !== undefined;

  return {
    id: row.id,
    studentId: row.studentId ?? row.student_id ?? "",
    caseId: row.caseId ?? row.case_id ?? "",
    studentAnalysis: (row.studentAnalysis ?? row.student_analysis) ?? undefined,
    proposedSolution: row.proposedSolution ?? row.proposed_solution ?? "",
    reasoningText: row.reasoningText ?? row.reasoning_text ?? "",
    submissionStatus: row.submissionStatus ?? row.submission_status ?? "SUBMITTED",
    ...(hasIsLate ? { isLate: Boolean(row.isLate ?? row.is_late) } : {}),
    reflectionText: (row.reflectionText ?? row.reflection_text) ?? undefined,
    reflectionStatus: row.reflectionStatus ?? row.reflection_status ?? "NOT_STARTED",
    reflectionSubmittedAt: (row.reflectionSubmittedAt ?? row.reflection_submitted_at) ?? undefined,
    submittedAt,
  };
}
