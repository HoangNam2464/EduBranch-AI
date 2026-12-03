export type ChallengeLearningMode = "BRANCHING_STUDY" | "REVIEW_STUDY";

export interface ChallengeContextSummary {
  promptText: string;
  decisionOrSolutionText: string;
  reasoningText: string;
  analysisText: string | null;
}

export interface ChallengeMessage {
  id: string;
  sessionId: string;
  roundNumber: number;
  role: "CHALLENGE_SUPPORT" | "STUDENT";
  content: string;
  createdAt: string;
}

export interface ChallengeSession {
  id: string;
  reasoningId: string | null;
  reviewSubmissionId: string | null;
  caseId: string;
  learningMode: ChallengeLearningMode;
  attemptId: string | null;
  currentRound: number;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
  contextSummary: ChallengeContextSummary;
  messages: ChallengeMessage[];
}

export interface ChallengeSessionRow {
  id: string;
  reasoning_id?: string | null;
  reasoningId?: string | null;
  review_submission_id?: string | null;
  reviewSubmissionId?: string | null;
  case_id?: string | null;
  caseId?: string | null;
  learning_mode?: ChallengeLearningMode | null;
  learningMode?: ChallengeLearningMode | null;
  attempt_id?: string | null;
  attemptId?: string | null;
  current_round?: number;
  currentRound?: number;
  is_completed?: boolean;
  isCompleted?: boolean;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
  context_summary?: Partial<ChallengeContextSummary> | null;
  contextSummary?: Partial<ChallengeContextSummary> | null;
  messages?: any[];
}

/**
 * Maps backend session payload to camelCase domain model.
 * Handles both camelCase and snake_case safely.
 * Non-grading invariant: never outputs scores or grades.
 */
export function toChallengeSession(row: ChallengeSessionRow): ChallengeSession {
  const reasoningId = row.reasoningId ?? row.reasoning_id ?? null;
  const reviewSubmissionId = row.reviewSubmissionId ?? row.review_submission_id ?? null;
  const learningMode: ChallengeLearningMode =
    row.learningMode ??
    row.learning_mode ??
    (reviewSubmissionId ? "REVIEW_STUDY" : "BRANCHING_STUDY");
  const rawSummary = row.contextSummary ?? row.context_summary ?? {};

  return {
    id: row.id,
    reasoningId,
    reviewSubmissionId,
    caseId: row.caseId ?? row.case_id ?? "",
    learningMode,
    attemptId: row.attemptId ?? row.attempt_id ?? null,
    currentRound: Number(row.currentRound ?? row.current_round ?? 0),
    isCompleted: Boolean(row.isCompleted ?? row.is_completed ?? false),
    createdAt: row.createdAt ?? row.created_at ?? "",
    updatedAt: row.updatedAt ?? row.updated_at ?? "",
    contextSummary: {
      promptText: rawSummary?.promptText ?? "",
      decisionOrSolutionText: rawSummary?.decisionOrSolutionText ?? "",
      reasoningText: rawSummary?.reasoningText ?? "",
      analysisText: rawSummary?.analysisText ?? null,
    },
    messages: Array.isArray(row.messages)
      ? row.messages.map((m: any) => ({
          id: m.id,
          sessionId: m.sessionId ?? m.session_id ?? "",
          roundNumber: Number(m.roundNumber ?? m.round_number ?? 1),
          role: m.role,
          content: m.content ?? "",
          createdAt: m.createdAt ?? m.created_at ?? "",
        }))
      : [],
  };
}
