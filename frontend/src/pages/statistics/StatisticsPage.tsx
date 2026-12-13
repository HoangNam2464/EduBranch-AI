import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ChartColumn,
  CircleCheck,
  FileCheck2,
  Flag,
  GitBranch,
  Inbox,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import {
  FilterControl,
  FOCUS_RING,
  MetricCard,
  SectionHeading,
  StatusPill,
  cx,
} from "@/components/ds";
import {
  ErrorState,
  StateCard,
  EmptyState,
} from "@/components/feedback";
import { BranchStatsChart } from "@/components/stats/BranchStatsChart";
import {
  formatPercentage,
  isCaseStatisticsEmpty,
  mapStatisticsErrorStatus,
  pickInitialStatisticsCaseId,
  sortCasesForStatisticsSelector,
} from "@/pages/statistics/statisticsHelpers";
import {
  httpStatusOf,
  useLecturerCourseCases,
} from "@/pages/statistics/useLecturerCourseCases";
import {
  statisticsService,
  type CaseStatisticsDto,
} from "@/services/statisticsService";
import type { Case } from "@/types";
import { CourseQuickSwitcher } from "@/pages/courses/components/CourseQuickSwitcher";
import { PATHS, buildPath } from "@/routes/paths";


function extractStatsActivityCount(stats: CaseStatisticsDto | null | undefined): number {
  if (!stats) return 0;
  if (stats.learningMode === "REVIEW_STUDY" || stats.reviewStudy) {
    return stats.reviewStudy?.totalSubmissions ?? 0;
  }
  return stats.branching?.totalAttempts ?? 0;
}

/**
 * 04.3 & 05.5 Thống kê luồng học tập — Figma page EduBranch AI – Screens, node 483:15369 & Frame 05.5 (FE-022, EBA-417).
 *
 * Rules:
 * - Read-only statistics aggregation (contract 002 §C E8).
 * - Simple descriptive statistics only: completion rate, branch selection frequency,
 *   single vs. retry attempts, terminal outcomes.
 * - Zero third-party chart libraries (CSS percentage bars).
 * - Zero student ranking or grading.
 * - Distinct loading, empty, prompt, error (with retry), and success states.
 */

function Panel({
  title,
  subtitle,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cx(
        "flex min-w-0 flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card",
        className,
      )}
      aria-label={title}
    >
      <SectionHeading title={title} subtitle={subtitle} />
      <div className="flex min-h-0 flex-1 flex-col justify-center">{children}</div>
    </section>
  );
}

export interface StatisticsPageProps {
  fixedCourseId?: string;
}

