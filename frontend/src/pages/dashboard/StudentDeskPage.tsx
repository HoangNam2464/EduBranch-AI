/**
 * Student desk — Figma 07.2 "Bàn học".
 *
 * Real data: GET /student/dashboard returns enrolled courses, ongoing attempts,
 * published cases and statistics for the signed-in student.
 */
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
  Eye,
  GitBranch,
  KeyRound,
  MessageSquareText,
  Play,
  School,
  X,
} from "lucide-react";
import { Button, LearningModeBadge, StatusPill, cx, FOCUS_RING } from "@/components/ds";
import { EmptyState, ErrorState } from "@/components/feedback";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import { Card, CardTitle } from "@/pages/branching/components/parts";
import { formatAttemptTime } from "@/pages/branching/components/useStudentCase";
import {
  courseService,
  resolveStudentDeskAssignmentPath,
  resolveStudentDeskCasePath,
  type StudentDashboardCase,
  type StudentDashboardData,
} from "@/services/courseService";

export function StudentDeskPage() {
  const { t } = useTranslation();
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

  const selectedCourse = useMemo(() => {
    if (!selectedCourseId || !data) return null;
    return data.enrolledCourses.find((c) => c.id === selectedCourseId) ?? null;
  }, [data, selectedCourseId]);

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
    return data.recentCases.filter((cs) => {
      if (selectedCourseId && (cs.course_id ?? cs.courseId) !== selectedCourseId) {
        return false;
      }
      if (searchKeyword) {
        const hay = `${cs.title} ${cs.course_name} ${cs.course_code ?? ""}`.toLowerCase();
        if (!hay.includes(searchKeyword)) return false;
      }
      return true;
    });
  }, [data, selectedCourseId, searchKeyword]);

  const hasContent =
    data &&
    (data.stats.totalEnrolled > 0 ||
      data.stats.totalActiveCases > 0 ||
      data.stats.totalPublishedCases > 0);

  const filterCourseLabel =
    selectedCourse?.name ??
    filteredRecentCases[0]?.course_name ??
    filteredActiveCases[0]?.course_name ??
    selectedCourseId;

  return (
    <div className="flex flex-col gap-5 pt-2 xl:flex-row xl:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-5 self-stretch">
        {loading ? (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 animate-pulse rounded-eb-lg bg-surface-muted" />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-eb-xl bg-surface-muted" />
          </div>
        ) : error ? (
          <ErrorState
            title={t("states.serverError.title")}
            description={error}
            onRetry={loadDashboard}
            className="self-center"
          />
        ) : !hasContent ? (
          <EmptyState
            icon={KeyRound}
            title={t("g5.desk.emptyTitle")}
            description={t("g5.desk.emptyBody")}
            action={{
              label: t("nav.student.joinClass"),
              to: withQuery(PATHS.STUDENT.COURSES, { join: true }),
            }}
          />
        ) : (
          <>
            {/* Metric Cards Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <MetricTile
                icon={School}
                label={t("g5.desk.stats.enrolledCourses")}
                value={data.stats.totalEnrolled}
              />
              <MetricTile
                icon={Clock}
                label={t("g5.desk.stats.activeCases")}
                value={data.stats.totalActiveCases}
              />
              <MetricTile
                icon={GitBranch}
                label={t("g5.desk.stats.publishedCases")}
                value={data.stats.totalPublishedCases}
              />
            </div>

            {/* Active Course Filter Header (?courseId=) */}
            {selectedCourseId && (
              <div
                role="status"
                data-testid="student-desk-course-filter"
                className="flex flex-wrap items-center justify-between gap-3 rounded-eb-lg border border-line bg-selected px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <School size={18} className="shrink-0 text-link" aria-hidden="true" />
                  {selectedCourse?.courseCode && (
                    <StatusPill tone="info" size="xs">
                      {selectedCourse.courseCode}
                    </StatusPill>
                  )}
                  <span className="truncate text-[14px] leading-5 font-medium text-ink">
                    {filterCourseLabel}
                  </span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  leadingIcon={X}
                  to={PATHS.STUDENT.ROOT}
                >
                  {t("g3.list.allCourses")}
                </Button>
              </div>
            )}

            {/* In-Progress Cases Section */}
            {filteredActiveCases.length > 0 && (
              <Card className="gap-4">
                <CardTitle>{t("g5.desk.activeCasesTitle")}</CardTitle>
                <div className="flex flex-col gap-3">
                  {filteredActiveCases.map((attempt) => {
                    const dueAt = attempt.due_at ?? attempt.dueAt ?? null;
                    const version = attempt.version ?? 1;
                    return (
                      <div
                        key={attempt.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-eb-md border border-line bg-surface p-4 transition-shadow hover:shadow-eb-card sm:flex-nowrap"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-[15px] font-medium text-ink">
                              {attempt.case_title}
                            </span>
                            {version > 1 && (
                              <StatusPill tone="neutral" size="xs">
                                {t("g3.list.versionBadge", { version })}
                              </StatusPill>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-secondary">
                            <span className="rounded bg-surface-muted px-1.5 py-0.5 font-medium text-ink">
                              {attempt.course_code
                                ? `${attempt.course_code} · ${attempt.course_name}`
                                : attempt.course_name}
                            </span>
                            <span>{t("g5.common.attemptRun", { n: attempt.attempt_number })}</span>
                            {dueAt && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar size={12} aria-hidden="true" />
                                {`${t("g5.deadline.label")}: ${formatAttemptTime(dueAt)}`}
                              </span>
                            )}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          leadingIcon={Play}
                          to={buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: attempt.case_id })}
                        >
                          {t("g5.desk.continueCase")}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            {/* Prominent Main-Column Published Cases / Assignments List */}
            <Card className="gap-4" data-testid="student-desk-assignments">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{t("g5.desk.stats.publishedCases")}</CardTitle>
                <StatusPill tone="info" size="xs">
                  {filteredRecentCases.length}
                </StatusPill>
              </div>

              {filteredRecentCases.length === 0 ? (
                <p className="text-[14px] leading-5 text-ink-secondary">
                  {t("g5.desk.newCasesEmpty")}
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {filteredRecentCases.map((cs) => (
                    <AssignmentRow key={cs.id} cs={cs} />
                  ))}
                </div>
              )}
            </Card>

            {/* Enrolled Courses Section */}
            <Card className="gap-4">
              <div className="flex items-center justify-between">
                <CardTitle>{t("g5.desk.myCoursesTitle")}</CardTitle>
                <Button variant="ghost" size="sm" trailingIcon={ChevronRight} to={PATHS.STUDENT.COURSES}>
                  {t("g5.desk.toCourses")}
                </Button>
              </div>

              {data.enrolledCourses.length === 0 ? (
                <p className="text-[14px] text-ink-secondary">{t("g5.desk.noEnrolledCourses")}</p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {data.enrolledCourses.map((c) => {
                    const isFiltered = c.id === selectedCourseId;
                    const hasCounts = typeof c.publishedCasesCount === "number";
                    return (
                      <Link
                        key={c.id}
                        to={
                          isFiltered
                            ? PATHS.STUDENT.ROOT
                            : withQuery(PATHS.STUDENT.ROOT, { courseId: c.id })
                        }
                        aria-current={isFiltered ? "true" : undefined}
                        className={cx(
                          "flex items-center justify-between gap-3 rounded-eb-md border p-3.5 transition-colors",
                          isFiltered
                            ? "border-primary bg-selected"
                            : "border-line bg-surface hover:bg-surface-hover",
                          FOCUS_RING,
                        )}
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {c.courseCode && (
                              <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
                                {c.courseCode}
                              </span>
                            )}
                            {hasCounts && (
                              <span className="text-[11px] font-medium tabular-nums text-link">
                                {`${c.completedCasesCount ?? 0}/${c.publishedCasesCount ?? 0}`}
                              </span>
                            )}
                          </div>
                          <span className="truncate text-[14px] font-medium text-ink">{c.name}</span>
                          {c.lecturerName && (
                            <span className="truncate text-[12px] text-ink-secondary">
                              {c.lecturerName}
                            </span>
                          )}
                        </div>
                        <ChevronRight size={16} className="shrink-0 text-ink-secondary" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </Card>
          </>
        )}
      </div>

      <aside className="flex w-full shrink-0 flex-col gap-5 rounded-eb-xl bg-surface p-2 shadow-eb-card xl:w-80">
        <MonthCalendar />
        <div className="px-3 pt-2.5">
          <h2 className="text-[16px] leading-6 font-normal text-ink">{t("g5.desk.newCases")}</h2>
        </div>
        {filteredRecentCases.length > 0 ? (
          <div className="flex flex-col gap-2 px-3 pb-3">
            {filteredRecentCases.slice(0, 5).map((cs) => (
              <Link
                key={cs.id}
                to={resolveStudentDeskCasePath(cs)}
                className={cx(
                  "flex flex-col gap-0.5 rounded-eb-sm p-2 transition-colors hover:bg-surface-hover",
                  FOCUS_RING,
                )}
              >
                <span className="line-clamp-1 text-[13px] font-medium text-ink">{cs.title}</span>
                <span className="text-[12px] text-ink-secondary">
                  {cs.course_code ? `${cs.course_code} · ${cs.course_name}` : cs.course_name}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="px-3 pb-3 text-[14px] leading-5 text-ink-secondary">{t("g5.desk.newCasesEmpty")}</p>
        )}
      </aside>
    </div>
  );
}

function AssignmentRow({ cs }: { cs: StudentDashboardCase }) {
  const { t } = useTranslation();
  const mode = (cs.learning_mode ?? cs.learningMode ?? "BRANCHING_STUDY").toUpperCase();
  const isReview = mode === "REVIEW_STUDY";
  const version = cs.version ?? 1;
  const dueAt = cs.due_at ?? cs.dueAt ?? null;
  const isCompleted = Boolean(cs.is_completed_by_student ?? cs.isCompletedByStudent);
  const hasFeedback = Boolean(cs.has_lecturer_feedback ?? cs.hasLecturerFeedback);
  const attemptId = cs.latest_completed_attempt_id ?? cs.latestCompletedAttemptId ?? null;
  const submissionId = cs.review_submission_id ?? cs.reviewSubmissionId ?? null;

  const destination = isCompleted
    ? resolveStudentDeskAssignmentPath(cs)
    : resolveStudentDeskCasePath(cs);

  const actionLabel = hasFeedback && (submissionId || attemptId)
    ? t("g4.queue.actions.viewFeedback")
    : isCompleted && attemptId
      ? t("g5.player.viewReview")
      : isCompleted
        ? t("g4.queue.actions.viewDetail")
        : t("g5.courses.viewCases");

  const ActionIcon = hasFeedback ? MessageSquareText : isCompleted ? Eye : ArrowRight;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-eb-md border border-line bg-surface p-4 transition-shadow hover:shadow-eb-card sm:flex-nowrap">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={destination}
            className={cx("min-w-0 truncate text-[15px] leading-5 font-medium text-ink hover:text-link", FOCUS_RING)}
          >
            {cs.title}
          </Link>
          {version > 1 && (
            <StatusPill tone="neutral" size="xs">
              {t("g3.list.versionBadge", { version })}
            </StatusPill>
          )}
          <LearningModeBadge mode={isReview ? "review" : "branching"}>
            {t(isReview ? "g5.common.modeReview" : "g5.common.modeBranching")}
          </LearningModeBadge>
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

        <div className="flex flex-wrap items-center gap-2 text-[12px] leading-4 text-ink-secondary">
          <span className="rounded bg-surface-muted px-1.5 py-0.5 font-medium text-ink">
            {cs.course_code ? `${cs.course_code} · ${cs.course_name}` : cs.course_name}
          </span>
          {dueAt && (
            <span className="inline-flex items-center gap-1">
              <Calendar size={12} aria-hidden="true" />
              <span>{`${t("g5.deadline.label")}: ${formatAttemptTime(dueAt)}`}</span>
            </span>
          )}
        </div>
      </div>

      <Button
        size="sm"
        variant={isCompleted ? "secondary" : "primary"}
        leadingIcon={isCompleted ? ActionIcon : undefined}
        trailingIcon={!isCompleted ? ActionIcon : undefined}
        to={destination}
      >
        {actionLabel}
      </Button>
    </div>
  );
}

function MetricTile({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof School;
  label: string;
  value: number;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-eb-lg border border-line bg-surface p-4 shadow-eb-card">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-eb-md bg-selected text-link">
        <Icon size={22} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-[12px] leading-4 break-words text-ink-secondary">{label}</span>
        <span className="text-[22px] leading-7 font-semibold tabular-nums text-ink">{value}</span>
      </div>
    </div>
  );
}

/**
 * "Calendar" (07.2): #DFEDF9, radius 14, padding 12, gap 20. Month 16/24 + ChevronLeft / ChevronRight (size-8);
 * weekday row 12/16 #696A70 (padding-top 10); 6 weeks of 40x36 cells, gap 6; today = 32px #2A4E7F circle.
 */
function MonthCalendar() {
  const { t, i18n } = useTranslation();
  const today = new Date();
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const year = view.getFullYear();
  const month = view.getMonth();
  const first = new Date(year, month, 1).getDay(); // 0 = Sunday ("CN") — Figma weeks start on Sunday
  const cells = Array.from({ length: 42 }, (_, i) => new Date(year, month, 1 - first + i));
  const weeks = Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  const weekdays = t("g5.desk.weekdays", { returnObjects: true }) as string[];
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const monthLabel = t("g5.desk.month", { month: month + 1, year });
  const navBtn =
    "inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-surface/70";

  return (
    <section aria-label={t("g5.desk.calendar")} className="flex flex-col gap-4 rounded-[14px] bg-selected p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 aria-live="polite" className="text-[16px] leading-6 font-normal text-ink">
          {monthLabel}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={t("g5.desk.previousMonth")}
            title={t("g5.desk.previousMonth")}
            onClick={() => setView(new Date(year, month - 1, 1))}
            className={cx(navBtn, FOCUS_RING)}
          >
            <ChevronLeft aria-hidden="true" size={16} strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label={t("g5.desk.nextMonth")}
            title={t("g5.desk.nextMonth")}
            onClick={() => setView(new Date(year, month + 1, 1))}
            className={cx(navBtn, FOCUS_RING)}
          >
            <ChevronRight aria-hidden="true" size={16} strokeWidth={2} />
          </button>
        </div>
      </div>
      <table className="w-full table-fixed border-separate border-spacing-y-1.5" lang={i18n.language}>
        <thead>
          <tr>
            {weekdays.map((d) => (
              <th key={d} scope="col" className="h-[26px] pt-2 text-center text-[12px] leading-4 font-normal text-ink-secondary">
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
                return (
                  <td key={day.toISOString()} className="h-9 p-0 text-center">
                    <span
                      aria-current={isToday ? "date" : undefined}
                      className={cx(
                        "inline-flex size-8 items-center justify-center rounded-full text-[12px] leading-4",
                        isToday ? "bg-primary text-ink-inverse" : outside ? "text-ink-muted" : "text-ink",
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
    </section>
  );
}
