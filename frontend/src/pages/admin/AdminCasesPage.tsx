/**
 * Admin · Case Study toàn hệ thống — Figma page EduBranch AI – Screens, frame 10.6 (535:7980).
 *
 * Real data integration with BE-032 (`adminService.getCases`).
 * Top analytics: Case status distribution + Mode comparison & recent updates.
 * Bottom section: Case Study library grid with search, status tabs, course filters, and pagination.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  FileText,
  GitBranch,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { cx } from "@/components/ds";
import { AdminPanel } from "@/pages/admin/components/AdminPanel";
import { EmptyState, ErrorState, SkeletonRegion } from "@/components/feedback";
import {
  adminService,
  type AdminCaseAnalytics,
  type AdminCaseItem,
  type AdminCourseItem,
} from "@/services/adminService";
import {
  computeBoundedModeBarHeights,
  mapAdminHttpErrorToKey,
} from "@/pages/admin/adminErrorHelper";
import { PATHS, buildPath } from "@/routes/paths";
import { formatDay } from "@/pages/cases/caseUi";

/** dd/mm/yyyy like the lecturer case cards (03.1); "—" when the API sent no valid date. */
const shownDay = (iso: string) => formatDay(iso) || "—";

export function AdminCasesPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCourseId = searchParams.get("courseId")?.trim() || "ALL";

  const [cases, setCases] = useState<AdminCaseItem[]>([]);
  const [total, setTotal] = useState(0);
  const [coursesList, setCoursesList] = useState<AdminCourseItem[]>([]);
  const [analytics, setAnalytics] = useState<AdminCaseAnalytics>({
    totalCases: 0,
    byStatus: { draft: 0, reviewed: 0, approved: 0, published: 0 },
    byMode: { branching: 0, review: 0 },
    recentUpdates: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Rule F2: the analytics show "—" until real numbers arrive, and again after a failed load.
  const [analyticsReady, setAnalyticsReady] = useState(false);
  const ready = analyticsReady && !loadError;
  const [reloadToken, setReloadToken] = useState(0);

  // Filters
  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState<string>("ALL");
  const [courseFilter, setCourseFilter] = useState<string>(initialCourseId);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  useEffect(() => {
    const paramCourse = searchParams.get("courseId")?.trim() || "ALL";
    setCourseFilter(paramCourse);
    setCurrentPage(1);
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    adminService
      .getCourses({ size: 100 })
      .then((res) => {
        if (!cancelled) setCoursesList(res.courses ?? []);
      })
      .catch(() => {
        if (!cancelled) setCoursesList([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCourseFilterChange = (nextCourseId: string) => {
    setCourseFilter(nextCourseId);
    setCurrentPage(1);
    if (nextCourseId === "ALL") {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ courseId: nextCourseId }, { replace: true });
    }
  };

  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    adminService
      .getCases({
        search: search.trim() || undefined,
        status: statusTab !== "ALL" ? statusTab : undefined,
        courseId: courseFilter !== "ALL" ? courseFilter : undefined,
        page: currentPage,
        size: pageSize,
      })
      .then((res) => {
        if (cancelled) return;
        setCases(res.cases ?? []);
        setTotal(Number.isFinite(res.total) ? res.total : (res.cases?.length ?? 0));
        if (res.analytics) {
          setAnalytics(res.analytics);
          setAnalyticsReady(true);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(mapAdminHttpErrorToKey(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [search, statusTab, courseFilter, currentPage, reloadToken]);

  // Client-side filtering fallback
  const filteredCases = useMemo(() => {
    let result = [...cases];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.courseName.toLowerCase().includes(q) ||
          (c.courseCode && c.courseCode.toLowerCase().includes(q)),
      );
    }
    if (statusTab !== "ALL") {
      result = result.filter((c) => c.status === statusTab);
    }
    if (courseFilter !== "ALL") {
      result = result.filter((c) => c.courseId === courseFilter);
    }
    return result;
  }, [cases, search, statusTab, courseFilter]);

  const totalCasesSafe = analytics.totalCases || 1;
  const { branchingHeightPx, reviewHeightPx } = computeBoundedModeBarHeights(
    analytics.byMode.branching,
    analytics.byMode.review,
    88,
  );
  const activeCourseObj =
    courseFilter !== "ALL" ? coursesList.find((c) => c.id === courseFilter) : undefined;
  const activeCourseLabel = activeCourseObj
    ? activeCourseObj.courseCode
      ? `${activeCourseObj.courseCode} · ${activeCourseObj.name}`
      : activeCourseObj.name
    : courseFilter !== "ALL"
      ? cases.find((c) => c.courseId === courseFilter)?.courseName ?? courseFilter
      : "";

  return (
    <div className="flex flex-1 flex-col gap-5 pb-6">
      {/* Analytics Row (Figma 10.6): side by side from 1280; stacked below so the mode card is never squeezed. */}
      <div className="flex flex-col gap-5 xl:flex-row xl:items-stretch">
        {/* Left Analytics Card: Case Study theo trạng thái */}
        <AdminPanel className="w-full shrink-0 xl:w-[478px]" title={t("g6.cases.byStatus")}>
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline gap-2">
              <span className="text-[32px] font-bold text-ink">{ready ? analytics.totalCases : "—"}</span>
              <span className="text-[14px] text-ink-secondary">{t("g6.cases.totalSuffix")}</span>
            </div>

            {/* Segmented bar (all 4 lifecycle statuses) */}
            <div className="flex h-5 w-full overflow-hidden rounded-md bg-canvas">
              <div
                style={{ width: `${(analytics.byStatus.draft / totalCasesSafe) * 100}%` }}
                className="bg-line-strong transition-opacity hover:opacity-90"
                title={`${t("g6.cases.status.draft")}: ${analytics.byStatus.draft}`}
              />
              <div
                style={{ width: `${(analytics.byStatus.reviewed / totalCasesSafe) * 100}%` }}
                className="bg-accent transition-opacity hover:opacity-90"
                title={`${t("g6.cases.status.reviewed")}: ${analytics.byStatus.reviewed}`}
              />
              <div
                style={{ width: `${(analytics.byStatus.approved / totalCasesSafe) * 100}%` }}
                className="bg-warning transition-opacity hover:opacity-90"
                title={`${t("g6.cases.status.approved")}: ${analytics.byStatus.approved}`}
              />
              <div
                style={{ width: `${(analytics.byStatus.published / totalCasesSafe) * 100}%` }}
                className="bg-primary transition-opacity hover:opacity-90"
                title={`${t("g6.cases.status.published")}: ${analytics.byStatus.published}`}
              />
            </div>

            {/* Legend grid */}
            <div className="grid grid-cols-2 gap-2.5 pt-2 text-[13px]">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-line-strong" />
                <span className="text-ink-secondary">{t("g6.cases.status.draft")}</span>
                <span className="ml-auto font-medium text-ink">
                  {ready ? `${analytics.totalCases > 0 ? Math.round((analytics.byStatus.draft / analytics.totalCases) * 100) : 0}% (${analytics.byStatus.draft})` : "—"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-primary" />
                <span className="text-ink-secondary">{t("g6.cases.status.published")}</span>
                <span className="ml-auto font-medium text-ink">
                  {ready ? `${analytics.totalCases > 0 ? Math.round((analytics.byStatus.published / analytics.totalCases) * 100) : 0}% (${analytics.byStatus.published})` : "—"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-accent" />
                <span className="text-ink-secondary">{t("g6.cases.status.reviewed")}</span>
                <span className="ml-auto font-medium text-ink">
                  {ready ? `${analytics.totalCases > 0 ? Math.round((analytics.byStatus.reviewed / analytics.totalCases) * 100) : 0}% (${analytics.byStatus.reviewed})` : "—"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-warning" />
                <span className="text-ink-secondary">{t("g6.cases.status.approved")}</span>
                <span className="ml-auto font-medium text-ink">
                  {ready ? `${analytics.totalCases > 0 ? Math.round((analytics.byStatus.approved / analytics.totalCases) * 100) : 0}% (${analytics.byStatus.approved})` : "—"}
                </span>
              </div>
            </div>
          </div>
        </AdminPanel>

        {/* Right Analytics Card: Chế độ học theo case & Cập nhật gần đây */}
        <AdminPanel className="min-w-0 flex-1" title={t("g6.cases.byMode")}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
            {/* Proportional Vertical Mode Bars strictly bounded inside h-36 */}
            <div className="flex shrink-0 flex-col gap-3">
              <div className="flex h-36 items-end gap-6 overflow-hidden pt-2">
                {/* Branching Column */}
                <div className="flex flex-col items-center justify-end gap-1.5">
                  <span className="text-[13px] font-semibold tabular-nums text-ink">
                    {ready ? analytics.byMode.branching : "—"}
                  </span>
                  <div
                    style={{ height: `${branchingHeightPx}px` }}
                    className="w-14 rounded-t-md bg-primary transition-all"
                  />
                  <span className="text-[12px] font-medium whitespace-nowrap text-ink-secondary">
                    {t("g6.cases.analytics.modeBranching")}
                  </span>
                </div>

                {/* Review Column */}
                <div className="flex flex-col items-center justify-end gap-1.5">
                  <span className="text-[13px] font-semibold tabular-nums text-ink">
                    {ready ? analytics.byMode.review : "—"}
                  </span>
                  <div
                    style={{ height: `${reviewHeightPx}px` }}
                    className="w-14 rounded-t-md bg-accent transition-all"
                  />
                  <span className="text-[12px] font-medium whitespace-nowrap text-ink-secondary">
                    {t("g6.cases.analytics.modeReview")}
                  </span>
                </div>
              </div>
            </div>

            {/* Vertical Divider */}
            <div className="hidden h-36 w-px bg-line sm:block" />

            {/* Recent Updates List */}
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="text-[12px] font-semibold text-ink-secondary">{t("g6.cases.analytics.recentTitle")}</span>
              <div className="flex flex-col gap-2">
                {analytics.recentUpdates.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-eb-lg bg-canvas p-2.5 hover:bg-surface-hover transition-colors"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[13px] font-medium text-ink">{item.title}</span>
                      <span className="text-[12px] text-ink-secondary">
                        {shownDay(item.updatedAt)} · {item.learningMode === "BRANCHING_STUDY" ? t("g6.cases.card.branchingMode") : t("g6.cases.card.reviewMode")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </AdminPanel>
      </div>

      {/* Bottom Section: Kho Case Study Grid (Figma 10.6) */}
      <div className="flex flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card">
        {/* Search, Course Filter & Tabs Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-[16px] font-semibold text-ink">{t("g6.cases.library")}</h3>
            <div className="relative flex min-w-[220px] items-center">
              <Search aria-hidden="true" size={15} className="absolute left-3 text-ink-muted" />
              <input
                type="search"
                aria-label={t("g6.cases.searchPlaceholder")}
                placeholder={t("g6.cases.searchPlaceholder")}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-eb-md border border-line bg-canvas py-1.5 pr-3 pl-8 text-[13px] text-ink placeholder:text-ink-muted focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </div>

            <select
              value={courseFilter}
              onChange={(e) => handleCourseFilterChange(e.target.value)}
              aria-label={t("g3.list.courseFilter")}
              className="max-w-[240px] rounded-eb-md border border-line bg-canvas px-3 py-1.5 text-[13px] text-ink focus:border-primary focus:outline-none"
            >
              <option value="ALL">{t("g3.list.allCourses")}</option>
              {coursesList.map((co) => (
                <option key={co.id} value={co.id}>
                  {co.courseCode ? `${co.courseCode} · ${co.name}` : co.name}
                </option>
              ))}
              {courseFilter !== "ALL" && !coursesList.some((co) => co.id === courseFilter) && (
                <option value={courseFilter}>{activeCourseLabel}</option>
              )}
            </select>

            {courseFilter !== "ALL" && (
              <button
                type="button"
                onClick={() => handleCourseFilterChange("ALL")}
                aria-label={t("g3.list.allCourses")}
                className="inline-flex items-center gap-1.5 rounded-full bg-selected px-2.5 py-1 text-[12px] font-medium text-primary hover:opacity-90"
              >
                <span className="max-w-[180px] truncate">{activeCourseLabel}</span>
                <X size={13} />
              </button>
            )}
          </div>

          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: "ALL", label: t("g6.cases.tabs.all", { total: analytics.totalCases }) },
              { key: "DRAFT", label: t("g6.cases.tabs.draft", { count: analytics.byStatus.draft }) },
              { key: "REVIEWED", label: t("g6.cases.tabs.reviewed", { count: analytics.byStatus.reviewed }) },
              {
                key: "APPROVED",
                label: `${t("g6.cases.status.approved")} ${analytics.byStatus.approved}`,
              },
              { key: "PUBLISHED", label: t("g6.cases.tabs.published", { count: analytics.byStatus.published }) },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusTab(tab.key);
                  setCurrentPage(1);
                }}
                className={`rounded-eb-md px-3 py-1 text-[13px] font-medium transition-colors ${
                  statusTab === tab.key
                    ? "bg-selected font-semibold text-primary"
                    : "text-ink-secondary hover:bg-canvas"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Case Cards Grid */}
        {loading ? (
          <SkeletonRegion label={t("g6.cases.loading")} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-48 rounded-eb-xl bg-canvas" />
            ))}
          </SkeletonRegion>
        ) : loadError ? (
          <ErrorState title={t("g6.cases.loadErrorTitle")} description={t(loadError)} onRetry={reload} />
        ) : filteredCases.length === 0 ? (
          <EmptyState
            icon={GitBranch}
            title={t("g6.cases.emptyFilteredTitle")}
            description={t("g6.cases.emptyFilteredDescription")}
          />
        ) : (
          // Two cards per row below 1280: four at 1024 wrap the mode tag, node count and date labels.
          <div className="grid grid-cols-2 gap-4 min-[1280px]:grid-cols-4">
            {filteredCases.map((c) => {
              const isBranching = c.learningMode === "BRANCHING_STUDY";
              const isPublished = c.status === "PUBLISHED";
              const isApproved = c.status === "APPROVED";
              const isReviewed = c.status === "REVIEWED";
              const statusLabel = isPublished
                ? t("g6.cases.status.published")
                : isApproved
                  ? t("g6.cases.status.approved")
                  : isReviewed
                    ? t("g6.cases.status.reviewed")
                    : t("g6.cases.status.draft");

              return (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-eb-xl border border-line bg-canvas p-4 transition-all hover:shadow-eb-hover"
                >
                  <div className="flex flex-col gap-2.5">
                    {/* Top status & version badges */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cx(
                            "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium",
                            isPublished
                              ? "bg-success-bg text-success-text"
                              : isApproved
                                ? "bg-warning-bg text-warning-text"
                                : isReviewed
                                  ? "bg-selected text-primary"
                                  : "border border-line bg-surface text-ink-secondary",
                          )}
                        >
                          {statusLabel}
                        </span>
                        <span className="rounded border border-line bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-ink-secondary">
                          {t("g3.list.versionBadge", { version: c.version ?? 1 })}
                        </span>
                      </div>
                      {c.isAiDraft && (
                        <span className="flex items-center gap-1 rounded border border-line bg-surface px-1.5 py-0.5 text-[12px] text-ink-muted">
                          <Sparkles size={11} />
                          {t("g6.cases.card.aiDraft")}
                        </span>
                      )}
                    </div>

                    {/* Illustration Icon */}
                    <div className="flex size-14 items-center justify-center self-center text-primary/70">
                      {isBranching ? <GitBranch size={32} /> : <FileText size={32} />}
                    </div>

                    {/* Mode tag */}
                    <div className="flex items-center justify-between text-[12px] text-ink-secondary">
                      <span className="rounded bg-surface px-1.5 py-0.5 font-medium text-primary">
                        {isBranching ? t("g6.cases.card.branchingMode") : t("g6.cases.card.reviewMode")}
                      </span>
                      <span>
                        {isBranching
                          ? t("g6.cases.card.nodesCount", { count: c.nodesCount ?? 0 })
                          : t("g6.cases.card.noTree")}
                      </span>
                    </div>

                    {/* Title & Course */}
                    <h4 className="line-clamp-2 text-[14px] font-semibold text-ink" title={c.title}>
                      {c.title}
                    </h4>
                    <p className="text-[12px] text-ink-secondary truncate">
                      {c.courseName}
                    </p>
                  </div>

                  {/* Card Footer: Updated Date & View Button */}
                  <div className="flex items-center justify-between border-t border-line/60 pt-3 mt-3 text-[12px]">
                    <span className="text-ink-muted">{t("g6.cases.card.updatedAt", { date: shownDay(c.updatedAt) })}</span>
                    <Link
                      to={buildPath(PATHS.ADMIN.CASE_RUBRIC, { caseId: c.id })}
                      className="rounded-eb-md border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink hover:bg-canvas transition-colors"
                    >
                      {t("g6.cases.card.viewAction")}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {total > pageSize && (
          <div className="flex items-center justify-between border-t border-line pt-3 text-[13px] text-ink-secondary">
            <span>
              {t("g6.cases.pagination.showing", {
                shown: filteredCases.length,
                total,
              })}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="flex size-7 items-center justify-center rounded border border-line text-ink disabled:opacity-40"
                aria-label={t("g6.cases.pagination.prev")}
              >
                &lt;
              </button>
              <span className="flex size-7 items-center justify-center rounded bg-primary text-[12px] font-semibold text-white">
                {currentPage}
              </span>
              <button
                type="button"
                disabled={currentPage * pageSize >= total}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="flex size-7 items-center justify-center rounded border border-line text-ink disabled:opacity-40"
                aria-label={t("g6.cases.pagination.next")}
              >
                &gt;
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
