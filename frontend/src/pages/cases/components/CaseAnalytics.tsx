import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FilterControl, FOCUS_RING, SectionHeading, cx, type FilterOption } from "@/components/ds";
import { PATHS, buildPath } from "@/routes/paths";
import type { Case, CaseStatus } from "@/types";
import { CASE_STATUSES, formatDay, type CaseFamily } from "@/pages/cases/caseUi";

const SWATCH: Record<CaseStatus, string> = {
  DRAFT: "bg-line-strong",
  REVIEWED: "bg-accent",
  APPROVED: "bg-warning",
  PUBLISHED: "bg-primary",
};

function pct(count: number, total: number): number {
  return total === 0 ? 0 : Math.round((count / total) * 100);
}

function countFamiliesMatchingStatus(families: CaseFamily[], status: CaseStatus): number {
  if (status === "PUBLISHED") {
    return families.filter((f) => f.primary.status === "PUBLISHED").length;
  }
  return families.filter((f) => f.primary.status === status || f.latestDraft?.status === status).length;
}

export function CaseAnalyticsStrip({
  families,
  cases,
  courseOptions,
  courseId,
  onCourseChange,
  hideCourseFilter = false,
}: {
  families?: CaseFamily[];
  cases?: Case[];
  courseOptions: FilterOption[];
  courseId: string;
  onCourseChange: (courseId: string) => void;
  hideCourseFilter?: boolean;
}) {
  const { t } = useTranslation();
  const scopedFamilies = families
    ? courseId
      ? families.filter((f) => f.primary.courseId === courseId)
      : families
    : undefined;
  const scopedCases = scopedFamilies
    ? scopedFamilies.map((f) => f.primary)
    : courseId
      ? (cases ?? []).filter((c) => c.courseId === courseId)
      : (cases ?? []);
  const total = scopedCases.length;

  const counts = Object.fromEntries(
    CASE_STATUSES.map((s) => [
      s,
      scopedFamilies
        ? countFamiliesMatchingStatus(scopedFamilies, s)
        : scopedCases.filter((c) => c.status === s).length,
    ]),
  ) as Record<CaseStatus, number>;
  const barTotalSafe = Math.max(
    1,
    CASE_STATUSES.reduce((sum, s) => sum + counts[s], 0),
  );

  const branching = scopedCases.filter((c) => c.learningMode === "BRANCHING_STUDY").length;
  const review = scopedCases.filter((c) => c.learningMode === "REVIEW_STUDY").length;
  const modeTotalSafe = Math.max(1, branching + review);
  const recentCandidates = scopedFamilies
    ? scopedFamilies.map((f) =>
        f.latestDraft && f.latestDraft.updatedAt > f.primary.updatedAt ? f.latestDraft : f.primary,
      )
    : scopedCases;
  const recent = [...recentCandidates].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3);

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-3">
      {/* 1. Lifecycle Status Summary */}
      <section
        aria-labelledby="g3-status-panel"
        className="flex min-w-0 flex-col gap-3 rounded-eb-xl bg-surface p-5 shadow-eb-card"
      >
        <SectionHeading
          id="g3-status-panel"
          title={t("g3.list.statusPanel")}
          actions={
            <span className="text-[14px] font-semibold whitespace-nowrap tabular-nums text-ink">
              {total} {t("g3.list.caseUnit")}
            </span>
          }
        />
        <div aria-hidden="true" className="flex h-2.5 w-full overflow-hidden rounded-full bg-canvas">
          {total > 0 &&
            (["PUBLISHED", "APPROVED", "REVIEWED", "DRAFT"] as CaseStatus[])
              .filter((s) => counts[s] > 0)
              .map((s) => (
                <span
                  key={s}
                  style={{ width: `${(counts[s] / barTotalSafe) * 100}%` }}
                  className={cx("transition-all", SWATCH[s])}
                />
              ))}
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12.5px] tabular-nums">
          {(["PUBLISHED", "DRAFT", "REVIEWED", "APPROVED"] as CaseStatus[]).map((s) => (
            <div key={s} className="flex items-center justify-between gap-1.5">
              <span className="flex min-w-0 items-center gap-1.5 text-ink-secondary">
                <span aria-hidden="true" className={cx("size-2 shrink-0 rounded-full", SWATCH[s])} />
                <span className="truncate">{t(`g3.status.${s}`)}</span>
              </span>
              <span className="shrink-0 font-medium whitespace-nowrap text-ink">
                {counts[s]} {counts[s] > 0 ? `(${pct(counts[s], total)}%)` : ""}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Learning Mode Split (Proportional Horizontal Bars — Zero Vertical Dead Space) */}
      <section
        aria-labelledby="g3-mode-panel"
        className="flex min-w-0 flex-col gap-3 rounded-eb-xl bg-surface p-5 shadow-eb-card"
      >
        <SectionHeading
          id="g3-mode-panel"
          title={t("g3.list.modePanel")}
          actions={
            !hideCourseFilter ? (
              <FilterControl
                variant="dense"
                label={t("g3.list.courseFilter")}
                options={courseOptions}
                value={courseId}
                className="max-w-[180px]"
                onChange={(e) => onCourseChange(e.target.value)}
              />
            ) : undefined
          }
        />
        <div role="img" aria-label={t("g3.list.chartLabel")} className="flex flex-col gap-3 text-[12.5px] tabular-nums">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-ink">{t("g3.mode.BRANCHING_STUDY")}</span>
              <span className="font-semibold text-ink">
                {branching} ({pct(branching, branching + review)}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
              <div
                style={{ width: `${total > 0 ? (branching / modeTotalSafe) * 100 : 0}%` }}
                className="h-full rounded-full bg-primary transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-ink">{t("g3.mode.REVIEW_STUDY")}</span>
              <span className="font-semibold text-ink">
                {review} ({pct(review, branching + review)}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
              <div
                style={{ width: `${total > 0 ? (review / modeTotalSafe) * 100 : 0}%` }}
                className="h-full rounded-full bg-accent transition-all"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Recently Updated Cases (Compact Hairline Rows — Zero Nested Gray Subcards) */}
      <section
        aria-labelledby="g3-recent-panel"
        className="flex min-w-0 flex-col gap-3 rounded-eb-xl bg-surface p-5 shadow-eb-card"
      >
        <SectionHeading id="g3-recent-panel" title={t("g3.list.recent")} />
        {recent.length === 0 ? (
          <p className="py-2 text-[12.5px] text-ink-secondary">{t("g3.list.recentEmpty")}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line-soft text-[12.5px]">
            {recent.map((c) => (
              <li key={c.id} className="py-1.5 first:pt-0 last:pb-0">
                <Link
                  to={buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: c.id })}
                  aria-label={t("g3.list.openCase", { title: c.title })}
                  className={cx(
                    "flex items-center justify-between gap-3 rounded-eb-sm py-0.5 hover:text-primary",
                    FOCUS_RING,
                  )}
                >
                  <span className="min-w-0 flex-1 truncate font-medium text-ink" title={c.title}>
                    {c.title}
                  </span>
                  <span className="shrink-0 whitespace-nowrap tabular-nums text-ink-secondary">
                    {formatDay(c.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
