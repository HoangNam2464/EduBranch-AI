import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AxiosError } from "axios";
import apiClient from "@/services/apiClient";
import { CASE_GENERATION_TIMEOUT_MS, caseService } from "@/services/caseService";

describe("caseService.generateCase (Spec 020 T1/T4/C7)", () => {
  it("reads the original result after a 524 without another AI request", async () => {
    const post = apiClient.post;
    const get = apiClient.get;
    let posts = 0;
    const reads: string[] = [];
    try {
      apiClient.post = async () => {
        posts++;
        throw new AxiosError("edge", undefined, undefined, undefined, { status: 524 } as never);
      };
      apiClient.get = (async (url: string, config?: { headers?: Record<string, string> }) => {
        reads.push(url);
        if (url.endsWith("/status")) {
          assert.equal(config?.headers?.["Idempotency-Key"], "studio-test");
          return { data: { data: { status: "COMPLETED", caseId: "original" } } };
        }
        return { data: { data: { id: "original", nodes: [] } } };
      }) as typeof apiClient.get;
      const detail = await caseService.generateCase({
        courseId: "course", learningMode: "BRANCHING_STUDY", materialIds: ["mat"], idempotencyKey: "studio-test",
      });
      assert.equal(detail.id, "original");
      assert.equal(posts, 1);
      assert.deepEqual(reads, ["/cases/generation/status", "/cases/original"]);
    } finally {
      apiClient.post = post;
      apiClient.get = get;
    }
  });

  it("waits beyond the 270s gateway budget and forwards learningMode + Idempotency-Key header", async () => {
    assert.equal(CASE_GENERATION_TIMEOUT_MS, 285_000);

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
      assert.equal(capturedConfig?.timeout, 285_000);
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

describe("caseService versioning endpoints (Spec 023 D1–D4)", () => {
  it("createNewVersion posts to /cases/:id/versions and maps cloned CaseDetail", async () => {
    const originalPost = apiClient.post;
    try {
      let capturedUrl = "";
      apiClient.post = (async (url: string) => {
        capturedUrl = url;
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "case-v2",
              case_group_id: "case-v1",
              parent_case_id: "case-v1",
              version: 2,
              title: "Case v2",
              description: "Cloned",
              course_id: "course-1",
              created_by: "lecturer-1",
              learning_mode: "BRANCHING_STUDY",
              status: "DRAFT",
              has_student_activity: false,
              root_node_id: "node-v2-root",
              created_at: "2026-12-06T10:00:00.000Z",
              updated_at: "2026-12-06T10:00:00.000Z",
              nodes: [],
            },
          },
        };
      }) as typeof apiClient.post;

      const cloned = await caseService.createNewVersion("case-v1");
      assert.equal(capturedUrl, "/cases/case-v1/versions");
      assert.equal(cloned.id, "case-v2");
      assert.equal(cloned.caseGroupId, "case-v1");
      assert.equal(cloned.parentCaseId, "case-v1");
      assert.equal(cloned.version, 2);
      assert.equal(cloned.status, "DRAFT");
    } finally {
      apiClient.post = originalPost;
    }
  });

  it("getCaseVersions fetches /cases/:id/versions and maps CaseVersionSummary[]", async () => {
    const originalGet = apiClient.get;
    try {
      let capturedUrl = "";
      apiClient.get = (async (url: string) => {
        capturedUrl = url;
        return {
          data: {
            status: "SUCCESS",
            data: [
              {
                id: "case-v2",
                case_group_id: "case-v1",
                parent_case_id: "case-v1",
                course_id: "course-1",
                title: "Case v2",
                learning_mode: "BRANCHING_STUDY",
                status: "PUBLISHED",
                version: 2,
                attempt_count: 1,
                submission_count: 0,
                has_student_activity: true,
                is_latest_published: true,
                created_at: "2026-12-06T11:00:00.000Z",
                updated_at: "2026-12-06T11:00:00.000Z",
              },
            ],
          },
        };
      }) as typeof apiClient.get;

      const list = await caseService.getCaseVersions("case-v1");
      assert.equal(capturedUrl, "/cases/case-v1/versions");
      assert.equal(list.length, 1);
      assert.equal(list[0].version, 2);
      assert.equal(list[0].isLatestPublished, true);
      assert.equal(list[0].attemptCount, 1);
    } finally {
      apiClient.get = originalGet;
    }
  });
});
