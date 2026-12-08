/**
 * Branching Study · attempt history — Figma 05.9 and 05.10 (new-attempt dialog).
 * Data: GET /cases/:caseId/attempts + GET /branching-attempts/:id per attempt (steps count, path).
 * Past attempts are immutable; a retry creates a new attempt (POST /cases/:caseId/branching-attempts).
 * PATHS.STUDENT.HISTORY (no case) has no backend list across cases yet → empty state + gap report.
 */
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { ArrowUpDown, CircleCheck, Clock, GitBranch, History, MessageSquareText, RotateCcw } from "lucide-react";
import {
  Button,
  LearningModeBadge,
  MetricCard,
  Pagination,
  ProcessingBadge,
  ResultCount,
  SearchField,
  StatusPill,
  SubmissionBadge,
  cx,
  FOCUS_RING,
} from "@/components/ds";
import { EmptyState, NoResultsState } from "@/components/feedback";
import { PATHS, buildPath } from "@/routes/paths";
import { branchingAttemptService } from "@/services/branchingAttemptService";
import type { AttemptSummary } from "@/types";
import { Card, CardTitle, JourneyPath } from "@/pages/branching/components/parts";
import {
  errorCode,
  formatAttemptTime,
  loadCaseAttempts,
  useLoad,
  type CaseAttemptsContext,
} from "@/pages/branching/components/useStudentCase";
import { ActionError, PlayerError } from "@/pages/branching/BranchingCasePlayerPage";
import { NewAttemptDialog } from "@/pages/branching/components/NewAttemptDialog";

const PAGE_SIZES = [10, 20, 50];

export function StudentAttemptsHistoryPage() {
  const { t } = useTranslation();
  const { caseId } = useParams();
  if (!caseId) {
    return (
      <EmptyState
        icon={History}
        title={t("g5.history.allTitle")}
        description={t("g5.history.allDescription")}
        action={{ label: t("g5.history.toCourses"), to: PATHS.STUDENT.COURSES }}
      />
    );
  }
  return <CaseHistory caseId={caseId} />;
}

function CaseHistory({ caseId }: { caseId: string }) {
  const [state, reload] = useLoad(() => loadCaseAttempts(caseId), [caseId]);
  if (state.status === "loading") return <HistorySkeleton />;
  if (state.status === "error") return <PlayerError code={state.code} at={state.at} onRetry={reload} />;
  return <HistoryContent ctx={state.data} />;
}

function HistorySkeleton() {
  const { t } = useTranslation();
  return (
    <div role="status" aria-label={t("g5.common.loading")} className="flex flex-col gap-5">
      <div className="h-[290px] rounded-eb-xl bg-surface motion-safe:animate-pulse" />
      <div className="h-[312px] rounded-eb-xl bg-surface motion-safe:animate-pulse" />
    </div>
  );
}

type SortKey = "completed" | "number" | "started" | "steps" | "status";

