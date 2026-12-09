import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { toCase, toCaseDetail, toCaseVersionSummary, type CaseDetailRow, type CaseRow, type CaseVersionRow } from "./case";

const row: CaseRow = {
  id: "k1",
  title: "Sự cố triển khai phiên bản mới",
  description: null,
  course_id: "c1",
  created_by: "u1",
  status: "DRAFT",
  version: 1,
  root_node_id: null,
  learning_mode: "BRANCHING_STUDY",
  context_text: null,
  problem_text: null,
  created_at: "2026-11-14T15:07:14.474Z",
  updated_at: "2026-11-15T08:00:00.000Z",
};

describe("toCase (backend snake_case row → Case)", () => {
  it("maps every column to the camelCase domain field", () => {
    assert.deepEqual(toCase(row), {
      id: "k1",
      title: "Sự cố triển khai phiên bản mới",
      description: undefined,
      courseId: "c1",
      createdBy: "u1",
      learningMode: "BRANCHING_STUDY",
      contextText: undefined,
      problemText: undefined,
      status: "DRAFT",
      version: 1,
      rootNodeId: undefined,
      createdAt: "2026-11-14T15:07:14.474Z",
      updatedAt: "2026-11-15T08:00:00.000Z",
    });
  });

  it("defaults a missing learning_mode to the column default BRANCHING_STUDY", () => {
    assert.equal(toCase({ ...row, learning_mode: undefined }).learningMode, "BRANCHING_STUDY");
    assert.equal(toCase({ ...row, learning_mode: "REVIEW_STUDY" }).learningMode, "REVIEW_STUDY");
  });

  it("maps lecturer_name on ADMIN case detail projection", () => {
    assert.equal(toCase({ ...row, lecturer_name: "TS. Trần Văn An" }).lecturerName, "TS. Trần Văn An");
    assert.equal(toCase({ ...row, lecturer_name: null }).lecturerName, undefined);
  });
});

describe("toCaseDetail (lecturer GET /cases/:id)", () => {
  const detail: CaseDetailRow = {
    ...row,
    root_node_id: "n1",
    lecturer_id: "u1",
    nodes: [
      {
        id: "n1",
        case_id: "k1",
        situation: "Lưu lượng vượt ngưỡng",
        is_terminal: false,
        node_index: 0,
        options: [
          { id: "o1", node_id: "n1", option_text: "Chặn tại biên", consequence: "Ổn định", next_node_id: "n2" },
          { id: "o2", node_id: "n1", option_text: "Cô lập", consequence: "Gián đoạn", next_node_id: null },
        ],
      },
      { id: "n2", case_id: "k1", situation: "Kết cục", is_terminal: true, node_index: 1 },
    ],
    all_options: [],
  };

  it("maps nodes and their options, keeping tree links", () => {
    const c = toCaseDetail(detail);
    assert.equal(c.rootNodeId, "n1");
    assert.equal(c.nodes.length, 2);
    assert.deepEqual(c.nodes[0].options[0], {
      id: "o1",
      nodeId: "n1",
      text: "Chặn tại biên",
      consequence: "Ổn định",
      nextNodeId: "n2",
    });
    assert.equal(c.nodes[0].options[1].nextNodeId, undefined);
    assert.deepEqual(c.nodes[1].options, []);
    assert.equal(c.nodes[1].isTerminal, true);
  });

  it("treats a row without nodes as an empty tree", () => {
    assert.deepEqual(toCaseDetail({ ...row }).nodes, []);
  });
});

it("Terminal A preserves terminal flags, retained option IDs and shared-child links after reload projection", () => {
  const detail = toCaseDetail({ ...row, root_node_id: "r", nodes: [
    { id: "r", case_id: "k1", situation: "Root", is_terminal: false, node_index: 0,
      options: [{ id: "o1", node_id: "r", option_text: "A", consequence: "CA", next_node_id: "t" },
        { id: "o2", node_id: "r", option_text: "B", consequence: "CB", next_node_id: "t" }] },
    { id: "t", case_id: "k1", situation: "Outcome", is_terminal: true, node_index: 1, options: [] }] });
  assert.equal(detail.nodes[1].isTerminal, true);
  assert.equal(detail.nodes[1].options.length, 0);
  assert.deepEqual(detail.nodes[0].options.map(o => [o.id, o.nextNodeId]), [["o1","t"],["o2","t"]]);
});

