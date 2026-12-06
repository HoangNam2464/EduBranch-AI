import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DatabaseService } from "../../common/database/database.service";

@Injectable()
export class ReasoningService {
  constructor(private readonly db: DatabaseService) {}

  async getReasoningById(id: string, studentId: string) {
    const res = await this.db.query(
      `SELECT r.*, n.situation, o.option_text,
              CASE WHEN a.is_completed THEN o.consequence ELSE NULL END AS consequence,
              a.case_id, a.student_id
       FROM student_reasoning r
       JOIN case_nodes n ON r.node_id = n.id
       JOIN case_options o ON r.selected_option_id = o.id
       JOIN branching_attempts a ON r.attempt_id = a.id
       JOIN cases c ON a.case_id = c.id
       WHERE r.id = $1 AND a.student_id = $2 AND c.status = 'PUBLISHED'`,
      [id, studentId],
    );

    if (res.rows.length === 0) {
      // Classification query: checks existence without returning sensitive reasoning content
      const checkRes = await this.db.query(
        `SELECT r.id, a.student_id, c.status
         FROM student_reasoning r
         JOIN branching_attempts a ON r.attempt_id = a.id
         JOIN cases c ON a.case_id = c.id
         WHERE r.id = $1`,
        [id],
      );

      if (checkRes.rows.length === 0) {
        throw new NotFoundException(`Reasoning record ${id} not found`);
      }

      throw new ForbiddenException("You do not have permission to view this reasoning record");
    }

    return res.rows[0];
  }

  async getReasoningsByAttempt(attemptId: string, studentId: string) {
    // 1. Verify attempt ownership and published status
    const attemptRes = await this.db.query(
      `SELECT a.id, a.is_completed, a.student_id, c.status
       FROM branching_attempts a
       JOIN cases c ON a.case_id = c.id
       WHERE a.id = $1 AND a.student_id = $2 AND c.status = 'PUBLISHED'`,
      [attemptId, studentId],
    );

    if (attemptRes.rows.length === 0) {
      // Classification query: checks attempt existence without returning sensitive content
      const checkAttemptRes = await this.db.query(
        `SELECT a.id, a.student_id, c.status
         FROM branching_attempts a
         JOIN cases c ON a.case_id = c.id
         WHERE a.id = $1`,
        [attemptId],
      );

      if (checkAttemptRes.rows.length === 0) {
        throw new NotFoundException(`Attempt ${attemptId} not found`);
      }

      throw new ForbiddenException("You do not have permission to view reasonings for this attempt");
    }

    // 2. Fetch student reasoning list with ownership, PUBLISHED and consequence hidden if not completed
    const res = await this.db.query(
      `SELECT r.*, n.situation, o.option_text,
              CASE WHEN a.is_completed THEN o.consequence ELSE NULL END AS consequence
       FROM student_reasoning r
       JOIN case_nodes n ON r.node_id = n.id
       JOIN case_options o ON r.selected_option_id = o.id
       JOIN branching_attempts a ON r.attempt_id = a.id
       JOIN cases c ON a.case_id = c.id
       WHERE r.attempt_id = $1 AND a.student_id = $2 AND c.status = 'PUBLISHED'
       ORDER BY r.submitted_at ASC`,
      [attemptId, studentId],
    );

    return res.rows;
  }

  /**
   * BE-A09 & C3/D6 (Spec 024): PUT /reasoning/:id
   * Updates retrospective student reasoning in the REVIEW phase (`is_completed = TRUE`),
   * enforcing PUBLISHED case (`INV-01`), ownership, trimmed length `1..2000`, and
   * strict immutability once post-journey reflection is `SUBMITTED` (`409 Conflict`).
   */
  async updateReasoning(id: string, studentId: string, reasoningText: string) {
    const trimmed = typeof reasoningText === "string" ? reasoningText.trim() : "";
    if (trimmed.length < 1 || trimmed.length > 2000) {
      throw new BadRequestException(
        "Reasoning text must not be empty after trimming and cannot exceed 2000 characters",
      );
    }

    const useClient = typeof (this.db as { getClient?: unknown }).getClient === "function";
    const client = useClient ? await this.db.getClient() : null;
    const execQuery = (sql: string, params: unknown[]) =>
      client ? client.query(sql, params) : this.db.query(sql, params);

    try {
      if (client) await client.query("BEGIN");

      const lockRes = await execQuery(
        `SELECT r.id,
                r.attempt_id,
                r.node_id,
                a.student_id,
                a.case_id,
                a.is_completed,
                a.reflection_status,
                c.status AS case_status
           FROM student_reasoning r
           JOIN branching_attempts a ON a.id = r.attempt_id
           JOIN cases c ON c.id = a.case_id
          WHERE r.id = $1
          FOR UPDATE OF a`,
        [id],
      );

      if (lockRes.rows.length === 0) {
        throw new NotFoundException(`Reasoning record ${id} not found`);
      }

      const row = lockRes.rows[0];
      if (row.student_id !== studentId || row.case_status !== "PUBLISHED") {
        throw new ForbiddenException("You do not have permission to modify this reasoning record");
      }

      if (!row.is_completed) {
        throw new BadRequestException(
          "Retrospective reasoning is available only after the attempt is completed",
        );
      }

      if (row.reflection_status === "SUBMITTED") {
        throw new ConflictException({
          statusCode: 409,
          error: "Conflict",
          code: "REASONING_LOCKED_AFTER_REFLECTION",
          message: "Reasoning cannot be modified after reflection has been submitted",
        });
      }

      const updatedRes = await execQuery(
        `UPDATE student_reasoning
            SET reasoning_text = $1
          WHERE id = $2
          RETURNING id, attempt_id, node_id, selected_option_id, reasoning_text, submitted_at`,
        [trimmed, id],
      );

      if (client) await client.query("COMMIT");

      const updated = updatedRes.rows[0];
      return {
        id: updated.id,
        attemptId: updated.attempt_id,
        nodeId: updated.node_id,
        selectedOptionId: updated.selected_option_id,
        reasoningText: updated.reasoning_text,
        submittedAt: updated.submitted_at,
        status: "SAVED",
      };
    } catch (err) {
      if (client) await client.query("ROLLBACK").catch(() => undefined);
      throw err;
    } finally {
      if (client) client.release();
    }
  }
}
