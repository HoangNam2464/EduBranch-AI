/**
 * Branching Study · Phase 2 (REVIEW) — Journey Review (`05.4`).
 *
 * Consequences of each chosen option are revealed only here, after the attempt is completed
 * (the backend sends `consequence` only when is_completed = TRUE). The student writes
 * retrospective reasoning per decision (10–2000 chars, PUT /branching-attempts/:id/reasoning).
 * No ReactFlow tree is shown on this student screen.
 */
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { ArrowRight, CircleAlert, CircleCheck, Flag, GitBranch, Loader2, Lock, MessageSquareText, PenLine } from "lucide-react";
import { AiOriginBadge, Button, Field, NoticeBanner, OptionCard, StatusPill, cleanOptionContent, cx, FOCUS_RING, optionLetterAt, resolveNodeOptionLetter } from "@/components/ds";
import { ErrorState } from "@/components/feedback";
import { useShellNavContext, useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { PATHS, buildPath } from "@/routes/paths";
import {
  REASONING_MAX_LENGTH,
  REASONING_MIN_LENGTH,
  branchingAttemptService,
} from "@/services/branchingAttemptService";
import {
  challengeSupportService,
  getRememberedChallengeSessionId,
} from "@/services/challengeSupportService";
import type { AttemptDetail, AttemptStep, CaseDetail } from "@/types";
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
import { PlayerError } from "@/pages/branching/BranchingCasePlayerPage";

export function BranchingReviewPage() {
  const { t } = useTranslation();
  const { caseId = "", attemptId = "" } = useParams();
  const [state, reload] = useLoad(() => loadAttempt(caseId, attemptId), [caseId, attemptId]);
  useShellTitle(t("g5.review.pageTitle"));
  useShellNavContext(attemptId ? { attemptId } : {});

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
            <Link to={buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId })} className={cx("rounded-sm text-link underline", FOCUS_RING)}>
              {t("g5.review.backToCase")}
            </Link>
          </>
        }
      />
    );
  }
  return <ReviewContent caseId={caseId} caseData={caseData} attempt={attempt} courseCode={course?.courseCode} onSaved={reload} />;
}

