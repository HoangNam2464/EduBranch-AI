import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FileSearch, Send, Sparkles } from "lucide-react";
import { AiOriginBadge, Button, Field, FOCUS_RING, LearningModeBadge, NoticeBanner, StatusPill, cx } from "@/components/ds";
import { EmptyState, ErrorState } from "@/components/feedback";
import { useShellHeader, useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { PATHS, buildPath } from "@/routes/paths";
import { caseService } from "@/services/caseService";
import {
  FEEDBACK_MAX_LENGTH,
  FEEDBACK_MIN_LENGTH,
  lecturerFeedbackService,
  type LecturerFeedbackDto,
  type SubmissionReviewItem,
} from "@/services/lecturerFeedbackService";
import { reviewStudyService } from "@/services/reviewStudyService";
import { useAuthStore } from "@/stores/authStore";
import type { CaseDetail, ReviewStudySubmission } from "@/types";
import {
  formatSubmissionDate,
  getFeedbackQueueNavigation,
  getHttpStatus,
  getSubmissionQueueStatus,
  mapErrorToI18nKey,
} from "./lecturerFeedbackLogic";

type Detail = {
  submission: ReviewStudySubmission;
  item: SubmissionReviewItem;
  caseDetail: CaseDetail;
};

type Load =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "error"; error: string }
  | { status: "ready"; detail: Detail };

function hasFeedbackTarget(feedback: LecturerFeedbackDto, submissionId: string) {
  return feedback.reviewSubmissionId === submissionId && feedback.branchingAttemptId === null;
}

async function readQueueItem(submission: ReviewStudySubmission) {
  const items = await lecturerFeedbackService.getQueueSubmissions({ caseId: submission.caseId });
  const matches = items.filter((item) =>
    item.targetType === "REVIEW_STUDY" &&
    item.targetId === submission.id &&
    item.caseId === submission.caseId &&
    item.studentId === submission.studentId,
  );
  const item = matches[0];
  if (matches.length !== 1 || !item || (item.existingFeedback && !hasFeedbackTarget(item.existingFeedback, submission.id))) {
    return null;
  }
  return item;
}

function SubmissionText({ label, text, empty = "—" }: { label: string; text?: string; empty?: string }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-ink">{label}</h3>
      <div className="rounded-eb-lg bg-canvas px-4 py-3.5">
        <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
          {text?.trim() ? text : <span className="text-ink-secondary">{empty}</span>}
        </p>
      </div>
    </div>
  );
}

export function StudentSubmissionFeedbackPage() {
  const { submissionId = "" } = useParams<{ submissionId: string }>();
  const user = useAuthStore((state) => state.user);
  if (user?.role !== "LECTURER") return null;

  return (
    <SubmissionFeedbackDetail
      key={JSON.stringify([user.id, submissionId])}
      principalId={user.id}
      submissionId={submissionId}
    />
  );
}

