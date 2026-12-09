/**
 * Branching Study · Phase 1 (Experience) — Figma 05.1 (case intro), 05.2 (decision point), 05.3 (journey ended).
 *
 * Rules (feature-branching-attempt.md, FND §6.2): only PUBLISHED BRANCHING_STUDY cases; the student
 * picks an option and moves on — no reasoning form and no consequence text mid-flow; consequences
 * and reasoning belong to Journey Review (05.4). No ReactFlow on student screens.
 */
import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "framer-motion";
import { isAxiosError } from "axios";
import {
  ArrowRight,
  CircleCheck,
  Clock,
  Eye,
  Flag,
  GitBranch,
  RotateCcw,
} from "lucide-react";
import {
  Button,
  LearningModeBadge,
  NoticeBanner,
  OptionCard,
  StatusPill,
  TWEEN_REVEAL,
  cleanOptionContent,
  cx,
  FOCUS_RING,
} from "@/components/ds";
import { ErrorState, SkeletonBlock, SkeletonLine } from "@/components/feedback";
import { useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { PATHS, buildPath } from "@/routes/paths";
import { branchingAttemptService } from "@/services/branchingAttemptService";
import type { AttemptDetail, AttemptSummary } from "@/types";
import {
  AccordionSection,
  Card,
  CardTitle,
  CaseCover,
  InfoPanel,
  JourneyPath,
  LessonRow,
  ListRow,
  SectionPill,
  SubPanel,
  TextPanel,
} from "@/pages/branching/components/parts";
import {
  errorCode,
  formatAttemptTime,
  loadCaseAttempts,
  optionKey,
  useLoad,
  type CaseAttemptsContext,
} from "@/pages/branching/components/useStudentCase";
import { NewAttemptDialog } from "@/pages/branching/components/NewAttemptDialog";

type Stage = { kind: "overview" } | { kind: "decision"; attempt: AttemptDetail } | { kind: "outcome"; attempt: AttemptDetail };

function isDeadlineClosedError(error: unknown): boolean {
  if (!isAxiosError(error) || error.response?.status !== 403) return false;
  const code = (error.response?.data as { code?: string } | undefined)?.code;
  return code === "DEADLINE_CLOSED";
}

export function BranchingCasePlayerPage() {
  const { caseId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const shouldResume = searchParams.get("resume") === "1";
  const [state, reload] = useLoad(() => loadCaseAttempts(caseId), [caseId]);
  const [stage, setStage] = useState<Stage | null>(null);
  const [closedByServer, setClosedByServer] = useState(false);

  // A different case resets the flow to its introduction (or ?resume=1 active node).
  useEffect(() => {
    setStage(null);
    setClosedByServer(false);
  }, [caseId]);

  if (state.status === "loading") return <PlayerSkeleton />;
  if (state.status === "error") return <PlayerError code={state.code} at={state.at} onRetry={reload} />;

  const ctx = state.data;
  if (ctx.caseData.learningMode === "REVIEW_STUDY") {
    return <Navigate to={buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId })} replace />;
  }

  const dueAt = ctx.caseData.dueAt ?? null;
  const latePolicy = ctx.caseData.latePolicy ?? "ALLOW_LATE_WITH_TAG";
  const isPastDue = Boolean(dueAt && Date.now() > new Date(dueAt).getTime());
  const deadlineClosed = (isPastDue && latePolicy === "CLOSE_AFTER_DEADLINE") || closedByServer;
  const inProgressSummary = ctx.attempts.find((a) => !a.completed);
  const inProgressDetail = inProgressSummary ? ctx.details[inProgressSummary.id] : undefined;
  const effectiveStage: Stage =
    stage ??
    (shouldResume && inProgressDetail && !inProgressDetail.completed && !deadlineClosed
      ? { kind: "decision", attempt: inProgressDetail }
      : { kind: "overview" });

  if (effectiveStage.kind === "decision") {
    return (
      <DecisionStage
        key={effectiveStage.attempt.currentNode?.id}
        ctx={ctx}
        attempt={effectiveStage.attempt}
        deadlineClosed={deadlineClosed}
        onDeadlineClosed={() => setClosedByServer(true)}
        onAdvance={(next) => setStage(next.completed ? { kind: "outcome", attempt: next } : { kind: "decision", attempt: next })}
      />
    );
  }
  if (effectiveStage.kind === "outcome") return <OutcomeStage ctx={ctx} attempt={effectiveStage.attempt} />;
  return (
    <OverviewStage
      ctx={ctx}
      deadlineClosed={deadlineClosed}
      onDeadlineClosed={() => setClosedByServer(true)}
      onPlay={(attempt) => setStage(attempt.completed ? { kind: "outcome", attempt } : { kind: "decision", attempt })}
    />
  );
}

