/**
 * Review Study · Student Workspace — Figma 06.1 (form) & 06.2 (submitted, awaiting feedback).
 *
 * Route: /student/cases/:caseId/review-study
 *
 * Rules (feature-review-study.md):
 * 1. Accessible only for PUBLISHED cases with learning_mode = 'REVIEW_STUDY'.
 * 2. Displays context_text and problem_text from the backend case.
 * 3. Form input:
 *    - student_analysis (optional, max 3000 chars)
 *    - proposed_solution (required, min 10 chars, max 3000 chars)
 *    - reasoning_text (required, min 10 chars, max 3000 chars)
 * 4. Single submission gate: each student is permitted exactly ONE submission per case (UNIQUE(student_id, case_id)).
 * 5. Once submitted (or when existing submission is loaded), transitions to Read-Only Submitted state (Figma 06.2).
 * 6. No retries / re-submissions permitted.
 * 7. Completely isolated from Branching Study attempts.
 * 8. Real API communication, validation & API error handling without faking success.
 * 9. Loading, submitting, success, and error states properly represented.
 */
import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { AlertCircle, CheckCircle2, Clock, Loader2, MessageSquare } from "lucide-react";
import { AiOriginBadge, Button, NoticeBanner, StatusPill } from "@/components/ds";
import { SubmissionBadge, type SubmissionStatus } from "@/components/ds/SubmissionBadge";
import { formatDateTime, isValidDate } from "@/components/feedback/stateFormat";
import { useShellNavContext, useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { PATHS, buildPath } from "@/routes/paths";
import { useAuthStore } from "@/stores/authStore";
import {
  buildReviewDraftStorageKey,
  readReviewDraft,
  removeReviewDraft,
  writeReviewDraft,
} from "@/pages/review-study/reviewDraftStorage";
import { ActionBar, Card, CardTitle, KeyValueList } from "@/pages/branching/components/parts";
import { BarButton } from "@/pages/branching/ReflectionPage";
import { PlayerError } from "@/pages/branching/BranchingCasePlayerPage";
import { errorMessage, loadStudentCase, useLoad } from "@/pages/branching/components/useStudentCase";
import { challengeSupportService } from "@/services/challengeSupportService";
import {
  reviewStudyService,
  PROPOSED_SOLUTION_MIN_LENGTH,
  REASONING_MIN_LENGTH,
  PROPOSED_SOLUTION_MAX_LENGTH,
  STUDENT_ANALYSIS_MAX_LENGTH,
  REASONING_MAX_LENGTH,
} from "@/services/reviewStudyService";
import type { Case, Course, ReviewStudySubmission } from "@/types";

export interface ReviewStudyWorkspaceContext {
  caseData: Case;
  course?: Course;
  initialSubmission: ReviewStudySubmission | null;
}

async function loadReviewStudyWorkspace(caseId: string): Promise<ReviewStudyWorkspaceContext> {
  const { caseData, course } = await loadStudentCase(caseId);
  const initialSubmission = await reviewStudyService.getMySubmission(caseId);
  return { caseData, course, initialSubmission };
}

function formatSubmissionDate(dateStr: string): string {
  const d = new Date(dateStr);
  return isValidDate(d) ? formatDateTime(d) : dateStr;
}

export function mapReviewSubmissionBadge(
  status: ReviewStudySubmission["submissionStatus"],
): { status: SubmissionStatus; labelKey: string } {
  switch (status) {
    case "REVIEWED":
      return { status: "reviewed", labelKey: "g5.feedback.reviewedBadge" };
    case "REFLECTED":
      return { status: "reflected", labelKey: "g5.feedback.reflectedBadge" };
    default:
      return { status: "submitted", labelKey: "g5.reviewStudy.submittedBadge" };
  }
}

export function mapReviewSubmissionNoticeKey(
  status: ReviewStudySubmission["submissionStatus"],
): string {
  switch (status) {
    case "REVIEWED":
      return "g5.feedback.reflectionDescription";
    case "REFLECTED":
      return "g5.feedback.reflectionSubmittedNotice";
    default:
      return "g5.reviewStudy.submittedNotice";
  }
}

export function ReviewStudyPage() {
  const { t } = useTranslation();
  const { caseId = "" } = useParams();
  const [state, reload] = useLoad(() => loadReviewStudyWorkspace(caseId), [caseId]);

  if (state.status === "loading") {
    return (
      <div
        role="status"
        aria-label={t("g5.common.loading")}
        className="h-[684px] rounded-eb-xl bg-surface motion-safe:animate-pulse"
      />
    );
  }
  if (state.status === "error") {
    return <PlayerError code={state.code} at={state.at} onRetry={reload} />;
  }
  if (state.data.caseData.learningMode !== "REVIEW_STUDY") {
    return <Navigate to={buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId })} replace />;
  }
  return <Workspace ctx={state.data} />;
}

