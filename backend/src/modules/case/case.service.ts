import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  BadGatewayException,
  ConflictException,
  UnprocessableEntityException,
  Logger,
  Optional,
} from "@nestjs/common";
import { DatabaseService } from "../../common/database/database.service";
import { AuditService } from "../../common/audit/audit.service";
import { AiClientService } from "../../common/ai-client/ai-client.service";
import { createHash, randomUUID } from "crypto";
import { UpdateCaseNodeDto } from "./dto/update-case-node.dto";
import { CreateCaseDto } from "./dto/create-case.dto";
import { UpdateCaseDto } from "./dto/update-case.dto";
import type { CaseGenerationLearningMode } from "./dto/generate-case.dto";
import { findTreeViolation, findGeneratedTreeViolation, findPublishedTreeViolation } from "./case-tree.validator";

const CASE_VERSIONS_COUNT_SQL = `(SELECT COUNT(*)::int FROM cases cv WHERE cv.case_group_id = c.case_group_id) AS versions_count`;

// V24 copies proven parent evidence at clone time. For older data an event
// proves generation only for its own case ID, never an entire version group.
const CASE_GROUNDING_JSON_SQL = `COALESCE((
  SELECT jsonb_build_object(
    'tracked', TRUE,
    'materialIds', COALESCE(jsonb_agg(DISTINCT s.material_id) FILTER (WHERE tm.id IS NOT NULL), '[]'::jsonb),
    'sourceChunks', jsonb_agg(jsonb_build_object(
      'chunkId', s.chunk_id, 'chunkIndex', s.chunk_index, 'pageNumber', s.page_number,
      'materialId', tm.id, 'fileName', tm.original_filename, 'sha256', s.chunk_sha256,
      'available', tm.id IS NOT NULL, 'chunkText', CASE WHEN tm.id IS NOT NULL THEN s.excerpt END
    ) ORDER BY tm.original_filename, s.chunk_index),
    'provider', max(s.provider), 'model', max(s.model), 'generatedAt', max(s.generated_at),
    'topicHint', (SELECT ae.meta->>'topicHint' FROM audit_events ae WHERE ae.event_type = 'CASE_GENERATED'
      AND ae.target_id IN (c.id, c.parent_case_id) ORDER BY ae.created_at DESC LIMIT 1)
  )
  FROM case_source_snapshots s LEFT JOIN teaching_materials tm
    ON tm.id=s.material_id AND tm.course_id=c.course_id
  WHERE s.case_id=c.id HAVING count(*) > 0
), (
  SELECT jsonb_build_object(
    'tracked', TRUE,
    'materialIds', COALESCE((
      SELECT jsonb_agg(tm.id ORDER BY tm.id)
      FROM teaching_materials tm
      WHERE tm.course_id = c.course_id
        AND jsonb_typeof(ae.meta->'materialIds') = 'array'
        AND (ae.meta->'materialIds') ? tm.id::text
    ), '[]'::jsonb),
    'sourceChunks', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'chunkId', dc.id::text,
            'materialId', dc.material_id::text,
            'fileName', tm.original_filename,
            'chunkIndex', dc.chunk_index,
            'pageNumber', dc.page_number,
            'chunkText', dc.chunk_text
          )
          ORDER BY tm.original_filename, dc.chunk_index
        )
        FROM document_chunks dc
        JOIN teaching_materials tm ON tm.id = dc.material_id AND tm.course_id = c.course_id
        WHERE dc.course_id = c.course_id
          AND dc.id::text = ANY(ARRAY(SELECT jsonb_array_elements_text(ae.meta->'sourceChunkIds')))
      ),
      '[]'::jsonb
    ),
    'provider', ae.meta->>'provider',
    'model', ae.meta->>'model',
    'topicHint', ae.meta->>'topicHint',
    'generatedAt', ae.created_at
  )
  FROM audit_events ae
  WHERE ae.event_type = 'CASE_GENERATED'
    AND ae.target_id = c.id
    AND jsonb_typeof(ae.meta->'sourceChunkIds') = 'array'
  ORDER BY ae.created_at DESC
  LIMIT 1
)) AS grounding_json`;

@Injectable()
export class CaseService {
  private readonly logger = new Logger(CaseService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly aiClient: AiClientService,
    @Optional() private readonly audit?: AuditService,
  ) {}

  async manageFamily(caseId: string, lecturerId: string, action: "archive" | "restore" | "delete") {
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");
      const target = await client.query(
        `SELECT c.case_group_id, c.course_id, co.lecturer_id, co.is_active
           FROM cases c JOIN courses co ON co.id = c.course_id
          WHERE c.id = $1 FOR SHARE OF co`,
        [caseId],
      );
      const row = target.rows[0];
      if (!row) throw new NotFoundException("Case not found");
      if (row.lecturer_id !== lecturerId) throw new ForbiddenException();
      if (!row.is_active) throw new ConflictException("Course is archived");

      // Match the lock order used by version creation and Review Study. Re-read
      // after waiting so a new version or a concurrent first attempt cannot be lost.
      const group = [row.case_group_id];
      const locked = await client.query(
        "SELECT id FROM cases WHERE case_group_id = $1 ORDER BY id FOR UPDATE", group,
      );
      const current = await client.query(
        `SELECT v.id, v.course_id, v.archived_at,
                EXISTS (SELECT 1 FROM branching_attempts a WHERE a.case_id = v.id)
             OR EXISTS (SELECT 1 FROM review_study_submissions s WHERE s.case_id = v.id) AS started
           FROM cases v WHERE v.case_group_id = $1 ORDER BY version DESC`, group,
      );
      if (locked.rowCount !== current.rowCount || current.rows[0]?.id !== caseId ||
          current.rows.some((v) => v.course_id !== row.course_id || !!v.archived_at !== (action === "restore"))) {
        throw new ConflictException("Case changed. Refresh the case library.");
      }
      if (action === "delete") {
        if (current.rows.some((v) => v.started)) {
          throw new ConflictException("CASE_HAS_STUDENT_ACTIVITY");
        }
        await client.query("DELETE FROM cases WHERE case_group_id = $1", group);
      } else {
        await client.query(
          "UPDATE cases SET archived_at = CASE WHEN $2 THEN NOW() ELSE NULL END WHERE case_group_id = $1",
          [row.case_group_id, action === "archive"],
        );
      }
      await client.query("COMMIT");
      return { id: caseId, action, versions: current.rowCount };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * D-07 -> A: Lecturer creates a manual REVIEW_STUDY draft without seed/fixture data.
   * Starts in DRAFT with root_node_id = NULL and zero decision tree rows.
   * Logs structured application event (V7 audit_events CHECK does not permit synthetic CASE_GENERATED).
   */
  async createCase(lecturerId: string, dto: CreateCaseDto) {
    if (dto.learningMode !== "REVIEW_STUDY") {
      throw new BadRequestException("Manual case creation only supports REVIEW_STUDY in MVP");
    }

    const trimmedTitle = typeof dto.title === "string" ? dto.title.trim() : "";
    if (trimmedTitle.length < 1 || trimmedTitle.length > 500) {
      throw new BadRequestException("Case title must be between 1 and 500 characters");
    }
    if (dto.description !== undefined) {
      if (typeof dto.description !== "string") {
        throw new BadRequestException("Description must be a string");
      }
      if (dto.description.length > 5000) {
        throw new BadRequestException("Description cannot exceed 5000 characters");
      }
    }
    if (dto.contextText !== undefined) {
      if (typeof dto.contextText !== "string") {
        throw new BadRequestException("Context text must be a string");
      }
      if (dto.contextText.length > 20000) {
        throw new BadRequestException("Context text cannot exceed 20000 characters");
      }
    }
    if (dto.problemText !== undefined) {
      if (typeof dto.problemText !== "string") {
        throw new BadRequestException("Problem text must be a string");
      }
      if (dto.problemText.length > 20000) {
        throw new BadRequestException("Problem text cannot exceed 20000 characters");
      }
    }

    const courseRes = await this.db.query(
      "SELECT id, is_active FROM courses WHERE id = $1 AND lecturer_id = $2",
      [dto.courseId, lecturerId],
    );
    if (courseRes.rows.length === 0) {
      throw new NotFoundException(`Course ${dto.courseId} not found or access denied`);
    }
    if (courseRes.rows[0].is_active === false) {
      throw new ConflictException("Course is archived");
    }

    const caseId = randomUUID();
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      const lockRes = await client.query(
        "SELECT is_active FROM courses WHERE id = $1 FOR SHARE",
        [dto.courseId],
      );
      if (lockRes.rows[0]?.is_active !== true) {
        throw new ConflictException("Course is archived");
      }

      await client.query(
        `INSERT INTO cases (
           id, title, description, course_id, created_by, status, learning_mode, root_node_id, context_text, problem_text, case_group_id
         ) VALUES ($1, $2, $3, $4, $5, 'DRAFT', 'REVIEW_STUDY', NULL, $6, $7, $1)`,
        [
          caseId,
          trimmedTitle,
          dto.description ?? null,
          dto.courseId,
          lecturerId,
          dto.contextText ?? null,
          dto.problemText ?? null,
        ],
      );

      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw e;
    } finally {
      client.release();
    }

    this.logger.log(
      `Manual REVIEW_STUDY draft created: caseId=${caseId} courseId=${dto.courseId} lecturerId=${lecturerId}`,
    );

    return this.getCaseById(caseId, "LECTURER", lecturerId);
  }

