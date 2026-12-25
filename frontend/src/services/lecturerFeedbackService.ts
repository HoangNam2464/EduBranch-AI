import apiClient from "@/services/apiClient";
import {
  toReviewStudySubmission,
  type ReviewStudySubmissionRow,
} from "@/services/mappers/reviewStudy";
import type {
  ReflectionStatus,
  ReviewStudySubmission,
  SubmissionStatus,
} from "@/types";

export const FEEDBACK_MIN_LENGTH = 11;
export const feedbackLetters = (text: string) => text.normalize("NFC").match(/\p{L}/gu)?.length ?? 0;
export const FEEDBACK_MAX_LENGTH = 3000;
export const AI_FEEDBACK_SUGGEST_TIMEOUT_MS = 90_000;

export interface CreateFeedbackDto {
  branchingAttemptId?: string;
  reviewSubmissionId?: string;
  feedbackText: string;
}

export interface SuggestFeedbackDto {
  branchingAttemptId?: string;
  reviewSubmissionId?: string;
  lecturerGuidance?: string;
  locale?: "vi" | "en";
}

export interface SuggestFeedbackResponse {
  suggestedText: string;
  model: string;
}

export interface LecturerFeedbackDto {
  id: string;
  lecturerId: string;
  lecturerName?: string | null;
  branchingAttemptId: string | null;
  reviewSubmissionId: string | null;
  feedbackText: string;
  createdAt: string;
  updatedAt: string;
}

export interface BranchingStepItem {
  nodeId: string;
  situation: string;
  selectedOptionText: string;
  selectedOptionIndex?: number | null;
  reasoningText: string | null;
}

export interface SubmissionReviewItem {
  targetType: "BRANCHING_STUDY" | "REVIEW_STUDY";
  targetId: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  courseId: string;
  courseName: string;
  courseCode?: string | null;
  caseId: string;
  caseGroupId?: string;
  caseVersion?: number;
  caseTitle: string;
  submittedAt: string;
  isLate?: boolean;
  feedbackStatus: "PENDING" | "REVIEWED";
  existingFeedback: LecturerFeedbackDto | null;
  reflectionStatus?: ReflectionStatus;
  reflectionText?: string | null;

  submissionStatus?: SubmissionStatus;
  studentAnalysis?: string | null;
  proposedSolution?: string;
  reasoningText?: string;

  attemptNumber?: number;
  isCompleted?: boolean;
  outcomeSituation?: string | null;
  stepsCount?: number;
  steps?: BranchingStepItem[];
}

export interface SubmissionQueueResponse {
  items: SubmissionReviewItem[];
}

type Envelope<T> = { status?: string; data: T };

function unwrap<T>(body: Envelope<T> | T): T {
  if (body && typeof body === "object" && "data" in body && body.data !== undefined) {
    return body.data as T;
  }
  return body as T;
}

export const lecturerFeedbackService = {
  async submitFeedback(dto: CreateFeedbackDto): Promise<LecturerFeedbackDto> {
    const res = await apiClient.post<Envelope<LecturerFeedbackDto> | LecturerFeedbackDto>(
      "/lecturer-feedback",
      dto,
    );
    return unwrap(res.data);
  },

  async getQueueSubmissions(params?: { courseId?: string; caseId?: string }): Promise<SubmissionReviewItem[]> {
    const res = await apiClient.get<Envelope<SubmissionQueueResponse> | SubmissionQueueResponse>(
      "/lecturer-feedback/submissions",
      { params },
    );
    const data = unwrap(res.data);
    const items = (data as SubmissionQueueResponse)?.items;
    if (!Array.isArray(items)) {
      throw new Error("Invalid response format: expected items array in /lecturer-feedback/submissions");
    }
    return items;
  },

  async suggestFeedback(dto: SuggestFeedbackDto): Promise<SuggestFeedbackResponse> {
    const res = await apiClient.post<Envelope<SuggestFeedbackResponse> | SuggestFeedbackResponse>(
      "/lecturer-feedback/suggest",
      dto,
      { timeout: AI_FEEDBACK_SUGGEST_TIMEOUT_MS },
    );
    const data = unwrap(res.data);
    if (!data || typeof data.suggestedText !== "string" || !data.suggestedText.trim()) {
      throw new Error("Invalid response format: expected suggestedText in /lecturer-feedback/suggest");
    }
    return {
      suggestedText: data.suggestedText.trim(),
      model: data.model ?? "default",
    };
  },

  async getSubmissionDetail(submissionId: string): Promise<ReviewStudySubmission> {
    const res = await apiClient.get<Envelope<ReviewStudySubmissionRow> | ReviewStudySubmissionRow>(
      `/review-study/submissions/${encodeURIComponent(submissionId)}`,
    );
    return toReviewStudySubmission(unwrap(res.data));
  },
};
