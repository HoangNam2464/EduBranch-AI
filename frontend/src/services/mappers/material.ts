import type { MaterialChunk, MaterialChunksSummary, ProcessingStatus, TeachingMaterial } from "@/types";

/**
 * Wire format of a teaching material as the backend returns it today (raw SQL
 * rows of `teaching_materials`, snake_case; see
 * backend/src/modules/material/material.service.ts). Pages only see the
 * camelCase `TeachingMaterial` produced here.
 */
export interface MaterialRow {
  has_preview?: boolean;
  preview_text?: string | null;
  id: string;
  original_filename: string;
  stored_object_key?: string;
  mime_type: string;
  size_bytes: number | string;
  course_id: string;
  uploaded_by?: string;
  processing_status: ProcessingStatus;
  chunk_count: number | null;
  extracted_pages?: number | string | null;
  extractedPages?: number | null;
  extracted_chars?: number | string | null;
  extractedChars?: number | null;
  processing_error: string | null;
  uploaded_at: string;
  updated_at?: string;
}

/** `size_bytes` is BIGINT; node-postgres returns it as a string. */
function toNumber(value: number | string | null | undefined): number {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : 0;
}

export function toMaterial(row: MaterialRow): TeachingMaterial {
  const mapped: TeachingMaterial = {
    id: row.id,
    originalFilename: row.original_filename,
    mimeType: row.mime_type,
    sizeBytes: toNumber(row.size_bytes),
    courseId: row.course_id,
    processingStatus: row.processing_status,
    chunkCount: row.chunk_count ?? undefined,
    processingError: row.processing_error ?? undefined,
    uploadedAt: row.uploaded_at,
    updatedAt: row.updated_at,
  };

  if (row.has_preview) mapped.hasPreview = true;
  if (row.preview_text) mapped.previewText = row.preview_text;
  const rawPages = row.extractedPages ?? row.extracted_pages;
  if (rawPages !== undefined && rawPages !== null) {
    mapped.extractedPages = toNumber(rawPages);
  }
  const rawChars = row.extractedChars ?? row.extracted_chars;
  if (rawChars !== undefined && rawChars !== null) {
    mapped.extractedChars = toNumber(rawChars);
  }

  return mapped;
}

export interface MaterialChunkItemDto {
  id: string;
  chunkIndex: number;
  pageNumber: number | null;
  tokenCount: number;
  embeddingModel: string;
  chunkText: string;
  createdAt: string;
}

export interface MaterialChunksResponseDto {
  materialId: string;
  courseId: string;
  processingStatus: ProcessingStatus;
  chunkCount: number;
  pageCount: number | null;
  totalTokens: number;
  embeddingModel: string | null;
  chunks: MaterialChunkItemDto[];
}

export function toMaterialChunk(dto: MaterialChunkItemDto): MaterialChunk {
  return {
    id: String(dto.id),
    chunkIndex: toNumber(dto.chunkIndex),
    pageNumber: typeof dto.pageNumber === "number" && Number.isFinite(dto.pageNumber) ? dto.pageNumber : null,
    tokenCount: toNumber(dto.tokenCount),
    embeddingModel: String(dto.embeddingModel || "gemini-embedding-001"),
    chunkText: String(dto.chunkText ?? ""),
    createdAt: String(dto.createdAt ?? ""),
  };
}

export function toMaterialChunksSummary(dto: MaterialChunksResponseDto): MaterialChunksSummary {
  const chunks = Array.isArray(dto.chunks) ? dto.chunks.map(toMaterialChunk) : [];
  return {
    materialId: String(dto.materialId),
    courseId: String(dto.courseId),
    processingStatus: dto.processingStatus,
    chunkCount: typeof dto.chunkCount === "number" ? dto.chunkCount : chunks.length,
    pageCount: typeof dto.pageCount === "number" && Number.isFinite(dto.pageCount) ? dto.pageCount : null,
    totalTokens: typeof dto.totalTokens === "number" && Number.isFinite(dto.totalTokens) ? dto.totalTokens : 0,
    embeddingModel: dto.embeddingModel ? String(dto.embeddingModel) : null,
    chunks,
  };
}
