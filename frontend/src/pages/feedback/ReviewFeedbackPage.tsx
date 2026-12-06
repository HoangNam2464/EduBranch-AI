/**
 * Review Study · Student Lecturer Feedback & Post-Feedback Reflection
 * Figma page EduBranch AI – Screens, Frames 05.4 & 06.3 (Deliverable FE-020, EBA-415).
 *
 * Route: /student/cases/:caseId/review-study/:submissionId/feedback
 *
 * Acceptance Criteria & Invariants:
 * 1. Displays qualitative lecturer feedback after submission transitions to REVIEWED.
 * 2. Access control: Unauthorized access or foreign student submissions are rejected (403 Forbidden).
 * 3. Lifecycle-gated reflection: reflection form only unlocks when submission is REVIEWED.
 * 4. Submitting reflection via API updates state to REFLECTED.
 * 5. If API fails, reflection content is never shown as saved (no fake success).
 * 6. Completely isolated from Branching Study attempts.
 * 7. Strictly no scoring, grades, points, or AI evaluation.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { ArrowLeft, BookOpen, ChartColumn, CheckCircle2, Clock, FileSearch, FileText, Lock, ShieldAlert, UserRound } from "lucide-react";
import { Button, Field, LearningModeBadge, StatusPill, cx } from "@/components/ds";
import { EmptyState, ErrorState } from "@/components/feedback";
import { useShellNavContext, useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { PATHS, buildPath } from "@/routes/paths";
import { caseService } from "@/services/caseService";
import { courseService } from "@/services/courseService";
import { REFLECTION_MAX_LENGTH, REFLECTION_MIN_LENGTH, reviewStudyService } from "@/services/reviewStudyService";
import { useAuthStore } from "@/stores/authStore";
import type { Case, Course, LecturerFeedback, ReviewStudySubmission } from "@/types";
import { canWriteReflection, mapErrorToI18nKey } from "./reviewFeedbackLogic";
import { formatSubmissionDate } from "./lecturerFeedbackLogic";

type PageState =
  | { status: "loading" }
  | { status: "unauthorized" }
  | { status: "notFound" }
  | { status: "error"; errorCode?: number | string }
  | {
      status: "ready";
      caseData: Case;
      course?: Course;
      submission: ReviewStudySubmission;
      feedback: LecturerFeedback | null;
      feedbackLoading?: boolean;
      feedbackError?: boolean;
      feedbackErrorCode?: number | string;
    };

export type FeedbackBindingOutcome = "ready" | "notFound" | "unauthorized";

/**
 * R04-ALLOWLIST (06.3 direct-link guard):
 * Verifies that the loaded case and submission match the active URL caseId,
 * optional submissionId, REVIEW_STUDY mode, and authenticated student owner
 * before fetching feedback or rendering/mounting any reflection form.
 */
export function evaluateFeedbackBinding(params: {
  routeCaseId: string;
  routeSubmissionId?: string;
  currentUserId?: string;
  caseData?: Pick<Case, "id" | "learningMode"> | null;
  submission?: Pick<ReviewStudySubmission, "id" | "caseId" | "studentId"> | null;
}): FeedbackBindingOutcome {
  const { routeCaseId, routeSubmissionId, currentUserId, caseData, submission } = params;
  if (!routeCaseId || !caseData || caseData.id !== routeCaseId || caseData.learningMode !== "REVIEW_STUDY") {
    return "notFound";
  }
  if (!submission) {
    return "notFound";
  }
  if (!currentUserId || !submission.studentId || submission.studentId !== currentUserId) {
    return "unauthorized";
  }
  if (!submission.caseId || submission.caseId !== routeCaseId || submission.caseId !== caseData.id) {
    return "notFound";
  }
  if (routeSubmissionId && submission.id !== routeSubmissionId) {
    return "notFound";
  }
  return "ready";
}

export function ReviewFeedbackPage() {
  const { caseId = "", submissionId } = useParams<{ caseId: string; submissionId?: string }>();
  const user = useAuthStore((state) => state.user);
  if (user?.role !== "STUDENT") return null;
  return (
    <BoundReviewFeedbackPage
      key={JSON.stringify([caseId, submissionId, user.id])}
      caseId={caseId}
      submissionId={submissionId}
      currentUserId={user.id}
    />
  );
}

