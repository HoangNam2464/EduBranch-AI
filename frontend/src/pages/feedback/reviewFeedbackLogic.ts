import { isAxiosError } from "axios";
import type { LecturerFeedback, ReflectionStatus, SubmissionStatus } from "@/types";

export function canWriteReflection(
  submissionStatus: SubmissionStatus,
  reflectionStatus: ReflectionStatus,
  feedback: LecturerFeedback | null,
  hasFeedbackError = false,
): boolean {
  if (hasFeedbackError) return false;
  if (submissionStatus !== "REVIEWED") return false;
  if (reflectionStatus === "SUBMITTED") return false;
  return feedback !== null;
}

export function mapErrorToI18nKey(err: unknown): string {
  if (isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 400) return "g5.feedback.errors.validation";
    if (status === 403) return "g5.feedback.errors.forbidden";
    if (status === 404) return "g5.feedback.errors.notFound";
    if (status === 409) return "g5.feedback.errors.conflict";
    if (!err.response) return "g5.feedback.errors.network";
    return "g5.feedback.errors.generic";
  }
  return "g5.feedback.errors.generic";
}

export function getHttpStatus(err: unknown): number | undefined {
  if (isAxiosError(err)) {
    return err.response?.status;
  }
  return undefined;
}
