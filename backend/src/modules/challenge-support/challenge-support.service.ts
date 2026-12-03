import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  BadGatewayException,
  Logger,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { DatabaseService } from "../../common/database/database.service";
import { AiClientService, type ChallengeLocale } from "../../common/ai-client/ai-client.service";
import { CreateSessionDto } from "./dto/create-session.dto";
import { SendReplyDto } from "./dto/send-reply.dto";

export interface ChallengeMessage {
  id: string;
  sessionId: string;
  roundNumber: number;
  role: "CHALLENGE_SUPPORT" | "STUDENT";
  content: string;
  createdAt: string;
}

export interface ChallengeContextSummary {
  promptText: string;
  decisionOrSolutionText: string;
  reasoningText: string;
  analysisText: string | null;
}

export interface ChallengeSession {
  id: string;
  reasoningId: string | null;
  reviewSubmissionId: string | null;
  caseId: string;
  learningMode: "BRANCHING_STUDY" | "REVIEW_STUDY";
  attemptId: string | null;
  currentRound: number;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
  contextSummary: ChallengeContextSummary;
  messages: ChallengeMessage[];
}

const SESSION_CONTEXT_QUERY = `
  SELECT s.id, s.reasoning_id, s.review_submission_id, s.current_round, s.is_completed, s.created_at, s.updated_at,
         r.reasoning_text, n.situation, o.option_text, a.id AS attempt_id,
         rs.student_analysis, rs.proposed_solution, rs.reasoning_text AS review_reasoning_text,
         COALESCE(a.student_id, rs.student_id) AS student_id,
         student.preferred_language,
         COALESCE(c.id, c_r.id) AS case_id,
         COALESCE(c.course_id, c_r.course_id) AS course_id,
         COALESCE(c.status, c_r.status) AS case_status,
         COALESCE(c.learning_mode, c_r.learning_mode) AS learning_mode,
         c_r.context_text, c_r.problem_text
  FROM challenge_support_sessions s
  LEFT JOIN student_reasoning r ON s.reasoning_id = r.id
  LEFT JOIN branching_attempts a ON r.attempt_id = a.id
  LEFT JOIN cases c ON c.id = a.case_id
  LEFT JOIN case_nodes n ON r.node_id = n.id AND n.case_id = a.case_id
  LEFT JOIN case_options o ON r.selected_option_id = o.id AND o.node_id = n.id
  LEFT JOIN review_study_submissions rs ON s.review_submission_id = rs.id
  LEFT JOIN cases c_r ON c_r.id = rs.case_id
  LEFT JOIN users student ON student.id = COALESCE(a.student_id, rs.student_id)
  WHERE s.id = $1
`;

@Injectable()
export class ChallengeSupportService {
  private readonly logger = new Logger(ChallengeSupportService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly aiClient: AiClientService,
  ) {}

  /**
   * Helper to format DB rows into clean camelCase domain model.
   * Absolutely NO scoring, grading, or academic judgment attributes.
   */
  private formatSession(
    sessionRow: any,
    messageRows: any[] = [],
    metaOverride?: Record<string, any>,
  ): ChallengeSession {
    const merged = { ...(metaOverride ?? {}), ...sessionRow };
    const isReviewStudy =
      merged.learning_mode === "REVIEW_STUDY" ||
      (!merged.learning_mode && Boolean(merged.review_submission_id));
    const learningMode: "BRANCHING_STUDY" | "REVIEW_STUDY" = isReviewStudy
      ? "REVIEW_STUDY"
      : "BRANCHING_STUDY";

    const contextSummary: ChallengeContextSummary = isReviewStudy
      ? {
          promptText: merged.problem_text ?? merged.context_text ?? "",
          decisionOrSolutionText: merged.proposed_solution ?? "",
          reasoningText: merged.review_reasoning_text ?? merged.reasoning_text ?? "",
          analysisText: merged.student_analysis ?? null,
        }
      : {
          promptText: merged.situation ?? "",
          decisionOrSolutionText: merged.option_text ?? "",
          reasoningText: merged.reasoning_text ?? "",
          analysisText: null,
        };

    return {
      id: sessionRow.id,
      reasoningId: sessionRow.reasoning_id ?? null,
      reviewSubmissionId: sessionRow.review_submission_id ?? null,
      caseId: merged.case_id ?? "",
      learningMode,
      attemptId: learningMode === "BRANCHING_STUDY" ? (merged.attempt_id ?? null) : null,
      currentRound: sessionRow.current_round,
      isCompleted: sessionRow.is_completed,
      createdAt: sessionRow.created_at,
      updatedAt: sessionRow.updated_at,
      contextSummary,
      messages: messageRows.map((m) => ({
        id: m.id,
        sessionId: m.session_id,
        roundNumber: m.round_number,
        role: m.role,
        content: m.content,
        createdAt: m.created_at,
      })),
    };
  }

