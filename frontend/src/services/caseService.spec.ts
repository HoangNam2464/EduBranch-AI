import { describe, it } from "node:test";
import assert from "node:assert/strict";
import apiClient from "@/services/apiClient";
import { CASE_GENERATION_TIMEOUT_MS, caseService } from "@/services/caseService";

describe("caseService.generateCase (Spec 020 T1/T4/C7)", () => {
  it("uses 90_000ms timeout (> Gateway 65s > AI 45s) and forwards learningMode + Idempotency-Key header", async () => {
    assert.equal(CASE_GENERATION_TIMEOUT_MS, 90_000);

    const originalPost = apiClient.post;
    try {
      let capturedUrl = "";
      let capturedBody: any = null;
      let capturedConfig: any = null;

      apiClient.post = (async (url: string, data: unknown, config?: Record<string, unknown>) => {
        capturedUrl = url;
        capturedBody = data;
        capturedConfig = config;
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "case-rev-020",
              title: "Khủng hoảng thanh khoản ngân hàng",
              description: "Mô tả ngắn",
              course_id: "course-1",
              created_by: "lecturer-1",
              learning_mode: "REVIEW_STUDY",
              context_text: "Bối cảnh học thuật từ tài liệu nguồn.",
              problem_text: "Câu hỏi phân tích mở cho sinh viên.",
              status: "DRAFT",
              root_node_id: null,
              created_at: "2026-12-06T03:00:00.000Z",
              updated_at: "2026-12-06T03:00:00.000Z",
              nodes: [],
            },
          },
        };
      }) as typeof apiClient.post;

      const created = await caseService.generateCase({
        courseId: "course-1",
        learningMode: "REVIEW_STUDY",
        materialIds: ["mat-1", "mat-2"],
        topicHint: "Rủi ro thanh khoản",
        idempotencyKey: "studio-spec020-key-01",
      });

      assert.equal(capturedUrl, "/cases/generate");
      assert.deepEqual(capturedBody, {
        courseId: "course-1",
        learningMode: "REVIEW_STUDY",
        materialIds: ["mat-1", "mat-2"],
        topicHint: "Rủi ro thanh khoản",
        idempotencyKey: "studio-spec020-key-01",
      });
      assert.equal(capturedConfig?.timeout, 90_000);
      assert.equal(capturedConfig?.headers?.["Idempotency-Key"], "studio-spec020-key-01");
      assert.equal(created.id, "case-rev-020");
      assert.equal(created.learningMode, "REVIEW_STUDY");
      assert.equal(created.status, "DRAFT");
      assert.deepEqual(created.nodes, []);
    } finally {
      apiClient.post = originalPost;
    }
  });
});