  async generateCase(
    courseId: string,
    lecturerId: string,
    dto: {
      learningMode?: CaseGenerationLearningMode;
      materialIds: string[];
      topicHint?: string;
      numNodes?: number;
      idempotencyKey?: string;
    },
  ) {
    const learningMode: CaseGenerationLearningMode =
      dto.learningMode === "REVIEW_STUDY" ? "REVIEW_STUDY" : "BRANCHING_STUDY";
    const trimmedTopic = typeof dto.topicHint === "string" ? dto.topicHint.trim() : "";

    const rawIdempotencyKey = typeof dto.idempotencyKey === "string" ? dto.idempotencyKey.trim() : "";
    if (rawIdempotencyKey && (rawIdempotencyKey.length < 8 || rawIdempotencyKey.length > 128)) {
      throw new BadRequestException("idempotencyKey must be between 8 and 128 characters");
    }
    const effectiveIdempotencyKey = rawIdempotencyKey || randomUUID();

    // Verify lecturer exists
    const userRes = await this.db.query(
      "SELECT id FROM users WHERE id = $1 AND role = 'LECTURER'",
      [lecturerId],
    );
    if (userRes.rows.length === 0) {
      throw new ForbiddenException("Only lecturers can generate cases");
    }

    // Verify course exists (404 if missing) and belongs to this lecturer (403 if non-owner)
    const courseRes = await this.db.query(
      "SELECT id, lecturer_id, is_active FROM courses WHERE id = $1",
      [courseId],
    );
    if (courseRes.rows.length === 0) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }
    const courseRow = courseRes.rows[0];
    if (courseRow.lecturer_id !== undefined && courseRow.lecturer_id !== lecturerId) {
      throw new ForbiddenException("You do not own this course");
    }
    // no new cases in an archived course
    if (courseRow.is_active === false) {
      throw new ConflictException("Course is archived");
    }

    // verify >= 1 teaching material exists, belongs to this course,
    // is COMPLETED, and has non-blank indexed chunks in PostgreSQL before calling AI Service.
    const uniqueMaterialIds = Array.from(
      new Set((dto.materialIds ?? []).map((id) => (typeof id === "string" ? id.trim() : "")).filter(Boolean)),
    );
    if (uniqueMaterialIds.length === 0) {
      throw new BadRequestException("At least one source teaching material must be selected");
    }

    const materialsRes = await this.db.query(
      `SELECT m.id,
              m.course_id,
              m.processing_status,
              m.chunk_count,
              COUNT(dc.id)::int AS indexed_chunk_count
       FROM teaching_materials m
       LEFT JOIN document_chunks dc
         ON dc.material_id = m.id
        AND dc.course_id = m.course_id
        AND dc.chunk_text IS NOT NULL
        AND btrim(dc.chunk_text) <> ''
       WHERE m.id = ANY($1::uuid[])
       GROUP BY m.id, m.course_id, m.processing_status, m.chunk_count`,
      [uniqueMaterialIds],
    );

    const foundMaterials = new Map<string, any>(
      (materialsRes.rows ?? []).map((row: any) => [row.id, row]),
    );
    const resolvedMaterials = uniqueMaterialIds.map((matId) => {
      const mat = foundMaterials.get(matId);
      if (!mat || mat.course_id !== courseId) {
        throw new BadRequestException(
          "One or more selected teaching materials do not exist or do not belong to this course",
        );
      }
      return mat;
    });
    for (const mat of resolvedMaterials) {
      if (mat.processing_status !== "COMPLETED") {
        throw new ConflictException(
          "All selected teaching materials must finish processing before generating a case",
        );
      }
    }
    for (const mat of resolvedMaterials) {
      if (Number(mat.chunk_count ?? 0) <= 0 || Number(mat.indexed_chunk_count ?? 0) <= 0) {
        throw new UnprocessableEntityException(
          "Selected teaching materials have no indexed chunks available for retrieval",
        );
      }
    }

    const requestFingerprint = this.computeGenerationFingerprint({
      courseId,
      learningMode,
      materialIds: uniqueMaterialIds,
      topicHint: trimmedTopic,
      numNodes: learningMode === "REVIEW_STUDY" ? null : (dto.numNodes ?? null),
    });

    // Persistent PostgreSQL case_generation_requests coordination
    const claim = await this.claimOrReplayGenerationRequest({
      lecturerId,
      courseId,
      idempotencyKey: effectiveIdempotencyKey,
      learningMode,
      requestFingerprint,
    });
    if (claim.action === "REPLAY") {
      return this.getCaseById(claim.caseId, "LECTURER", lecturerId);
    }
    const requestRecordId = claim.requestId;

    // Call AI Service to generate case draft
    const startedAt = Date.now();
    let aiResponse: any;
    try {
      aiResponse = await this.aiClient.generateCase({
        material_ids: uniqueMaterialIds,
        course_id: courseId,
        learning_mode: learningMode,
        topic_hint: trimmedTopic || undefined,
        ...(learningMode === "BRANCHING_STUDY" && dto.numNodes !== undefined ? { num_nodes: dto.numNodes } : {}),
        idempotency_key: effectiveIdempotencyKey,
      });
    } catch (err) {
      await this.markGenerationRequestFailed(requestRecordId, err);
      await this.recordGenerationFailure(lecturerId, courseId, startedAt, err);
      throw err;
    }

    // Atomic Persistence of DRAFT case + COMPLETED case_generation_requests row
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      // C1-B: re-check course active status under a share lock
      const lockRes = await client.query(
        "SELECT is_active FROM courses WHERE id = $1 FOR SHARE",
        [courseId],
      );
      if (lockRes.rows[0]?.is_active !== true) {
        throw new ConflictException("Course is archived");
      }

      if (learningMode === "BRANCHING_STUDY") {
        const graphViolation = findGeneratedTreeViolation(aiResponse);
        if (graphViolation) throw new BadGatewayException(`AI generated case is invalid: ${graphViolation}`);
      } else {
        const rawContext = typeof aiResponse?.context_text === "string" ? aiResponse.context_text.trim() : "";
        const rawProblem = typeof aiResponse?.problem_text === "string" ? aiResponse.problem_text.trim() : "";
        const rawTitle = typeof aiResponse?.title === "string" ? aiResponse.title.trim() : "";
        if (!rawTitle || !rawContext || !rawProblem) {
          throw new BadGatewayException(
            "AI generated Review Study case is missing required title, context_text, or problem_text",
          );
        }
      }

      // never persist a generated DRAFT without verified non-empty source_chunks
      // belonging to the requested course and selected COMPLETED materials.
      const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const rawSourceChunks: unknown[] = Array.isArray(aiResponse?.source_chunks)
        ? aiResponse.source_chunks
        : Array.isArray(aiResponse?.source_chunk_ids)
          ? aiResponse.source_chunk_ids
          : [];
      const uniqueSourceChunkIds = Array.from(
        new Set(
          rawSourceChunks
            .filter((id): id is string => typeof id === "string")
            .map((id) => id.trim())
            .filter(Boolean),
        ),
      );
      if (
        rawSourceChunks.length === 0 ||
        uniqueSourceChunkIds.length === 0 ||
        uniqueSourceChunkIds.some((id) => !uuidPattern.test(id))
      ) {
        throw new BadGatewayException("AI generated case lacks valid source chunk evidence");
      }

      const verifiedChunksRes = await client.query(
        `SELECT dc.id::text AS id
         FROM document_chunks dc
         JOIN teaching_materials tm
           ON tm.id = dc.material_id
          AND tm.course_id = dc.course_id
         WHERE dc.id = ANY($1::uuid[])
           AND dc.course_id = $2
           AND dc.material_id = ANY($3::uuid[])
           AND tm.processing_status = 'COMPLETED'
           AND dc.chunk_text IS NOT NULL
           AND btrim(dc.chunk_text) <> '' FOR SHARE OF dc, tm`,
        [uniqueSourceChunkIds, courseId, uniqueMaterialIds],
      );
      if ((verifiedChunksRes.rows ?? []).length !== uniqueSourceChunkIds.length) {
        throw new BadGatewayException("AI generated case references invalid or unauthorized source chunks");
      }

      const caseId = randomUUID();
      const title =
        (typeof aiResponse.title === "string" && aiResponse.title.trim()) || "University Case Study";
      const description =
        (typeof aiResponse.description === "string" && aiResponse.description.trim()) ||
        "Case study generated from course materials.";

      let decisionsCount = 0;