  private throwAiUnavailable(sessionId: string, round: number, err: unknown): never {
    const message = err instanceof Error ? err.message : String(err);
    this.logger.error(
      `Failed to generate round ${round} challenge question for session ${sessionId}: ${message}`,
    );
    throw new BadGatewayException({
      statusCode: 502,
      error: "Bad Gateway",
      code: "AI_SERVICE_UNAVAILABLE",
      message: "AI Challenge Support service is temporarily unavailable. Please retry.",
    });
  }

  private assertAiResponseContract(aiResult: any, expectedRound: number, sessionId: string): void {
    if (
      !aiResult ||
      typeof aiResult.counter_question !== "string" ||
      aiResult.counter_question.trim().length === 0 ||
      aiResult.round_number !== expectedRound ||
      aiResult.is_final_round !== (expectedRound >= 2)
    ) {
      this.throwAiUnavailable(
        sessionId,
        expectedRound,
        new Error(
          `Invalid AI challenge response metadata (round=${String(aiResult?.round_number)}, final=${String(aiResult?.is_final_round)})`,
        ),
      );
    }
  }

  private assertSessionIntegrity(session: any): "BRANCHING_STUDY" | "REVIEW_STUDY" {
    const hasReasoning = Boolean(session.reasoning_id);
    const hasReview = Boolean(session.review_submission_id);
    if (hasReasoning === hasReview) {
      throw new BadRequestException("Challenge session target integrity violation");
    }
    const expectedMode = hasReasoning ? "BRANCHING_STUDY" : "REVIEW_STUDY";
    if (session.learning_mode && session.learning_mode !== expectedMode) {
      throw new BadRequestException("Challenge session target does not match case learning mode");
    }
    if (session.student_id === null || session.case_status === null) {
      throw new NotFoundException("Challenge support session target record is invalid");
    }
    return expectedMode;
  }

  private buildAiContext(
    mode: "BRANCHING_STUDY" | "REVIEW_STUDY",
    row: any,
  ): { caseContext: string; studentReasoning: string } {
    if (mode === "REVIEW_STUDY") {
      const caseContextParts = [
        row.context_text?.trim() ? `Case Context: ${row.context_text.trim()}` : "",
        row.problem_text?.trim() ? `Problem: ${row.problem_text.trim()}` : "",
      ].filter(Boolean);
      const reasoningParts = [
        row.student_analysis?.trim() ? `Analysis: ${row.student_analysis.trim()}` : "",
        row.proposed_solution?.trim() ? `Proposed Solution: ${row.proposed_solution.trim()}` : "",
        (row.review_reasoning_text ?? row.reasoning_text)?.trim()
          ? `Reasoning: ${(row.review_reasoning_text ?? row.reasoning_text).trim()}`
          : "",
      ].filter(Boolean);
      return {
        caseContext: caseContextParts.join("\n") || row.title || "Review Study case",
        studentReasoning: reasoningParts.join("\n"),
      };
    }

    return {
      caseContext: `Situation: ${row.situation}\nChosen Option: ${row.option_text}`,
      studentReasoning: row.reasoning_text,
    };
  }

