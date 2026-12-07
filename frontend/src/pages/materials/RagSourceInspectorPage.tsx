/**
 * RagSourceInspectorPage — Giảng viên · Đoạn trích của tài liệu (Figma page EduBranch AI – Screens, 02.7, node 483:11148).
 * Route: /lecturer/courses/:courseId/materials/:materialId/rag
 *
 * Layout (content area, the shell draws sidebar/header/footer):
 *  - Row gap 20: left column (fills, 777 at 1440) + right column 379.
 *  - Left: 3 summary cards (grid, gap 20, white radius 12, padding 20, gap 12) →
 *    "Đoạn trích đã lập chỉ mục" card → "Tài liệu khác trong khóa (n)" card (white radius 18, padding 20).
 *  - Right: "Thông tin tài liệu" card → "Cách AI dùng nguồn" card (white radius 18, padding 20, gap 20).
 *
 * Real data only (Spec 020 OPT-D B4):
 *  - Primary request: GET /materials/:id
 *  - Indexed chunks & summary metrics: GET /materials/:id/chunks
 *  - Course & sibling documents: GET /courses/:id and GET /courses/:id/materials
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, CloudUpload, Database, FileText, RotateCcw, Sparkles, type LucideIcon } from "lucide-react";
import {
  AiOriginBadge,
  Button,
  FOCUS_RING,
  Pagination,
  ProcessingBadge,
  ResultCount,
  SearchField,
  SectionHeading,
  buttonClassName,
  cx,
} from "@/components/ds";
import {
  EmptyState,
  ErrorState,
  NoResultsState,
  SkeletonBadge,
  SkeletonBlock,
  SkeletonLine,
  SkeletonRegion,
  StateCard,
} from "@/components/feedback";
import { isValidDate } from "@/components/feedback/stateFormat";
import { courseService } from "@/services/courseService";
import { materialService } from "@/services/materialService";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import type { Course, MaterialChunk, MaterialChunksSummary, ProcessingStatus, TeachingMaterial } from "@/types";
import { formatFileSize } from "@/pages/courses/courseInsights";

type BadgeStatus = "pending" | "processing" | "completed" | "failed";
const toBadgeStatus = (status: ProcessingStatus): BadgeStatus => status.toLowerCase() as BadgeStatus;

export type Load<T> = { state: "loading" } | { state: "error"; code?: number; at: Date } | { state: "ready"; data: T };

const CHUNK_PAGE_SIZES = [10, 20, 50];

function errorCodeOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status;
}

const pad2 = (value: number): string => String(value).padStart(2, "0");

/** "20/10/2026" — upload date as shown in the Figma "Tải lên" row. */
function formatUploadDate(value: string | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return isValidDate(date) ? `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}` : null;
}

function fileTypeOf(material: TeachingMaterial): string {
  const dot = material.originalFilename.lastIndexOf(".");
  if (dot !== -1 && dot < material.originalFilename.length - 1) {
    return material.originalFilename.slice(dot + 1).toUpperCase();
  }
  if (material.mimeType === "application/pdf") return "PDF";
  if (material.mimeType.includes("wordprocessingml")) return "DOCX";
  return material.mimeType;
}

function filterChunksByKeyword(chunks: MaterialChunk[], keyword: string): MaterialChunk[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return chunks;
  return chunks.filter((chunk) => {
    const idxLabel = `#${pad2(chunk.chunkIndex + 1)}`.toLowerCase();
    return chunk.chunkText.toLowerCase().includes(q) || idxLabel.includes(q);
  });
}

/** Loads one request (`load` must be memoised); `reload` restarts it. Stale responses are ignored. */
function useLoad<T>(load: () => Promise<T>): [Load<T>, () => void] {
  const [result, setResult] = useState<Load<T>>({ state: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => {
        if (!cancelled) setResult({ state: "ready", data });
      })
      .catch((error: unknown) => {
        if (!cancelled) setResult({ state: "error", code: errorCodeOf(error), at: new Date() });
      });
    return () => {
      cancelled = true;
    };
  }, [load, reloadKey]);
  const reload = () => {
    setResult({ state: "loading" });
    setReloadKey((k) => k + 1);
  };
  return [result, reload];
}

