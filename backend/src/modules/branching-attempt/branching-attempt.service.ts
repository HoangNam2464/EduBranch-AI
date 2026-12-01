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
        "SELECT id, title, status, root_node_id, learning_mode FROM cases WHERE id = $1 FOR UPDATE",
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

      if (!caseData.root_node_id) {
        throw new BadRequestException("Case does not have an active root node");
      }

      const root = await this.assertCoherentNode(client, caseData.root_node_id, caseId);
      if (root.is_terminal) throw new BadRequestException("A branching root must be a decision node");

      // Determine attempt number under case row lock
      const prevAttemptsRes = await client.query(
        "SELECT COALESCE(MAX(attempt_number), 0) as max_num FROM branching_attempts WHERE case_id = $1 AND student_id = $2",
        [caseId, effectiveStudentId],
      );
      const attemptNumber = parseInt(prevAttemptsRes.rows[0].max_num, 10) + 1;

      try {
        await client.query(
          `INSERT INTO branching_attempts (id, student_id, case_id, attempt_number, current_node_id, is_completed, reflection_status)
           VALUES ($1, $2, $3, $4, $5, FALSE, 'NOT_STARTED')`,
          [attemptId, effectiveStudentId, caseId, attemptNumber, caseData.root_node_id],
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
      `SELECT a.*, c.title as case_title, c.description as case_description, c.status as case_status
       FROM branching_attempts a
       JOIN cases c ON a.case_id = c.id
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
              n.situation, n.is_terminal, n.node_index,
              o.option_text, o.consequence, o.next_node_id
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
          "SELECT id, option_text as text FROM case_options WHERE node_id = $1 AND id != $2",
          [step.node_id, step.selected_option_id],
        );
        otherOptions = otherOptionsRes.rows;
      }

      steps.push({
        nodeId: step.node_id,
        situation: step.situation,
        selectedOptionId: step.selected_option_id,
        selectedOptionText: step.option_text,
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
          "SELECT id, option_text as text FROM case_options WHERE node_id = $1",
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

    return {
      id: attempt.id,
      caseId: attempt.case_id,
      caseTitle: attempt.case_title,
      caseDescription: attempt.case_description,
      studentId: attempt.student_id,
      attemptNumber: attempt.attempt_number,
      currentNodeId: attempt.current_node_id,
      outcomeNodeId: attempt.outcome_node_id,
      outcomeNode,
      isCompleted: attempt.is_completed,
      reflectionText: attempt.reflection_text,
      reflectionStatus: attempt.reflection_status,
      reflectionSubmittedAt: attempt.reflection_submitted_at,
      startedAt: attempt.started_at,
      completedAt: attempt.completed_at,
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

      await this.assertCasePublished(client, attempt.case_id);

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
           SET current_node_id = $1, outcome_node_id = $1, is_completed = TRUE, completed_at = NOW(), updated_at = NOW()
           WHERE id = $2`,
          [nextNodeId, attemptId],
        );
      } else {
        await client.query(
          `UPDATE branching_attempts
           SET current_node_id = $1, updated_at = NOW()
           WHERE id = $2`,
          [nextNodeId, attemptId],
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

    return this.getAttempt(attemptId, studentId);
  }

  /**
   * Flow 4: Retrospective Reasoning in REVIEW Phase
   * - P0-DATA-04: Protected by FOR UPDATE transaction & ownership check.
   */
  async saveRetrospectiveReasoning(attemptId: string, studentId: string, dto: SaveReasoningDto) {
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      const attemptRes = await client.query(
        "SELECT student_id, case_id, is_completed FROM branching_attempts WHERE id = $1 FOR UPDATE",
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

      const reasoningRes = await client.query(
        "SELECT id FROM student_reasoning WHERE attempt_id = $1 AND node_id = $2",
        [attemptId, dto.nodeId],
      );
      if (reasoningRes.rows.length === 0) {
        throw new NotFoundException("Reasoning entry for this decision node does not exist in this attempt");
      }

      await client.query(
        "UPDATE student_reasoning SET reasoning_text = $1 WHERE attempt_id = $2 AND node_id = $3",
        [dto.reasoningText, attemptId, dto.nodeId],
      );

      await client.query("COMMIT");

      return {
        attemptId,
        nodeId: dto.nodeId,
        reasoningText: dto.reasoningText,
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
        "SELECT student_id, case_id, is_completed, reflection_status FROM branching_attempts WHERE id = $1 FOR UPDATE",
        [attemptId],
      );
      if (attemptRes.rows.length === 0) {
        throw new NotFoundException(`Attempt ${attemptId} not found`);
      }

      const attempt = attemptRes.rows[0];

      if (attempt.student_id !== studentId) {
        throw new ForbiddenException("You do not have permission to modify this attempt");
      }

      await this.assertCasePublished(client, attempt.case_id);

      if (!attempt.is_completed) {
        throw new BadRequestException("Cannot submit reflection before reaching a terminal outcome");
      }

      if (attempt.reflection_status === "SUBMITTED") {
        throw new BadRequestException("Reflection has already been submitted and cannot be overwritten");
      }

      await client.query(
        `UPDATE branching_attempts
         SET reflection_text = $1, reflection_status = 'SUBMITTED', reflection_submitted_at = NOW(), updated_at = NOW()
         WHERE id = $2`,
        [dto.reflectionText, attemptId],
      );

      await client.query("COMMIT");

      return {
        attemptId,
        reflectionStatus: "SUBMITTED",
        reflectionText: dto.reflectionText,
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
  private async assertCasePublished(client: { query: PoolClient["query"] }, caseId: string) {
    const res = await client.query("SELECT status FROM cases WHERE id = $1 FOR SHARE", [caseId]);
    if (res.rows[0]?.status !== "PUBLISHED") {
      throw new ForbiddenException(UNPUBLISHED_CASE_MESSAGE);
    }
  }

  /**
   * List all attempts of a student for a case (only while the case is PUBLISHED, like reasoning reads)
   */
  async getAttemptsByCase(caseId: string, studentId: string) {
    const effectiveStudentId = await this.resolveStudent(studentId);
    const res = await this.db.query(
      `SELECT a.id, a.attempt_number, a.is_completed, a.reflection_status, a.started_at, a.completed_at
       FROM branching_attempts a
       JOIN cases c ON c.id = a.case_id
       WHERE a.case_id = $1 AND a.student_id = $2 AND c.status = 'PUBLISHED'
       ORDER BY a.attempt_number DESC`,
      [caseId, effectiveStudentId],
    );
    return res.rows;
  }
}
