import apiClient from "@/services/apiClient";
import i18n from "@/lib/i18n";
import {
  toChallengeSession,
  type ChallengeSession,
  type ChallengeSessionRow,
} from "./mappers/challengeSupport";

type Envelope<T> = { status: string; data: T };

export const CHALLENGE_SUPPORT_TIMEOUT_MS = 90_000;

const CHALLENGE_SESSION_MAP_KEY = "edubranch-challenge-sessions";

function readChallengeSessionMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage?.getItem(CHALLENGE_SESSION_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function rememberChallengeSession(targetId: string | null | undefined, sessionId: string | null | undefined): void {
  if (!targetId || !sessionId || typeof window === "undefined") return;
  try {
    const map = readChallengeSessionMap();
    map[targetId] = sessionId;
    window.sessionStorage?.setItem(CHALLENGE_SESSION_MAP_KEY, JSON.stringify(map));
  } catch {
  }
}

export function getRememberedChallengeSessionId(targetId: string | null | undefined): string | null {
  if (!targetId) return null;
  const map = readChallengeSessionMap();
  return typeof map[targetId] === "string" && map[targetId].length > 0 ? map[targetId] : null;
}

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
    const mapped = toChallengeSession(res.data.data);
    rememberChallengeSession(mapped.reasoningId ?? payload.reasoningId, mapped.id);
    rememberChallengeSession(mapped.reviewSubmissionId ?? payload.reviewSubmissionId, mapped.id);
    return mapped;
  },

  async sendReply(sessionId: string, reply: string): Promise<ChallengeSession> {
    const res = await apiClient.post<Envelope<ChallengeSessionRow>>(
      `/challenge-support/sessions/${sessionId}/replies`,
      { reply },
      challengeRequestConfig(),
    );
    return toChallengeSession(res.data.data);
  },

  async getSession(sessionId: string): Promise<ChallengeSession> {
    const res = await apiClient.get<Envelope<ChallengeSessionRow>>(
      `/challenge-support/sessions/${sessionId}`,
    );
    const mapped = toChallengeSession(res.data.data);
    rememberChallengeSession(mapped.reasoningId, mapped.id);
    rememberChallengeSession(mapped.reviewSubmissionId, mapped.id);
    return mapped;
  },

  async completeSession(sessionId: string): Promise<ChallengeSession> {
    const res = await apiClient.post<Envelope<ChallengeSessionRow>>(
      `/challenge-support/sessions/${sessionId}/complete`,
    );
    return toChallengeSession(res.data.data);
  },
};
