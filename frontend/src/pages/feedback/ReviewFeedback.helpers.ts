import type { Case, ReviewStudySubmission } from "@/types";

export type FeedbackBindingOutcome = "ready" | "notFound" | "unauthorized";

/**
 * Direct-link ownership guard:
 * Verifies that the loaded case and submission match the active URL caseId,
 * optional submissionId, REVIEW_STUDY mode, and authenticated student owner
 * before redirecting to the unified Review Study feedback section.
 */
export function evaluateFeedbackBinding(params: {
  routeCaseId: string;
  routeSubmissionId?: string;
  currentUserId?: string;
  caseData?: Pick<Case, "id" | "learningMode"> | null;
  submission?: Pick<ReviewStudySubmission, "id" | "caseId" | "studentId"> | null;
}): FeedbackBindingOutcome {
  const { routeCaseId, routeSubmissionId, currentUserId, caseData, submission } = params;
  if (!routeCaseId || !caseData || caseData.id !== routeCaseId || caseData.learningMode !== "REVIEW_STUDY") {
    return "notFound";
  }
  if (!submission) {
    return "notFound";
  }
  if (!currentUserId || !submission.studentId || submission.studentId !== currentUserId) {
    return "unauthorized";
  }
  if (!submission.caseId || submission.caseId !== routeCaseId || submission.caseId !== caseData.id) {
    return "notFound";
  }
  if (routeSubmissionId && submission.id !== routeSubmissionId) {
    return "notFound";
  }
  return "ready";
}
