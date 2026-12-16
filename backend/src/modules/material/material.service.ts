import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from "@nestjs/common";
import { DatabaseService } from "../../common/database/database.service";
import { AuditService } from "../../common/audit/audit.service";
import { MinioService } from "../../common/minio/minio.service";
import { AiClientService } from "../../common/ai-client/ai-client.service";
import { randomUUID } from "crypto";
import { UpdateMaterialDto } from "./dto/update-material.dto";
import type { MaterialChunkItemDto, MaterialChunksResponseDto } from "./dto/material-chunks-response.dto";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // "%PDF-"
const DOCX_ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // "PK\x03\x04"

export function resolveMaxUploadMb(): number {
  const raw = Number(process.env.MAX_UPLOAD_SIZE_MB);
  return Number.isFinite(raw) && raw > 0 ? raw : 50;
}

export function resolveMaxUploadBytes(): number {
  return Math.floor(resolveMaxUploadMb() * 1024 * 1024);
}

export const MAX_SIZE_BYTES = 50 * 1024 * 1024; // Default 50MB baseline constant

/**
 * Verify binary magic-byte signatures at Gateway before uploading to MinIO or inserting DB rows,
 * while keeping full structural/content validation in the ai-service parser.
 */
export function hasValidMaterialSignature(mimetype: string, buffer?: Buffer): boolean {
  if (!Buffer.isBuffer(buffer)) {
    return false;
  }
  if (mimetype === "application/pdf") {
    return buffer.length >= PDF_MAGIC.length && buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC);
  }
  if (mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return buffer.length >= DOCX_ZIP_MAGIC.length && buffer.subarray(0, DOCX_ZIP_MAGIC.length).equals(DOCX_ZIP_MAGIC);
  }
  return false;
}

@Injectable()
export class MaterialService {
  private readonly logger = new Logger(MaterialService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly minio: MinioService,
    private readonly aiClient: AiClientService,
    @Optional() private readonly audit?: AuditService,
  ) {}