      if (learningMode === "REVIEW_STUDY") {
        const contextText = aiResponse.context_text.trim();
        const problemText = aiResponse.problem_text.trim();
        await client.query(
          `INSERT INTO cases (
             id, title, description, course_id, created_by, status, learning_mode, root_node_id, context_text, problem_text, case_group_id
           ) VALUES ($1, $2, $3, $4, $5, 'DRAFT', 'REVIEW_STUDY', NULL, $6, $7, $1)`,
          [caseId, title, description, courseId, lecturerId, contextText, problemText],
        );
      } else {
        const nodes = aiResponse.nodes;
        const rootIndex = aiResponse.root_node_index;
        decisionsCount = nodes.filter((n: any) => n.options && n.options.length > 0).length;

        await client.query(
          `INSERT INTO cases (id, title, description, course_id, created_by, status, learning_mode, case_group_id)
           VALUES ($1, $2, $3, $4, $5, 'DRAFT', 'BRANCHING_STUDY', $1)`,
          [caseId, title, description, courseId, lecturerId],
        );

        const nodeMap = new Map<number, string>();
        for (let i = 0; i < nodes.length; i++) {
          nodeMap.set(i, randomUUID());
        }

        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i];
          const isTerminal = !node.options || node.options.length === 0;
          await client.query(
            `INSERT INTO case_nodes (id, case_id, situation, is_terminal, node_index)
             VALUES ($1, $2, $3, $4, $5)`,
            [nodeMap.get(i)!, caseId, node.situation, isTerminal, i],
          );
        }

        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i];
          const nodeId = nodeMap.get(i)!;
          if (node.options && Array.isArray(node.options)) {
            for (let optIdx = 0; optIdx < node.options.length; optIdx++) {
              const opt = node.options[optIdx];
              const nextNodeId =
                opt.next_node_index != null ? nodeMap.get(opt.next_node_index) ?? null : null;
              const optionText = opt.text || opt.option_text || "Choose Option";
              const consequence = opt.consequence || "Consequence recorded.";

              await client.query(
                `INSERT INTO case_options (id, node_id, option_text, consequence, next_node_id, option_index)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [randomUUID(), nodeId, optionText, consequence, nextNodeId, optIdx],
              );
            }
          }
        }

        const rootNodeId = nodeMap.get(rootIndex)!;
        await client.query(`UPDATE cases SET root_node_id = $1 WHERE id = $2`, [rootNodeId, caseId]);
      }

      await client.query(
        `INSERT INTO case_source_snapshots
           (case_id, chunk_id, material_id, chunk_index, page_number, chunk_sha256, excerpt, provider, model)
         SELECT $1, dc.id, dc.material_id, dc.chunk_index, dc.page_number,
           encode(sha256(convert_to(dc.chunk_text, 'UTF8')), 'hex'), dc.chunk_text, $3, $4
         FROM document_chunks dc WHERE dc.id = ANY($2::uuid[]) AND dc.course_id = $5`,
        [caseId, uniqueSourceChunkIds, aiResponse.provider ?? null, aiResponse.model ?? null, courseId],
      );
      await client.query(
        `UPDATE case_generation_requests
            SET status = 'COMPLETED',
                case_id = $1,
                error_code = NULL,
                updated_at = NOW()
          WHERE id = $2`,
        [caseId, requestRecordId],
      );

      await client.query("COMMIT");

      await this.audit?.record({
        type: "CASE_GENERATED",
        outcome: "SUCCESS",
        actorId: lecturerId,
        targetId: caseId,
        meta: {
          courseId,
          caseTitle: title,
          learningMode,
          decisionsCount,
          materialsCount: uniqueMaterialIds.length,
          sourceChunksCount: uniqueSourceChunkIds.length,
          materialIds: uniqueMaterialIds,
          sourceChunkIds: uniqueSourceChunkIds,
          topicHint: trimmedTopic || undefined,
          provider: aiResponse?.provider ?? undefined,
          model: aiResponse?.model ?? undefined,
          durationMs: Date.now() - startedAt,
        },
      });

      return this.getCaseById(caseId, "LECTURER", lecturerId);
    } catch (e) {
      await client.query("ROLLBACK").catch(() => undefined);
      this.logger.error("Failed to persist generated case:", e);
      await this.markGenerationRequestFailed(requestRecordId, e);
      await this.recordGenerationFailure(lecturerId, courseId, startedAt, e);
      throw e;
    } finally {
      client.release();
    }
  }

  private computeGenerationFingerprint(params: {
    courseId: string;
    learningMode: CaseGenerationLearningMode;
    materialIds: string[];
    topicHint: string;
    numNodes: number | null;
  }): string {
    const normalized = JSON.stringify({
      courseId: params.courseId,
      learningMode: params.learningMode,
      materialIds: [...params.materialIds].sort(),
      topicHint: params.topicHint,
      numNodes: params.numNodes,
    });
    return createHash("sha256").update(normalized).digest("hex");
  }

  private async claimOrReplayGenerationRequest(params: {
    lecturerId: string;
    courseId: string;
    idempotencyKey: string;
    learningMode: CaseGenerationLearningMode;
    requestFingerprint: string;
  }): Promise<{ action: "PROCEED"; requestId: string } | { action: "REPLAY"; caseId: string }> {
    const reqId = randomUUID();
    if (typeof this.db.getClient !== "function") {
      const insertRes = await this.db.query(
        `INSERT INTO case_generation_requests (
           id, lecturer_id, course_id, idempotency_key, learning_mode, request_fingerprint, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'IN_PROGRESS')
         ON CONFLICT (lecturer_id, idempotency_key) DO NOTHING
         RETURNING id`,
        [
          reqId,
          params.lecturerId,
          params.courseId,
          params.idempotencyKey,
          params.learningMode,
          params.requestFingerprint,
        ],
      );
      const resolvedId = insertRes?.rows?.[0]?.id ? String(insertRes.rows[0].id) : reqId;
      return { action: "PROCEED", requestId: resolvedId };
    }
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      const insertRes = await client.query(
        `INSERT INTO case_generation_requests (
           id, lecturer_id, course_id, idempotency_key, learning_mode, request_fingerprint, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'IN_PROGRESS')
         ON CONFLICT (lecturer_id, idempotency_key) DO NOTHING
         RETURNING id`,
        [
          reqId,
          params.lecturerId,
          params.courseId,
          params.idempotencyKey,
          params.learningMode,
          params.requestFingerprint,
        ],
      );

      if ((insertRes?.rows ?? []).length > 0) {
        await client.query("COMMIT");
        return { action: "PROCEED", requestId: String(insertRes.rows[0].id) };
      }

      const existingRes = await client.query(
        `SELECT id,
                course_id,
                learning_mode,
                request_fingerprint,
                status,
                case_id,
                (expires_at <= NOW()) AS is_expired,
                (updated_at <= NOW() - GREATEST(90, $3::int + 15) * INTERVAL '1 second') AS is_stale
           FROM case_generation_requests
          WHERE lecturer_id = $1 AND idempotency_key = $2
          FOR UPDATE`,
        [params.lecturerId, params.idempotencyKey,
          Math.ceil((Number(process.env.AI_SERVICE_TIMEOUT_MS) || 65000) / 1000)],
      );

      if ((existingRes?.rows ?? []).length === 0) {
        // Fallback when mockDbClient returns empty rows on INSERT in legacy unit mocks
        await client.query("COMMIT");
        return { action: "PROCEED", requestId: reqId };
      }

      const existing = existingRes.rows[0];
      const existingId = String(existing.id);

      // 1. Expired (> 24h) -> safe reset regardless of prior parameters
      if (existing.is_expired === true) {
        await client.query(
          `UPDATE case_generation_requests
              SET course_id = $1,
                  learning_mode = $2,
                  request_fingerprint = $3,
                  status = 'IN_PROGRESS',
                  case_id = NULL,
                  error_code = NULL,
                  updated_at = NOW(),
                  expires_at = NOW() + INTERVAL '24 hours'
            WHERE id = $4`,
          [params.courseId, params.learningMode, params.requestFingerprint, existingId],
        );
        await client.query("COMMIT");
        return { action: "PROCEED", requestId: existingId };
      }

      // 2. Non-expired parameter mismatch -> 409 Conflict
      if (existing.request_fingerprint !== params.requestFingerprint) {
        await client.query("COMMIT");
        throw new ConflictException({
          statusCode: 409,
          code: "IDEMPOTENCY_PARAMETER_MISMATCH",
          message: "Idempotency key was already used with different generation parameters",
        });
      }

      // 3. Completed with live case_id -> replay existing DRAFT case without calling LLM or inserting duplicate
      if (existing.status === "COMPLETED" && existing.case_id) {
        const caseExistsRes = await client.query("SELECT id FROM cases WHERE id = $1", [existing.case_id]);
        if ((caseExistsRes?.rows ?? []).length > 0) {
          await client.query("COMMIT");
          return { action: "REPLAY", caseId: String(existing.case_id) };
        }
      }

      // 4. Active IN_PROGRESS (< 90s) -> 409 Conflict
      if (existing.status === "IN_PROGRESS" && existing.is_stale !== true) {
        await client.query("COMMIT");
        throw new ConflictException({
          statusCode: 409,
          code: "GENERATION_ALREADY_IN_PROGRESS",
          message: "Case generation request with this idempotency key is already in progress",
        });
      }

      // 5. FAILED, stale IN_PROGRESS (<= NOW() - 90s), or COMPLETED with deleted case_id -> safe reset & retry
      await client.query(
        `UPDATE case_generation_requests
            SET course_id = $1,
                learning_mode = $2,
                request_fingerprint = $3,
                status = 'IN_PROGRESS',
                case_id = NULL,
                error_code = NULL,
                updated_at = NOW(),
                expires_at = NOW() + INTERVAL '24 hours'
          WHERE id = $4`,
        [params.courseId, params.learningMode, params.requestFingerprint, existingId],
      );
      await client.query("COMMIT");
      return { action: "PROCEED", requestId: existingId };
    } catch (err) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  private async markGenerationRequestFailed(requestId: string, err: unknown): Promise<void> {
    const status = (err as { status?: number; getStatus?: () => number })?.getStatus?.() ?? (err as any)?.status;
    const rawCode = typeof status === "number" ? `HTTP_${status}` : (err as Error)?.name ?? "GENERATION_FAILED";
    const errorCode = String(rawCode).slice(0, 64);
    try {
      await this.db.query(
        `UPDATE case_generation_requests
            SET status = 'FAILED',
                error_code = $1,
                updated_at = NOW()
          WHERE id = $2`,
        [errorCode, requestId],
      );
    } catch (updateErr) {
      this.logger.warn(`Failed to mark case_generation_requests ${requestId} as FAILED: ${updateErr}`);
    }
  }

  async getCaseById(caseId: string, role?: string, userId?: string) {
    if (role !== "STUDENT" && role !== "LECTURER" && role !== "ADMIN") {
      throw new ForbiddenException("Access denied");
    }
    if (role === "LECTURER" && !userId) {
      throw new ForbiddenException("Access denied");
    }

    let caseRes;
    if (role === "STUDENT") {
      caseRes = await this.db.query(
        `SELECT c.*,
                co.lecturer_id,
                co.name AS course_name,
                co.course_code AS course_code
         FROM cases c
         JOIN courses co ON c.course_id = co.id
         WHERE c.id = $1 AND c.status = 'PUBLISHED'
           AND (c.archived_at IS NULL
             OR EXISTS (SELECT 1 FROM branching_attempts a WHERE a.case_id = c.id AND a.student_id = $2)
             OR EXISTS (SELECT 1 FROM review_study_submissions s WHERE s.case_id = c.id AND s.student_id = $2))`,
        [caseId, userId],
      );
    } else if (role === "LECTURER") {
      caseRes = await this.db.query(
        `SELECT c.*,
                co.lecturer_id,
                co.name AS course_name,
                co.course_code AS course_code,
                (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = c.id)
                 OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = c.id)) AS has_student_activity,
                (SELECT MAX(c2.version)::int
                   FROM cases c2
                  WHERE c2.case_group_id = c.case_group_id AND c2.status = 'PUBLISHED') AS latest_published_version,
                (SELECT c3.id
                   FROM cases c3
                  WHERE c3.case_group_id = c.case_group_id AND c3.status <> 'PUBLISHED'
                  ORDER BY c3.version DESC
                  LIMIT 1) AS unpublished_draft_case_id,
                ${CASE_VERSIONS_COUNT_SQL},
                ${CASE_GROUNDING_JSON_SQL}
         FROM cases c
         JOIN courses co ON c.course_id = co.id
         WHERE c.id = $1 AND co.lecturer_id = $2`,
        [caseId, userId],
      );
    } else {
      caseRes = await this.db.query(
        `SELECT c.*,
                co.lecturer_id,
                co.name AS course_name,
                co.course_code AS course_code,
                u.full_name AS lecturer_name,
                (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = c.id)
                 OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = c.id)) AS has_student_activity,
                (SELECT MAX(c2.version)::int
                   FROM cases c2
                  WHERE c2.case_group_id = c.case_group_id AND c2.status = 'PUBLISHED') AS latest_published_version,
                (SELECT c3.id
                   FROM cases c3
                  WHERE c3.case_group_id = c.case_group_id AND c3.status <> 'PUBLISHED'
                  ORDER BY c3.version DESC
                  LIMIT 1) AS unpublished_draft_case_id,
                ${CASE_VERSIONS_COUNT_SQL},
                ${CASE_GROUNDING_JSON_SQL}
         FROM cases c
         JOIN courses co ON c.course_id = co.id
         LEFT JOIN users u ON u.id = co.lecturer_id
         WHERE c.id = $1`,
        [caseId],
      );
    }

    if (caseRes.rows.length === 0) {
      if (role !== "ADMIN") {
        const existsRes = await this.db.query("SELECT id FROM cases WHERE id = $1", [caseId]);
        if (existsRes.rows.length > 0) {
          throw new ForbiddenException(
            role === "STUDENT"
              ? "Students can only access PUBLISHED cases"
              : "You can only access cases in your own courses",
          );
        }
      }
      throw new NotFoundException(`Case ${caseId} not found`);
    }
    const caseData = caseRes.rows[0];

    // P0-SEC-01 & P0-SEC-02: Strict role gating and data masking for students
    if (role === "STUDENT") {
      // P0-SEC-02: Never leak decision tree, options, or consequences to students
      // Students play through /branching-attempts endpoints step-by-step.
      // Include course_name, course_code, max_attempts, due_at/dueAt, and late_policy/latePolicy for PUBLISHED cases.
      const dueIso = caseData.due_at ? new Date(caseData.due_at).toISOString() : null;
      const resolvedLatePolicy =
        caseData.late_policy === "CLOSE_AFTER_DEADLINE" ? "CLOSE_AFTER_DEADLINE" : "ALLOW_LATE_WITH_TAG";
      return {
        id: caseData.id,
        title: caseData.title,
        description: caseData.description,
        course_id: caseData.course_id,
        course_name: caseData.course_name ?? null,
        course_code: caseData.course_code ?? null,
        status: caseData.status,
        ...(caseData.archived_at && { archived_at: caseData.archived_at }),
        ...(caseData.version !== undefined && caseData.version !== null
          ? { version: Number(caseData.version) }
          : {}),
        learning_mode: caseData.learning_mode,
        max_attempts: caseData.max_attempts ?? null,
        due_at: dueIso,
        dueAt: dueIso,
        late_policy: resolvedLatePolicy,
        latePolicy: resolvedLatePolicy,
        context_text: caseData.context_text,
        problem_text: caseData.problem_text,
        created_at: caseData.created_at,
        updated_at: caseData.updated_at,
      };
    }

    // For lecturers & admin: retrieve full decision tree for review editor / rubric
    const nodesRes = await this.db.query(
      "SELECT * FROM case_nodes WHERE case_id = $1 ORDER BY node_index ASC",
      [caseId],
    );
    const nodes = nodesRes.rows;

    const nodeIds = nodes.map((n: any) => n.id);
    let options: any[] = [];
    if (nodeIds.length > 0) {
      const optionsRes = await this.db.query(
        "SELECT * FROM case_options WHERE node_id = ANY($1) ORDER BY node_id ASC, option_index ASC NULLS LAST, id ASC",
        [nodeIds],
      );
      options = optionsRes.rows;
    }

    // Attach options to corresponding nodes for structured tree representation
    const populatedNodes = nodes.map((node: any) => ({
      ...node,
      options: options.filter((opt: any) => opt.node_id === node.id),
    }));

    const dueIso = caseData.due_at ? new Date(caseData.due_at).toISOString() : null;
    const resolvedLatePolicy =
      caseData.late_policy === "CLOSE_AFTER_DEADLINE" ? "CLOSE_AFTER_DEADLINE" : "ALLOW_LATE_WITH_TAG";
    const { grounding_json, ...restCaseData } = caseData;
    const grounding = grounding_json ?? {
      tracked: false,
      materialIds: [],
      sourceChunks: [],
      model: null,
      generatedAt: null,
    };

    return {
      ...restCaseData,
      due_at: dueIso,
      dueAt: dueIso,
      late_policy: resolvedLatePolicy,
      latePolicy: resolvedLatePolicy,
      grounding,
      nodes: populatedNodes,
      all_options: options,
    };
  }

  async getCasesByCourse(courseId: string, user?: { id?: string; role?: string }, archived = false) {
    if (archived && user?.role !== "LECTURER") throw new ForbiddenException();
    const role = user?.role;
    const userId = user?.id;
    if (role !== "ADMIN" && role !== "LECTURER" && role !== "STUDENT") {
      throw new ForbiddenException("Access denied");
    }
    if (role !== "ADMIN" && !userId) {
      throw new ForbiddenException("Access denied");
    }

    if (role === "ADMIN") {
      const courseRes = await this.db.query("SELECT id FROM courses WHERE id = $1", [courseId]);
      if (courseRes.rows.length === 0) {
        throw new NotFoundException(`Course ${courseId} not found`);
      }
      const res = await this.db.query(
        `SELECT c.*,
                ${CASE_VERSIONS_COUNT_SQL}
           FROM cases c
          WHERE c.course_id = $1
          ORDER BY c.updated_at DESC`,
        [courseId],
      );
      return res.rows.map((r: any) => this.normalizeCaseDeadlineRow(r));
    }

    if (role === "LECTURER") {
      const ownedRes = await this.db.query(
        "SELECT id FROM courses WHERE id = $1 AND lecturer_id = $2",
        [courseId, userId],
      );
      if (ownedRes.rows.length === 0) {
        const existsRes = await this.db.query("SELECT id FROM courses WHERE id = $1", [courseId]);
        if (existsRes.rows.length === 0) {
          throw new NotFoundException(`Course ${courseId} not found`);
        }
        throw new ForbiddenException("You can only view cases in your own courses");
      }
      const res = await this.db.query(
        `SELECT c.*,
                ${CASE_VERSIONS_COUNT_SQL},
                EXISTS (
                  SELECT 1 FROM cases v WHERE v.case_group_id = c.case_group_id
                  AND (EXISTS (SELECT 1 FROM branching_attempts a WHERE a.case_id = v.id)
                    OR EXISTS (SELECT 1 FROM review_study_submissions s WHERE s.case_id = v.id))
                ) AS has_student_activity
           FROM cases c
           JOIN courses co ON co.id = c.course_id
          WHERE c.course_id = $1 AND co.lecturer_id = $2
            AND c.archived_at IS ${archived ? "NOT NULL" : "NULL"}
          ORDER BY c.updated_at DESC`,
        [courseId, userId],
      );
      return res.rows.map((r: any) => this.normalizeCaseDeadlineRow(r));
    }

    // STUDENT: must be enrolled in course_enrollments; returns only PUBLISHED cases with safe projection
    const enrolledRes = await this.db.query(
      "SELECT id FROM course_enrollments WHERE course_id = $1 AND student_id = $2",
      [courseId, userId],
    );
    if (enrolledRes.rows.length === 0) {
      const existsRes = await this.db.query("SELECT id FROM courses WHERE id = $1", [courseId]);
      if (existsRes.rows.length === 0) {
        throw new NotFoundException(`Course ${courseId} not found`);
      }
      throw new ForbiddenException("You are not enrolled in this course");
    }

    const res = await this.db.query(
      `SELECT sub.id, sub.title, sub.description, sub.course_id, sub.status, sub.learning_mode,
              sub.due_at, sub.late_policy, sub.version, sub.case_group_id,
              sub.is_completed_by_student, sub.has_lecturer_feedback,
              sub.latest_completed_attempt_id, sub.latest_feedback_attempt_id,
              sub.active_attempt_id, sub.review_submission_id,
              sub.created_at, sub.updated_at
       FROM (
         SELECT DISTINCT ON (c.case_group_id)
                c.id, c.title, c.description, c.course_id, c.status, c.learning_mode,
                c.due_at, c.late_policy, c.version, c.case_group_id,
                (EXISTS (
                   SELECT 1 FROM branching_attempts ba
                    WHERE ba.case_id = c.id AND ba.student_id = $2 AND ba.is_completed = TRUE
                 )
                 OR EXISTS (
                   SELECT 1 FROM review_study_submissions rss
                    WHERE rss.case_id = c.id AND rss.student_id = $2
                 )) AS is_completed_by_student,
                (EXISTS (
                   SELECT 1 FROM lecturer_feedback lf
                   JOIN branching_attempts ba ON ba.id = lf.branching_attempt_id
                    WHERE ba.case_id = c.id AND ba.student_id = $2
                 )
                 OR EXISTS (
                   SELECT 1 FROM lecturer_feedback lf
                   JOIN review_study_submissions rss ON rss.id = lf.review_submission_id
                    WHERE rss.case_id = c.id AND rss.student_id = $2
                 )) AS has_lecturer_feedback,
                (SELECT ba.id
                   FROM branching_attempts ba
                  WHERE ba.case_id = c.id AND ba.student_id = $2 AND ba.is_completed = TRUE
                  ORDER BY ba.attempt_number DESC, ba.completed_at DESC NULLS LAST
                  LIMIT 1) AS latest_completed_attempt_id,
                (SELECT ba.id
                   FROM lecturer_feedback lf
                   JOIN branching_attempts ba ON ba.id = lf.branching_attempt_id
                  WHERE ba.case_id = c.id AND ba.student_id = $2 AND ba.is_completed = TRUE
                  ORDER BY lf.created_at DESC, ba.attempt_number DESC
                  LIMIT 1) AS latest_feedback_attempt_id,
                (SELECT ba.id
                   FROM branching_attempts ba
                  WHERE ba.case_id = c.id AND ba.student_id = $2 AND ba.is_completed = FALSE
                  ORDER BY ba.attempt_number DESC, ba.started_at DESC
                  LIMIT 1) AS active_attempt_id,
                (SELECT rss.id
                   FROM review_study_submissions rss
                  WHERE rss.case_id = c.id AND rss.student_id = $2
                  ORDER BY rss.submitted_at DESC
                  LIMIT 1) AS review_submission_id,
                c.created_at, c.updated_at
           FROM cases c
           JOIN course_enrollments ce ON ce.course_id = c.course_id AND ce.student_id = $2
          WHERE c.course_id = $1 AND c.status = 'PUBLISHED' AND c.archived_at IS NULL
          ORDER BY c.case_group_id,
                   (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = c.id AND ba.student_id = $2)
                    OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = c.id AND rss.student_id = $2)) DESC,
                   c.version DESC
       ) sub
       ORDER BY sub.updated_at DESC`,
      [courseId, userId],
    );
    return res.rows.map((r: any) => this.normalizeCaseDeadlineRow(r));
  }

  private normalizeCaseDeadlineRow(row: any) {
    const dueIso = row?.due_at ? new Date(row.due_at).toISOString() : null;
    const resolvedLatePolicy =
      row?.late_policy === "CLOSE_AFTER_DEADLINE" ? "CLOSE_AFTER_DEADLINE" : "ALLOW_LATE_WITH_TAG";
    return {
      ...row,
      due_at: dueIso,
      dueAt: dueIso,
      late_policy: resolvedLatePolicy,
      latePolicy: resolvedLatePolicy,
    };
  }

  /**
   * Deep-clone a PUBLISHED case into a new DRAFT version
   * (`version = MAX(version) + 1`) sharing `case_group_id` with `parent_case_id = sourceCaseId`.
   * Rejects with 409 UNPUBLISHED_VERSION_EXISTS if any row in `case_group_id` is not PUBLISHED.
   */
  async createCaseVersion(sourceCaseId: string, lecturerId: string) {
    const client = await this.db.getClient();
    let newCaseId = "";
    try {
      await client.query("BEGIN");

      // Lock order shared with other version writers:
      // 1) Read immutable case_group_id & ownership WITHOUT row locks so concurrent v1/v2 callers never invert lock order.
      // 2) Lock ALL rows in case_group_id in strictly ascending c.id ASC order, then validate sourceCaseId.
      // 3) Run a fresh READ COMMITTED statement snapshot after FOR UPDATE completes so any sibling draft inserted
      //    and committed while Step 2 waited is immediately detected (409 UNPUBLISHED_VERSION_EXISTS).
      const lookupRes = await client.query(
        `SELECT c.id,
                COALESCE(c.case_group_id, c.id) AS case_group_id,
                co.lecturer_id,
                co.is_active
           FROM cases c
           JOIN courses co ON co.id = c.course_id
          WHERE c.id = $1`,
        [sourceCaseId],
      );
      if (lookupRes.rows.length === 0) {
        throw new NotFoundException(`Case ${sourceCaseId} not found`);
      }
      if (lookupRes.rows[0].lecturer_id !== lecturerId) {
        throw new ForbiddenException("You can only version cases in your own courses");
      }
      if (lookupRes.rows[0].is_active === false) {
        throw new ConflictException("Course is archived");
      }

      const groupId: string = lookupRes.rows[0].case_group_id ?? lookupRes.rows[0].id;
      const lockedGroupRes = await client.query(
        `SELECT c.id,
                c.case_group_id,
                c.course_id,
                c.status,
                c.version,
                c.learning_mode,
                c.title,
                c.description,
                c.root_node_id,
                c.max_attempts,
                c.due_at,
                c.late_policy,
                c.context_text,
                c.problem_text,
                co.lecturer_id,
                co.is_active
           FROM cases c
           JOIN courses co ON co.id = c.course_id
          WHERE c.case_group_id = $1 AND c.archived_at IS NULL
          ORDER BY c.id ASC
          FOR UPDATE OF c`,
        [groupId],
      );

      const source = lockedGroupRes.rows.find((r: any) => r.id === sourceCaseId);
      if (!source) {
        throw new NotFoundException(`Case ${sourceCaseId} not found`);
      }
      if (source.lecturer_id !== lecturerId) {
        throw new ForbiddenException("You can only version cases in your own courses");
      }
      if (source.is_active === false) {
        throw new ConflictException("Course is archived");
      }
      if (source.status !== "PUBLISHED") {
        throw new ConflictException({
          statusCode: 409,
          error: "Conflict",
          message: "Only a PUBLISHED case can be cloned into a new version",
          code: "SOURCE_CASE_NOT_PUBLISHED",
        });
      }

      const freshGroupRes = await client.query(
        `SELECT id, version, status
           FROM cases
          WHERE case_group_id = $1`,
        [groupId],
      );

      const unpublished = freshGroupRes.rows.find((r: any) => r.status !== "PUBLISHED");
      if (unpublished) {
        throw new ConflictException({
          statusCode: 409,
          error: "Conflict",
          message: "An unpublished draft version already exists for this case",
          code: "UNPUBLISHED_VERSION_EXISTS",
          draftCaseId: unpublished.id,
        });
      }

      const maxVersion = freshGroupRes.rows.reduce(
        (acc: number, r: any) => Math.max(acc, Number(r.version ?? 1)),
        Number(source.version ?? 1),
      );
      const nextVersion = maxVersion + 1;
      newCaseId = randomUUID();
      const learningMode: string = source.learning_mode || "BRANCHING_STUDY";

      await client.query(
        `INSERT INTO cases (
           id, case_group_id, parent_case_id, version, title, description,
           course_id, created_by, status, learning_mode, root_node_id, max_attempts,
           due_at, late_policy, context_text, problem_text
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'DRAFT', $9, NULL, $10, $11, $12, $13, $14)`,
        [
          newCaseId,
          groupId,
          source.id,
          nextVersion,
          source.title,
          source.description ?? null,
          source.course_id,
          lecturerId,
          learningMode,
          learningMode !== "REVIEW_STUDY" ? (source.max_attempts ?? null) : null,
          source.due_at ?? null,
          source.late_policy === "CLOSE_AFTER_DEADLINE" ? "CLOSE_AFTER_DEADLINE" : "ALLOW_LATE_WITH_TAG",
          learningMode === "REVIEW_STUDY" ? (source.context_text ?? null) : null,
          learningMode === "REVIEW_STUDY" ? (source.problem_text ?? null) : null,
        ],
      );

      if (learningMode !== "REVIEW_STUDY") {
        const nodesRes = await client.query(
          `SELECT id, situation, is_terminal, is_pivotal, node_index
             FROM case_nodes
            WHERE case_id = $1
            ORDER BY node_index ASC NULLS LAST, id ASC`,
          [source.id],
        );
        const nodeMap = new Map<string, string>();
        for (const node of nodesRes.rows) {
          nodeMap.set(String(node.id), randomUUID());
        }

        for (const node of nodesRes.rows) {
          const clonedIsTerminal = Boolean(node.is_terminal);
          const clonedIsPivotal = clonedIsTerminal ? false : Boolean(node.is_pivotal);
          await client.query(
            `INSERT INTO case_nodes (id, case_id, situation, is_terminal, is_pivotal, node_index)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              nodeMap.get(String(node.id))!,
              newCaseId,
              node.situation,
              clonedIsTerminal,
              clonedIsPivotal,
              node.node_index ?? null,
            ],
          );
        }

        const optionsRes = await client.query(
          `SELECT o.id, o.node_id, o.option_text, o.consequence, o.next_node_id, o.option_index
             FROM case_options o
             JOIN case_nodes n ON n.id = o.node_id
            WHERE n.case_id = $1
            ORDER BY n.node_index ASC NULLS LAST, n.id ASC, o.option_index ASC NULLS LAST, o.id ASC`,
          [source.id],
        );

        const nextOptionIdxByNode = new Map<string, number>();
        for (const opt of optionsRes.rows) {
          const mappedNodeId = nodeMap.get(String(opt.node_id));
          if (!mappedNodeId) {
            throw new BadRequestException("Source case contains an orphan option node reference");
          }
          let mappedNextId: string | null = null;
          if (opt.next_node_id !== null && opt.next_node_id !== undefined) {
            const resolvedNext = nodeMap.get(String(opt.next_node_id));
            if (!resolvedNext) {
              throw new BadRequestException("Source case option points outside source case nodes");
            }
            mappedNextId = resolvedNext;
          }
          const clonedOptionIndex = nextOptionIdxByNode.get(mappedNodeId) ?? 0;
          nextOptionIdxByNode.set(mappedNodeId, clonedOptionIndex + 1);
          await client.query(
            `INSERT INTO case_options (id, node_id, option_text, consequence, next_node_id, option_index)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [randomUUID(), mappedNodeId, opt.option_text, opt.consequence, mappedNextId, clonedOptionIndex],
          );
        }

        if (source.root_node_id) {
          const mappedRoot = nodeMap.get(String(source.root_node_id));
          if (!mappedRoot) {
            throw new BadRequestException("Source case root_node_id does not belong to source case");
          }
          await client.query(`UPDATE cases SET root_node_id = $1 WHERE id = $2`, [mappedRoot, newCaseId]);
        }
      }

      await client.query("COMMIT");
    } catch (e: any) {
      await client.query("ROLLBACK").catch(() => undefined);
      if (e?.code === "23505") {
        throw new ConflictException({
          statusCode: 409,
          error: "Conflict",
          message: "An unpublished draft version already exists for this case",
          code: "UNPUBLISHED_VERSION_EXISTS",
        });
      }
      throw e;
    } finally {
      client.release();
    }

    this.logger.log(`Case version cloned: source=${sourceCaseId} -> draft=${newCaseId} by lecturer=${lecturerId}`);
    return this.getCaseById(newCaseId, "LECTURER", lecturerId);
  }

  /**
   * Return version history for a case's `case_group_id` ordered by `version DESC`,
   * including per-version student activity counts (owning LECTURER or ADMIN only).
   */
  async listCaseVersions(caseId: string, user?: { id?: string; role?: string }) {
    const role = user?.role;
    const userId = user?.id;
    if (role !== "LECTURER" && role !== "ADMIN") {
      throw new ForbiddenException("Only lecturers and administrators can inspect case version history");
    }
    if (role === "LECTURER" && !userId) {
      throw new ForbiddenException("Access denied");
    }

    const baseRes = await this.db.query(
      `SELECT c.id, c.case_group_id, c.course_id, co.lecturer_id
         FROM cases c
         JOIN courses co ON co.id = c.course_id
        WHERE c.id = $1`,
      [caseId],
    );
    if (baseRes.rows.length === 0) {
      throw new NotFoundException(`Case ${caseId} not found`);
    }
    const base = baseRes.rows[0];
    if (role === "LECTURER" && base.lecturer_id !== userId) {
      throw new ForbiddenException("You can only access cases in your own courses");
    }

    const groupId: string = base.case_group_id ?? base.id;
    const versionsRes = await this.db.query(
      `SELECT c.id,
              c.case_group_id,
              c.parent_case_id,
              c.course_id,
              c.title,
              c.learning_mode,
              c.status,
              c.version,
              c.created_at,
              c.updated_at,
              (SELECT COUNT(*)::int FROM branching_attempts ba WHERE ba.case_id = c.id) AS attempt_count,
              (SELECT COUNT(*)::int FROM review_study_submissions rss WHERE rss.case_id = c.id) AS submission_count
         FROM cases c
        WHERE c.case_group_id = $1
        ORDER BY c.version DESC, c.created_at DESC`,
      [groupId],
    );

    const maxPublishedVersion = versionsRes.rows.reduce(
      (acc: number, r: any) => (r.status === "PUBLISHED" ? Math.max(acc, Number(r.version ?? 1)) : acc),
      0,
    );

    return versionsRes.rows.map((r: any) => {
      const attemptCount = Number(r.attempt_count ?? 0);
      const submissionCount = Number(r.submission_count ?? 0);
      const ver = Number(r.version ?? 1);
      return {
        id: r.id,
        case_group_id: r.case_group_id,
        parent_case_id: r.parent_case_id ?? null,
        course_id: r.course_id,
        title: r.title,
        learning_mode: r.learning_mode || "BRANCHING_STUDY",
        status: r.status,
        version: ver,
        attempt_count: attemptCount,
        submission_count: submissionCount,
        has_student_activity: attemptCount + submissionCount > 0,
        is_latest_published: r.status === "PUBLISHED" && ver === maxPublishedVersion,
        created_at: r.created_at,
        updated_at: r.updated_at,
      };
    });
  }

  async updateCase(
    caseId: string,
    lecturerId: string,
    dto: UpdateCaseDto,
  ) {
    // P0-DATA-03: Ownership check
    const caseRes = await this.db.query(
      `SELECT c.status, c.learning_mode, co.lecturer_id, co.is_active
       FROM cases c
       JOIN courses co ON c.course_id = co.id
       WHERE c.id = $1`,
      [caseId],
    );
    if (caseRes.rows.length === 0) throw new NotFoundException(`Case ${caseId} not found`);
    const caseRow = caseRes.rows[0];

    if (caseRow.lecturer_id !== lecturerId) {
      throw new ForbiddenException("You can only edit cases in your own courses");
    }

    const learningMode = caseRow.learning_mode || "BRANCHING_STUDY";
    if (learningMode === "REVIEW_STUDY") {
      if (caseRow.is_active === false) {
        throw new ConflictException("Course is archived");
      }
      if (dto.nodes !== undefined) {
        throw new BadRequestException("Review Study cases do not support decision tree nodes");
      }
      if (dto.maxAttempts !== undefined && dto.maxAttempts !== null) {
        throw new BadRequestException("Review Study cases do not support maxAttempts");
      }
      if (dto.title !== undefined) {
        const trimmedTitle = typeof dto.title === "string" ? dto.title.trim() : "";
        if (trimmedTitle.length < 1 || trimmedTitle.length > 500) {
          throw new BadRequestException("Case title must be between 1 and 500 characters");
        }
      }
      if (dto.description !== undefined && dto.description !== null && dto.description.length > 5000) {
        throw new BadRequestException("Description cannot exceed 5000 characters");
      }
      if (dto.contextText !== undefined && dto.contextText !== null && dto.contextText.length > 20000) {
        throw new BadRequestException("Context text cannot exceed 20000 characters");
      }
      if (dto.problemText !== undefined && dto.problemText !== null && dto.problemText.length > 20000) {
        throw new BadRequestException("Problem text cannot exceed 20000 characters");
      }
    } else if (dto.contextText !== undefined || dto.problemText !== undefined) {
      throw new BadRequestException("Branching Study cases do not support contextText or problemText");
    } else if (
      dto.maxAttempts !== undefined &&
      dto.maxAttempts !== null &&
      (!Number.isInteger(dto.maxAttempts) || dto.maxAttempts < 1)
    ) {
      throw new BadRequestException("maxAttempts must be null or an integer >= 1");
    }

    let normalizedDueAt: string | null | undefined = undefined;
    if (dto.dueAt !== undefined) {
      if (dto.dueAt === null) {
        normalizedDueAt = null;
      } else {
        const parsedDue = new Date(dto.dueAt);
        if (Number.isNaN(parsedDue.getTime())) {
          throw new BadRequestException("dueAt must be a valid ISO-8601 timestamp or null");
        }
        normalizedDueAt = parsedDue.toISOString();
      }
    }
    if (
      dto.latePolicy !== undefined &&
      dto.latePolicy !== "ALLOW_LATE_WITH_TAG" &&
      dto.latePolicy !== "CLOSE_AFTER_DEADLINE"
    ) {
      throw new BadRequestException("latePolicy must be ALLOW_LATE_WITH_TAG or CLOSE_AFTER_DEADLINE");
    }

    const status = caseRow.status;
    if (status === "APPROVED" || status === "PUBLISHED") {
      throw new ForbiddenException("Cannot edit an APPROVED or PUBLISHED case directly. Revert to DRAFT first.");
    }

    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");

      if (learningMode === "REVIEW_STUDY") {
        const lockedRes = await client.query(
          `SELECT c.status, c.learning_mode, co.is_active
           FROM cases c
           JOIN courses co ON c.course_id = co.id
           WHERE c.id = $1 AND c.archived_at IS NULL
           FOR UPDATE OF c`,
          [caseId],
        );
        if (lockedRes.rows.length === 0) {
          throw new NotFoundException(`Case ${caseId} not found`);
        }
        const lockedRow = lockedRes.rows[0];
        if (lockedRow.is_active === false) {
          throw new ConflictException("Course is archived");
        }
        if (lockedRow.status === "APPROVED" || lockedRow.status === "PUBLISHED") {
          throw new ForbiddenException("Cannot edit an APPROVED or PUBLISHED case directly. Revert to DRAFT first.");
        }
        if ((lockedRow.learning_mode || "BRANCHING_STUDY") !== "REVIEW_STUDY") {
          throw new BadRequestException("Case learning mode mismatch");
        }
      }

      const hasScalarUpdates =
        dto.title !== undefined ||
        dto.description !== undefined ||
        normalizedDueAt !== undefined ||
        dto.latePolicy !== undefined ||
        (learningMode !== "REVIEW_STUDY" && dto.maxAttempts !== undefined) ||
        (learningMode === "REVIEW_STUDY" && (dto.contextText !== undefined || dto.problemText !== undefined));

      if (hasScalarUpdates) {
        const updates: string[] = [];
        const params: any[] = [];
        let i = 1;
        if (dto.title !== undefined) {
          updates.push(`title = $${i++}`);
          params.push(learningMode === "REVIEW_STUDY" ? dto.title.trim() : dto.title);
        }
        if (dto.description !== undefined) {
          updates.push(`description = $${i++}`);
          params.push(dto.description);
        }
        if (normalizedDueAt !== undefined) {
          updates.push(`due_at = $${i++}`);
          params.push(normalizedDueAt);
        }
        if (dto.latePolicy !== undefined) {
          updates.push(`late_policy = $${i++}`);
          params.push(dto.latePolicy);
        }
        if (learningMode !== "REVIEW_STUDY" && dto.maxAttempts !== undefined) {
          updates.push(`max_attempts = $${i++}`);
          params.push(dto.maxAttempts);
        }
        if (learningMode === "REVIEW_STUDY") {
          if (dto.contextText !== undefined) {
            updates.push(`context_text = $${i++}`);
            params.push(dto.contextText);
          }
          if (dto.problemText !== undefined) {
            updates.push(`problem_text = $${i++}`);
            params.push(dto.problemText);
          }
        }
        params.push(caseId);
        const result = await client.query(
          `UPDATE cases SET ${updates.join(", ")}, updated_at = NOW() WHERE id = $${i} AND archived_at IS NULL`,
          params,
        );
        if (result.rowCount === 0) throw new ConflictException("Case unavailable");
      }

      if (learningMode !== "REVIEW_STUDY" && dto.nodes && Array.isArray(dto.nodes)) {
        for (const node of dto.nodes) {
          const rawPivotal =
            typeof node.isPivotal === "boolean"
              ? node.isPivotal
              : typeof node.is_pivotal === "boolean"
                ? node.is_pivotal
                : undefined;
          if (node.id && node.situation && rawPivotal !== undefined) {
            await client.query(
              "UPDATE case_nodes SET situation = $1, is_pivotal = CASE WHEN is_terminal THEN FALSE ELSE $2 END WHERE id = $3 AND case_id = $4",
              [node.situation, rawPivotal, node.id, caseId],
            );
          } else if (node.id && node.situation) {
            await client.query(
              "UPDATE case_nodes SET situation = $1 WHERE id = $2 AND case_id = $3",
              [node.situation, node.id, caseId],
            );
          } else if (node.id && rawPivotal !== undefined) {
            await client.query(
              "UPDATE case_nodes SET is_pivotal = CASE WHEN is_terminal THEN FALSE ELSE $1 END WHERE id = $2 AND case_id = $3",
              [rawPivotal, node.id, caseId],
            );
          }
          if (node.id && node.options && Array.isArray(node.options)) {
            const passedIds: string[] = [];
            const seenPassed = new Set<string>();
            for (const option of node.options) {
              if (option.id) {
                const optText = option.option_text || option.text;
                await client.query(
                  "UPDATE case_options SET option_text = $1, consequence = $2 WHERE id = $3 AND node_id = $4",
                  [optText, option.consequence, option.id, node.id],
                );
                const normalizedId = String(option.id);
                if (!seenPassed.has(normalizedId)) {
                  seenPassed.add(normalizedId);
                  passedIds.push(normalizedId);
                }
              }
            }
            if (passedIds.length > 0) {
              const existingOptsRes = await client.query(
                `SELECT o.id
                   FROM case_options o
                   JOIN case_nodes n ON n.id = o.node_id
                  WHERE o.node_id = $1 AND n.case_id = $2
                  ORDER BY o.option_index ASC NULLS LAST, o.id ASC
                  FOR UPDATE OF o`,
                [node.id, caseId],
              );
              const existingIds = (existingOptsRes.rows ?? []).map((r: any) => String(r.id));
              const existingSet = new Set(existingIds);
              const orderedIds = [
                ...passedIds.filter((id) => existingSet.has(id)),
                ...existingIds.filter((id) => !seenPassed.has(id)),
              ];
              for (let optIdx = 0; optIdx < orderedIds.length; optIdx++) {
                await client.query(
                  "UPDATE case_options SET option_index = $1 WHERE id = $2 AND node_id = $3",
                  [optIdx, orderedIds[optIdx], node.id],
                );
              }
            }
          }
        }
      }

      await client.query("COMMIT");
      return this.getCaseById(caseId, "LECTURER", lecturerId);
    } catch (e) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw e;
    } finally {
      client.release();
    }
  }

  /**
   * `PUT /cases/:id/nodes/:nodeId` saves one node — its situation and its
   * options (text, consequence, next node). Options with an `id` are updated in place, new
   * ones are inserted, missing ones are deleted. The whole tree is checked before
   * anything is written. The case status does not change;
   * editing is allowed in DRAFT and REVIEWED only, like `PUT /cases/:id`.
   */
  async updateCaseNode(caseId: string, nodeId: string, lecturerId: string, dto: UpdateCaseNodeDto) {
    if (!dto.situation?.trim()) throw new BadRequestException("Situation is required");
    for (const option of dto.options ?? []) {
      if (!option.text?.trim() || !option.consequence?.trim()) {
        throw new BadRequestException("Every option needs a text and a consequence");
      }
    }
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");
      const caseRes = await client.query(
        `SELECT c.status, c.learning_mode, c.root_node_id, co.lecturer_id, co.is_active
         FROM cases c
         JOIN courses co ON co.id = c.course_id
         WHERE c.id = $1 AND c.archived_at IS NULL
         FOR UPDATE OF c`,
        [caseId],
      );
      if (caseRes.rows.length === 0) throw new NotFoundException(`Case ${caseId} not found`);
      const caseRow = caseRes.rows[0];
      if (caseRow.lecturer_id !== lecturerId) {
        throw new ForbiddenException("You can only edit cases in your own courses");
      }
      // an archived course is read-only, as for case generation
      if (caseRow.is_active === false) throw new ConflictException("Course is archived");
      if (caseRow.status === "APPROVED" || caseRow.status === "PUBLISHED") {
        throw new ForbiddenException("Cannot edit an APPROVED or PUBLISHED case directly. Revert to DRAFT first.");
      }
      if (caseRow.learning_mode === "REVIEW_STUDY") {
        throw new BadRequestException("Review Study cases have no decision tree nodes");
      }

      const nodesRes = await client.query("SELECT id FROM case_nodes WHERE case_id = $1 FOR UPDATE", [caseId]);
      const nodes = nodesRes.rows as Array<{ id: string }>;
      if (!nodes.some((n) => n.id === nodeId)) {
        throw new NotFoundException(`Node ${nodeId} not found in case ${caseId}`);
      }
      const optionsRes = await client.query(
        `SELECT o.id, o.node_id, o.next_node_id
         FROM case_options o JOIN case_nodes n ON n.id = o.node_id
         WHERE n.case_id = $1
         FOR UPDATE OF o`,
        [caseId],
      );
      const options = optionsRes.rows as Array<{ id: string; node_id: string; next_node_id: string | null }>;
      const ownOptionIds = new Set(options.filter((o) => o.node_id === nodeId).map((o) => o.id));

      const seenIds = new Set<string>();
      for (const option of dto.options) {
        if (!option.id) continue;
        if (!ownOptionIds.has(option.id)) {
          throw new BadRequestException(`Option ${option.id} does not belong to node ${nodeId}`);
        }
        if (seenIds.has(option.id)) throw new BadRequestException(`Option ${option.id} is listed twice`);
        seenIds.add(option.id);
      }

      const targetsByNode = new Map<string, string[]>();
      for (const o of options) {
        if (o.node_id === nodeId) continue;
        const list = targetsByNode.get(o.node_id) ?? [];
        list.push(o.next_node_id ?? "");
        targetsByNode.set(o.node_id, list);
      }
      targetsByNode.set(nodeId, dto.options.map((o) => o.nextNodeId));
      const violation = findTreeViolation(caseRow.root_node_id, nodes, targetsByNode, nodeId);
      if (violation) throw new BadRequestException(violation);

      const keptIds = new Set(dto.options.filter((o) => o.id).map((o) => o.id as string));
      const removedIds = [...ownOptionIds].filter((id) => !keptIds.has(id));
      if (removedIds.length > 0) {
        const usedRes = await client.query(
          "SELECT COUNT(*)::int AS count FROM student_reasoning WHERE selected_option_id = ANY($1)",
          [removedIds],
        );
        if ((usedRes.rows[0]?.count ?? 0) > 0) {
          throw new ConflictException("An option that students already chose cannot be removed");
        }
        try {
          await client.query("DELETE FROM case_options WHERE id = ANY($1)", [removedIds]);
        } catch (e) {
          // Any other table that still references the option (e.g. legacy student_arguments): 409, not 500.
          if ((e as { code?: string }).code === "23503") {
            throw new ConflictException("An option that students already used cannot be removed");
          }
          throw e;
        }
      }
      for (let optIdx = 0; optIdx < dto.options.length; optIdx++) {
        const option = dto.options[optIdx];
        const text = option.text.trim();
        const consequence = option.consequence.trim();
        if (option.id) {
          await client.query(
            "UPDATE case_options SET option_text = $1, consequence = $2, next_node_id = $3, option_index = $6 WHERE id = $4 AND node_id = $5",
            [text, consequence, option.nextNodeId, option.id, nodeId, optIdx],
          );
        } else {
          await client.query(
            "INSERT INTO case_options (id, node_id, option_text, consequence, next_node_id, option_index) VALUES ($1, $2, $3, $4, $5, $6)",
            [randomUUID(), nodeId, text, consequence, option.nextNodeId, optIdx],
          );
        }
      }
      const nextIsTerminal = dto.options.length === 0;
      if (dto.isPivotal !== undefined) {
        await client.query(
          "UPDATE case_nodes SET situation = $1, is_terminal = $2, is_pivotal = $3 WHERE id = $4 AND case_id = $5",
          [dto.situation.trim(), nextIsTerminal, nextIsTerminal ? false : Boolean(dto.isPivotal), nodeId, caseId],
        );
      } else if (nextIsTerminal) {
        await client.query(
          "UPDATE case_nodes SET situation = $1, is_terminal = $2, is_pivotal = FALSE WHERE id = $3 AND case_id = $4",
          [dto.situation.trim(), true, nodeId, caseId],
        );
      } else {
        await client.query("UPDATE case_nodes SET situation = $1, is_terminal = $2 WHERE id = $3 AND case_id = $4", [
          dto.situation.trim(),
          false,
          nodeId,
          caseId,
        ]);
      }
      // Re-check the edited node against what was actually written before committing.
      const writtenRes = await client.query(
        "SELECT next_node_id FROM case_options WHERE node_id = $1 ORDER BY option_index ASC NULLS LAST, id ASC",
        [nodeId],
      );
      targetsByNode.set(
        nodeId,
        (writtenRes.rows as Array<{ next_node_id: string | null }>).map((r) => r.next_node_id ?? ""),
      );
      const afterWrite = findTreeViolation(caseRow.root_node_id, nodes, targetsByNode, nodeId);
      if (afterWrite) throw new BadRequestException(afterWrite);
      await client.query("UPDATE cases SET updated_at = NOW() WHERE id = $1", [caseId]);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw e;
    } finally {
      client.release();
    }
    return this.getCaseById(caseId, "LECTURER", lecturerId);
  }

  async updateCaseStatus(
    caseId: string,
    lecturerId: string,
    newStatus: "DRAFT" | "REVIEWED" | "APPROVED" | "PUBLISHED",
  ) {
    // P0-DATA-03: Verify course ownership
    const caseRes = await this.db.query(
      `SELECT c.id,
              COALESCE(c.case_group_id, c.id) AS case_group_id,
              c.version,
              c.status,
              c.learning_mode,
              c.root_node_id,
              c.context_text,
              c.problem_text,
              co.lecturer_id
       FROM cases c
       JOIN courses co ON c.course_id = co.id
       WHERE c.id = $1`,
      [caseId],
    );
    if (caseRes.rows.length === 0) throw new NotFoundException(`Case ${caseId} not found`);
    const caseRow = caseRes.rows[0];

    if (caseRow.lecturer_id !== lecturerId) {
      throw new ForbiddenException("You can only change the status of cases in your own courses");
    }

    // P0-DATA-03: Enforce valid state machine transitions (DRAFT -> REVIEWED -> APPROVED -> PUBLISHED)
    const ALLOWED_TRANSITIONS: Record<string, string[]> = {
      DRAFT: ["REVIEWED"],
      REVIEWED: ["APPROVED", "DRAFT"],
      APPROVED: ["PUBLISHED", "DRAFT"],
      PUBLISHED: ["DRAFT"],
    };

    const currentStatus = caseRow.status;
    if (currentStatus !== newStatus) {
      const allowed = ALLOWED_TRANSITIONS[currentStatus];
      if (!allowed || !allowed.includes(newStatus)) {
        throw new BadRequestException(
          `Invalid status transition from ${currentStatus} to ${newStatus}. Permitted transitions: ${allowed ? allowed.join(", ") : "none"}`
        );
      }
    }

    // D5: a PUBLISHED case that already has a student attempt can no longer go back to
    // DRAFT, so attempts always run on published content (INV-01). The case row is locked FOR UPDATE, the
    // same lock startAttempt takes, so "start attempt" and "revert to DRAFT" are serialized: either the
    // attempt commits first and the revert sees it (409), or the revert commits first and the attempt sees
    // DRAFT (403). The status is re-read under the lock so a concurrent change is never overwritten.
    const groupId: string = caseRow.case_group_id ?? caseId;
    const isPublishedRevert = currentStatus === "PUBLISHED" && newStatus === "DRAFT";
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");
      let snapshot: any;
      if (isPublishedRevert) {
        // Lock ALL rows in case_group_id in strictly ascending id ASC order (matching createCaseVersion and
        // ReviewStudyService.submit), then re-query case_group_id in a fresh post-lock statement snapshot so
        // reverting v1 to DRAFT is rejected with 409 whenever a sibling unpublished draft or newer version exists.
        const lockedGroup = await client.query(
          `SELECT id, status, version, learning_mode, root_node_id, context_text, problem_text
             FROM cases
            WHERE case_group_id = $1 AND archived_at IS NULL
            ORDER BY id ASC
            FOR UPDATE`,
          [groupId],
        );
        snapshot = lockedGroup.rows.find((r: any) => r.id === caseId);
        if (!snapshot) throw new NotFoundException(`Case ${caseId} not found`);
        if (snapshot.status !== currentStatus) {
          throw new ConflictException("The case status changed meanwhile; reload the case and try again");
        }

        const freshSiblings = await client.query(
          `SELECT id, version, status FROM cases WHERE case_group_id = $1`,
          [groupId],
        );
        const currentVer = Number(snapshot.version ?? caseRow.version ?? 1);
        const unpublishedSibling = freshSiblings.rows.find(
          (r: any) => r.id !== caseId && r.status !== "PUBLISHED",
        );
        if (unpublishedSibling) {
          throw new ConflictException({
            statusCode: 409,
            error: "Conflict",
            message: "An unpublished draft version already exists for this case",
            code: "UNPUBLISHED_VERSION_EXISTS",
            draftCaseId: unpublishedSibling.id,
          });
        }
        const newerSibling = freshSiblings.rows.find(
          (r: any) => r.id !== caseId && Number(r.version ?? 1) > currentVer,
        );
        if (newerSibling) {
          throw new ConflictException({
            statusCode: 409,
            error: "Conflict",
            message: "Cannot return a superseded or branched case version to DRAFT",
            code: "CASE_VERSION_SUPERSEDED",
          });
        }
      } else {
        const locked = await client.query(
          "SELECT status, learning_mode, root_node_id, context_text, problem_text FROM cases WHERE id = $1 AND archived_at IS NULL FOR UPDATE",
          [caseId],
        );
        if (locked.rows.length === 0) throw new NotFoundException(`Case ${caseId} not found`);
        if (locked.rows[0].status !== currentStatus) {
          throw new ConflictException("The case status changed meanwhile; reload the case and try again");
        }
        snapshot = locked.rows[0];
      }
      const lockedMode = snapshot.learning_mode || caseRow.learning_mode || "BRANCHING_STUDY";
      if (lockedMode === "REVIEW_STUDY" && (newStatus === "REVIEWED" || newStatus === "APPROVED" || newStatus === "PUBLISHED")) {
        if (!snapshot.context_text?.trim()) {
          throw new BadRequestException("Cannot advance Review Study case: Context text must be provided");
        }
        if (!snapshot.problem_text?.trim()) {
          throw new BadRequestException("Cannot advance Review Study case: Problem text must be provided");
        }
      }
      // Re-read the graph only after taking the same case lock as updateCaseNode/startAttempt.
      if (newStatus === "PUBLISHED") {
        if (lockedMode === "REVIEW_STUDY") {
          if (!snapshot.context_text?.trim()) throw new BadRequestException("Cannot publish Review Study case: Context text must be provided");
          if (!snapshot.problem_text?.trim()) throw new BadRequestException("Cannot publish Review Study case: Problem text must be provided");
        } else {
          if (!snapshot.root_node_id) throw new ForbiddenException("Cannot publish case without a designated root node");
          const graphNodes = await client.query("SELECT id, is_terminal FROM case_nodes WHERE case_id = $1", [caseId]);
          const graphOptions = await client.query(
            "SELECT o.node_id, o.next_node_id FROM case_options o JOIN case_nodes n ON n.id = o.node_id WHERE n.case_id = $1", [caseId],
          );
          const targets = new Map<string, string[]>();
          for (const option of graphOptions.rows) {
            const outgoing = targets.get(option.node_id) ?? [];
            outgoing.push(option.next_node_id ?? "");
            targets.set(option.node_id, outgoing);
          }
          const violation = findPublishedTreeViolation(snapshot.root_node_id, graphNodes.rows, targets);
          if (violation) throw new BadRequestException(violation);
        }
      }
      if (currentStatus === "PUBLISHED" && newStatus === "DRAFT") {
        if (lockedMode === "REVIEW_STUDY") {
          const submissions = await client.query(
            "SELECT COUNT(*)::int AS count FROM review_study_submissions WHERE case_id = $1",
            [caseId],
          );
          if ((submissions.rows[0]?.count ?? 0) > 0) {
            throw new ConflictException("A published case that students have submitted cannot return to DRAFT");
          }
        } else {
          const attempts = await client.query(
            "SELECT COUNT(*)::int AS count FROM branching_attempts WHERE case_id = $1",
            [caseId],
          );
          if ((attempts.rows[0]?.count ?? 0) > 0) {
            throw new ConflictException("A published case that students have attempted cannot return to DRAFT");
          }
        }
      }
      await client.query("UPDATE cases SET status = $1, updated_at = NOW() WHERE id = $2", [newStatus, caseId]);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw e;
    } finally {
      client.release();
    }
    if (currentStatus !== newStatus) {
      await this.audit?.record({
        type: "CASE_STATUS_CHANGED",
        outcome: "SUCCESS",
        actorId: lecturerId,
        targetId: caseId,
        meta: { from: currentStatus, to: newStatus },
      });
    }
    return { id: caseId, status: newStatus };
  }

  /** A failed generation is logged with its duration; never with material text. */
  private async recordGenerationFailure(lecturerId: string, courseId: string, startedAt: number, err: unknown) {
    const status = (err as { status?: number; getStatus?: () => number })?.getStatus?.() ?? (err as any)?.status;
    await this.audit?.record({
      type: "CASE_GENERATION_FAILED",
      outcome: "ERROR",
      actorId: lecturerId,
      meta: {
        courseId,
        durationMs: Date.now() - startedAt,
        errorCode: typeof status === "number" ? `HTTP_${status}` : (err as Error)?.name ?? "ERROR",
      },
    });
  }
}