/** Figma 02.7 summary card: white, radius 12, padding 20, column gap 12; icon tile 40 #DFEDF9 radius 8. */
function SummaryCard({
  icon: Icon,
  iconStrokeWidth,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  iconStrokeWidth: number;
  label: string;
  value: ReactNode;
  hint: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-eb-lg bg-surface p-5">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-eb-md bg-primary-subtle">
          <Icon size={20} absoluteStrokeWidth strokeWidth={iconStrokeWidth} className="text-primary" />
        </span>
        <p className="text-[15px] leading-[22px] text-ink-secondary">{label}</p>
      </div>
      <p className="text-[22px] leading-7 text-ink">{value}</p>
      <p className="min-w-0 break-words text-[12px] leading-4 text-ink-muted">{hint}</p>
    </div>
  );
}

/** White section card of 02.7: radius 18, padding 20, column gap 20 (16 for the chunk card). */
function SectionCard({ labelledBy, gap = "gap-5", children }: { labelledBy: string; gap?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={labelledBy} className={cx("flex min-w-0 flex-col rounded-eb-xl bg-surface p-5 shadow-eb-card", gap)}>
      {children}
    </section>
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[12px] leading-4 text-ink-secondary">{label}</dt>
      <dd className="min-w-0 text-[14px] leading-5 font-medium text-ink">{children}</dd>
    </div>
  );
}

/** Figma "Icon tile": 36x36 #DFEDF9 radius 8 with Icon/file-text 18 stroke 1.7 #2A4E7F. */
function FileTile() {
  return (
    <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-eb-md bg-selected">
      <FileText size={18} absoluteStrokeWidth strokeWidth={1.7} className="text-link" />
    </span>
  );
}

export function RagSourceInspectorPage() {
  const { courseId = "", materialId = "" } = useParams<{ courseId: string; materialId: string }>();
  // Keyed so that opening another document of the course starts from a fresh loading state.
  return <RagSourceInspector key={`${courseId}/${materialId}`} courseId={courseId} materialId={materialId} />;
}

function RagSourceInspector({ courseId, materialId }: { courseId: string; materialId: string }) {
  const [material, reloadMaterial] = useLoad<TeachingMaterial>(
    useCallback(() => materialService.getMaterialById(materialId), [materialId]),
  );
  const [chunks, reloadChunks] = useLoad<MaterialChunksSummary>(
    useCallback(() => materialService.getMaterialChunks(materialId), [materialId]),
  );
  const [course, reloadCourse] = useLoad<Course>(useCallback(() => courseService.getCourseById(courseId), [courseId]));
  const [materials, reloadMaterials] = useLoad<TeachingMaterial[]>(
    useCallback(() => materialService.getMaterialsByCourse(courseId), [courseId]),
  );

  return (
    <RagSourceInspectorContent
      courseId={courseId}
      material={material}
      onRetryMaterial={reloadMaterial}
      chunks={chunks}
      onRetryChunks={reloadChunks}
      course={course}
      onRetryCourse={reloadCourse}
      materials={materials}
      onRetryMaterials={reloadMaterials}
    />
  );
}

export interface RagSourceInspectorContentProps {
  courseId: string;
  material: Load<TeachingMaterial>;
  onRetryMaterial: () => void;
  chunks: Load<MaterialChunksSummary>;
  onRetryChunks: () => void;
  course: Load<Course>;
  onRetryCourse: () => void;
  materials: Load<TeachingMaterial[]>;
  onRetryMaterials: () => void;
  initialSearch?: string;
  initialPage?: number;
  initialPageSize?: number;
}

