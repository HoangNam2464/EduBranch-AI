export type MaterialProcessingStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface MaterialChunkItemDto {
  id: string;
  chunkIndex: number;
  pageNumber: number | null;
  tokenCount: number;
  embeddingModel: string;
  chunkText: string;
  createdAt: string;
}

export interface MaterialScanOutlineItemDto {
  level: number;
  heading: string;
  page?: number | null;
}

export interface MaterialScanSummaryDto {
  extraction_mode?: "NATIVE_TEXT" | "OCR_HYBRID" | "OCR_FULL" | string;
  ocr_engine?: string | null;
  total_pages?: number | null;
  ocr_pages?: number;
  native_pages?: number;
  char_count?: number;
  word_count?: number;
  chunk_count?: number;
  elapsed_ms?: number;
  sla_target_seconds?: number;
  sla_met?: boolean;
  scope_status?: "VALID_SINGLE_LECTURE" | "REJECTED_TOO_BROAD" | string;
  scope_reason?: string | null;
  detected_title?: string | null;
  outline?: MaterialScanOutlineItemDto[];
  key_concepts?: string[];
  estimated_tree_depth_range?: string | null;
}

export interface MaterialChunksResponseDto {
  materialId: string;
  courseId: string;
  processingStatus: MaterialProcessingStatus;
  chunkCount: number;
  pageCount: number | null;
  totalTokens: number;
  embeddingModel: string | null;
  scanSummary?: MaterialScanSummaryDto;
  chunks: MaterialChunkItemDto[];
}
