import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import i18n from "@/lib/i18n";
import {
  RagSourceInspectorContent,
  type RagSourceInspectorContentProps,
} from "./RagSourceInspectorPage";
import type { Course, MaterialChunksSummary, TeachingMaterial } from "@/types";

const sampleCourse: Course = {
  id: "course-1",
  name: "Quản trị rủi ro tài chính",
  courseCode: "FIN402",
  lecturerId: "lecturer-1",
  active: true,
  createdAt: "2026-10-01T00:00:00.000Z",
  updatedAt: "2026-10-01T00:00:00.000Z",
};

const pdfMaterial: TeachingMaterial = {
  id: "mat-pdf",
  originalFilename: "Giao_trinh_thanh_khoan.pdf",
  mimeType: "application/pdf",
  sizeBytes: 2_097_152,
  courseId: "course-1",
  processingStatus: "COMPLETED",
  chunkCount: 12,
  uploadedAt: "2026-11-15T08:00:00.000Z",
};

function buildPdfChunks(total = 12): MaterialChunksSummary {
  return {
    materialId: "mat-pdf",
    courseId: "course-1",
    processingStatus: "COMPLETED",
    chunkCount: total,
    pageCount: 6,
    totalTokens: total * 500,
    embeddingModel: "gemini-embedding-001",
    chunks: Array.from({ length: total }, (_, idx) => ({
      id: `chunk-${idx}`,
      chunkIndex: idx,
      pageNumber: Math.floor(idx / 2) + 1,
      tokenCount: 500 + idx,
      embeddingModel: "gemini-embedding-001",
      chunkText:
        idx === 0
          ? "Tỷ lệ dự trữ thanh khoản tối thiểu bắt buộc đối với ngân hàng thương mại."
          : `Nội dung học thuật đoạn số ${idx + 1} phục vụ trích dẫn RAG.`,
      createdAt: "2026-11-15T08:01:00.000Z",
    })),
  };
}

function renderInspector(overrides: Partial<RagSourceInspectorContentProps> = {}): string {
  const noop = () => undefined;
  const props: RagSourceInspectorContentProps = {
    courseId: "course-1",
    material: { state: "ready", data: pdfMaterial },
    onRetryMaterial: noop,
    chunks: { state: "ready", data: buildPdfChunks(12) },
    onRetryChunks: noop,
    course: { state: "ready", data: sampleCourse },
    onRetryCourse: noop,
    materials: { state: "ready", data: [pdfMaterial] },
    onRetryMaterials: noop,
    ...overrides,
  };

  return renderToStaticMarkup(
    <MemoryRouter>
      <I18nextProvider i18n={i18n}>
        <RagSourceInspectorContent {...props} />
      </I18nextProvider>
    </MemoryRouter>,
  );
}

