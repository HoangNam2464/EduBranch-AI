import { PATHS, buildPath } from "@/routes/paths";
import type { ChallengeSession } from "@/services/mappers/challengeSupport";

/** Formats an honest elapsed-seconds status label (`1s, 2s...`, zero fake percentage bar). */
export function formatChallengeElapsedLabel(baseLabel: string, elapsedSeconds: number): string {
  const secs = Math.max(1, Math.floor(elapsedSeconds));
  return `${baseLabel} (${secs}s)`;
}

/** Maps API error status/code to localized user-friendly message. */
export function getChallengeErrorMessage(err: any, t: (key: string) => string): string {
  const status = err?.response?.status;
  const code = err?.response?.data?.code;
  const axiosCode = err?.code;

  if (status === 409 || code === "MAX_ROUNDS_REACHED") {
    return t("g5.challenge.errors.maxRoundsReached");
  }
  if (
    status === 502 ||
    status === 503 ||
    status === 504 ||
    code === "AI_SERVICE_UNAVAILABLE" ||
    axiosCode === "ECONNABORTED" ||
    (Boolean(err?.isAxiosError) && !err?.response)
  ) {
    return t("g5.challenge.errors.aiUnavailable");
  }
  if (status === 403) {
    return t("g5.challenge.errors.forbidden");
  }
  if (status === 404) {
    return t("g5.challenge.errors.notFound");
  }
  return t("g5.challenge.errors.generic");
}

/** Verifies that the fetched challenge session belongs to the active URL caseId before rendering. */
export function evaluateChallengePageState(
  session: ChallengeSession | null,
  routeCaseId: string,
): "ready" | "notFound" {
  if (!session || !routeCaseId || !session.caseId) {
    return "notFound";
  }
  return session.caseId === routeCaseId ? "ready" : "notFound";
}

/** Resolves mode-aware return destination and L10N-B button label. */
export function resolveChallengeBackTarget(
  session: ChallengeSession | null,
  routeCaseId: string,
): { to: string; labelKey: string } {
  if (!session || evaluateChallengePageState(session, routeCaseId) !== "ready") {
    return {
      to: PATHS.STUDENT.COURSES,
      labelKey: "g5.feedback.backToDesk",
    };
  }
  if (session.learningMode === "REVIEW_STUDY") {
    return {
      to: buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId: routeCaseId }),
      labelKey: "g5.feedback.backToWork",
    };
  }
  return {
    to: session.attemptId
      ? buildPath(PATHS.STUDENT.BRANCHING_REVIEW, { caseId: routeCaseId, attemptId: session.attemptId })
      : buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: routeCaseId }),
    labelKey: "g5.challenge.backToReview",
  };
}

/** Round 2 completion banner/footer must appear ONLY when currentRound >= 2 (not on Round 1 skip). */
export function shouldShowCompletedRound2Banner(
  session: Pick<ChallengeSession, "isCompleted" | "currentRound">,
): boolean {
  return Boolean(session.isCompleted && session.currentRound >= 2);
}
