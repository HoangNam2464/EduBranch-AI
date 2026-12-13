/**
 * Branching Study · Unified Phase 2 & Phase 3 Workspace (`Journey Review & Reflection`).
 *
 * Consequences of each chosen option are revealed only here, after the attempt is completed.
 * Consolidates full Case Study context, inline Attempt Switcher, retrospective reasoning,
 * instant in-place Socratic Challenge (`ChallengeDialog`), Lecturer Qualitative Feedback,
 * and Phase 3 Post-Journey Reflection & Retry into one focused academic workspace.
 * No ReactFlow tree is shown on student screens.
 */
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Clock,
  Flag,
  GitBranch,
  Lock,
  MessageSquare,
  MessageSquareText,
  PenLine,
  RotateCcw,
} from "lucide-react";
import {
  AiOriginBadge,
  Button,
  FOCUS_RING,
  Field,
  LearningModeBadge,
  NoticeBanner,
  OptionCard,
  StatusPill,
  cleanOptionContent,
  cx,
  optionLetterAt,
  resolveNodeOptionLetter,
} from "@/components/ds";
import { ErrorState } from "@/components/feedback";
import { useShellHeader, useShellNavContext, useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { ActionError, PlayerError } from "@/pages/branching/BranchingCasePlayerPage";
import { NewAttemptDialog } from "@/pages/branching/components/NewAttemptDialog";
import {
  AccordionSection,
  Card,
  CardTitle,
  CaseCover,
  InfoPanel,
  SectionPill,
  SubPanel,
} from "@/pages/branching/components/parts";
import { errorCode, formatAttemptTime, loadAttempt, useLoad } from "@/pages/branching/components/useStudentCase";
import { isReflectionRetryDisabled } from "@/pages/branching/ReflectionPage";
import { ChallengeDialog } from "@/pages/challenge/ChallengeSupportPage";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import {
  REASONING_MAX_LENGTH,
  REASONING_MIN_LENGTH,
  REFLECTION_MAX_LENGTH,
  branchingAttemptService,
} from "@/services/branchingAttemptService";
import { getRememberedChallengeSessionId } from "@/services/challengeSupportService";
import type { AttemptDetail, AttemptStep, AttemptSummary, CaseDetail, Course } from "@/types";

export function BranchingReviewPage() {
  const { t } = useTranslation();
  const { caseId = "", attemptId = "" } = useParams();
  const [state, reload] = useLoad(() => loadAttempt(caseId, attemptId), [caseId, attemptId]);
  const readyData = state.status === "ready" ? state.data : null;
  const courseDetailPath = readyData?.course?.id
    ? buildPath(PATHS.STUDENT.COURSE_DETAIL, { courseId: readyData.course.id })
    : null;

  useShellTitle(readyData ? readyData.caseData.title : t("g5.review.pageTitle"));
  useShellNavContext(attemptId ? { attemptId } : {});
  useShellHeader(
    readyData
      ? {
          back: {
            to: buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId }),
            label: t("g5.review.backToCase"),
          },
          crumbs: [
            { label: t("shell.titles.myCourses"), to: PATHS.STUDENT.COURSES },
            ...(readyData.course
              ? [
                  {
                    label: readyData.course.courseCode || readyData.course.name,
                    ...(courseDetailPath ? { to: courseDetailPath } : {}),
                  },
                ]
              : []),
            {
              label: readyData.caseData.title,
              to: buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId }),
            },
            { label: t("g5.review.pageTitle") },
          ],
        }
      : null,
  );

  if (state.status === "loading") return <ReviewSkeleton />;
  if (state.status === "error") return <PlayerError code={state.code} at={state.at} onRetry={reload} />;

  const { attempt, caseData, course } = state.data;
  if (!attempt.completed) {
    return (
      <ErrorState
        icon={GitBranch}
        title={t("g5.review.notCompletedTitle")}
        description={
          <>
            {t("g5.review.notCompletedDescription")}{" "}
            <Link
              to={buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId })}
              className={cx("rounded-sm text-link underline", FOCUS_RING)}
            >
              {t("g5.review.backToCase")}
            </Link>
          </>
        }
      />
    );
  }

  return (
    <ReviewContent
      caseId={caseId}
      caseData={caseData}
      attempt={attempt}
      course={course}
      onSaved={reload}
    />
  );
}