function BoundReviewFeedbackPage({ caseId, submissionId, currentUserId }: {
  caseId: string;
  submissionId?: string;
  currentUserId: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [state, setState] = useState<PageState>({ status: "loading" });
  const [reloadTrigger, setReloadTrigger] = useState(0);
  const requestSeqRef = useRef(0);
  const activeBindingKey = `${caseId}::${submissionId ?? ""}::${currentUserId ?? ""}`;
  const activeBindingKeyRef = useRef(activeBindingKey);
  activeBindingKeyRef.current = activeBindingKey;

  useEffect(() => {
    let alive = true;
    const requestSeq = ++requestSeqRef.current;
    const bindingKey = activeBindingKey;

    // Invalidate any stale ready state immediately on route/user change before async fetches.
    setState({ status: "loading" });

    async function run() {
      const isStale = () =>
        !alive || requestSeqRef.current !== requestSeq || activeBindingKeyRef.current !== bindingKey;

      if (!caseId) {
        if (!isStale()) setState({ status: "notFound" });
        return;
      }

      try {
        // 1. Load Case (enforces INV-01 PUBLISHED gate on the URL case)
        const caseData = await caseService.getCaseById(caseId);
        if (isStale()) return;
        if (caseData.id !== caseId || caseData.learningMode !== "REVIEW_STUDY") {
          setState({ status: "notFound" });
          return;
        }

        // 2. Load Course metadata (UI-DC-01: use courseName from PUBLISHED case when present; fallback for older mocks)
        let course: Course | undefined;
        if (caseData.courseName) {
          course = {
            id: caseData.courseId,
            name: caseData.courseName,
            ...(caseData.courseCode ? { courseCode: caseData.courseCode } : {}),
            lecturerId: "",
            active: true,
            createdAt: caseData.createdAt,
            updatedAt: caseData.updatedAt,
          };
        } else {
          try {
            course = await courseService.getCourseById(caseData.courseId);
          } catch {
            // Non-fatal if course metadata fetch fails
          }
        }
        if (isStale()) return;

        // 3. Load Submission (E3 by submissionId or E2 fallback when submissionId omitted)
        const submission = submissionId
          ? await reviewStudyService.getSubmissionById(submissionId)
          : await reviewStudyService.getMySubmission(caseId);

        if (isStale()) return;

        if (!submission) {
          setState({ status: "notFound" });
          return;
        }

        // 4. Bind caseId, submissionId, mode, and owner BEFORE calling E5 or rendering ready state
        const binding = evaluateFeedbackBinding({
          routeCaseId: caseId,
          routeSubmissionId: submissionId,
          currentUserId,
          caseData,
          submission,
        });
        if (binding !== "ready") {
          setState({ status: binding });
          return;
        }

        // 5. Load Feedback (only after binding passes; errors still surface to view)
        let feedback: LecturerFeedback | null = null;
        let feedbackError = false;
        let feedbackErrorCode: number | string | undefined;

        try {
          feedback = await reviewStudyService.getFeedback(submission.id);
        } catch (fbErr: unknown) {
          feedbackError = true;
          feedbackErrorCode = isAxiosError(fbErr) ? fbErr.response?.status : undefined;
        }

        if (isStale()) return;

        setState({
          status: "ready",
          caseData,
          course,
          submission,
          feedback,
          feedbackError,
          feedbackErrorCode,
        });
      } catch (err: unknown) {
        if (isStale()) return;
        if (isAxiosError(err)) {
          if (err.response?.status === 403) {
            setState({ status: "unauthorized" });
            return;
          }
          if (err.response?.status === 404) {
            setState({ status: "notFound" });
            return;
          }
        }
        const code = isAxiosError(err) ? err.response?.status : undefined;
        setState({ status: "error", errorCode: code });
      }
    }

    void run();

    return () => {
      alive = false;
    };
  }, [caseId, submissionId, currentUserId, reloadTrigger, activeBindingKey]);

  const handleRetryFeedback = async () => {
    if (state.status !== "ready") return;
    const subId = state.submission.id;
    const subCaseId = state.submission.caseId;
    const bindingKey = activeBindingKey;
    const requestSeq = requestSeqRef.current;

    setState((prev) =>
      prev.status === "ready" && prev.submission.id === subId
        ? { ...prev, feedbackLoading: true, feedbackError: false }
        : prev,
    );
    try {
      const feedback = await reviewStudyService.getFeedback(subId);
      if (requestSeqRef.current !== requestSeq || activeBindingKeyRef.current !== bindingKey) return;
      setState((prev) =>
        prev.status === "ready" && prev.submission.id === subId && prev.submission.caseId === subCaseId
          ? {
              ...prev,
              feedback,
              feedbackLoading: false,
              feedbackError: false,
              feedbackErrorCode: undefined,
            }
          : prev,
      );
    } catch (fbErr: unknown) {
      if (requestSeqRef.current !== requestSeq || activeBindingKeyRef.current !== bindingKey) return;
      const code = isAxiosError(fbErr) ? fbErr.response?.status : undefined;
      setState((prev) =>
        prev.status === "ready" && prev.submission.id === subId && prev.submission.caseId === subCaseId
          ? {
              ...prev,
              feedbackLoading: false,
              feedbackError: true,
              feedbackErrorCode: code,
            }
          : prev,
      );
    }
  };

  const handleReload = () => {
    setState({ status: "loading" });
    setReloadTrigger((n) => n + 1);
  };

  useShellTitle(state.status === "ready" ? state.caseData.title : null);
  useShellNavContext({ reviewSubmissionId: state.status === "ready" ? state.submission.id : null });

  // Loading State
  if (state.status === "loading") {
    return (
      <div
        role="status"
        aria-label={t("states.loading.label")}
        className="flex flex-col gap-5"
      >
        <div className="h-28 w-full rounded-eb-xl bg-surface shadow-eb-card motion-safe:animate-pulse" />
        <div className="h-64 w-full rounded-eb-xl bg-surface shadow-eb-card motion-safe:animate-pulse" />
        <div className="h-48 w-full rounded-eb-xl bg-surface shadow-eb-card motion-safe:animate-pulse" />
      </div>
    );
  }

  // Unauthorized Access State (403 Forbidden)
  if (state.status === "unauthorized") {
    return (
      <div className="flex flex-1 flex-col py-12">
        <EmptyState
          icon={ShieldAlert}
          title={t("g5.feedback.unauthorizedTitle")}
          description={t("g5.feedback.unauthorizedBody")}
          action={{
            label: t("g5.feedback.backToDesk"),
            to: PATHS.STUDENT.DESK,
            icon: ArrowLeft,
          }}
          actionVariant="primary"
        />
      </div>
    );
  }

  // Submission Not Found State (404)
  if (state.status === "notFound") {
    return (
      <div className="flex flex-1 flex-col py-12">
        <EmptyState
          icon={FileSearch}
          title={t("g5.feedback.notFoundTitle")}
          description={t("g5.feedback.notFoundBody")}
          action={{
            label: t("g5.feedback.backToDesk"),
            to: PATHS.STUDENT.DESK,
            icon: ArrowLeft,
          }}
          actionVariant="secondary"
        />
      </div>
    );
  }

  // Unexpected Error State
  if (state.status === "error") {
    return (
      <div className="flex flex-1 flex-col py-12">
        <ErrorState
          errorCode={state.errorCode}
          onRetry={handleReload}
        />
      </div>
    );
  }

  return (
    <ReviewFeedbackContent
      state={state}
      onRetryFeedback={handleRetryFeedback}
      onReflectionSubmitted={(updated) => {
        setState((previous) => previous.status === "ready" ? { ...previous, submission: updated } : previous);
      }}
      onBack={() => void navigate(buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId }))}
    />
  );
}

