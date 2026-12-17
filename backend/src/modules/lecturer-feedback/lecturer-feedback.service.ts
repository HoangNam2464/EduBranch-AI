import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { AiClientService } from "../../common/ai-client/ai-client.service";
import { DatabaseService } from "../../common/database/database.service";
import { CreateLecturerFeedbackDto } from "./dto/create-lecturer-feedback.dto";
import { SubmissionQueueQueryDto } from "./dto/submission-queue-query.dto";
import { SuggestFeedbackDto } from "./dto/suggest-feedback.dto";

export interface LecturerFeedbackRow {
  id: string;
  lecturer_id: string;
  lecturer_name?: string | null;
  branching_attempt_id: string | null;
  review_submission_id: string | null;
  feedback_text: string;
  created_at: Date | string;
  updated_at: Date | string;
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

export function mapLecturerFeedback(row: LecturerFeedbackRow): LecturerFeedbackDto {
  return {
    id: row.id,
    lecturerId: row.lecturer_id,
    ...(row.lecturer_name !== undefined ? { lecturerName: row.lecturer_name ?? null } : {}),
    branchingAttemptId: row.branching_attempt_id ?? null,
    reviewSubmissionId: row.review_submission_id ?? null,
    feedbackText: row.feedback_text,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export interface StepDto {
  nodeId: string;
  situation: string;
  selectedOptionText: string;
  selectedOptionIndex?: number;
  reasoningText: string | null;
}

export interface SubmissionQueueItemDto {
  targetType: "REVIEW_STUDY" | "BRANCHING_STUDY";
  targetId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  courseId: string;
  courseName: string;
  courseCode: string | null;
  caseId: string;
  caseGroupId?: string;
  caseVersion?: number;
  caseTitle: string;
  submittedAt: string;
  isLate: boolean;
  feedbackStatus: "PENDING" | "REVIEWED";
  existingFeedback: LecturerFeedbackDto | null;
  reflectionStatus: "NOT_STARTED" | "SUBMITTED";
  reflectionText: string | null;

  submissionStatus?: "SUBMITTED" | "REVIEWED" | "REFLECTED";
  studentAnalysis?: string | null;
  proposedSolution?: string;
  reasoningText?: string;

  attemptNumber?: number;
  isCompleted?: boolean;
  outcomeSituation?: string | null;
  stepsCount?: number;
  steps?: StepDto[];
}

@Injectable()
export class LecturerFeedbackService {

  constructor(
    private readonly db: DatabaseService,
    @Optional() private readonly aiClient?: AiClientService,
  ) {}

  async suggestDraft(
    lecturerId: string,
    dto: SuggestFeedbackDto,
  ): Promise<{ suggestedText: string; model: string }> {
    const hasBranching = Boolean(dto.branchingAttemptId);
    const hasReview = Boolean(dto.reviewSubmissionId);
    if (hasBranching === hasReview) {
      throw new BadRequestException(
        "Exactly one of branchingAttemptId or reviewSubmissionId must be provided",
      );
    }
    if (!this.aiClient) {
      throw new BadGatewayException("AI feedback assistant is not configured");
    }

    const locale = dto.locale === "en" ? "en" : "vi";
    const guidance = dto.lecturerGuidance?.trim() || undefined;

    if (dto.branchingAttemptId) {
      const attemptRes = await this.db.query(
        `SELECT a.id,
                a.attempt_number,
                a.is_completed,
                a.reflection_text,
                c.title AS case_title,
                c.description AS case_description,
                co.lecturer_id,
                out_n.situation AS outcome_situation
           FROM branching_attempts a
           JOIN cases c ON c.id = a.case_id
           JOIN courses co ON co.id = c.course_id
           LEFT JOIN case_nodes out_n ON out_n.id = a.outcome_node_id
          WHERE a.id = $1`,
        [dto.branchingAttemptId],
      );
      if (attemptRes.rows.length === 0) {
        throw new NotFoundException("Branching attempt not found");
      }
      const attempt = attemptRes.rows[0];
      if (attempt.lecturer_id !== lecturerId) {
        throw new ForbiddenException("You do not own the course for this branching attempt");
      }
      if (!attempt.is_completed) {
        throw new ConflictException("Cannot suggest feedback on an incomplete branching attempt");
      }

      const stepsRes = await this.db.query(
        `SELECT cn.situation,
                cn.is_pivotal,
                opt.option_text,
                opt.consequence,
                sr.reasoning_text
           FROM student_reasoning sr
           JOIN case_nodes cn ON cn.id = sr.node_id
           JOIN case_options opt ON opt.id = sr.selected_option_id
          WHERE sr.attempt_id = $1
          ORDER BY sr.submitted_at ASC`,
        [dto.branchingAttemptId],
      );

      const stepLines = stepsRes.rows.map((s: any, idx: number) => {
        const pivotalTag = s.is_pivotal ? " [Pivotal Decision]" : "";
        const reasoning = s.reasoning_text?.trim() ? s.reasoning_text.trim() : "(No reasoning written)";
        return (
          `Step ${idx + 1}${pivotalTag}:\n` +
          `- Situation: ${s.situation}\n` +
          `- Chosen Option: ${s.option_text}\n` +
          `- Consequence: ${s.consequence ?? ""}\n` +
          `- Student Retrospective Reasoning: ${reasoning}`
        );
      });

      const studentWorkParts = [
        `Attempt #${attempt.attempt_number}`,
        ...stepLines,
        `Terminal Outcome: ${attempt.outcome_situation ?? "(Completed)"}`,
        `Post-Journey Reflection: ${attempt.reflection_text?.trim() || "(Not submitted yet)"}`,
      ];

      const aiRes = await this.aiClient.suggestFeedback({
        learning_mode: "BRANCHING_STUDY",
        case_title: String(attempt.case_title || "Branching Case"),
        case_context: String(attempt.case_description || attempt.case_title || "University decision scenario"),
        student_work: studentWorkParts.join("\n\n").slice(0, 15500),
        lecturer_guidance: guidance,
        locale,
      });

      return {
        suggestedText: aiRes.suggested_text,
        model: aiRes.model,
      };
    }

    const subRes = await this.db.query(
      `SELECT s.id,
              s.student_analysis,
              s.proposed_solution,
              s.reasoning_text,
              s.reflection_text,
              c.title AS case_title,
              c.description AS case_description,
              c.context_text,
              c.problem_text,
              co.lecturer_id
         FROM review_study_submissions s
         JOIN cases c ON c.id = s.case_id
         JOIN courses co ON co.id = c.course_id
        WHERE s.id = $1`,
      [dto.reviewSubmissionId],
    );
    if (subRes.rows.length === 0) {
      throw new NotFoundException("Review study submission not found");
    }
    const sub = subRes.rows[0];
    if (sub.lecturer_id !== lecturerId) {
      throw new ForbiddenException("You do not own the course for this review study submission");
    }

    const caseContextParts = [
      sub.case_description ? `Description: ${sub.case_description}` : "",
      sub.context_text ? `Context: ${sub.context_text}` : "",
      sub.problem_text ? `Problem: ${sub.problem_text}` : "",
    ].filter(Boolean);

    const studentWorkParts = [
      sub.student_analysis?.trim() ? `Student Analysis:\n${sub.student_analysis.trim()}` : "",
      `Proposed Solution:\n${String(sub.proposed_solution || "").trim()}`,
      `Reasoning:\n${String(sub.reasoning_text || "").trim()}`,
      sub.reflection_text?.trim() ? `Reflection:\n${sub.reflection_text.trim()}` : "",
    ].filter(Boolean);

    const aiRes = await this.aiClient.suggestFeedback({
      learning_mode: "REVIEW_STUDY",
      case_title: String(sub.case_title || "Review Study Case"),
      case_context: (caseContextParts.join("\n\n") || String(sub.case_title)).slice(0, 11500),
      student_work: studentWorkParts.join("\n\n").slice(0, 15500),
      lecturer_guidance: guidance,
      locale,
    });

    return {
      suggestedText: aiRes.suggested_text,
      model: aiRes.model,
    };
  }

  async create(lecturerId: string, dto: CreateLecturerFeedbackDto): Promise<LecturerFeedbackDto> {
    const hasBranching = !!dto.branchingAttemptId;
    const hasReview = !!dto.reviewSubmissionId;

    if ((hasBranching && hasReview) || (!hasBranching && !hasReview)) {
      throw new BadRequestException("Exactly one of branchingAttemptId or reviewSubmissionId must be provided");
    }

    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      let createdRow: LecturerFeedbackRow;

      if (dto.branchingAttemptId) {
        const attemptRes = await client.query(
          `SELECT a.id, a.is_completed, a.case_id, co.lecturer_id
           FROM branching_attempts a
           JOIN cases c ON a.case_id = c.id
           JOIN courses co ON c.course_id = co.id
           WHERE a.id = $1
           FOR UPDATE OF a`,
          [dto.branchingAttemptId],
        );

        if (attemptRes.rows.length === 0) {
          throw new NotFoundException("Branching attempt not found");
        }

        const attempt = attemptRes.rows[0];
        if (attempt.lecturer_id !== lecturerId) {
          throw new ForbiddenException("You do not own the course for this branching attempt");
        }

        if (!attempt.is_completed) {
          throw new ConflictException("Cannot give feedback on an incomplete branching attempt");
        }

        const existingFeedback = await client.query(
          `SELECT id FROM lecturer_feedback WHERE branching_attempt_id = $1`,
          [dto.branchingAttemptId],
        );
        if (existingFeedback.rows.length > 0) {
          throw new ConflictException("Feedback already exists for this branching attempt");
        }

        const feedbackId = randomUUID();
        const insertRes = await client.query<LecturerFeedbackRow>(
          `INSERT INTO lecturer_feedback (
             id, lecturer_id, branching_attempt_id, review_submission_id, feedback_text
           ) VALUES ($1, $2, $3, NULL, $4)
           RETURNING *`,
          [feedbackId, lecturerId, dto.branchingAttemptId, dto.feedbackText],
        );

        createdRow = insertRes.rows[0];
      } else {
        const subRes = await client.query(
          `SELECT s.id, s.submission_status, s.case_id, co.lecturer_id
           FROM review_study_submissions s
           JOIN cases c ON s.case_id = c.id
           JOIN courses co ON c.course_id = co.id
           WHERE s.id = $1
           FOR UPDATE OF s`,
          [dto.reviewSubmissionId],
        );

        if (subRes.rows.length === 0) {
          throw new NotFoundException("Review study submission not found");
        }

        const sub = subRes.rows[0];
        if (sub.lecturer_id !== lecturerId) {
          throw new ForbiddenException("You do not own the course for this review study submission");
        }

        const existingFeedback = await client.query(
          `SELECT id FROM lecturer_feedback WHERE review_submission_id = $1`,
          [dto.reviewSubmissionId],
        );
        if (existingFeedback.rows.length > 0) {
          throw new ConflictException("Feedback already exists for this review study submission");
        }

        const feedbackId = randomUUID();
        const insertRes = await client.query<LecturerFeedbackRow>(
          `INSERT INTO lecturer_feedback (
             id, lecturer_id, branching_attempt_id, review_submission_id, feedback_text
           ) VALUES ($1, $2, NULL, $3, $4)
           RETURNING *`,
          [feedbackId, lecturerId, dto.reviewSubmissionId, dto.feedbackText],
        );

        createdRow = insertRes.rows[0];

        await client.query(
          `UPDATE review_study_submissions
           SET submission_status = 'REVIEWED', updated_at = NOW()
           WHERE id = $1 AND submission_status = 'SUBMITTED'`,
          [dto.reviewSubmissionId],
        );
      }

      await client.query(
        `INSERT INTO notifications (user_id, case_id, type, title, body, link_path)
         SELECT recipient.student_id, c.id, 'FEEDBACK_RECEIVED', LEFT('Nhận xét mới – ' || c.title, 255), c.title,
                '/student/cases/' || c.id || recipient.path
           FROM (
             SELECT student_id, case_id, '/attempt/' || id || '/review' AS path
               FROM branching_attempts WHERE id = $1
             UNION ALL
             SELECT student_id, case_id, '/review-study/' || id || '/feedback'
               FROM review_study_submissions WHERE id = $2
           ) recipient JOIN cases c ON c.id = recipient.case_id`,
        [dto.branchingAttemptId ?? null, dto.reviewSubmissionId ?? null],
      );
      await client.query("COMMIT");
      return mapLecturerFeedback(createdRow);
    } catch (err: any) {
      await client.query("ROLLBACK");
      if (err.code === "23505") {
        throw new ConflictException("Feedback already exists for this target");
      }
      if (err.code === "23514") {
        throw new BadRequestException("Feedback data violates constraints");
      }
      throw err;
    } finally {
      client.release();
    }
  }

  async getQueue(
    lecturerId: string,
    query: SubmissionQueueQueryDto,
  ): Promise<{ items: SubmissionQueueItemDto[] }> {
    if (query.courseId) {
      const courseRes = await this.db.query(
        `SELECT id, lecturer_id FROM courses WHERE id = $1`,
        [query.courseId],
      );
      if (courseRes.rows.length === 0) {
        throw new NotFoundException("Course not found");
      }
      if (courseRes.rows[0].lecturer_id !== lecturerId) {
        throw new ForbiddenException("You do not own this course");
      }
    }

    if (query.caseId) {
      const caseRes = await this.db.query(
        `SELECT c.id, co.lecturer_id
         FROM cases c
         JOIN courses co ON c.course_id = co.id
         WHERE c.id = $1`,
        [query.caseId],
      );
      if (caseRes.rows.length === 0) {
        throw new NotFoundException("Case not found");
      }
      if (caseRes.rows[0].lecturer_id !== lecturerId) {
        throw new ForbiddenException("You do not own this case");
      }
    }

    const reviewRes = await this.db.query(
      `SELECT
         s.id AS "targetId",
         'REVIEW_STUDY' AS "targetType",
         s.student_id AS "studentId",
         u.full_name AS "studentName",
         COALESCE(u.legacy_demo_login, u.demo_login, u.email) AS "studentEmail",
         co.id AS "courseId",
         co.name AS "courseName",
         co.course_code AS "courseCode",
         c.id AS "caseId",
         COALESCE(c.case_group_id, c.id) AS "caseGroupId",
         c.version AS "caseVersion",
         c.title AS "caseTitle",
         s.submitted_at AS "submittedAt",
         s.is_late AS "isLate",
         s.submission_status AS "submissionStatus",
         s.reflection_status AS "reflectionStatus",
         s.reflection_text AS "reflectionText",
         s.student_analysis AS "studentAnalysis",
         s.proposed_solution AS "proposedSolution",
         s.reasoning_text AS "reasoningText",
         f.id AS "feedbackId",
         f.lecturer_id AS "feedbackLecturerId",
         f.branching_attempt_id AS "feedbackBranchingAttemptId",
         f.review_submission_id AS "feedbackReviewSubmissionId",
         f.feedback_text AS "feedbackText",
         f.created_at AS "feedbackCreatedAt",
         f.updated_at AS "feedbackUpdatedAt"
       FROM review_study_submissions s
       JOIN users u ON s.student_id = u.id
       JOIN cases c ON s.case_id = c.id
       JOIN courses co ON c.course_id = co.id
       LEFT JOIN lecturer_feedback f ON f.review_submission_id = s.id
       WHERE co.lecturer_id = $1
         AND ($2::uuid IS NULL OR co.id = $2::uuid)
         AND ($3::uuid IS NULL OR c.id = $3::uuid)`,
      [lecturerId, query.courseId ?? null, query.caseId ?? null],
    );

    const reviewItems: SubmissionQueueItemDto[] = reviewRes.rows.map((row) => ({
      targetType: "REVIEW_STUDY",
      targetId: row.targetId,
      studentId: row.studentId,
      studentName: row.studentName,
      studentEmail: row.studentEmail,
      courseId: row.courseId,
      courseName: row.courseName,
      courseCode: row.courseCode ?? null,
      caseId: row.caseId,
      caseGroupId: row.caseGroupId ?? row.caseId,
      caseVersion:
        row.caseVersion !== undefined && row.caseVersion !== null ? Number(row.caseVersion) || 1 : 1,
      caseTitle: row.caseTitle,
      submittedAt: new Date(row.submittedAt).toISOString(),
      isLate: Boolean(row.isLate),
      feedbackStatus: row.feedbackId ? "REVIEWED" : "PENDING",
      existingFeedback: row.feedbackId
        ? {
            id: row.feedbackId,
            lecturerId: row.feedbackLecturerId,
            branchingAttemptId: row.feedbackBranchingAttemptId ?? null,
            reviewSubmissionId: row.feedbackReviewSubmissionId ?? null,
            feedbackText: row.feedbackText,
            createdAt: new Date(row.feedbackCreatedAt).toISOString(),
            updatedAt: new Date(row.feedbackUpdatedAt).toISOString(),
          }
        : null,
      reflectionStatus: row.reflectionStatus,
      reflectionText: row.reflectionText ?? null,
      submissionStatus: row.submissionStatus,
      studentAnalysis: row.studentAnalysis ?? null,
      proposedSolution: row.proposedSolution,
      reasoningText: row.reasoningText,
    }));

    const branchingRes = await this.db.query(
      `SELECT
         a.id AS "targetId",
         'BRANCHING_STUDY' AS "targetType",
         a.student_id AS "studentId",
         u.full_name AS "studentName",
         COALESCE(u.legacy_demo_login, u.demo_login, u.email) AS "studentEmail",
         co.id AS "courseId",
         co.name AS "courseName",
         co.course_code AS "courseCode",
         c.id AS "caseId",
         COALESCE(c.case_group_id, c.id) AS "caseGroupId",
         c.version AS "caseVersion",
         c.title AS "caseTitle",
         COALESCE(a.completed_at, a.updated_at) AS "submittedAt",
         a.is_late AS "isLate",
         a.attempt_number AS "attemptNumber",
         a.is_completed AS "isCompleted",
         a.reflection_status AS "reflectionStatus",
         a.reflection_text AS "reflectionText",
         cn.situation AS "outcomeSituation",
         f.id AS "feedbackId",
         f.lecturer_id AS "feedbackLecturerId",
         f.branching_attempt_id AS "feedbackBranchingAttemptId",
         f.review_submission_id AS "feedbackReviewSubmissionId",
         f.feedback_text AS "feedbackText",
         f.created_at AS "feedbackCreatedAt",
         f.updated_at AS "feedbackUpdatedAt"
       FROM branching_attempts a
       JOIN users u ON a.student_id = u.id
       JOIN cases c ON a.case_id = c.id
       JOIN courses co ON c.course_id = co.id
       LEFT JOIN case_nodes cn ON a.outcome_node_id = cn.id
       LEFT JOIN lecturer_feedback f ON f.branching_attempt_id = a.id
       WHERE a.is_completed = TRUE
         AND co.lecturer_id = $1
         AND ($2::uuid IS NULL OR co.id = $2::uuid)
         AND ($3::uuid IS NULL OR c.id = $3::uuid)`,
      [lecturerId, query.courseId ?? null, query.caseId ?? null],
    );

    const branchingAttemptIds: string[] = branchingRes.rows.map((r) => r.targetId);
    const stepsByAttemptId = new Map<string, StepDto[]>();

    if (branchingAttemptIds.length > 0) {
      const stepsRes = await this.db.query(
        `SELECT
           sr.attempt_id,
           sr.node_id AS "nodeId",
           cn.situation,
           co.option_text AS "selectedOptionText",
           co.option_index AS "selectedOptionIndex",
           sr.reasoning_text AS "reasoningText",
           sr.submitted_at
         FROM student_reasoning sr
         JOIN case_nodes cn ON sr.node_id = cn.id
         JOIN case_options co ON sr.selected_option_id = co.id
         WHERE sr.attempt_id = ANY($1::uuid[])
         ORDER BY sr.submitted_at ASC`,
        [branchingAttemptIds],
      );

      for (const stepRow of stepsRes.rows) {
        const attemptId = stepRow.attempt_id;
        if (!stepsByAttemptId.has(attemptId)) {
          stepsByAttemptId.set(attemptId, []);
        }
        stepsByAttemptId.get(attemptId)!.push({
          nodeId: stepRow.nodeId,
          situation: stepRow.situation,
          selectedOptionText: stepRow.selectedOptionText,
          ...(typeof stepRow.selectedOptionIndex === "number"
            ? { selectedOptionIndex: stepRow.selectedOptionIndex }
            : {}),
          reasoningText: stepRow.reasoningText ?? null,
        });
      }
    }

    const branchingItems: SubmissionQueueItemDto[] = branchingRes.rows.map((row) => {
      const steps = stepsByAttemptId.get(row.targetId) ?? [];
      return {
        targetType: "BRANCHING_STUDY",
        targetId: row.targetId,
        studentId: row.studentId,
        studentName: row.studentName,
        studentEmail: row.studentEmail,
        courseId: row.courseId,
        courseName: row.courseName,
        courseCode: row.courseCode ?? null,
        caseId: row.caseId,
        caseGroupId: row.caseGroupId ?? row.caseId,
        caseVersion:
          row.caseVersion !== undefined && row.caseVersion !== null ? Number(row.caseVersion) || 1 : 1,
        caseTitle: row.caseTitle,
        submittedAt: new Date(row.submittedAt).toISOString(),
        isLate: Boolean(row.isLate),
        feedbackStatus: row.feedbackId ? "REVIEWED" : "PENDING",
        existingFeedback: row.feedbackId
          ? {
              id: row.feedbackId,
              lecturerId: row.feedbackLecturerId,
              branchingAttemptId: row.feedbackBranchingAttemptId ?? null,
              reviewSubmissionId: row.feedbackReviewSubmissionId ?? null,
              feedbackText: row.feedbackText,
              createdAt: new Date(row.feedbackCreatedAt).toISOString(),
              updatedAt: new Date(row.feedbackUpdatedAt).toISOString(),
            }
          : null,
        reflectionStatus: row.reflectionStatus,
        reflectionText: row.reflectionText ?? null,
        attemptNumber: row.attemptNumber,
        isCompleted: row.isCompleted,
        outcomeSituation: row.outcomeSituation ?? null,
        stepsCount: steps.length,
        steps,
      };
    });

    const items = [...reviewItems, ...branchingItems].sort((a, b) => {
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });

    return { items };
  }
}