function ReviewSkeleton() {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-label={t("g5.common.loading")}
      className="h-[600px] rounded-eb-xl bg-surface motion-safe:animate-pulse"
    />
  );
}

function resolveStepOptionLetter(caseData: CaseDetail, step: AttemptStep): string | null {
  if (typeof step.selectedOptionIndex === "number" && step.selectedOptionIndex >= 0) {
    return optionLetterAt(step.selectedOptionIndex);
  }
  const node = caseData.nodes?.find((n) => n.id === step.nodeId);
  const matched = node?.options?.find((o) => Boolean(step.selectedOptionId && o.id === step.selectedOptionId));
  if (matched && typeof matched.optionIndex === "number" && matched.optionIndex >= 0) {
    return optionLetterAt(matched.optionIndex);
  }
  return resolveNodeOptionLetter(undefined, step.selectedOptionId, step.selectedOptionText);
}

function ReviewContent({
  caseId,
  caseData,
  attempt,
  course,
  onSaved,
}: {
  caseId: string;
  caseData: CaseDetail;
  attempt: AttemptDetail;
  course?: Course;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const steps = attempt.steps;
  const [open, setOpen] = useState<number | null>(steps.length > 0 ? 0 : null);
  const [pivotalNotice, setPivotalNotice] = useState<string | null>(null);
  const [challengeStepIndex, setChallengeStepIndex] = useState<number | null>(null);

  // Attempt switcher & maxAttempts state
  const maxAttempts = caseData.maxAttempts ?? attempt.maxAttempts ?? null;
  const [attemptsList, setAttemptsList] = useState<AttemptSummary[]>([]);
  const [attemptsCount, setAttemptsCount] = useState<number>(attempt.attemptNumber);
  const [attemptsLoading, setAttemptsLoading] = useState<boolean>(true);

  useEffect(() => {
    let alive = true;
    setAttemptsList([]);
    setAttemptsCount(attempt.attemptNumber);
    setAttemptsLoading(true);
    branchingAttemptService
      .getAttemptsByCase(caseId)
      .then((list) => {
        if (!alive || !Array.isArray(list)) return;
        setAttemptsList(list);
        const highestNumber = list.reduce((acc, item) => Math.max(acc, item.attemptNumber ?? 0), 0);
        setAttemptsCount(Math.max(attempt.attemptNumber, list.length, highestNumber));
      })
      .catch(() => {
        // Fallback to current attempt metadata if list fetch fails transiently
      })
      .finally(() => {
        if (alive) setAttemptsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [caseId, attempt.id, attempt.attemptNumber, attempt.reflectionStatus]);

  const sortedAttempts = useMemo(
    () => [...attemptsList].sort((a, b) => a.attemptNumber - b.attemptNumber),
    [attemptsList],
  );

  // Phase 3 Reflection & Retry state
  const [reflectionText, setReflectionText] = useState("");
  const [submittingReflection, setSubmittingReflection] = useState(false);
  const [reflectionError, setReflectionError] = useState<string | null>(null);
  const [retryDialogOpen, setRetryDialogOpen] = useState(false);
  const [startingRetry, setStartingRetry] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [closedByServer, setClosedByServer] = useState(false);

  useEffect(() => {
    setReflectionText("");
    setReflectionError(null);
    setRetryError(null);
    setChallengeStepIndex(null);
  }, [attempt.id]);

  // Smoothly scroll to #reflection when arriving via ?section=reflection or #reflection
  const wantsReflectionScroll =
    searchParams.get("section") === "reflection" || location.hash === "#reflection";

  useEffect(() => {
    if (!wantsReflectionScroll || typeof document === "undefined") return;
    const frame = window.requestAnimationFrame(() => {
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
      document
        .getElementById("reflection")
        ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [wantsReflectionScroll, attempt.id]);

  const reasoned = steps.filter((s) => Boolean(s.reasoningText?.trim())).length;
  const reflectionLocked = attempt.reflectionStatus === "SUBMITTED";
  const missingPivotalIndices = steps
    .map((s, idx) => (s.isPivotal && !(s.reasoningText ?? "").trim() ? idx : -1))
    .filter((idx) => idx >= 0);

  const scrollToReflectionSection = () => {
    if (!reflectionLocked && missingPivotalIndices.length > 0) {
      setOpen(missingPivotalIndices[0]);
      setPivotalNotice(t("g5.review.pivotalRequiredBanner", { count: missingPivotalIndices.length }));
      return;
    }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    document
      .getElementById("reflection")
      ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    if (!reflectionLocked) {
      window.setTimeout(() => {
        document.getElementById("reflection-text")?.focus();
      }, 150);
    }
  };

  async function handleSubmitReflection() {
    if (missingPivotalIndices.length > 0) {
      setOpen(missingPivotalIndices[0]);
      setReflectionError(t("g5.reflection.pivotalMissingError"));
      return;
    }
    if (!reflectionText.trim()) {
      setReflectionError(t("g5.reflection.required"));
      return;
    }
    setSubmittingReflection(true);
    setReflectionError(null);
    try {
      await branchingAttemptService.submitReflection(attempt.id, reflectionText.trim());
      onSaved();
    } catch (e) {
      const apiCode = isAxiosError(e) ? (e.response?.data as { code?: string } | undefined)?.code : undefined;
      if (apiCode === "PIVOTAL_REASONING_REQUIRED") {
        setReflectionError(t("g5.reflection.pivotalMissingError"));
      } else {
        setReflectionError(t("g5.reflection.submitFailed", { code: errorCode(e) ?? "—" }));
      }
    } finally {
      setSubmittingReflection(false);
    }
  }

  const dueAt = caseData.dueAt ?? null;
  const latePolicy = caseData.latePolicy ?? "ALLOW_LATE_WITH_TAG";
  const deadlineClosed =
    (Boolean(dueAt && Date.now() > new Date(dueAt).getTime()) && latePolicy === "CLOSE_AFTER_DEADLINE") ||
    closedByServer;
  const latestAttempt = sortedAttempts[sortedAttempts.length - 1];
  const capReached = maxAttempts !== null && attemptsCount >= maxAttempts;
  const retryDisabled = isReflectionRetryDisabled({
    maxAttempts,
    attemptsCount,
    attemptsLoading,
    starting: startingRetry,
    deadlineClosed,
  });

  async function handleStartNewAttempt() {
    setStartingRetry(true);
    setRetryError(null);
    try {
      await branchingAttemptService.startAttempt(caseId);
      navigate(withQuery(buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId }), { resume: 1 }));
    } catch (e) {
      const apiCode = isAxiosError(e)
        ? (e.response?.data as { code?: string; maxAttempts?: number } | undefined)?.code
        : undefined;
      const apiMax = isAxiosError(e)
        ? (e.response?.data as { maxAttempts?: number } | undefined)?.maxAttempts
        : undefined;
      if (errorCode(e) === 403 && apiCode === "DEADLINE_CLOSED") {
        setClosedByServer(true);
        setRetryError(t("g5.deadline.closedTitle"));
      } else if (errorCode(e) === 409 && apiCode === "MAX_ATTEMPTS_REACHED") {
        setAttemptsCount((prev) => Math.max(prev, apiMax ?? maxAttempts ?? prev));
        setRetryError(t("g5.player.maxAttemptsReached", { max: apiMax ?? maxAttempts ?? attemptsCount }));
      } else {
        setRetryError(t("g5.player.startFailed", { code: errorCode(e) ?? "—" }));
      }
      setStartingRetry(false);
      setRetryDialogOpen(false);
    }
  }

  const outcomeIndex = steps.length;
  const activeChallengeStep = challengeStepIndex !== null ? steps[challengeStepIndex] : null;
  const courseLink = course?.id
    ? buildPath(PATHS.STUDENT.COURSE_DETAIL, { courseId: course.id })
    : PATHS.STUDENT.COURSES;

  return (
    <div className="flex flex-col gap-4">
      {/* Top Case Context, Phase Indicator & Inline Attempt Switcher */}
      <div className="flex flex-col gap-3 rounded-eb-xl bg-surface px-5 py-4 shadow-eb-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] leading-4">
              <BookOpen size={14} className="shrink-0 text-link" aria-hidden="true" />
              <Link
                to={courseLink}
                className={cx("truncate font-medium text-ink-secondary hover:text-link hover:underline", FOCUS_RING)}
              >
                {course?.courseCode
                  ? `${course.courseCode} · ${course.name}`
                  : course?.name || t("shell.titles.myCourses")}
              </Link>
              <LearningModeBadge mode="branching">{t("g5.common.modeBranching")}</LearningModeBadge>
              <StatusPill tone="neutral" size="xs">{t("g5.common.notGraded")}</StatusPill>
            </div>
            <h2 className="text-[18px] leading-6 font-semibold tracking-[-0.015em] text-ink">
              {caseData.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12.5px] leading-4">
            <Link
              to={buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId })}
              className={cx(
                "inline-flex items-center gap-1.5 rounded-eb-md bg-canvas px-3 py-1.5 font-medium whitespace-nowrap text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink",
                FOCUS_RING,
              )}
            >
              <CircleCheck size={13} className="shrink-0 text-success" aria-hidden="true" />
              <span>{`1. ${t("g5.common.phase.experience")}`}</span>
            </Link>
            <ChevronRight size={14} className="shrink-0 text-ink-muted" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 rounded-eb-md bg-primary px-3 py-1.5 font-medium whitespace-nowrap text-ink-inverse">
              <span>{`2. ${t("g5.player.how.review.title")} & ${t("g5.player.how.reflect.title")}`}</span>
            </span>
          </div>
        </div>

        {sortedAttempts.length > 1 && (
          <nav
            aria-label={t("g5.history.listTitle")}
            className="flex flex-wrap items-center gap-1.5 border-t border-line-soft pt-3"
          >
            {sortedAttempts.map((item) => {
              const isActive = item.id === attempt.id;
              const hasFeedback =
                Boolean(item.lecturerFeedback) ||
                (isActive && Boolean(attempt.lecturerFeedback));
              const targetTo = item.completed
                ? buildPath(PATHS.STUDENT.BRANCHING_REVIEW, { caseId, attemptId: item.id })
                : withQuery(buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId }), { resume: 1 });

              return (
                <Link
                  key={item.id}
                  to={targetTo}
                  aria-current={isActive ? "page" : undefined}
                  title={hasFeedback ? t("g5.history.feedbackBadge") : undefined}
                  className={cx(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-eb-md px-3 text-[12.5px] leading-4 font-medium whitespace-nowrap transition-colors",
                    isActive
                      ? "bg-primary text-ink-inverse"
                      : "bg-canvas text-ink-secondary hover:bg-selected hover:text-primary",
                    FOCUS_RING,
                  )}
                >
                  <span>{t("g5.common.attemptN", { n: item.attemptNumber })}</span>
                  {!item.completed && <Clock size={12} aria-hidden="true" />}
                  {hasFeedback && <MessageSquareText size={13} aria-hidden="true" />}
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        <div className="flex w-full flex-col gap-5 xl:w-[360px] xl:shrink-0">
          <Card className="gap-4">
            <CaseCover
              badge={t("g5.common.attemptN", { n: attempt.attemptNumber })}
              icon={GitBranch}
              strokeWidth={1.5}
            />
            <h3 className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink">
              {t("g5.review.mapTitle")}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {course?.courseCode && <StatusPill tone="info">{course.courseCode}</StatusPill>}
              <StatusPill tone="info">{t("g5.common.stepsCount", { count: steps.length })}</StatusPill>
              {attempt.isLate && <StatusPill tone="warning">{t("g5.deadline.lateBadge")}</StatusPill>}
            </div>
            <InfoPanel
              tone="selected"
              rows={[
                [
                  { label: t("g5.review.stepsPassed"), value: steps.length },
                  { label: t("g5.review.reasoningWritten"), value: `${reasoned}/${steps.length}` },
                ],
                { label: t("g5.review.finishedAt"), value: formatAttemptTime(attempt.completedAt) },
              ]}
            />
            <div className="flex flex-col gap-2 rounded-eb-lg bg-canvas p-4 text-[14px] leading-6">
              <h4 className="text-[13px] leading-5 font-medium text-ink">{t("g5.review.outcomeTitle")}</h4>
              <p className="max-w-[72ch] text-ink-secondary">{t("g5.review.outcomeNote")}</p>
            </div>
            {!reflectionLocked && missingPivotalIndices.length > 0 && (
              <NoticeBanner tone="warning" compact>
                {pivotalNotice ?? t("g5.review.pivotalRequiredBanner", { count: missingPivotalIndices.length })}
              </NoticeBanner>
            )}
            <Button
              variant={reflectionLocked ? "secondary" : "primary"}
              leadingIcon={reflectionLocked ? CircleCheck : ArrowRight}
              className="w-full"
              onClick={scrollToReflectionSection}
            >
              {t(reflectionLocked ? "g5.reflection.submittedTitle" : "g5.review.toReflection")}
            </Button>
          </Card>

          <Card className="gap-[18px]">
            <CardTitle>{t("g5.review.stepsTitle")}</CardTitle>
            <InfoPanel
              rows={[
                ...steps.map((step, index) => {
                  const letter = resolveStepOptionLetter(caseData, step);
                  const cleaned = cleanOptionContent(step.selectedOptionText, letter ?? undefined);
                  return {
                    label: (
                      <span className="line-clamp-1">
                        {t("g5.review.stepLabel", { n: index + 1, situation: step.situation })}
                      </span>
                    ),
                    value: (
                      <span className="inline-flex items-start gap-2">
                        {letter && (
                          <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-eb-sm bg-primary text-[11px] leading-4 font-semibold text-ink-inverse">
                            {letter}
                          </span>
                        )}
                        <span>{cleaned}</span>
                      </span>
                    ),
                  };
                }),
                ...(attempt.outcome
                  ? [
                      {
                        label: <span>{`${steps.length + 1} · ${t("g5.player.outcomeChip")}`}</span>,
                        value: t("g5.review.outcomePill"),
                      },
                    ]
                  : []),
              ]}
            />
          </Card>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {/* Lecturer Qualitative Feedback */}
          {attempt.lecturerFeedback && (
            <Card className="gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageSquareText aria-hidden="true" size={18} className="shrink-0 text-link" />
                  <CardTitle>{t("g5.review.lecturerFeedbackCardTitle")}</CardTitle>
                </div>
                <span className="text-[12px] leading-4 tabular-nums text-ink-secondary">
                  {[
                    attempt.lecturerFeedback.lecturerName
                      ? t("g5.review.lecturerFeedbackBy", { name: attempt.lecturerFeedback.lecturerName })
                      : null,
                    formatAttemptTime(attempt.lecturerFeedback.updatedAt ?? attempt.lecturerFeedback.createdAt),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </div>
              <div className="max-w-[72ch] rounded-eb-lg bg-selected px-4 py-3.5 text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                {attempt.lecturerFeedback.feedbackText}
              </div>
            </Card>
          )}

          {/* Phase 2: Journey Timeline & Retrospective Reasoning */}
          <Card className="min-w-0 gap-4">
            <CardTitle>{t("g5.review.detailsTitle")}</CardTitle>
            <div className="flex flex-col gap-2.5">
              {steps.map((step, index) => {
                const title = `${index + 1} · ${step.situation}`;
                const expanded = open === index;
                const hasTrimmedReasoning = Boolean(step.reasoningText?.trim());
                const optionLetter = resolveStepOptionLetter(caseData, step);
                return (
                  <AccordionSection
                    key={step.nodeId}
                    expanded={expanded}
                    onToggle={() => setOpen(expanded ? null : index)}
                    toggleLabel={t(expanded ? "g5.common.collapse" : "g5.common.expand", { title })}
                    title={title}
                    meta={
                      <span className="flex flex-wrap items-center gap-1.5">
                        {step.isPivotal && (
                          <StatusPill tone={hasTrimmedReasoning ? "info" : "warning"}>
                            {t(hasTrimmedReasoning ? "caseReview.branching.pivotalBadge" : "g5.review.pivotalShort")}
                          </StatusPill>
                        )}
                        {hasTrimmedReasoning ? (
                          <SectionPill icon={CircleCheck} strokeWidth={0.85} muted={!expanded}>
                            {t("g5.review.hasReasoning")}
                          </SectionPill>
                        ) : (
                          <SectionPill
                            icon={step.isPivotal ? CircleAlert : PenLine}
                            strokeWidth={1.5}
                            muted={!expanded}
                          >
                            {t("g5.review.noReasoning")}
                          </SectionPill>
                        )}
                      </span>
                    }
                  >
                    <StepBody
                      attemptId={attempt.id}
                      step={step}
                      optionLetter={optionLetter}
                      locked={reflectionLocked}
                      existingChallengeSessionId={
                        step.challengeSessionId ?? getRememberedChallengeSessionId(step.reasoningId)
                      }
                      onSaved={() => {
                        setPivotalNotice(null);
                        onSaved();
                      }}
                      onOpenChallenge={() => setChallengeStepIndex(index)}
                    />
                  </AccordionSection>
                );
              })}

              {/* Terminal Outcome — rendered ONCE without duplicating outcome.situation in summary + body */}
              {attempt.outcome && (
                <div className="flex flex-col gap-3 rounded-eb-lg bg-canvas p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[15.5px] leading-6 font-semibold text-ink">
                      {`${outcomeIndex + 1} · ${t("g5.player.outcomeChip")}`}
                    </h3>
                    <SectionPill icon={Flag} strokeWidth={1.94}>
                      {t("g5.review.outcomePill")}
                    </SectionPill>
                  </div>
                  <div className="rounded-eb-lg bg-selected px-4 py-3.5">
                    <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                      {attempt.outcome.situation}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Phase 3: Embedded Post-Journey Reflection & Retry */}
          <Card className="gap-4">
            <div id="reflection" className="scroll-mt-6 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PenLine aria-hidden="true" size={18} className="shrink-0 text-link" />
                <CardTitle>{t("g5.reflection.pageTitle")}</CardTitle>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {reflectionLocked ? (
                  <StatusPill tone="success" icon={CircleCheck} size="xs">
                    {t("g5.common.submitted")}
                  </StatusPill>
                ) : (
                  <StatusPill tone="info" size="xs">
                    {t("g5.reflection.awaiting")}
                  </StatusPill>
                )}
                <StatusPill tone="neutral" size="xs">
                  {t("g5.common.notGraded")}
                </StatusPill>
              </div>
            </div>

            {reflectionLocked ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5 rounded-eb-lg bg-selected/60 px-4 py-3">
                  <p className="text-[14px] leading-5 font-semibold text-primary">
                    {t("g5.reflection.doneTitle", { n: attempt.attemptNumber })}
                  </p>
                  <p className="text-[13px] leading-5 text-ink-secondary">
                    {t("g5.reflection.doneBody")}
                  </p>
                </div>

                <div className="flex flex-col gap-1.5 rounded-eb-lg bg-canvas p-4">
                  <span className="text-[12px] leading-4 font-medium text-ink-secondary">
                    {t("g5.reflection.yourReflectionPlain")}
                  </span>
                  <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                    {attempt.reflectionText || "—"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3">
                  <p className="max-w-[60ch] text-[12.5px] leading-5 text-ink-secondary">
                    {capReached && maxAttempts !== null
                      ? t("g5.player.maxAttemptsReached", { max: maxAttempts })
                      : deadlineClosed
                        ? t("g5.deadline.closedTitle")
                        : t("g5.reflection.noScoreBody")}
                  </p>
                  <Button
                    leadingIcon={RotateCcw}
                    onClick={() => setRetryDialogOpen(true)}
                    disabled={startingRetry || retryDisabled}
                  >
                    {t("g5.reflection.newAttempt")}
                  </Button>
                </div>
                <ActionError message={retryError} />
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <NoticeBanner tone="info" compact>
                  <span id="reflection-hint">{t("g5.reflection.hint")}</span>
                </NoticeBanner>

                {missingPivotalIndices.length > 0 && (
                  <NoticeBanner
                    tone="warning"
                    role="alert"
                    actions={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setOpen(missingPivotalIndices[0])}
                      >
                        {t("g5.review.saveReasoning")}
                      </Button>
                    }
                  >
                    {t("g5.reflection.pivotalMissingError")}
                  </NoticeBanner>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reflection-text" className="text-[13px] leading-5 font-medium text-ink">
                    {t("g5.reflection.yourReflection")}
                  </label>
                  <textarea
                    id="reflection-text"
                    rows={5}
                    value={reflectionText}
                    onChange={(e) => setReflectionText(e.target.value)}
                    maxLength={REFLECTION_MAX_LENGTH}
                    disabled={submittingReflection}
                    aria-describedby="reflection-hint reflection-count"
                    aria-invalid={Boolean(reflectionError) || undefined}
                    placeholder={t("g5.reflection.placeholder")}
                    className="min-h-[140px] w-full resize-y rounded-eb-md border border-line-strong bg-surface px-4 py-3 text-[15px] leading-6 text-ink outline-none placeholder:text-ink-secondary focus:border-accent focus:shadow-eb-focus disabled:bg-surface-muted"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <ActionError message={reflectionError} />
                    <span id="reflection-count" className="ml-auto text-[12px] leading-4 tabular-nums text-ink-secondary">
                      {t("g5.common.charCount", { count: reflectionText.length, max: REFLECTION_MAX_LENGTH })}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3">
                  <p className="text-[12.5px] leading-5 text-ink-secondary">
                    {t("g5.reflection.barNote")}
                  </p>
                  <Button
                    onClick={() => void handleSubmitReflection()}
                    disabled={submittingReflection || missingPivotalIndices.length > 0}
                  >
                    {t("g5.reflection.submit")}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Instant In-Place Socratic Challenge Modal */}
      <ChallengeDialog
        open={challengeStepIndex !== null && Boolean(activeChallengeStep)}
        onClose={() => setChallengeStepIndex(null)}
        stepNumber={(challengeStepIndex ?? 0) + 1}
        decision={activeChallengeStep?.selectedOptionText ?? ""}
        reasoningId={activeChallengeStep?.reasoningId}
        reasoning={activeChallengeStep?.reasoningText ?? ""}
        caseId={caseId}
        existingSessionId={
          activeChallengeStep
            ? activeChallengeStep.challengeSessionId ??
              getRememberedChallengeSessionId(activeChallengeStep.reasoningId)
            : null
        }
      />

      <NewAttemptDialog
        open={retryDialogOpen}
        onClose={() => setRetryDialogOpen(false)}
        onConfirm={() => void handleStartNewAttempt()}
        busy={startingRetry}
        nextNumber={Math.max(attemptsCount, attempt.attemptNumber) + 1}
        previous={latestAttempt && latestAttempt.attemptNumber > attempt.attemptNumber ? { summary: latestAttempt } : {
          summary: {
            id: attempt.id,
            attemptNumber: attempt.attemptNumber,
            completed: attempt.completed,
            reflectionStatus: attempt.reflectionStatus,
            startedAt: attempt.startedAt,
            completedAt: attempt.completedAt,
          },
          steps: attempt.steps.length,
        }}
      />
    </div>
  );
}

function Panel({ label, tone, children }: { label: string; tone: "canvas" | "selected"; children: React.ReactNode }) {
  return (
    <div className={cx("flex flex-col gap-1.5 rounded-eb-lg px-4 py-3.5", tone === "selected" ? "bg-selected" : "bg-canvas")}>
      <span className={cx("text-[12px] leading-4 font-medium", tone === "selected" ? "text-link" : "text-ink-secondary")}>{label}</span>
      <p className="max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">{children}</p>
    </div>
  );
}

function StepBody({
  attemptId,
  step,
  optionLetter = null,
  locked = false,
  existingChallengeSessionId = null,
  onSaved,
  onOpenChallenge,
}: {
  attemptId: string;
  step: AttemptStep;
  optionLetter?: string | null;
  locked?: boolean;
  existingChallengeSessionId?: string | null;
  onSaved: () => void;
  onOpenChallenge: () => void;
}) {
  const { t } = useTranslation();
  const hasSavedReasoning = Boolean(step.reasoningText?.trim());
  const [editing, setEditing] = useState(!locked && !hasSavedReasoning);
  const [text, setText] = useState(step.reasoningText ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setText(step.reasoningText ?? "");
    setEditing(!locked && !step.reasoningText?.trim());
  }, [locked, step.reasoningText]);

  const length = text.trim().length;
  const invalid = length < REASONING_MIN_LENGTH || text.length > REASONING_MAX_LENGTH;

  async function save() {
    if (locked) {
      setError(t("g5.review.lockedAfterReflection"));
      return;
    }
    if (invalid) {
      setError(t("g5.review.reasoningNonEmpty", { max: REASONING_MAX_LENGTH }));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await branchingAttemptService.saveReasoning(attemptId, step.nodeId, text.trim());
      onSaved();
    } catch (e) {
      if (errorCode(e) === 409) {
        setError(t("g5.review.lockedAfterReflection"));
      } else {
        setError(t("g5.review.saveFailed", { code: errorCode(e) ?? "—" }));
      }
      setSaving(false);
    }
  }

  const canLaunchChallenge = hasSavedReasoning || Boolean(existingChallengeSessionId);

  return (
    <>
      {step.isPivotal && !hasSavedReasoning && (
        <NoticeBanner tone="warning" compact>
          {t("g5.review.pivotalBadge")}
        </NoticeBanner>
      )}
      {step.isPivotal && hasSavedReasoning && (
        <div className="flex items-center gap-2">
          <StatusPill tone="success" size="xs" icon={CircleCheck}>
            {t("g5.review.hasReasoning")}
          </StatusPill>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <span className="text-[12px] leading-4 font-medium text-ink-secondary">{t("g5.review.chosenOption")}</span>
        {optionLetter ? (
          <OptionCard optionKey={optionLetter} confirmed interactive={false}>
            {cleanOptionContent(step.selectedOptionText, optionLetter)}
          </OptionCard>
        ) : (
          <div className="rounded-eb-lg border border-primary bg-selected px-4 py-3 text-[15px] leading-6 font-medium wrap-anywhere whitespace-pre-wrap text-ink">
            {cleanOptionContent(step.selectedOptionText)}
          </div>
        )}
      </div>
      {step.otherOptions.length > 0 && (
        <Panel label={t("g5.review.otherOptions")} tone="canvas">
          <ul className="list-disc space-y-1 ps-5">
            {step.otherOptions.map((option) => (
              <li key={option.id} className="wrap-anywhere whitespace-pre-line">
                {option.text}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel label={t("g5.review.consequence")} tone="selected">
        {step.consequence ?? "—"}
      </Panel>
      <div className="flex flex-col gap-3">
        <SubPanel title={t("g5.review.yourReasoning")}>
          <div className="flex flex-col gap-0 px-2 py-3">
            {editing && !locked ? (
              <div className="flex flex-col gap-3">
                <Field
                  multiline
                  label={t("g5.review.reasoningLabel")}
                  value={text}
                  maxLength={REASONING_MAX_LENGTH}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t("g5.review.reasoningPlaceholder")}
                  helper={t("g5.common.charCount", { count: text.length, max: REASONING_MAX_LENGTH })}
                  error={error ?? undefined}
                />
                <div className="flex justify-end gap-2">
                  {hasSavedReasoning && (
                    <Button variant="secondary" size="sm" onClick={() => setEditing(false)} disabled={saving}>
                      {t("g5.common.cancel")}
                    </Button>
                  )}
                  <Button size="sm" onClick={() => void save()} disabled={saving}>
                    {t("g5.review.saveReasoning")}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <span className="text-[12px] leading-4 font-medium text-ink-secondary">{t("g5.review.reasoningLabel")}</span>
                <p className="mt-1 max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                  {hasSavedReasoning ? step.reasoningText : "—"}
                </p>
                {locked ? (
                  <p className="mt-2 flex items-center gap-1.5 text-[12px] leading-4 text-ink-secondary">
                    <Lock aria-hidden="true" size={12} className="shrink-0" />
                    <span>{t("g5.review.lockedAfterReflection")}</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className={cx("mt-2 self-start cursor-pointer rounded-sm text-[12px] leading-4 font-medium text-link", FOCUS_RING)}
                  >
                    {t("g5.review.editReasoning")}
                  </button>
                )}
              </>
            )}
          </div>
        </SubPanel>

        {(!locked || Boolean(existingChallengeSessionId)) && (
          <div className="flex flex-wrap items-center gap-3 rounded-eb-md bg-surface p-3.5 sm:flex-nowrap">
            <AiOriginBadge type="assisted" className="shrink-0 whitespace-nowrap">
              {t("g5.common.aiAssisted")}
            </AiOriginBadge>
            <span className="min-w-0 flex-1 text-[12px] leading-4 text-ink-secondary">
              {t("g5.review.challengeNote")}
            </span>
            <Button
              size="sm"
              variant="secondary"
              leadingIcon={MessageSquare}
              onClick={onOpenChallenge}
              disabled={!canLaunchChallenge}
              title={canLaunchChallenge ? undefined : t("g5.review.challengeNeedsReasoning")}
              className="shrink-0"
            >
              {t("g5.review.openChallenge")}
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
