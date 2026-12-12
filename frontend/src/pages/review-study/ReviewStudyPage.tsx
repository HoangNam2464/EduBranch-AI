/**
 * Review Study · Unified Split-Pane Student Workspace.
 *
 * Route: /student/cases/:caseId/review-study
 *
 * Desktop (>= 1024px): Sticky Left Reference Pane (Case Context & Problem Prompt rendered ONCE)
 * paired with Right Workspace Pane (Pre-submission writing form with draft autosave, OR
 * Post-submission unified status, instant in-place Socratic Challenge modal, Lecturer Qualitative
 * Feedback, Post-Feedback Reflection composer, and read-only submitted work).
 * Mobile (< 1024px): 2-tab switcher ("Bối cảnh tình huống" | "Bài làm / Nhận xét & Phản tư").
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import { isAxiosError } from "axios";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  MessageSquareText,
  PenLine,
  UserCheck,
} from "lucide-react";
import {
  AiOriginBadge,
  Button,
  FOCUS_RING,
  Field,
  LearningModeBadge,
  NoticeBanner,
  SPRING_PILL,
  StatusPill,
  cx,
} from "@/components/ds";
import { SubmissionBadge, type SubmissionStatus } from "@/components/ds/SubmissionBadge";
import { ErrorState } from "@/components/feedback";
import { formatDateTime, isValidDate } from "@/components/feedback/stateFormat";
import { useShellHeader, useShellNavContext, useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { PlayerError } from "@/pages/branching/BranchingCasePlayerPage";
import { Card, CardTitle } from "@/pages/branching/components/parts";
import { errorMessage, loadStudentCase, useLoad } from "@/pages/branching/components/useStudentCase";
import { BarButton } from "@/pages/branching/ReflectionPage";
import { ChallengeDialog } from "@/pages/challenge/ChallengeSupportPage";
import { canWriteReflection, mapErrorToI18nKey } from "@/pages/feedback/reviewFeedbackLogic";
import {
  buildReviewDraftStorageKey,
  readReviewDraft,
  removeReviewDraft,
  writeReviewDraft,
} from "@/pages/review-study/reviewDraftStorage";
import { PATHS, buildPath } from "@/routes/paths";
import { getRememberedChallengeSessionId } from "@/services/challengeSupportService";
import {
  PROPOSED_SOLUTION_MAX_LENGTH,
  PROPOSED_SOLUTION_MIN_LENGTH,
  REASONING_MAX_LENGTH,
  REASONING_MIN_LENGTH,
  REFLECTION_MAX_LENGTH,
  REFLECTION_MIN_LENGTH,
  STUDENT_ANALYSIS_MAX_LENGTH,
  reviewStudyService,
} from "@/services/reviewStudyService";
import { useAuthStore } from "@/stores/authStore";
import type { Case, Course, LecturerFeedback, ReviewStudySubmission } from "@/types";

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
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <div className="h-[520px] rounded-eb-xl bg-surface motion-safe:animate-pulse lg:col-span-5" />
        <div className="h-[580px] rounded-eb-xl bg-surface motion-safe:animate-pulse lg:col-span-7" />
      </div>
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
    <Card className="gap-3.5">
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
          className={`min-h-[112px] w-full resize-y rounded-eb-md border px-4 py-3 text-[15px] leading-6 text-ink outline-none transition-colors placeholder:text-ink-muted focus:shadow-eb-focus disabled:bg-surface-muted disabled:text-ink-secondary ${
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
          <span id={`${id}-count`} className="text-[12px] leading-4 tabular-nums text-ink-secondary">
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
  const { t } = useTranslation();
  const answerId = useId();
  const answerRef = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);

  useLayoutEffect(() => {
    const answer = answerRef.current;
    if (!answer) return;

    const measure = () => {
      const lineHeight = Number.parseFloat(window.getComputedStyle(answer).lineHeight);
      setHasOverflow(answer.scrollHeight > 4 * lineHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(answer);
    return () => observer.disconnect();
  }, [value]);

  return (
    <Card className="gap-3">
      <CardTitle>{title}</CardTitle>
      <div className="flex flex-col gap-2 rounded-eb-lg bg-canvas p-4">
        <div id={answerId} className={cx(!expanded && "max-h-24 overflow-hidden")}>
          <p ref={answerRef} className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-line text-ink">
            {value && value.trim().length > 0 ? (
              value
            ) : (
              <span className="text-ink-secondary italic">{emptyFallback ?? "—"}</span>
            )}
          </p>
        </div>
        {hasOverflow && (
          <button
            type="button"
            aria-controls={answerId}
            aria-expanded={expanded}
            aria-label={t(expanded ? "g5.feedback.collapseText" : "g5.feedback.expandText", { title })}
            className={cx("self-start cursor-pointer rounded-sm text-[13px] font-medium text-link", FOCUS_RING)}
            onClick={() => setExpanded((previous) => !previous)}
          >
            {t(expanded ? "g5.common.showLess" : "g5.common.showMore")}
          </button>
        )}
      </div>
    </Card>
  );
}

function Workspace({ ctx }: { ctx: ReviewStudyWorkspaceContext }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const reduced = useReducedMotion() ?? false;
  const { caseData, course, initialSubmission } = ctx;
  const courseDetailPath = course?.id
    ? buildPath(PATHS.STUDENT.COURSE_DETAIL, { courseId: course.id })
    : null;

  useShellTitle(caseData.title);
  useShellHeader({
    back: {
      to: courseDetailPath ?? PATHS.STUDENT.COURSES,
      label: course?.courseCode || course?.name || t("shell.titles.myCourses"),
    },
    crumbs: [
      { label: t("shell.titles.myCourses"), to: PATHS.STUDENT.COURSES },
      ...(course
        ? [
            {
              label: course.courseCode || course.name,
              ...(courseDetailPath ? { to: courseDetailPath } : {}),
            },
          ]
        : []),
      { label: caseData.title },
    ],
  });

  const userId = useAuthStore((s) => s.user?.id ?? "");
  const caseVersion = caseData.version ?? 1;
  const draftIdentity = buildReviewDraftStorageKey(userId, caseData.id, caseVersion);

  const [submission, setSubmission] = useState<ReviewStudySubmission | null>(initialSubmission);
  useShellNavContext({ reviewSubmissionId: submission?.id ?? null });

  const wantsFeedbackFocus =
    searchParams.get("section") === "feedback" || location.hash === "#feedback";

  const [mobileTab, setMobileTab] = useState<"prompt" | "workspace">(() =>
    initialSubmission !== null || wantsFeedbackFocus ? "workspace" : "prompt",
  );

  // Pre-submission draft form state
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

  const persistDraft = useCallback(() => {
    if (submittedRef.current || !userId) return;
    if (useAuthStore.getState().user?.id !== userId) return;
    writeReviewDraft(userId, caseData.id, caseVersion, latestDraftRef.current);
  }, [userId, caseData.id, caseVersion]);

  useEffect(() => {
    if (submission !== null || !userId) return;
    const timer = window.setTimeout(persistDraft, 250);
    return () => {
      window.clearTimeout(timer);
    };
  }, [analysis, solution, reasoning, submission, userId, persistDraft]);

  useEffect(() => {
    window.addEventListener("pagehide", persistDraft);
    return () => {
      window.removeEventListener("pagehide", persistDraft);
      persistDraft();
    };
  }, [persistDraft]);

  const hasUnsavedDraftText =
    submission === null &&
    (analysis.trim().length > 0 || solution.trim().length > 0 || reasoning.trim().length > 0);

  useEffect(() => {
    if (!hasUnsavedDraftText || typeof window === "undefined") return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      persistDraft();
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedDraftText, persistDraft]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{ solution?: string; reasoning?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [closedByServer, setClosedByServer] = useState(false);

  // Instant Socratic Challenge modal state
  const [challengeOpen, setChallengeOpen] = useState(false);

  // Post-submission Lecturer Feedback & Reflection state
  const [feedback, setFeedback] = useState<LecturerFeedback | null>(null);
  const [feedbackLoading, setFeedbackLoading] = useState<boolean>(initialSubmission !== null);
  const [feedbackError, setFeedbackError] = useState<boolean>(false);
  const [feedbackErrorCode, setFeedbackErrorCode] = useState<number | string | undefined>(undefined);
  const feedbackSeqRef = useRef(0);

  const loadFeedback = useCallback(async (subId: string) => {
    const seq = ++feedbackSeqRef.current;
    setFeedbackLoading(true);
    setFeedbackError(false);
    setFeedbackErrorCode(undefined);
    try {
      const fb = await reviewStudyService.getFeedback(subId);
      if (feedbackSeqRef.current !== seq) return;
      setFeedback(fb);
      setFeedbackLoading(false);
    } catch (fbErr: unknown) {
      if (feedbackSeqRef.current !== seq) return;
      setFeedbackLoading(false);
      setFeedbackError(true);
      setFeedbackErrorCode(isAxiosError(fbErr) ? fbErr.response?.status : undefined);
    }
  }, []);

  useEffect(() => {
    if (!submission?.id) {
      setFeedback(null);
      setFeedbackLoading(false);
      setFeedbackError(false);
      return;
    }
    void loadFeedback(submission.id);
  }, [submission?.id, loadFeedback]);

  // Post-feedback Reflection composer state
  const [reflection, setReflection] = useState("");
  const [isSendingReflection, setIsSendingReflection] = useState(false);
  const [reflectionSendError, setReflectionSendError] = useState<string | undefined>(undefined);
  const [reflectionSendSuccess, setReflectionSendSuccess] = useState(false);
  const sendingReflectionRef = useRef(false);
  const activeVisitRef = useRef(false);

  useLayoutEffect(() => {
    activeVisitRef.current = true;
    return () => {
      activeVisitRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!wantsFeedbackFocus || !submission) return;
    setMobileTab("workspace");
    if (typeof document === "undefined") return;
    const frame = window.requestAnimationFrame(() => {
      const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
      document
        .getElementById("feedback")
        ?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [wantsFeedbackFocus, submission]);

  const dueAt = caseData.dueAt ?? null;
  const latePolicy = caseData.latePolicy ?? "ALLOW_LATE_WITH_TAG";
  const isPastDue = Boolean(dueAt && Date.now() > new Date(dueAt).getTime());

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
      setMobileTab("workspace");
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
            setMobileTab("workspace");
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
  const reflected =
    submission !== null &&
    (submission.submissionStatus === "REFLECTED" || submission.reflectionStatus === "SUBMITTED");
  const canReflect =
    submission !== null &&
    canWriteReflection(
      submission.submissionStatus,
      submission.reflectionStatus,
      feedback,
      feedbackError || feedbackLoading,
    );

  async function handleSubmitPostFeedbackReflection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!submission) return;
    const value = reflection.trim();
    if (
      !canReflect ||
      sendingReflectionRef.current ||
      value.length < REFLECTION_MIN_LENGTH ||
      value.length > REFLECTION_MAX_LENGTH
    ) {
      return;
    }
    const belongsToVisit = () =>
      activeVisitRef.current &&
      useAuthStore.getState().user?.id === submission.studentId &&
      useAuthStore.getState().user?.role === "STUDENT";
    if (!belongsToVisit()) return;

    sendingReflectionRef.current = true;
    setIsSendingReflection(true);
    setReflectionSendError(undefined);
    try {
      const updated = await reviewStudyService.submitReflection(submission.id, value);
      if (!belongsToVisit()) return;
      if (
        updated.id !== submission.id ||
        updated.studentId !== submission.studentId ||
        updated.caseId !== submission.caseId ||
        updated.submissionStatus !== "REFLECTED" ||
        updated.reflectionStatus !== "SUBMITTED"
      ) {
        setReflectionSendError("g5.feedback.errors.generic");
        return;
      }
      setSubmission(updated);
      setReflectionSendSuccess(true);
      setReflection("");
    } catch (error) {
      if (belongsToVisit()) setReflectionSendError(mapErrorToI18nKey(error));
    } finally {
      sendingReflectionRef.current = false;
      if (belongsToVisit()) setIsSendingReflection(false);
    }
  }

  const resolvedLecturerName = feedback?.lecturerName?.trim() || course?.lecturerName?.trim() || null;

  return (
    <div className="flex flex-col gap-4 pb-6">
      {deadlineClosed && (
        <NoticeBanner
          tone="warning"
          data-testid="review-study-deadline-closed-banner"
          title={t("g5.deadline.closedTitle")}
        >
          {dueAt ? t("g5.deadline.closedBody", { dueAt: formatSubmissionDate(dueAt) }) : undefined}
        </NoticeBanner>
      )}

      {successBanner && (
        <NoticeBanner tone="success">
          <span className="font-medium">{successBanner}</span>
        </NoticeBanner>
      )}

      {apiError && (
        <NoticeBanner tone="error" title={t("g5.reviewStudy.submitFailedGeneric")}>
          {apiError}
        </NoticeBanner>
      )}

      {/* Mobile (< lg) 2-Tab Switcher */}
      <div
        role="tablist"
        aria-label={caseData.title}
        className="flex items-center gap-1 rounded-eb-xl bg-surface p-1.5 shadow-eb-card lg:hidden"
      >
        {(
          [
            { id: "prompt" as const, label: t("g5.reviewStudy.contextTitle") },
            {
              id: "workspace" as const,
              label: isSubmitted ? t("g5.feedback.title") : t("nav.studentReview.work"),
            },
          ]
        ).map((tab) => {
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileTab(tab.id)}
              className={cx(
                "relative flex h-9 flex-1 cursor-pointer items-center justify-center rounded-eb-md px-3 text-[13px] leading-4 font-medium whitespace-nowrap transition-colors",
                active ? "text-ink-inverse" : "text-ink-secondary hover:bg-canvas hover:text-ink",
                FOCUS_RING,
              )}
            >
              {active && (
                <motion.span
                  aria-hidden="true"
                  layoutId={reduced ? undefined : "review-study-mobile-tab"}
                  transition={SPRING_PILL}
                  className="pointer-events-none absolute inset-0 rounded-eb-md bg-primary shadow-xs"
                />
              )}
              <span className="relative z-10 truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Responsive Split-Pane Grid: Sticky Left Reference (5 cols) + Right Workspace (7 cols) */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-start">
        {/* LEFT STICKY REFERENCE PANE — Case Context & Problem Prompt rendered ONCE */}
        <aside
          aria-label={t("g5.reviewStudy.contextTitle")}
          className={cx(
            "min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:col-span-5 lg:flex lg:max-h-[calc(100vh-116px)] lg:overflow-y-auto lg:[scrollbar-width:thin]",
            mobileTab === "prompt" ? "flex" : "hidden",
          )}
        >
          <Card className="gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <LearningModeBadge mode="review">{t("g5.common.modeReview")}</LearningModeBadge>
              {course?.courseCode && (
                <StatusPill tone="info" size="xs">
                  {course.courseCode}
                </StatusPill>
              )}
              <StatusPill tone="neutral" size="xs">
                {t("g5.common.notGraded")}
              </StatusPill>
            </div>

            <div className="flex flex-col gap-1.5">
              <h2 className="text-[18px] leading-6 font-semibold tracking-[-0.015em] text-ink">
                {caseData.title}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] leading-4 text-ink-secondary">
                {course && (
                  <Link
                    to={courseDetailPath ?? PATHS.STUDENT.COURSES}
                    className={cx("inline-flex items-center gap-1.5 font-medium hover:text-link hover:underline", FOCUS_RING)}
                  >
                    <BookOpen size={13} className="shrink-0 text-link" aria-hidden="true" />
                    <span className="truncate">{course.name}</span>
                  </Link>
                )}
                {course?.lecturerName && (
                  <span className="inline-flex items-center gap-1">
                    <UserCheck size={13} className="shrink-0 text-link" aria-hidden="true" />
                    <span>{course.lecturerName}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-eb-md bg-canvas px-3 py-2 text-[12px] leading-4 text-ink-secondary">
              <Calendar size={13} className="shrink-0 text-ink-secondary" aria-hidden="true" />
              <span>
                {dueAt
                  ? `${t("g5.deadline.label")}: ${formatSubmissionDate(dueAt)} · ${t(
                      latePolicy === "CLOSE_AFTER_DEADLINE"
                        ? "g5.deadline.policyCloseAfter"
                        : "g5.deadline.policyAllowLate",
                    )}`
                  : `${t("g5.deadline.label")}: ${t("g5.deadline.none")}`}
              </span>
            </div>

            {caseData.problemText && (
              <div className="flex flex-col gap-1.5 rounded-eb-lg bg-selected p-4">
                <span className="text-[12px] leading-4 font-semibold text-link">
                  {t("g5.reviewStudy.problem")}
                </span>
                <p className="max-w-[68ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-line text-ink">
                  {caseData.problemText}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <h3 className="text-[13px] leading-5 font-semibold text-ink">
                {t("g5.reviewStudy.contextTitle")}
              </h3>
              <p className="max-w-[68ch] text-[15px] leading-[1.7] wrap-anywhere whitespace-pre-line text-ink">
                {caseData.contextText ?? caseData.description ?? "—"}
              </p>
            </div>

            <div className="pt-1 lg:hidden">
              <Button
                variant="secondary"
                size="sm"
                trailingIcon={ArrowRight}
                className="w-full"
                onClick={() => setMobileTab("workspace")}
              >
                {isSubmitted ? t("g5.feedback.title") : t("nav.studentReview.work")}
              </Button>
            </div>
          </Card>
        </aside>

        {/* RIGHT WORKSPACE PANE — Pre-Submission Editor OR Unified Post-Submission Workspace */}
        <div
          className={cx(
            "min-w-0 flex-col gap-5 lg:col-span-7 lg:flex",
            mobileTab === "workspace" ? "flex" : "hidden",
          )}
        >
          {isSubmitted && submission && badge ? (
            <>
              {/* 1. Submission Status & Instant Socratic Challenge Header Card */}
              <Card className="gap-4" data-testid="review-study-status-banner">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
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
                        className="mt-1 text-[12.5px] leading-5 text-ink-secondary"
                      >
                        {t(mapReviewSubmissionNoticeKey(submission.submissionStatus))}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 text-[12px] leading-4 tabular-nums text-ink-secondary">
                    <Clock size={14} className="shrink-0 text-ink-secondary" />
                    <span>
                      {t("g5.reviewStudy.submittedAt", {
                        time: formatSubmissionDate(submission.submittedAt),
                      })}
                    </span>
                  </div>
                </div>

                {/* Instant In-Place Socratic Challenge Action Bar */}
                <div
                  data-testid="review-study-challenge-cta"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-eb-lg bg-canvas px-4 py-3"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span data-testid="review-study-challenge-badge">
                        <AiOriginBadge type="assisted" className="whitespace-nowrap">
                          {t("g5.common.aiAssisted")}
                        </AiOriginBadge>
                      </span>
                      <span className="text-[13px] leading-5 font-medium text-ink">
                        {t("g5.challenge.title")}
                      </span>
                    </div>
                    <p
                      id="review-study-challenge-help"
                      data-testid="review-study-challenge-caption"
                      className="text-[12px] leading-4 text-ink-secondary"
                    >
                      {t("g5.review.challengeNote")}
                    </p>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    leadingIcon={MessageSquare}
                    onClick={() => setChallengeOpen(true)}
                    aria-describedby="review-study-challenge-help"
                    data-testid="review-study-open-challenge"
                    className="shrink-0"
                  >
                    {t("g5.review.openChallenge")}
                  </Button>
                </div>
              </Card>

              {/* 2. Unified Lecturer Qualitative Feedback & Post-Feedback Reflection Card (#feedback) */}
              <Card className="gap-4">
                <div id="feedback" className="scroll-mt-6 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquareText aria-hidden="true" size={18} className="shrink-0 text-link" />
                    <CardTitle>{t("g5.feedback.lecturerFeedbackTitle")}</CardTitle>
                  </div>
                  {resolvedLecturerName && (
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] leading-4 font-medium text-ink-secondary">
                      <UserCheck size={13} className="shrink-0 text-link" aria-hidden="true" />
                      <span>{t("g5.review.lecturerFeedbackBy", { name: resolvedLecturerName })}</span>
                    </span>
                  )}
                </div>

                {feedbackLoading ? (
                  <div
                    role="status"
                    aria-label={t("common.loading")}
                    className="h-24 animate-pulse rounded-eb-lg bg-surface-muted"
                  />
                ) : feedbackError ? (
                  <ErrorState
                    framed={false}
                    errorCode={feedbackErrorCode}
                    onRetry={() => void loadFeedback(submission.id)}
                  />
                ) : feedback ? (
                  <div className="flex flex-col gap-2.5">
                    <div className="rounded-eb-lg bg-selected p-4">
                      <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                        {feedback.feedbackText}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] leading-4 text-ink-secondary">
                      <span>{t("g5.feedback.lecturerFeedbackNotice")}</span>
                      {feedback.createdAt && (
                        <span className="tabular-nums">
                          {t("g5.feedback.feedbackSentAt", {
                            time: formatSubmissionDate(feedback.updatedAt ?? feedback.createdAt),
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3 rounded-eb-lg bg-canvas px-4 py-3.5 text-[13.5px] leading-5 text-ink-secondary">
                    <Clock aria-hidden="true" size={17} className="mt-0.5 shrink-0 text-link" />
                    <div className="flex flex-col gap-0.5">
                      <p className="font-medium text-ink">{t("g5.feedback.pendingTitle")}</p>
                      <p>{t("g5.feedback.pendingBody")}</p>
                    </div>
                  </div>
                )}

                {/* Embedded Post-Feedback Reflection Section */}
                <div className="flex flex-col gap-3 border-t border-line-soft pt-4" aria-busy={isSendingReflection}>
                  <div className="flex items-center gap-2">
                    <PenLine aria-hidden="true" size={16} className="shrink-0 text-link" />
                    <h3 className="text-[15px] leading-5 font-semibold text-ink">
                      {t("g5.feedback.reflectionTitle")}
                    </h3>
                  </div>

                  {reflectionSendError && (
                    <p role="alert" className="text-[13px] leading-5 text-error-text">
                      {t(reflectionSendError)}
                    </p>
                  )}
                  {reflectionSendSuccess && (
                    <p role="status" className="text-[13px] leading-5 text-success-text">
                      {t("g5.feedback.reflectionSuccess")}
                    </p>
                  )}

                  {reflected ? (
                    <div className="flex flex-col gap-2.5">
                      <p className="flex items-center gap-2 rounded-eb-md bg-success-bg px-3.5 py-2.5 text-[13px] leading-5 text-success-text">
                        <CheckCircle2 aria-hidden="true" size={16} className="shrink-0" />
                        <span>{t("g5.feedback.reflectionSubmittedNotice")}</span>
                      </p>
                      <div className="rounded-eb-lg bg-canvas p-4">
                        <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                          {submission.reflectionText || "—"}
                        </p>
                      </div>
                      {submission.reflectionSubmittedAt && (
                        <p className="text-[12px] leading-4 tabular-nums text-ink-secondary">
                          {t("g5.feedback.reflectionSubmittedAt", {
                            time: formatSubmissionDate(submission.reflectionSubmittedAt),
                          })}
                        </p>
                      )}
                    </div>
                  ) : canReflect ? (
                    <form
                      className="flex flex-col gap-3"
                      onSubmit={(event) => void handleSubmitPostFeedbackReflection(event)}
                    >
                      <Field
                        multiline
                        label={t("g5.feedback.reflectionDescription")}
                        placeholder={t("g5.feedback.reflectionPlaceholder")}
                        value={reflection}
                        disabled={isSendingReflection}
                        onChange={(event) => setReflection(event.target.value)}
                        helper={t("g5.feedback.reflectionHelper", {
                          current: reflection.length,
                          max: REFLECTION_MAX_LENGTH,
                        })}
                        maxLength={REFLECTION_MAX_LENGTH}
                      />
                      <div className="flex justify-end">
                        <Button
                          type="submit"
                          variant="primary"
                          disabled={
                            isSendingReflection || reflection.trim().length < REFLECTION_MIN_LENGTH
                          }
                        >
                          {t(
                            isSendingReflection
                              ? "g5.feedback.submittingReflection"
                              : "g5.feedback.submitReflection",
                          )}
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2.5 rounded-eb-md bg-canvas px-3.5 py-2.5 text-[13px] leading-5 text-ink-secondary">
                      <Lock aria-hidden="true" size={15} className="shrink-0" />
                      <span>{t("g5.feedback.reflectionLockedNotice")}</span>
                    </div>
                  )}
                </div>
              </Card>

              {/* 3. Submitted Student Work (Read-Only) */}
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
              {/* Pre-Submission Calm Guidance & Single-Submission Notice */}
              <NoticeBanner tone="info" compact title={t("g5.reviewStudy.requirementsTitle")}>
                <div className="flex flex-col gap-1">
                  <span>{t("g5.reviewStudy.requirement.solution")}</span>
                  <span>{t("g5.reviewStudy.requirement.reasoning")}</span>
                  <span className="font-medium text-ink">{t("g5.reviewStudy.oneSubmissionNote")}</span>
                </div>
              </NoticeBanner>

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

              <Card className="flex-row flex-wrap items-center justify-between gap-4">
                <BarButton
                  variant="outline"
                  onClick={() => navigate(courseDetailPath ?? PATHS.STUDENT.COURSES)}
                >
                  {t("g5.reviewStudy.back")}
                </BarButton>
                <p className="min-w-0 flex-1 text-center text-[12px] leading-4 text-ink-secondary">
                  {t("g5.reviewStudy.finalNote")}
                </p>
                <BarButton
                  variant="primary"
                  disabled={isSubmitting || deadlineClosed}
                  onClick={() => void handleSubmit()}
                >
                  {isSubmitting ? t("g5.reviewStudy.submitting") : t("g5.reviewStudy.submit")}
                </BarButton>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* Instant In-Place Socratic Challenge Modal for Review Study */}
      {submission && (
        <ChallengeDialog
          open={challengeOpen}
          onClose={() => setChallengeOpen(false)}
          reviewSubmissionId={submission.id}
          caseId={caseData.id}
          caseContext={caseData.problemText ?? caseData.contextText}
          decision={submission.proposedSolution}
          reasoning={submission.reasoningText}
          existingSessionId={getRememberedChallengeSessionId(submission.id)}
        />
      )}
    </div>
  );
}
