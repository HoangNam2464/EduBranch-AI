import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { toMaterial, toMaterialChunksSummary, type MaterialRow } from "./material";

const row: MaterialRow = {
  id: "m1",
  original_filename: "Runbook_ung_cuu_su_co_DDoS.pdf",
  stored_object_key: "materials/c1/x/Runbook.pdf",
  mime_type: "application/pdf",
  size_bytes: "2516582",
  course_id: "c1",
  uploaded_by: "u1",
  processing_status: "COMPLETED",
  chunk_count: 48,
  processing_error: null,
  uploaded_at: "2026-10-20T08:00:00.000Z",
  updated_at: "2026-10-20T08:01:00.000Z",
};

describe("toMaterial (backend snake_case row → TeachingMaterial)", () => {
  it("maps every column to the camelCase domain field and parses BIGINT sizes", () => {
    assert.deepEqual(toMaterial(row), {
      id: "m1",
      originalFilename: "Runbook_ung_cuu_su_co_DDoS.pdf",
      mimeType: "application/pdf",
      sizeBytes: 2516582,
      courseId: "c1",
      processingStatus: "COMPLETED",
      chunkCount: 48,
      processingError: undefined,
      uploadedAt: "2026-10-20T08:00:00.000Z",
      updatedAt: "2026-10-20T08:01:00.000Z",
    });
  });

  it("keeps the failure reason and treats a null chunk count as absent", () => {
    const material = toMaterial({ ...row, processing_status: "FAILED", chunk_count: null, processing_error: "AI ingestion failed", size_bytes: 1024 });
    assert.equal(material.processingStatus, "FAILED");
    assert.equal(material.chunkCount, undefined);
    assert.equal(material.processingError, "AI ingestion failed");
    assert.equal(material.sizeBytes, 1024);

    const extracted = toMaterial({ ...row, extracted_pages: 12, extracted_chars: 28450 });
    assert.equal(extracted.extractedPages, 12);
    assert.equal(extracted.extractedChars, 28450);
  });

  it("maps GET /materials/:id/chunks response DTO to MaterialChunksSummary for PDF and DOCX", () => {
    const pdfSummary = toMaterialChunksSummary({
      materialId: "m-pdf",
      courseId: "c1",
      processingStatus: "COMPLETED",
      chunkCount: 2,
      pageCount: 5,
      totalTokens: 1120,
      embeddingModel: "gemini-embedding-001",
      chunks: [
        {
          id: "ck-0",
          chunkIndex: 0,
          pageNumber: 1,
          tokenCount: 580,
          embeddingModel: "gemini-embedding-001",
          chunkText: "Excerpt 1",
          createdAt: "2026-12-06T01:00:00.000Z",
        },
        {
          id: "ck-1",
          chunkIndex: 1,
          pageNumber: 5,
          tokenCount: 540,
          embeddingModel: "gemini-embedding-001",
          chunkText: "Excerpt 2",
          createdAt: "2026-12-06T01:00:01.000Z",
        },
      ],
    });
    assert.equal(pdfSummary.pageCount, 5);
    assert.equal(pdfSummary.totalTokens, 1120);
    assert.equal(pdfSummary.chunks[1].pageNumber, 5);

    const docxSummary = toMaterialChunksSummary({
      materialId: "m-docx",
      courseId: "c1",
      processingStatus: "COMPLETED",
      chunkCount: 1,
      pageCount: null,
      totalTokens: 430,
      embeddingModel: "text-embedding-3-small",
      chunks: [
        {
          id: "ck-docx-0",
          chunkIndex: 0,
          pageNumber: null,
          tokenCount: 430,
          embeddingModel: "text-embedding-3-small",
          chunkText: "DOCX excerpt",
          createdAt: "2026-12-06T02:00:00.000Z",
        },
      ],
    });
    assert.equal(docxSummary.pageCount, null);
    assert.equal(docxSummary.chunks[0].pageNumber, null);
    assert.equal(docxSummary.embeddingModel, "text-embedding-3-small");
  });
});

it("maps live OCR progress and keeps rejected uploads separate from completed scans", () => {
  const processing = toMaterial({
    ...row, processing_status: "PROCESSING", processing_stage: "RUNNING_OCR",
    processing_progress: 35, ocr_page_current: 2, ocr_page_total: 3,
  });
  assert.equal(processing.processingProgress, 35);
  assert.equal(processing.ocrPageCurrent, 2);
  assert.equal(processing.ocrPageTotal, 3);
  const rejected = toMaterial({
    ...row, processing_status: "FAILED", processing_error: "SCOPE_TOO_BROAD",
    processing_stage: "REJECTED_SCOPE", chunk_count: 0,
    scan_summary: { scope_status: "REJECTED_TOO_BROAD", scope_reason: "Multiple chapters" },
  });
  assert.equal(rejected.scanSummary?.scopeReason, "Multiple chapters");
  assert.equal(rejected.chunkCount, 0);
});