function ReviewSkeleton() {
  const { t } = useTranslation();
  return <div role="status" aria-label={t("g5.common.loading")} className="h-[600px] rounded-eb-xl bg-surface motion-safe:animate-pulse" />;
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
  courseCode,
  onSaved,
}: {
  caseId: string;
  caseData: CaseDetail;
  attempt: AttemptDetail;
  courseCode?: string;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const steps = attempt.steps;
  const [open, setOpen] = useState<number | null>(steps.length > 0 ? 0 : null);
  const [launchingStep, setLaunchingStep] = useState<number | null>(null);
  const [launchElapsed, setLaunchElapsed] = useState(1);
  const [challengeError, setChallengeError] = useState<{ stepIndex: number; message: string } | null>(null);
  const [pivotalNotice, setPivotalNotice] = useState<string | null>(null);

  useEffect(() => {
    if (launchingStep === null) {
      setLaunchElapsed(1);
      return;
    }
    setLaunchElapsed(1);
    const id = window.setInterval(() => setLaunchElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [launchingStep]);

  const reasoned = steps.filter((s) => Boolean(s.reasoningText?.trim())).length;
  const reflectionLocked = attempt.reflectionStatus === "SUBMITTED";
  const missingPivotalIndices = steps
    .map((s, idx) => (s.isPivotal && !(s.reasoningText ?? "").trim() ? idx : -1))
    .filter((idx) => idx >= 0);
  const goReflect = () => {
    if (!reflectionLocked && missingPivotalIndices.length > 0) {
      setOpen(missingPivotalIndices[0]);
      setPivotalNotice(t("g5.review.pivotalRequiredBanner", { count: missingPivotalIndices.length }));
      return;
    }
    navigate(buildPath(PATHS.STUDENT.REFLECTION, { caseId, attemptId: attempt.id }));
  };
  const outcomeIndex = steps.length;

  async function handleOpenChallenge(index: number, existingSessionId?: string | null) {
    const step = steps[index];
    if (!step?.reasoningId || launchingStep !== null) return;
    if (existingSessionId) {
      navigate(buildPath(PATHS.STUDENT.CHALLENGE, { caseId, sessionId: existingSessionId }));
      return;
    }
    if (reflectionLocked) return;

    setLaunchingStep(index);
    setChallengeError(null);
    try {
      const session = await challengeSupportService.createOrGetSession({
        reasoningId: step.reasoningId,
        caseId,
      });
      navigate(buildPath(PATHS.STUDENT.CHALLENGE, { caseId, sessionId: session.id }));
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
      setChallengeError({ stepIndex: index, message: t(msgKey) });
    } finally {
      setLaunchingStep(null);
    }
  }

  return (
    <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
      <div className="flex w-full flex-col gap-5 xl:w-[379px] xl:shrink-0">
        <Card className="gap-4">
          <CaseCover badge={t("g5.common.attemptN", { n: attempt.attemptNumber })} icon={GitBranch} strokeWidth={1.5} />
          <h2 className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink">{t("g5.review.mapTitle")}</h2>
          <div className="flex flex-wrap items-center gap-2">
            {courseCode && <StatusPill tone="success-strong">{courseCode}</StatusPill>}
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
          <div className="flex flex-col gap-2.5 rounded-eb-lg bg-canvas p-4 text-[14px] leading-6">
            <h3 className="text-[13px] leading-5 font-medium text-ink">{t("g5.review.outcomeTitle")}</h3>
            <p className="max-w-[72ch] text-ink-secondary">{t("g5.review.outcomeNote")}</p>
          </div>
          {!reflectionLocked && missingPivotalIndices.length > 0 && (
            <NoticeBanner tone="warning" compact>
              {pivotalNotice ?? t("g5.review.pivotalRequiredBanner", { count: missingPivotalIndices.length })}
            </NoticeBanner>
          )}
          <Button leadingIcon={ArrowRight} className="w-full" onClick={goReflect}>
            {t("g5.review.toReflection")}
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
                  label: <span className="line-clamp-1">{t("g5.review.stepLabel", { n: index + 1, situation: step.situation })}</span>,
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
                      label: <span className="line-clamp-1">{t("g5.review.stepLabel", { n: steps.length + 1, situation: attempt.outcome.situation })}</span>,
                      value: t("g5.player.outcomeChip"),
                    },
                  ]
                : []),
            ]}
          />
        </Card>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-5">
        {attempt.lecturerFeedback && (
          <Card className="gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquareText aria-hidden="true" size={18} className="shrink-0 text-link" />
                <CardTitle>{t("g5.review.lecturerFeedbackCardTitle")}</CardTitle>
              </div>
              <span className="text-[12px] leading-4 text-ink-secondary">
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

        <Card className="min-w-0 flex-1 gap-4">
        <CardTitle>{t("g5.review.detailsTitle")}</CardTitle>
        <div className="flex flex-col gap-2">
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
                        {t("g5.review.pivotalShort")}
                      </StatusPill>
                    )}
                    {hasTrimmedReasoning ? (
                      <SectionPill icon={CircleCheck} strokeWidth={0.85} muted={!expanded}>
                        {t("g5.review.hasReasoning")}
                      </SectionPill>
                    ) : (
                      <SectionPill icon={step.isPivotal ? CircleAlert : PenLine} strokeWidth={1.5} muted={!expanded}>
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
                  onChallenge={(existingId) => void handleOpenChallenge(index, existingId)}
                  challengeLaunching={launchingStep === index}
                  challengeElapsedSeconds={launchingStep === index ? launchElapsed : 1}
                  challengeError={challengeError?.stepIndex === index ? challengeError.message : null}
                />
              </AccordionSection>
            );
          })}
          {attempt.outcome && (
            <AccordionSection
              expanded={open === outcomeIndex}
              onToggle={() => setOpen(open === outcomeIndex ? null : outcomeIndex)}
              toggleLabel={t(open === outcomeIndex ? "g5.common.collapse" : "g5.common.expand", { title: t("g5.player.outcomeChip") })}
              title={`${outcomeIndex + 1} · ${attempt.outcome.situation}`}
              meta={
                <SectionPill icon={Flag} strokeWidth={1.94} muted={open !== outcomeIndex}>
                  {t("g5.review.outcomePill")}
                </SectionPill>
              }
            >
              <Panel label={t("g5.player.outcomeChip")} tone="selected">
                {attempt.outcome.situation}
              </Panel>
            </AccordionSection>
          )}
        </div>
      </Card>
      </div>
    </div>
  );
}

