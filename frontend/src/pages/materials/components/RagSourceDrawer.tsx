import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ExternalLink, FileText } from "lucide-react";
import {
  AiOriginBadge,
  Button,
  FOCUS_RING,
  Pagination,
  ProcessingBadge,
  ResultCount,
  SearchField,
  SlideOverDrawer,
  StatusPill,
  cx,
} from "@/components/ds";
import {
  ErrorState,
  NoResultsState,
  SkeletonBadge,
  SkeletonLine,
  SkeletonRegion,
  StateCard,
} from "@/components/feedback";
import { eventMetaLabel } from "@/pages/admin/adminLogLabels";
import { formatFileSize } from "@/pages/courses/courseInsights";
import { fileTypeOf, filterChunksByKeyword, formatUploadDate } from "@/pages/materials/RagSourceInspector.helpers";
import { LectureScanOverview } from "@/pages/materials/components/LectureScanOverview";
import { buildPath, PATHS } from "@/routes/paths";
import { materialService } from "@/services/materialService";
import type { MaterialChunksSummary, ProcessingStatus, TeachingMaterial } from "@/types";

type DrawerTab = "overview" | "chunks";

type BadgeStatus = "pending" | "processing" | "completed" | "failed";
const toBadgeStatus = (status: ProcessingStatus): BadgeStatus => status.toLowerCase() as BadgeStatus;
const CHUNK_PAGE_SIZES = [10, 20, 50];
const pad2 = (value: number): string => String(value).padStart(2, "0");

function errorCodeOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status;
}

export interface RagSourceDrawerProps {
  open: boolean;
  onClose: () => void;
  courseId: string;
  materialId: string | null;
  initialSearch?: string;
}