export function StatisticsPage({ fixedCourseId }: StatisticsPageProps = {}) {
  const { t } = useTranslation();
  const { caseId: routeCaseId } = useParams<{ caseId?: string }>();
  const [searchParams] = useSearchParams();
  const preferredCaseId = routeCaseId ?? searchParams.get("caseId");
  const queryCourseId = searchParams.get("courseId");
  const { state: coursesState, retry: retryCourses } = useLecturerCourseCases();

  // Filter states
  const [selectedCourse, setSelectedCourse] = useState(
    () => fixedCourseId ?? (queryCourseId && queryCourseId.trim() ? queryCourseId.trim() : "ALL"),
  );
  const effectiveCourse = fixedCourseId ?? selectedCourse;

  const [selectedCaseId, setSelectedCaseId] = useState(() => (preferredCaseId ?? "").trim());
  const [userClearedCase, setUserClearedCase] = useState(false);

  // Statistics data states
  const [caseStats, setCaseStats] = useState<CaseStatisticsDto | null>(null);
  const [siblingStats, setSiblingStats] = useState<Record<string, CaseStatisticsDto | null>>({});
  const [siblingReload, setSiblingReload] = useState(0);
  const [isLoadingStats, setIsLoadingStats] = useState(() => Boolean((preferredCaseId ?? "").trim()));
  const [statsError, setStatsError] = useState<unknown | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (fixedCourseId) {
      setSelectedCourse(fixedCourseId);
      setUserClearedCase(false);
    }
  }, [fixedCourseId]);

  // Available courses and cases
  const courses =
    coursesState.status === "ready" ? coursesState.data.map(({ course: c }) => c) : [];

  const allCases = useMemo(() => {
    if (coursesState.status !== "ready") return [];
    return coursesState.data.flatMap(({ cases }) => cases);
  }, [coursesState]);

  const filteredCases = useMemo(() => {
    const raw =
      effectiveCourse === "ALL"
        ? allCases
        : coursesState.status === "ready"
          ? (coursesState.data.find(({ course: c }) => c.id === effectiveCourse)?.cases ?? [])
          : [];
    const eligible = raw.filter(
      (c) =>
        c.status === "PUBLISHED" ||
        Boolean(c.hasStudentActivity) ||
        (preferredCaseId && c.id === preferredCaseId.trim()),
    );
    return sortCasesForStatisticsSelector(eligible);
  }, [allCases, effectiveCourse, coursesState, preferredCaseId]);

  const selectorRepresentatives = useMemo(() => {
    const seenGroups = new Set<string>();
    const out: Case[] = [];
    for (const c of filteredCases) {
      const grp = c.caseGroupId ?? c.id;
      if (seenGroups.has(grp)) continue;
      seenGroups.add(grp);
      out.push(c);
    }
    return out;
  }, [filteredCases]);

  useEffect(() => {
    if (coursesState.status !== "ready" || !selectedCaseId) return;
    const stillVisible = filteredCases.some((c) => c.id === selectedCaseId);
    if (!stillVisible) {
      const nextDefault = pickInitialStatisticsCaseId(filteredCases, null);
      setSelectedCaseId(nextDefault ?? "");
      setCaseStats(null);
      setStatsError(null);
      setIsLoadingStats(Boolean(nextDefault));
    }
  }, [coursesState.status, filteredCases, selectedCaseId]);

  // Auto-select the first PUBLISHED (or highest-version available) case when courses load
  useEffect(() => {
    if (coursesState.status !== "ready" || selectedCaseId || userClearedCase) return;
    const defaultId = pickInitialStatisticsCaseId(filteredCases, preferredCaseId);
    if (defaultId) {
      setSelectedCaseId(defaultId);
      setCaseStats(null);
      setStatsError(null);
      setIsLoadingStats(true);
    }
  }, [coursesState.status, filteredCases, preferredCaseId, selectedCaseId, userClearedCase]);

  const selectedCaseObj = useMemo(
    () => allCases.find((c) => c.id === selectedCaseId) ?? null,
    [allCases, selectedCaseId],
  );

  const familyVersions = useMemo(() => {
    if (!selectedCaseObj) return [];
    const groupKey = selectedCaseObj.caseGroupId ?? selectedCaseObj.id;
    return filteredCases
      .filter((c) => (c.caseGroupId ?? c.id) === groupKey)
      .sort((a, b) => (b.version ?? 1) - (a.version ?? 1));
  }, [filteredCases, selectedCaseObj]);

  const familyVersionIdsKey = familyVersions.map((v) => v.id).join(",");

  useEffect(() => {
    if (familyVersions.length <= 1) {
      setSiblingStats({});
      return;
    }
    let cancelled = false;
    setSiblingStats({});
    for (const { id } of familyVersions) {
      if (id === selectedCaseId) continue;
      void statisticsService.getCaseStatistics(id).then(
        (data) => {
          if (!cancelled) setSiblingStats((prev) => ({ ...prev, [id]: data }));
        },
        () => {
          if (!cancelled) setSiblingStats((prev) => ({ ...prev, [id]: null }));
        },
      );
    }
    return () => {
      cancelled = true;
    };
  }, [familyVersionIdsKey, familyVersions.length, selectedCaseId, reloadToken, siblingReload]);

  // Handler functions update selection and state from events
  const handleCourseChange = (newCourseId: string) => {
    setSelectedCourse(newCourseId);
    setUserClearedCase(false);
    setSelectedCaseId("");
    setCaseStats(null);
    setStatsError(null);
    setIsLoadingStats(false);
  };

  const handleCaseChange = (newCaseId: string) => {
    if (newCaseId === selectedCaseId) return;
    setUserClearedCase(!newCaseId);
    setSelectedCaseId(newCaseId);
    setCaseStats(null);
    setStatsError(null);
    if (newCaseId) {
      setIsLoadingStats(true);
    } else {
      setIsLoadingStats(false);
    }
  };

  const handleRetryStats = () => {
    if (selectedCaseId) {
      setIsLoadingStats(true);
      setStatsError(null);
      setReloadToken((prev) => prev + 1);
    }
  };

  // Fetch statistics when a specific case is chosen or on retry
  useEffect(() => {
    if (!selectedCaseId) {
      return;
    }

    let isCancelled = false;

    statisticsService
      .getCaseStatistics(selectedCaseId)
      .then((data) => {
        if (!isCancelled) {
          setCaseStats(data);
          setStatsError(null);
        }
      })
      .catch((err: unknown) => {
        if (!isCancelled) {
          setStatsError(err);
          setCaseStats(null);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingStats(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [selectedCaseId, reloadToken]);

  // Render main analytics content according to states
  let mainContent: ReactNode;

  if (!selectedCaseId && coursesState.status === "error" && coursesState.code === 403) {
    mainContent = (
      <ErrorState title={t("states.forbidden.title")} description={t("states.forbidden.description")} errorCode={403} onRetry={retryCourses} />
    );
  } else if (!selectedCaseId && coursesState.status === "error") {
    mainContent = (
      <ErrorState
        title={t("g4.stats.prompt.coursesError")}
        onRetry={retryCourses}
        errorCode={coursesState.code}
        occurredAt={coursesState.at}
      />
    );
  } else if (!selectedCaseId && coursesState.status === "ready" && coursesState.data.length === 0) {
    mainContent = (
      <EmptyState icon={ChartColumn} title={t("g4.stats.prompt.noCoursesTitle")} description={t("g4.stats.prompt.noCoursesDescription")} />
    );
  } else if (!selectedCaseId) {
    // Prompt state: until a case is chosen, no numbers
    mainContent = (
      <div className="flex min-h-[400px] flex-col items-center justify-center rounded-eb-xl bg-surface p-8 text-center shadow-eb-card">
        <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-canvas text-primary">
          <ChartColumn size={28} />
        </div>
        <h3 className="text-[16px] font-medium text-ink">
          {t("g4.stats.prompt.title")}
        </h3>
        <p className="mt-2 max-w-md text-[13px] leading-5 text-ink-secondary">
          {t("g4.stats.prompt.description")}
        </p>
      </div>
    );
  } else if (isLoadingStats) {
    // Loading skeleton state
    mainContent = (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-4 min-[1920px]:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="flex h-24 flex-col justify-between rounded-eb-xl bg-surface p-4 shadow-eb-card"
            >
              <div className="h-4 w-1/2 rounded bg-canvas motion-safe:animate-pulse" />
              <div className="h-6 w-1/3 rounded bg-canvas motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
        <div className="h-72 rounded-eb-xl bg-surface p-6 shadow-eb-card motion-safe:animate-pulse" />
      </div>
    );
  } else if (statsError) {
    // Distinct error state with retry
    const statusCode = httpStatusOf(statsError);
    const errorKey = mapStatisticsErrorStatus(statusCode);
    mainContent = (
      <div className="flex min-h-[380px] items-center justify-center rounded-eb-xl bg-surface p-6 shadow-eb-card">
        <ErrorState
          framed={false}
          title={t("states.error.title")}
          description={t(errorKey)}
          onRetry={handleRetryStats}
          errorCode={statusCode}
        />
      </div>
    );
  } else if (!caseStats || (!caseStats.reviewStudy && !caseStats.branching)) {
    mainContent = <ErrorState title={t("states.error.title")} onRetry={handleRetryStats} />;
  } else if (isCaseStatisticsEmpty(caseStats)) {
    const review = caseStats.learningMode === "REVIEW_STUDY";
    mainContent = (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <MetricCard
            variant="compact"
            icon={review ? FileCheck2 : RotateCcw}
            label={t(review ? "g4.stats.reviewStudy.totalSubmissions" : "g4.stats.kpi.totalAttempts")}
            value={String(extractStatsActivityCount(caseStats))}
          />
          <MetricCard
            variant="compact"
            icon={CircleCheck}
            label={t("g4.stats.kpi.reflectionsSubmitted")}
            value={String(caseStats.reviewStudy?.flowStatus.reflected ?? caseStats.branching?.flowStatus.reflected ?? 0)}
          />
        </div>
        <div role="status" className="flex flex-col items-center rounded-eb-xl bg-surface p-8 text-center shadow-eb-card">
          <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-canvas text-ink-muted">
            <Inbox size={28} />
          </div>
          <h3 className="text-[16px] font-medium text-ink">
            {t("g4.stats.emptyCase.title")}
          </h3>
          <p className="mt-2 max-w-md text-[13px] leading-5 text-ink-secondary">
            {t("g4.stats.emptyCase.description")}
          </p>
          <Link
            to={buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: caseStats.caseId })}
            className={cx("mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-link underline", FOCUS_RING)}
          >
            <span className="wrap-anywhere">{caseStats.caseTitle}</span>
            <ArrowRight size={16} aria-hidden="true" className="shrink-0" />
          </Link>
        </div>
      </div>
    );
  } else if (caseStats.learningMode === "REVIEW_STUDY" || caseStats.reviewStudy) {
    const rs = caseStats.reviewStudy!;
    mainContent = (
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <Panel
          title={t("g4.stats.reviewStudy.title")}
          subtitle={`${t("g4.stats.reviewStudy.totalSubmissions")}: ${rs.totalSubmissions}`}
          className="lg:col-span-12"
        >
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px] leading-5 text-ink">
                <span>{t("g4.stats.reviewStudy.submitted")}</span>
                <span className="font-medium tabular-nums">{rs.flowStatus.submitted}</span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                role="progressbar"
                aria-label={t("g4.stats.reviewStudy.submitted")}
                aria-valuenow={rs.flowStatus.submitted}
                aria-valuemin={0}
                aria-valuemax={rs.totalSubmissions || 1}
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${rs.totalSubmissions > 0 ? (rs.flowStatus.submitted / rs.totalSubmissions) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px] leading-5 text-ink">
                <span>{t("g4.stats.reviewStudy.reviewed")}</span>
                <span className="font-medium tabular-nums">{rs.flowStatus.reviewed}</span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                role="progressbar"
                aria-label={t("g4.stats.reviewStudy.reviewed")}
                aria-valuenow={rs.flowStatus.reviewed}
                aria-valuemin={0}
                aria-valuemax={rs.totalSubmissions || 1}
              >
                <div
                  className="h-full rounded-full bg-primary/75"
                  style={{
                    width: `${rs.totalSubmissions > 0 ? (rs.flowStatus.reviewed / rs.totalSubmissions) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px] leading-5 text-ink">
                <span>{t("g4.stats.reviewStudy.reflected")}</span>
                <span className="font-medium tabular-nums">{rs.flowStatus.reflected}</span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                role="progressbar"
                aria-label={t("g4.stats.reviewStudy.reflected")}
                aria-valuenow={rs.flowStatus.reflected}
                aria-valuemin={0}
                aria-valuemax={rs.totalSubmissions || 1}
              >
                <div
                  className="h-full rounded-full bg-accent"
                  style={{
                    width: `${rs.totalSubmissions > 0 ? (rs.flowStatus.reflected / rs.totalSubmissions) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </Panel>

      </div>
    );
  } else if (caseStats.branching) {
    // Branching Study case analytics
    const b = caseStats.branching;
    const completionPercent = formatPercentage(b.completionRate);
    const singleVsRetry = `${b.singleAttemptStudents} / ${b.retryStudents}`;

    mainContent = (
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-4 max-sm:[overflow-wrap:anywhere] max-sm:[&>div>span[aria-hidden]]:hidden min-[1920px]:grid-cols-4">
          <MetricCard
            variant="compact"
            icon={CircleCheck}
            iconStrokeWidth={1.7}
            label={t("g4.stats.kpi.completion")}
            value={completionPercent}
          />
          <MetricCard
            variant="compact"
            icon={RotateCcw}
            iconStrokeWidth={1.5}
            label={t("g4.stats.kpi.totalAttempts")}
            value={String(b.totalAttempts)}
          />
          <MetricCard
            variant="compact"
            icon={GitBranch}
            iconStrokeWidth={1.5}
            label={t("g4.stats.kpi.singleVsRetry")}
            value={singleVsRetry}
          />
          <MetricCard
            variant="compact"
            icon={FileCheck2}
            iconStrokeWidth={1.5}
            label={t("g4.stats.kpi.reflectionsSubmitted")}
            value={String(b.flowStatus.reflected)}
          />
        </div>

        {/* Branch Selection Distribution per decision point */}
        <Panel
          title={t("g4.stats.panels.choices")}
          subtitle={t("g4.stats.branchChart.subtitle")}
          className="min-h-[380px]"
        >
          <BranchStatsChart
            decisionPoints={b.decisionPoints}
            totalAttempts={b.totalAttempts}
            isLoading={isLoadingStats}
          />
        </Panel>

        {/* Attempts and outcomes side by side from 1440px; stacked below so headings never overlap. */}
        <div className="grid grid-cols-1 gap-5 min-[1440px]:grid-cols-2">
          {/* Attempts Statistics */}
          <Panel
            title={t("g4.stats.panels.attempts")}
            subtitle={t("g4.stats.attempts.subtitle")}
            className="min-h-[320px]"
          >
            <div className="flex flex-col gap-4 py-2">
              {([
                { key: "singleLabel", count: b.singleAttemptStudents, fill: "bg-primary" },
                { key: "retryLabel", count: b.retryStudents, fill: "bg-accent" },
              ] as const).map(({ key, count, fill }) => {
                const label = t(`g4.stats.attempts.${key}`);
                const percent = b.participants ? (count / b.participants) * 100 : 0;
                return (
                  <div key={key} className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] leading-5 text-ink">
                      <span>{label}</span>
                      <span className="font-medium tabular-nums">{count} ({Math.round(percent)}%)</span>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                      role="meter"
                      aria-label={label}
                      aria-valuenow={Math.round(percent)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div className={`h-full rounded-full ${fill}`} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}

              <p className="mt-2 rounded-eb-md border border-line bg-canvas/50 p-3 text-[12px] tabular-nums text-ink-secondary">
                {t("g4.stats.attempts.totalLabel", { total: b.totalAttempts, participants: b.participants })}
              </p>
            </div>
          </Panel>

          {/* Terminal Outcomes Distribution */}
          <Panel
            title={t("g4.stats.panels.outcomes")}
            subtitle={t("g4.stats.outcomes.subtitle")}
            className="min-h-[320px]"
          >
            {b.outcomes && b.outcomes.length > 0 ? (
              <div className="flex flex-col gap-3 overflow-y-auto py-2">
                {b.outcomes.map((outcome, idx) => (
                  <div key={outcome.nodeId || idx} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Flag size={13} className="shrink-0 text-primary" />
                        <span className="truncate font-medium text-ink" title={outcome.situation}>
                          {outcome.situation}
                        </span>
                      </div>
                      <span className="shrink-0 text-ink-secondary">
                        {t("g4.stats.outcomes.reachCount", {
                          count: outcome.count,
                          percent: Math.round(outcome.percentage),
                        })}
                      </span>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                      role="progressbar"
                      aria-label={outcome.situation}
                      aria-valuenow={Math.round(outcome.percentage)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.round(outcome.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <StateCard
                  icon={ChartColumn}
                  titleAs="p"
                  title={t("g4.stats.outcomes.emptyOutcomes")}
                  className="m-auto"
                />
              </div>
            )}
          </Panel>
        </div>

      </div>
    );
  } else {
    mainContent = null;
  }

  const familyActivitySummary = useMemo(() => {
    if (familyVersions.length <= 1) return null;
    let total = 0;
    const perVersion = familyVersions.map((ver) => {
      const dto = ver.id === selectedCaseId ? caseStats : siblingStats[ver.id];
      const count = extractStatsActivityCount(dto);
      total += count;
      return { ver, count, loaded: Boolean(dto), failed: ver.id !== selectedCaseId && dto === null };
    });
    return { total, perVersion };
  }, [familyVersions, selectedCaseId, caseStats, siblingStats]);

  const activeCourseObj = effectiveCourse !== "ALL" ? courses.find((c) => c.id === effectiveCourse) : undefined;

  const activeGroupKey = selectedCaseObj ? (selectedCaseObj.caseGroupId ?? selectedCaseObj.id) : "";
  const activeDropdownId =
    selectorRepresentatives.find((c) => (c.caseGroupId ?? c.id) === activeGroupKey)?.id ?? selectedCaseId;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5">
      {/* Main Workspace (full-width without lopsided 320px right column) */}
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-eb-xl bg-surface p-4 shadow-eb-card">
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3">
            {!fixedCourseId && (
              <CourseQuickSwitcher
                courseId={effectiveCourse === "ALL" ? "" : effectiveCourse}
                courseCode={activeCourseObj?.courseCode}
                courseName={activeCourseObj?.name}
                courses={courses}
                allowAllCourses
                allCoursesLabel={t("g4.stats.filters.allCourses")}
                onSelectCourse={(nextId) => handleCourseChange(nextId || "ALL")}
              />
            )}
            <FilterControl
              label={t("g4.stats.filters.case")}
              value={activeDropdownId}
              onChange={(e) => handleCaseChange(e.target.value)}
              options={[
                { value: "", label: t("g4.stats.filters.selectCase") },
                ...selectorRepresentatives.map((c) => ({
                  value: c.id,
                  label: (c.caseGroupId ?? c.id) === activeGroupKey && selectedCaseObj ? selectedCaseObj.title : c.title,
                })),
              ]}
            />
          </div>
          {!selectedCaseId && (
            <span className="text-[12px] text-ink-secondary">
              {t("g4.stats.branchChart.subtitle")}
            </span>
          )}
        </div>

        {/* Multi-version case family activity strip (progressive disclosure when versions > 1) */}
        {familyActivitySummary && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-eb-xl border border-line-soft bg-surface px-4 py-3 shadow-eb-card">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] leading-4 font-medium text-ink-secondary">
                {t("caseReview.versioning.switcherLabel")}:
              </span>
              {familyActivitySummary.perVersion.map(({ ver, count, loaded, failed }) => {
                const active = ver.id === selectedCaseId;
                return (
                  <button
                    key={ver.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleCaseChange(ver.id)}
                    className={cx(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-eb-md border px-2.5 py-1 text-[12px] leading-4 font-medium transition-colors",
                      FOCUS_RING,
                      active
                        ? "border-primary bg-selected text-link"
                        : "border-line bg-canvas text-ink-secondary hover:bg-surface-hover hover:text-ink",
                    )}
                  >
                    <span>{t("g3.list.versionBadge", { version: ver.version ?? 1 })}</span>
                    <StatusPill tone={active ? "info" : "neutral"} size="xs">
                      {loaded ? count : failed || (active && statsError) ? "—" : "…"}
                    </StatusPill>
                  </button>
                );
              })}
            </div>
            {familyActivitySummary.perVersion.some(({ failed }) => failed) && (
              <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-error-text">
                {t("states.error.title")}
                <button
                  type="button"
                  className={cx("min-h-10 rounded-eb-sm px-2 text-link underline", FOCUS_RING)}
                  onClick={() => setSiblingReload((value) => value + 1)}
                >
                  {t("states.error.retry")}
                </button>
              </div>
            )}
            {familyActivitySummary.perVersion.every(({ loaded }) => loaded) && (
              <span className="text-[12.5px] leading-4 font-medium tabular-nums text-ink-secondary">
                {t(selectedCaseObj?.learningMode === "REVIEW_STUDY"
                  ? "g4.stats.reviewStudy.totalSubmissions"
                  : "g4.stats.kpi.totalAttempts")}: {familyActivitySummary.total}
              </span>
            )}
          </div>
        )}

        {familyActivitySummary && selectedCaseObj && (
          <h2 className="text-sm font-semibold text-ink">
            {t("g3.list.versionBadge", { version: selectedCaseObj.version ?? 1 })} · {selectedCaseObj.title}
          </h2>
        )}
        {mainContent}
      </div>
    </div>
  );
}
