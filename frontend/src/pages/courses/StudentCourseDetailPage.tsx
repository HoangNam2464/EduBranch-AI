import { useClock } from "@/lib/useClock";
import { offeringLabel } from "@/pages/courses/courseLabel";
import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Calendar,
  CircleCheck,
  Clock,
  Eye,
  GitBranch,
  MessageSquareText,
  Play,
  School,
  UserCheck,
} from "lucide-react";
import {
  Button,
  FOCUS_RING,
  LearningModeBadge,
  MetricCard,
  SearchField,
  SectionHeading,
  StatusPill,
  cx,
} from "@/components/ds";
import { EmptyState, ErrorState, NoResultsState } from "@/components/feedback";
import { useShellHeader, useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { Card } from "@/pages/branching/components/parts";
import { formatAttemptTime, useLoad } from "@/pages/branching/components/useStudentCase";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import { caseService } from "@/services/caseService";
import {
  courseService,
  resolveStudentDeskAssignmentPath,
  resolveStudentDeskCasePath,
} from "@/services/courseService";
import type { EnrolledCourse } from "@/services/mappers/course";
import type { Case } from "@/types";

export function StudentCourseDetailPage() {
  const { courseId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  return <StudentCourseWorkspace key={JSON.stringify([courseId, query])} courseId={courseId} initialQuery={query} />;
}

function StudentCourseWorkspace({ courseId, initialQuery }: { courseId: string; initialQuery: string }) {
  const { t, i18n } = useTranslation();
  const [state, reload] = useLoad(async () => {
    const [course, cases] = await Promise.all([
      courseService.getCourseById(courseId) as Promise<EnrolledCourse>,
      caseService.getCasesByCourse(courseId),
    ]);
    return { course, cases };
  }, [courseId]);
  const [query, setQuery] = useState(initialQuery);

  const readyCourse = state.status === "ready" ? state.data.course : null;
  const readyCases = useMemo(() => (state.status === "ready" ? state.data.cases : []), [state]);

  useShellTitle(readyCourse ? readyCourse.name : null);
  useShellHeader(
    readyCourse
      ? {
          back: {
            to: PATHS.STUDENT.COURSES,
            label: t("shell.titles.myCourses"),
          },
          crumbs: [
            { label: t("shell.titles.myCourses"), to: PATHS.STUDENT.COURSES },
            { label: readyCourse.courseCode || readyCourse.name },
          ],
        }
      : {
          back: {
            to: PATHS.STUDENT.COURSES,
            label: t("shell.titles.myCourses"),
          },
        },
  );

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return readyCases;
    return readyCases.filter((cs) => {
      const hay = `${cs.title} ${cs.description ?? ""} ${cs.learningMode}`.toLowerCase();
      return hay.includes(q);
    });
  }, [readyCases, query]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    try {
      const locale = (i18n.resolvedLanguage ?? i18n.language) === "en" ? "en-US" : "vi-VN";
      return new Date(dateStr).toLocaleDateString(locale);
    } catch {
      return dateStr;
    }
  };

  if (state.status === "loading") {
    return (
      <div
        role="status"
        aria-label={t("g5.common.loading")}
        className="flex flex-col gap-5 pt-2"
      >
        <div className="h-44 animate-pulse rounded-eb-xl bg-surface-muted" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-[76px] animate-pulse rounded-eb-xl bg-surface-muted" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-eb-xl bg-surface-muted" />
      </div>
    );
  }

  if (state.status === "error") {
    if (state.code === 403 || state.code === 404) {
      return (
        <div className="flex flex-col pt-4">
          <ErrorState
            title={t(state.code === 403 ? "states.forbidden.title" : "errors.notFound.title")}
            description={t(
              state.code === 403 ? "states.forbidden.description" : "errors.notFound.description",
            )}
            actionVariant="primary"
            action={{ label: t("shell.titles.myCourses"), to: PATHS.STUDENT.COURSES }}
            errorCode={state.code}
            className="self-center"
          />
        </div>
      );
    }
    return (
      <div className="flex flex-col pt-4">
        <ErrorState
          title={t("states.serverError.title")}
          onRetry={reload}
          errorCode={state.code}
          className="self-center"
        />
      </div>
    );
  }

  const { course, cases } = state.data;
  const publishedCount = course.publishedCasesCount ?? cases.length;
  const completedCount =
    course.completedCasesCount ?? cases.filter((c) => Boolean(c.isCompletedByStudent)).length;
  const feedbackCount = cases.filter((c) => Boolean(c.hasLecturerFeedback)).length;

  return (
    <div className="flex flex-col gap-5 pt-2">
      <Card className="gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-eb-lg bg-selected text-link">
              <School size={22} aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {course.courseCode && (
                  <StatusPill tone="info" size="xs">
                    {course.courseCode}
                  </StatusPill>
                )}
                <StatusPill tone={course.active ? "success" : "neutral"} size="xs">
                  {t(course.active ? "g5.player.open" : "g6.courses.status.archived")}
                </StatusPill>
                <StatusPill tone="neutral" size="xs">
                  {t("g5.common.notGraded")}
                </StatusPill>
              </div>
              <h2 className="text-[19px] leading-7 font-semibold tracking-[-0.015em] text-ink">
                {course.name}
              </h2>
              {offeringLabel(course) && <p className="text-sm text-ink-secondary">{offeringLabel(course)}</p>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] leading-5 text-ink-secondary">
                {course.lecturerName && (
                  <span className="inline-flex items-center gap-1.5">
                    <UserCheck size={14} className="shrink-0 text-link" aria-hidden="true" />
                    <span>{t("g2.courses.details.infoLecturer", { name: course.lecturerName })}</span>
                  </span>
                )}
                {course.enrolledAt && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Calendar size={14} className="shrink-0 text-ink-secondary" aria-hidden="true" />
                    <span>{t("g5.courses.enrolledAt", { date: formatDate(course.enrolledAt) })}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <StatusPill
            tone={publishedCount > 0 && completedCount >= publishedCount ? "success" : "info"}
            icon={publishedCount > 0 && completedCount >= publishedCount ? CircleCheck : GitBranch}
          >
            {`${completedCount}/${publishedCount} Case Study`}
          </StatusPill>
        </div>

        <div className="flex flex-col gap-1.5 rounded-eb-lg bg-canvas p-4">
          <h3 className="text-[12.5px] leading-4 font-semibold text-ink">
            {t("g2.courses.details.about")}
          </h3>
          <p className="max-w-[75ch] text-[14.5px] leading-6 whitespace-pre-line text-ink-secondary">
            {course.description?.trim() ? course.description : t("g2.courses.details.noDescription")}
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-3 overflow-hidden rounded-eb-lg bg-surface shadow-eb-card [&>*]:border-line-soft">
        <MetricCard
          variant="summary"
          icon={GitBranch}
          label={t("g5.desk.stats.publishedCases")}
          value={publishedCount}
        />
        <MetricCard
          variant="summary"
          icon={CircleCheck}
          label={t("g5.common.completed")}
          value={completedCount}
        />
        <MetricCard
          variant="summary"
          icon={MessageSquareText}
          label={t("g5.history.feedbackBadge")}
          value={feedbackCount}
        />
      </div>

      <Card className="gap-4" data-testid="student-course-cases">
        <SectionHeading
          title={t("g5.desk.stats.publishedCases")}
          count={cases.length}
          actions={
            cases.length > 0 ? (
              <SearchField
                label={t("g6.cases.searchPlaceholder")}
                placeholder={t("g6.cases.searchPlaceholder")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            ) : undefined
          }
        />

        {cases.length === 0 ? (
          <EmptyState
            icon={GitBranch}
            framed={false}
            title={t("g2.materials.noCases")}
            className="self-center"
          />
        ) : filteredCases.length === 0 ? (
          <NoResultsState
            framed={false}
            keyword={query.trim()}
            onClear={() => setQuery("")}
            className="self-center"
          />
        ) : (
          <div className="flex flex-col divide-y divide-line-soft">
            {(["active", "new", "completed"] as const).map(group => {
              const items = filteredCases.filter(cs => {
                const state = cs.learningMode !== "REVIEW_STUDY" && cs.activeAttemptId ? "active"
                  : cs.isCompletedByStudent || cs.hasLecturerFeedback ? "completed" : "new";
                return state === group;
              });
              if (!items.length) return null;
              return (
                <section key={group} className="py-3 first:pt-0">
                  <h3 className="mb-2 text-sm font-semibold text-ink-secondary">
                    {t(group==="active" ? "g5.common.inProgress" : group==="completed" ? "g5.common.completed" : "g5.desk.stats.publishedCases")} · {items.length}
                  </h3>
                  <div className="divide-y divide-line-soft">
                    {items.map(cs => <CourseCaseRow key={cs.id} cs={cs} />)}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function CourseCaseRow({ cs }: { cs: Case }) {
  const now = useClock();
  const { t } = useTranslation();
  const isReview = cs.learningMode === "REVIEW_STUDY";
  const dueAt = cs.dueAt ?? null;
  const isCompleted = Boolean(cs.isCompletedByStudent);
  const hasFeedback = Boolean(cs.hasLecturerFeedback);
  const hasActiveAttempt = !isReview && Boolean(cs.activeAttemptId);
  const isOverdue = Boolean(dueAt && !isCompleted && new Date(dueAt).getTime() < now);

  const destination = hasActiveAttempt
    ? withQuery(buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: cs.id }), { resume: 1 })
    : isCompleted || hasFeedback
      ? resolveStudentDeskAssignmentPath(cs)
      : resolveStudentDeskCasePath(cs);

  const actionLabel = hasActiveAttempt
    ? t("g5.desk.continueCase")
    : hasFeedback
      ? t("g4.queue.actions.viewFeedback")
      : isCompleted
        ? t(isReview ? "g4.queue.actions.viewDetail" : "g5.player.viewReview")
        : t("g4.queue.actions.viewDetail");

  const LeadingIcon = hasActiveAttempt
    ? Play
    : hasFeedback
      ? MessageSquareText
      : isCompleted
        ? Eye
        : undefined;

  return (
    <div className="flex flex-col items-start gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={destination}
            className={cx(
              "min-w-0 wrap-anywhere text-[15.5px] leading-6 font-semibold text-ink hover:text-link",
              FOCUS_RING,
            )}
          >
            {cs.title}
          </Link>
          <LearningModeBadge mode={isReview ? "review" : "branching"}>
            {t(isReview ? "g5.common.modeReview" : "g5.common.modeBranching")}
          </LearningModeBadge>
          {hasFeedback ? (
            <StatusPill tone="success" size="xs" icon={MessageSquareText}>
              {t("g5.history.feedbackBadge")}
            </StatusPill>
          ) : hasActiveAttempt ? (
            <StatusPill tone="warning" size="xs" icon={Clock}>
              {t("g5.common.inProgress")}
            </StatusPill>
          ) : isCompleted ? (
            <StatusPill tone="info" size="xs" icon={CircleCheck}>
              {t("g5.common.completed")}
            </StatusPill>
          ) : null}
        </div>

        {cs.description && (
          <p className="line-clamp-2 max-w-[72ch] text-[13.5px] leading-5 text-ink-secondary">
            {cs.description}
          </p>
        )}

        {dueAt && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[12px] leading-4 text-ink-secondary">
            <StatusPill tone={isOverdue ? "error" : "neutral"} size="xs" icon={Calendar}>
              {`${t("g5.deadline.label")}: ${formatAttemptTime(dueAt)}`}
            </StatusPill>
          </div>
        )}
      </div>

      <Button
        size="sm"
        variant={hasActiveAttempt || (!isCompleted && !hasFeedback) ? "primary" : "secondary"}
        leadingIcon={LeadingIcon}
        trailingIcon={!LeadingIcon ? ArrowRight : undefined}
        to={destination}
        className="shrink-0"
      >
        {actionLabel}
      </Button>
    </div>
  );
}