/* ───────────────────────── shared states ───────────────────────── */

function PlayerSkeleton() {
  const { t } = useTranslation();
  return (
    <div role="status" aria-label={t("g5.common.loading")} className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-start">
      <div className="flex w-full min-w-0 flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card lg:w-[min(33%,379px)] lg:shrink-0">
        <SkeletonBlock height={204} className="rounded-eb-lg bg-selected" />
        <SkeletonLine width="80%" />
        <SkeletonLine width="40%" size="sm" />
        <SkeletonBlock height={160} className="rounded-eb-lg bg-canvas" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card">
        <SkeletonLine width={240} />
        <SkeletonBlock height={56} className="rounded-eb-lg bg-canvas" />
        <SkeletonBlock height={56} className="rounded-eb-lg bg-canvas" />
      </div>
    </div>
  );
}

/** 403 = forbidden access / attempt ownership mismatch; 404 = unknown case; anything else = load error. */
export function PlayerError({ code, at, onRetry }: { code?: number | string; at: Date; onRetry: () => void }) {
  const { t } = useTranslation();
  if (code === 403 || code === 404) {
    return (
      <ErrorState
        title={t(code === 403 ? "states.forbidden.title" : "g5.common.caseNotFoundTitle")}
        description={t(code === 403 ? "states.forbidden.description" : "g5.common.caseNotFoundDescription")}
        actionVariant="primary"
        action={{ label: t("g5.feedback.backToDesk"), to: PATHS.STUDENT.ROOT }}
        errorCode={code}
        occurredAt={at}
      />
    );
  }
  return <ErrorState onRetry={onRetry} errorCode={code} occurredAt={at} />;
}

/** Inline error under an action (start attempt, choose option, …). */
export function ActionError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-[12px] leading-4 text-error-text">
      {message}
    </p>
  );
}

/* ───────────────────────── 05.1 · introduction ───────────────────────── */

