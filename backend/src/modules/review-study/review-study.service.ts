import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { DatabaseService } from "../../common/database/database.service";
import { LecturerFeedbackDto, mapLecturerFeedback } from "../lecturer-feedback/lecturer-feedback.service";
import { SubmitReflectionDto } from "./dto/submit-reflection.dto";
import { SubmitReviewStudyDto } from "./dto/submit-review-study.dto";

export interface ReviewStudySubmissionRow {
  id: string;
  student_id: string;
  case_id: string;
  student_analysis: string | null;
  proposed_solution: string;
  reasoning_text: string;
  submission_status: "SUBMITTED" | "REVIEWED" | "REFLECTED";
  is_late?: boolean;
  reflection_text: string | null;
  reflection_status: "NOT_STARTED" | "SUBMITTED";
  reflection_submitted_at: Date | string | null;
  submitted_at: Date | string;
  updated_at: Date | string;
}

export interface ReviewStudySubmissionDto {
  id: string;
  caseId: string;
  studentId: string;
  studentAnalysis: string | null;
  proposedSolution: string;
  reasoningText: string;
  submissionStatus: "SUBMITTED" | "REVIEWED" | "REFLECTED";
  isLate: boolean;
  reflectionText: string | null;
  reflectionStatus: "NOT_STARTED" | "SUBMITTED";
  reflectionSubmittedAt: string | null;
  submittedAt: string;
  updatedAt: string;
}