/** "Phương án bạn đã chọn" (#F3F6FC) / "Hậu quả thực tế" (#DFEDF9): radius 12, padding 14/16, gap 6. */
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
  onChallenge,
  challengeLaunching = false,
  challengeElapsedSeconds = 1,
  challengeError = null,
}: {
  attemptId: string;
  step: AttemptStep;
  optionLetter?: string | null;
  locked?: boolean;
  existingChallengeSessionId?: string | null;
  onSaved: () => void;
  onChallenge: (existingSessionId?: string | null) => void;
  challengeLaunching?: boolean;
  challengeElapsedSeconds?: number;
  challengeError?: string | null;
}) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(!locked && !step.reasoningText);
  const [text, setText] = useState(step.reasoningText ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setText(step.reasoningText ?? "");
    setEditing(!locked && !step.reasoningText);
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

  return (
    <>
      {step.isPivotal && (
        <NoticeBanner tone="warning" compact>
          {t("g5.review.pivotalBadge")}
        </NoticeBanner>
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
                  {step.reasoningText && (
                    <Button variant="secondary" size="sm" onClick={() => setEditing(false)} disabled={saving}>
                      {t("g5.common.cancel")}
                    </Button>
                  )}
                  <Button size="sm" onClick={save} disabled={saving}>
                    {t("g5.review.saveReasoning")}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <span className="text-[12px] leading-4 font-medium text-ink-secondary">{t("g5.review.reasoningLabel")}</span>
                <p className="mt-1 max-w-[72ch] text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                  {step.reasoningText?.trim() ? step.reasoningText : "—"}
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
          <div className="flex flex-col gap-2 rounded-eb-md bg-surface p-4">
            <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
              <AiOriginBadge type="assisted" className="shrink-0 whitespace-nowrap">
                {t("g5.common.aiAssisted")}
              </AiOriginBadge>
              <span className="min-w-0 flex-1 text-[12px] leading-4 text-ink-secondary">
                {t("g5.review.challengeNote")}
              </span>
              <button
                type="button"
                onClick={() => onChallenge(existingChallengeSessionId)}
                disabled={(!step.reasoningText && !existingChallengeSessionId) || challengeLaunching}
                title={step.reasoningText || existingChallengeSessionId ? undefined : t("g5.review.challengeNeedsReasoning")}
                className={cx(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-sm text-[12px] leading-4 font-medium tabular-nums",
                  (step.reasoningText || existingChallengeSessionId) && !challengeLaunching
                    ? "cursor-pointer text-link"
                    : "cursor-not-allowed text-ink-muted",
                  FOCUS_RING,
                )}
              >
                {challengeLaunching && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}
                <span>
                  {challengeLaunching
                    ? `${t("g5.challenge.generating")} (${challengeElapsedSeconds}s)`
                    : t("g5.review.openChallenge")}
                </span>
              </button>
            </div>
            {challengeError && (
              <NoticeBanner
                tone="error"
                compact
                actions={
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={challengeLaunching}
                    onClick={() => onChallenge(existingChallengeSessionId)}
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
      </div>
    </>
  );
}
