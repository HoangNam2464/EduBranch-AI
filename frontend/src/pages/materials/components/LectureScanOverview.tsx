import { formatScanDurationSeconds } from "../formatScanDuration";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  BookOpenCheck,
  CircleAlert,
  Clock,
  GitBranch,
  ListTree,
  ScanText,
  Sparkles,
} from "lucide-react";
import { FOCUS_RING, StatusPill, cx } from "@/components/ds";
import { PATHS, withQuery } from "@/routes/paths";
import type { MaterialScanSummary, TeachingMaterial } from "@/types";

export interface LectureScanOverviewProps {
  material: TeachingMaterial;
  courseId: string;
  scanSummary?: MaterialScanSummary;
  chunkCount?: number;
  pageCount?: number | null;
  onSelectStudio?: () => void;
}

export function LectureScanOverview({
  material,
  courseId,
  scanSummary,
  chunkCount,
  pageCount,
  onSelectStudio,
}: LectureScanOverviewProps) {
  const { t } = useTranslation();
  const summary = scanSummary ?? material.scanSummary;
  const isRejectedScope =
    material.processingError === "SCOPE_TOO_BROAD" || summary?.scopeStatus === "REJECTED_TOO_BROAD";

  if (isRejectedScope) {
    return (
      <div
        role="alert"
        className="flex flex-col gap-2.5 rounded-eb-lg border border-error-border bg-error-bg px-4 py-3.5"
      >
        <div className="flex items-center gap-2 text-error-text">
          <CircleAlert aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0" />
          <span className="text-[13.5px] leading-5 font-semibold">
            {t("ragInspector.overview.scopeRejectedTitle")}
          </span>
        </div>
        <p className="text-[13.5px] leading-5 break-words text-ink">
          {summary?.scopeReason || t("g2.materials.scan.rejectedScopeReason")}
        </p>
        <p className="text-[12.5px] leading-4 text-ink-secondary">
          {t("ragInspector.overview.scopeRejectedHint")}
        </p>
      </div>
    );
  }

  if (!summary || material.processingStatus !== "COMPLETED") {
    return null;
  }

  const mode = summary?.extractionMode ?? "NATIVE_TEXT";
  const totalPages = summary?.totalPages ?? pageCount ?? material.extractedPages ?? null;
  const ocrPages = summary?.ocrPages ?? 0;
  const wordCount = summary?.wordCount ?? null;
  const resolvedChunks = chunkCount ?? summary?.chunkCount ?? material.chunkCount ?? 0;
  const elapsedLabel = formatScanDurationSeconds(summary?.elapsedMs);
  const slaTarget = summary?.slaTargetSeconds ?? (mode === "OCR_FULL" ? 90 : mode === "OCR_HYBRID" ? 60 : 15);
  const slaMet = summary?.slaMet !== false;
  const outline = summary?.outline ?? [];
  const concepts = summary?.keyConcepts ?? [];
  const detectedTitle = summary?.detectedTitle || material.originalFilename;
  const studioHref = courseId ? withQuery(PATHS.LECTURER.AI_STUDIO, { courseId, materialId: material.id }) : PATHS.LECTURER.AI_STUDIO;

  const modeLabel =
    mode === "OCR_FULL"
      ? t("ragInspector.overview.modeOcrFull", { pages: ocrPages || totalPages || 1 })
      : mode === "OCR_HYBRID"
        ? t("ragInspector.overview.modeOcrHybrid", { ocr: ocrPages, total: totalPages || ocrPages })
        : t("ragInspector.overview.modeNative");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-eb-lg border border-line-soft bg-canvas p-4">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="success" size="xs">
                <BookOpenCheck aria-hidden="true" size={12} strokeWidth={1.75} className="mr-1 inline" />
                {t("ragInspector.overview.singleLectureVerified")}
              </StatusPill>
              <span className="inline-flex items-center gap-1 rounded-full bg-selected px-2.5 py-0.5 text-[11.5px] leading-4 font-medium text-link">
                <ScanText aria-hidden="true" size={12} strokeWidth={1.75} />
                <span>{modeLabel}</span>
              </span>
            </div>
            <h3 className="mt-1 text-[15px] leading-6 font-semibold break-words text-ink">
              {detectedTitle}
            </h3>
          </div>

          {material.processingStatus === "COMPLETED" && resolvedChunks > 0 && (
            <Link
              to={studioHref}
              onClick={onSelectStudio}
              className={cx(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-eb-md bg-primary px-3 text-[12.5px] leading-4 font-medium whitespace-nowrap text-white transition-colors hover:bg-primary-hover",
                FOCUS_RING,
              )}
            >
              <Sparkles aria-hidden="true" size={13} strokeWidth={1.75} />
              <span>{t("ragInspector.overview.openInStudio")}</span>
            </Link>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-3 border-t border-line-soft pt-3 sm:grid-cols-4">
          <div className="flex flex-col gap-0.5">
            <dt className="text-[11.5px] leading-4 text-ink-secondary">
              {t("ragInspector.overview.metricTime")}
            </dt>
            <dd className="flex flex-wrap items-center gap-1.5 text-[14px] leading-5 font-semibold tabular-nums text-ink">
              <Clock aria-hidden="true" size={13} strokeWidth={1.75} className="text-link" />
              <span>{elapsedLabel ?? "—"}</span>
            </dd>
            <span className={cx("text-[11px] leading-4 tabular-nums", slaMet ? "text-success-text" : "text-warning-text")}>
              {t("ragInspector.overview.slaTarget", { seconds: slaTarget })}
            </span>
          </div>

          <div className="flex flex-col gap-0.5">
            <dt className="text-[11.5px] leading-4 text-ink-secondary">
              {t("ragInspector.overview.metricVolume")}
            </dt>
            <dd className="text-[14px] leading-5 font-semibold tabular-nums text-ink">
              {totalPages != null
                ? t("ragInspector.overview.pagesValue", { count: totalPages })
                : "—"}
            </dd>
            <span className="text-[11px] leading-4 tabular-nums text-ink-secondary">
              {wordCount != null
                ? t("ragInspector.overview.wordsAndChunks", { words: wordCount.toLocaleString(), chunks: resolvedChunks })
                : t("g2.materials.chunks", { count: resolvedChunks })}
            </span>
          </div>

          <div className="flex flex-col gap-0.5 col-span-2">
            <dt className="text-[11.5px] leading-4 text-ink-secondary">
              {t("ragInspector.overview.metricAdaptiveDepth")}
            </dt>
            <dd className="flex items-center gap-1.5 text-[14px] leading-5 font-semibold text-ink">
              <GitBranch aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-link" />
              <span>{t("ragInspector.overview.adaptiveDepthDefault")}</span>
            </dd>
            <span className="text-[11px] leading-4 text-ink-secondary">
              {t("ragInspector.overview.adaptiveDepthHint")}
            </span>
          </div>
        </dl>
      </div>

      {outline.length > 0 && (
        <div className="flex flex-col gap-2.5 rounded-eb-lg border border-line-soft bg-surface p-4">
          <div className="flex items-center gap-2">
            <ListTree aria-hidden="true" size={15} strokeWidth={1.75} className="text-link" />
            <h4 className="text-[13.5px] leading-5 font-semibold text-ink">
              {t("ragInspector.overview.outlineTitle", { count: outline.length })}
            </h4>
          </div>
          <ol className="flex flex-col gap-1.5">
            {outline.map((item, idx) => (
              <li
                key={`${idx}-${item.heading}`}
                className={cx(
                  "flex items-baseline justify-between gap-3 rounded-eb-sm px-2 py-1 text-[13.5px] leading-5",
                  item.level === 1
                    ? "bg-canvas font-semibold text-ink"
                    : item.level === 2
                      ? "pl-4 font-medium text-ink"
                      : "pl-7 text-ink-secondary",
                )}
              >
                <span className="min-w-0 flex-1 break-words">{item.heading}</span>
                {item.page != null && (
                  <span className="shrink-0 text-[11.5px] leading-4 tabular-nums text-ink-secondary">
                    {t("ragInspector.chunks.pageBadge", { page: item.page })}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {concepts.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-[12.5px] leading-4 font-semibold text-ink-secondary">
            {t("ragInspector.overview.conceptsTitle")}
          </h4>
          <ul className="flex flex-wrap gap-1.5">
            {concepts.map((concept) => (
              <li
                key={concept}
                className="rounded-full border border-line-soft bg-selected px-2.5 py-0.5 text-[12px] leading-4 font-medium text-link"
              >
                {concept}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