function SubmissionFeedbackDetail({ principalId, submissionId }: { principalId: string; submissionId: string }) {
  const { t, i18n } = useTranslation();
  const { state: navigationState } = useLocation();
  const navigate = useNavigate();
  const queue = getFeedbackQueueNavigation(navigationState, principalId);
  useShellTitle(t("g4.detail.pageTitle"));
  useShellHeader({ crumbs: [
    { label: t("nav.lecturer.feedback") },
    { label: t("g4.detail.breadcrumb") },
  ] });
  const backToQueue = () => {
    const path = queue?.caseId
      ? buildPath(PATHS.LECTURER.CASE_FEEDBACK, { caseId: queue.caseId })
      : PATHS.LECTURER.FEEDBACK;
    void navigate(path, { state: queue && { ...queue, returnSubmissionId: submissionId }, replace: true });
  };

  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [isRetryingLoad, setIsRetryingLoad] = useState(false);
  const [reload, setReload] = useState(0);
  const [feedbackText, setFeedbackText] = useState("");
  const [invalidLength, setInvalidLength] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestElapsedSeconds, setSuggestElapsedSeconds] = useState(0);
  const [suggestNotice, setSuggestNotice] = useState<string>();

  useEffect(() => {
    if (!isSuggesting) {
      setSuggestElapsedSeconds(0);
      return;
    }
    setSuggestElapsedSeconds(0);
    const timer = window.setInterval(() => {
      setSuggestElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isSuggesting]);
  const [suggestError, setSuggestError] = useState<string>();
  const [sendError, setSendError] = useState<string>();
  const [savedFeedback, setSavedFeedback] = useState<LecturerFeedbackDto>();
  const [sendSucceeded, setSendSucceeded] = useState(false);
  const [writeCompleted, setWriteCompleted] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const writeLocked = useRef(false);
  const visit = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const submitButton = useRef<HTMLButtonElement>(null);
  const suggestButton = useRef<HTMLButtonElement>(null);
  const errorPanel = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    visit.current = controller;
    const isActive = () => !controller.signal.aborted && useAuthStore.getState().user?.id === principalId &&
      useAuthStore.getState().user?.role === "LECTURER";

    async function readDetail() {
      try {
        if (!submissionId) {
          setLoad({ status: "unavailable" });
          return;
        }
        const submission = await reviewStudyService.getSubmissionById(encodeURIComponent(submissionId));
        if (!isActive()) return;
        if (submission.id !== submissionId || !submission.caseId || !submission.studentId) {
          setLoad({ status: "unavailable" });
          return;
        }
        const [item, caseDetail] = await Promise.all([
          readQueueItem(submission),
          caseService.getCaseById(submission.caseId),
        ]);
        if (!isActive()) return;
        if (!item || caseDetail.id !== submission.caseId || caseDetail.courseId !== item.courseId ||
          caseDetail.learningMode !== "REVIEW_STUDY") {
          setLoad({ status: "unavailable" });
          return;
        }
        setLoad({ status: "ready", detail: { submission, item, caseDetail } });
        setIsRetryingLoad(false);
      } catch (error) {
        if (!isActive()) return;
        setIsRetryingLoad(false);
        const status = getHttpStatus(error);
        if (status === 400 || status === 403 || status === 404) {
          setLoad({ status: "unavailable" });
        } else {
          setLoad({ status: "error", error: mapErrorToI18nKey(error) });
        }
      }
    }

    void readDetail();
    return () => controller.abort();
  }, [principalId, reload, submissionId]);

  const isReady = load.status === "ready";
  useEffect(() => {
    if (isReady) title.current?.focus({ preventScroll: true });
  }, [isReady]);

  // Restore keyboard focus whenever a disabled button / error transition drops activeElement to document.body
  useLayoutEffect(() => {
    if (typeof document === "undefined") return;
    if (load.status === "error" && !isRetryingLoad) {
      const active = document.activeElement;
      if (!active || active === document.body || !errorPanel.current?.contains(active)) {
        const retryBtn = errorPanel.current?.querySelector("button");
        (retryBtn ?? errorPanel.current)?.focus({ preventScroll: true });
      }
      return;
    }
    if (load.status === "ready" && !isSending && !isSuggesting && (sendError || suggestError)) {
      const active = document.activeElement;
      if (!active || active === document.body) {
        (input.current ?? submitButton.current ?? suggestButton.current ?? title.current)?.focus({ preventScroll: true });
      }
    }
  }, [load.status, isRetryingLoad, isSending, isSuggesting, sendError, suggestError, reload]);

  function retry() {
    if (isRetryingLoad) return;
    if (load.status === "error") {
      // Keep the error panel & Retry button mounted while retrying so focus never drops to document.body
      setIsRetryingLoad(true);
    } else {
      setLoad({ status: "loading" });
    }
    setNeedsRefresh(false);
    setReload((current) => current + 1);
  }

  async function handleSuggestFeedback() {
    if (load.status !== "ready" || load.detail.item.existingFeedback || writeLocked.current || isSending || isSuggesting) {
      return;
    }
    const controller = visit.current;
    const isActive = () =>
      controller &&
      !controller.signal.aborted &&
      useAuthStore.getState().user?.id === principalId &&
      useAuthStore.getState().user?.role === "LECTURER";
    if (!isActive()) return;
    setIsSuggesting(true);
    setSuggestNotice(undefined);
    setSuggestError(undefined);
    setInvalidLength(false);
    try {
      const locale = i18n.language?.toLowerCase().startsWith("en") ? "en" : "vi";
      const draft = await lecturerFeedbackService.suggestFeedback({
        reviewSubmissionId: submissionId,
        lecturerGuidance: feedbackText.trim() || undefined,
        locale,
      });
      if (!isActive()) return;
      setFeedbackText(draft.suggestedText);
      setSuggestNotice(t("g4.aiSuggest.draftReady"));
      queueMicrotask(() => input.current?.focus());
    } catch (error) {
      if (!isActive()) return;
      const status = getHttpStatus(error);
      const errKey =
        status === 504
          ? "g4.aiSuggest.failedTimeout"
          : status === 422
            ? "g4.aiSuggest.failedPolicy"
            : "g4.aiSuggest.failedGeneric";
      setSuggestError(errKey);
      queueMicrotask(() => (input.current ?? suggestButton.current)?.focus());
    } finally {
      if (isActive()) setIsSuggesting(false);
    }
  }

  async function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (load.status !== "ready" || load.detail.item.existingFeedback || writeLocked.current) return;
    const trimmed = feedbackText.trim();
    if (trimmed.length < FEEDBACK_MIN_LENGTH || trimmed.length > FEEDBACK_MAX_LENGTH) {
      setInvalidLength(true);
      input.current?.focus();
      return;
    }
    const { detail } = load;
    const controller = visit.current;
    const isActive = () => controller && !controller.signal.aborted &&
      useAuthStore.getState().user?.id === principalId && useAuthStore.getState().user?.role === "LECTURER";
    if (!isActive()) return;
    writeLocked.current = true;
    setIsSending(true);
    setSendError(undefined);

    try {
      try {
        const feedback = await lecturerFeedbackService.submitFeedback({
          reviewSubmissionId: submissionId,
          feedbackText: trimmed,
        });
        if (!isActive()) return;
        setWriteCompleted(true);
        if (hasFeedbackTarget(feedback, submissionId) && feedback.lecturerId === principalId) {
          setSavedFeedback(feedback);
          setSendSucceeded(true);
          setFeedbackText("");
        }
      } catch (error) {
        if (!isActive()) return;
        const status = getHttpStatus(error);
        if (status === 403 || status === 404) {
          setLoad({ status: "unavailable" });
          return;
        }
        setSendError(mapErrorToI18nKey(error));
        if (status !== 409) {
          writeLocked.current = false;
          queueMicrotask(() => (input.current ?? submitButton.current)?.focus());
          return;
        }
        setWriteCompleted(true);
      }

      try {
        const item = await readQueueItem(detail.submission);
        if (!isActive()) return;
        if (item && item.courseId === detail.caseDetail.courseId && item.existingFeedback) {
          setLoad({ status: "ready", detail: { ...detail, item } });
        } else {
          setNeedsRefresh(true);
        }
      } catch (error) {
        if (!isActive()) return;
        if (getHttpStatus(error) === 403 || getHttpStatus(error) === 404) {
          setLoad({ status: "unavailable" });
        } else {
          setNeedsRefresh(true);
        }
      }
    } finally {
      if (isActive()) setIsSending(false);
    }
  }

  const backButton = (
    <Button variant="secondary" leadingIcon={ArrowLeft} className="self-start" onClick={backToQueue}>
      {t("g4.detail.backToQueue")}
    </Button>
  );

  if (load.status === "unavailable") {
    return (
      <EmptyState
        icon={FileSearch}
        title={t("g4.detail.unavailableTitle")}
        description={t("g4.detail.unavailableDescription")}
        action={{ label: t("g4.detail.backToQueue"), onClick: backToQueue, icon: ArrowLeft }}
        actionVariant="secondary"
      />
    );
  }

  if (load.status !== "ready") {
    return (
      <div className="flex flex-col gap-4">
        {backButton}
        {load.status === "error" ? (
          <div
            ref={errorPanel}
            role="group"
            aria-label={t("g4.detail.loadError")}
            aria-busy={isRetryingLoad || undefined}
            tabIndex={-1}
            className={cx("rounded-eb-xl", FOCUS_RING)}
          >
            <ErrorState
              title={t("g4.detail.loadError")}
              description={isRetryingLoad ? "" : t(load.error)}
              onRetry={retry}
            />
          </div>
        ) : (
          <p className="rounded-eb-xl bg-surface p-6 text-sm text-ink-secondary shadow-eb-card" role="status">
            {t("common.loading")}
          </p>
        )}
      </div>
    );
  }

  const { item, submission, caseDetail } = load.detail;
  const existing = item.existingFeedback ?? savedFeedback;
  const status = existing && !item.existingFeedback ? "REVIEWED" : getSubmissionQueueStatus(item);
  const routeStatus = t(status === "PENDING" ? "g4.queue.status.pending"
    : status === "REFLECTED" ? "g4.queue.status.reflected" : "g4.queue.status.reviewed");
  const reflectionText = item.reflectionText || submission.reflectionText;

  return (
    <div className="flex min-w-0 flex-col gap-5 pb-6">
      {backButton}
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card">
        <div className="min-w-0 space-y-2">
          <LearningModeBadge mode="review">{t("g4.queue.modes.review")}</LearningModeBadge>
          <h2 ref={title} tabIndex={-1} className="text-xl leading-tight font-semibold wrap-anywhere text-ink outline-none">{item.caseTitle}</h2>
          <p className="text-sm font-medium wrap-anywhere text-ink">{item.studentName}</p>
          <p className="flex flex-wrap gap-x-3 text-sm wrap-anywhere text-ink-secondary">
            <span>{[item.courseCode, item.courseName].filter(Boolean).join(" · ")}</span>
            <time dateTime={item.submittedAt} className="tabular-nums">{formatSubmissionDate(item.submittedAt)}</time>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {Boolean(item.isLate ?? submission.isLate) && (
            <StatusPill tone="warning">{t("g4.queue.badges.late")}</StatusPill>
          )}
          <StatusPill tone={status === "PENDING" ? "warning" : "success"}>{routeStatus}</StatusPill>
        </div>
      </header>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
        <section className="min-w-0 space-y-4 rounded-eb-xl bg-surface p-5 shadow-eb-card" aria-labelledby="submission-details-heading">
          <h2 id="submission-details-heading" className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink">{t("g4.queue.inspector.submissionDetails")}</h2>
          <ol role="list" className="space-y-3">
            {([
              { key: "analysisTitle", value: submission.studentAnalysis, required: false },
              { key: "solutionTitle", value: submission.proposedSolution, required: true },
              { key: "reasoningTitle", value: submission.reasoningText, required: true },
            ] as const).map(({ key, value, required }, index) => (
              <li key={key} className="flex min-w-0 items-start gap-3 rounded-eb-lg bg-canvas p-4">
                <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-eb-md bg-selected text-sm font-medium tabular-nums text-link">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-medium text-ink">{t(`g4.queue.inspector.${key}`).replace(/^\d+\.\s*/, "")}</h3>
                    <StatusPill tone="neutral">{t(required ? "caseReview.required" : "g4.detail.optional")}</StatusPill>
                  </div>
                  <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink-secondary">
                    {value?.trim() ? value : t("g4.queue.inspector.emptyAnalysis")}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {(caseDetail.contextText || caseDetail.problemText) && (
          <aside className="min-w-0 self-start space-y-4 rounded-eb-xl bg-surface p-5 shadow-eb-card" aria-labelledby="submission-context-heading">
            <h2 id="submission-context-heading" className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink">{t("g4.detail.caseContext")}</h2>
            {caseDetail.problemText && <SubmissionText label={t("g4.detail.caseProblem")} text={caseDetail.problemText} />}
            {caseDetail.contextText && <SubmissionText label={t("g5.reviewStudy.contextTitle")} text={caseDetail.contextText} />}
          </aside>
        )}

        <section className="min-w-0 space-y-4 rounded-eb-xl bg-surface p-5 shadow-eb-card lg:col-start-1" aria-labelledby="submission-feedback-heading" aria-busy={isSending}>
          <h2 id="submission-feedback-heading" className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink">{t("g4.queue.inspector.composerTitle")}</h2>
          {sendSucceeded && <p className="text-sm text-success-text" role="status">{t("g4.queue.inspector.feedbackSuccess")}</p>}
          {sendError && <p className="text-sm text-error-text" role="alert">{t("g4.queue.inspector.feedbackFailed", { error: t(sendError) })}</p>}
          {needsRefresh && (
            <div className="flex flex-wrap items-center gap-3" role="status">
              <p className="text-sm text-ink-secondary">{t("g4.detail.refreshNotice")}</p>
              <Button variant="secondary" size="sm" onClick={retry}>{t("states.error.retry")}</Button>
            </div>
          )}
          {existing ? (
            <>
              <SubmissionText label={t("g4.queue.inspector.previousFeedback")} text={existing.feedbackText} />
              <p className="text-sm text-ink-secondary">{t("g4.queue.inspector.sentAt", { time: formatSubmissionDate(existing.createdAt) })}</p>
            </>
          ) : !writeCompleted ? (
            <form className="space-y-3" onSubmit={(event) => void submitFeedback(event)} noValidate>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-eb-md bg-canvas px-3 py-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <AiOriginBadge type="assisted" className="shrink-0 whitespace-nowrap">
                    {t("g5.common.aiAssisted")}
                  </AiOriginBadge>
                  <span className="text-xs leading-4 text-ink-secondary">
                    {t("g4.aiSuggest.zeroGradingHint")}
                  </span>
                </div>
                <Button
                  ref={suggestButton}
                  variant="secondary"
                  size="sm"
                  leadingIcon={Sparkles}
                  disabled={isSuggesting || isSending}
                  onClick={() => void handleSuggestFeedback()}
                >
                  {isSuggesting
                    ? `${t("g4.aiSuggest.generating")} (${suggestElapsedSeconds}s)`
                    : t("g4.aiSuggest.button")}
                </Button>
              </div>
              {suggestNotice && <p className="text-xs text-link" role="status">{suggestNotice}</p>}
              {suggestError && <p className="text-xs text-error-text" role="alert">{t(suggestError)}</p>}
              <Field
                ref={input}
                multiline
                required
                disabled={isSending || isSuggesting}
                maxLength={FEEDBACK_MAX_LENGTH}
                label={t("g4.detail.feedbackLabel")}
                placeholder={t("g4.detail.feedbackPlaceholder")}
                value={feedbackText}
                helper={t("g4.detail.characterCount", { count: feedbackText.length, max: FEEDBACK_MAX_LENGTH })}
                error={invalidLength ? (
                  <span className="text-error-text">
                    {t("g4.detail.feedbackLength", { min: FEEDBACK_MIN_LENGTH, max: FEEDBACK_MAX_LENGTH })}
                  </span>
                ) : undefined}
                onChange={(event) => {
                  setFeedbackText(event.target.value);
                  setInvalidLength(false);
                }}
              />
              <div className="flex justify-end">
                <Button ref={submitButton} type="submit" variant="primary" leadingIcon={Send} disabled={isSending || isSuggesting}>
                  {t(isSending ? "g4.queue.inspector.submittingFeedback" : "g4.detail.sendFeedback")}
                </Button>
              </div>
              <NoticeBanner tone="important" compact>{t("g4.detail.oneSendNotice")}</NoticeBanner>
            </form>
          ) : null}
        </section>

        {reflectionText && (
          <section className="min-w-0 rounded-eb-xl bg-surface p-5 shadow-eb-card lg:col-start-1" aria-label={t("g4.queue.inspector.reflectionTitle")}>
            <SubmissionText label={t("g4.queue.inspector.reflectionTitle")} text={reflectionText} />
          </section>
        )}
      </div>
    </div>
  );
}
