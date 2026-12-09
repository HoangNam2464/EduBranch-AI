/**
 * EduBranch AI — AI Reasoning / Challenge Support (Dedicated Challenge Page).
 *
 * NON-NEGOTIABLE (feature-challenge-support.md, FND §6.1): Socratic counter-questions only,
 * 1–2 rounds hard cap, the AI never grades, scores or judges correctness.
 *
 * Gateway Integration:
 *   - Supports both BRANCHING_STUDY (reasoningId) and REVIEW_STUDY (reviewSubmissionId).
 *   - Round 1: displays AI counter-question, allows 1 student reply (up to 1000 chars) or Skip.
 *   - Round 2: sends reply via POST /api/v1/challenge-support/sessions/:id/replies,
 *     displays Round 1 exchange and final Round 2 counter-question with completed banner.
 *   - Early complete (Skip): marks session completed cleanly without fake Round 2 banner.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, CircleAlert, Loader2, MessageSquare, X } from "lucide-react";
import { AiOriginBadge, Button, Dialog, Field, StatusPill, cx, FOCUS_RING } from "@/components/ds";
import { ErrorState } from "@/components/feedback";
import { useShellNavContext, useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { ActionBar, Card, CardTitle } from "@/pages/branching/components/parts";
import { BarButton } from "@/pages/branching/ReflectionPage";
import { PATHS, buildPath } from "@/routes/paths";
import { challengeSupportService } from "@/services/challengeSupportService";
import type { ChallengeSession } from "@/services/mappers/challengeSupport";

/** Maximum length of a student's challenge reply in Figma 05.5 ("0 / 1000 ký tự"). */
export const REPLY_MAX = 1000;

export interface ChallengeDialogProps {
  open: boolean;
  onClose: () => void;
  stepNumber?: number;
  decision?: string;
  reasoningId?: string;
  reasoning?: string;
  reviewSubmissionId?: string;
  caseId?: string;
  caseContext?: string;
  existingSessionId?: string | null;
}

/** Formats an honest elapsed-seconds status label (`1s, 2s...`, zero fake percentage bar). */
export function formatChallengeElapsedLabel(baseLabel: string, elapsedSeconds: number): string {
  const secs = Math.max(1, Math.floor(elapsedSeconds));
  return `${baseLabel} (${secs}s)`;
}

