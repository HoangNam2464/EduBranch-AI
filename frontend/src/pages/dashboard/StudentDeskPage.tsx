import { useClock } from "@/lib/useClock";
import { courseLabel, offeringLabel } from "@/pages/courses/courseLabel";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  GitBranch,
  KeyRound,
  MessageSquareText,
  Play,
  School,
} from "lucide-react";
import {
  Button,
  MetricCard,
  SectionHeading,
  SearchField,
  Dialog,
  StatusPill,
  cx,
  FOCUS_RING,
} from "@/components/ds";
import { EmptyState, ErrorState } from "@/components/feedback";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import { Card } from "@/pages/branching/components/parts";
import { formatAttemptTime } from "@/pages/branching/components/useStudentCase";
import {
  courseService,
  resolveStudentDeskAssignmentPath,
  resolveStudentDeskCasePath,
  type StudentDashboardAttempt,
  type StudentDashboardCase,
  type StudentDashboardData,
} from "@/services/courseService";

export function StudentDeskPage() {
  const now = useClock();
  const { t } = useTranslation();
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterQuery, setFilterQuery] = useState("");
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const selectedCourseId = searchParams.get("courseId")?.trim() || null;
  const searchKeyword = (searchParams.get("q") ?? "").trim().toLowerCase();

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await courseService.getStudentDashboard();
      setData(res);
    } catch {
      setError(t("states.serverError.description"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredActiveCases = useMemo(() => {
    if (!data) return [];
    return data.activeCases.filter((att) => {
      if (selectedCourseId && (att.course_id ?? att.courseId) !== selectedCourseId) {
        return false;
      }
      if (searchKeyword) {
        const hay = `${att.case_title} ${att.course_name} ${att.course_code ?? ""}`.toLowerCase();
        if (!hay.includes(searchKeyword)) return false;
      }
      return true;
    });
  }, [data, selectedCourseId, searchKeyword]);

  const filteredRecentCases = useMemo(() => {
    if (!data) return [];
    const activeCaseIds = new Set(
      filteredActiveCases.map((att) => att.case_id ?? att.caseId).filter(Boolean),
    );
    const activeGroupIds = new Set(
      filteredActiveCases
        .map((att) => att.case_group_id ?? att.caseGroupId ?? att.case_id ?? att.caseId)
        .filter(Boolean),
    );
    return data.recentCases.filter((cs) => {
      if (selectedCourseId && (cs.course_id ?? cs.courseId) !== selectedCourseId) {
        return false;
      }
      if (searchKeyword) {
        const hay = `${cs.title} ${cs.course_name} ${cs.course_code ?? ""}`.toLowerCase();
        if (!hay.includes(searchKeyword)) return false;
      }
      const hasFeedback = Boolean(cs.has_lecturer_feedback ?? cs.hasLecturerFeedback);
      const groupId = cs.case_group_id ?? cs.caseGroupId ?? cs.id;
      if (!hasFeedback && (activeCaseIds.has(cs.id) || activeGroupIds.has(groupId))) {
        return false;
      }
      return true;
    });
  }, [data, filteredActiveCases, selectedCourseId, searchKeyword]);

  const hasContent =
    data &&
    (data.stats.totalEnrolled > 0 ||
      data.stats.totalActiveCases > 0 ||
      data.stats.totalPublishedCases > 0);

  if (loading) {
    return (
      <div className="flex flex-col gap-5 pt-2">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-[76px] animate-pulse rounded-eb-xl bg-surface-muted" />
          ))}
        </div>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
          <div className="h-80 min-w-0 flex-1 animate-pulse rounded-eb-xl bg-surface-muted" />
          <div className="h-80 w-full shrink-0 animate-pulse rounded-eb-xl bg-surface-muted xl:w-[340px]" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col pt-2">
        <ErrorState
          title={t("states.serverError.title")}
          description={error}
          onRetry={loadDashboard}
          className="self-center"
        />
      </div>
    );
  }

  if (!hasContent || !data) {
    return (
      <div className="flex flex-col pt-2">
        <EmptyState
          icon={KeyRound}
          title={t("g5.desk.emptyTitle")}
          description={t("g5.desk.emptyBody")}
          action={{
            label: t("nav.student.joinClass"),
            to: withQuery(PATHS.STUDENT.COURSES, { join: true }),
          }}
        />
      </div>
    );
  }

  const courseOptions = [
    { id: null, label: t("g3.list.allCourses") },
    ...data.enrolledCourses.map(c => ({id:c.id, label:courseLabel(c.name,c.courseCode,c)})),
  ];
  const searchTerm = filterQuery.trim().toLocaleLowerCase();
  const visibleCourses = courseOptions.filter(o => !o.id || o.label.toLocaleLowerCase().includes(searchTerm));
  const selectedCourseLabel = courseOptions.find(o=>o.id===selectedCourseId)?.label ?? t("g3.list.allCourses");
  return (
    <div className="flex flex-col gap-5 pt-2">
      {data.enrolledCourses.length > 0 && (
        <nav aria-label={t("g5.desk.myCoursesTitle")} data-testid={selectedCourseId ? "student-desk-course-filter" : undefined}>
          <button type="button" aria-haspopup="dialog" onClick={() => { setFilterQuery(""); setFilterOpen(true); }}
            className={cx("flex min-h-11 max-w-full items-center gap-3 rounded-eb-md border border-line bg-surface px-4 py-2 text-left text-sm font-medium text-ink hover:border-primary", FOCUS_RING)}>
            <School size={18} className="shrink-0" aria-hidden />
            <span className="wrap-anywhere">{selectedCourseLabel}</span>
            <ChevronRight size={16} className="shrink-0 rotate-90" aria-hidden />
          </button>
          <Dialog open={filterOpen} onClose={() => setFilterOpen(false)} title={t("g5.desk.myCoursesTitle")} width={520}>
            <SearchField label={t("shell.searchLabel")} placeholder={t("shell.searchLabel")} className="w-full! mb-3" value={filterQuery} onChange={e=>setFilterQuery(e.target.value)} />
            <div className="flex flex-col divide-y divide-line-soft">
              {visibleCourses.map(o=>(
                <Link key={o.id ?? "all"} onClick={()=>setFilterOpen(false)} to={o.id ? withQuery(PATHS.STUDENT.ROOT,{courseId:o.id}) : PATHS.STUDENT.ROOT}
                  aria-current={o.id===selectedCourseId ? "true" : undefined}
                  className={cx("flex min-h-11 items-center justify-between gap-3 px-3 py-3 text-sm wrap-anywhere hover:bg-canvas",o.id===selectedCourseId && "bg-selected font-medium text-link",FOCUS_RING)}>
                  {o.label}{o.id===selectedCourseId && <CircleCheck size={16} className="shrink-0" aria-hidden />}
                </Link>
              ))}
              {searchTerm && visibleCourses.length === 1 && (
                <p role="status" className="p-3 text-sm text-ink-secondary">{t("states.noResults.title")}</p>
              )}
            </div>
          </Dialog>
        </nav>
      )}

      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {filteredActiveCases.length > 0 && (
            <Card className="gap-4">
              <SectionHeading
                title={t("g5.desk.activeCasesTitle")}
                count={filteredActiveCases.length}
              />
              <div className="flex flex-col divide-y divide-line-soft">
                {filteredActiveCases.map((attempt) => {
                  const dueAt = attempt.due_at ?? attempt.dueAt ?? null;
                  const isOverdue = Boolean(dueAt && new Date(dueAt).getTime() < now);
                  const resumePath = withQuery(
                    buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: attempt.case_id }),
                    { resume: 1 },
                  );
                  return (
                    <div
                      key={attempt.id}
                      className="flex flex-col items-stretch gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <Link
                          to={resumePath}
                          className={cx(
                            "wrap-anywhere text-[15px] leading-5 font-medium text-ink hover:text-link",
                            FOCUS_RING,
                          )}
                        >
                          {attempt.case_title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12px] leading-4 text-ink-secondary">
                          {attempt.course_code && (
                            <StatusPill tone="info" size="xs">
                              {attempt.course_code}
                            </StatusPill>
                          )}
                          <span className="wrap-anywhere">{attempt.course_name}</span>
                          <StatusPill tone="neutral" size="xs">
                            {t("g5.common.attemptRun", { n: attempt.attempt_number })}
                          </StatusPill>
                          {dueAt && (
                            <StatusPill tone={isOverdue ? "error" : "neutral"} size="xs" icon={Calendar}>
                              {`${t("g5.deadline.label")}: ${formatAttemptTime(dueAt)}`}
                            </StatusPill>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="max-sm:min-h-11"
                        leadingIcon={Play}
                        to={resumePath}
                      >
                        {t("g5.desk.continueCase")}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          <Card className="gap-4" data-testid="student-desk-assignments">
            <SectionHeading
              title={t("g5.desk.stats.publishedCases")}
              count={filteredRecentCases.length}
            />

            {filteredRecentCases.length === 0 ? (
              <p className="text-[14px] leading-5 text-ink-secondary">
                {t("g5.desk.newCasesEmpty")}
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-line-soft">
                {filteredRecentCases.map((cs) => (
                  <AssignmentRow key={cs.id} cs={cs} />
                ))}
              </div>
            )}
          </Card>
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-5 xl:w-[340px]">
      <div className="grid grid-cols-3 overflow-hidden rounded-eb-lg bg-surface shadow-eb-card [&>*]:border-line-soft">
        <MetricCard
          variant="summary"
          icon={School}
          label={t("g5.desk.stats.enrolledCourses")}
          value={data.stats.totalEnrolled}
        />
        <MetricCard
          variant="summary"
          icon={Clock}
          label={t("g5.desk.stats.activeCases")}
          value={data.stats.totalActiveCases}
        />
        <MetricCard
          variant="summary"
          icon={GitBranch}
          label={t("g5.desk.stats.publishedCases")}
          value={data.stats.totalPublishedCases}
        />
      </div>

          <MonthCalendar
            cases={data.recentCases}
            activeAttempts={data.activeCases}
          />

          <Card className="gap-4">
            <SectionHeading
              title={t("g5.desk.myCoursesTitle")}
              count={data.enrolledCourses.length}
            />

            {data.enrolledCourses.length === 0 ? (
              <div className="flex flex-col items-start gap-3">
                <p className="text-[14px] leading-5 text-ink-secondary">
                  {t("g5.desk.noEnrolledCourses")}
                </p>
                <Button
                  size="sm"
                  variant="primary"
                  leadingIcon={KeyRound}
                  to={withQuery(PATHS.STUDENT.COURSES, { join: true })}
                >
                  {t("g5.courses.join")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-line-soft">
                {data.enrolledCourses.map((c) => {
                  const hasCounts = typeof c.publishedCasesCount === "number";
                  return (
                    <div key={c.id} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        to={buildPath(PATHS.STUDENT.COURSE_DETAIL, { courseId: c.id })}
                        className={cx(
                          "flex items-center justify-between gap-3 rounded-eb-md py-2 transition-colors hover:bg-surface-hover",
                          FOCUS_RING,
                        )}
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {c.courseCode ? (
                              <StatusPill tone="info" size="xs">
                                {c.courseCode}
                              </StatusPill>
                            ) : (
                              <span />
                            )}
                            {hasCounts && (
                              <span className="text-[12px] leading-4 font-medium tabular-nums text-ink-secondary">
                                {`${c.completedCasesCount ?? 0}/${c.publishedCasesCount ?? 0}`}
                              </span>
                            )}
                          </div>
                          <span className="wrap-anywhere text-[14px] leading-5 font-medium text-ink">
                            {c.name}
                          </span>
                          {offeringLabel(c) && <span className="break-words text-xs text-ink-secondary">{offeringLabel(c)}</span>}
                          {c.lecturerName && (
                            <span className="wrap-anywhere text-[12px] leading-4 text-ink-secondary">
                              {c.lecturerName}
                            </span>
                          )}
                        </div>
                        <ChevronRight size={16} className="shrink-0 text-ink-secondary" aria-hidden="true" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-line-soft pt-3">
              <Link
                to={PATHS.STUDENT.COURSES}
                className={cx(
                  "inline-flex items-center gap-1 rounded-eb-sm text-[13px] leading-5 font-medium text-link hover:underline",
                  FOCUS_RING,
                )}
              >
                <span>{t("g5.desk.toCourses")}</span>
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
              {data.enrolledCourses.length > 0 && (
                <Link
                  to={withQuery(PATHS.STUDENT.COURSES, { join: true })}
                  className={cx(
                    "inline-flex items-center gap-1 rounded-eb-sm text-[12.5px] leading-4 font-medium text-ink-secondary hover:text-ink",
                    FOCUS_RING,
                  )}
                >
                  <KeyRound size={13} aria-hidden="true" />
                  <span>{t("g5.courses.join")}</span>
                </Link>
              )}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function AssignmentRow({ cs }: { cs: StudentDashboardCase }) {
  const now = useClock();
  const { t } = useTranslation();
  const mode = (cs.learning_mode ?? cs.learningMode ?? "BRANCHING_STUDY").toUpperCase();
  const isReview = mode === "REVIEW_STUDY";
  const dueAt = cs.due_at ?? cs.dueAt ?? null;
  const isCompleted = Boolean(cs.is_completed_by_student ?? cs.isCompletedByStudent);
  const hasFeedback = Boolean(cs.has_lecturer_feedback ?? cs.hasLecturerFeedback);
  const completedAttemptId = cs.latest_completed_attempt_id ?? cs.latestCompletedAttemptId ?? null;
  const feedbackAttemptId = cs.latest_feedback_attempt_id ?? cs.latestFeedbackAttemptId ?? null;
  const attemptId = hasFeedback ? (feedbackAttemptId ?? completedAttemptId) : completedAttemptId;
  const submissionId = cs.review_submission_id ?? cs.reviewSubmissionId ?? null;
  const isOverdue = Boolean(dueAt && !isCompleted && new Date(dueAt).getTime() < now);

  const destination = isCompleted || hasFeedback
    ? resolveStudentDeskAssignmentPath(cs)
    : resolveStudentDeskCasePath(cs);

  const actionLabel =
    hasFeedback && (submissionId || attemptId)
      ? t("g4.queue.actions.viewFeedback")
      : isCompleted && attemptId
        ? t("g5.player.viewReview")
        : isCompleted
          ? t("g4.queue.actions.viewDetail")
          : t("g4.queue.actions.viewDetail");



  return (
    <div className="flex flex-col items-stretch gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={destination}
            className={cx(
              "min-h-6 min-w-0 basis-full wrap-anywhere text-[15px] leading-5 font-semibold text-link hover:underline",
              FOCUS_RING,
            )}
          >
            {cs.title}<span className="sr-only"> · {actionLabel}</span>
          </Link>
          <span className="text-xs text-ink-secondary">
            {t(isReview ? "g5.common.modeReview" : "g5.common.modeBranching")}
          </span>
          {hasFeedback ? (
            <StatusPill tone="success" size="xs" icon={MessageSquareText}>
              {t("g5.history.feedbackBadge")}
            </StatusPill>
          ) : isCompleted ? (
            <StatusPill tone="info" size="xs" icon={CircleCheck}>
              {t("g5.common.completed")}
            </StatusPill>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12px] leading-4 text-ink-secondary">
          {cs.course_code && (
            <span className="font-medium">{cs.course_code}</span>
          )}
          <span className="wrap-anywhere">{cs.course_name}</span>
          {dueAt && (
            <StatusPill tone={isOverdue ? "error" : "neutral"} size="xs" icon={Calendar}>
              {`${t("g5.deadline.label")}: ${formatAttemptTime(dueAt)}`}
            </StatusPill>
          )}
        </div>
      </div>

      {!isCompleted && !hasFeedback && (
        <Button size="sm" variant="secondary" trailingIcon={ArrowRight} to={destination}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

interface CalendarDeadlineItem {
  id: string;
  title: string;
  courseCode: string | null;
  dueAt: string;
  dueDate: Date;
  dateKey: string;
  isCompleted: boolean;
  hasFeedback: boolean;
  isOverdue: boolean;
  to: string;
}

function toLocalDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function MonthCalendar({
  cases,
  activeAttempts,
}: {
  cases: StudentDashboardCase[];
  activeAttempts: StudentDashboardAttempt[];
}) {
  const { t, i18n } = useTranslation();
  const now = useClock();
  const today = new Date(now);
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const year = view.getFullYear();
  const month = view.getMonth();
  const first = new Date(year, month, 1).getDay();
  const cells = Array.from({ length: 42 }, (_, i) => new Date(year, month, 1 - first + i));
  const weeks = Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  const weekdays = t("g5.desk.weekdays", { returnObjects: true }) as string[];
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const locale = (i18n.resolvedLanguage ?? i18n.language) === "en" ? "en-US" : "vi-VN";
  const rawMonthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(view);
  const monthLabel = rawMonthLabel.charAt(0).toUpperCase() + rawMonthLabel.slice(1);

  const deadlineItems = useMemo<CalendarDeadlineItem[]>(() => {
    const seenCaseIds = new Set<string>();
    const items: CalendarDeadlineItem[] = [];

    for (const cs of cases) {
      const rawDue = cs.due_at ?? cs.dueAt ?? null;
      if (!rawDue) continue;
      const dueDate = new Date(rawDue);
      if (Number.isNaN(dueDate.getTime())) continue;
      seenCaseIds.add(cs.id);
      const isCompleted = Boolean(cs.is_completed_by_student ?? cs.isCompletedByStudent);
      const hasFeedback = Boolean(cs.has_lecturer_feedback ?? cs.hasLecturerFeedback);
      items.push({
        id: cs.id,
        title: cs.title,
        courseCode: cs.course_code ?? cs.courseCode ?? null,
        dueAt: rawDue,
        dueDate,
        dateKey: toLocalDateKey(dueDate),
        isCompleted,
        hasFeedback,
        isOverdue: !isCompleted && dueDate.getTime() < now,
        to: isCompleted || hasFeedback ? resolveStudentDeskAssignmentPath(cs) : resolveStudentDeskCasePath(cs),
      });
    }

    for (const att of activeAttempts) {
      const caseId = att.case_id ?? att.caseId ?? "";
      if (!caseId || seenCaseIds.has(caseId)) continue;
      const rawDue = att.due_at ?? att.dueAt ?? null;
      if (!rawDue) continue;
      const dueDate = new Date(rawDue);
      if (Number.isNaN(dueDate.getTime())) continue;
      seenCaseIds.add(caseId);
      items.push({
        id: caseId,
        title: att.case_title,
        courseCode: att.course_code ?? att.courseCode ?? null,
        dueAt: rawDue,
        dueDate,
        dateKey: toLocalDateKey(dueDate),
        isCompleted: false,
        hasFeedback: false,
        isOverdue: dueDate.getTime() < now,
        to: withQuery(buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId }), { resume: 1 }),
      });
    }

    return items.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  }, [cases, activeAttempts, now]);

  const byDateKey = useMemo(() => {
    const map = new Map<string, CalendarDeadlineItem[]>();
    for (const item of deadlineItems) {
      const existing = map.get(item.dateKey);
      if (existing) {
        existing.push(item);
      } else {
        map.set(item.dateKey, [item]);
      }
    }
    return map;
  }, [deadlineItems]);

  const displayedDeadlines = useMemo(() => {
    if (selectedDateKey) {
      return byDateKey.get(selectedDateKey) ?? [];
    }
    const pending = deadlineItems.filter((item) => !item.isCompleted);
    return (pending.length > 0 ? pending : deadlineItems).slice(0, 4);
  }, [byDateKey, deadlineItems, selectedDateKey]);

  const navBtn =
    "inline-flex size-8 cursor-pointer items-center justify-center rounded-eb-md bg-canvas text-ink transition-colors hover:bg-surface-hover";

  return (
    <section
      aria-label={t("g5.desk.calendar")}
      className="flex flex-col gap-3 rounded-eb-xl bg-surface p-5 shadow-eb-card"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          aria-live="polite"
          className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink"
        >
          {monthLabel}
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={t("g5.desk.previousMonth")}
            title={t("g5.desk.previousMonth")}
            onClick={() => setView(new Date(year, month - 1, 1))}
            className={cx(navBtn, FOCUS_RING)}
          >
            <ChevronLeft aria-hidden="true" size={16} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            aria-label={t("g5.desk.nextMonth")}
            title={t("g5.desk.nextMonth")}
            onClick={() => setView(new Date(year, month + 1, 1))}
            className={cx(navBtn, FOCUS_RING)}
          >
            <ChevronRight aria-hidden="true" size={16} strokeWidth={1.75} />
          </button>
        </div>
      </div>
      <table
        className="w-full table-fixed border-separate border-spacing-y-1"
        lang={i18n.resolvedLanguage ?? i18n.language}
      >
        <thead>
          <tr>
            {weekdays.map((d) => (
              <th
                key={d}
                scope="col"
                className="h-7 text-center text-[12px] leading-4 font-medium text-ink-secondary"
              >
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, w) => (
            <tr key={w}>
              {week.map((day) => {
                const isToday = sameDay(day, today);
                const outside = day.getMonth() !== month;
                const key = toLocalDateKey(day);
                const dayDeadlines = byDateKey.get(key) ?? [];
                const hasDeadlines = dayDeadlines.length > 0;
                const hasOverdue = dayDeadlines.some((d) => d.isOverdue);
                const isSelected = selectedDateKey === key;

                if (hasDeadlines) {
                  return (
                    <td key={day.toISOString()} className="h-8 p-0 text-center">
                      <button
                        type="button"
                        aria-current={isToday ? "date" : undefined}
                        aria-pressed={isSelected}
                        title={dayDeadlines.map((d) => d.title).join(" · ")}
                        onClick={() => {
                          if (outside) {
                            setView(new Date(day.getFullYear(), day.getMonth(), 1));
                          }
                          setSelectedDateKey((prev) => (prev === key ? null : key));
                        }}
                        className={cx(
                          "relative inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[12px] leading-4 font-semibold tabular-nums transition-colors",
                          isToday
                            ? "bg-primary text-ink-inverse"
                            : isSelected
                              ? "bg-selected text-primary ring-2 ring-primary"
                              : "bg-canvas text-ink hover:bg-selected",
                          FOCUS_RING,
                        )}
                      >
                        <span>{day.getDate()}</span>
                        <span
                          aria-hidden="true"
                          className={cx(
                            "absolute bottom-1 size-1.5 rounded-full",
                            isToday
                              ? "bg-ink-inverse"
                              : hasOverdue
                                ? "bg-error-text"
                                : "bg-accent",
                          )}
                        />
                      </button>
                    </td>
                  );
                }

                return (
                  <td key={day.toISOString()} className="h-8 p-0 text-center">
                    <span
                      aria-current={isToday ? "date" : undefined}
                      className={cx(
                        "inline-flex size-8 items-center justify-center rounded-full text-[12px] leading-4 tabular-nums",
                        isToday
                          ? "bg-primary font-medium text-ink-inverse"
                          : outside
                            ? "text-ink-secondary"
                            : "text-ink",
                      )}
                    >
                      {day.getDate()}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex flex-col gap-2 border-t border-line-soft pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] leading-4 font-semibold text-ink-secondary">
            {t("g5.deadline.label")}
          </span>
          {selectedDateKey && (
            <button
              type="button"
              onClick={() => setSelectedDateKey(null)}
              className={cx(
                "cursor-pointer rounded-sm text-[11.5px] leading-4 font-medium text-link hover:underline",
                FOCUS_RING,
              )}
            >
              {t("states.noResults.clear")}
            </button>
          )}
        </div>

        {displayedDeadlines.length === 0 ? (
          <p className="text-[12.5px] leading-4 text-ink-secondary">
            {t("g5.deadline.none")}
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {displayedDeadlines.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.to}
                  className={cx(
                    "flex items-center justify-between gap-2 rounded-eb-md bg-canvas px-3 py-2 transition-colors hover:bg-surface-hover",
                    FOCUS_RING,
                  )}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex items-center gap-1.5">
                      {item.courseCode && (
                        <StatusPill tone="info" size="xs">
                          {item.courseCode}
                        </StatusPill>
                      )}
                      <span className="wrap-anywhere text-[13px] leading-4 font-medium text-ink">
                        {item.title}
                      </span>
                    </div>
                    <span
                      className={cx(
                        "text-[11.5px] leading-4 tabular-nums",
                        item.isOverdue ? "font-medium text-error-text" : "text-ink-secondary",
                      )}
                    >
                      {formatAttemptTime(item.dueAt)}
                    </span>
                  </div>
                  {item.hasFeedback ? (
                    <MessageSquareText size={14} className="shrink-0 text-link" aria-hidden="true" />
                  ) : item.isCompleted ? (
                    <CircleCheck size={14} className="shrink-0 text-success" aria-hidden="true" />
                  ) : (
                    <ChevronRight size={14} className="shrink-0 text-ink-secondary" aria-hidden="true" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