export function RagSourceInspectorContent({
  courseId,
  material,
  onRetryMaterial,
  chunks,
  onRetryChunks,
  course,
  onRetryCourse,
  materials,
  onRetryMaterials,
  initialSearch = "",
  initialPage = 1,
  initialPageSize = CHUNK_PAGE_SIZES[0],
}: RagSourceInspectorContentProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const chunksSummary = chunks.state === "ready" ? chunks.data : null;
  const allChunks = useMemo(() => chunksSummary?.chunks ?? [], [chunksSummary]);
  const filteredChunks = useMemo(() => filterChunksByKeyword(allChunks, search), [allChunks, search]);
  const pageCount = Math.max(1, Math.ceil(filteredChunks.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleChunks = filteredChunks.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  if (material.state === "loading") return <InspectorSkeleton label={t("ragInspector.loading")} />;

  if (material.state === "error") {
    const isForbidden = material.code === 403;
    return (
      <div className="flex flex-1 flex-col">
        <ErrorState
          title={t(isForbidden ? "states.forbidden.title" : "ragInspector.error.title")}
          description={t(isForbidden ? "states.forbidden.description" : "ragInspector.error.description")}
          onRetry={onRetryMaterial}
          errorCode={material.code}
          occurredAt={material.at}
        />
      </div>
    );
  }

  const doc = material.data;
  const uploaded = formatUploadDate(doc.uploadedAt);
  const docType = fileTypeOf(doc);

  const chunkCountValue = chunksSummary ? chunksSummary.chunkCount : (doc.chunkCount ?? "—");
  const chunkHint =
    doc.processingStatus === "COMPLETED" && chunksSummary && chunksSummary.totalTokens > 0
      ? t("ragInspector.metrics.chunksTokensHint", { tokens: chunksSummary.totalTokens })
      : t(`ragInspector.metrics.chunksHint.${doc.processingStatus}`);

  const pagesValue = chunksSummary?.pageCount != null ? chunksSummary.pageCount : "—";
  const pagesHint =
    chunksSummary?.pageCount != null
      ? t("ragInspector.metrics.pagesCountHint")
      : docType === "DOCX"
        ? t("ragInspector.metrics.pagesDocxHint")
        : doc.processingStatus === "COMPLETED"
          ? t("ragInspector.metrics.pagesUnavailable")
          : t("ragInspector.metrics.pagesPendingHint");

  let chunksBody: ReactNode;
  if (chunks.state === "loading") {
    chunksBody = (
      <SkeletonRegion label={t("ragInspector.chunks.loading")} className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-2.5 rounded-eb-lg bg-canvas px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <SkeletonBadge width={52} />
              <SkeletonLine width={72} size="sm" />
            </div>
            <SkeletonLine width="95%" size="sm" />
            <SkeletonLine width="75%" size="sm" />
          </div>
        ))}
      </SkeletonRegion>
    );
  } else if (chunks.state === "error") {
    const isChunksForbidden = chunks.code === 403;
    chunksBody = (
      <ErrorState
        framed={false}
        title={t(isChunksForbidden ? "states.forbidden.title" : "ragInspector.chunks.errorTitle")}
        description={t(isChunksForbidden ? "states.forbidden.description" : "ragInspector.error.description")}
        onRetry={onRetryChunks}
        errorCode={chunks.code}
        occurredAt={chunks.at}
      />
    );
  } else if (allChunks.length === 0) {
    const isProcessing = doc.processingStatus === "PENDING" || doc.processingStatus === "PROCESSING";
    const isFailed = doc.processingStatus === "FAILED";
    chunksBody = (
      <div className="flex justify-center">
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
    );
  } else if (filteredChunks.length === 0) {
    chunksBody = (
      <NoResultsState
        framed={false}
        keyword={search.trim()}
        onClear={() => {
          setSearch("");
          setPage(1);
        }}
      />
    );
  } else {
    chunksBody = (
      <>
        <ol className="flex flex-col gap-3">
          {visibleChunks.map((chunk) => (
            <li
              key={chunk.id}
              className="flex flex-col gap-2.5 rounded-eb-lg border border-line-soft bg-canvas px-4 py-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="shrink-0 whitespace-nowrap rounded-eb-sm bg-selected px-2 py-0.5 text-[12px] leading-4 font-semibold text-link">
                    {t("ragInspector.chunks.indexBadge", { index: pad2(chunk.chunkIndex + 1) })}
                  </span>
                  {chunk.pageNumber !== null && (
                    <span className="shrink-0 whitespace-nowrap rounded-eb-sm border border-line-soft bg-surface px-2 py-0.5 text-[12px] leading-4 text-ink-secondary">
                      {t("ragInspector.chunks.pageBadge", { page: chunk.pageNumber })}
                    </span>
                  )}
                </div>
                <span className="shrink-0 whitespace-nowrap text-[12px] leading-4 text-ink-secondary">
                  {t("ragInspector.chunks.tokenBadge", { count: chunk.tokenCount })}
                </span>
              </div>
              <p className="min-w-0 whitespace-pre-line break-words text-[14px] leading-6 text-ink">
                {chunk.chunkText}
              </p>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <ResultCount
            leadingLabel={t("ragInspector.chunks.showing")}
            trailingLabel={t("ragInspector.chunks.ofTotal", { count: filteredChunks.length })}
            pageSize={pageSize}
            pageSizeOptions={CHUNK_PAGE_SIZES}
            onPageSizeChange={(n) => {
              setPageSize(n);
              setPage(1);
            }}
            pageSizeLabel={t("ragInspector.chunks.pageSize")}
          />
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
        </div>
      </>
    );
  }

  const materialsBackPath = courseId
    ? buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId })
    : PATHS.LECTURER.COURSES;
  const courseData = course.state === "ready" ? course.data : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Top Navigation Bar: Back to Course Materials + 1-Click AI Studio CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-eb-xl bg-surface px-5 py-3.5 shadow-eb-card">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to={materialsBackPath}
            className={cx(
              "inline-flex items-center gap-1.5 rounded-eb-md px-2 py-1 text-[13px] leading-5 font-medium whitespace-nowrap text-ink-secondary transition-colors hover:bg-canvas hover:text-ink",
              FOCUS_RING,
            )}
          >
            <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.75} />
            <span>{t("g2.courses.details.materials")}</span>
          </Link>
          {courseData?.courseCode && (
            <span className="shrink-0 whitespace-nowrap rounded-md bg-selected px-2 py-0.5 text-[12px] leading-4 font-medium text-link">
              {courseData.courseCode}
            </span>
          )}
          <span className="hidden truncate text-[14px] leading-5 font-medium text-ink sm:inline">
            {doc.originalFilename}
          </span>
        </div>

        <Link
          to={courseId ? withQuery(PATHS.LECTURER.AI_STUDIO, { courseId }) : PATHS.LECTURER.AI_STUDIO}
          state={courseId ? { courseId } : undefined}
          className={buttonClassName("primary", "sm")}
        >
          <Sparkles aria-hidden="true" size={16} strokeWidth={1.7} className="shrink-0" />
          <span>{t("g3.studio.title")}</span>
        </Link>
      </div>

      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        {/* ── Left column ── */}
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <SummaryCard
              icon={Database}
              iconStrokeWidth={2}
              label={t("ragInspector.metrics.chunks")}
              value={chunkCountValue}
              hint={chunkHint}
            />
            <SummaryCard
              icon={FileText}
              iconStrokeWidth={1.7}
              label={t("ragInspector.metrics.pages")}
              value={pagesValue}
              hint={pagesHint}
            />
            <SummaryCard
              icon={CloudUpload}
              iconStrokeWidth={1.088}
              label={t("ragInspector.metrics.size")}
              value={formatFileSize(doc.sizeBytes, t)}
              hint={t("ragInspector.metrics.sizeHint", { type: docType })}
            />
          </div>

          {/* Indexed chunks (GET /materials/:id/chunks, Spec 020 B4). */}
          <SectionCard labelledBy="rag-chunks-title" gap="gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <SectionHeading id="rag-chunks-title" title={t("ragInspector.chunks.title")} />
                <p className="text-[12px] leading-4 text-ink-secondary">{t("ragInspector.chunks.subtitle")}</p>
              </div>
              {allChunks.length > 0 && (
                <SearchField
                  className="min-w-[260px] sm:min-w-[340px]"
                  label={t("ragInspector.chunks.searchLabel")}
                  placeholder={t("ragInspector.chunks.searchPlaceholder")}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              )}
            </div>
            {chunksBody}
          </SectionCard>

          {/* Other documents of the course (GET /courses/:id/materials). */}
          <OtherMaterials courseId={courseId} materialId={doc.id} result={materials} onRetry={onRetryMaterials} />
        </div>

        {/* ── Right column ── */}
        <div className="flex w-full flex-col gap-5 xl:w-[379px] xl:shrink-0">
          <SectionCard labelledBy="rag-info-title">
            <SectionHeading id="rag-info-title" title={t("ragInspector.info.title")} />
            <dl className="contents">
              <InfoRow label={t("ragInspector.info.file")}>
                <span className="block truncate" title={doc.originalFilename}>
                  {doc.originalFilename}
                </span>
              </InfoRow>
              <InfoRow label={t("ragInspector.info.course")}>
                <CourseValue result={course} onRetry={onRetryCourse} />
              </InfoRow>
              <InfoRow label={t("ragInspector.info.uploadedAt")}>{uploaded ?? "—"}</InfoRow>
              {chunksSummary && chunksSummary.totalTokens > 0 && (
                <InfoRow label={t("ragInspector.info.totalTokens")}>
                  {t("ragInspector.info.tokensValue", { count: chunksSummary.totalTokens })}
                </InfoRow>
              )}
            </dl>
            <ProcessingBadge status={toBadgeStatus(doc.processingStatus)} className="self-start">
              {t(`ragInspector.status.${doc.processingStatus}`)}
            </ProcessingBadge>
            {doc.processingStatus === "FAILED" && (
              <div role="alert" className="flex flex-col gap-0.5 rounded-eb-lg bg-error-bg px-3.5 py-3">
                <p className="text-[12px] leading-4 font-medium text-error-text">{t("ragInspector.info.processingError")}</p>
                <p className="text-[14px] leading-5 break-words text-ink">
                  {doc.processingError || t("ragInspector.info.processingErrorUnknown")}
                </p>
              </div>
            )}
            {chunksSummary?.embeddingModel && (
              <p className="border-t border-line-soft pt-3 text-[12px] leading-4 text-ink-secondary">
                {t("ragInspector.info.embeddingModel")}: {chunksSummary.embeddingModel}
              </p>
            )}
          </SectionCard>

          <SectionCard labelledBy="rag-ai-title">
            <SectionHeading id="rag-ai-title" title={t("ragInspector.howAiUses.title")} />
            <p className="text-[14px] leading-5 text-ink-secondary">{t("ragInspector.howAiUses.description")}</p>
            <AiOriginBadge type="draft" className="self-start">
              {t("ragInspector.howAiUses.badge")}
            </AiOriginBadge>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function CourseValue({ result, onRetry }: { result: Load<Course>; onRetry: () => void }) {
  const { t } = useTranslation();
  if (result.state === "loading") {
    return (
      <span className="flex h-5 items-center" role="status" aria-label={t("ragInspector.courseLoading")}>
        <SkeletonLine width={220} />
      </span>
    );
  }
  if (result.state === "error") {
    return (
      <span role="alert" className="flex items-center justify-between gap-3">
        <span className="font-normal text-error-text">
          {result.code ? t("ragInspector.courseErrorWithCode", { code: result.code }) : t("ragInspector.courseError")}
        </span>
        <Button variant="ghost" size="sm" leadingIcon={RotateCcw} onClick={onRetry}>
          {t("ragInspector.retry")}
        </Button>
      </span>
    );
  }
  const { courseCode, name } = result.data;
  return <>{courseCode ? `${courseCode} · ${name}` : name}</>;
}

