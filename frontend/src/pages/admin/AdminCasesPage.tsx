import { useAdminSearch } from "./useAdminSearch";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ClipboardList,
  FileText,
  GitBranch,
  X,
} from "lucide-react";
import {
  AiOriginBadge,
  Button,
  CaseStatusBadge,
  FilterControl,
  FOCUS_RING,
  LearningModeBadge,
  Pagination,
  SearchField,
  SectionHeading,
  StatusPill,
  StatusTabs,
  cx,
  type CaseStatus as CaseBadgeStatus,
} from "@/components/ds";
import { AdminCasePreviewDrawer } from "@/pages/admin/components/AdminCasePreviewDrawer";
import { AdminPanel } from "@/pages/admin/components/AdminPanel";
import { EmptyState, ErrorState, SkeletonRegion } from "@/components/feedback";
import {
  adminService,
  type AdminCaseAnalytics,
  type AdminCaseItem,
  type AdminCourseItem,
} from "@/services/adminService";
import { mapAdminHttpErrorToKey } from "@/pages/admin/adminErrorHelper";
import { PATHS, buildPath } from "@/routes/paths";
import { formatDay } from "@/pages/cases/caseUi";

const shownDay = (iso: string) => formatDay(iso) || "—";

function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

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
  const [analyticsReady, setAnalyticsReady] = useState(false);
  const ready = analyticsReady && !loadError;
  const [reloadToken, setReloadToken] = useState(0);

  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const query = useAdminSearch(search);
  const readStatus = () => {
    const value = searchParams.get("status") ?? "ALL";
    return ["DRAFT","REVIEWED","APPROVED","PUBLISHED"].includes(value) ? value : "ALL";
  };
  const readPage = () => Math.max(1, Math.min(100000, Math.trunc(Number(searchParams.get("page"))) || 1));
  const [statusTab, setStatusTab] = useState(readStatus);
  const [courseFilter, setCourseFilter] = useState<string>(initialCourseId);
  const [currentPage, setCurrentPage] = useState(readPage);
  const [previewCase, setPreviewCase] = useState<{ id: string; lecturerName?: string } | null>(null);
  const pageSize = 10;

  const [previousParams, setPreviousParams] = useState(searchParams);
  if (previousParams !== searchParams) {
    setPreviousParams(searchParams);
    const paramCourse = searchParams.get("courseId")?.trim() || "ALL";
    const paramQuery = searchParams.get("q") ?? "";
    setCourseFilter(paramCourse);
    setSearch(paramQuery);
    setStatusTab(readStatus());
    setCurrentPage(readPage());
  }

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
    const nextParams: Record<string, string> = {};
    if (nextCourseId !== "ALL") {
      nextParams.courseId = nextCourseId;
    }
    const currentQ = search.trim();
    if (currentQ) {
      nextParams.q = currentQ;
    }
    if (statusTab !== "ALL") nextParams.status = statusTab;
    setSearchParams(nextParams, { replace: true });
  };

  const saveListPosition = (page: number, status: string, text: string) => {
    const next = new URLSearchParams(searchParams);
    if (text) next.set("q", text); else next.delete("q");
    if (status !== "ALL") next.set("status", status); else next.delete("status");
    if (page > 1) next.set("page", String(page)); else next.delete("page");
    setSearchParams(next, {replace: true, preventScrollReset: true});
  };
  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((k) => k + 1);
  }, []);

  useEffect(() => {
    if (query === null) return;
    let cancelled = false;
    adminService
      .getCases({
        search: query || undefined,
        status: statusTab !== "ALL" ? statusTab : undefined,
        courseId: courseFilter !== "ALL" ? courseFilter : undefined,
        page: currentPage,
        size: pageSize,
      })
      .then((res) => {
        if (cancelled) return;
        setLoadError(null);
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
  }, [query, statusTab, courseFilter, currentPage, reloadToken]);

  const filteredCases = useMemo(() => {
    let result = [...cases];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.courseName.toLowerCase().includes(q) ||
          (c.courseCode && c.courseCode.toLowerCase().includes(q)) ||
          (c.lecturerName && c.lecturerName.toLowerCase().includes(q)),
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

  const totalCasesSafe = Math.max(1, analytics.totalCases);
  const modeTotalSafe = Math.max(1, analytics.byMode.branching + analytics.byMode.review);

  const activeCourseObj =
    courseFilter !== "ALL" ? coursesList.find((c) => c.id === courseFilter) : undefined;
  const activeCourseLabel = activeCourseObj
    ? activeCourseObj.courseCode
      ? `${activeCourseObj.courseCode} · ${activeCourseObj.name}`
      : activeCourseObj.name
    : courseFilter !== "ALL"
      ? cases.find((c) => c.courseId === courseFilter)?.courseName ?? courseFilter
      : "";

  const courseFilterOptions = useMemo(() => {
    const opts = [
      { value: "ALL", label: t("g3.list.allCourses") },
      ...coursesList.map((co) => ({
        value: co.id,
        label: co.courseCode ? `${co.courseCode} · ${co.name}` : co.name,
      })),
    ];
    if (courseFilter !== "ALL" && !coursesList.some((co) => co.id === courseFilter)) {
      opts.push({ value: courseFilter, label: activeCourseLabel });
    }
    return opts;
  }, [coursesList, courseFilter, activeCourseLabel, t]);

  const statusTabItems = useMemo(
    () => [
      { value: "ALL", label: t("g6.cases.tabs.all", { total: analytics.totalCases }), tone: "default" as const },
      { value: "DRAFT", label: t("g6.cases.tabs.draft", { count: analytics.byStatus.draft }), tone: "neutral" as const },
      { value: "REVIEWED", label: t("g6.cases.tabs.reviewed", { count: analytics.byStatus.reviewed }), tone: "info" as const },
      { value: "APPROVED", label: `${t("g6.cases.status.approved")} ${analytics.byStatus.approved}`, tone: "warning" as const },
      { value: "PUBLISHED", label: t("g6.cases.tabs.published", { count: analytics.byStatus.published }), tone: "success" as const },
    ],
    [analytics, t],
  );

  return (
    <div className="flex flex-1 flex-col gap-5 pb-6">
      <section
        aria-labelledby="admin-cases-library"
        className="flex flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card"
      >
        <SectionHeading
          id="admin-cases-library"
          title={t("g6.cases.library")}
          count={!loading && !loadError ? total : undefined}
        />

        <div className="flex min-w-0 max-w-full flex-wrap items-center justify-between gap-3">
          <SearchField
            className="w-full sm:w-[240px]"
            label={t("g6.cases.searchPlaceholder")}
            placeholder={t("g6.cases.searchPlaceholder")}
            value={search}
            onChange={(e) => {
              saveListPosition(1, statusTab, e.target.value);
            }}
          />
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2.5">
            <StatusTabs
              label={t("g6.cases.library")}
              items={statusTabItems}
              value={statusTab}
              className="max-w-full h-auto! flex-wrap gap-y-1"
              onChange={(val) => {
                saveListPosition(1, val, search);
              }}
            />
            <FilterControl
              variant="dense"
              label={t("g3.list.courseFilter")}
              value={courseFilter}
              options={courseFilterOptions}
              className="max-w-[240px]"
              onChange={(e) => handleCourseFilterChange(e.target.value)}
            />
            {courseFilter !== "ALL" && (
              <button
                type="button"
                onClick={() => handleCourseFilterChange("ALL")}
                aria-label={t("g3.list.allCourses")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-selected px-2.5 py-1 text-[12px] font-medium whitespace-nowrap text-primary hover:opacity-90"
              >
                <span className="max-w-[180px] truncate">{activeCourseLabel}</span>
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <SkeletonRegion label={t("g6.cases.loading")} className="flex flex-col gap-2.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 w-full rounded-eb-md bg-canvas" />
            ))}
          </SkeletonRegion>
        ) : loadError ? (
          <ErrorState framed={false} title={t("g6.cases.loadErrorTitle")} description={t(loadError)} onRetry={reload} />
        ) : filteredCases.length === 0 ? (
          <EmptyState
            framed={false}
            icon={GitBranch}
            title={t("g6.cases.emptyFilteredTitle")}
            description={t("g6.cases.emptyFilteredDescription")}
          />
        ) : (
          <ul className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredCases.map((c) => {
              const isBranching = c.learningMode === "BRANCHING_STUDY";
              const statusLabel =
                c.status === "PUBLISHED"
                  ? t("g6.cases.status.published")
                  : c.status === "APPROVED"
                    ? t("g6.cases.status.approved")
                    : c.status === "REVIEWED"
                      ? t("g6.cases.status.reviewed")
                      : t("g6.cases.status.draft");

              return (
                <li key={c.id} className="flex min-w-0 flex-col gap-2 rounded-eb-lg border border-line-soft p-3">
                  <div className={cx(
                    "flex flex-row-reverse items-center justify-end gap-2",
                    isBranching ? "text-link" : "text-mode-review-text",
                  )}>
                    <div className="flex flex-wrap gap-1">
                      <CaseStatusBadge status={c.status.toLowerCase() as CaseBadgeStatus}>
                        {statusLabel}
                      </CaseStatusBadge>
                      {c.hasDraftVersion && c.status === "PUBLISHED" && (
                        <StatusPill tone="neutral" size="xs">
                          +{t("g6.cases.status.draft")}
                        </StatusPill>
                      )}
                      {c.isAiDraft && (
                        <AiOriginBadge type="draft">{t("g6.cases.card.aiDraft")}</AiOriginBadge>
                      )}
                    </div>
                    {isBranching ? <GitBranch className="shrink-0" size={18} strokeWidth={1.75} aria-hidden="true" /> : <FileText className="shrink-0" size={18} strokeWidth={1.75} aria-hidden="true" />}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <LearningModeBadge mode={isBranching ? "branching" : "review"}>
                      {isBranching ? t("g6.cases.card.branchingMode") : t("g6.cases.card.reviewMode")}
                    </LearningModeBadge>
                    <span className="text-xs tabular-nums text-ink-secondary">
                      {isBranching
                        ? t("g6.cases.card.nodesCount", { count: c.nodesCount ?? 0 })
                        : t("g3.list.noTree")}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewCase({ id: c.id, lecturerName: c.lecturerName })}
                      className={cx("min-h-8 cursor-pointer wrap-anywhere text-left font-semibold text-link hover:underline", FOCUS_RING)}
                      title={c.title}
                    >
                      {c.title}
                      {c.version != null && <span className="ml-2 text-xs text-ink-secondary">{t("g3.list.versionBadge",{version:c.version})}</span>}
                    </button>
                    <span className="text-xs text-ink-secondary wrap-anywhere">
                      {c.courseCode ? `${c.courseCode} · ${c.courseName}` : c.courseName}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-ink-secondary">
                    <span className="wrap-anywhere">{c.lecturerName || "—"}</span>
                    <span>{shownDay(c.updatedAt)}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 border-t border-line pt-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      leadingIcon={ClipboardList}
                      to={buildPath(PATHS.ADMIN.CASE_RUBRIC, { caseId: c.id })}
                    >
                      {t("caseReview.openRubric")}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {total > pageSize && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3 text-[13px] tabular-nums text-ink-secondary">
            <span>
              {t("g6.cases.pagination.showing", {
                shown: filteredCases.length,
                total,
              })}
            </span>
            <Pagination
              page={currentPage}
              pageCount={Math.max(1, Math.ceil(total / pageSize))}
              onPageChange={n => saveListPosition(n, statusTab, search)}
              labels={{
                nav: t("g3.list.pagination"),
                previous: t("g6.cases.pagination.prev"),
                next: t("g6.cases.pagination.next"),
                page: (n) => t("g3.list.page", { page: n }),
              }}
            />
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-2">
        <AdminPanel
          title={t("g6.cases.byStatus")}
          actions={
            <span className="text-[14px] font-semibold whitespace-nowrap tabular-nums text-ink">
              {ready ? `${analytics.totalCases} ${t("g6.cases.totalSuffix")}` : "—"}
            </span>
          }
        >
          <div className="flex flex-col gap-3">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-canvas">
              <div
                style={{ width: `${(analytics.byStatus.published / totalCasesSafe) * 100}%` }}
                className="bg-primary transition-all"
                title={`${t("g6.cases.status.published")}: ${analytics.byStatus.published}`}
              />
              <div
                style={{ width: `${(analytics.byStatus.approved / totalCasesSafe) * 100}%` }}
                className="bg-warning transition-all"
                title={`${t("g6.cases.status.approved")}: ${analytics.byStatus.approved}`}
              />
              <div
                style={{ width: `${(analytics.byStatus.reviewed / totalCasesSafe) * 100}%` }}
                className="bg-accent transition-all"
                title={`${t("g6.cases.status.reviewed")}: ${analytics.byStatus.reviewed}`}
              />
              <div
                style={{ width: `${(analytics.byStatus.draft / totalCasesSafe) * 100}%` }}
                className="bg-line-strong transition-all"
                title={`${t("g6.cases.status.draft")}: ${analytics.byStatus.draft}`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 text-[12.5px] tabular-nums">
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex min-w-0 items-center gap-1.5 text-ink-secondary">
                  <span className="size-2 shrink-0 rounded-full bg-primary" />
                  <span className="truncate">{t("g6.cases.status.published")}</span>
                </span>
                <span className="shrink-0 font-semibold whitespace-nowrap text-ink">
                  {ready ? `${analytics.byStatus.published} (${pct(analytics.byStatus.published, analytics.totalCases)}%)` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex min-w-0 items-center gap-1.5 text-ink-secondary">
                  <span className="size-2 shrink-0 rounded-full bg-line-strong" />
                  <span className="truncate">{t("g6.cases.status.draft")}</span>
                </span>
                <span className="shrink-0 font-medium whitespace-nowrap text-ink">{ready ? analytics.byStatus.draft : "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex min-w-0 items-center gap-1.5 text-ink-secondary">
                  <span className="size-2 shrink-0 rounded-full bg-accent" />
                  <span className="truncate">{t("g6.cases.status.reviewed")}</span>
                </span>
                <span className="shrink-0 font-medium whitespace-nowrap text-ink">{ready ? analytics.byStatus.reviewed : "—"}</span>
              </div>
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex min-w-0 items-center gap-1.5 text-ink-secondary">
                  <span className="size-2 shrink-0 rounded-full bg-warning" />
                  <span className="truncate">{t("g6.cases.status.approved")}</span>
                </span>
                <span className="shrink-0 font-medium whitespace-nowrap text-ink">{ready ? analytics.byStatus.approved : "—"}</span>
              </div>
            </div>
          </div>
        </AdminPanel>

        <AdminPanel title={t("g6.cases.byMode")}>
          <div className="flex flex-col gap-3 text-[12.5px] tabular-nums">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-ink">{t("g6.cases.card.branchingMode")}</span>
                <span className="font-semibold text-ink">
                  {ready ? `${analytics.byMode.branching} (${pct(analytics.byMode.branching, analytics.byMode.branching + analytics.byMode.review)}%)` : "—"}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
                <div
                  style={{ width: `${ready ? (analytics.byMode.branching / modeTotalSafe) * 100 : 0}%` }}
                  className="h-full rounded-full bg-primary transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-ink">{t("g6.cases.card.reviewMode")}</span>
                <span className="font-semibold text-ink">
                  {ready ? `${analytics.byMode.review} (${pct(analytics.byMode.review, analytics.byMode.branching + analytics.byMode.review)}%)` : "—"}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
                <div
                  style={{ width: `${ready ? (analytics.byMode.review / modeTotalSafe) * 100 : 0}%` }}
                  className="h-full rounded-full bg-accent transition-all"
                />
              </div>
            </div>
          </div>
        </AdminPanel>
      </div>

      <AdminCasePreviewDrawer
        open={previewCase !== null}
        onClose={() => setPreviewCase(null)}
        caseId={previewCase?.id ?? null}
        fallbackLecturerName={previewCase?.lecturerName}
      />
    </div>
  );
}
