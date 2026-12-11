import type {
  AttemptCurrentNode,
  AttemptDetail,
  AttemptOption,
  AttemptStep,
  AttemptSummary,
  LecturerFeedback,
  ReflectionStatus,
} from "@/types";

/**
 * Wire formats of the Branching Study endpoints (backend/src/modules/branching-attempt):
 *  - GET /cases/:caseId/attempts      → AttemptSummaryRow[] (raw SQL rows, snake_case)
 *  - GET /branching-attempts/:id,
 *    POST /cases/:caseId/branching-attempts,
 *    POST /branching-attempts/:id/step → AttemptDetailRow (object built in the service,
 *      camelCase, but nullable columns arrive as null and `outcomeNode` is a raw
 *      `case_nodes` row in snake_case)
 * Pages only see the typed domain models from "@/types".
 */
export interface AttemptLecturerFeedbackRow {
  id: string;
  lecturerId: string;
  lecturerName?: string | null;
  branchingAttemptId?: string | null;
  reviewSubmissionId?: string | null;
  feedbackText: string;
  createdAt: string;
  updatedAt?: string | null;
}

export interface AttemptSummaryRow {
  id: string;
  attempt_number: number;
  is_completed: boolean;
  is_late?: boolean;
  isLate?: boolean;
  reflection_status: ReflectionStatus;
  started_at: string;
  completed_at: string | null;
  lecturerFeedback?: AttemptLecturerFeedbackRow | null;
}

export interface AttemptOptionRow {
  id: string;
  text: string;
}

export interface AttemptStepRow {
  nodeId: string;
  situation: string;
  isPivotal?: boolean | null;
  selectedOptionId: string;
  selectedOptionText: string;
  selectedOptionIndex?: number | null;
  consequence?: string | null;
  reasoningId: string;
  reasoningText: string | null;
  challengeSessionId?: string | null;
  challenge_session_id?: string | null;
  submittedAt: string;
  otherOptions?: AttemptOptionRow[];
}

export interface AttemptCurrentNodeRow {
  id: string;
  situation: string;
  isTerminal: boolean;
  nodeIndex: number | null;
  options?: AttemptOptionRow[];
}

export interface AttemptOutcomeNodeRow {
  id: string;
  situation: string;
  is_terminal?: boolean;
  node_index: number | null;
}

export interface AttemptDetailRow {
  id: string;
  caseId: string;
  caseTitle: string;
  caseDescription: string | null;
  maxAttempts?: number | null;
  studentId?: string;
  attemptNumber: number;
  currentNodeId: string | null;
  outcomeNodeId: string | null;
  outcomeNode: AttemptOutcomeNodeRow | null;
  isCompleted: boolean;
  isLate?: boolean;
  is_late?: boolean;
  reflectionText: string | null;
  reflectionStatus: ReflectionStatus;
  reflectionSubmittedAt: string | null;
  startedAt: string;
  completedAt: string | null;
  lecturerFeedback?: AttemptLecturerFeedbackRow | null;
  currentNode: AttemptCurrentNodeRow | null;
  steps?: AttemptStepRow[];
}

const opt = <T>(value: T | null | undefined): T | undefined => (value === null ? undefined : value);

function toAttemptFeedback(row: AttemptLecturerFeedbackRow | null): LecturerFeedback | null {
  if (!row) return null;
  return {
    id: row.id,
    lecturerId: row.lecturerId,
    ...(row.lecturerName !== undefined ? { lecturerName: row.lecturerName ?? null } : {}),
    ...(row.branchingAttemptId ? { branchingAttemptId: row.branchingAttemptId } : {}),
    ...(row.reviewSubmissionId ? { reviewSubmissionId: row.reviewSubmissionId } : {}),
    feedbackText: row.feedbackText,
    createdAt: row.createdAt,
    ...(row.updatedAt ? { updatedAt: row.updatedAt } : {}),
  };
}

