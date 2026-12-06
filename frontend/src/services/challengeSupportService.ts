/**
 * EduBranch AI — AI Reasoning / Challenge Support Service
 * Communicates exclusively with the NestJS Backend Gateway (/api/v1/challenge-support/*).
 *
 * Governance:
 *   - Max 2 rounds hard-capped.
 *   - Socratic counter-questions only.
 *   - Never simulates successful answers or grades.
 */

import apiClient from "@/services/apiClient";
import i18n from "@/lib/i18n";
import {
  toChallengeSession,
  type ChallengeSession,
  type ChallengeSessionRow,
} from "./mappers/challengeSupport";

type Envelope<T> = { status: string; data: T };

/**
 * Spec 020 T4 Timeout Hierarchy:
 * AI Service (22s) < Backend Gateway (30s) < Frontend SPA (40s).
 */
export const CHALLENGE_SUPPORT_TIMEOUT_MS = 40_000;

function challengeRequestConfig() {
  const locale = i18n.resolvedLanguage ?? i18n.language;
  return {
    timeout: CHALLENGE_SUPPORT_TIMEOUT_MS,
    ...(locale === "vi" || locale === "en" ? { headers: { "X-Challenge-Locale": locale } } : {}),
  };
}

export type CreateChallengeSessionTarget =
  | string
  | { reasoningId: string; reviewSubmissionId?: never; caseId?: string }
  | { reviewSubmissionId: string; reasoningId?: never; caseId?: string };

export const challengeSupportService = {
  /**
   * Creates or retrieves a Challenge Support session for a reasoning ID (BRANCHING_STUDY)
   * or a reviewSubmissionId (REVIEW_STUDY), preserving string reasoningId compatibility.
   */
  async createOrGetSession(target: CreateChallengeSessionTarget): Promise<ChallengeSession> {
    let payload: { reasoningId?: string; reviewSubmissionId?: string; caseId?: string };
    if (typeof target === "string") {
      if (!target.trim()) {
        throw new Error("Exactly one of reasoningId or reviewSubmissionId is required");
      }
      payload = { reasoningId: target };
    } else {
      const hasReasoning = Boolean(target?.reasoningId?.trim());
      const hasReview = Boolean(target?.reviewSubmissionId?.trim());
      if (hasReasoning === hasReview) {
        throw new Error("Exactly one of reasoningId or reviewSubmissionId is required (XOR)");
      }
      payload = hasReasoning
        ? { reasoningId: target.reasoningId, ...(target.caseId ? { caseId: target.caseId } : {}) }
        : {
            reviewSubmissionId: target.reviewSubmissionId,
            ...(target.caseId ? { caseId: target.caseId } : {}),
          };
    }

    const res = await apiClient.post<Envelope<ChallengeSessionRow>>(
      "/challenge-support/sessions",
      payload,
      challengeRequestConfig(),
    );
    return toChallengeSession(res.data.data);
  },

  /**
   * Submits student reply for Round 1, generates Round 2 counter-question,
   * advances round to 2, and marks session as isCompleted.
   * Throws 409 if session is already completed or at round 2.
   */
  async sendReply(sessionId: string, reply: string): Promise<ChallengeSession> {
    const res = await apiClient.post<Envelope<ChallengeSessionRow>>(
      `/challenge-support/sessions/${sessionId}/replies`,
      { reply },
      challengeRequestConfig(),
    );
    return toChallengeSession(res.data.data);
  },

  /**
   * Fetches an existing session and all message exchanges.
   */
  async getSession(sessionId: string): Promise<ChallengeSession> {
    const res = await apiClient.get<Envelope<ChallengeSessionRow>>(
      `/challenge-support/sessions/${sessionId}`,
    );
    return toChallengeSession(res.data.data);
  },

  /**
   * Concludes the session early if the student skips Round 2.
   */
  async completeSession(sessionId: string): Promise<ChallengeSession> {
    const res = await apiClient.post<Envelope<ChallengeSessionRow>>(
      `/challenge-support/sessions/${sessionId}/complete`,
    );
    return toChallengeSession(res.data.data);
  },
};