const CARD = "min-w-0 space-y-3 rounded-eb-xl border border-line bg-surface p-5";
const ANSWER = "rounded-eb-md bg-canvas px-4 py-3 text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-ink";
const PREVIEW_LENGTH = 220;

function ComparisonText({ title, value, className }: { title: string; value: string; className?: string }) {
  const { t } = useTranslation();
  const textId = useId();
  const [expanded, setExpanded] = useState(false);
  const characters = Array.from(value);
  const canExpand = characters.length > PREVIEW_LENGTH;
  const text = canExpand && !expanded
    ? characters.slice(0, PREVIEW_LENGTH).join("").trimEnd() + "…"
    : value;

  return (
    <div className={cx("min-w-0", className)}>
      <p id={textId} className="text-sm leading-5 wrap-anywhere whitespace-pre-wrap">{text}</p>
      {canExpand && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-1 -ml-3"
          aria-controls={textId}
          aria-expanded={expanded}
          aria-label={t(expanded ? "g5.feedback.collapseText" : "g5.feedback.expandText", { title })}
          onClick={() => setExpanded((open) => !open)}
        >
          {t(expanded ? "g5.common.showLess" : "g5.common.showMore")}
        </Button>
      )}
    </div>
  );
}

function ReviewFeedbackContent({ state, onRetryFeedback, onReflectionSubmitted, onBack }: {
  state: Extract<PageState, { status: "ready" }>;
  onRetryFeedback: () => void;
  onReflectionSubmitted: (updated: ReviewStudySubmission) => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const { submission, caseData, course, feedback, feedbackLoading, feedbackError, feedbackErrorCode } = state;
  const [reflection, setReflection] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string>();
  const [sendSuccess, setSendSuccess] = useState(false);
  const sending = useRef(false);
  const active = useRef(false);

  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  const reflected = submission.submissionStatus === "REFLECTED" || submission.reflectionStatus === "SUBMITTED";
  const pending = submission.submissionStatus === "SUBMITTED";
  const canReflect = canWriteReflection(submission.submissionStatus, submission.reflectionStatus, feedback, feedbackError || feedbackLoading);

  async function submitReflection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = reflection.trim();
    if (!canReflect || sending.current || value.length < REFLECTION_MIN_LENGTH || value.length > REFLECTION_MAX_LENGTH) return;
    const belongsToVisit = () => active.current && useAuthStore.getState().user?.id === submission.studentId &&
      useAuthStore.getState().user?.role === "STUDENT";
    if (!belongsToVisit()) return;
    sending.current = true;
    setIsSending(true);
    setSendError(undefined);
    try {
      const updated = await reviewStudyService.submitReflection(submission.id, value);
      if (!belongsToVisit()) return;
      if (updated.id !== submission.id || updated.studentId !== submission.studentId || updated.caseId !== submission.caseId ||
        updated.submissionStatus !== "REFLECTED" || updated.reflectionStatus !== "SUBMITTED") {
        setSendError("g5.feedback.errors.generic");
        return;
      }
      onReflectionSubmitted(updated);
      setSendSuccess(true);
      setReflection("");
    } catch (error) {
      if (belongsToVisit()) setSendError(mapErrorToI18nKey(error));
    } finally {
      sending.current = false;
      if (belongsToVisit()) setIsSending(false);
    }
  }

  const comparison = [
    { id: "context", icon: BookOpen, title: t("g5.reviewStudy.contextTitle"), value: caseData.contextText ?? caseData.description },
    { id: "problem", icon: FileText, title: t("g5.reviewStudy.problem"), value: caseData.problemText },
    { id: "analysis", icon: ChartColumn, title: t("g5.feedback.analysisTitle"), value: submission.studentAnalysis?.trim() || t("g5.feedback.emptyAnalysis") },
    { id: "solution", icon: FileText, title: t("g5.feedback.solutionTitle"), value: submission.proposedSolution },
    { id: "reasoning", icon: ChartColumn, title: t("g5.feedback.reasoningTitle"), value: submission.reasoningText },
  ];

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 pb-8">
      <Button variant="secondary" size="sm" leadingIcon={ArrowLeft} onClick={onBack} className="self-start">
        {t("g5.feedback.backToCase")}
      </Button>
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)]">
        <aside
          aria-label={t("g5.reviewStudy.infoTitle")}
          className="min-w-0 space-y-4 rounded-eb-xl bg-primary p-4 text-ink-inverse"
        >
          <StatusPill tone={pending ? "warning" : "success"}>
            {t(reflected ? "g5.feedback.reflectedBadge" : pending ? "g5.feedback.submittedBadge" : "g5.feedback.reviewedBadge")}
          </StatusPill>
          <div className="flex items-center gap-3 xl:flex-col xl:text-center">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-selected text-link">
              <UserRound aria-hidden="true" size={24} />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-medium wrap-anywhere">
                {feedback?.lecturerName?.trim() || t("shell.roles.lecturer")}
              </h2>
              {feedback?.lecturerName?.trim() && (
                <p className="text-xs text-ink-inverse/80">{t("shell.roles.lecturer")}</p>
              )}
            </div>
          </div>
          <div className="space-y-2 rounded-eb-lg bg-surface p-4 text-ink">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <LearningModeBadge mode="review">{t("g5.common.modeReview")}</LearningModeBadge>
              {course && <span className="text-sm wrap-anywhere">{[course.courseCode, course.name].filter(Boolean).join(" · ")}</span>}
            </div>
            <time className="block text-xs text-ink-secondary" dateTime={submission.submittedAt}>
              {t("g5.feedback.submittedAt", { time: formatSubmissionDate(submission.submittedAt) })}
            </time>
            <p className="text-xs text-ink-secondary">{t("g5.feedback.lecturerFeedbackNotice")}</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-5">
          <section aria-labelledby="student-feedback-heading" className={CARD}>
            <h2 id="student-feedback-heading" className="text-base font-semibold text-ink">{t("g5.feedback.lecturerFeedbackTitle")}</h2>
            {feedbackLoading ? (
              <p role="status" className={ANSWER}>{t("common.loading")}</p>
            ) : feedbackError ? (
              <ErrorState framed={false} errorCode={feedbackErrorCode} onRetry={onRetryFeedback} />
            ) : feedback ? (
              <>
                <ComparisonText
                  title={t("g5.feedback.lecturerFeedbackTitle")}
                  value={feedback.feedbackText}
                  className="rounded-eb-md bg-selected p-4 text-ink"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
                  {feedback.lecturerName?.trim() && (
                    <span>{t("g5.review.lecturerFeedbackBy", { name: feedback.lecturerName.trim() })}</span>
                  )}
                  {feedback.createdAt && (
                    <span>{t("g5.feedback.feedbackSentAt", { time: formatSubmissionDate(feedback.createdAt) })}</span>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-start gap-3 rounded-eb-md border border-warning-border bg-warning-bg px-4 py-3 text-sm text-warning-text">
                <Clock aria-hidden="true" size={17} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">{t("g5.feedback.pendingTitle")}</p>
                  <p className="mt-1">{t("g5.feedback.pendingBody")}</p>
                </div>
              </div>
            )}
          </section>

          <section aria-labelledby="student-work-heading" className={CARD}>
            <h2 id="student-work-heading" className="text-base font-semibold text-ink">{t("g5.feedback.submissionDetailsTitle")}</h2>
            {comparison.map(({ id, icon: Icon, title, value }) => value?.trim() && (
              <div key={id} className="flex min-w-0 items-start gap-3 rounded-eb-md bg-canvas p-3 sm:p-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-eb-md bg-selected text-link">
                  <Icon aria-hidden="true" size={18} />
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-sm font-medium text-ink">{title}</h3>
                  <ComparisonText title={title} value={value} className="text-ink-secondary" />
                </div>
              </div>
            ))}
          </section>

          <section aria-labelledby="student-reflection-heading" className={CARD} aria-busy={isSending}>
            <h2 id="student-reflection-heading" className="text-base font-semibold text-ink">{t("g5.feedback.reflectionTitle")}</h2>
            {sendError && <p role="alert" className="text-sm text-error-text">{t(sendError)}</p>}
            {sendSuccess && <p role="status" className="text-sm text-success-text">{t("g5.feedback.reflectionSuccess")}</p>}
            {reflected ? (
              <>
                <p className="flex items-start gap-2 rounded-eb-md bg-success-bg p-3 text-sm text-success-text">
                  <CheckCircle2 aria-hidden="true" size={17} className="shrink-0" />
                  {t("g5.feedback.reflectionSubmittedNotice")}
                </p>
                <p className={ANSWER}>{submission.reflectionText || "—"}</p>
                {submission.reflectionSubmittedAt && <p className="text-xs text-ink-secondary">{t("g5.feedback.reflectionSubmittedAt", { time: formatSubmissionDate(submission.reflectionSubmittedAt) })}</p>}
              </>
            ) : canReflect ? (
              <form className="space-y-3" onSubmit={(event) => void submitReflection(event)}>
                <Field
                  multiline
                  label={t("g5.feedback.reflectionDescription")}
                  placeholder={t("g5.feedback.reflectionPlaceholder")}
                  value={reflection}
                  disabled={isSending}
                  onChange={(event) => setReflection(event.target.value)}
                  helper={t("g5.feedback.reflectionHelper", { current: reflection.length, max: REFLECTION_MAX_LENGTH })}
                  maxLength={REFLECTION_MAX_LENGTH}
                />
                <Button type="submit" variant="primary" disabled={isSending || reflection.trim().length < REFLECTION_MIN_LENGTH}>
                  {t(isSending ? "g5.feedback.submittingReflection" : "g5.feedback.submitReflection")}
                </Button>
              </form>
            ) : (
              <div className="flex items-start gap-3 rounded-eb-md bg-canvas px-4 py-3 text-sm text-ink-secondary">
                <Lock aria-hidden="true" size={17} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-ink">{t("g5.feedback.reflectionLockedTitle")}</p>
                  <p className="mt-1">{t("g5.feedback.reflectionLockedNotice")}</p>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
