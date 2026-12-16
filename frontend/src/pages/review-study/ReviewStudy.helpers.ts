import { type SubmissionStatus } from "@/components/ds/SubmissionBadge";
import type { ReviewStudySubmission } from "@/types";

export function mapReviewSubmissionBadge(
  status: ReviewStudySubmission["submissionStatus"],
): { status: SubmissionStatus; labelKey: string } {
  switch (status) {
    case "REVIEWED":
      return { status: "reviewed", labelKey: "g5.feedback.reviewedBadge" };
    case "REFLECTED":
      return { status: "reflected", labelKey: "g5.feedback.reflectedBadge" };
    default:
      return { status: "submitted", labelKey: "g5.reviewStudy.submittedBadge" };
  }
}

export function mapReviewSubmissionNoticeKey(
  status: ReviewStudySubmission["submissionStatus"],
): string {
  switch (status) {
    case "REVIEWED":
      return "g5.feedback.reflectionDescription";
    case "REFLECTED":
      return "g5.feedback.reflectionSubmittedNotice";
    default:
      return "g5.reviewStudy.submittedNotice";
  }
}