  async uploadMaterial(
    courseId: string,
    file: Express.Multer.File,
    uploadedBy: string,
  ) {
    if (!file) {
      throw new BadRequestException("No file provided");
    }

    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        `Unsupported file type: ${file.mimetype}. Only PDF and DOCX are allowed.`,
      );
    }

    const maxMb = resolveMaxUploadMb();
    const maxBytes = resolveMaxUploadBytes();
    if (file.size > maxBytes) {
      throw new BadRequestException(`File exceeds maximum allowed size (${maxMb}MB)`);
    }

    if (!hasValidMaterialSignature(file.mimetype, file.buffer)) {
      throw new BadRequestException(
        "Invalid file signature: content header does not match declared PDF (%PDF-) or DOCX (PK) format.",
      );
    }

    // Verify course exists and belongs to the uploader
    const courseRes = await this.db.query(
      "SELECT id, lecturer_id, is_active FROM courses WHERE id = $1",
      [courseId],
    );

    if (courseRes.rows.length === 0) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    if (courseRes.rows[0].lecturer_id !== uploadedBy) {
      throw new ForbiddenException("You can only upload materials to your own courses");
    }

    // an archived course keeps its data but accepts no new materials
    if (courseRes.rows[0].is_active === false) {
      throw new ConflictException("Course is archived");
    }

    const materialId = randomUUID();
    const objectKey =
      typeof this.minio.generateSecureObjectKey === "function"
        ? this.minio.generateSecureObjectKey(courseId, file.originalname)
        : `materials/${courseId}/${randomUUID()}/${file.originalname}`;

    // 1. Upload to MinIO
    await this.minio.putObject(
      objectKey,
      file.buffer,
      file.size,
      file.mimetype,
    );

    // 2. Insert into teaching_materials with PENDING status, only while the course is
    //    still active (C1-B: closes the window between the check above and this insert)
    const insertRes = await this.db.query(
      `INSERT INTO teaching_materials (
         id, original_filename, stored_object_key, mime_type, size_bytes,
         course_id, uploaded_by, processing_status
       )
       SELECT $1, $2, $3, $4, $5, $6, $7, 'PENDING'
       FROM courses WHERE id = $6 AND is_active = TRUE
       RETURNING *`,
      [
        materialId,
        file.originalname,
        objectKey,
        file.mimetype,
        file.size,
        courseId,
        uploadedBy,
      ],
    ).catch(async (error) => {
      // Do not delete a committed object on an ambiguous database response.
      try {
        const stored = await this.db.query("SELECT 1 FROM teaching_materials WHERE id = $1", [materialId]);
        if (stored.rows.length === 0) await this.minio.removeObject(objectKey);
      } catch {
        this.logger.warn(`Reconcile pending object for material ${materialId}`);
      }
      throw error;
    });

    if (insertRes.rows.length === 0) {
      await this.minio.removeObject(objectKey);
      throw new ConflictException("Course is archived");
    }

    await this.audit?.record({
      type: "MATERIAL_UPLOADED",
      outcome: "SUCCESS",
      actorId: uploadedBy,
      targetId: materialId,
      meta: { courseId, fileName: file.originalname },
    });

    // 3. Trigger AI Ingestion
    try {
      const aiResult = await this.aiClient.processMaterial({
        material_id: materialId,
        s3_object_key: objectKey,
        course_id: courseId,
        mime_type: file.mimetype,
      });

      // 4. Update status to COMPLETED
      const updateRes = await this.db.query(
        `UPDATE teaching_materials
         SET processing_status = 'COMPLETED',
             chunk_count = $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [aiResult.chunk_count, materialId],
      );
      return updateRes.rows[0];
    } catch (err: any) {
      this.logger.error(`AI processing error for material ${materialId}`);
      // chunk_count tracks current rows in document_chunks;
      // any FAILED transition must keep chunk_count = 0 with zero leftover chunks.
      const updateRes = await this.db.query(
        `WITH failed AS (
         UPDATE teaching_materials
         SET processing_status = 'FAILED',
             chunk_count = 0,
             processing_error = $1,
             updated_at = NOW()
         WHERE id = $2 AND processing_status <> 'COMPLETED'
         RETURNING *
         ), deleted AS (
           DELETE FROM document_chunks WHERE material_id IN (SELECT id FROM failed)
         )
         SELECT * FROM failed`,
        [err?.message?.includes("422") ? "DOCUMENT_UNREADABLE" :
          err?.message?.includes("timed out") ? "INGESTION_TIMEOUT" : "INGESTION_UNAVAILABLE", materialId],
      );
      // FastAPI commits chunks and COMPLETED atomically. A lost HTTP response must not undo it.
      return updateRes.rows[0] ?? await this.getMaterialById(materialId, uploadedBy);
    }
  }

  async getMaterialsByCourse(courseId: string, requesterId: string) {
    const courseRes = await this.db.query(
      "SELECT id, lecturer_id FROM courses WHERE id = $1",
      [courseId],
    );
    if (courseRes.rows.length === 0) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }
    if (courseRes.rows[0].lecturer_id !== requesterId) {
      throw new ForbiddenException("You can only view materials in your own courses");
    }
    const res = await this.db.query(
      `SELECT id, original_filename, stored_object_key, mime_type, size_bytes,
              course_id, uploaded_by, processing_status, chunk_count, processing_error,
              uploaded_at, updated_at, preview_text IS NOT NULL AS has_preview,
              (SELECT COUNT(DISTINCT dc.page_number)::int
                 FROM document_chunks dc
                WHERE dc.material_id = teaching_materials.id
                  AND dc.page_number IS NOT NULL
                  AND dc.page_number > 0) AS extracted_pages,
              (SELECT COALESCE(SUM(CHAR_LENGTH(dc.chunk_text)), 0)::int
                 FROM document_chunks dc
                WHERE dc.material_id = teaching_materials.id) AS extracted_chars
       FROM teaching_materials
       WHERE course_id = $1
       ORDER BY uploaded_at DESC`,
      [courseId],
    );
    return res.rows;
  }

  async getMaterialById(materialId: string, requesterId: string) {
    const res = await this.db.query(
      `SELECT tm.id, tm.original_filename, tm.stored_object_key, tm.mime_type, tm.size_bytes,
              tm.course_id, tm.uploaded_by, tm.processing_status, tm.chunk_count, tm.processing_error,
              tm.uploaded_at, tm.updated_at, tm.preview_text, c.lecturer_id
       FROM teaching_materials tm
       JOIN courses c ON c.id = tm.course_id
       WHERE tm.id = $1`,
      [materialId],
    );
    if (res.rows.length === 0) {
      throw new NotFoundException(`Teaching material ${materialId} not found`);
    }
    if (res.rows[0].lecturer_id !== requesterId) {
      throw new ForbiddenException("You can only view materials in your own courses");
    }
    const { lecturer_id, ...material } = res.rows[0];
    return material;
  }

  async getOriginalFile(materialId: string, lecturerId: string) {
    const row = await this.getMaterialById(materialId, lecturerId);
    if (!ALLOWED_MIME_TYPES.has(row.mime_type)) {
      throw new NotFoundException("Unsupported material");
    }
    return {
      stream: await this.minio.getObjectStream(row.stored_object_key),
      mime: row.mime_type,
    };
  }

  async deleteMaterial(materialId: string, lecturerId: string) {
    const material = await this.getMaterialById(materialId, lecturerId);
    await this.minio.removeObject(material.stored_object_key);
    await this.db.query("DELETE FROM teaching_materials WHERE id = $1", [materialId]);
    return { message: "Teaching material deleted successfully" };
  }

  async updateMaterial(materialId: string, lecturerId: string, dto: UpdateMaterialDto) {
    await this.getMaterialById(materialId, lecturerId);
    const result = await this.db.query(
      `UPDATE teaching_materials
       SET original_filename = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, original_filename, mime_type, size_bytes, course_id, uploaded_by,
                 processing_status, chunk_count, processing_error, uploaded_at, updated_at`,
      [dto.originalFilename.trim(), materialId],
    );
    return result.rows[0];
  }

  /**
   * Return ordered document_chunks and aggregated token/page/model summary strictly
   * for the Lecturer who owns the course containing this material.
   */
  async getMaterialChunks(materialId: string, requesterId: string): Promise<MaterialChunksResponseDto> {
    const matRes = await this.db.query(
      `SELECT tm.id, tm.course_id, tm.processing_status, c.lecturer_id
       FROM teaching_materials tm
       JOIN courses c ON c.id = tm.course_id
       WHERE tm.id = $1`,
      [materialId],
    );
    if (matRes.rows.length === 0) {
      throw new NotFoundException(`Teaching material ${materialId} not found`);
    }
    const mat = matRes.rows[0];
    if (mat.lecturer_id !== requesterId) {
      throw new ForbiddenException("You can only view material chunks in your own courses");
    }

    const chunksRes = await this.db.query(
      `SELECT id::text AS id,
              chunk_index,
              page_number,
              COALESCE(token_count, GREATEST(1, CEIL(CHAR_LENGTH(chunk_text) / 4.0)::int)) AS token_count,
              COALESCE(embedding_model, 'gemini-embedding-001') AS embedding_model,
              chunk_text,
              created_at
       FROM document_chunks
       WHERE material_id = $1 AND course_id = $2
       ORDER BY chunk_index ASC`,
      [materialId, mat.course_id],
    );

    const chunks: MaterialChunkItemDto[] = (chunksRes.rows ?? []).map((row: any) => ({
      id: String(row.id),
      chunkIndex: Number(row.chunk_index),
      pageNumber: row.page_number !== null && row.page_number !== undefined ? Number(row.page_number) : null,
      tokenCount: Number(row.token_count ?? 0),
      embeddingModel: String(row.embedding_model ?? "gemini-embedding-001"),
      chunkText: String(row.chunk_text ?? ""),
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at ?? new Date(0).toISOString()),
    }));

    const pageNumbers = chunks
      .map((c) => c.pageNumber)
      .filter((p): p is number => typeof p === "number" && Number.isFinite(p) && p > 0);
    const pageCount = pageNumbers.length > 0 ? Math.max(...pageNumbers) : null;
    const totalTokens = chunks.reduce((sum, c) => sum + c.tokenCount, 0);
    const embeddingModel = chunks.length > 0 ? chunks[0].embeddingModel : null;

    return {
      materialId: String(mat.id),
      courseId: String(mat.course_id),
      processingStatus: mat.processing_status,
      chunkCount: chunks.length,
      pageCount,
      totalTokens,
      embeddingModel,
      chunks,
    };
  }
}
