import { isAxiosError } from "axios";
import apiClient from "@/services/apiClient";
import type { LecturerFeedback, ReviewStudySubmission } from "@/types";
import {
  toReviewStudySubmission,
  type ReviewStudySubmissionRow,
} from "@/services/mappers/reviewStudy";

export interface SubmitReviewStudyRequest {
  studentAnalysis?: string;
  proposedSolution: string;
  reasoningText: string;
}

export interface LecturerFeedbackResponse {
  feedback: LecturerFeedback | null;
}

export const PROPOSED_SOLUTION_MIN_LENGTH = 10;
export const PROPOSED_SOLUTION_MAX_LENGTH = 3000;
export const REASONING_MIN_LENGTH = 10;
export const REASONING_MAX_LENGTH = 3000;
export const STUDENT_ANALYSIS_MAX_LENGTH = 3000;
export const REFLECTION_MIN_LENGTH = 10;
export const REFLECTION_MAX_LENGTH = 3000;

type Envelope<T> = { status?: string; data: T };

function unwrap<T>(body: Envelope<T> | T): T {
  if (body && typeof body === "object" && "data" in body && body.data !== undefined) {
    return body.data as T;
  }
  return body as T;
}

export const reviewStudyService = {
  async submitReviewStudy(caseId: string, data: SubmitReviewStudyRequest): Promise<ReviewStudySubmission> {
    const res = await apiClient.post<Envelope<ReviewStudySubmissionRow> | ReviewStudySubmissionRow>(
      `/cases/${caseId}/review-study/submit`,
      data,
    );
    return toReviewStudySubmission(unwrap(res.data));
  },

  async getMySubmission(caseId: string): Promise<ReviewStudySubmission | null> {
    try {
      const res = await apiClient.get<Envelope<ReviewStudySubmissionRow> | ReviewStudySubmissionRow>(
        `/cases/${caseId}/review-study/submissions/me`,
      );
      return toReviewStudySubmission(unwrap(res.data));
    } catch (err: unknown) {
      if (isAxiosError(err) && err.response?.status === 404) {
        return null;
      }
      throw err;
    }
  },

  async getSubmissionById(submissionId: string): Promise<ReviewStudySubmission> {
    const res = await apiClient.get<Envelope<ReviewStudySubmissionRow> | ReviewStudySubmissionRow>(
      `/review-study/submissions/${submissionId}`,
    );
    return toReviewStudySubmission(unwrap(res.data));
  },

  async submitReflection(submissionId: string, reflectionText: string): Promise<ReviewStudySubmission> {
    const res = await apiClient.post<Envelope<ReviewStudySubmissionRow> | ReviewStudySubmissionRow>(
      `/review-study/submissions/${submissionId}/reflection`,
      { reflectionText },
    );
    return toReviewStudySubmission(unwrap(res.data));
  },

  async getFeedback(submissionId: string): Promise<LecturerFeedback | null> {
    const res = await apiClient.get<Envelope<LecturerFeedbackResponse> | LecturerFeedbackResponse>(
      `/review-study/submissions/${submissionId}/feedback`,
    );
    const data = unwrap(res.data);
    if (data && typeof data === "object" && "feedback" in data) {
      return data.feedback ?? null;
    }
    throw new Error("Invalid response for GET /review-study/submissions/:id/feedback");
  },
};