function OtherMaterials({
  courseId,
  materialId,
  result,
  onRetry,
}: {
  courseId: string;
  materialId: string;
  result: Load<TeachingMaterial[]>;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const others = result.state === "ready" ? result.data.filter((item) => item.id !== materialId) : [];
  const title =
    result.state === "ready"
      ? t("ragInspector.others.title", { count: others.length })
      : t("ragInspector.others.titleNoCount");

  let body: ReactNode;
  if (result.state === "loading") {
    body = (
      <SkeletonRegion label={t("ragInspector.others.loading")} className="flex flex-col gap-5">
        {[0, 1].map((i) => (
          <div key={i} className="flex h-[60px] items-center gap-3 rounded-eb-lg bg-canvas px-3.5">
            <SkeletonBlock width={36} height={36} className="rounded-eb-md bg-selected" />
            <SkeletonLine width={240} className="flex-none" />
            <span className="flex-1" />
            <SkeletonBadge width={48} className="bg-surface" />
          </div>
        ))}
      </SkeletonRegion>
    );
  } else if (result.state === "error") {
    body = (
      <ErrorState
        framed={false}
        title={t("ragInspector.others.errorTitle")}
        description={t("ragInspector.error.description")}
        onRetry={onRetry}
        errorCode={result.code}
        occurredAt={result.at}
      />
    );
  } else if (others.length === 0) {
    body = (
      <EmptyState
        framed={false}
        icon={FileText}
        iconStrokeWidth={1.7}
        title={t("ragInspector.others.empty")}
        className="self-center"
      />
    );
  } else {
    body = (
      <ul className="flex flex-col gap-5">
        {others.map((item) => (
          <li key={item.id}>
            <Link
              to={buildPath(PATHS.LECTURER.MATERIAL_SOURCES, { courseId, materialId: item.id })}
              className={cx(
                "flex items-center gap-3 rounded-eb-lg bg-canvas px-3.5 py-3 transition-colors hover:bg-surface-hover",
                FOCUS_RING,
              )}
            >
              <FileTile />
              <span className="min-w-0 flex-1 truncate text-[14px] leading-5 font-medium text-ink">
                {item.originalFilename}
              </span>
              <ProcessingBadge status={toBadgeStatus(item.processingStatus)}>
                {t(`ragInspector.status.${item.processingStatus}`)}
              </ProcessingBadge>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <SectionCard labelledBy="rag-others-title">
      <SectionHeading id="rag-others-title" title={title} />
      {body}
    </SectionCard>
  );
}

/** Loading placeholder in the shape of the 02.7 content. */
function InspectorSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label} className="flex flex-col gap-5 xl:flex-row xl:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex h-[148px] flex-col gap-3 rounded-eb-lg bg-surface p-5">
              <div className="flex items-center gap-3">
                <SkeletonBlock width={40} height={40} className="rounded-eb-md bg-selected" />
                <SkeletonLine width={80} />
              </div>
              <div className="flex h-7 items-center">
                <SkeletonLine width={56} />
              </div>
              <div className="flex h-4 items-center">
                <SkeletonLine width={140} size="sm" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-4 rounded-eb-xl bg-surface p-5">
          <div className="flex h-6 items-center">
            <SkeletonLine width={200} />
          </div>
          <div className="flex h-4 items-center">
            <SkeletonLine width={260} size="sm" />
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex gap-3 rounded-eb-lg bg-canvas px-3.5 py-3">
              <SkeletonBlock width={36} height={36} className="rounded-eb-md bg-selected" />
              <div className="flex flex-1 flex-col gap-3 py-1">
                <SkeletonLine width={80} />
                <SkeletonLine width={60} size="sm" />
                <SkeletonLine width="90%" size="sm" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex w-full flex-col gap-5 xl:w-[379px] xl:shrink-0">
        <div className="flex flex-col gap-5 rounded-eb-xl bg-surface p-5">
          <div className="flex h-6 items-center">
            <SkeletonLine width={140} />
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <SkeletonLine width={48} size="sm" />
              <SkeletonLine width={220} />
            </div>
          ))}
          <SkeletonBadge width={56} />
        </div>
        <div className="flex flex-col gap-5 rounded-eb-xl bg-surface p-5">
          <div className="flex h-6 items-center">
            <SkeletonLine width={160} />
          </div>
          <SkeletonLine size="sm" />
          <SkeletonLine size="sm" width="70%" />
        </div>
      </div>
    </SkeletonRegion>
  );
}
