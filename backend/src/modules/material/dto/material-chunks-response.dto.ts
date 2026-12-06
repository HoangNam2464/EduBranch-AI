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

export interface MaterialChunksResponseDto {
  materialId: string;
  courseId: string;
  processingStatus: MaterialProcessingStatus;
  chunkCount: number;
  pageCount: number | null;
  totalTokens: number;
  embeddingModel: string | null;
  chunks: MaterialChunkItemDto[];
}