describe("RagSourceInspectorPage (Figma 02.7)", () => {
  it("filters chunks case-insensitively by keyword or #index via search input", async () => {
    const origLang = i18n.resolvedLanguage ?? i18n.language ?? "vi";
    try {
      await i18n.changeLanguage("vi");
      const byKeyword = renderInspector({ initialSearch: "THANH KHOẢN" });
      assert.ok(byKeyword.includes("Đoạn 01") || byKeyword.includes("01"));
      assert.ok(!byKeyword.includes("Đoạn 02"));

      const byIndex = renderInspector({ initialSearch: "#02" });
      assert.ok(byIndex.includes("Đoạn 02") || byIndex.includes("02"));
      assert.ok(!byIndex.includes("Đoạn 01"));
    } finally {
      await i18n.changeLanguage(origLang);
    }
  });

  it("renders populated PDF chunks with real pageCount, 10-per-page pagination, and zero token/embeddingModel leaks in VI & EN", async () => {
    const origLang = i18n.resolvedLanguage ?? i18n.language ?? "vi";
    try {
      await i18n.changeLanguage("vi");
      const htmlVi = renderInspector();
      assert.ok(htmlVi.includes("Đoạn 01"), "must render 01 index badge in VI");
      assert.ok(htmlVi.includes("Đoạn 10"), "must render 10th chunk on page 1");
      assert.ok(!htmlVi.includes("Đoạn 11"), "must paginate past 10 chunks per page");
      assert.ok(htmlVi.includes("Trang 1"), "must render PDF page badge in VI");
      assert.ok(!htmlVi.includes("~500 token"), "must not leak technical token counts in VI");
      assert.ok(!htmlVi.includes("gemini-embedding-001"), "must not leak embeddingModel identifier in VI");
      assert.ok(!htmlVi.includes("Chưa có API xem đoạn trích"), "legacy unavailable placeholder must be gone");

      await i18n.changeLanguage("en");
      const htmlEn = renderInspector({ initialPage: 2 });
      assert.ok(htmlEn.includes("#11"), "page 2 must render chunk #11 in EN");
      assert.ok(htmlEn.includes("Page 6"), "must render PDF page badge in EN");
      assert.ok(!htmlEn.includes("~510 tokens"), "must not leak per-passage token badge in EN");
      assert.ok(!htmlEn.includes("~6000 tokens"), "must not leak total tokens hint in EN");
      assert.ok(!htmlEn.includes("gemini-embedding-001"), "must not leak embeddingModel identifier in EN");
    } finally {
      await i18n.changeLanguage(origLang);
    }
  });

  it("renders '—' page count, omits page badges, and hides embeddingModel for DOCX materials with null pageCount", async () => {
    const origLang = i18n.resolvedLanguage ?? i18n.language ?? "vi";
    try {
      await i18n.changeLanguage("vi");
      const docxMat: TeachingMaterial = {
        ...pdfMaterial,
        id: "mat-docx",
        originalFilename: "Huong_dan_thao_luan.docx",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        chunkCount: 1,
      };
      const docxChunks: MaterialChunksSummary = {
        materialId: "mat-docx",
        courseId: "course-1",
        processingStatus: "COMPLETED",
        chunkCount: 1,
        pageCount: null,
        totalTokens: 410,
        embeddingModel: "text-embedding-3-small",
        chunks: [
          {
            id: "docx-ck-0",
            chunkIndex: 0,
            pageNumber: null,
            tokenCount: 410,
            embeddingModel: "text-embedding-3-small",
            chunkText: "Nội dung tài liệu DOCX không có số trang cố định.",
            createdAt: "2026-11-15T09:00:00.000Z",
          },
        ],
      };

      const html = renderInspector({
        material: { state: "ready", data: docxMat },
        chunks: { state: "ready", data: docxChunks },
      });
      assert.ok(html.includes("Tệp DOCX không cố định số trang"));
      assert.ok(!html.includes(">Trang 1<"), "DOCX chunk with null pageNumber must not render visible page badge");
      assert.ok(!html.includes("text-embedding-3-small"), "must not leak embeddingModel on DOCX inspector");
      assert.ok(!html.includes("~410 token"), "must not leak token count on DOCX inspector");
    } finally {
      await i18n.changeLanguage(origLang);
    }
  });

  it("renders loading skeleton, NoResultsState on unmatched keyword, FAILED processingError, and ErrorState when chunk request fails", async () => {
    const origLang = i18n.resolvedLanguage ?? i18n.language ?? "vi";
    try {
      await i18n.changeLanguage("vi");

      const loadingHtml = renderInspector({ material: { state: "loading" } });
      assert.ok(loadingHtml.includes(i18n.t("ragInspector.loading").replace("…", "")));

      const noResultsHtml = renderInspector({ initialSearch: "từ-khóa-không-khớp" });
      assert.ok(noResultsHtml.includes("từ-khóa-không-khớp"));

      const failedHtml = renderInspector({
        material: {
          state: "ready",
          data: {
            ...pdfMaterial,
            processingStatus: "FAILED",
            chunkCount: 0,
            processingError: "Tệp PDF bị hỏng cấu trúc trang",
          },
        },
        chunks: {
          state: "ready",
          data: {
            materialId: "mat-pdf",
            courseId: "course-1",
            processingStatus: "FAILED",
            chunkCount: 0,
            pageCount: null,
            totalTokens: 0,
            embeddingModel: null,
            chunks: [],
          },
        },
      });
      assert.ok(failedHtml.includes(i18n.t("ragInspector.chunks.failedTitle")));
      assert.ok(failedHtml.includes("Tệp PDF bị hỏng cấu trúc trang"));
      assert.ok(failedHtml.includes(i18n.t("ragInspector.others.empty")));

      const rawUpstreamFailedHtml = renderInspector({
        material: {
          state: "ready",
          data: {
            ...pdfMaterial,
            processingStatus: "FAILED",
            chunkCount: 0,
            processingError: 'AI Service error (500): {"detail":"Internal ingestion error"}',
          },
        },
        chunks: {
          state: "ready",
          data: {
            materialId: "mat-pdf",
            courseId: "course-1",
            processingStatus: "FAILED",
            chunkCount: 0,
            pageCount: null,
            totalTokens: 0,
            embeddingModel: null,
            chunks: [],
          },
        },
      });
      assert.ok(!rawUpstreamFailedHtml.includes("AI Service error"));
      assert.ok(!rawUpstreamFailedHtml.includes('{"detail"'));
      assert.ok(rawUpstreamFailedHtml.includes(i18n.t("g2.materials.statusFailed")));

      const errHtml = renderInspector({
        chunks: { state: "error", code: 502, at: new Date("2026-12-06T03:00:00.000Z") },
      });
      assert.ok(errHtml.includes(i18n.t("ragInspector.chunks.errorTitle")));

      // 403 Forbidden renders dedicated states.forbidden copy (never generic network error)
      const forbiddenMatVi = renderInspector({
        material: { state: "error", code: 403, at: new Date("2026-12-06T03:00:00.000Z") },
      });
      assert.ok(forbiddenMatVi.includes(i18n.t("states.forbidden.title")));
      assert.ok(forbiddenMatVi.includes(i18n.t("states.forbidden.description")));

      const forbiddenChunksVi = renderInspector({
        chunks: { state: "error", code: 403, at: new Date("2026-12-06T03:00:00.000Z") },
      });
      assert.ok(forbiddenChunksVi.includes(i18n.t("states.forbidden.title")));

      await i18n.changeLanguage("en");
      const forbiddenMatEn = renderInspector({
        material: { state: "error", code: 403, at: new Date("2026-12-06T03:00:00.000Z") },
      }).replace(/&#x27;/g, "'");
      assert.ok(forbiddenMatEn.includes(i18n.t("states.forbidden.title")));
      assert.ok(forbiddenMatEn.includes(i18n.t("states.forbidden.description")));

      // WCAG AA contrast (>= 4.5:1) uses text-ink-secondary on informational summary hints and page badges
      const contrastHtml = renderInspector();
      assert.ok(
        contrastHtml.includes('text-ink-secondary">Page 1<'),
        "page badge must use WCAG AA text-ink-secondary instead of text-ink-muted",
      );
    } finally {
      await i18n.changeLanguage(origLang);
    }
  });
});
