import { describe, it } from "node:test";
import assert from "node:assert/strict";
import apiClient from "./apiClient";
import { CHALLENGE_SUPPORT_TIMEOUT_MS, challengeSupportService } from "./challengeSupportService";
import i18n from "../lib/i18n";

describe("challengeSupportService", () => {
  it("uses the active VI/EN switch and 90_000ms timeout on each generation request", async () => {
    assert.equal(CHALLENGE_SUPPORT_TIMEOUT_MS, 90_000);
    const originalPost = apiClient.post;
    const originalLocale = i18n.resolvedLanguage ?? i18n.language ?? "vi";
    const requests: unknown[] = [];
    const timeouts: unknown[] = [];
    try {
      apiClient.post = (async (_url, _body, config) => {
        requests.push(config?.headers?.["X-Challenge-Locale"]);
        timeouts.push(config?.timeout);
        return { data: { status: "SUCCESS", data: { id: "s1", messages: [] } } };
      }) as typeof apiClient.post;
      await i18n.changeLanguage("vi");
      await challengeSupportService.createOrGetSession("r1");
      await i18n.changeLanguage("en");
      await challengeSupportService.sendReply("s1", "42");
      assert.deepEqual(requests, ["vi", "en"]);
      assert.deepEqual(timeouts, [90_000, 90_000]);
    } finally {
      apiClient.post = originalPost;
      await i18n.changeLanguage(originalLocale);
    }
  });
  it("createOrGetSession calls POST /challenge-support/sessions with reasoningId", async () => {
    const originalPost = apiClient.post;
    try {
      apiClient.post = (async (url: string, data: any) => {
        assert.equal(url, "/challenge-support/sessions");
        assert.deepEqual(data, { reasoningId: "reasoning-1" });
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "session-1",
              reasoningId: "reasoning-1",
              currentRound: 1,
              isCompleted: false,
              messages: [
                {
                  id: "m-1",
                  sessionId: "session-1",
                  roundNumber: 1,
                  role: "CHALLENGE_SUPPORT",
                  content: "Q1?",
                  createdAt: "2026-11-19T10:00:00Z",
                },
              ],
            },
          },
        };
      }) as any;

      const session = await challengeSupportService.createOrGetSession("reasoning-1");
      assert.equal(session.id, "session-1");
      assert.equal(session.currentRound, 1);
      assert.equal(session.messages[0].content, "Q1?");
    } finally {
      apiClient.post = originalPost;
    }
  });

  it("sendReply calls POST /challenge-support/sessions/:id/replies with reply", async () => {
    const originalPost = apiClient.post;
    try {
      apiClient.post = (async (url: string, data: any) => {
        assert.equal(url, "/challenge-support/sessions/session-1/replies");
        assert.deepEqual(data, { reply: "My student reply" });
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "session-1",
              currentRound: 2,
              isCompleted: true,
              messages: [],
            },
          },
        };
      }) as any;

      const session = await challengeSupportService.sendReply("session-1", "My student reply");
      assert.equal(session.currentRound, 2);
      assert.equal(session.isCompleted, true);
    } finally {
      apiClient.post = originalPost;
    }
  });

  it("getSession calls GET /challenge-support/sessions/:id", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async (url: string) => {
        assert.equal(url, "/challenge-support/sessions/session-1");
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "session-1",
              currentRound: 1,
              isCompleted: false,
              messages: [],
            },
          },
        };
      }) as any;

      const session = await challengeSupportService.getSession("session-1");
      assert.equal(session.id, "session-1");
    } finally {
      apiClient.get = originalGet;
    }
  });

  it("completeSession calls POST /challenge-support/sessions/:id/complete", async () => {
    const originalPost = apiClient.post;
    try {
      apiClient.post = (async (url: string) => {
        assert.equal(url, "/challenge-support/sessions/session-1/complete");
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "session-1",
              currentRound: 1,
              isCompleted: true,
              messages: [],
            },
          },
        };
      }) as any;

      const session = await challengeSupportService.completeSession("session-1");
      assert.equal(session.isCompleted, true);
    } finally {
      apiClient.post = originalPost;
    }
  });

  it("createOrGetSession supports reviewSubmissionId + caseId and rejects invalid XOR locally", async () => {
    const originalPost = apiClient.post;
    try {
      apiClient.post = (async (_url: string, data: any) => {
        assert.deepEqual(data, { reviewSubmissionId: "sub-1", caseId: "case-1" });
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "session-r1",
              reasoningId: null,
              reviewSubmissionId: "sub-1",
              caseId: "case-1",
              learningMode: "REVIEW_STUDY",
              attemptId: null,
              currentRound: 1,
              isCompleted: false,
              contextSummary: {
                promptText: "Problem",
                decisionOrSolutionText: "Solution",
                reasoningText: "Reasoning",
                analysisText: null,
              },
              messages: [],
            },
          },
        };
      }) as any;

      const session = await challengeSupportService.createOrGetSession({
        reviewSubmissionId: "sub-1",
        caseId: "case-1",
      });
      assert.equal(session.learningMode, "REVIEW_STUDY");
      assert.equal(session.caseId, "case-1");

      await assert.rejects(() => challengeSupportService.createOrGetSession({} as any));
      await assert.rejects(() =>
        challengeSupportService.createOrGetSession({ reasoningId: "r-1", reviewSubmissionId: "s-1" } as any),
      );
    } finally {
      apiClient.post = originalPost;
    }
  });
});