  /**
   * POST /api/v1/challenge-support/sessions
   * Create a new Challenge Support session or retrieve the existing one (XOR: reasoningId | reviewSubmissionId).
   * Initiates Round 1 question generation via AI service.
   */
  async createOrGetSession(
    studentId: string,
    dto: CreateSessionDto,
    uiLocale?: ChallengeLocale,
  ): Promise<ChallengeSession> {
    const hasReasoning = Boolean(dto.reasoningId);
    const hasReview = Boolean(dto.reviewSubmissionId);
    if (hasReasoning === hasReview) {
      throw new BadRequestException(
        "Exactly one of reasoningId or reviewSubmissionId must be provided",
      );
    }

    let target: any;
    const expectedMode: "BRANCHING_STUDY" | "REVIEW_STUDY" = hasReasoning
      ? "BRANCHING_STUDY"
      : "REVIEW_STUDY";

    if (hasReasoning) {
      const reasoningRes = await this.db.query(
        `SELECT r.id, r.attempt_id, r.node_id, r.selected_option_id, r.reasoning_text,
                n.situation, o.option_text, a.student_id, a.is_completed as attempt_completed, a.case_id,
                c.course_id, c.status AS case_status, c.learning_mode, student.preferred_language
         FROM student_reasoning r
         JOIN branching_attempts a ON r.attempt_id = a.id
         JOIN cases c ON c.id = a.case_id
         JOIN case_nodes n ON r.node_id = n.id AND n.case_id = a.case_id
         JOIN case_options o ON r.selected_option_id = o.id AND o.node_id = n.id
         LEFT JOIN users student ON student.id = a.student_id
         WHERE r.id = $1`,
        [dto.reasoningId],
      );

      if (reasoningRes.rows.length === 0) {
        throw new NotFoundException("Student reasoning not found");
      }

      target = reasoningRes.rows[0];
      if (target.student_id !== studentId) {
        throw new ForbiddenException("You do not have permission to access this reasoning");
      }
    } else {
      const submissionRes = await this.db.query(
        `SELECT rs.id, rs.student_id, rs.case_id, rs.student_analysis, rs.proposed_solution,
                rs.reasoning_text, rs.reasoning_text AS review_reasoning_text,
                c.course_id, c.status AS case_status, c.learning_mode,
                c.context_text, c.problem_text, c.title, c.description, student.preferred_language
         FROM review_study_submissions rs
         JOIN cases c ON c.id = rs.case_id
         LEFT JOIN users student ON student.id = rs.student_id
         WHERE rs.id = $1`,
        [dto.reviewSubmissionId],
      );

      if (submissionRes.rows.length === 0) {
        throw new NotFoundException("Review study submission not found");
      }

      target = submissionRes.rows[0];
      if (target.student_id !== studentId) {
        throw new ForbiddenException("You do not have permission to access this submission");
      }
    }

    // Consistency checks after ownership so unauthorized callers learn nothing
    if (dto.caseId && target.case_id && target.case_id !== dto.caseId) {
      throw new BadRequestException("Target does not belong to the requested case");
    }
    if (target.learning_mode && target.learning_mode !== expectedMode) {
      throw new BadRequestException("Target does not match the case learning mode");
    }

    // INV-01 (D5, PO 2026-11-27): no Challenge Support on a case that is not PUBLISHED.
    if (target.case_status !== "PUBLISHED") {
      throw new ForbiddenException("This case is not published");
    }

    if (!target.reasoning_text || target.reasoning_text.trim().length === 0) {
      throw new BadRequestException(
        "Reasoning text is required before starting challenge support",
      );
    }
    if (
      expectedMode === "REVIEW_STUDY" &&
      (!target.proposed_solution || target.proposed_solution.trim().length === 0)
    ) {
      throw new BadRequestException(
        "Proposed solution is required before starting challenge support",
      );
    }

    const existingWhereColumn = hasReasoning ? "reasoning_id" : "review_submission_id";
    const targetId = hasReasoning ? dto.reasoningId! : dto.reviewSubmissionId!;

    const existingSessionRes = await this.db.query(
      `SELECT id, reasoning_id, review_submission_id, current_round, is_completed, created_at, updated_at
       FROM challenge_support_sessions
       WHERE ${existingWhereColumn} = $1`,
      [targetId],
    );

    if (existingSessionRes.rows.length > 0) {
      const existingSession = existingSessionRes.rows[0];
      const msgRes = await this.db.query(
        `SELECT id, session_id, round_number, role, content, created_at
         FROM challenge_messages
         WHERE session_id = $1
         ORDER BY round_number ASC, created_at ASC`,
        [existingSession.id],
      );
      return this.formatSession(existingSession, msgRes.rows, target);
    }

    // New session: Call AI service first before creating any records
    const sessionId = randomUUID();
    const { caseContext, studentReasoning } = this.buildAiContext(expectedMode, target);

    let aiResult: any;
    try {
      aiResult = await this.aiClient.generateChallenge({
        session_id: sessionId,
        ...(hasReasoning ? { reasoning_id: target.id } : { review_submission_id: target.id }),
        ...(target.course_id ? { course_id: target.course_id } : {}),
        student_reasoning: studentReasoning,
        case_context: caseContext,
        round_number: 1,
        ...(uiLocale ? { ui_locale: uiLocale } : {}),
        ...(target.preferred_language === "vi" || target.preferred_language === "en"
          ? { profile_locale: target.preferred_language }
          : {}),
        previous_exchange: [],
      });
    } catch (err: any) {
      this.throwAiUnavailable(sessionId, 1, err);
    }

    this.assertAiResponseContract(aiResult, 1, sessionId);

    // Transaction: Re-check PUBLISHED + learning_mode and persist session + Round 1 message atomically
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      const sessionInsert = await client.query(
        `INSERT INTO challenge_support_sessions (id, reasoning_id, review_submission_id, current_round, is_completed)
         SELECT $1::uuid, $2::uuid, $3::uuid, 1, FALSE
         WHERE EXISTS (
           SELECT 1 FROM cases c
           WHERE c.id = $4::uuid AND c.status = 'PUBLISHED' AND c.learning_mode = $5::varchar
         )
         RETURNING id, reasoning_id, review_submission_id, current_round, is_completed, created_at, updated_at`,
        [
          sessionId,
          hasReasoning ? target.id : null,
          hasReasoning ? null : target.id,
          target.case_id ?? null,
          expectedMode,
        ],
      );

      if (sessionInsert.rows.length === 0) {
        await client.query("ROLLBACK");
        throw new ForbiddenException("This case is not published");
      }

      const msgInsert = await client.query(
        `INSERT INTO challenge_messages (session_id, round_number, role, content)
         VALUES ($1, 1, 'CHALLENGE_SUPPORT', $2)
         RETURNING id, session_id, round_number, role, content, created_at`,
        [sessionId, aiResult.counter_question],
      );

      await client.query("COMMIT");
      return this.formatSession(sessionInsert.rows[0], msgInsert.rows, target);
    } catch (err: any) {
      await Promise.resolve(client.query("ROLLBACK")).catch(() => undefined);
      // Concurrent requests race: if another request created the session first (error code 23505),
      // reload the created session and return it (R1-H1)
      if (err?.code === "23505" || err?.message?.includes("23505")) {
        this.logger.warn(
          `Concurrent session creation detected for target ${target.id} (23505). Returning existing session.`,
        );
        const winnerRes = await this.db.query(
          `SELECT id, reasoning_id, review_submission_id, current_round, is_completed, created_at, updated_at
           FROM challenge_support_sessions
           WHERE ${existingWhereColumn} = $1`,
          [targetId],
        );
        if (winnerRes.rows.length > 0) {
          const existingSession = winnerRes.rows[0];
          const msgRes = await this.db.query(
            `SELECT id, session_id, round_number, role, content, created_at
             FROM challenge_messages
             WHERE session_id = $1
             ORDER BY round_number ASC, created_at ASC`,
            [existingSession.id],
          );
          return this.formatSession(existingSession, msgRes.rows, target);
        }
      }
      if (err instanceof ForbiddenException) {
        throw err;
      }
      this.logger.error(`Database transaction failed creating session ${sessionId}:`, err);
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * POST /api/v1/challenge-support/sessions/:id/replies
   * Submits student reply for Round 1, generates Round 2 counter-question,
   * increments current_round to 2, and marks session as is_completed = TRUE.
   * If session is already completed or at round 2, rejects with 409 Conflict.
   */
  async sendReply(
    studentId: string,
    sessionId: string,
    dto: SendReplyDto,
    uiLocale?: ChallengeLocale,
  ): Promise<ChallengeSession> {
    const sessionRes = await this.db.query(SESSION_CONTEXT_QUERY, [sessionId]);

    if (sessionRes.rows.length === 0) {
      throw new NotFoundException("Challenge support session not found");
    }

    const session = sessionRes.rows[0];

    if (session.student_id !== studentId) {
      throw new ForbiddenException("You do not have permission to modify this session");
    }

    const mode = this.assertSessionIntegrity(session);

    // INV-01 (D5, PO 2026-11-27): no Challenge Support on a case that is not PUBLISHED.
    if (session.case_status !== "PUBLISHED") {
      throw new ForbiddenException("This case is not published");
    }

    // Hard cap enforcement: reject round 3 or replies on completed sessions
    if (session.is_completed || session.current_round >= 2) {
      throw new ConflictException({
        statusCode: 409,
        error: "Conflict",
        code: "MAX_ROUNDS_REACHED",
        message: "Challenge support session has reached the maximum of 2 rounds",
      });
    }

    if (session.current_round !== 1) {
      throw new BadRequestException("Invalid round state for reply");
    }

    const trimmedReply = typeof dto.reply === "string" ? dto.reply.trim() : "";
    if (!trimmedReply) {
      throw new BadRequestException("reply cannot be empty");
    }

    // Retrieve previous messages to build context
    const msgRes = await this.db.query(
      `SELECT id, session_id, round_number, role, content, created_at
       FROM challenge_messages
       WHERE session_id = $1
       ORDER BY round_number ASC, created_at ASC`,
      [sessionId],
    );

    const q1 = msgRes.rows.find(
      (m) => m.round_number === 1 && m.role === "CHALLENGE_SUPPORT",
    );

    const previousExchange = [
      { role: "CHALLENGE_SUPPORT", content: q1 ? q1.content : "" },
      { role: "STUDENT", content: trimmedReply },
    ];

    const { caseContext, studentReasoning } = this.buildAiContext(mode, session);

    // Call AI Service for Round 2 FIRST. If it fails, database state remains untouched.
    let aiResult: any;
    try {
      aiResult = await this.aiClient.generateChallenge({
        session_id: sessionId,
        ...(mode === "BRANCHING_STUDY"
          ? { reasoning_id: session.reasoning_id }
          : { review_submission_id: session.review_submission_id }),
        ...(session.course_id ? { course_id: session.course_id } : {}),
        student_reasoning: studentReasoning,
        case_context: caseContext,
        round_number: 2,
        previous_exchange: previousExchange,
        ...(uiLocale ? { ui_locale: uiLocale } : {}),
        ...(session.preferred_language === "vi" || session.preferred_language === "en"
          ? { profile_locale: session.preferred_language }
          : {}),
      });
    } catch (err: any) {
      this.throwAiUnavailable(sessionId, 2, err);
    }

    this.assertAiResponseContract(aiResult, 2, sessionId);

    // Atomically re-check publication/mode, advance session to completed, and persist messages
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      const updatedSessionRes = await client.query(
        `UPDATE challenge_support_sessions s
         SET current_round = 2, is_completed = TRUE, updated_at = NOW()
         WHERE s.id = $1
           AND s.current_round = 1
           AND s.is_completed = FALSE
           AND EXISTS (
             SELECT 1 FROM cases c
             WHERE c.id = $2::uuid AND c.status = 'PUBLISHED' AND c.learning_mode = $3::varchar
           )
         RETURNING id, reasoning_id, review_submission_id, current_round, is_completed, created_at, updated_at`,
        [sessionId, session.case_id ?? null, mode],
      );

      if (updatedSessionRes.rows.length === 0) {
        await client.query("ROLLBACK");
        if (session.case_id) {
          const caseCheck = await this.db
            .query(`SELECT status FROM cases WHERE id = $1`, [session.case_id])
            .catch(() => undefined);
          if (caseCheck?.rows?.[0]?.status && caseCheck.rows[0].status !== "PUBLISHED") {
            throw new ForbiddenException("This case is not published");
          }
        }
        throw new ConflictException({
          statusCode: 409,
          error: "Conflict",
          code: "MAX_ROUNDS_REACHED",
          message: "Challenge support session has reached the maximum of 2 rounds",
        });
      }

      // 2. Insert student reply for round 1
      await client.query(
        `INSERT INTO challenge_messages (session_id, round_number, role, content)
         VALUES ($1, 1, 'STUDENT', $2)`,
        [sessionId, trimmedReply],
      );

      // 3. Insert AI counter-question for round 2
      await client.query(
        `INSERT INTO challenge_messages (session_id, round_number, role, content)
         VALUES ($1, 2, 'CHALLENGE_SUPPORT', $2)`,
        [sessionId, aiResult.counter_question],
      );

      await client.query("COMMIT");

      // Fetch all messages for the response
      const allMsgsRes = await this.db.query(
        `SELECT id, session_id, round_number, role, content, created_at
         FROM challenge_messages
         WHERE session_id = $1
         ORDER BY round_number ASC, created_at ASC`,
        [sessionId],
      );

      return this.formatSession(updatedSessionRes.rows[0], allMsgsRes.rows, session);
    } catch (err) {
      await Promise.resolve(client.query("ROLLBACK")).catch(() => undefined);
      if (err instanceof ConflictException || err instanceof ForbiddenException) {
        throw err;
      }
      this.logger.error(`Database transaction failed sending reply for session ${sessionId}:`, err);
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * GET /api/v1/challenge-support/sessions/:id
   * Retrieves an existing session and all associated messages (both BRANCHING_STUDY and REVIEW_STUDY).
   */
  async getSession(studentId: string, sessionId: string): Promise<ChallengeSession> {
    const sessionRes = await this.db.query(SESSION_CONTEXT_QUERY, [sessionId]);

    if (sessionRes.rows.length === 0) {
      throw new NotFoundException("Challenge support session not found");
    }

    const session = sessionRes.rows[0];

    if (session.student_id !== studentId) {
      throw new ForbiddenException("You do not have permission to view this session");
    }

    this.assertSessionIntegrity(session);

    // INV-01 (D5, PO 2026-11-27): no Challenge Support on a case that is not PUBLISHED.
    if (session.case_status !== "PUBLISHED") {
      throw new ForbiddenException("This case is not published");
    }

    const msgRes = await this.db.query(
      `SELECT id, session_id, round_number, role, content, created_at
       FROM challenge_messages
       WHERE session_id = $1
       ORDER BY round_number ASC, created_at ASC`,
      [sessionId],
    );

    return this.formatSession(session, msgRes.rows, session);
  }

  /**
   * POST /api/v1/challenge-support/sessions/:id/complete
   * Concludes a session early if the student chooses not to continue.
   * Idempotent: returns committed snapshot without inserting extra messages.
   */
  async completeSession(
    studentId: string,
    sessionId: string,
  ): Promise<ChallengeSession> {
    const sessionRes = await this.db.query(SESSION_CONTEXT_QUERY, [sessionId]);

    if (sessionRes.rows.length === 0) {
      throw new NotFoundException("Challenge support session not found");
    }

    const session = sessionRes.rows[0];

    if (session.student_id !== studentId) {
      throw new ForbiddenException("You do not have permission to modify this session");
    }

    this.assertSessionIntegrity(session);

    // INV-01 (D5, PO 2026-11-27): no Challenge Support on a case that is not PUBLISHED.
    if (session.case_status !== "PUBLISHED") {
      throw new ForbiddenException("This case is not published");
    }

    let updatedSession = session;
    if (!session.is_completed) {
      const updateRes = await this.db.query(
        `UPDATE challenge_support_sessions
         SET is_completed = TRUE, updated_at = NOW()
         WHERE id = $1 AND is_completed = FALSE
         RETURNING id, reasoning_id, review_submission_id, current_round, is_completed, created_at, updated_at`,
        [sessionId],
      );
      if (updateRes.rows.length > 0) {
        updatedSession = updateRes.rows[0];
      } else {
        const latestRes = await this.db.query(
          `SELECT id, reasoning_id, review_submission_id, current_round, is_completed, created_at, updated_at
           FROM challenge_support_sessions
           WHERE id = $1`,
          [sessionId],
        );
        if (latestRes.rows.length > 0) {
          updatedSession = latestRes.rows[0];
        }
      }
    }

    const msgRes = await this.db.query(
      `SELECT id, session_id, round_number, role, content, created_at
       FROM challenge_messages
       WHERE session_id = $1
       ORDER BY round_number ASC, created_at ASC`,
      [sessionId],
    );

    return this.formatSession(updatedSession, msgRes.rows, session);
  }
}
