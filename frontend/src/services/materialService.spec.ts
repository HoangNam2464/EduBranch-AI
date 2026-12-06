import { describe, it } from "node:test";
import assert from "node:assert/strict";

const { default: apiClient } = await import("@/services/apiClient");
const { materialService, MATERIAL_UPLOAD_TIMEOUT_MS } = await import("@/services/materialService");
await import("../pages/materials/RagSourceInspectorPage.spec");

describe("materialService (F-07 upload timeout alignment)", () => {
  it("configures uploadMaterial with a request timeout exceeding the default 60s AI ingestion timeout", async () => {
    assert.ok(
      MATERIAL_UPLOAD_TIMEOUT_MS > 60_000,
      `MATERIAL_UPLOAD_TIMEOUT_MS (${MATERIAL_UPLOAD_TIMEOUT_MS}) must exceed Gateway default 60s ingestion timeout`,
    );

    const originalPost = apiClient.post;
    const progressEvents: number[] = [];
    try {
      apiClient.post = (async (url: string, data: unknown, config?: Record<string, any>) => {
        assert.equal(url, "/courses/course-1/materials");
        assert.ok(data instanceof FormData, "payload should be FormData");
        assert.equal(config?.headers?.["Content-Type"], "multipart/form-data");
        assert.equal(config?.timeout, MATERIAL_UPLOAD_TIMEOUT_MS);
        config?.onUploadProgress?.({ loaded: 50, total: 100 });
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "mat-1",
              original_filename: "syllabus.pdf",
              mime_type: "application/pdf",
              size_bytes: 100,
              processing_status: "COMPLETED",
              chunk_count: 3,
              processing_error: null,
              course_id: "course-1",
              created_at: "2026-12-06T00:00:00Z",
            },
          },
        };
      }) as any;

      const file = new File(["%PDF-1.4\ntest"], "syllabus.pdf", { type: "application/pdf" });
      const result = await materialService.uploadMaterial("course-1", file, (p) => progressEvents.push(p));

      assert.equal(result.id, "mat-1");
      assert.equal(result.processingStatus, "COMPLETED");
      assert.deepEqual(progressEvents, [50]);
    } finally {
      apiClient.post = originalPost;
    }
  });

  it("getMaterialChunks calls GET /materials/:id/chunks and maps response to MaterialChunksSummary (Spec 020 B4)", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async (url: string) => {
        assert.equal(url, "/materials/mat-spec020/chunks");
        return {
          data: {
            status: "SUCCESS",
            data: {
              materialId: "mat-spec020",
              courseId: "course-1",
              processingStatus: "COMPLETED",
              chunkCount: 1,
              pageCount: 2,
              totalTokens: 540,
              embeddingModel: "gemini-embedding-001",
              chunks: [
                {
                  id: "chunk-0",
                  chunkIndex: 0,
                  pageNumber: 2,
                  tokenCount: 540,
                  embeddingModel: "gemini-embedding-001",
                  chunkText: "Grounded course excerpt",
                  createdAt: "2026-12-06T03:00:00.000Z",
                },
              ],
            },
          },
        };
      }) as typeof apiClient.get;

      const summary = await materialService.getMaterialChunks("mat-spec020");
      assert.equal(summary.materialId, "mat-spec020");
      assert.equal(summary.pageCount, 2);
      assert.equal(summary.totalTokens, 540);
      assert.equal(summary.embeddingModel, "gemini-embedding-001");
      assert.equal(summary.chunks[0].chunkText, "Grounded course excerpt");
    } finally {
      apiClient.get = originalGet;
    }
  });
});