describe("Spec 023 lineage & version history mappers", () => {
  it("maps case_group_id, parent_case_id, has_student_activity, latest_published_version, and unpublished_draft_case_id on Case", () => {
    const versioned = toCase({
      ...row,
      id: "k2",
      case_group_id: "k1",
      parent_case_id: "k1",
      version: 2,
      status: "PUBLISHED",
      has_student_activity: true,
      latest_published_version: 2,
      unpublished_draft_case_id: "k3-draft",
    });
    assert.equal(versioned.caseGroupId, "k1");
    assert.equal(versioned.parentCaseId, "k1");
    assert.equal(versioned.version, 2);
    assert.equal(versioned.hasStudentActivity, true);
    assert.equal(versioned.latestPublishedVersion, 2);
    assert.equal(versioned.unpublishedDraftCaseId, "k3-draft");
  });

  it("maps CaseVersionRow to CaseVersionSummary", () => {
    const vRow: CaseVersionRow = {
      id: "k2",
      case_group_id: "k1",
      parent_case_id: "k1",
      course_id: "c1",
      title: "Phiên bản 2",
      learning_mode: "REVIEW_STUDY",
      status: "PUBLISHED",
      version: 2,
      attempt_count: 0,
      submission_count: 4,
      has_student_activity: true,
      is_latest_published: true,
      created_at: "2026-12-06T08:00:00.000Z",
      updated_at: "2026-12-06T09:00:00.000Z",
    };
    assert.deepEqual(toCaseVersionSummary(vRow), {
      id: "k2",
      caseGroupId: "k1",
      parentCaseId: "k1",
      courseId: "c1",
      title: "Phiên bản 2",
      learningMode: "REVIEW_STUDY",
      status: "PUBLISHED",
      version: 2,
      attemptCount: 0,
      submissionCount: 4,
      hasStudentActivity: true,
      isLatestPublished: true,
      createdAt: "2026-12-06T08:00:00.000Z",
      updatedAt: "2026-12-06T09:00:00.000Z",
    });
  });

  it("maps Spec 024 course_name, course_code, max_attempts, and node is_pivotal", () => {
    const detail = toCaseDetail({
      ...row,
      course_name: "Quản trị Chiến lược",
      course_code: "BUS-301",
      max_attempts: 3,
      nodes: [
        {
          id: "n-piv",
          case_id: "k1",
          situation: "Điểm quyết định then chốt",
          is_terminal: false,
          is_pivotal: true,
          node_index: 0,
          options: [],
        },
      ],
    });
    assert.equal(detail.courseName, "Quản trị Chiến lược");
    assert.equal(detail.courseCode, "BUS-301");
    assert.equal(detail.maxAttempts, 3);
    assert.equal(detail.nodes[0].isPivotal, true);
  });

  it("maps Spec 025 due_at / dueAt and late_policy / latePolicy", () => {
    const withDeadline = toCaseDetail({
      ...row,
      due_at: "2026-12-20T16:59:00.000Z",
      late_policy: "CLOSE_AFTER_DEADLINE",
      nodes: [],
    });
    assert.equal(withDeadline.dueAt, "2026-12-20T16:59:00.000Z");
    assert.equal(withDeadline.latePolicy, "CLOSE_AFTER_DEADLINE");

    const cleared = toCaseDetail({
      ...row,
      dueAt: null,
      latePolicy: "ALLOW_LATE_WITH_TAG",
      nodes: [],
    });
    assert.equal(cleared.dueAt, null);
    assert.equal(cleared.latePolicy, "ALLOW_LATE_WITH_TAG");
  });

  it("maps Wave 1 versionsCount and RAG grounding provenance", () => {
    const grounded = toCaseDetail({
      ...row,
      versions_count: 3,
      grounding: {
        tracked: true,
        materialIds: ["mat-1"],
        sourceChunks: [
          {
            chunkId: "ck-1",
            materialId: "mat-1",
            fileName: "syllabus.pdf",
            chunkIndex: 0,
            pageNumber: 4,
            chunkText: "Grounded excerpt",
          },
        ],
        provider: "gemini",
        model: "gemini-3.5-flash",
        topicHint: "Supply chain risk",
        generatedAt: "2026-12-07T08:00:00.000Z",
      },
      nodes: [],
    });
    assert.equal(grounded.versionsCount, 3);
    assert.equal(grounded.grounding?.tracked, true);
    assert.deepEqual(grounded.grounding?.materialIds, ["mat-1"]);
    assert.equal(grounded.grounding?.sourceChunks[0].pageNumber, 4);
    assert.equal(grounded.grounding?.model, "gemini-3.5-flash");
  });

  it("maps student course-case progress & feedback projection fields when present", () => {
    const studentProjected = toCase({
      ...row,
      status: "PUBLISHED",
      is_completed_by_student: true,
      has_lecturer_feedback: true,
      latest_completed_attempt_id: "att-2",
      latest_feedback_attempt_id: "att-1",
      active_attempt_id: "att-3",
      review_submission_id: "sub-9",
    });
    assert.equal(studentProjected.isCompletedByStudent, true);
    assert.equal(studentProjected.hasLecturerFeedback, true);
    assert.equal(studentProjected.latestCompletedAttemptId, "att-2");
    assert.equal(studentProjected.latestFeedbackAttemptId, "att-1");
    assert.equal(studentProjected.activeAttemptId, "att-3");
    assert.equal(studentProjected.reviewSubmissionId, "sub-9");
  });
});