function useElapsedSeconds(active: boolean): number {
  const [elapsed, setElapsed] = useState(1);
  useEffect(() => {
    if (!active) {
      setElapsed(1);
      return;
    }
    setElapsed(1);
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return elapsed;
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

export function ChallengeDialog({
  open,
  onClose,
  stepNumber = 1,
  decision = "",
  reasoningId,
  reasoning = "",
  reviewSubmissionId,
  caseId,
  caseContext,
  existingSessionId = null,
}: ChallengeDialogProps) {
  const { t } = useTranslation();
  const [session, setSession] = useState<ChallengeSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const dialogElapsed = useElapsedSeconds(loading || sending);
  const seqRef = useRef(0);

  const hasTarget = Boolean(
    reasoningId?.trim() || reviewSubmissionId?.trim() || existingSessionId?.trim(),
  );
  const isReviewMode = Boolean(reviewSubmissionId) || session?.learningMode === "REVIEW_STUDY";

  const loadSession = useCallback(async () => {
    const trimmedExisting = existingSessionId?.trim() || "";
    const trimmedReview = reviewSubmissionId?.trim() || "";
    const trimmedReasoning = reasoningId?.trim() || "";
    if (!trimmedExisting && !trimmedReview && !trimmedReasoning) return;

    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      let data: ChallengeSession;
      if (trimmedExisting) {
        try {
          data = await challengeSupportService.getSession(trimmedExisting);
        } catch (getErr: any) {
          if (getErr?.response?.status === 404 && (trimmedReview || trimmedReasoning)) {
            data = trimmedReview
              ? await challengeSupportService.createOrGetSession({
                  reviewSubmissionId: trimmedReview,
                  ...(caseId ? { caseId } : {}),
                })
              : await challengeSupportService.createOrGetSession(
                  caseId ? { reasoningId: trimmedReasoning, caseId } : trimmedReasoning,
                );
          } else {
            throw getErr;
          }
        }
      } else if (trimmedReview) {
        data = await challengeSupportService.createOrGetSession({
          reviewSubmissionId: trimmedReview,
          ...(caseId ? { caseId } : {}),
        });
      } else {
        data = await challengeSupportService.createOrGetSession(
          caseId ? { reasoningId: trimmedReasoning, caseId } : trimmedReasoning,
        );
      }
      if (seqRef.current !== seq) return;
      setSession(data);
    } catch (err: any) {
      if (seqRef.current !== seq) return;
      setError(getChallengeErrorMessage(err, t));
    } finally {
      if (seqRef.current === seq) {
        setLoading(false);
      }
    }
  }, [caseId, existingSessionId, reasoningId, reviewSubmissionId, t]);

  useEffect(() => {
    if (open && hasTarget) {
      void loadSession();
    } else if (!open) {
      seqRef.current += 1;
      setSession(null);
      setLoading(false);
      setSending(false);
      setCompleting(false);
      setError(null);
      setReplyText("");
    }
  }, [open, hasTarget, loadSession]);

  const handleSendReply = async () => {
    if (!session || !replyText.trim() || sending || completing) return;
    const seq = ++seqRef.current;
    setSending(true);
    setError(null);
    try {
      const updated = await challengeSupportService.sendReply(
        session.id,
        replyText.trim(),
      );
      if (seqRef.current !== seq) return;
      setSession(updated);
      setReplyText("");
    } catch (err: any) {
      if (seqRef.current !== seq) return;
      const status = err?.response?.status;
      const code = err?.response?.data?.code;
      if (status === 409 || code === "MAX_ROUNDS_REACHED") {
        try {
          const reloaded = await challengeSupportService.getSession(session.id);
          if (seqRef.current === seq) {
            setSession(reloaded);
          }
        } catch {
          if (seqRef.current === seq) {
            setSession((prev) =>
              prev ? { ...prev, isCompleted: true, currentRound: 2 } : null,
            );
          }
        }
      }
      setError(getChallengeErrorMessage(err, t));
    } finally {
      if (seqRef.current === seq) {
        setSending(false);
      }
    }
  };

  const handleSkipEarly = async () => {
    if (!session || sending || completing) {
      onClose();
      return;
    }
    const seq = ++seqRef.current;
    setCompleting(true);
    setError(null);
    try {
      const updated = await challengeSupportService.completeSession(session.id);
      if (seqRef.current !== seq) return;
      setSession(updated);
      onClose();
    } catch {
      if (seqRef.current === seq) {
        onClose();
      }
    } finally {
      if (seqRef.current === seq) {
        setCompleting(false);
      }
    }
  };

  const q1 = session?.messages.find(
    (m) => m.roundNumber === 1 && m.role === "CHALLENGE_SUPPORT",
  );
  const a1 = session?.messages.find(
    (m) => m.roundNumber === 1 && m.role === "STUDENT",
  );
  const q2 = session?.messages.find(
    (m) => m.roundNumber === 2 && m.role === "CHALLENGE_SUPPORT",
  );

  const isCompleted = Boolean(
    session && (session.isCompleted || session.currentRound >= 2 || (a1 && q2)),
  );
  const showRound2Completed = session
    ? shouldShowCompletedRound2Banner({
        isCompleted,
        currentRound: session.currentRound,
      })
    : false;
  const backLabelKey = isReviewMode ? "g5.feedback.backToWork" : "g5.challenge.backToReview";

  const resolvedPrompt = caseContext?.trim() || session?.contextSummary?.promptText || "";
  const resolvedDecision = decision.trim() || session?.contextSummary?.decisionOrSolutionText || "";
  const resolvedReasoning = reasoning.trim() || session?.contextSummary?.reasoningText || "";

  const renderActions = () => {
    if (loading) {
      return (
        <div className="flex justify-end">
          <Button variant="secondary" size="md" onClick={onClose}>
            {t("g5.common.close")}
          </Button>
        </div>
      );
    }

    if (error && !session) {
      return (
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="md" onClick={onClose}>
            {t("g5.common.close")}
          </Button>
          <Button size="md" onClick={() => void loadSession()}>
            {t("g5.challenge.retry")}
          </Button>
        </div>
      );
    }

    if (isCompleted) {
      return (
        <div className="flex w-full items-center justify-between gap-3">
          {showRound2Completed ? (
            <span className="text-[12px] leading-4 text-ink-secondary">
              {t("g5.challenge.completedFooter")}
            </span>
          ) : (
            <span />
          )}
          <Button size="md" onClick={onClose}>
            {t(backLabelKey)}
          </Button>
        </div>
      );
    }

    return (
      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          size="md"
          onClick={() => void handleSkipEarly()}
          disabled={sending || completing}
        >
          {t("g5.challenge.skip")}
        </Button>
        <Button
          size="md"
          onClick={() => void handleSendReply()}
          disabled={!replyText.trim() || sending || completing}
        >
          {sending ? (
            <span className="flex items-center gap-1.5 tabular-nums">
              <Loader2 className="animate-spin" size={16} />
              {formatChallengeElapsedLabel(t("g5.challenge.sending"), dialogElapsed)}
            </span>
          ) : (
            t("g5.challenge.send", { round: 1 })
          )}
        </Button>
      </div>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={640}
      title={t("g5.challenge.title")}
      description={
        showRound2Completed
          ? isReviewMode
            ? t("g5.challenge.completedBanner")
            : t("g5.challenge.completedSubtitle", { n: stepNumber })
          : t("g5.challenge.description")
      }
      actions={renderActions()}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t("g5.common.close")}
        className={cx(
          "absolute top-6 right-6 flex size-5 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary",
          FOCUS_RING,
        )}
      >
        <X aria-hidden="true" size={20} absoluteStrokeWidth strokeWidth={1.33} />
      </button>

      <div className="flex max-h-[68vh] flex-col gap-3 overflow-y-auto pt-3 pr-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="info" size="xs">
              {showRound2Completed
                ? t("g5.challenge.roundCompleted")
                : t("g5.challenge.roundIndicator", {
                    round: Math.max(1, session?.currentRound ?? 1),
                  })}
            </StatusPill>
            <StatusPill tone="neutral" size="xs">
              {t(isReviewMode ? "g5.common.modeReview" : "g5.common.modeBranching")}
            </StatusPill>
            <StatusPill tone="neutral" size="xs">
              {t("g5.common.notGraded")}
            </StatusPill>
          </div>
          {!isCompleted && (
            <AiOriginBadge type="assisted">{t("g5.common.aiAssisted")}</AiOriginBadge>
          )}
        </div>

        {/* Context Block: Branching Decision or Review Study Submission Summary */}
        {isReviewMode ? (
          <div className="flex max-h-44 flex-col gap-2 overflow-y-auto rounded-eb-lg bg-canvas px-4 py-3.5">
            {resolvedPrompt && (
              <div className="flex flex-col gap-0.5">
                <span className="text-[12px] leading-4 font-medium text-link">
                  {t("g5.reviewStudy.problem")}
                </span>
                <p className="line-clamp-3 text-[13.5px] leading-5 whitespace-pre-line text-ink">
                  {resolvedPrompt}
                </p>
              </div>
            )}
            {resolvedDecision && (
              <div className="flex flex-col gap-0.5 border-t border-line-soft pt-2">
                <span className="text-[12px] leading-4 font-medium text-ink-secondary">
                  {t("g5.reviewStudy.submittedSolutionTitle")}
                </span>
                <p className="line-clamp-3 text-[13.5px] leading-5 whitespace-pre-line text-ink">
                  {resolvedDecision}
                </p>
              </div>
            )}
            {resolvedReasoning && (
              <div className="flex flex-col gap-0.5 border-t border-line-soft pt-2">
                <span className="text-[12px] leading-4 font-medium text-ink-secondary">
                  {t("g5.reviewStudy.submittedReasoningTitle")}
                </span>
                <p className="line-clamp-3 text-[13px] leading-5 whitespace-pre-line text-ink-secondary">
                  {resolvedReasoning}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 rounded-eb-lg bg-canvas px-4 py-3.5">
            <span className="text-[12px] leading-4 font-medium text-ink-secondary">
              {t("g5.challenge.decisionAt", { n: stepNumber })}
            </span>
            <p className="text-[14px] leading-5 text-ink">{resolvedDecision}</p>
            {resolvedReasoning && (
              <p className="mt-1 border-t border-line/50 pt-2 text-[13px] leading-5 whitespace-pre-line text-ink-secondary">
                {resolvedReasoning}
              </p>
            )}
          </div>
        )}

        {/* Loading state (instant open with honest elapsed-seconds counter) */}
        {loading && (
          <div
            role="status"
            className="flex flex-col items-center justify-center gap-2 rounded-eb-lg bg-canvas py-8 text-ink-secondary"
          >
            <Loader2 className="animate-spin text-link" size={28} />
            <span className="text-[14px] leading-5 font-medium tabular-nums">
              {formatChallengeElapsedLabel(t("g5.challenge.generating"), dialogElapsed)}
            </span>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-eb-lg border border-error-border bg-error-bg px-4 py-3.5"
          >
            <span className="flex items-center gap-1.5 text-[12px] leading-4 font-medium text-error-text">
              <CircleAlert aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={1.5} />
              {t("g5.challenge.errorTitle")}
            </span>
            <p className="text-[14px] leading-5 text-ink">{error}</p>
            <p className="text-[12px] leading-4 text-ink-secondary">{t("g5.review.challengeNote")}</p>
            {session && !isCompleted && (
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="secondary" onClick={onClose}>
                  {t(backLabelKey)}
                </Button>
                <Button size="sm" onClick={() => void handleSendReply()} disabled={sending || !replyText.trim()}>
                  {t("g5.challenge.retry")}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Missing target error */}
        {!hasTarget && !loading && !error && (
          <div
            role="alert"
            className="flex flex-col gap-1.5 rounded-eb-lg bg-error-bg px-4 py-3.5"
          >
            <span className="flex items-center gap-1.5 text-[12px] leading-4 font-medium text-error-text">
              <CircleAlert aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={1.5} />
              {t("g5.challenge.unavailableTitle")}
            </span>
            <p className="text-[14px] leading-5 text-ink">
              {t("g5.challenge.unavailableBody")}
            </p>
          </div>
        )}

        {/* Active Flow: Round 1 */}
        {session && !isCompleted && !loading && (
          <>
            {q1 && (
              <div className="flex flex-col gap-1.5 rounded-eb-lg bg-selected px-4 py-3.5">
                <span className="text-[12px] leading-4 font-medium text-link">
                  {t("g5.challenge.counterQuestionLabel")}
                </span>
                <p className="text-[14.5px] leading-6 whitespace-pre-wrap text-ink">
                  {q1.content}
                </p>
              </div>
            )}

            <Field
              multiline
              label={t("g5.challenge.replyLabel")}
              placeholder={!isReviewMode ? t("g5.challenge.replyPlaceholder") : undefined}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              helper={t("g5.common.charCount", {
                count: replyText.length,
                max: REPLY_MAX,
              })}
              maxLength={REPLY_MAX}
              disabled={sending || completing}
            />
          </>
        )}

        {/* Completed Flow: Round 1/2 Transcript */}
        {session && isCompleted && !loading && (
          <div className="flex flex-col gap-3">
            {showRound2Completed && (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-eb-lg border border-success/30 bg-success-bg px-3.5 py-2.5 text-success-text"
              >
                <CheckCircle2 aria-hidden="true" size={18} className="shrink-0 text-success" />
                <span className="text-[13.5px] leading-5 font-medium">
                  {t("g5.challenge.completedBanner")}
                </span>
              </div>
            )}

            {q1 && (
              <div className="flex flex-col gap-1.5 rounded-eb-lg bg-selected px-4 py-3.5">
                <span className="text-[12px] leading-4 font-medium text-link">
                  {t("g5.challenge.r1Question")}
                </span>
                <p className="text-[14.5px] leading-6 whitespace-pre-wrap text-ink">
                  {q1.content}
                </p>
              </div>
            )}

            {a1 && (
              <div className="flex flex-col gap-1.5 rounded-eb-lg bg-canvas px-4 py-3.5">
                <span className="text-[12px] leading-4 font-medium text-ink-secondary">
                  {t("g5.challenge.r1Answer")}
                </span>
                <p className="text-[14.5px] leading-6 whitespace-pre-line text-ink">
                  {a1.content}
                </p>
              </div>
            )}

            {q2 && (
              <div className="flex flex-col gap-1.5 rounded-eb-lg bg-selected px-4 py-3.5">
                <span className="text-[12px] leading-4 font-medium text-link">
                  {t("g5.challenge.r2Question")}
                </span>
                <p className="text-[14.5px] leading-6 whitespace-pre-wrap text-ink">
                  {q2.content}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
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

/** Standalone route PATHS.STUDENT.CHALLENGE — Dedicated Challenge Page */
export function ChallengeSupportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { caseId = "", sessionId = "" } = useParams();
  const [session, setSession] = useState<ChallengeSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; retryable: boolean } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [completing, setCompleting] = useState(false);
  const loadingElapsed = useElapsedSeconds(loading);
  const sendingElapsed = useElapsedSeconds(sending);

  const activeRouteKey = `${caseId}::${sessionId}`;
  const activeRouteKeyRef = useRef(activeRouteKey);
  activeRouteKeyRef.current = activeRouteKey;
  const requestSeqRef = useRef(0);

  const loadSession = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    const expectedKey = activeRouteKeyRef.current;

    if (!sessionId || !caseId) {
      setSession(null);
      setLoading(false);
      setLoadError({ message: t("g5.challenge.unavailableBody"), retryable: false });
      return;
    }

    setLoading(true);
    setSession(null);
    setLoadError(null);
    setActionError(null);

    try {
      const data = await challengeSupportService.getSession(sessionId);
      if (requestSeqRef.current !== seq || activeRouteKeyRef.current !== expectedKey) {
        return;
      }
      if (evaluateChallengePageState(data, caseId) !== "ready") {
        setSession(null);
        setLoadError({ message: t("g5.challenge.errors.notFound"), retryable: false });
        return;
      }
      setSession(data);
    } catch (err: any) {
      if (requestSeqRef.current !== seq || activeRouteKeyRef.current !== expectedKey) {
        return;
      }
      const status = err?.response?.status;
      setSession(null);
      setLoadError({
        message: getChallengeErrorMessage(err, t),
        retryable: status !== 403 && status !== 404,
      });
    } finally {
      if (requestSeqRef.current === seq && activeRouteKeyRef.current === expectedKey) {
        setLoading(false);
      }
    }
  }, [caseId, sessionId, t]);

  useEffect(() => {
    setSession(null);
    setLoadError(null);
    setActionError(null);
    setReplyText("");
    setSending(false);
    setCompleting(false);
    void loadSession();
  }, [loadSession]);

  const validSession =
    session && evaluateChallengePageState(session, caseId) === "ready" ? session : null;

  useShellTitle(t("g5.challenge.title"));
  useShellNavContext(
    validSession
      ? {
          challengeLearningMode: validSession.learningMode,
          attemptId: validSession.attemptId ?? null,
          reviewSubmissionId: validSession.reviewSubmissionId ?? null,
        }
      : {},
  );

  const handleSendReply = async () => {
    if (!validSession || !replyText.trim() || sending || completing) return;
    const seq = ++requestSeqRef.current;
    const expectedKey = activeRouteKeyRef.current;
    setSending(true);
    setActionError(null);

    try {
      const updated = await challengeSupportService.sendReply(
        validSession.id,
        replyText.trim(),
      );
      if (requestSeqRef.current !== seq || activeRouteKeyRef.current !== expectedKey) return;
      if (evaluateChallengePageState(updated, caseId) !== "ready") {
        setSession(null);
        setLoadError({ message: t("g5.challenge.errors.notFound"), retryable: false });
        return;
      }
      setSession(updated);
      setReplyText("");
    } catch (err: any) {
      if (requestSeqRef.current !== seq || activeRouteKeyRef.current !== expectedKey) return;
      const status = err?.response?.status;
      const code = err?.response?.data?.code;
      if (status === 409 || code === "MAX_ROUNDS_REACHED") {
        try {
          const reloaded = await challengeSupportService.getSession(validSession.id);
          if (
            requestSeqRef.current === seq &&
            activeRouteKeyRef.current === expectedKey &&
            evaluateChallengePageState(reloaded, caseId) === "ready"
          ) {
            setSession(reloaded);
          }
        } catch {
          // Keep current session snapshot; display error banner below
        }
      }
      setActionError(getChallengeErrorMessage(err, t));
    } finally {
      if (requestSeqRef.current === seq && activeRouteKeyRef.current === expectedKey) {
        setSending(false);
      }
    }
  };

  const handleCompleteEarly = async () => {
    if (!validSession || sending || completing) return;
    const seq = ++requestSeqRef.current;
    const expectedKey = activeRouteKeyRef.current;
    setCompleting(true);
    setActionError(null);

    try {
      const updated = await challengeSupportService.completeSession(validSession.id);
      if (requestSeqRef.current !== seq || activeRouteKeyRef.current !== expectedKey) return;
      if (evaluateChallengePageState(updated, caseId) !== "ready") {
        setSession(null);
        setLoadError({ message: t("g5.challenge.errors.notFound"), retryable: false });
        return;
      }
      setSession(updated);
    } catch (err: any) {
      if (requestSeqRef.current !== seq || activeRouteKeyRef.current !== expectedKey) return;
      setActionError(getChallengeErrorMessage(err, t));
    } finally {
      if (requestSeqRef.current === seq && activeRouteKeyRef.current === expectedKey) {
        setCompleting(false);
      }
    }
  };

  if (loading) {
    return (
      <div
        role="status"
        aria-label={t("g5.challenge.loading")}
        className="mx-auto flex w-full max-w-[840px] flex-1 flex-col items-center justify-center gap-3 p-8"
      >
        <Loader2 className="animate-spin text-link" size={32} />
        <span className="text-[14px] font-medium tabular-nums text-ink-secondary">
          {formatChallengeElapsedLabel(t("g5.challenge.loading"), loadingElapsed)}
        </span>
      </div>
    );
  }

  if (loadError || !validSession) {
    return (
      <div className="mx-auto flex w-full max-w-[840px] flex-1 flex-col items-center gap-4">
        <ErrorState
          icon={MessageSquare}
          title={loadError ? t("g5.challenge.errorTitle") : t("g5.challenge.unavailableTitle")}
          description={loadError?.message || t("g5.challenge.unavailableBody")}
          className="self-stretch"
        />
        <p className="text-center text-[13px] leading-5 text-ink-secondary">
          {t("g5.review.challengeNote")}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="secondary" to={PATHS.STUDENT.ROOT}>
            {t("g5.feedback.backToDesk")}
          </Button>
          {caseId && (
            <Button variant="secondary" to={buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId })}>
              {t("g5.review.backToCase")}
            </Button>
          )}
          {loadError?.retryable && (
            <Button onClick={() => void loadSession()}>
              {t("g5.challenge.retry")}
            </Button>
          )}
        </div>
      </div>
    );
  }

  const q1 = validSession.messages.find(
    (m) => m.roundNumber === 1 && m.role === "CHALLENGE_SUPPORT",
  );
  const a1 = validSession.messages.find(
    (m) => m.roundNumber === 1 && m.role === "STUDENT",
  );
  const q2 = validSession.messages.find(
    (m) => m.roundNumber === 2 && m.role === "CHALLENGE_SUPPORT",
  );

  const isCompleted = Boolean(
    validSession.isCompleted || validSession.currentRound >= 2 || (a1 && q2),
  );
  const showRound2Banner = shouldShowCompletedRound2Banner({
    isCompleted,
    currentRound: validSession.currentRound,
  });
  const backTarget = resolveChallengeBackTarget(validSession, caseId);

  return (
    <div className="mx-auto flex w-full max-w-[840px] flex-col gap-5">
      {/* Header & Case Context Summary */}
      <Card className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <StatusPill tone="info">
              {showRound2Banner
                ? t("g5.challenge.roundCompleted")
                : t("g5.challenge.roundIndicator", {
                    round: Math.max(1, validSession.currentRound),
                  })}
            </StatusPill>
            <StatusPill tone="neutral">
              {validSession.learningMode === "REVIEW_STUDY"
                ? t("g5.common.modeReview")
                : t("g5.common.modeBranching")}
            </StatusPill>
            <StatusPill tone="neutral">{t("g5.common.notGraded")}</StatusPill>
          </div>
          {!isCompleted && (
            <AiOriginBadge type="assisted">{t("g5.common.aiAssisted")}</AiOriginBadge>
          )}
        </div>

        {!isCompleted && (
          <p className="text-[14px] leading-5 text-ink-secondary">
            {t("g5.challenge.description")}
          </p>
        )}

        <div className="flex flex-col gap-2.5 rounded-eb-lg bg-canvas px-4 py-3.5">
          {validSession.learningMode === "BRANCHING_STUDY" ? (
            <>
              {validSession.contextSummary.decisionOrSolutionText && (
                <p className="text-[14px] leading-5 font-medium text-ink">
                  {t("g5.review.chose", {
                    option: validSession.contextSummary.decisionOrSolutionText,
                  })}
                </p>
              )}
              {validSession.contextSummary.promptText && (
                <p className="max-w-[72ch] text-[14px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink-secondary">
                  {validSession.contextSummary.promptText}
                </p>
              )}
              {validSession.contextSummary.reasoningText && (
                <p className="max-w-[72ch] border-t border-line-soft pt-2.5 text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                  {validSession.contextSummary.reasoningText}
                </p>
              )}
            </>
          ) : (
            <>
              {validSession.contextSummary.promptText && (
                <div className="flex flex-col gap-1 rounded-eb-md bg-selected px-3.5 py-2.5">
                  <span className="text-[12px] leading-4 font-medium text-link">
                    {t("g5.reviewStudy.problem")}
                  </span>
                  <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                    {validSession.contextSummary.promptText}
                  </p>
                </div>
              )}
              {validSession.contextSummary.analysisText &&
                validSession.contextSummary.analysisText.trim().length > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="text-[12px] leading-4 font-medium text-ink-secondary">
                      {t("g5.reviewStudy.submittedAnalysisTitle")}
                    </span>
                    <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                      {validSession.contextSummary.analysisText}
                    </p>
                  </div>
                )}
              {validSession.contextSummary.decisionOrSolutionText && (
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] leading-4 font-medium text-ink-secondary">
                    {t("g5.reviewStudy.submittedSolutionTitle")}
                  </span>
                  <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                    {validSession.contextSummary.decisionOrSolutionText}
                  </p>
                </div>
              )}
              {validSession.contextSummary.reasoningText && (
                <div className="flex flex-col gap-1 border-t border-line-soft pt-2.5">
                  <span className="text-[12px] leading-4 font-medium text-ink-secondary">
                    {t("g5.reviewStudy.submittedReasoningTitle")}
                  </span>
                  <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                    {validSession.contextSummary.reasoningText}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </Card>

      {actionError && (
        <div
          role="alert"
          className="flex flex-col gap-2.5 rounded-eb-xl border border-error-border bg-error-bg px-4 py-3.5"
        >
          <span className="flex items-center gap-1.5 text-[12px] leading-4 font-medium text-error-text">
            <CircleAlert aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={1.5} />
            {t("g5.challenge.errorTitle")}
          </span>
          <p className="text-[14px] leading-5 text-ink">{actionError}</p>
          <p className="text-[12px] leading-4 text-ink-secondary">{t("g5.review.challengeNote")}</p>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <Button size="sm" variant="secondary" to={backTarget.to}>
              {t(backTarget.labelKey)}
            </Button>
            {!isCompleted && replyText.trim().length > 0 && (
              <Button size="sm" disabled={sending} onClick={() => void handleSendReply()}>
                {t("g5.challenge.retry")}
              </Button>
            )}
          </div>
        </div>
      )}

      {showRound2Banner && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-eb-xl border border-success/30 bg-success-bg p-4 text-success-text"
        >
          <CheckCircle2 aria-hidden="true" size={20} className="shrink-0 text-success" />
          <p className="text-[14px] leading-5 font-medium">{t("g5.challenge.completedBanner")}</p>
        </div>
      )}

      {!isCompleted ? (
        <Card className="gap-4">
          <CardTitle>{t("g5.challenge.title")}</CardTitle>
          {q1 && (
            <div className="flex flex-col gap-1.5 rounded-eb-lg bg-selected px-4 py-3.5">
              <span className="text-[12px] leading-4 font-medium text-link">
                {t("g5.challenge.counterQuestionLabel")}
              </span>
              <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">{q1.content}</p>
            </div>
          )}

          <Field
            multiline
            label={t("g5.challenge.replyLabel")}
            placeholder={
              validSession.learningMode === "BRANCHING_STUDY"
                ? t("g5.challenge.replyPlaceholder")
                : undefined
            }
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            helper={t("g5.common.charCount", {
              count: replyText.length,
              max: REPLY_MAX,
            })}
            maxLength={REPLY_MAX}
            disabled={sending || completing}
          />
        </Card>
      ) : (
        <Card className="gap-3">
          {q1 && (
            <div className="flex flex-col gap-1.5 rounded-eb-lg bg-selected px-4 py-3.5">
              <span className="text-[12px] leading-4 font-medium text-link">
                {t("g5.challenge.r1Question")}
              </span>
              <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">{q1.content}</p>
            </div>
          )}

          {a1 && (
            <div className="flex flex-col gap-1.5 rounded-eb-lg bg-canvas px-4 py-3.5">
              <span className="text-[12px] leading-4 font-medium text-ink-secondary">
                {t("g5.challenge.r1Answer")}
              </span>
              <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">{a1.content}</p>
            </div>
          )}

          {q2 && (
            <div className="flex flex-col gap-1.5 rounded-eb-lg bg-selected px-4 py-3.5">
              <span className="text-[12px] leading-4 font-medium text-link">
                {t("g5.challenge.r2Question")}
              </span>
              <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">{q2.content}</p>
            </div>
          )}
        </Card>
      )}

      {!isCompleted ? (
        <ActionBar
          start={
            <BarButton variant="outline" onClick={() => navigate(backTarget.to)}>
              {t(backTarget.labelKey)}
            </BarButton>
          }
          end={
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <BarButton
                variant="outline"
                disabled={sending || completing}
                onClick={() => void handleCompleteEarly()}
              >
                {t("g5.challenge.skip")}
              </BarButton>
              <BarButton
                variant="primary"
                disabled={!replyText.trim() || sending || completing}
                onClick={() => void handleSendReply()}
              >
                {sending ? (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    <span>{formatChallengeElapsedLabel(t("g5.challenge.sending"), sendingElapsed)}</span>
                  </span>
                ) : (
                  t("g5.challenge.send", { round: 1 })
                )}
              </BarButton>
            </div>
          }
        />
      ) : (
        <ActionBar
          start={
            showRound2Banner ? (
              <span className="text-[12px] leading-4 text-ink-secondary">
                {t("g5.challenge.completedFooter")}
              </span>
            ) : null
          }
          end={
            <BarButton variant="primary" onClick={() => navigate(backTarget.to)}>
              {t(backTarget.labelKey)}
            </BarButton>
          }
        />
      )}
    </div>
  );
}