export function toAttemptSummary(row: AttemptSummaryRow): AttemptSummary {
  const mapped: AttemptSummary = {
    id: row.id,
    // pg returns INTEGER as number; guard against a numeric string just in case.
    attemptNumber: Number(row.attempt_number),
    completed: row.is_completed,
    reflectionStatus: row.reflection_status ?? "NOT_STARTED",
    startedAt: row.started_at,
    completedAt: opt(row.completed_at),
  };
  if (row.isLate !== undefined || row.is_late !== undefined) {
    mapped.isLate = Boolean(row.isLate ?? row.is_late);
  }
  if (row.lecturerFeedback !== undefined) {
    mapped.lecturerFeedback = toAttemptFeedback(row.lecturerFeedback);
  }
  return mapped;
}

function toOption(row: AttemptOptionRow): AttemptOption {
  return { id: row.id, text: row.text };
}

function toStep(row: AttemptStepRow): AttemptStep {
  const mapped: AttemptStep = {
    nodeId: row.nodeId,
    situation: row.situation,
    selectedOptionId: row.selectedOptionId,
    selectedOptionText: row.selectedOptionText,
    consequence: opt(row.consequence),
    reasoningId: row.reasoningId,
    reasoningText: opt(row.reasoningText),
    submittedAt: row.submittedAt,
    otherOptions: (row.otherOptions ?? []).map(toOption),
  };
  if (row.isPivotal !== undefined && row.isPivotal !== null) {
    mapped.isPivotal = Boolean(row.isPivotal);
  }
  if (
    typeof row.selectedOptionIndex === "number" &&
    Number.isFinite(row.selectedOptionIndex) &&
    row.selectedOptionIndex >= 0
  ) {
    mapped.selectedOptionIndex = row.selectedOptionIndex;
  }
  const rawChallengeId = row.challengeSessionId ?? row.challenge_session_id;
  if (rawChallengeId) {
    mapped.challengeSessionId = String(rawChallengeId);
  }
  return mapped;
}

function toCurrentNode(row: AttemptCurrentNodeRow): AttemptCurrentNode {
  return {
    id: row.id,
    situation: row.situation,
    isTerminal: row.isTerminal,
    nodeIndex: opt(row.nodeIndex),
    options: (row.options ?? []).map(toOption),
  };
}

export function toAttemptDetail(row: AttemptDetailRow): AttemptDetail {
  const mapped: AttemptDetail = {
    id: row.id,
    caseId: row.caseId,
    caseTitle: row.caseTitle,
    caseDescription: opt(row.caseDescription),
    attemptNumber: Number(row.attemptNumber),
    currentNodeId: opt(row.currentNodeId),
    outcomeNodeId: opt(row.outcomeNodeId),
    outcome: row.outcomeNode
      ? { id: row.outcomeNode.id, situation: row.outcomeNode.situation, nodeIndex: opt(row.outcomeNode.node_index) }
      : undefined,
    completed: row.isCompleted,
    reflectionText: opt(row.reflectionText),
    reflectionStatus: row.reflectionStatus ?? "NOT_STARTED",
    reflectionSubmittedAt: opt(row.reflectionSubmittedAt),
    startedAt: row.startedAt,
    completedAt: opt(row.completedAt),
    currentNode: row.currentNode ? toCurrentNode(row.currentNode) : undefined,
    steps: (row.steps ?? []).map(toStep),
  };
  if (row.maxAttempts !== undefined) {
    mapped.maxAttempts = row.maxAttempts === null ? null : Number(row.maxAttempts);
  }
  if (row.isLate !== undefined || row.is_late !== undefined) {
    mapped.isLate = Boolean(row.isLate ?? row.is_late);
  }
  if (row.lecturerFeedback !== undefined) {
    mapped.lecturerFeedback = toAttemptFeedback(row.lecturerFeedback);
  }
  return mapped;
}
