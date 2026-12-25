import type { Case, ReviewStudySubmission } from "@/types";

export type FeedbackBindingOutcome = "ready" | "notFound" | "unauthorized";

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
