import type {
  Case,
  CaseDetail,
  CaseGrounding,
  CaseGroundingChunk,
  CaseNode,
  CaseOption,
  CaseStatus,
  CaseVersionSummary,
  LatePolicy,
  LearningMode,
} from "@/types";

/**
 * Wire format of the case endpoints (backend/src/modules/case/case.service.ts):
 * raw SQL rows of `cases`, `case_nodes` and `case_options` in snake_case.
 *  - GET /courses/:courseId/cases → CaseRow[] (`SELECT * FROM cases`)
 *  - GET /cases/:id (lecturer)    → CaseRow & lecturer_id & nodes[] (each with options[]) & all_options[]
 *  - GET /cases/:id (student)     → the published subset of CaseRow (no tree)
 */
export interface CaseRow {
  id: string;
  case_group_id?: string | null;
  parent_case_id?: string | null;
  title: string;
  description: string | null;
  course_id: string;
  course_name?: string | null;
  course_code?: string | null;
  lecturer_name?: string | null;
  created_by?: string;
  status: CaseStatus;
  version?: number;
  versions_count?: number | string | null;
  versionsCount?: number | null;
  archived_at?: string | null;
  has_student_activity?: boolean | null;
  latest_published_version?: number | null;
  unpublished_draft_case_id?: string | null;
  grounding?: Partial<CaseGrounding> | null;
  grounding_json?: Partial<CaseGrounding> | null;
  root_node_id?: string | null;
  learning_mode?: LearningMode | null;
  max_attempts?: number | null;
  due_at?: string | null;
  dueAt?: string | null;
  late_policy?: LatePolicy | null;
  latePolicy?: LatePolicy | null;
  is_completed_by_student?: boolean | null;
  has_lecturer_feedback?: boolean | null;
  latest_completed_attempt_id?: string | null;
  latest_feedback_attempt_id?: string | null;
  active_attempt_id?: string | null;
  review_submission_id?: string | null;
  context_text?: string | null;
  problem_text?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CaseVersionRow {
  id: string;
  case_group_id: string;
  parent_case_id?: string | null;
  course_id: string;
  title: string;
  learning_mode?: LearningMode | null;
  status: CaseStatus;
  version: number;
  attempt_count?: number | null;
  submission_count?: number | null;
  has_student_activity?: boolean | null;
  is_latest_published?: boolean | null;
  created_at: string;
  updated_at: string;
}

export interface CaseOptionRow {
  id: string;
  node_id: string;
  option_text: string;
  consequence: string;
  option_index?: number | null;
  next_node_id: string | null;
}

export interface CaseNodeRow {
  id: string;
  case_id: string;
  situation: string;
  is_terminal: boolean;
  is_pivotal?: boolean | null;
  node_index: number | null;
  options?: CaseOptionRow[];
}

export interface CaseDetailRow extends CaseRow {
  lecturer_id?: string;
  nodes?: CaseNodeRow[];
  all_options?: CaseOptionRow[];
}

const opt = <T>(value: T | null | undefined): T | undefined => (value === null ? undefined : value);

export function toCase(row: CaseRow): Case {
  const mapped: Case = {
    id: row.id,
    title: row.title,
    description: opt(row.description),
    courseId: row.course_id,
    createdBy: row.created_by,
    // Column default (V2 migration) is BRANCHING_STUDY.
    learningMode: row.learning_mode ?? "BRANCHING_STUDY",
    contextText: opt(row.context_text),
    problemText: opt(row.problem_text),
    status: row.status,
    version: row.version,
    rootNodeId: opt(row.root_node_id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (row.archived_at) mapped.archivedAt = row.archived_at;
  if (row.case_group_id !== undefined) mapped.caseGroupId = opt(row.case_group_id);
  if (row.parent_case_id !== undefined) mapped.parentCaseId = opt(row.parent_case_id);
  if (row.has_student_activity !== undefined && row.has_student_activity !== null) {
    mapped.hasStudentActivity = Boolean(row.has_student_activity);
  }
  if (row.latest_published_version !== undefined && row.latest_published_version !== null) {
    mapped.latestPublishedVersion = Number(row.latest_published_version);
  }
  if (row.unpublished_draft_case_id !== undefined) {
    mapped.unpublishedDraftCaseId = opt(row.unpublished_draft_case_id);
  }
  if (row.course_name !== undefined) {
    mapped.courseName = opt(row.course_name);
  }
  if (row.course_code !== undefined) {
    mapped.courseCode = opt(row.course_code);
  }
  if (row.lecturer_name !== undefined) {
    mapped.lecturerName = opt(row.lecturer_name);
  }
  if (row.max_attempts !== undefined) {
    mapped.maxAttempts = row.max_attempts === null ? null : Number(row.max_attempts);
  }
  const rawDueAt = row.dueAt !== undefined ? row.dueAt : row.due_at;
  if (rawDueAt !== undefined) {
    mapped.dueAt = rawDueAt ?? null;
  }
  const rawLatePolicy = row.latePolicy !== undefined ? row.latePolicy : row.late_policy;
  if (rawLatePolicy !== undefined && rawLatePolicy !== null) {
    mapped.latePolicy = rawLatePolicy === "CLOSE_AFTER_DEADLINE" ? "CLOSE_AFTER_DEADLINE" : "ALLOW_LATE_WITH_TAG";
  }
  const rawVersionsCount = row.versionsCount ?? row.versions_count;
  if (rawVersionsCount !== undefined && rawVersionsCount !== null) {
    mapped.versionsCount = Number(rawVersionsCount);
  }
  if (row.is_completed_by_student !== undefined && row.is_completed_by_student !== null) {
    mapped.isCompletedByStudent = Boolean(row.is_completed_by_student);
  }
  if (row.has_lecturer_feedback !== undefined && row.has_lecturer_feedback !== null) {
    mapped.hasLecturerFeedback = Boolean(row.has_lecturer_feedback);
  }
  if (row.latest_completed_attempt_id !== undefined) {
    mapped.latestCompletedAttemptId = opt(row.latest_completed_attempt_id);
  }
  if (row.latest_feedback_attempt_id !== undefined) {
    mapped.latestFeedbackAttemptId = opt(row.latest_feedback_attempt_id);
  }
  if (row.active_attempt_id !== undefined) {
    mapped.activeAttemptId = opt(row.active_attempt_id);
  }
  if (row.review_submission_id !== undefined) {
    mapped.reviewSubmissionId = opt(row.review_submission_id);
  }
  const rawGrounding = row.grounding ?? row.grounding_json;
  if (rawGrounding && typeof rawGrounding === "object") {
    const rawChunks = Array.isArray(rawGrounding.sourceChunks) ? rawGrounding.sourceChunks : [];
    const sourceChunks: CaseGroundingChunk[] = rawChunks.map((ck) => ({
      ...(ck.sha256 ? { sha256: ck.sha256 } : {}),
      ...(ck.available === false ? { available: false } : {}),
      chunkId: String(ck.chunkId ?? ""),
      materialId: String(ck.materialId ?? ""),
      fileName: String(ck.fileName ?? ""),
      chunkIndex: Number(ck.chunkIndex ?? 0),
      pageNumber:
        typeof ck.pageNumber === "number" && Number.isFinite(ck.pageNumber) ? ck.pageNumber : null,
      chunkText: String(ck.chunkText ?? ""),
    }));
    mapped.grounding = {
      tracked: Boolean(rawGrounding.tracked),
      materialIds: Array.isArray(rawGrounding.materialIds)
        ? rawGrounding.materialIds.map(String)
        : [],
      sourceChunks,
      ...(rawGrounding.provider !== undefined ? { provider: rawGrounding.provider ?? null } : {}),
      model: rawGrounding.model ?? null,
      ...(rawGrounding.topicHint !== undefined ? { topicHint: rawGrounding.topicHint ?? null } : {}),
      generatedAt: rawGrounding.generatedAt ? String(rawGrounding.generatedAt) : null,
    };
  }
  return mapped;
}

export function toCaseVersionSummary(row: CaseVersionRow): CaseVersionSummary {
  const attemptCount = Number(row.attempt_count ?? 0);
  const submissionCount = Number(row.submission_count ?? 0);
  return {
    id: row.id,
    caseGroupId: row.case_group_id,
    parentCaseId: opt(row.parent_case_id),
    courseId: row.course_id,
    title: row.title,
    learningMode: row.learning_mode ?? "BRANCHING_STUDY",
    status: row.status,
    version: Number(row.version ?? 1),
    attemptCount,
    submissionCount,
    hasStudentActivity: row.has_student_activity ?? attemptCount + submissionCount > 0,
    isLatestPublished: Boolean(row.is_latest_published),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toCaseOption(row: CaseOptionRow): CaseOption {
  const mapped: CaseOption = {
    id: row.id,
    nodeId: row.node_id,
    text: row.option_text,
    consequence: row.consequence,
    nextNodeId: opt(row.next_node_id),
  };
  if (typeof row.option_index === "number" && Number.isFinite(row.option_index) && row.option_index >= 0) {
    mapped.optionIndex = row.option_index;
  }
  return mapped;
}

export function toCaseNode(row: CaseNodeRow): CaseNode {
  const mapped: CaseNode = {
    id: row.id,
    caseId: row.case_id,
    situation: row.situation,
    isTerminal: row.is_terminal,
    nodeIndex: opt(row.node_index),
    options: (row.options ?? []).map(toCaseOption),
  };
  if (row.is_pivotal !== undefined && row.is_pivotal !== null) {
    mapped.isPivotal = Boolean(row.is_pivotal);
  }
  return mapped;
}

export function toCaseDetail(row: CaseDetailRow): CaseDetail {
  return { ...toCase(row), nodes: (row.nodes ?? []).map(toCaseNode) };
}