function HistoryContent({ ctx }: { ctx: CaseAttemptsContext }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { caseData, attempts, details } = ctx;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "number", dir: -1 });
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stepsOf = (a: AttemptSummary) => details[a.id]?.steps.length ?? 0;
  const statusLabel = (a: AttemptSummary) =>
    !a.completed ? t("g5.common.inProgress") : a.reflectionStatus === "SUBMITTED" ? t("g5.common.submitted") : t("g5.common.completed");
  const statusRank = (a: AttemptSummary) => (!a.completed ? 0 : a.reflectionStatus === "SUBMITTED" ? 2 : 1);

  const submitted = attempts.filter((a) => a.reflectionStatus === "SUBMITTED").length;
  const inProgress = attempts.filter((a) => !a.completed).length;
  const totalSteps = attempts.reduce((sum, a) => sum + stepsOf(a), 0);
  const chronological = [...attempts].sort((a, b) => a.attemptNumber - b.attemptNumber);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? attempts.filter((a) => {
          const fb = a.lecturerFeedback ?? details[a.id]?.lecturerFeedback;
          return [
            caseData.title,
            t("g5.common.attemptN", { n: a.attemptNumber }),
            statusLabel(a),
            fb?.lecturerName ?? "",
            fb?.feedbackText ?? "",
          ].some((s) => s.toLowerCase().includes(q));
        })
      : attempts;
    const value = (a: AttemptSummary): number | string => {
      switch (sort.key) {
        case "completed":
          return a.completedAt ?? "";
        case "started":
          return a.startedAt;
        case "steps":
          return stepsOf(a);
        case "status":
          return statusRank(a);
        default:
          return a.attemptNumber;
      }
    };
    return [...list].sort((a, b) => (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : 0) * sort.dir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempts, details, query, sort, caseData.title, t]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const visibleFeedbackItems = visible
    .map((a) => ({
      attempt: a,
      feedback: a.lecturerFeedback ?? details[a.id]?.lecturerFeedback ?? null,
    }))
    .filter(
      (entry): entry is { attempt: AttemptSummary; feedback: NonNullable<AttemptSummary["lecturerFeedback"]> } =>
        Boolean(entry.feedback?.feedbackText?.trim()),
    );
  const latest = attempts[0];
  const maxAttempts = caseData.maxAttempts ?? null;
  const dueAt = caseData.dueAt ?? null;
  const latePolicy = caseData.latePolicy ?? "ALLOW_LATE_WITH_TAG";
  const [closedByServer, setClosedByServer] = useState(false);
  const deadlineClosed =
    (Boolean(dueAt && Date.now() > new Date(dueAt).getTime()) && latePolicy === "CLOSE_AFTER_DEADLINE") ||
    closedByServer;
  const capReached = maxAttempts !== null && attempts.length >= maxAttempts;

  async function startNew() {
    setStarting(true);
    setError(null);
    try {
      await branchingAttemptService.startAttempt(caseData.id);
      navigate(buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: caseData.id }));
    } catch (e) {
      const apiCode = isAxiosError(e) ? (e.response?.data as { code?: string; maxAttempts?: number } | undefined)?.code : undefined;
      const apiMax = isAxiosError(e) ? (e.response?.data as { maxAttempts?: number } | undefined)?.maxAttempts : undefined;
      if (errorCode(e) === 403 && apiCode === "DEADLINE_CLOSED") {
        setClosedByServer(true);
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

  const header = (key: SortKey | null, label: string, width: string) => (
    <th scope="col" className={cx("h-10 p-0 text-left font-normal", width)} aria-sort={key && sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : undefined}>
      {key ? (
        <button
          type="button"
          onClick={() => setSort((s) => ({ key, dir: s.key === key ? ((-s.dir) as 1 | -1) : 1 }))}
          className={cx("inline-flex cursor-pointer items-center gap-1 rounded-sm text-[12px] leading-4 font-medium text-ink-secondary hover:text-ink", FOCUS_RING)}
        >
          {label}
          <ArrowUpDown aria-hidden="true" size={12} className="shrink-0" />
        </button>
      ) : (
        <span className="text-[12px] leading-4 text-ink-secondary">{label}</span>
      )}
    </th>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="@container">
      <div className="grid gap-5 @min-[59rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="grid min-w-0 grid-cols-2 gap-5">
          <MetricCard variant="tile" className="h-[135px]" icon={RotateCcw} iconStrokeWidth={1.7} label={t("g5.history.metricAttempts")} value={attempts.length} />
          <MetricCard variant="tile" className="h-[135px]" icon={CircleCheck} iconStrokeWidth={0.85} label={t("g5.history.metricSubmitted")} value={submitted} />
          <MetricCard variant="tile" className="h-[135px]" icon={Clock} iconStrokeWidth={1.51} label={t("g5.history.metricInProgress")} value={inProgress} />
          <MetricCard variant="tile" className="h-[135px]" icon={GitBranch} iconStrokeWidth={1.5} label={t("g5.history.metricSteps")} value={totalSteps} />
        </div>
        <Card className="min-w-0 flex-1 gap-5">
          <CardTitle className="py-1">{t("g5.history.chartTitle")}</CardTitle>
          <StepsChart
            attempts={chronological}
            stepsOf={stepsOf}
            statusLabel={statusLabel}
            label={t("g5.history.chartTitle")}
            attemptLabel={(n) => t("g5.common.attemptN", { n })}
            stepsLabel={(count) => t("g5.common.stepsCount", { count })}
            emptyLabel={t("g5.history.noAttempts")}
          />
        </Card>
      </div>
      </div>

      <Card className="gap-2.5">
        <div className="flex items-center gap-2">
          <CardTitle className="min-w-0 flex-1">{t("g5.history.pathsTitle")}</CardTitle>
          <span className="text-[12px] leading-4 text-ink-secondary">{t("g5.common.consequenceInReview")}</span>
        </div>
        {chronological.length === 0 ? (
          <p className="text-[14px] leading-5 text-ink-secondary">{t("g5.history.noAttempts")}</p>
        ) : (
          chronological.map((a) => {
            const d = details[a.id];
            return (
              <JourneyPath
                key={a.id}
                label={t("g5.common.attemptN", { n: a.attemptNumber })}
                number={a.attemptNumber}
                steps={(d?.steps ?? []).map((s) => s.selectedOptionText)}
                outcome={a.completed ? t("g5.player.outcomeChip") : undefined}
                note={a.completed ? undefined : t("g5.history.atPoint", { n: stepsOf(a) + 1 })}
                status={statusLabel(a)}
                statusTone={a.completed ? "success" : "info"}
                inProgress={!a.completed}
              />
            );
          })
        )}
      </Card>

      <Card className="gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <CardTitle className="py-1">{t("g5.history.listTitle")}</CardTitle>
          <div className="flex flex-wrap items-center gap-3">
            <SearchField
              label={t("g5.history.search")}
              placeholder={t("g5.history.searchPlaceholder")}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
            <Button size="sm" leadingIcon={RotateCcw} onClick={() => setDialogOpen(true)} disabled={starting || capReached || deadlineClosed}>
              {t("g5.common.newAttempt")}
            </Button>
          </div>
        </div>
        {deadlineClosed && (
          <p role="status" className="rounded-eb-md border border-warning-border bg-warning-bg px-3 py-2 text-[12px] leading-4 text-warning-text">
            {dueAt ? t("g5.deadline.closedBody", { dueAt: formatAttemptTime(dueAt) }) : t("g5.deadline.closedTitle")}
          </p>
        )}
        {capReached && maxAttempts !== null && (
          <p role="status" className="rounded-eb-md bg-canvas px-3 py-2 text-[12px] leading-4 text-ink-secondary">
            {t("g5.player.maxAttemptsReached", { max: maxAttempts })}
          </p>
        )}
        <ActionError message={error} />

        {rows.length === 0 ? (
          attempts.length === 0 ? (
            <EmptyState icon={GitBranch} framed={false} title={t("g5.history.noAttempts")} className="self-center" />
          ) : (
            <NoResultsState keyword={query} onClear={() => setQuery("")} framed={false} />
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-separate border-spacing-0">
              <caption className="sr-only">{t("g5.history.listTitle")}</caption>
              <thead>
                <tr className="[&>th:first-child]:rounded-l-eb-md [&>th:first-child]:pl-4 [&>th:last-child]:rounded-r-eb-md [&>th]:bg-surface-muted">
                  {header("completed", t("g5.history.colCompleted"), "pr-3")}
                  {header("number", t("g5.history.colAttempt"), "pr-3")}
                  {header("started", t("g5.history.colStarted"), "pr-3")}
                  <th scope="col" className="hidden h-10 p-0 pr-3 text-left font-normal 2xl:table-cell">
                    <span className="text-[12px] leading-4 text-ink-secondary">{t("g5.history.colCase")}</span>
                  </th>
                  <th scope="col" className="hidden h-10 p-0 pr-3 text-left font-normal xl:table-cell">
                    <span className="text-[12px] leading-4 text-ink-secondary">{t("g5.history.colMode")}</span>
                  </th>
                  {header("steps", t("g5.history.colSteps"), "pr-3")}
                  {header("status", t("g5.history.colStatus"), "pr-3")}
                  {header(null, t("g5.history.colActions"), "pr-4")}
                </tr>
              </thead>
              <tbody>
                {visible.map((a) => (
                  <tr key={a.id} className="h-16 [&>td]:border-b [&>td]:border-line-soft">
                    <td className="pr-3 pl-4 text-[12px] leading-4 tabular-nums text-ink-secondary">{a.completedAt ? formatAttemptTime(a.completedAt) : "—"}</td>
                    <td className="pr-3">
                      <span className="flex items-center gap-2">
                        <span
                          className={cx(
                            "flex size-8 shrink-0 items-center justify-center rounded-eb-md text-[12px] leading-4 font-medium tabular-nums",
                            a.completed ? "bg-selected text-link" : "bg-warning-bg text-status-approved-text",
                          )}
                        >
                          {a.attemptNumber}
                        </span>
                        <span className="flex flex-col gap-[3px] text-[12px] leading-4">
                          <span className="font-medium text-ink">{t("g5.common.attemptN", { n: a.attemptNumber })}</span>
                          <span className="text-ink-secondary">
                            {!a.completed
                              ? t("g5.common.inProgress")
                              : a.reflectionStatus === "SUBMITTED"
                                ? t("g5.history.reflectedSub")
                                : t("g5.history.awaitingReflection")}
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="pr-3 text-[12px] leading-4 tabular-nums text-ink-secondary">{formatAttemptTime(a.startedAt)}</td>
                    <td className="hidden max-w-[240px] pr-4 text-[12px] leading-4 text-ink 2xl:table-cell">
                      <span className="line-clamp-1">{caseData.title}</span>
                    </td>
                    <td className="hidden pr-3 xl:table-cell">
                      <LearningModeBadge mode="branching">{t("g5.common.modeBranching")}</LearningModeBadge>
                    </td>
                    <td className="pr-3 text-[12px] leading-4 tabular-nums text-ink">{t("g5.common.stepsCount", { count: stepsOf(a) })}</td>
                    <td className="pr-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!a.completed ? (
                          <ProcessingBadge status="processing">{t("g5.history.processing")}</ProcessingBadge>
                        ) : a.reflectionStatus === "SUBMITTED" ? (
                          <SubmissionBadge status="submitted">{t("g5.common.submitted")}</SubmissionBadge>
                        ) : (
                          <SubmissionBadge status="reviewed">{t("g5.common.completed")}</SubmissionBadge>
                        )}
                        {Boolean(a.isLate ?? details[a.id]?.isLate) && (
                          <StatusPill tone="warning">{t("g5.deadline.lateBadge")}</StatusPill>
                        )}
                        {Boolean(a.lecturerFeedback ?? details[a.id]?.lecturerFeedback) && (
                          <StatusPill tone="success">{t("g5.history.feedbackBadge")}</StatusPill>
                        )}
                      </div>
                    </td>
                    <td>
                      {a.completed ? (
                        <Button variant="secondary" size="sm" to={buildPath(PATHS.STUDENT.BRANCHING_REVIEW, { caseId: caseData.id, attemptId: a.id })}>
                          {t("g5.history.viewJourney")}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          disabled={deadlineClosed}
                          to={deadlineClosed ? undefined : buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: caseData.id })}
                        >
                          {t("g5.history.continue")}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {visibleFeedbackItems.length > 0 && (
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex items-center gap-2">
              <MessageSquareText aria-hidden="true" size={18} className="shrink-0 text-link" />
              <h3 className="text-[14px] leading-5 font-medium text-ink">
                {t("g5.review.lecturerFeedbackCardTitle")}
              </h3>
            </div>
            {visibleFeedbackItems.map(({ attempt: a, feedback }) => (
              <div
                key={`feedback-${a.id}`}
                className="flex min-w-0 flex-col gap-2.5 rounded-eb-lg bg-canvas p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill tone="info">{t("g5.common.attemptN", { n: a.attemptNumber })}</StatusPill>
                    {feedback.lecturerName?.trim() && (
                      <span className="text-[13px] leading-5 font-medium text-ink">
                        {t("g5.review.lecturerFeedbackBy", { name: feedback.lecturerName.trim() })}
                      </span>
                    )}
                  </div>
                  <span className="text-[12px] leading-4 tabular-nums text-ink-secondary">
                    {formatAttemptTime(feedback.updatedAt ?? feedback.createdAt)}
                  </span>
                </div>
                <p className="max-w-[72ch] rounded-eb-md bg-selected px-3.5 py-3 text-[15px] leading-6 wrap-anywhere whitespace-pre-wrap text-ink">
                  {feedback.feedbackText}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between">
          <ResultCount
            leadingLabel={t("g5.history.resultLeading")}
            trailingLabel={t("g5.history.resultTrailing", { count: rows.length })}
            pageSize={pageSize}
            pageSizeOptions={PAGE_SIZES}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            pageSizeLabel={t("g5.history.pageSizeLabel")}
          />
          <Pagination
            page={current}
            pageCount={pageCount}
            onPageChange={setPage}
            labels={{
              nav: t("g5.history.paginationNav"),
              previous: t("g5.history.previousPage"),
              next: t("g5.history.nextPage"),
              page: (n) => t("g5.history.pageN", { page: n }),
            }}
          />
        </div>
      </Card>

      <NewAttemptDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onConfirm={startNew}
        busy={starting}
        nextNumber={(latest?.attemptNumber ?? 0) + 1}
        previous={latest ? { summary: latest, steps: stepsOf(latest) } : undefined}
      />
    </div>
  );
}

/**
 * "Số bước đã đi qua theo lần làm" (05.9): grid 0–5 (32px per step, label column 34 + gap 8, guide #EEF2F9),
 * bars 79 wide radius 3 (#2A4E7F finished, #00A5F5 in progress), category labels 12/16; legend with a 4px stripe.
 */
function StepsChart({
  attempts,
  stepsOf,
  statusLabel,
  label,
  attemptLabel,
  stepsLabel,
  emptyLabel,
}: {
  attempts: AttemptSummary[];
  stepsOf: (a: AttemptSummary) => number;
  statusLabel: (a: AttemptSummary) => string;
  label: string;
  attemptLabel: (n: number) => string;
  stepsLabel: (count: number) => string;
  emptyLabel: string;
}) {
  const shown = attempts.slice(-4);
  const max = Math.max(5, ...shown.map(stepsOf));
  const ticks = Array.from({ length: 6 }, (_, i) => Math.round((max / 5) * (5 - i)));
  return (
    shown.length === 0 ? <p className="text-sm text-ink-secondary">{emptyLabel}</p> : (
    <div className="flex min-w-0 flex-col gap-4">
      <figure aria-label={label} className="relative h-[214px] min-w-0">
        {ticks.map((value, i) => (
          <div key={i} aria-hidden="true" className="absolute left-0 flex w-full items-center gap-2" style={{ top: 8 + i * 32 }}>
            <span className="w-[34px] text-[12px] leading-4 text-ink-secondary">{value}</span>
            <span className="h-px flex-1 bg-surface-muted" />
          </div>
        ))}
        <div className="absolute inset-x-10 top-4 flex gap-2">
          {shown.map((attempt) => (
            <div key={attempt.id} className="flex min-w-0 flex-1 flex-col items-center">
              <div className="flex h-40 w-full items-end justify-center">
                <div
                  role="img"
                  aria-label={`${attemptLabel(attempt.attemptNumber)}: ${stepsLabel(stepsOf(attempt))}`}
                  className={cx("w-full max-w-20 rounded-t-sm", attempt.completed ? "bg-primary" : "bg-accent")}
                  style={{ height: `${Math.max(1, stepsOf(attempt) * 100 / max)}%` }}
                />
              </div>
              <span className="mt-2 text-center text-xs leading-4 text-ink-secondary">
                {attemptLabel(attempt.attemptNumber)}
              </span>
            </div>
          ))}
        </div>
      </figure>
      <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
        {shown.map((a) => (
          <li key={a.id} className="flex gap-3">
            <span aria-hidden="true" className={cx("w-1 shrink-0 rounded-[2px]", a.completed ? "bg-primary" : "bg-accent")} />
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-[12px] leading-4 text-ink-secondary">{attemptLabel(a.attemptNumber)}</span>
              <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <span className="text-[16px] leading-6 text-ink">{statusLabel(a)}</span>
                <span className="text-[12px] leading-4 text-ink-secondary">{stepsLabel(stepsOf(a))}</span>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
    )
  );
}
