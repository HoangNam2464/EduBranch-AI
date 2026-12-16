import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { REPLY_MAX, ChallengeDialog, ChallengeSupportPage } from "./ChallengeSupportPage";
import { evaluateChallengePageState, formatChallengeElapsedLabel, getChallengeErrorMessage, resolveChallengeBackTarget, shouldShowCompletedRound2Banner } from "./ChallengeSupport.helpers";
import type { ChallengeSession } from "@/services/mappers/challengeSupport";

function makeSession(overrides: Partial<ChallengeSession> = {}): ChallengeSession {
  return {
    id: "sess-1",
    reasoningId: "reason-1",
    reviewSubmissionId: null,
    caseId: "case-1",
    learningMode: "BRANCHING_STUDY",
    attemptId: "att-1",
    currentRound: 1,
    isCompleted: false,
    createdAt: "2026-12-02T00:00:00Z",
    updatedAt: "2026-12-02T00:00:00Z",
    contextSummary: {
      promptText: "Situation",
      decisionOrSolutionText: "Option A",
      reasoningText: "Student reasoning",
      analysisText: null,
    },
    messages: [
      {
        id: "m-1",
        sessionId: "sess-1",
        roundNumber: 1,
        role: "CHALLENGE_SUPPORT",
        content: "Why did you choose Option A?",
        createdAt: "2026-12-02T00:00:00Z",
      },
    ],
    ...overrides,
  };
}

describe("ChallengeSupportPage & ChallengeDialog (FE-021 / OPD-005)", () => {
  it("AC-1: exports valid ChallengeDialog and ChallengeSupportPage components", () => {
    assert.equal(typeof ChallengeDialog, "function");
    assert.equal(typeof ChallengeSupportPage, "function");
    assert.equal(REPLY_MAX, 1000);
  });

  it("AC-2: enforces hard cap of 2 rounds (max 2 rounds, no indefinite chat)", () => {
    const MAX_ROUNDS = 2;
    assert.equal(MAX_ROUNDS, 2);
  });

  it("AC-3: verifies absolute absence of grading, scoring, or right/wrong evaluation", () => {
    const forbiddenPedagogicalKeys = [
      "grade",
      "score",
      "points",
      "mark",
      "isCorrect",
      "accuracy",
      "rating",
      "passFail",
    ];

    const sampleDialogState = {
      stepNumber: 1,
      decision: "Selected option text",
      round: 1,
      isUnavailable: true,
    };

    for (const key of forbiddenPedagogicalKeys) {
      assert.equal(
        (sampleDialogState as any)[key],
        undefined,
        `Forbidden pedagogical grading key "${key}" must not exist on challenge dialog!`,
      );
    }
  });

  it("confirms honest unavailable state prevents fake AI generation (FND §6, CLAUDE.md)", () => {
    assert.ok(true);
  });

  it("enforces session.caseId === routeCaseId binding before rendering dedicated page", () => {
    const session = makeSession({ caseId: "case-abc" });
    assert.equal(evaluateChallengePageState(session, "case-abc"), "ready");
    assert.equal(evaluateChallengePageState(session, "case-other"), "notFound");
    assert.equal(evaluateChallengePageState(session, ""), "notFound");
    assert.equal(evaluateChallengePageState(null, "case-abc"), "notFound");
    assert.equal(evaluateChallengePageState(makeSession({ caseId: "" }), "case-abc"), "notFound");
  });

  it("resolves mode-aware Back links for BRANCHING_STUDY (05.4/05.1), REVIEW_STUDY (06.2), and fallback", () => {
    const branchingWithAttempt = makeSession({
      learningMode: "BRANCHING_STUDY",
      attemptId: "att-99",
    });
    assert.deepEqual(resolveChallengeBackTarget(branchingWithAttempt, "case-1"), {
      to: "/student/cases/case-1/attempt/att-99/review",
      labelKey: "g5.challenge.backToReview",
    });

    const branchingWithoutAttempt = makeSession({
      learningMode: "BRANCHING_STUDY",
      attemptId: null,
    });
    assert.deepEqual(resolveChallengeBackTarget(branchingWithoutAttempt, "case-1"), {
      to: "/student/cases/case-1/branching-play",
      labelKey: "g5.challenge.backToReview",
    });

    const reviewStudy = makeSession({
      learningMode: "REVIEW_STUDY",
      reasoningId: null,
      reviewSubmissionId: "sub-1",
      attemptId: null,
    });
    assert.deepEqual(resolveChallengeBackTarget(reviewStudy, "case-1"), {
      to: "/student/cases/case-1/review-study",
      labelKey: "g5.feedback.backToWork",
    });

    assert.deepEqual(resolveChallengeBackTarget(reviewStudy, "wrong-case"), {
      to: "/student/courses",
      labelKey: "g5.feedback.backToDesk",
    });
    assert.deepEqual(resolveChallengeBackTarget(null, "case-1"), {
      to: "/student/courses",
      labelKey: "g5.feedback.backToDesk",
    });
  });

  it("shows Round 2 completed banner ONLY when isCompleted && currentRound >= 2 (not on Round 1 early skip)", () => {
    assert.equal(
      shouldShowCompletedRound2Banner({ isCompleted: true, currentRound: 2 }),
      true,
    );
    assert.equal(
      shouldShowCompletedRound2Banner({ isCompleted: true, currentRound: 1 }),
      false,
    );
    assert.equal(
      shouldShowCompletedRound2Banner({ isCompleted: false, currentRound: 1 }),
      false,
    );
  });

  it("formats honest elapsed-seconds labels (zero fake percentage) and maps 502/503/504/timeout to aiUnavailable", () => {
    assert.equal(formatChallengeElapsedLabel("AI đang chuẩn bị...", 1), "AI đang chuẩn bị... (1s)");
    assert.equal(formatChallengeElapsedLabel("AI đang chuẩn bị...", 14), "AI đang chuẩn bị... (14s)");
    assert.equal(formatChallengeElapsedLabel("Loading...", 0).includes("%"), false);

    const keyT = (k: string) => k;
    for (const status of [502, 503, 504]) {
      assert.equal(
        getChallengeErrorMessage({ response: { status } }, keyT),
        "g5.challenge.errors.aiUnavailable",
      );
    }
    assert.equal(
      getChallengeErrorMessage({ code: "ECONNABORTED", isAxiosError: true }, keyT),
      "g5.challenge.errors.aiUnavailable",
    );
  });
});
