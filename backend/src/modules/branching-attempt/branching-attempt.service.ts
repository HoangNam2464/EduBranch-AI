import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../common/database/database.service";

/** INV-01: students never act on or see an attempt of a case that is not PUBLISHED. */
const UNPUBLISHED_CASE_MESSAGE = "This case is not published";
import { randomUUID } from "crypto";
import { ChooseOptionDto } from "./dto/choose-option.dto";
import { SaveReasoningDto } from "./dto/save-reasoning.dto";
import { SubmitReflectionDto } from "./dto/submit-reflection.dto";

export { ChooseOptionDto, SaveReasoningDto, SubmitReflectionDto };

@Injectable()
export class BranchingAttemptService {
  private readonly logger = new Logger(BranchingAttemptService.name);

  constructor(private readonly db: DatabaseService) {}

  /**
   * Verify student identity from authenticated token
   */
  async resolveStudent(studentId?: string): Promise<string> {
    if (!studentId) {
      throw new ForbiddenException("Authentication required: student identity missing");
    }

    const res = await this.db.query(
      "SELECT id FROM users WHERE id = $1 AND role = 'STUDENT'",
      [studentId],
    );
    if (res.rows.length === 0) {
      throw new ForbiddenException("Invalid student identity");
    }
    return res.rows[0].id;
  }

  private async assertCoherentNode(client: PoolClient, nodeId: string, caseId: string): Promise<{ is_terminal: boolean }> {
    const result = await client.query(
      `SELECT n.is_terminal, COUNT(o.id)::int AS option_count
       FROM case_nodes n LEFT JOIN case_options o ON o.node_id = n.id
       WHERE n.id = $1 AND n.case_id = $2 GROUP BY n.id, n.is_terminal`,
      [nodeId, caseId],
    );
    const node = result.rows[0];
    if (!node) throw new BadRequestException("Node does not belong to this case");
    const count = Number(node.option_count);
    if (node.is_terminal === true ? count !== 0 : node.is_terminal !== false || count < 2 || count > 4) {
      throw new BadRequestException("Node terminal flag and option count are inconsistent");
    }
    return node;
  }