export function mapReviewStudySubmission(row: ReviewStudySubmissionRow): ReviewStudySubmissionDto {
  return {
    id: row.id,
    caseId: row.case_id,
    studentId: row.student_id,
    studentAnalysis: row.student_analysis ?? null,
    proposedSolution: row.proposed_solution,
    reasoningText: row.reasoning_text,
    submissionStatus: row.submission_status,
    isLate: Boolean(row.is_late),
    reflectionText: row.reflection_text ?? null,
    reflectionStatus: row.reflection_status,
    reflectionSubmittedAt: row.reflection_submitted_at
      ? new Date(row.reflection_submitted_at).toISOString()
      : null,
    submittedAt: new Date(row.submitted_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

@Injectable()
export class ReviewStudyService {
  private readonly logger = new Logger(ReviewStudyService.name);

  constructor(private readonly db: DatabaseService) {}

  /**
   * E1: POST /cases/:caseId/review-study/submit
   * FR-01..05: Student submits initial Review Study response.
   * R-INV01: Case must be PUBLISHED (otherwise 404).
   * Case must have learning_mode = 'REVIEW_STUDY' (otherwise 400).
   * 23505 UQ violation -> 409 Conflict.
   */
  async submit(
    caseId: string,
    studentId: string,
    dto: SubmitReviewStudyDto,
  ): Promise<ReviewStudySubmissionDto> {
    const studentAnalysis =
      dto.studentAnalysis && typeof dto.studentAnalysis === "string" && dto.studentAnalysis.trim().length > 0
        ? dto.studentAnalysis.trim()
        : null;
    const submissionId = randomUUID();

    let mappedSubmission: ReviewStudySubmissionDto;
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      // ReviewStudy D5 -> A + Spec 023 C6 (F-QG2-01 deadlock-free lock order):
      // 1) Read immutable case_group_id WITHOUT row locks so concurrent v1/v2 callers never invert lock order.
      // 2) Lock ALL rows in case_group_id in strictly ascending id ASC order, then validate target caseId.
      // 3) Run a fresh READ COMMITTED statement snapshot after FOR UPDATE completes to enforce 1 submission
      //    per student per case_group_id (409 ALREADY_SUBMITTED_IN_CASE_GROUP).
      const lookupRes = await client.query(
        `SELECT id, COALESCE(case_group_id, id) AS case_group_id FROM cases WHERE id = $1`,
        [caseId],
      );
      if (lookupRes.rows.length === 0) {
        throw new NotFoundException("Case not found");
      }

      const caseGroupId: string = lookupRes.rows[0].case_group_id ?? lookupRes.rows[0].id;
      const lockedGroupRes = await client.query(
        `SELECT id, status, learning_mode, due_at, late_policy,
                (due_at IS NOT NULL AND NOW() > due_at) AS is_past_due
           FROM cases
          WHERE case_group_id = $1
          ORDER BY id ASC
          FOR UPDATE`,
        [caseGroupId],
      );

      const targetCase = lockedGroupRes.rows.find((r: any) => r.id === caseId);
      if (!targetCase || targetCase.status !== "PUBLISHED") {
        throw new NotFoundException("Case not found");
      }
      if (targetCase.learning_mode !== "REVIEW_STUDY") {
        throw new BadRequestException("Case is not in REVIEW_STUDY mode");
      }

      const existingGroupSub = await client.query(
        `SELECT s.id, s.case_id
           FROM review_study_submissions s
           JOIN cases c ON c.id = s.case_id
          WHERE c.case_group_id = $1 AND s.student_id = $2
          LIMIT 1`,
        [caseGroupId, studentId],
      );
      if (existingGroupSub.rows.length > 0) {
        throw new ConflictException({
          statusCode: 409,
          error: "Conflict",
          message: "You have already submitted an analysis for this case",
          code: "ALREADY_SUBMITTED_IN_CASE_GROUP",
          existingCaseId: existingGroupSub.rows[0].case_id,
          existingSubmissionId: existingGroupSub.rows[0].id,
        });
      }

      const isPastDue =
        targetCase.is_past_due !== undefined
          ? Boolean(targetCase.is_past_due)
          : targetCase.due_at != null && Date.now() > new Date(targetCase.due_at).getTime();
      const latePolicy =
        targetCase.late_policy === "CLOSE_AFTER_DEADLINE" ? "CLOSE_AFTER_DEADLINE" : "ALLOW_LATE_WITH_TAG";
      if (isPastDue && latePolicy === "CLOSE_AFTER_DEADLINE") {
        throw new ForbiddenException({
          statusCode: 403,
          error: "Forbidden",
          code: "DEADLINE_CLOSED",
          message: "The submission deadline for this case has passed",
          dueAt: targetCase.due_at ? new Date(targetCase.due_at).toISOString() : null,
        });
      }

      const res = await client.query<ReviewStudySubmissionRow>(
        `INSERT INTO review_study_submissions (
           id, student_id, case_id, student_analysis, proposed_solution, reasoning_text, submission_status, is_late
         ) VALUES ($1, $2, $3, $4, $5, $6, 'SUBMITTED', $7)
         RETURNING *`,
        [
          submissionId,
          studentId,
          caseId,
          studentAnalysis,
          dto.proposedSolution,
          dto.reasoningText,
          isPastDue,
        ],
      );

      await client.query("COMMIT");
      mappedSubmission = mapReviewStudySubmission(res.rows[0]);
    } catch (err: any) {
      await client.query("ROLLBACK").catch(() => undefined);
      if (err.code === "23505") {
        throw new ConflictException({
          statusCode: 409,
          error: "Conflict",
          message: "You have already submitted an analysis for this case",
          code: "ALREADY_SUBMITTED_IN_CASE_GROUP",
        });
      }
      if (err.code === "23514") {
        throw new BadRequestException("Submission violates data constraints");
      }
      throw err;
    } finally {
      client.release();
    }

    await this.notifyLecturerOfSubmission(caseId, studentId);
    return mappedSubmission;
  }

  private async notifyLecturerOfSubmission(caseId: string, studentId: string): Promise<void> {
    try {
      const metaRes = await this.db.query(
        `SELECT c.title AS case_title,
                co.lecturer_id,
                co.name AS course_name,
                co.course_code,
                COALESCE(lec.preferred_language, 'vi') AS lecturer_lang,
                stu.full_name AS student_name
           FROM cases c
           JOIN courses co ON co.id = c.course_id
           JOIN users lec ON lec.id = co.lecturer_id
           JOIN users stu ON stu.id = $2
          WHERE c.id = $1`,
        [caseId, studentId],
      );
      const row = metaRes?.rows?.[0];
      if (!row?.lecturer_id) return;

      const locale = row.lecturer_lang === "en" ? "en" : "vi";
      const caseTitle = String(row.case_title ?? "Case Study");
      const studentName = String(row.student_name ?? "Student");
      const courseTag = row.course_code
        ? `${row.course_code} · ${row.course_name}`
        : String(row.course_name ?? "");
      const title = (
        locale === "en"
          ? `New Review Study submission: ${caseTitle}`
          : `Bài nộp Review Study mới: ${caseTitle}`
      ).slice(0, 250);
      const body =
        locale === "en"
          ? `${studentName} submitted an analysis for "${caseTitle}" (${courseTag}) and is awaiting your feedback.`
          : `${studentName} đã nộp bài phân tích cho tình huống "${caseTitle}" (${courseTag}) và đang chờ nhận xét.`;
      const linkPath = `/lecturer/feedback?caseId=${caseId}`;

      await this.db.query(
        `INSERT INTO notifications (id, user_id, case_id, type, title, body, link_path)
         VALUES ($1, $2, $3, 'STUDENT_SUBMISSION', $4, $5, $6)`,
        [randomUUID(), row.lecturer_id, caseId, title, body, linkPath],
      );
    } catch (err: any) {
      this.logger.debug?.(
        `Non-blocking lecturer submission notification skipped: ${err?.message ?? String(err)}`,
      );
    }
  }

  /**
   * E2: GET /cases/:caseId/review-study/submissions/me
   * FR-06: Student retrieves own submission for case.
   * R-INV01: Case must be PUBLISHED (otherwise 404).
   * Distinguishes SUBMISSION_NOT_FOUND error code for frontend form toggling.
   */
  async getMine(caseId: string, studentId: string): Promise<ReviewStudySubmissionDto> {
    const caseRes = await this.db.query(
      `SELECT id FROM cases WHERE id = $1 AND status = 'PUBLISHED'`,
      [caseId],
    );

    if (caseRes.rows.length === 0) {
      throw new NotFoundException("Case not found");
    }

    const res = await this.db.query<ReviewStudySubmissionRow>(
      `SELECT s.*
       FROM review_study_submissions s
       JOIN cases c ON s.case_id = c.id
       WHERE s.case_id = $1 AND s.student_id = $2 AND c.status = 'PUBLISHED'`,
      [caseId, studentId],
    );

    if (res.rows.length === 0) {
      throw new NotFoundException({
        statusCode: 404,
        error: "SUBMISSION_NOT_FOUND",
        message: "No submission found for this case",
      });
    }

    return mapReviewStudySubmission(res.rows[0]);
  }

  /**
   * E3: GET /review-study/submissions/:submissionId
   * FR-06: Submission detail by ID. Accessible to author (STUDENT, with R-INV01)
   * or course owner (LECTURER, even if case is DRAFT).
   */
  async getById(
    submissionId: string,
    user: { id: string; role: string },
  ): Promise<ReviewStudySubmissionDto> {
    if (user.role !== "STUDENT" && user.role !== "LECTURER") {
      throw new ForbiddenException("Only students and lecturers can view review study submissions");
    }

    const res = await this.db.query(
      `SELECT s.*, c.status AS case_status, co.lecturer_id
       FROM review_study_submissions s
       JOIN cases c ON s.case_id = c.id
       JOIN courses co ON c.course_id = co.id
       WHERE s.id = $1`,
      [submissionId],
    );

    if (res.rows.length === 0) {
      throw new NotFoundException("Review study submission not found");
    }

    const row = res.rows[0];

    if (user.role === "STUDENT") {
      if (row.case_status !== "PUBLISHED") {
        throw new NotFoundException("Review study submission not found");
      }
      if (row.student_id !== user.id) {
        throw new ForbiddenException("You do not have access to this submission");
      }
    } else if (user.role === "LECTURER") {
      if (row.lecturer_id !== user.id) {
        throw new ForbiddenException("You do not own the course for this submission");
      }
    }

    return mapReviewStudySubmission(row);
  }

  /**
   * E4: POST /review-study/submissions/:submissionId/reflection
   * FR-03, FR-07: Student submits reflection for REVIEWED submission.
   * Single conditional UPDATE protects against race conditions.
   */
  async submitReflection(
    submissionId: string,
    studentId: string,
    dto: SubmitReflectionDto,
  ): Promise<ReviewStudySubmissionDto> {
    const updateRes = await this.db.query<ReviewStudySubmissionRow>(
      `UPDATE review_study_submissions s
       SET reflection_text = $1,
           reflection_status = 'SUBMITTED',
           reflection_submitted_at = NOW(),
           submission_status = 'REFLECTED',
           updated_at = NOW()
       FROM cases c
       WHERE s.id = $2
         AND s.case_id = c.id
         AND s.student_id = $3
         AND c.status = 'PUBLISHED'
         AND s.submission_status = 'REVIEWED'
       RETURNING s.*`,
      [dto.reflectionText, submissionId, studentId],
    );

    if (updateRes.rows.length > 0) {
      return mapReviewStudySubmission(updateRes.rows[0]);
    }

    // Inspect failure reason
    const checkRes = await this.db.query(
      `SELECT s.id, s.student_id, s.submission_status, c.status AS case_status
       FROM review_study_submissions s
       JOIN cases c ON s.case_id = c.id
       WHERE s.id = $1`,
      [submissionId],
    );

    if (checkRes.rows.length === 0) {
      throw new NotFoundException("Review study submission not found");
    }

    const row = checkRes.rows[0];
    if (row.case_status !== "PUBLISHED") {
      throw new NotFoundException("Review study submission not found");
    }

    if (row.student_id !== studentId) {
      throw new ForbiddenException("You do not have permission to submit reflection for this submission");
    }

    if (row.submission_status === "SUBMITTED") {
      throw new ConflictException("Submission has not been reviewed by a lecturer yet");
    }

    if (row.submission_status === "REFLECTED") {
      throw new ConflictException("Reflection has already been submitted");
    }

    throw new ConflictException("Submission is not in REVIEWED status");
  }

  /**
   * E5: GET /review-study/submissions/:submissionId/feedback
   * FR-08: Student retrieves lecturer feedback on own submission.
   * R-INV01: Case must be PUBLISHED.
   * Returns { feedback: LecturerFeedbackDto | null }.
   */
  async getFeedback(
    submissionId: string,
    studentId: string,
  ): Promise<{ feedback: LecturerFeedbackDto | null }> {
    const checkRes = await this.db.query(
      `SELECT s.id, s.student_id, c.status AS case_status
       FROM review_study_submissions s
       JOIN cases c ON s.case_id = c.id
       WHERE s.id = $1`,
      [submissionId],
    );

    if (checkRes.rows.length === 0) {
      throw new NotFoundException("Review study submission not found");
    }

    const row = checkRes.rows[0];
    if (row.case_status !== "PUBLISHED") {
      throw new NotFoundException("Review study submission not found");
    }

    if (row.student_id !== studentId) {
      throw new ForbiddenException("You do not have access to this feedback");
    }

    const feedbackRes = await this.db.query(
      `SELECT lf.*, u.full_name AS lecturer_name
         FROM lecturer_feedback lf
         LEFT JOIN users u ON u.id = lf.lecturer_id
        WHERE lf.review_submission_id = $1`,
      [submissionId],
    );

    if (feedbackRes.rows.length === 0) {
      return { feedback: null };
    }

    return { feedback: mapLecturerFeedback(feedbackRes.rows[0]) };
  }
}