function OverviewStage({
  ctx,
  deadlineClosed,
  onDeadlineClosed,
  onPlay,
}: {
  ctx: CaseAttemptsContext;
  deadlineClosed: boolean;
  onDeadlineClosed: () => void;
  onPlay: (attempt: AttemptDetail) => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { caseData, course, attempts, details } = ctx;
  useShellTitle(caseData.title);

  const inProgress = attempts.find((a) => !a.completed);
  const maxAttempts = caseData.maxAttempts ?? null;
  const dueAt = caseData.dueAt ?? null;
  const latePolicy = caseData.latePolicy ?? "ALLOW_LATE_WITH_TAG";
  const capReached = maxAttempts !== null && attempts.length >= maxAttempts;
  const [openId, setOpenId] = useState<string | null>(inProgress?.id ?? null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const courseLabel = course?.courseCode ? `${(course?.name ?? "—")} (${course?.courseCode})` : (course?.name ?? "—");

  async function start() {
    setStarting(true);
    setError(null);
    try {
      onPlay(await branchingAttemptService.startAttempt(caseData.id));
    } catch (e) {
      const apiCode = isAxiosError(e) ? (e.response?.data as { code?: string; maxAttempts?: number } | undefined)?.code : undefined;
      const apiMax = isAxiosError(e) ? (e.response?.data as { maxAttempts?: number } | undefined)?.maxAttempts : undefined;
      if (isDeadlineClosedError(e)) {
        onDeadlineClosed();
        setError(t("g5.deadline.closedTitle"));
      } else if (errorCode(e) === 409 && apiCode === "MAX_ATTEMPTS_REACHED") {
        setError(t("g5.player.maxAttemptsReached", { max: apiMax ?? maxAttempts ?? attempts.length }));
      } else {
        setError(t("g5.player.startFailed", { code: errorCode(e) ?? "—" }));
      }
      setStarting(false);
      setDialogOpen(false);
    }
  }

  const latest = attempts[0];

  return (
    <div className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-start">
      {/* Course information · 379 */}
      <div className="flex w-full min-w-0 flex-col gap-5 lg:w-[min(33%,379px)] lg:shrink-0">
        <Card className="gap-4">
          <CaseCover badge={t("g5.common.modeBranching")} icon={GitBranch} strokeWidth={1.5} />
          <h2 className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink">{caseData.title}</h2>
          <div className="flex flex-wrap items-center gap-2">
            {deadlineClosed ? (
              <StatusPill tone="warning">{t("g5.deadline.closedTitle")}</StatusPill>
            ) : (
              <StatusPill tone="success">{t("g5.player.open")}</StatusPill>
            )}
            {course?.courseCode && <StatusPill tone="info">{course?.courseCode}</StatusPill>}
          </div>
          <InfoPanel
            tone="selected"
            rows={[
              { label: t("g5.player.attemptsDone"), value: t("g5.player.attemptsCount", { count: attempts.length }) },
              {
                label: t("g5.player.maxAttemptsLabel"),
                value:
                  maxAttempts !== null
                    ? t("g5.player.maxAttemptsValue", { used: attempts.length, max: maxAttempts })
                    : t("g5.player.maxAttemptsUnlimited"),
              },
              {
                label: t("g5.deadline.label"),
                value: dueAt
                  ? `${formatAttemptTime(dueAt)} · ${t(
                      latePolicy === "CLOSE_AFTER_DEADLINE"
                        ? "g5.deadline.policyCloseAfter"
                        : "g5.deadline.policyAllowLate",
                    )}`
                  : t("g5.deadline.none"),
              },
              { label: t("g5.common.grading"), value: t("g5.common.notGraded") },
            ]}
          />
          {caseData.description && <TextPanel title={t("g5.player.contextTitle")}>{caseData.description}</TextPanel>}
        </Card>

        <Card className="gap-[18px]">
          <CardTitle>{t("g5.player.courseInfo")}</CardTitle>
          <InfoPanel
            rows={[
              { label: t("g5.common.course"), value: courseLabel },
              { label: t("g5.player.learningMode"), value: t("g5.player.learningModeValue") },
            ]}
          />
        </Card>
      </div>

      {/* Learning content · 777 */}
      <div className="w-full min-w-0 flex-1 space-y-5">
        <Card className="gap-4">
          <CardTitle>{t("g5.player.historyTitle", { count: attempts.length })}</CardTitle>
          <div className="flex flex-col gap-2">
            {deadlineClosed && (
              <NoticeBanner tone="warning" compact title={t("g5.deadline.closedTitle")}>
                {dueAt ? t("g5.deadline.closedBody", { dueAt: formatAttemptTime(dueAt) }) : undefined}
              </NoticeBanner>
            )}
            {attempts.length === 0 && (
              <StartPanel
                title={t("g5.player.firstTitle")}
                description={t("g5.player.firstDescription")}
                action={
                  <Button size="sm" leadingIcon={ArrowRight} disabled={starting || deadlineClosed} onClick={start}>
                    {t("g5.player.startFirst")}
                  </Button>
                }
              />
            )}
            {attempts.map((summary) => (
              <AttemptSection
                key={summary.id}
                summary={summary}
                detail={details[summary.id]}
                open={openId === summary.id}
                onToggle={() => setOpenId(openId === summary.id ? null : summary.id)}
                onContinue={() => onPlay(details[summary.id])}
                onRestart={() => setDialogOpen(true)}
                canRestart={!capReached && !deadlineClosed}
                deadlineClosed={deadlineClosed}
                onReview={() =>
                  navigate(buildPath(PATHS.STUDENT.BRANCHING_REVIEW, { caseId: caseData.id, attemptId: summary.id }))
                }
                busy={starting}
              />
            ))}
            {attempts.length > 0 && !inProgress && (
              <div className="flex flex-col items-end gap-2 pt-2">
                {capReached && maxAttempts !== null && (
                  <p role="status" className="w-full rounded-eb-md bg-canvas px-3 py-2 text-[12px] leading-4 text-ink-secondary">
                    {t("g5.player.maxAttemptsReached", { max: maxAttempts })}
                  </p>
                )}
                <Button size="sm" leadingIcon={RotateCcw} onClick={() => setDialogOpen(true)} disabled={starting || capReached || deadlineClosed}>
                  {t("g5.common.newAttempt")}
                </Button>
              </div>
            )}
            <ActionError message={error} />
          </div>
        </Card>

        <Card className="gap-4">
          <CardTitle>{t("g5.player.howTitle")}</CardTitle>
          <ol className="grid gap-3 sm:grid-cols-3">
            {(["decide", "review", "reflect"] as const).map((key, index) => (
              <li key={key} className="flex flex-1 flex-col gap-2 self-start rounded-eb-lg bg-surface-muted p-4">
                <span className="flex size-7 items-center justify-center rounded-full bg-primary text-[14px] leading-5 font-medium text-ink-inverse">
                  {index + 1}
                </span>
                <span className="pt-1 text-[14px] leading-5 font-medium text-ink">{t(`g5.player.how.${key}.title`)}</span>
                <span className="text-[12px] leading-4 text-ink-secondary">{t(`g5.player.how.${key}.body`)}</span>
              </li>
            ))}
          </ol>
          <p className="text-[12px] leading-4 text-ink-secondary">{t("g5.player.howNote")}</p>
        </Card>
      </div>

      <NewAttemptDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onConfirm={start}
        busy={starting}
        nextNumber={(latest?.attemptNumber ?? 0) + 1}
        previous={latest ? { summary: latest, steps: details[latest.id]?.steps.length ?? 0 } : undefined}
      />
    </div>
  );
}

function StartPanel({ title, description, action }: { title: string; description: string; action: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-eb-lg bg-canvas p-6 text-center">
      <GitBranch aria-hidden="true" size={32} absoluteStrokeWidth strokeWidth={1.5} className="text-link" />
      <p className="text-[14px] leading-5 font-medium text-ink">{title}</p>
      <p className="text-[12px] leading-4 text-ink-secondary">{description}</p>
      <div className="flex items-center gap-2">{action}</div>
    </div>
  );
}

function AttemptSection({
  summary,
  detail,
  open,
  onToggle,
  onContinue,
  onRestart,
  canRestart = true,
  deadlineClosed = false,
  onReview,
  busy,
}: {
  summary: AttemptSummary;
  detail: AttemptDetail | undefined;
  open: boolean;
  onToggle: () => void;
  onContinue: () => void;
  onRestart: () => void;
  canRestart?: boolean;
  deadlineClosed?: boolean;
  onReview: () => void;
  busy: boolean;
}) {
  const { t } = useTranslation();
  const n = summary.attemptNumber;
  const steps = detail?.steps ?? [];
  const isLate = Boolean(summary.isLate ?? detail?.isLate);
  const status = !summary.completed
    ? t("g5.common.inProgress")
    : summary.reflectionStatus === "SUBMITTED"
      ? t("g5.common.submitted")
      : t("g5.common.completed");
  const title = t("g5.player.attemptTitle", { n, status });

  const progress = (
    <SubPanel title={t("g5.player.progressTitle")} className="w-full max-w-[284px] self-start">
      <ul className="flex flex-col gap-1 py-2">
        {steps.map((_, index) => (
          <li key={index}>
            <LessonRow
              icon={CircleCheck}
              strokeWidth={0.85}
              title={t("g5.common.decisionPoint", { n: index + 1 })}
              meta={t("g5.player.passed")}
              active
            />
          </li>
        ))}
        {!summary.completed ? (
          <li>
            <LessonRow icon={Clock} strokeWidth={1.51} title={t("g5.player.nextPoint")} meta={t("g5.player.waiting")} />
          </li>
        ) : (
          <li>
            <LessonRow icon={Flag} strokeWidth={1.94} title={t("g5.player.outcomeReached")} meta={t("g5.player.passed")} />
          </li>
        )}
      </ul>
    </SubPanel>
  );

  if (summary.completed) {
    return (
      <AccordionSection
        expanded={open}
        onToggle={onToggle}
        toggleLabel={t(open ? "g5.common.collapse" : "g5.common.expand", { title })}
        title={title}
        meta={
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <SectionPill icon={CircleCheck} strokeWidth={0.85} muted={!open}>
              {t("g5.player.completedAt", { time: formatAttemptTime(summary.completedAt) })}
            </SectionPill>
            {isLate && <StatusPill tone="warning">{t("g5.deadline.lateBadge")}</StatusPill>}
          </span>
        }
        actions={
          <Button variant="secondary" size="sm" leadingIcon={Eye} onClick={onReview}>
            {t("g5.player.viewReview")}
          </Button>
        }
      >
        <div className="flex gap-4">{progress}</div>
      </AccordionSection>
    );
  }

  return (
    <AccordionSection
      expanded={open}
      onToggle={onToggle}
      toggleLabel={t(open ? "g5.common.collapse" : "g5.common.expand", { title })}
      title={title}
      meta={
        <SectionPill icon={Clock} strokeWidth={1.5} muted={!open}>
          {t("g5.player.startedAt", { time: formatAttemptTime(summary.startedAt) })}
        </SectionPill>
      }
    >
      <div className="@container">
        <div className="flex flex-col gap-4 @min-[40rem]:flex-row">
        {progress}
        <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-eb-md bg-surface p-4">
          <span className="text-[12px] leading-4 font-medium text-ink-secondary">{t("g5.player.continueTitle")}</span>
          <div aria-hidden="true" className="h-px bg-line-soft" />
          <div className="flex min-h-[15.5rem] flex-col items-center justify-center gap-3 rounded-eb-lg bg-canvas p-4 text-center">
            <GitBranch aria-hidden="true" size={32} absoluteStrokeWidth strokeWidth={1.5} className="text-link" />
            <p className="text-[14px] leading-5 font-medium text-ink">{t("g5.player.midAttempt", { n })}</p>
            <p className="text-[12px] leading-4 text-ink-secondary">{t("g5.player.midAttemptNote")}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {canRestart && (
                <Button variant="secondary" size="sm" leadingIcon={RotateCcw} onClick={onRestart} disabled={busy}>
                  {t("g5.player.restart")}
                </Button>
              )}
              <Button size="sm" leadingIcon={ArrowRight} onClick={onContinue} disabled={!detail || busy || deadlineClosed}>
                {t("g5.player.continue")}
              </Button>
            </div>
          </div>
        </div>
        </div>
      </div>
    </AccordionSection>
  );
}

/* ───────────────────────── 05.2 · decision point ───────────────────────── */

function DecisionStage({
  ctx,
  attempt,
  deadlineClosed,
  onDeadlineClosed,
  onAdvance,
}: {
  ctx: CaseAttemptsContext;
  attempt: AttemptDetail;
  deadlineClosed: boolean;
  onDeadlineClosed: () => void;
  onAdvance: (next: AttemptDetail) => void;
}) {
  const { t } = useTranslation();
  const reduced = useReducedMotion() ?? false;
  const node = attempt.currentNode;
  const pointNumber = attempt.steps.length + 1;
  useShellTitle(t("g5.common.decisionPoint", { n: pointNumber }));
  const [selected, setSelected] = useState<string | null>(null);
  const [recapOpen, setRecapOpen] = useState(false);
  const [moreContext, setMoreContext] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const radioGroupRef = useRef<HTMLDivElement>(null);
  const savingRef = useRef(false);

  // The new decision is a new radio group. Keep keyboard focus in the journey.
  useEffect(() => {
    radioGroupRef.current?.querySelector<HTMLButtonElement>('button[role="radio"]')?.focus();
  }, []);

  if (!node) {
    return <ErrorState title={t("g5.player.noNodeTitle")} description={t("g5.player.noNodeDescription")} />;
  }

  const options = node.options;
  const selectedIndex = options.findIndex((o) => o.id === selected);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;
  const longContext = node.situation.length > 720;
  const caseDescription = ctx.caseData.description?.trim() ?? "";
  const hasRecap = Boolean(caseDescription) || attempt.steps.length > 0;
  const recapTitle = attempt.steps.length > 0 ? t("g5.player.pathTitle") : t("g5.player.contextTitle");

  async function choose() {
    if (!selectedOption || !node || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      onAdvance(await branchingAttemptService.chooseOption(attempt.id, node.id, selectedOption.id));
    } catch (e) {
      if (isDeadlineClosedError(e)) {
        onDeadlineClosed();
        setError(t("g5.deadline.closedTitle"));
      } else {
        setError(t("g5.player.chooseFailed", { code: errorCode(e) ?? "—" }));
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : TWEEN_REVEAL}
      className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-start"
    >
      <div className="flex w-full min-w-0 flex-col gap-5 lg:w-[min(43%,480px)] lg:shrink-0">
        <Card className="gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="info">{t("g5.common.attemptN", { n: attempt.attemptNumber })}</StatusPill>
            <StatusPill tone="info">{t("g5.common.decisionPoint", { n: pointNumber })}</StatusPill>
            <StatusPill tone="neutral">{t("g5.common.modeBranching")}</StatusPill>
            {attempt.isLate && <StatusPill tone="warning">{t("g5.deadline.lateBadge")}</StatusPill>}
          </div>
          <h2 className="text-[18px] leading-6 font-semibold tracking-[-0.01em] text-ink">{ctx.caseData.title}</h2>
          <div className="flex flex-col gap-3 rounded-eb-lg bg-surface-soft p-4 text-[15px] leading-6">
            <h3 className="text-[13px] leading-5 font-medium text-ink-secondary">{t("g5.player.situation")}</h3>
            <p id="decision-context" className={cx("max-w-[72ch] whitespace-pre-line text-ink", longContext && !moreContext && "line-clamp-10")}>
              {node.situation}
            </p>
            {longContext && (
              <button
                type="button"
                aria-controls="decision-context"
                aria-expanded={moreContext}
                onClick={() => setMoreContext((v) => !v)}
                className={cx("self-start cursor-pointer rounded-sm text-[12px] leading-4 font-medium text-link", FOCUS_RING)}
              >
                {t(moreContext ? "g5.common.showLess" : "g5.common.showMore")}
              </button>
            )}
          </div>

          {hasRecap && (
            <AccordionSection
              expanded={recapOpen}
              onToggle={() => setRecapOpen((v) => !v)}
              toggleLabel={t(recapOpen ? "g5.common.collapse" : "g5.common.expand", { title: recapTitle })}
              title={recapTitle}
              meta={
                attempt.steps.length > 0 ? (
                  <SectionPill icon={GitBranch} strokeWidth={1.5} muted={!recapOpen}>
                    {t("g5.common.stepsCount", { count: attempt.steps.length })}
                  </SectionPill>
                ) : undefined
              }
            >
              <div className="flex flex-col gap-3">
                {caseDescription && <TextPanel title={t("g5.player.contextTitle")}>{caseDescription}</TextPanel>}
                {attempt.steps.length > 0 && (
                  <ol className="flex flex-col gap-2.5">
                    {attempt.steps.map((step, idx) => {
                      const chosenKey = step.selectedOptionIndex !== undefined ? optionKey(step.selectedOptionIndex) : "";
                      return (
                        <li
                          key={`${step.nodeId}-${idx}`}
                          className="flex flex-col gap-1.5 rounded-eb-md bg-surface p-3 text-[13px] leading-5"
                        >
                          <span className="text-[12px] leading-4 font-semibold text-link">
                            {t("g5.common.decisionPoint", { n: idx + 1 })}
                          </span>
                          <p className="line-clamp-3 whitespace-pre-line text-ink-secondary">{step.situation}</p>
                          <div className="flex items-start gap-2 rounded-eb-sm bg-selected/70 px-2.5 py-1.5 text-ink">
                            {chosenKey && (
                              <span className="shrink-0 font-semibold text-primary">{`${chosenKey}.`}</span>
                            )}
                            <span className="font-medium">{cleanOptionContent(step.selectedOptionText, chosenKey)}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </AccordionSection>
          )}
        </Card>
      </div>

      <div className="w-full min-w-0 flex-1 space-y-5">
        <Card className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{t("g5.player.chooseTitle")}</CardTitle>
            <SectionPill icon={GitBranch} strokeWidth={1.5}>
              {t("g5.player.optionCount", { count: options.length })}
            </SectionPill>
          </div>
          <div className="flex flex-col gap-4">
            <div
              ref={radioGroupRef}
              role="radiogroup"
              aria-label={t("g5.player.optionsHeading")}
              className="flex flex-col gap-3"
            >
              {options.map((option, index) => {
                const isSelected = option.id === selected;
                const letter = optionKey(index);
                return (
                  <OptionCard
                    key={option.id}
                    optionKey={letter}
                    selected={isSelected}
                    disabled={saving || deadlineClosed}
                    onSelect={() => setSelected(option.id)}
                    trailing={
                      isSelected ? (
                        <span className="shrink-0 rounded-full bg-surface px-2.5 py-0.5 text-[11.5px] leading-4 font-semibold whitespace-nowrap text-primary">
                          {t("g5.player.selected")}
                        </span>
                      ) : undefined
                    }
                  >
                    {cleanOptionContent(option.text, letter)}
                  </OptionCard>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-eb-lg bg-canvas px-4 py-3">
              <p className="text-[12px] leading-4 text-ink-secondary">
                {selectedOption ? t("g5.player.commitNote") : t("g5.player.chooseSubtitle")}
              </p>
              <Button
                leadingIcon={ArrowRight}
                onClick={choose}
                disabled={!selectedOption || saving || deadlineClosed}
              >
                {t("g5.player.confirmAdvance")}
              </Button>
            </div>
            <ActionError message={error} />
          </div>
        </Card>
      </div>
    </motion.div>
  );
}

/* ───────────────────────── 05.3 · journey ended ───────────────────────── */

function OutcomeStage({ ctx, attempt }: { ctx: CaseAttemptsContext; attempt: AttemptDetail }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion() ?? false;
  const navigate = useNavigate();
  useShellTitle(t("g5.player.outcomeTitle"));
  const { caseData, course } = ctx;
  const reviewDone = attempt.steps.length > 0 && attempt.steps.every((s) => Boolean(s.reasoningText));
  const reflected = attempt.reflectionStatus === "SUBMITTED";
  const goReview = () => navigate(buildPath(PATHS.STUDENT.BRANCHING_REVIEW, { caseId: caseData.id, attemptId: attempt.id }));

  const phases: Array<{ key: string; status: "done" | "waiting" | "locked" }> = [
    { key: "experience", status: "done" },
    { key: "review", status: reviewDone ? "done" : "waiting" },
    { key: "reflection", status: reflected ? "done" : reviewDone ? "waiting" : "locked" },
  ];
  const phaseBadge = { done: "success", waiting: "warning", locked: "neutral" } as const;

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : TWEEN_REVEAL}
      className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-start"
    >
      <div className="w-full min-w-0 flex-1 space-y-5">
        <Card as="div" className="flex-col gap-5 sm:flex-row">
          <div className="flex h-36 w-full shrink-0 flex-col items-center justify-center gap-2 rounded-eb-xl bg-primary sm:size-48">
            <Flag aria-hidden="true" size={56} absoluteStrokeWidth strokeWidth={1.94} className="text-ink-inverse" />
            <span className="text-[14px] leading-5 font-medium text-ink-inverse">{t("g5.common.attemptRun", { n: attempt.attemptNumber })}</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <span className="text-[12px] leading-4 font-medium tracking-normal text-link uppercase">{t("g5.player.outcomeLabel")}</span>
            <p className="max-w-[72ch] text-[15px] leading-6 whitespace-pre-line text-ink-secondary">{attempt.outcome?.situation ?? "—"}</p>
            <div className="mt-auto flex flex-wrap gap-3">
              <Fact label={t("g5.player.decisionCount")} value={t("g5.common.stepsCount", { count: attempt.steps.length })} />
              <Fact label={t("g5.player.attemptLabel")} value={t("g5.common.attemptN", { n: attempt.attemptNumber })} />
            </div>
          </div>
        </Card>

        <Card className="gap-2.5">
          <div className="flex items-center gap-2">
            <CardTitle className="min-w-0 flex-1">{t("g5.player.pathTitle")}</CardTitle>
            <span className="text-[12px] leading-4 text-ink-secondary">{t("g5.common.consequenceInReview")}</span>
          </div>
          <JourneyPath
            label={t("g5.common.attemptN", { n: attempt.attemptNumber })}
            number={attempt.attemptNumber}
            steps={attempt.steps.map((s) => s.selectedOptionText)}
            outcome={attempt.outcome ? t("g5.player.outcomeChip") : undefined}
            status={t("g5.player.ended")}
            statusTone="success"
          />
        </Card>

        <div className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-start">
          <Card className="flex-1 gap-5">
            <CardTitle className="py-1">{t("g5.player.progressCard")}</CardTitle>
            {phases.map((phase, index) => (
              <ListRow
                key={phase.key}
                tile={<span className="text-[16px] leading-6">{index + 1}</span>}
                title={t(`g5.common.phase.${phase.key}`)}
                trailing={
                  <StatusPill tone={phaseBadge[phase.status]} weight="medium">
                    {t(`g5.common.phaseStatus.${phase.status}`)}
                  </StatusPill>
                }
              />
            ))}
          </Card>
          <Card className="flex-1 gap-5">
            <CardTitle className="py-1">{t("g5.player.nextStep")}</CardTitle>
            <p className="text-[14px] leading-5 text-ink-secondary">{t("g5.player.nextStepBody", { n: attempt.attemptNumber })}</p>
            <Button leadingIcon={ArrowRight} className="w-full" onClick={goReview}>
              {t("g5.player.toReview")}
            </Button>
          </Card>
        </div>
      </div>

      <div className="flex w-full min-w-0 flex-col gap-5 lg:w-72 lg:shrink-0 xl:w-80">
        <Card as="aside" className="gap-5">
          <CardTitle>{t("g5.common.caseCard")}</CardTitle>
          <ListRow
            tile={<GitBranch aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.5} />}
            title={caseData.title}
            subtitle={[(course?.name ?? "—"), course?.courseCode].filter(Boolean).join(" · ")}
          />
          <div className="flex flex-wrap items-center gap-2">
            <LearningModeBadge mode="branching">{t("g5.common.modeBranching")}</LearningModeBadge>
            <StatusPill weight="medium">{t("g5.common.notGraded")}</StatusPill>
            {attempt.isLate && <StatusPill tone="warning">{t("g5.deadline.lateBadge")}</StatusPill>}
          </div>
        </Card>
        <Card as="aside" className="gap-2.5">
          <CardTitle>{t("g5.player.noteTitle")}</CardTitle>
          <p className="text-[14px] leading-5 text-ink-secondary">{t("g5.player.noteBody")}</p>
        </Card>
      </div>
    </motion.div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-1 flex-col gap-0.5 rounded-eb-lg bg-canvas px-3.5 py-2.5">
      <span className="text-[12px] leading-4 text-ink-secondary">{label}</span>
      <span className="text-[14px] leading-5 font-medium text-ink">{value}</span>
    </div>
  );
}