  /**
   * Flow 4: Start or Retry Branching Attempt
   * - Enforces PUBLISHED status invariant (students cannot start unpublished cases).
   * - Finds previous attempts, increments attempt_number.
   * - Sets initial current_node_id to case.root_node_id.
   */
  async startAttempt(caseId: string, studentId: string) {
    const effectiveStudentId = await this.resolveStudent(studentId);

    const client = await this.db.getClient();
    const attemptId = randomUUID();
    try {
      await client.query("BEGIN");

      const caseRes = await client.query(
        `SELECT id, title, status, root_node_id, learning_mode, max_attempts,
                due_at, late_policy,
                (due_at IS NOT NULL AND NOW() > due_at) AS is_past_due
           FROM cases
          WHERE id = $1
          FOR UPDATE`,
        [caseId],
      );
      if (caseRes.rows.length === 0) {
        throw new NotFoundException(`Case ${caseId} not found`);
      }

      const caseData = caseRes.rows[0];
      if (caseData.status !== "PUBLISHED") {
        throw new ForbiddenException("Cannot start attempt on an unpublished case");
      }

      if (caseData.learning_mode !== "BRANCHING_STUDY") {
        throw new BadRequestException("Case is not a BRANCHING_STUDY mode case");
      }

      const startDeadline = this.evaluateDeadline(caseData);
      if (startDeadline.isPastDue && startDeadline.latePolicy === "CLOSE_AFTER_DEADLINE") {
        this.throwDeadlineClosed(caseData.due_at);
      }

      if (!caseData.root_node_id) {
        throw new BadRequestException("Case does not have an active root node");
      }

      const root = await this.assertCoherentNode(client, caseData.root_node_id, caseId);
      if (root.is_terminal) throw new BadRequestException("A branching root must be a decision node");

      // Determine attempt number and enforce optional retry ceiling (Spec 024 / C4) under case row lock
      const prevAttemptsRes = await client.query(
        "SELECT COUNT(*)::int AS total_count, COALESCE(MAX(attempt_number), 0) as max_num FROM branching_attempts WHERE case_id = $1 AND student_id = $2",
        [caseId, effectiveStudentId],
      );
      const maxNum = parseInt(prevAttemptsRes.rows[0]?.max_num ?? "0", 10);
      const totalAttempts =
        prevAttemptsRes.rows[0]?.total_count !== undefined
          ? Number(prevAttemptsRes.rows[0].total_count)
          : maxNum;
      if (
        caseData.max_attempts !== null &&
        caseData.max_attempts !== undefined &&
        totalAttempts >= Number(caseData.max_attempts)
      ) {
        throw new ConflictException({
          statusCode: 409,
          error: "Conflict",
          code: "MAX_ATTEMPTS_REACHED",
          maxAttempts: Number(caseData.max_attempts),
          message: "Maximum number of attempts reached for this case",
        });
      }
      const attemptNumber = maxNum + 1;

      try {
        await client.query(
          `INSERT INTO branching_attempts (id, student_id, case_id, attempt_number, current_node_id, is_completed, is_late, reflection_status)
           VALUES ($1, $2, $3, $4, $5, FALSE, $6, 'NOT_STARTED')`,
          [
            attemptId,
            effectiveStudentId,
            caseId,
            attemptNumber,
            caseData.root_node_id,
            startDeadline.isPastDue,
          ],
        );
      } catch (err: any) {
        if (
          err?.code === "23505" &&
          (err?.constraint === "uq_branching_attempt_number" ||
            !err?.constraint ||
            String(err?.message).includes("uq_branching_attempt_number"))
        ) {
          throw new ConflictException("Concurrent attempt creation conflict; please retry");
        }
        throw err;
      }

      await client.query("COMMIT");
    } catch (e: any) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // ignore rollback error
      }
      this.logger.error(`Error starting attempt: ${e?.message}`, e?.stack);
      throw e;
    } finally {
      client.release();
    }

    return this.getAttempt(attemptId, effectiveStudentId);
  }

  /**
   * Get Attempt Details with Steps and Current Node
   * - P0-SEC-02: For ongoing attempts, hides next_node_id and consequences.
   * - Consequences and alternative options are revealed ONLY when is_completed is TRUE (REVIEW phase).
   */
  async getAttempt(attemptId: string, studentId?: string, isLecturer = false) {
    const attemptRes = await this.db.query(
      `SELECT a.*,
              c.title as case_title,
              c.description as case_description,
              c.status as case_status,
              c.max_attempts as case_max_attempts,
              lf.id as feedback_id,
              lf.lecturer_id as feedback_lecturer_id,
              lu.full_name as feedback_lecturer_name,
              lf.feedback_text as feedback_text,
              lf.created_at as feedback_created_at,
              lf.updated_at as feedback_updated_at
       FROM branching_attempts a
       JOIN cases c ON a.case_id = c.id
       LEFT JOIN lecturer_feedback lf ON lf.branching_attempt_id = a.id
       LEFT JOIN users lu ON lu.id = lf.lecturer_id
       WHERE a.id = $1`,
      [attemptId],
    );
    if (attemptRes.rows.length === 0) {
      throw new NotFoundException(`Attempt ${attemptId} not found`);
    }

    const attempt = attemptRes.rows[0];

    // Ownership check: If not lecturer, must be owner student
    if (!isLecturer && studentId && attempt.student_id !== studentId) {
      throw new ForbiddenException("You do not have permission to view this attempt");
    }

    // INV-01 (D5, PO 2026-11-27): a student sees an attempt only while its case is PUBLISHED. A case with
    // attempts cannot leave PUBLISHED (CaseService.updateCaseStatus), so this only guards older data.
    if (!isLecturer && attempt.case_status !== "PUBLISHED") {
      throw new ForbiddenException(UNPUBLISHED_CASE_MESSAGE);
    }

    // Fetch steps taken
    const stepsRes = await this.db.query(
      `SELECT r.id as reasoning_id, r.node_id, r.selected_option_id, r.reasoning_text, r.submitted_at,
              n.situation, n.is_terminal, n.is_pivotal, n.node_index,
              o.option_text, o.consequence, o.next_node_id, o.option_index as selected_option_index
       FROM student_reasoning r
       JOIN case_nodes n ON r.node_id = n.id
       JOIN case_options o ON r.selected_option_id = o.id
       WHERE r.attempt_id = $1
       ORDER BY r.submitted_at ASC`,
      [attemptId],
    );

    const steps = [];
    for (const step of stepsRes.rows) {
      let otherOptions = [];
      // Only reveal alternative options and consequences after completion (REVIEW phase)
      if (attempt.is_completed) {
        const otherOptionsRes = await this.db.query(
          "SELECT id, option_text as text FROM case_options WHERE node_id = $1 AND id != $2 ORDER BY option_index ASC NULLS LAST, id ASC",
          [step.node_id, step.selected_option_id],
        );
        otherOptions = otherOptionsRes.rows;
      }

      steps.push({
        nodeId: step.node_id,
        situation: step.situation,
        isPivotal: Boolean(step.is_pivotal),
        selectedOptionId: step.selected_option_id,
        selectedOptionText: step.option_text,
        ...(typeof step.selected_option_index === "number"
          ? { selectedOptionIndex: step.selected_option_index }
          : {}),
        consequence: attempt.is_completed ? step.consequence : undefined,
        reasoningId: step.reasoning_id,
        reasoningText: step.reasoning_text,
        submittedAt: step.submitted_at,
        otherOptions,
      });
    }

    // Fetch current node info if not completed (P0-SEC-02: hide next_node_id and consequence)
    let currentNode = null;
    if (attempt.current_node_id && !attempt.is_completed) {
      const nodeRes = await this.db.query(
        "SELECT id, situation, is_terminal, node_index FROM case_nodes WHERE id = $1",
        [attempt.current_node_id],
      );
      if (nodeRes.rows.length > 0) {
        const node = nodeRes.rows[0];
        // Only return id and text; NO next_node_id, NO consequence
        const optionsRes = await this.db.query(
          "SELECT id, option_text as text FROM case_options WHERE node_id = $1 ORDER BY option_index ASC NULLS LAST, id ASC",
          [node.id],
        );
        currentNode = {
          id: node.id,
          situation: node.situation,
          isTerminal: node.is_terminal,
          nodeIndex: node.node_index,
          options: optionsRes.rows,
        };
      }
    }

    // Fetch outcome node if completed
    let outcomeNode = null;
    if (attempt.outcome_node_id) {
      const outcomeRes = await this.db.query(
        "SELECT id, situation, is_terminal, node_index FROM case_nodes WHERE id = $1",
        [attempt.outcome_node_id],
      );
      if (outcomeRes.rows.length > 0) {
        outcomeNode = outcomeRes.rows[0];
      }
    }

    const lecturerFeedback =
      attempt.is_completed && attempt.feedback_id
        ? {
            id: attempt.feedback_id,
            lecturerId: attempt.feedback_lecturer_id,
            lecturerName: attempt.feedback_lecturer_name ?? null,
            feedbackText: attempt.feedback_text,
            createdAt: new Date(attempt.feedback_created_at).toISOString(),
            updatedAt: new Date(attempt.feedback_updated_at ?? attempt.feedback_created_at).toISOString(),
          }
        : null;

    return {
      id: attempt.id,
      caseId: attempt.case_id,
      caseTitle: attempt.case_title,
      caseDescription: attempt.case_description,
      maxAttempts: attempt.case_max_attempts ?? null,
      studentId: attempt.student_id,
      attemptNumber: attempt.attempt_number,
      currentNodeId: attempt.current_node_id,
      outcomeNodeId: attempt.outcome_node_id,
      outcomeNode,
      isCompleted: attempt.is_completed,
      isLate: Boolean(attempt.is_late),
      reflectionText: attempt.reflection_text,
      reflectionStatus: attempt.reflection_status,
      reflectionSubmittedAt: attempt.reflection_submitted_at,
      startedAt: attempt.started_at,
      completedAt: attempt.completed_at,
      lecturerFeedback,
      currentNode,
      steps,
    };
  }

  /**
   * Flow 4: Experience-First Continuous Navigation
   * - P0-DATA-04: Protected by database transaction with SELECT ... FOR UPDATE.
   * - Enforces student ownership check.
   * - Non-blocking: student picks option, recorded immediately in student_reasoning.
   * - Consequence hidden until REVIEW phase.
   * - Transitions to next_node_id.
   * - Automatically completes attempt when terminal node is reached.
   */
  async chooseOption(attemptId: string, studentId: string, dto: ChooseOptionDto) {
    const client = await this.db.getClient();
    let completedCaseId: string | null = null;
    try {
      await client.query("BEGIN");

      // Pessimistic lock on attempt row
      const attemptRes = await client.query(
        "SELECT * FROM branching_attempts WHERE id = $1 FOR UPDATE",
        [attemptId],
      );
      if (attemptRes.rows.length === 0) {
        throw new NotFoundException(`Attempt ${attemptId} not found`);
      }

      const attempt = attemptRes.rows[0];

      // Ownership enforcement
      if (attempt.student_id !== studentId) {
        throw new ForbiddenException("You do not have permission to modify this attempt");
      }

      const stepDeadline = await this.assertCasePublishedAndOpen(client, attempt.case_id);

      if (attempt.is_completed) {
        throw new BadRequestException("This attempt has already reached its terminal outcome");
      }

      if (attempt.current_node_id !== dto.nodeId) {
        throw new BadRequestException("Submitted node does not match attempt's current node");
      }

      const current = await this.assertCoherentNode(client, dto.nodeId, attempt.case_id);
      if (current.is_terminal) throw new BadRequestException("Cannot choose an option at a terminal node");

      // Validate that option belongs to node
      const optionRes = await client.query(
        "SELECT id, option_text, consequence, next_node_id FROM case_options WHERE id = $1 AND node_id = $2",
        [dto.selectedOptionId, dto.nodeId],
      );
      if (optionRes.rows.length === 0) {
        throw new BadRequestException("Selected option does not belong to the current node");
      }
      const option = optionRes.rows[0];

      // Record option selection into student_reasoning
      const reasoningId = randomUUID();
      await client.query(
        `INSERT INTO student_reasoning (id, attempt_id, node_id, selected_option_id, submitted_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (attempt_id, node_id)
         DO UPDATE SET selected_option_id = $4, submitted_at = NOW()`,
        [reasoningId, attemptId, dto.nodeId, dto.selectedOptionId],
      );

      const nextNodeId = option.next_node_id;
      let isTerminalTransition = false;

      if (!nextNodeId) throw new BadRequestException("Every option must lead to a node of this case");
      const target = await this.assertCoherentNode(client, nextNodeId, attempt.case_id);
      isTerminalTransition = target.is_terminal;

      if (isTerminalTransition) {
        await client.query(
          `UPDATE branching_attempts
           SET current_node_id = $1,
               outcome_node_id = $1,
               is_completed = TRUE,
               is_late = (COALESCE(is_late, FALSE) OR $3),
               completed_at = NOW(),
               updated_at = NOW()
           WHERE id = $2`,
          [nextNodeId, attemptId, stepDeadline.isPastDue],
        );
        completedCaseId = attempt.case_id;
      } else {
        await client.query(
          `UPDATE branching_attempts
           SET current_node_id = $1,
               is_late = (COALESCE(is_late, FALSE) OR $3),
               updated_at = NOW()
           WHERE id = $2`,
          [nextNodeId, attemptId, stepDeadline.isPastDue],
        );
      }

      await client.query("COMMIT");
    } catch (e: any) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // ignore rollback error
      }
      this.logger.error(`Error choosing option: ${e.message}`, e.stack);
      throw e;
    } finally {
      client.release();
    }

    const completedAttempt = await this.getAttempt(attemptId, studentId);
    if (completedCaseId) {
      await this.notifyLecturerOfSubmission(
        completedCaseId,
        studentId,
        completedAttempt.attemptNumber ?? 1,
      );
    }
    return completedAttempt;
  }

  private async notifyLecturerOfSubmission(
    caseId: string,
    studentId: string,
    attemptNumber: number,
  ): Promise<void> {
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
          ? `New Branching Study submission: ${caseTitle}`
          : `Bài làm Branching Study mới: ${caseTitle}`
      ).slice(0, 250);
      const body =
        locale === "en"
          ? `${studentName} completed attempt #${attemptNumber} for "${caseTitle}" (${courseTag}) and is awaiting your feedback.`
          : `${studentName} đã hoàn thành lần làm thứ ${attemptNumber} cho tình huống "${caseTitle}" (${courseTag}) và đang chờ nhận xét.`;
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
   * Flow 4: Retrospective Reasoning in REVIEW Phase
   * - P0-DATA-04: Protected by FOR UPDATE transaction & ownership check.
   */
  async saveRetrospectiveReasoning(attemptId: string, studentId: string, dto: SaveReasoningDto) {
    const trimmedReasoning =
      typeof dto.reasoningText === "string" ? dto.reasoningText.trim() : "";
    if (trimmedReasoning.length < 1 || trimmedReasoning.length > 2000) {
      throw new BadRequestException(
        "Reasoning text must not be empty after trimming and cannot exceed 2000 characters",
      );
    }

    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      const attemptRes = await client.query(
        "SELECT student_id, case_id, is_completed, reflection_status FROM branching_attempts WHERE id = $1 FOR UPDATE",
        [attemptId],
      );
      if (attemptRes.rows.length === 0) {
        throw new NotFoundException(`Attempt ${attemptId} not found`);
      }

      if (attemptRes.rows[0].student_id !== studentId) {
        throw new ForbiddenException("You do not have permission to modify this attempt");
      }

      await this.assertCasePublished(client, attemptRes.rows[0].case_id);

      if (!attemptRes.rows[0].is_completed) {
        throw new BadRequestException("Retrospective reasoning is available only after the attempt is completed");
      }

      // BE-A09 (Spec 024): Reasoning is immutable once post-journey reflection is SUBMITTED
      if (attemptRes.rows[0].reflection_status === "SUBMITTED") {
        throw new ConflictException({
          statusCode: 409,
          error: "Conflict",
          code: "REASONING_LOCKED_AFTER_REFLECTION",
          message: "Reasoning cannot be modified after reflection has been submitted",
        });
      }

      const reasoningRes = await client.query(
        "SELECT id FROM student_reasoning WHERE attempt_id = $1 AND node_id = $2",
        [attemptId, dto.nodeId],
      );
      if (reasoningRes.rows.length === 0) {
        throw new NotFoundException("Reasoning entry for this decision node does not exist in this attempt");
      }

      await client.query(
        "UPDATE student_reasoning SET reasoning_text = $1 WHERE attempt_id = $2 AND node_id = $3",
        [trimmedReasoning, attemptId, dto.nodeId],
      );

      await client.query("COMMIT");

      return {
        attemptId,
        nodeId: dto.nodeId,
        reasoningText: trimmedReasoning,
        status: "SAVED",
      };
    } catch (e) {
      await client.query("ROLLBACK");
      this.logger.error(`Error saving retrospective reasoning: ${e.message}`, e.stack);
      throw e;
    } finally {
      client.release();
    }
  }

  /**
   * Flow 4: Reflection Submission
   * - P0-DATA-04: Protected by FOR UPDATE transaction.
   * - Checks ownership, checks is_completed.
   * - Prevents duplicate overwrite if already SUBMITTED.
   */
  async submitReflection(attemptId: string, studentId: string, dto: SubmitReflectionDto) {
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      const attemptRes = await client.query(
        `SELECT a.student_id,
                a.case_id,
                a.is_completed,
                a.is_late,
                a.reflection_status,
                ARRAY(
                  SELECT n.id::text
                    FROM student_reasoning sr
                    JOIN case_nodes n ON n.id = sr.node_id
                   WHERE sr.attempt_id = a.id
                     AND n.is_pivotal = TRUE
                     AND (sr.reasoning_text IS NULL OR btrim(sr.reasoning_text) = '')
                   ORDER BY sr.submitted_at ASC
                ) AS missing_pivotal_node_ids
           FROM branching_attempts a
          WHERE a.id = $1
          FOR UPDATE OF a`,
        [attemptId],
      );
      if (attemptRes.rows.length === 0) {
        throw new NotFoundException(`Attempt ${attemptId} not found`);
      }

      const attempt = attemptRes.rows[0];

      if (attempt.student_id !== studentId) {
        throw new ForbiddenException("You do not have permission to modify this attempt");
      }

      const reflectDeadline = await this.assertCasePublishedAndOpen(client, attempt.case_id);

      if (!attempt.is_completed) {
        throw new BadRequestException("Cannot submit reflection before reaching a terminal outcome");
      }

      if (attempt.reflection_status === "SUBMITTED") {
        throw new BadRequestException("Reflection has already been submitted and cannot be overwritten");
      }

      // C3 (Spec 024): Require non-empty trimmed reasoning on every traversed pivotal decision node
      const missingPivotalIds: string[] = Array.isArray(attempt.missing_pivotal_node_ids)
        ? attempt.missing_pivotal_node_ids
        : [];
      if (missingPivotalIds.length > 0) {
        throw new BadRequestException({
          statusCode: 400,
          error: "Bad Request",
          code: "PIVOTAL_REASONING_REQUIRED",
          missingNodeIds: missingPivotalIds,
          message: "All pivotal decision points must have non-empty reasoning before submitting reflection",
        });
      }

      await client.query(
        `UPDATE branching_attempts
         SET reflection_text = $1,
             reflection_status = 'SUBMITTED',
             reflection_submitted_at = NOW(),
             is_late = (COALESCE(is_late, FALSE) OR $3),
             updated_at = NOW()
         WHERE id = $2`,
        [dto.reflectionText, attemptId, reflectDeadline.isPastDue],
      );

      await client.query("COMMIT");

      return {
        attemptId,
        reflectionStatus: "SUBMITTED",
        reflectionText: dto.reflectionText,
        isLate: Boolean(attempt.is_late || reflectDeadline.isPastDue),
      };
    } catch (e) {
      await client.query("ROLLBACK");
      this.logger.error(`Error submitting reflection: ${e.message}`, e.stack);
      throw e;
    } finally {
      client.release();
    }
  }

  /**
   * INV-01 inside an attempt transaction: the case row is read FOR SHARE, so a concurrent status change
   * (which takes FOR UPDATE on the same row) waits for this transaction instead of interleaving.
   */
  private evaluateDeadline(row: any): {
    isPastDue: boolean;
    latePolicy: "ALLOW_LATE_WITH_TAG" | "CLOSE_AFTER_DEADLINE";
    dueAt: string | null;
  } {
    const dueAt = row?.due_at ? new Date(row.due_at).toISOString() : null;
    const isPastDue =
      row?.is_past_due !== undefined
        ? Boolean(row.is_past_due)
        : row?.due_at != null && Date.now() > new Date(row.due_at).getTime();
    const latePolicy =
      row?.late_policy === "CLOSE_AFTER_DEADLINE" ? "CLOSE_AFTER_DEADLINE" : "ALLOW_LATE_WITH_TAG";
    return { isPastDue, latePolicy, dueAt };
  }

  private throwDeadlineClosed(rawDueAt: unknown): never {
    throw new ForbiddenException({
      statusCode: 403,
      error: "Forbidden",
      code: "DEADLINE_CLOSED",
      message: "The submission deadline for this case has passed",
      dueAt: rawDueAt ? new Date(rawDueAt as string | Date).toISOString() : null,
    });
  }

  private async assertCasePublished(client: { query: PoolClient["query"] }, caseId: string) {
    const res = await client.query("SELECT status FROM cases WHERE id = $1 FOR SHARE", [caseId]);
    if (res.rows[0]?.status !== "PUBLISHED") {
      throw new ForbiddenException(UNPUBLISHED_CASE_MESSAGE);
    }
  }

  private async assertCasePublishedAndOpen(client: { query: PoolClient["query"] }, caseId: string) {
    const res = await client.query(
      `SELECT status, due_at, late_policy,
              (due_at IS NOT NULL AND NOW() > due_at) AS is_past_due
         FROM cases
        WHERE id = $1
        FOR SHARE`,
      [caseId],
    );
    const caseRow = res.rows[0];
    if (caseRow?.status !== "PUBLISHED") {
      throw new ForbiddenException(UNPUBLISHED_CASE_MESSAGE);
    }
    const deadline = this.evaluateDeadline(caseRow);
    if (deadline.isPastDue && deadline.latePolicy === "CLOSE_AFTER_DEADLINE") {
      this.throwDeadlineClosed(caseRow.due_at);
    }
    return deadline;
  }

  /**
   * List all attempts of a student for a case (only while the case is PUBLISHED, like reasoning reads)
   */
  async getAttemptsByCase(caseId: string, studentId: string) {
    const effectiveStudentId = await this.resolveStudent(studentId);
    const res = await this.db.query(
      `SELECT a.id,
              a.attempt_number,
              a.is_completed,
              a.is_late,
              a.reflection_status,
              a.started_at,
              a.completed_at,
              lf.id AS feedback_id,
              lf.lecturer_id AS feedback_lecturer_id,
              lu.full_name AS feedback_lecturer_name,
              lf.feedback_text AS feedback_text,
              lf.created_at AS feedback_created_at,
              lf.updated_at AS feedback_updated_at
       FROM branching_attempts a
       JOIN cases c ON c.id = a.case_id
       LEFT JOIN lecturer_feedback lf ON lf.branching_attempt_id = a.id
       LEFT JOIN users lu ON lu.id = lf.lecturer_id
       WHERE a.case_id = $1 AND a.student_id = $2 AND c.status = 'PUBLISHED'
       ORDER BY a.attempt_number DESC`,
      [caseId, effectiveStudentId],
    );
    return res.rows.map((row: any) => ({
      id: row.id,
      attempt_number: row.attempt_number,
      is_completed: row.is_completed,
      is_late: Boolean(row.is_late),
      isLate: Boolean(row.is_late),
      reflection_status: row.reflection_status,
      started_at: row.started_at,
      completed_at: row.completed_at,
      lecturerFeedback:
        row.is_completed && row.feedback_id
          ? {
              id: row.feedback_id,
              lecturerId: row.feedback_lecturer_id,
              lecturerName: row.feedback_lecturer_name ?? null,
              feedbackText: row.feedback_text,
              createdAt: new Date(row.feedback_created_at).toISOString(),
              updatedAt: new Date(row.feedback_updated_at ?? row.feedback_created_at).toISOString(),
            }
          : null,
    }));
  }
}