function AnswerCard({
  id,
  title,
  placeholder,
  value,
  maxLength,
  onChange,
  disabled = false,
  error,
}: {
  id: string;
  title: string;
  placeholder: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  const { t } = useTranslation();
  return (
    <Card className="gap-4">
      <CardTitle>
        <label htmlFor={id}>{title}</label>
      </CardTitle>
      <div className="flex flex-col gap-1.5">
        <textarea
          id={id}
          rows={4}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-describedby={`${id}-count ${error ? `${id}-error` : ""}`}
          aria-invalid={Boolean(error)}
          className={`min-h-[104px] w-full resize-y rounded-eb-md border px-4 py-3 text-[15px] leading-6 text-ink outline-none transition-colors placeholder:text-ink-muted focus:shadow-eb-focus disabled:bg-surface-muted disabled:text-ink-secondary ${
            error ? "border-error focus:border-error" : "border-line-strong bg-surface focus:border-accent"
          }`}
        />
        <div className="flex items-center justify-between">
          {error ? (
            <span id={`${id}-error`} role="alert" className="flex items-center gap-1 text-[12px] leading-4 text-error-text">
              <AlertCircle size={14} className="shrink-0" />
              {error}
            </span>
          ) : (
            <span />
          )}
          <span id={`${id}-count`} className="text-[12px] leading-4 text-ink-secondary">
            {t("g5.common.charCount", { count: value.length, max: maxLength })}
          </span>
        </div>
      </div>
    </Card>
  );
}

function ReadOnlyAnswerCard({
  title,
  value,
  emptyFallback,
}: {
  title: string;
  value?: string | null;
  emptyFallback?: string;
}) {
  return (
    <Card className="gap-3">
      <CardTitle>{title}</CardTitle>
      <div className="rounded-eb-lg bg-canvas p-4">
        <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-line text-ink">
          {value && value.trim().length > 0 ? value : <span className="text-ink-secondary italic">{emptyFallback ?? "—"}</span>}
        </p>
      </div>
    </Card>
  );
}

function Workspace({
  ctx,
}: {
  ctx: ReviewStudyWorkspaceContext;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { caseData, course, initialSubmission } = ctx;
  useShellTitle(caseData.title);
  const userId = useAuthStore((s) => s.user?.id ?? "");
  const caseVersion = caseData.version ?? 1;
  const draftIdentity = buildReviewDraftStorageKey(userId, caseData.id, caseVersion);

  const [submission, setSubmission] = useState<ReviewStudySubmission | null>(initialSubmission);
  useShellNavContext({ reviewSubmissionId: submission?.id ?? null });
  const [analysis, setAnalysis] = useState("");
  const [solution, setSolution] = useState("");
  const [reasoning, setReasoning] = useState("");
  const restoredIdentityRef = useRef<string | null>(null);
  const latestDraftRef = useRef({ analysis: "", solution: "", reasoning: "" });
  const submittedRef = useRef(initialSubmission !== null);
  submittedRef.current = submission !== null;
  latestDraftRef.current = { analysis, solution, reasoning };

  useEffect(() => {
    if (initialSubmission !== null || !userId) return;
    if (restoredIdentityRef.current === draftIdentity) return;
    restoredIdentityRef.current = draftIdentity;
    const saved = readReviewDraft(userId, caseData.id, caseVersion);
    if (!saved) return;
    setAnalysis((cur) => (cur.length > 0 ? cur : saved.analysis));
    setSolution((cur) => (cur.length > 0 ? cur : saved.solution));
    setReasoning((cur) => (cur.length > 0 ? cur : saved.reasoning));
  }, [initialSubmission, userId, caseData.id, caseVersion, draftIdentity]);

  useEffect(() => {
    if (submission !== null || !userId) return;
    const timer = window.setTimeout(() => {
      if (submittedRef.current) return;
      if (useAuthStore.getState().user?.id !== userId) return;
      writeReviewDraft(userId, caseData.id, caseVersion, latestDraftRef.current);
    }, 250);
    return () => {
      window.clearTimeout(timer);
    };
  }, [analysis, solution, reasoning, submission, userId, caseData.id, caseVersion]);

  useEffect(() => {
    return () => {
      if (submittedRef.current || !userId) return;
      if (useAuthStore.getState().user?.id !== userId) return;
      writeReviewDraft(userId, caseData.id, caseVersion, latestDraftRef.current);
    };
  }, [userId, caseData.id, caseVersion]);

  const hasUnsavedDraftText =
    submission === null &&
    (analysis.trim().length > 0 || solution.trim().length > 0 || reasoning.trim().length > 0);

  useEffect(() => {
    if (!hasUnsavedDraftText || typeof window === "undefined") return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedDraftText]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{ solution?: string; reasoning?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [launchingChallenge, setLaunchingChallenge] = useState(false);
  const [challengeElapsed, setChallengeElapsed] = useState(1);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [closedByServer, setClosedByServer] = useState(false);

  useEffect(() => {
    if (!launchingChallenge) {
      setChallengeElapsed(1);
      return;
    }
    setChallengeElapsed(1);
    const id = window.setInterval(() => setChallengeElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [launchingChallenge]);

  const dueAt = caseData.dueAt ?? null;
  const latePolicy = caseData.latePolicy ?? "ALLOW_LATE_WITH_TAG";
  const isPastDue = Boolean(dueAt && Date.now() > new Date(dueAt).getTime());

  const handleOpenChallenge = async () => {
    if (!submission || launchingChallenge) return;
    setLaunchingChallenge(true);
    setChallengeError(null);
    try {
      const session = await challengeSupportService.createOrGetSession({
        reviewSubmissionId: submission.id,
        caseId: caseData.id,
      });
      navigate(buildPath(PATHS.STUDENT.CHALLENGE, { caseId: caseData.id, sessionId: session.id }));
    } catch (err: unknown) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      const errCode = isAxiosError(err) ? err.code : undefined;
      const code = isAxiosError(err)
        ? (err.response?.data as { code?: string } | undefined)?.code
        : undefined;
      const isAiUnavailable =
        status === 502 ||
        status === 503 ||
        status === 504 ||
        errCode === "ECONNABORTED" ||
        code === "AI_SERVICE_UNAVAILABLE" ||
        (isAxiosError(err) && !err.response);
      const msgKey =
        status === 409 || code === "MAX_ROUNDS_REACHED"
          ? "g5.challenge.errors.maxRoundsReached"
          : isAiUnavailable
            ? "g5.challenge.errors.aiUnavailable"
            : status === 403
              ? "g5.challenge.errors.forbidden"
              : status === 404
                ? "g5.challenge.errors.notFound"
                : "g5.challenge.errors.generic";
      setChallengeError(t(msgKey));
    } finally {
      setLaunchingChallenge(false);
    }
  };

  const handleSubmit = async () => {
    setApiError(null);
    const errors: { solution?: string; reasoning?: string } = {};

    const trimmedSolution = solution.trim();
    const trimmedReasoning = reasoning.trim();
    const trimmedAnalysis = analysis.trim();

    if (trimmedSolution.length < PROPOSED_SOLUTION_MIN_LENGTH) {
      errors.solution = t("g5.reviewStudy.validation.solutionMin");
    }
    if (trimmedReasoning.length < REASONING_MIN_LENGTH) {
      errors.reasoning = t("g5.reviewStudy.validation.reasoningMin");
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});
    setIsSubmitting(true);

    try {
      const res = await reviewStudyService.submitReviewStudy(caseData.id, {
        studentAnalysis: trimmedAnalysis.length > 0 ? trimmedAnalysis : undefined,
        proposedSolution: trimmedSolution,
        reasoningText: trimmedReasoning,
      });
      submittedRef.current = true;
      removeReviewDraft(userId, caseData.id, caseVersion);
      setSubmission(res);
      setSuccessBanner(t("g5.reviewStudy.submitSuccess"));
    } catch (err: unknown) {
      const apiCode = isAxiosError(err) ? (err.response?.data as { code?: string } | undefined)?.code : undefined;
      if (isAxiosError(err) && err.response?.status === 403 && apiCode === "DEADLINE_CLOSED") {
        setClosedByServer(true);
        setApiError(t("g5.deadline.closedTitle"));
      } else if (isAxiosError(err) && err.response?.status === 409) {
        setApiError(t("g5.reviewStudy.duplicateSubmission"));
        try {
          const existing = await reviewStudyService.getMySubmission(caseData.id);
          if (existing) {
            submittedRef.current = true;
            removeReviewDraft(userId, caseData.id, caseVersion);
            setSubmission(existing);
            return;
          }
        } catch {
          // Keep showing duplicate error
        }
      } else {
        const msg =
          errorMessage(err) ??
          (isAxiosError(err) && err.response?.status ? `HTTP ${err.response.status}` : undefined);
        setApiError(msg ? t("g5.reviewStudy.submitFailed", { error: msg }) : t("g5.reviewStudy.submitFailedGeneric"));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSubmitted = submission !== null;
  const deadlineClosed = !isSubmitted && ((isPastDue && latePolicy === "CLOSE_AFTER_DEADLINE") || closedByServer);
  const badge = submission ? mapReviewSubmissionBadge(submission.submissionStatus) : null;

  return (
    <>
      {deadlineClosed && (
        <NoticeBanner
          tone="warning"
          data-testid="review-study-deadline-closed-banner"
          title={t("g5.deadline.closedTitle")}
          className="mb-5"
        >
          {dueAt ? t("g5.deadline.closedBody", { dueAt: formatSubmissionDate(dueAt) }) : undefined}
        </NoticeBanner>
      )}

      {successBanner && (
        <NoticeBanner tone="success" className="mb-5">
          <span className="font-medium">{successBanner}</span>
        </NoticeBanner>
      )}

      {isSubmitted && badge && (
        <div
          role="status"
          data-testid="review-study-status-banner"
          className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-eb-md bg-success-bg text-success">
              <CheckCircle2 size={22} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink">
                  {t("g5.reviewStudy.submittedStatus")}
                </span>
                <span data-testid="review-study-status-badge">
                  <SubmissionBadge status={badge.status}>{t(badge.labelKey)}</SubmissionBadge>
                </span>
                {submission.isLate && (
                  <StatusPill tone="warning">{t("g5.deadline.lateBadge")}</StatusPill>
                )}
              </div>
              <p
                data-testid="review-study-status-notice"
                className="mt-0.5 text-[12px] leading-4 text-ink-secondary"
              >
                {t(mapReviewSubmissionNoticeKey(submission.submissionStatus))}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 text-[12px] leading-4 tabular-nums text-ink-secondary">
            <Clock size={14} className="shrink-0 text-ink-secondary" />
            <span>{t("g5.reviewStudy.submittedAt", { time: formatSubmissionDate(submission.submittedAt) })}</span>
          </div>
        </div>
      )}

      {isSubmitted && (
        <div className="mb-5 flex flex-col gap-2">
          <div
            data-testid="review-study-challenge-cta"
            className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-eb-xl bg-surface p-4 shadow-eb-card"
          >
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(buildPath(PATHS.STUDENT.REVIEW_FEEDBACK, {
                caseId: caseData.id,
                submissionId: submission.id,
              }))}
            >
              {t("g4.queue.actions.viewFeedback")}
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={launchingChallenge ? Loader2 : MessageSquare}
                iconClassName={launchingChallenge ? "animate-spin" : undefined}
                onClick={() => void handleOpenChallenge()}
                disabled={launchingChallenge}
                aria-describedby="review-study-challenge-help"
                data-testid="review-study-open-challenge"
                className="shrink-0 tabular-nums"
              >
                {launchingChallenge
                  ? `${t("g5.challenge.generating")} (${challengeElapsed}s)`
                  : t("g5.review.openChallenge")}
              </Button>
              <span data-testid="review-study-challenge-badge">
                <AiOriginBadge type="assisted" className="whitespace-nowrap">
                  {t("g5.common.aiAssisted")}
                </AiOriginBadge>
              </span>
            </div>
            <Button variant="ghost" size="sm" to={PATHS.STUDENT.COURSES}>
              {t("g5.reviewStudy.back")}
            </Button>
            <p
              id="review-study-challenge-help"
              data-testid="review-study-challenge-caption"
              className="basis-full text-xs leading-4 text-ink-secondary"
            >
              {t("g5.review.challengeNote")}
            </p>
          </div>
          {challengeError && (
            <NoticeBanner
              tone="error"
              compact
              actions={
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={launchingChallenge}
                  onClick={() => void handleOpenChallenge()}
                >
                  {t("g5.challenge.retry")}
                </Button>
              }
            >
              {challengeError}
            </NoticeBanner>
          )}
        </div>
      )}

      {apiError && (
        <NoticeBanner tone="error" title={t("g5.reviewStudy.submitFailedGeneric")} className="mb-5">
          {apiError}
        </NoticeBanner>
      )}

      <div className="flex flex-col items-stretch gap-5 xl:flex-row xl:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <Card className="gap-4">
            <CardTitle>{t("g5.reviewStudy.contextTitle")}</CardTitle>
            <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-line text-ink">
              {caseData.contextText ?? caseData.description ?? "—"}
            </p>
            {caseData.problemText && (
              <div className="flex flex-col gap-1.5 rounded-eb-lg bg-selected p-4">
                <span className="text-[12px] leading-4 font-medium text-link">{t("g5.reviewStudy.problem")}</span>
                <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-line text-ink">{caseData.problemText}</p>
              </div>
            )}
          </Card>

          {isSubmitted ? (
            <>
              <ReadOnlyAnswerCard
                title={t("g5.reviewStudy.submittedAnalysisTitle")}
                value={submission.studentAnalysis}
                emptyFallback={t("g5.reviewStudy.emptyAnalysis")}
              />
              <ReadOnlyAnswerCard
                title={t("g5.reviewStudy.submittedSolutionTitle")}
                value={submission.proposedSolution}
              />
              <ReadOnlyAnswerCard
                title={t("g5.reviewStudy.submittedReasoningTitle")}
                value={submission.reasoningText}
              />
            </>
          ) : (
            <>
              <AnswerCard
                id="rs-analysis"
                title={t("g5.reviewStudy.analysis")}
                placeholder={t("g5.reviewStudy.analysisPlaceholder")}
                value={analysis}
                maxLength={STUDENT_ANALYSIS_MAX_LENGTH}
                onChange={setAnalysis}
                disabled={isSubmitting || deadlineClosed}
              />
              <AnswerCard
                id="rs-solution"
                title={t("g5.reviewStudy.solution")}
                placeholder={t("g5.reviewStudy.solutionPlaceholder")}
                value={solution}
                maxLength={PROPOSED_SOLUTION_MAX_LENGTH}
                onChange={setSolution}
                disabled={isSubmitting || deadlineClosed}
                error={validationErrors.solution}
              />
              <AnswerCard
                id="rs-reasoning"
                title={t("g5.reviewStudy.reasoning")}
                placeholder={t("g5.reviewStudy.reasoningPlaceholder")}
                value={reasoning}
                maxLength={REASONING_MAX_LENGTH}
                onChange={setReasoning}
                disabled={isSubmitting || deadlineClosed}
                error={validationErrors.reasoning}
              />
            </>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5 xl:w-[36%] xl:max-w-[478px] xl:shrink-0">
          <Card className="gap-[23px]">
            <CardTitle>{t("g5.reviewStudy.infoTitle")}</CardTitle>
            <KeyValueList
              rows={[
                { label: t("g5.reviewStudy.mode"), value: t("g5.common.modeReview") },
                { label: t("g5.common.course"), value: (course?.name ?? "—") },
                { label: t("g5.reviewStudy.format"), value: t("g5.reviewStudy.formatValue") },
                {
                  label: t("g5.deadline.label"),
                  value: dueAt
                    ? `${formatSubmissionDate(dueAt)} · ${t(
                        latePolicy === "CLOSE_AFTER_DEADLINE"
                          ? "g5.deadline.policyCloseAfter"
                          : "g5.deadline.policyAllowLate",
                      )}`
                    : t("g5.deadline.none"),
                },
                { label: t("g5.common.grading"), value: t("g5.common.notGraded") },
                ...(isSubmitted && badge
                  ? [
                      {
                        label: t("g5.reviewStudy.status"),
                        value: (
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            <SubmissionBadge status={badge.status}>
                              {t(badge.labelKey)}
                            </SubmissionBadge>
                            {submission.isLate && (
                              <StatusPill tone="warning">{t("g5.deadline.lateBadge")}</StatusPill>
                            )}
                          </span>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </Card>

          <Card className="gap-4">
            <CardTitle>{t("g5.reviewStudy.requirementsTitle")}</CardTitle>
            <ol className="flex flex-col divide-y divide-line-soft">
              {(["solution", "reasoning"] as const).map((key) => (
                <li key={key} className="py-2.5 first:pt-0 last:pb-0 text-[14px] leading-5 text-balance text-ink">
                  {t(`g5.reviewStudy.requirement.${key}`)}
                </li>
              ))}
            </ol>
            <NoticeBanner tone="important" compact>
              {t("g5.reviewStudy.oneSubmissionNote")}
            </NoticeBanner>
          </Card>
        </div>
      </div>

      {!isSubmitted && (
        <ActionBar
          start={
            <BarButton variant="outline" onClick={() => navigate(PATHS.STUDENT.COURSES)}>
              {t("g5.reviewStudy.back")}
            </BarButton>
          }
          note={t("g5.reviewStudy.finalNote")}
          end={
              <BarButton
                variant="primary"
                disabled={isSubmitting || deadlineClosed}
                onClick={handleSubmit}
              >
                {isSubmitting ? t("g5.reviewStudy.submitting") : t("g5.reviewStudy.submit")}
              </BarButton>
          }
        />
      )}
    </>
  );
}