export function RagSourceDrawer({
  open,
  onClose,
  courseId,
  materialId,
  initialSearch = "",
}: RagSourceDrawerProps) {
  const { t } = useTranslation();
  const [material, setMaterial] = useState<TeachingMaterial | null>(null);
  const [chunksSummary, setChunksSummary] = useState<MaterialChunksSummary | null>(null);
  const [loading, setLoading] = useState(Boolean(open && materialId));
  const [errorCode, setErrorCode] = useState<number | undefined>(undefined);
  const [hasError, setHasError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(CHUNK_PAGE_SIZES[0]);
  const [activeTab, setActiveTab] = useState<DrawerTab>(initialSearch.trim() ? "chunks" : "overview");

  const target = open ? materialId : null;
  const [previousTarget, setPreviousTarget] = useState(target);
  const [previousSearch, setPreviousSearch] = useState(initialSearch);
  if (previousTarget !== target || previousSearch !== initialSearch) {
    setPreviousSearch(initialSearch);
    setSearch(initialSearch);
    setPage(1);
    setActiveTab(initialSearch.trim() ? "chunks" : "overview");
    if (previousTarget !== target) {
      setPreviousTarget(target);
      setLoading(Boolean(target));
      setMaterial(null);
      setChunksSummary(null);
      setHasError(false);
      setErrorCode(undefined);
    }
  }

  useEffect(() => {
    if (!open || !materialId) return;
    let cancelled = false;
    Promise.all([
      materialService.getMaterialById(materialId),
      materialService.getMaterialChunks(materialId),
    ])
      .then(([doc, summary]) => {
        if (cancelled) return;
        setMaterial(doc);
        setChunksSummary(summary);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setHasError(true);
        setErrorCode(errorCodeOf(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, materialId, reloadTick]);

  const allChunks = useMemo(() => chunksSummary?.chunks ?? [], [chunksSummary]);
  const filteredChunks = useMemo(() => filterChunksByKeyword(allChunks, search), [allChunks, search]);
  const pageCount = Math.max(1, Math.ceil(filteredChunks.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleChunks = filteredChunks.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const docType = material ? fileTypeOf(material) : null;
  const uploaded = formatUploadDate(material?.uploadedAt);
  const standaloneHref =
    courseId && materialId
      ? buildPath(PATHS.LECTURER.MATERIAL_SOURCES, { courseId, materialId })
      : null;

  let body: ReactNode;
  if (loading) {
    body = (
      <SkeletonRegion label={t("ragInspector.chunks.loading")} className="flex flex-col gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2.5 rounded-eb-lg bg-canvas px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <SkeletonBadge width={56} />
              <SkeletonLine width={72} size="sm" />
            </div>
            <SkeletonLine width="94%" size="sm" />
            <SkeletonLine width="78%" size="sm" />
          </div>
        ))}
      </SkeletonRegion>
    );
  } else if (hasError) {
    const isForbidden = errorCode === 403;
    body = (
      <ErrorState
        framed={false}
        title={t(isForbidden ? "states.forbidden.title" : "ragInspector.error.title")}
        description={t(isForbidden ? "states.forbidden.description" : "ragInspector.error.description")}
        onRetry={() => { setLoading(true); setHasError(false); setReloadTick((k) => k + 1); }}
        errorCode={errorCode}
      />
    );
  } else if (!material) {
    body = null;
  } else {
    const isProcessing = material.processingStatus === "PENDING" || material.processingStatus === "PROCESSING";
    const isFailed = material.processingStatus === "FAILED";
    const resolvedScanSummary = chunksSummary?.scanSummary ?? material.scanSummary;
    const hasOverviewTab =
      Boolean(resolvedScanSummary) ||
      material.processingError === "SCOPE_TOO_BROAD";
    const effectiveTab: DrawerTab = hasOverviewTab ? activeTab : "chunks";
    const resolvedPages =
      chunksSummary?.pageCount ?? resolvedScanSummary?.totalPages ?? material.extractedPages ?? null;

    body = (
      <div className="flex flex-col gap-4">
        <div className={cx("grid grid-cols-2 gap-3 rounded-eb-lg border border-line-soft bg-canvas p-3.5", effectiveTab !== "overview" && "sm:grid-cols-4")}>
          {effectiveTab !== "overview" && (
            <>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11.5px] leading-4 text-ink-secondary">{t("ragInspector.metrics.chunks")}</span>
                <span className="text-[15px] leading-5 font-semibold tabular-nums text-ink">
                  {chunksSummary ? chunksSummary.chunkCount : (material.chunkCount ?? "—")}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11.5px] leading-4 text-ink-secondary">{t("ragInspector.metrics.pages")}</span>
                <span className="text-[15px] leading-5 font-semibold tabular-nums text-ink">
                  {resolvedPages != null && resolvedPages > 0 ? resolvedPages : "—"}
                </span>
              </div>
            </>
          )}
          <div className="flex flex-col gap-0.5">
            <span className="text-[11.5px] leading-4 text-ink-secondary">{t("ragInspector.metrics.size")}</span>
            <span className="text-[15px] leading-5 font-semibold tabular-nums text-ink">
              {formatFileSize(material.sizeBytes, t)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11.5px] leading-4 text-ink-secondary">{t("ragInspector.info.uploadedAt")}</span>
            <span className="text-[14px] leading-5 font-medium tabular-nums text-ink">{uploaded ?? "—"}</span>
          </div>
        </div>

        {hasOverviewTab && (
          <div
            role="tablist"
            onKeyDown={(event) => {
              const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
              const index = tabs.indexOf(event.target as HTMLButtonElement);
              if (index < 0) return;
              const next = { Home: 0, End: tabs.length - 1, ArrowLeft: (index + tabs.length - 1) % tabs.length,
                ArrowRight: (index + 1) % tabs.length }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              tabs[next].focus();
              tabs[next].click();
            }}
            aria-label={t("ragInspector.overview.tabsLabel")}
            className="flex flex-wrap gap-1.5 border-b border-line-soft pb-2"
          >
            <button
              type="button"
              id="rag-drawer-tab-overview"
              role="tab"
              tabIndex={effectiveTab === "overview" ? 0 : -1}
              aria-selected={effectiveTab === "overview"}
              aria-controls="rag-drawer-panel-overview"
              onClick={() => setActiveTab("overview")}
              className={cx(
                "cursor-pointer rounded-eb-md px-3 py-1.5 text-[13px] leading-5 font-medium transition-colors",
                effectiveTab === "overview"
                  ? "bg-selected text-link"
                  : "text-ink-secondary hover:bg-canvas hover:text-ink",
                FOCUS_RING,
              )}
            >
              {t("ragInspector.overview.tabOverview")}
            </button>
            <button
              type="button"
              id="rag-drawer-tab-chunks"
              role="tab"
              tabIndex={effectiveTab === "chunks" ? 0 : -1}
              aria-selected={effectiveTab === "chunks"}
              aria-controls="rag-drawer-panel-chunks"
              onClick={() => setActiveTab("chunks")}
              className={cx(
                "cursor-pointer rounded-eb-md px-3 py-1.5 text-[13px] leading-5 font-medium tabular-nums transition-colors",
                effectiveTab === "chunks"
                  ? "bg-selected text-link"
                  : "text-ink-secondary hover:bg-canvas hover:text-ink",
                FOCUS_RING,
              )}
            >
              {t("ragInspector.overview.tabChunks", { count: allChunks.length })}
            </button>
          </div>
        )}

        {effectiveTab === "overview" ? (
          <div
            id="rag-drawer-panel-overview"
            role="tabpanel"
            aria-labelledby="rag-drawer-tab-overview"
          >
            <LectureScanOverview
              material={material}
              courseId={courseId}
              scanSummary={resolvedScanSummary}
              chunkCount={chunksSummary ? chunksSummary.chunkCount : material.chunkCount}
              pageCount={resolvedPages}
              onSelectStudio={onClose}
            />
          </div>
        ) : (
          <div
            id="rag-drawer-panel-chunks"
            role={hasOverviewTab ? "tabpanel" : undefined}
            aria-labelledby={hasOverviewTab ? "rag-drawer-tab-chunks" : undefined}
            className="flex flex-col gap-4"
          >
            {isFailed && (
              <div role="alert" className="flex flex-col gap-0.5 rounded-eb-lg bg-error-bg px-3.5 py-3">
                <p className="text-[12px] leading-4 font-medium text-error-text">{t("ragInspector.info.processingError")}</p>
                <p className="text-[13.5px] leading-5 break-words text-ink">
                  {material.processingError === "SCOPE_TOO_BROAD"
                    ? (resolvedScanSummary?.scopeReason || t("g2.materials.scan.rejectedScopeReason"))
                    : (eventMetaLabel(t, material.processingError) || t("ragInspector.info.processingErrorUnknown"))}
                </p>
              </div>
            )}

            {allChunks.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <SearchField
                  className="min-w-[240px] flex-1"
                  label={t("ragInspector.chunks.searchLabel")}
                  placeholder={t("ragInspector.chunks.searchPlaceholder")}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
                <AiOriginBadge type="draft">{t("ragInspector.howAiUses.badge")}</AiOriginBadge>
              </div>
            )}

            {allChunks.length === 0 ? (
              <div className="flex justify-center py-6">
                <StateCard
                  tone="empty"
                  icon={FileText}
                  iconStrokeWidth={1.7}
                  titleAs="h3"
                  title={
                    isProcessing
                      ? t("ragInspector.chunks.processingTitle")
                      : isFailed
                        ? t("ragInspector.chunks.failedTitle")
                        : t("ragInspector.chunks.emptyTitle")
                  }
                  description={
                    isProcessing
                      ? t("ragInspector.chunks.processingDescription")
                      : isFailed
                        ? t("ragInspector.chunks.failedDescription")
                        : t("ragInspector.chunks.emptyDescription")
                  }
                />
              </div>
            ) : filteredChunks.length === 0 ? (
              <NoResultsState
                framed={false}
                keyword={search.trim()}
                onClear={() => {
                  setSearch("");
                  setPage(1);
                }}
              />
            ) : (
              <>
                <ol className="flex flex-col gap-3">
                  {visibleChunks.map((chunk) => (
                    <li
                      key={chunk.id}
                      className="flex flex-col gap-2.5 rounded-eb-lg border border-line-soft bg-canvas px-4 py-3.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="shrink-0 rounded-eb-sm bg-selected px-2 py-0.5 text-[12px] leading-4 font-semibold whitespace-nowrap text-link">
                          {t("ragInspector.chunks.indexBadge", { index: pad2(chunk.chunkIndex + 1) })}
                        </span>
                        {chunk.pageNumber !== null && (
                          <span className="shrink-0 rounded-eb-sm bg-surface px-2 py-0.5 text-[12px] leading-4 whitespace-nowrap text-ink-secondary">
                            {t("ragInspector.chunks.pageBadge", { page: chunk.pageNumber })}
                          </span>
                        )}
                      </div>
                      <p className="min-w-0 break-words whitespace-pre-line text-[14.5px] leading-6 text-ink">
                        {chunk.chunkText}
                      </p>
                    </li>
                  ))}
                </ol>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3">
                  <ResultCount
                    leadingLabel={t("ragInspector.chunks.showing")}
                    trailingLabel={t("ragInspector.chunks.ofTotal", { count: filteredChunks.length })}
                    shownCount={visibleChunks.length}
                    pageSize={pageSize}
                    pageSizeOptions={CHUNK_PAGE_SIZES}
                    onPageSizeChange={(n) => {
                      setPageSize(n);
                      setPage(1);
                    }}
                    pageSizeLabel={t("ragInspector.chunks.pageSize")}
                  />
                  {pageCount > 1 && (
                    <Pagination
                      page={currentPage}
                      pageCount={pageCount}
                      onPageChange={setPage}
                      labels={{
                        nav: t("ragInspector.chunks.pagination"),
                        previous: t("ragInspector.chunks.previous"),
                        next: t("ragInspector.chunks.next"),
                        page: (n) => t("ragInspector.chunks.page", { page: n }),
                      }}
                    />
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <SlideOverDrawer
      open={open && Boolean(materialId)}
      onClose={onClose}
      title={material?.originalFilename ?? t("shell.titles.materialSources")}
      subtitle={t("ragInspector.chunks.subtitle")}
      headerBadges={
        material ? (
          <>
            <ProcessingBadge status={toBadgeStatus(material.processingStatus)}>
              {t(`ragInspector.status.${material.processingStatus}`)}
            </ProcessingBadge>
            {docType && <StatusPill tone="info" size="xs">{docType}</StatusPill>}
          </>
        ) : undefined
      }
      expandable
      expandLabel={t("g2.materials.expand")}
      collapseLabel={t("g2.materials.collapse")}
      closeLabel={t("g2.common.close")}
      widthClassName="w-full max-w-[680px]"
      expandedWidthClassName="w-full max-w-[980px]"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          {standaloneHref ? (
            <Link
              to={standaloneHref}
              onClick={onClose}
              className={cx(
                "inline-flex items-center gap-1.5 rounded-eb-sm text-[13px] leading-5 font-medium text-link hover:underline",
                FOCUS_RING,
              )}
            >
              <span>{t("shell.titles.materialSources")}</span>
              <ExternalLink aria-hidden="true" size={13} strokeWidth={1.8} />
            </Link>
          ) : (
            <span />
          )}
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t("g2.common.close")}
          </Button>
        </div>
      }
    >
      {body}
    </SlideOverDrawer>
  );
}
