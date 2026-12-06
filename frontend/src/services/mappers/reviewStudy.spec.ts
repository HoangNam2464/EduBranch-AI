import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { toLecturerFeedback, toReviewStudySubmission, type ReviewStudySubmissionRow } from "./reviewStudy";

describe("toReviewStudySubmission", () => {
  it("maps snake_case database row to camelCase domain model", () => {
    const row: ReviewStudySubmissionRow = {
      id: "sub-101",
      student_id: "stu-202",
      case_id: "case-303",
      student_analysis: "Key finding from operational data",
      proposed_solution: "Implement decentralized quality assurance checkpoints",
      reasoning_text: "Historical data indicates 45% variance at central node",
      submission_status: "SUBMITTED",
      reflection_text: null,
      reflection_status: "NOT_STARTED",
      reflection_submitted_at: null,
      submitted_at: "2026-11-18T10:00:00.000Z",
    };

    const result = toReviewStudySubmission(row);
    assert.deepEqual(result, {
      id: "sub-101",
      studentId: "stu-202",
      caseId: "case-303",
      studentAnalysis: "Key finding from operational data",
      proposedSolution: "Implement decentralized quality assurance checkpoints",
      reasoningText: "Historical data indicates 45% variance at central node",
      submissionStatus: "SUBMITTED",
      reflectionText: undefined,
      reflectionStatus: "NOT_STARTED",
      reflectionSubmittedAt: undefined,
      submittedAt: "2026-11-18T10:00:00.000Z",
    });
  });

  it("handles camelCase DTO input and empty optional analysis", () => {
    const row: ReviewStudySubmissionRow = {
      id: "sub-102",
      studentId: "stu-202",
      caseId: "case-303",
      studentAnalysis: null,
      proposedSolution: "Policy revision",
      reasoningText: "Regulatory compliance required",
      submissionStatus: "REVIEWED",
      reflectionText: "Insightful feedback",
      reflectionStatus: "SUBMITTED",
      reflectionSubmittedAt: "2026-11-18T12:00:00.000Z",
      submittedAt: "2026-11-18T09:00:00.000Z",
    };

    const result = toReviewStudySubmission(row);
    assert.equal(result.id, "sub-102");
    assert.equal(result.studentAnalysis, undefined);
    assert.equal(result.submissionStatus, "REVIEWED");
    assert.equal(result.reflectionStatus, "SUBMITTED");
    assert.equal(result.reflectionText, "Insightful feedback");
    assert.equal(result.submittedAt, "2026-11-18T09:00:00.000Z");
  });

  it("throws an error when submittedAt is missing (no fabricated timestamps)", () => {
    const row: ReviewStudySubmissionRow = {
      id: "sub-103",
      studentId: "stu-202",
      caseId: "case-303",
      proposedSolution: "Policy revision",
      reasoningText: "Regulatory compliance required",
    };

    assert.throws(
      () => toReviewStudySubmission(row),
      /Missing required field: submittedAt/,
    );
  });

  it("maps lecturerName in toLecturerFeedback for both camelCase and snake_case wire payloads (Spec 024 / 06.3)", () => {
    const mappedCamel = toLecturerFeedback({
      id: "fb-1",
      lecturerId: "lec-1",
      lecturerName: "PGS.TS Lê Thu Hà",
      reviewSubmissionId: "sub-101",
      feedbackText: "Nhận xét chi tiết.",
      createdAt: "2026-12-06T10:00:00.000Z",
    });
    assert.equal(mappedCamel?.lecturerName, "PGS.TS Lê Thu Hà");

    const mappedSnake = toLecturerFeedback({
      id: "fb-2",
      lecturer_id: "lec-1",
      lecturer_name: "TS. Nguyễn Minh",
      review_submission_id: "sub-102",
      feedback_text: "Nhận xét thứ hai.",
      created_at: "2026-12-06T11:00:00.000Z",
    });
    assert.equal(mappedSnake?.lecturerName, "TS. Nguyễn Minh");
    assert.equal(toLecturerFeedback(null), null);
  });

  it("maps isLate from snake_case and camelCase payloads (Spec 025 E6)", () => {
    const lateSnake = toReviewStudySubmission({
      id: "sub-late-1",
      student_id: "stu-1",
      case_id: "case-1",
      proposed_solution: "Sol",
      reasoning_text: "Reas",
      is_late: true,
      submitted_at: "2026-12-06T12:00:00.000Z",
    });
    assert.equal(lateSnake.isLate, true);

    const onTimeCamel = toReviewStudySubmission({
      id: "sub-ontime-1",
      studentId: "stu-1",
      caseId: "case-1",
      proposedSolution: "Sol",
      reasoningText: "Reas",
      isLate: false,
      submittedAt: "2026-12-06T12:00:00.000Z",
    });
    assert.equal(onTimeCamel.isLate, false);
  });
});
