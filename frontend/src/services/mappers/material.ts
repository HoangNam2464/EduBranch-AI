import type {
  MaterialChunk,
  MaterialChunksSummary,
  MaterialScanOutlineItem,
  MaterialScanSummary,
  ProcessingStatus,
  TeachingMaterial,
} from "@/types";

export interface RawMaterialScanSummary {
  extraction_mode?: string;
  extractionMode?: string;
  ocr_engine?: string | null;
  ocrEngine?: string | null;
  total_pages?: number;
  totalPages?: number;
  ocr_pages?: number;
  ocrPages?: number;
  native_pages?: number;
  nativePages?: number;
  char_count?: number;
  charCount?: number;
  word_count?: number;
  wordCount?: number;
  chunk_count?: number;
  chunkCount?: number;
  elapsed_ms?: number;
  elapsedMs?: number;
  sla_target_seconds?: number;
  slaTargetSeconds?: number;
  sla_met?: boolean;
  slaMet?: boolean;
  scope_status?: string;
  scopeStatus?: string;
  scope_reason?: string | null;
  scopeReason?: string | null;
  detected_title?: string | null;
  detectedTitle?: string | null;
  outline?: Array<{ level?: number; heading?: string; page?: number | null }>;
  key_concepts?: string[];
  keyConcepts?: string[];
  estimated_tree_depth_range?: string | null;
  estimatedTreeDepthRange?: string | null;
}

export function toMaterialScanSummary(raw?: RawMaterialScanSummary | null): MaterialScanSummary | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const outline: MaterialScanOutlineItem[] = Array.isArray(raw.outline)
    ? raw.outline
        .filter((item) => item && typeof item.heading === "string" && item.heading.trim().length > 0)
        .map((item) => ({
          level: typeof item.level === "number" ? item.level : 2,
          heading: String(item.heading).trim(),
          page: typeof item.page === "number" && item.page > 0 ? item.page : null,
        }))
    : [];
  const conceptsRaw = raw.keyConcepts ?? raw.key_concepts;
  const keyConcepts = Array.isArray(conceptsRaw)
    ? conceptsRaw.filter((c): c is string => typeof c === "string" && c.trim().length > 0)
    : [];

  return {
    extractionMode: raw.extractionMode ?? raw.extraction_mode,
    ocrEngine: raw.ocrEngine ?? raw.ocr_engine ?? null,
    totalPages: raw.totalPages ?? raw.total_pages,
    ocrPages: raw.ocrPages ?? raw.ocr_pages,
    nativePages: raw.nativePages ?? raw.native_pages,
    charCount: raw.charCount ?? raw.char_count,
    wordCount: raw.wordCount ?? raw.word_count,
    chunkCount: raw.chunkCount ?? raw.chunk_count,
    elapsedMs: raw.elapsedMs ?? raw.elapsed_ms,
    slaTargetSeconds: raw.slaTargetSeconds ?? raw.sla_target_seconds,
    slaMet: raw.slaMet ?? raw.sla_met,
    scopeStatus: raw.scopeStatus ?? raw.scope_status,
    scopeReason: raw.scopeReason ?? raw.scope_reason ?? null,
    detectedTitle: raw.detectedTitle ?? raw.detected_title ?? null,
    outline,
    keyConcepts,
    estimatedTreeDepthRange: raw.estimatedTreeDepthRange ?? raw.estimated_tree_depth_range ?? null,
  };
}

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
  processing_stage?: string | null;
  processing_progress?: number | string | null;
  ocr_page_current?: number | string | null;
  ocr_page_total?: number | string | null;
  scan_summary?: RawMaterialScanSummary | null;
  scanSummary?: RawMaterialScanSummary | null;
  chunk_count: number | null;
  extracted_pages?: number | string | null;
  extractedPages?: number | null;
  extracted_chars?: number | string | null;
  extractedChars?: number | null;
  processing_error: string | null;
  uploaded_at: string;
  updated_at?: string;
}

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
  if (row.processing_stage) mapped.processingStage = row.processing_stage;
  if (row.processing_progress !== undefined && row.processing_progress !== null) {
    mapped.processingProgress = Math.max(0, Math.min(100, toNumber(row.processing_progress)));
  }
  if (row.ocr_page_current !== undefined && row.ocr_page_current !== null) {
    mapped.ocrPageCurrent = toNumber(row.ocr_page_current);
  }
  if (row.ocr_page_total !== undefined && row.ocr_page_total !== null) {
    mapped.ocrPageTotal = toNumber(row.ocr_page_total);
  }
  const summary = toMaterialScanSummary(row.scanSummary ?? row.scan_summary);
  if (summary) mapped.scanSummary = summary;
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
  scanSummary?: RawMaterialScanSummary | null;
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
  const scanSummary = toMaterialScanSummary(dto.scanSummary);
  return {
    materialId: String(dto.materialId),
    courseId: String(dto.courseId),
    processingStatus: dto.processingStatus,
    chunkCount: typeof dto.chunkCount === "number" ? dto.chunkCount : chunks.length,
    pageCount: typeof dto.pageCount === "number" && Number.isFinite(dto.pageCount) ? dto.pageCount : null,
    totalTokens: typeof dto.totalTokens === "number" && Number.isFinite(dto.totalTokens) ? dto.totalTokens : 0,
    embeddingModel: dto.embeddingModel ? String(dto.embeddingModel) : null,
    ...(scanSummary ? { scanSummary } : {}),
    chunks,
  };
}
