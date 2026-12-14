import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AxiosError, AxiosHeaders } from "axios";

const { default: apiClient } = await import("@/services/apiClient");
const { AI_FEEDBACK_SUGGEST_TIMEOUT_MS, lecturerFeedbackService } = await import("@/services/lecturerFeedbackService");

function makeMockAxiosError(status: number): AxiosError {
  const headers = new AxiosHeaders();
  const config = { headers };
  return new AxiosError(
    `Request failed with status code ${status}`,
    "ERR_BAD_REQUEST",
    config,
    {},
    {
      status,
      statusText: String(status),
      headers: {},
      config,
      data: { message: `Server error ${status}` },
    },
  );
}

describe("lecturerFeedbackService (FE-019 / PR #68 Contract 002 Alignment)", () => {
  it("getQueueSubmissions calls GET /lecturer-feedback/submissions with params and parses data.items", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async (url: string, config?: any) => {
        assert.equal(url, "/lecturer-feedback/submissions");
        assert.deepEqual(config?.params, { courseId: "c-1", caseId: "case-1" });
        return {
          data: {
            status: "SUCCESS",
            data: {
              items: [
                {
                  targetType: "BRANCHING_STUDY",
                  targetId: "att-1",
                  studentId: "s-1",
                  studentName: "Nguyen Van A",
                  courseId: "c-1",
                  courseName: "Corporate Law",
                  caseId: "case-1",
                  caseTitle: "Breach of Contract Dilemma",
                  feedbackStatus: "PENDING",
                  existingFeedback: null,
                  submittedAt: "2026-11-20T10:00:00Z",
                  steps: [
                    {
                      nodeId: "node-1",
                      situation: "Contract breach discovered",
                      selectedOptionText: "Issue formal warning",
                      reasoningText: "Preserves client relationship while establishing boundaries",
                    },
                  ],
                },
              ],
            },
          },
        };
      }) as any;

      const items = await lecturerFeedbackService.getQueueSubmissions({
        courseId: "c-1",
        caseId: "case-1",
      });

      assert.equal(items.length, 1);
      assert.equal(items[0].targetId, "att-1");
      assert.equal(items[0].targetType, "BRANCHING_STUDY");
      assert.equal(items[0].studentName, "Nguyen Van A");
      assert.equal(items[0].steps?.[0].selectedOptionText, "Issue formal warning");
    } finally {
      apiClient.get = originalGet;
    }
  });

  it("getQueueSubmissions throws error when data.items is missing or not an array (Fix 1)", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async () => {
        return {
          data: {
            status: "SUCCESS",
            data: { invalidField: [] },
          },
        };
      }) as any;

      await assert.rejects(
        async () => {
          await lecturerFeedbackService.getQueueSubmissions();
        },
        /Invalid response format: expected items array/,
      );
    } finally {
      apiClient.get = originalGet;
    }
  });

  it("getQueueSubmissions returns empty array when data.items is an empty array", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async () => {
        return {
          data: {
            status: "SUCCESS",
            data: { items: [] },
          },
        };
      }) as any;

      const items = await lecturerFeedbackService.getQueueSubmissions();
      assert.deepEqual(items, []);
    } finally {
      apiClient.get = originalGet;
    }
  });

  it("getQueueSubmissions rethrows error on 404 (does NOT swallow into empty array)", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async () => {
        throw makeMockAxiosError(404);
      }) as any;

      await assert.rejects(
        async () => {
          await lecturerFeedbackService.getQueueSubmissions();
        },
        (err: any) => {
          assert.equal(err.response?.status, 404);
          return true;
        },
      );
    } finally {
      apiClient.get = originalGet;
    }
  });

  it("getQueueSubmissions rethrows error on 501 (does NOT swallow into empty array)", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async () => {
        throw makeMockAxiosError(501);
      }) as any;

      await assert.rejects(
        async () => {
          await lecturerFeedbackService.getQueueSubmissions();
        },
        (err: any) => {
          assert.equal(err.response?.status, 501);
          return true;
        },
      );
    } finally {
      apiClient.get = originalGet;
    }
  });

  it("getQueueSubmissions rethrows error on 500", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async () => {
        throw makeMockAxiosError(500);
      }) as any;

      await assert.rejects(async () => {
        await lecturerFeedbackService.getQueueSubmissions();
      });
    } finally {
      apiClient.get = originalGet;
    }
  });

  it("submitFeedback calls POST /lecturer-feedback and returns LecturerFeedbackDto", async () => {
    const originalPost = apiClient.post;
    try {
      apiClient.post = (async (url: string, data: any) => {
        assert.equal(url, "/lecturer-feedback");
        assert.deepEqual(data, {
          reviewSubmissionId: "sub-123",
          feedbackText: "Very thoughtful analysis and trade-off considerations.",
        });
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "fb-123",
              lecturerId: "lec-1",
              branchingAttemptId: null,
              reviewSubmissionId: "sub-123",
              feedbackText: "Very thoughtful analysis and trade-off considerations.",
              createdAt: "2026-11-20T11:00:00Z",
              updatedAt: "2026-11-20T11:00:00Z",
            },
          },
        };
      }) as any;

      const res = await lecturerFeedbackService.submitFeedback({
        reviewSubmissionId: "sub-123",
        feedbackText: "Very thoughtful analysis and trade-off considerations.",
      });

      assert.equal(res.id, "fb-123");
      assert.equal(res.reviewSubmissionId, "sub-123");
      assert.equal(res.branchingAttemptId, null);
      assert.equal(res.feedbackText, "Very thoughtful analysis and trade-off considerations.");
      assert.equal(res.createdAt, "2026-11-20T11:00:00Z");
      assert.equal(res.updatedAt, "2026-11-20T11:00:00Z");
    } finally {
      apiClient.post = originalPost;
    }
  });

  it("suggestFeedback calls POST /lecturer-feedback/suggest with 90000ms timeout and returns suggestedText (Spec 024 / C8)", async () => {
    const originalPost = apiClient.post;
    try {
      apiClient.post = (async (url: string, data: any, config?: any) => {
        assert.equal(url, "/lecturer-feedback/suggest");
        assert.equal(config?.timeout, AI_FEEDBACK_SUGGEST_TIMEOUT_MS);
        assert.equal(AI_FEEDBACK_SUGGEST_TIMEOUT_MS, 90_000);
        assert.deepEqual(data, {
          reviewSubmissionId: "sub-123",
          locale: "vi",
        });
        return {
          data: {
            status: "SUCCESS",
            data: {
              suggestedText: "  Nhận xét nháp chuyên môn định tính cho bài làm của sinh viên.  ",
              model: "gemini-3.5-flash",
            },
          },
        };
      }) as any;

      const draft = await lecturerFeedbackService.suggestFeedback({
        reviewSubmissionId: "sub-123",
        locale: "vi",
      });
      assert.deepEqual(draft, {
        suggestedText: "Nhận xét nháp chuyên môn định tính cho bài làm của sinh viên.",
        model: "gemini-3.5-flash",
      });
    } finally {
      apiClient.post = originalPost;
    }
  });

  it("suggestFeedback propagates 504/422 errors without swallowing", async () => {
    const originalPost = apiClient.post;
    try {
      apiClient.post = (async () => {
        throw makeMockAxiosError(504);
      }) as any;
      await assert.rejects(
        () => lecturerFeedbackService.suggestFeedback({ branchingAttemptId: "att-1" }),
        (err: any) => err.response?.status === 504,
      );
    } finally {
      apiClient.post = originalPost;
    }
  });

  it("getSubmissionDetail calls GET /review-study/submissions/:id and maps camelCase fields for inline Master-Detail workspace", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async (url: string) => {
        assert.equal(url, "/review-study/submissions/sub-99");
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "sub-99",
              case_id: "case-1",
              student_id: "stu-1",
              student_analysis: "Phân tích tình huống",
              proposed_solution: "Giải pháp đề xuất",
              reasoning_text: "Lập luận căn cứ",
              reflection_text: "Phản tư sau bài làm",
              submission_status: "SUBMITTED",
              submitted_at: "2026-11-22T10:00:00Z",
            },
          },
        };
      }) as any;

      const detail = await lecturerFeedbackService.getSubmissionDetail("sub-99");
      assert.equal(detail.id, "sub-99");
      assert.equal(detail.studentAnalysis, "Phân tích tình huống");
      assert.equal(detail.proposedSolution, "Giải pháp đề xuất");
      assert.equal(detail.reasoningText, "Lập luận căn cứ");
      assert.equal(detail.reflectionText, "Phản tư sau bài làm");
    } finally {
      apiClient.get = originalGet;
    }
  });
});
