import { uploadOutcome } from "./uploadOutcome";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import {
  CircleAlert,
  CircleCheck,
  Clock,
  CloudUpload,
  Download,
  File,
  FileText,
  LoaderCircle,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button, Dialog, FilterControl, NoticeBanner, Toast, ToastRegion, cx, FOCUS_RING } from "@/components/ds";
import { ErrorState, SkeletonBlock, SkeletonRegion, formatDateTime, isValidDate } from "@/components/feedback";
import { httpStatusOf } from "@/pages/statistics/useLecturerCourseCases";
import { useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { courseService } from "@/services/courseService";
import { materialService } from "@/services/materialService";
import type { Course, TeachingMaterial } from "@/types";
import { CourseWorkflowBar } from "@/pages/courses/components/CourseWorkflowBar";
import { formatScanDurationSeconds } from "@/pages/materials/formatScanDuration";
import { RagSourceDrawer } from "@/pages/materials/components/RagSourceDrawer";
import {
  ACCEPTED_EXTENSIONS as ACCEPTED,
  extensionOf,
  filterMaterials,
  isAcceptedFile,
  type MaterialStatusFilter,
  type MaterialTypeFilter,
} from "@/pages/materials/materialFileRules";
import { formatFileSize, loadCourseInsights, summarize, type CourseInsights } from "@/pages/courses/courseInsights";

const MAX_BYTES = 50 * 1024 * 1024;
const LOW_EXTRACTED_CHARS_THRESHOLD = 400;

function MaterialRow({
  material,
  courseActive,
  onInspect,
  onView,
  onDownload,
  onDelete,
  onRetry,
}: {
  material: TeachingMaterial;
  courseActive: boolean;
  onInspect: () => void;
  onView: () => void;
  onDownload: () => void;
  onDelete: () => void;
  onRetry: () => void;
}) {
  const { t, i18n } = useTranslation();
  const ext = extensionOf(material.originalFilename).slice(1).toUpperCase();
  const size = formatFileSize(material.sizeBytes, t);
  const uploadedDate = new Date(material.uploadedAt);
  const uploaded = isValidDate(uploadedDate) ? formatDateTime(uploadedDate) : "—";
  const status = material.processingStatus;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const isActivelyProcessing =
    (status === "PENDING" || status === "PROCESSING") &&
    nowMs - Date.parse(material.uploadedAt) <= 300_000;

  useEffect(() => {
    if (!isActivelyProcessing) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isActivelyProcessing]);

  const previewOnly = status === "PENDING" && material.hasPreview && nowMs - Date.parse(material.uploadedAt) > 300_000;
  const scanSummary = material.scanSummary;
  const scanDuration = formatScanDurationSeconds(scanSummary?.elapsedMs);
  const ocrTag =
    scanSummary?.extractionMode === "OCR_FULL"
      ? t("g2.materials.scan.badgeOcrFull", { pages: scanSummary.ocrPages || scanSummary.totalPages || 1 })
      : scanSummary?.extractionMode === "OCR_HYBRID"
        ? t("g2.materials.scan.badgeOcrHybrid", { ocr: scanSummary.ocrPages ?? 1, total: scanSummary.totalPages ?? 1 })
        : null;

  const completedMetaParts = [
    material.chunkCount !== undefined ? t("g2.materials.chunks", { count: material.chunkCount }) : null,
    (material.extractedPages ?? 0) > 0
      ? `${t("ragInspector.metrics.pages")}: ${material.extractedPages}`
      : null,
    ocrTag,
    scanDuration ? t("g2.materials.scan.durationDone", { duration: scanDuration }) : null,
    size,
    uploaded,
  ].filter((part): part is string => Boolean(part));

  const meta =
    status === "FAILED"
      ? material.processingError === "SCOPE_TOO_BROAD"
        ? (scanSummary?.scopeReason || t("g2.materials.scan.rejectedScopeReason"))
        : t(material.processingError === "DOCUMENT_UNREADABLE" ? "g2.unreadableFile"
          : ["INGESTION_RATE_LIMITED", "INGESTION_TIMEOUT", "INGESTION_UNAVAILABLE"].includes(material.processingError ?? "")
            ? "g2.retryProcessing" : "g2.materials.statusFailedReason")
      : status === "COMPLETED"
        ? completedMetaParts.join(" · ")
        : `${size} · ${uploaded}`;

  const elapsedSec = Math.max(1, Math.floor((nowMs - Date.parse(material.uploadedAt)) / 1000));
  const stage = material.processingStage ?? (status === "PROCESSING" ? "PARSING_TEXT" : "QUEUED");
  const isOcrActive = stage === "RUNNING_OCR";
  const progressPercent =
    typeof material.processingProgress === "number" && material.processingProgress > 0
      ? material.processingProgress
      : 0;
  const stageLabel =
    stage === "RUNNING_OCR"
      ? t("g2.materials.scan.stageOcr", {
          current: material.ocrPageCurrent ?? 1,
          total: material.ocrPageTotal ?? "?",
        })
      : stage === "PARSING_TEXT" && material.ocrPageTotal
        ? t("g2.materials.scan.stageParsingPages", {
            current: material.ocrPageCurrent ?? 1,
            total: material.ocrPageTotal,
          })
        : stage === "PARSING_TEXT"
          ? t("g2.materials.scan.stageParsing")
          : stage === "VALIDATING_SCOPE" || stage === "CHUNKING"
            ? t("g2.materials.scan.stageScopeAndChunk")
            : stage === "EMBEDDING"
              ? t("g2.materials.scan.stageEmbedding")
              : stage === "DOWNLOADING"
                ? t("g2.materials.scan.stageDownloading")
                : t("g2.materials.scan.stageQueued");
  const currentStep = stage === "EMBEDDING" ? 3
    : stage === "VALIDATING_SCOPE" || stage === "CHUNKING" ? 2
    : isOcrActive || stage === "PARSING_TEXT" ? 1
    : stage === "DOWNLOADING" ? 0 : -1;
  const steps = [
    t("g2.materials.scan.loadFile"),
    t("g2.materials.scan.readPages"),
    t("g2.materials.scan.checkScope"),
    t("g2.materials.scan.indexFile"),
  ];
  const slaHint = stage === "VALIDATING_SCOPE" || stage === "EMBEDDING"
    ? t("g2.materials.scan.processingBudget")
    : isOcrActive
    ? t("g2.materials.scan.slaOcr")
    : t("g2.materials.scan.slaNative");
  const isLowExtractedText =
    status === "COMPLETED" &&
    material.extractedChars !== undefined &&
    material.extractedChars < LOW_EXTRACTED_CHARS_THRESHOLD;

  const showRetry = status === "FAILED";
  const showSources = status === "COMPLETED";
  const sourceUnavailable = showRetry && !material.hasPreview;
  const secondaryLabel = t(showSources || sourceUnavailable ? "g2.materials.scan.inspect" : "g2.materials.scan.readText");
  const isEnglish = i18n.language.startsWith("en");
  let statusBadge: ReactNode = null;
  if (status === "COMPLETED") {
    statusBadge = (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-bg px-2.5 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-success-text">
        <CircleCheck aria-hidden="true" size={13} strokeWidth={1.75} className="shrink-0" />
        <span>{t("g2.materials.statusDone")}</span>
      </span>
    );
  } else if (previewOnly) {
    statusBadge = <span className="text-xs text-ink-secondary">{t("g2.materials.previewOnly")}</span>;
  } else if (status === "PENDING") {
    statusBadge = (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning-bg px-2.5 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-warning-text">
        <Clock aria-hidden="true" size={13} strokeWidth={1.75} className="shrink-0" />
        <span>{t("g2.materials.statusPending")}</span>
      </span>
    );
  } else if (status === "PROCESSING") {
    statusBadge = (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-selected px-2.5 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-link">
        <LoaderCircle aria-hidden="true" size={13} strokeWidth={1.75} className="shrink-0 motion-safe:animate-spin" />
        <span>{t("g2.materials.statusProcessing")}</span>
      </span>
    );
  } else if (status === "FAILED") {
    statusBadge = (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-error-bg px-2.5 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-error-text">
        <CircleAlert aria-hidden="true" size={13} strokeWidth={1.75} className="shrink-0" />
        <span className={isEnglish ? "hidden sm:inline" : undefined}>{t("g2.materials.statusFailed")}</span>
        {isEnglish && <span className="sm:hidden">{t("g2.sources.statusFailed")}</span>}
      </span>
    );
  }

  return (
    <li className="border-b border-canvas last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-eb-md py-3 transition-colors hover:bg-canvas sm:px-2">
        <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 flex-col items-center justify-center rounded-eb-md bg-selected text-link"
          >
            <File size={14} absoluteStrokeWidth strokeWidth={1.5} />
            <span className="text-[11px] leading-3.5 font-semibold">{ext}</span>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <button
              type="button"
              onClick={status === "COMPLETED" || material.processingError === "SCOPE_TOO_BROAD" ? onInspect : (material.hasPreview ? onView : onInspect)}
              title={material.originalFilename}
              aria-label={material.hasPreview && status !== "COMPLETED" ? material.originalFilename : t("g2.materials.openSources", { name: material.originalFilename })}
              className={cx("cursor-pointer text-left text-[14px] leading-5 font-medium text-ink wrap-anywhere hover:text-link", FOCUS_RING)}
            >
              {material.originalFilename}
            </button>
            <span
              className={cx("text-[12px] leading-4 wrap-anywhere", status === "FAILED" ? "text-error-text" : "text-ink-secondary")}
            >
              {meta}
            </span>
            {isActivelyProcessing && !previewOnly && (
              <div className="mt-1.5 flex w-full max-w-[540px] flex-col gap-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] leading-4">
                  <span role="status" className="text-sm font-medium text-link">{stageLabel} · {progressPercent}%</span>
                  <span className="tabular-nums text-ink-secondary">
                    {elapsedSec}s · {slaHint}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={stageLabel}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progressPercent}
                  className="h-1.5 w-full overflow-hidden rounded-full bg-line"
                >
                  <div
                    className="h-full rounded-full bg-primary motion-safe:transition-[width] duration-500 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <ol className="mt-1 divide-y divide-line text-xs">
                  {steps.map((label, index) => {
                    const done = index < currentStep;
                    const active = index === currentStep;
                    const Icon = done ? CircleCheck : active ? LoaderCircle : Clock;
                    return (
                      <li key={label} aria-current={active ? "step" : undefined}
                        className={cx("flex items-center gap-2 py-2", done ? "text-success-text" : active ? "text-link" : "text-ink-secondary")}>
                        <Icon aria-hidden="true" size={14} className={cx("shrink-0", active && "motion-safe:animate-spin")} />
                        <span className="flex-1">{label}</span>
                        <span className="text-right">{done ? t("g2.materials.scan.finished") : active
                          ? t("g2.materials.statusProcessing") : t("g2.materials.scan.waiting")}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </span>
        </div>

        <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 sm:w-auto sm:max-w-full">
          {isLowExtractedText && (
            <span
              title={t("g3.generation.failedInsufficientContext")}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning-bg px-2 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-warning-text"
            >
              <CircleAlert aria-hidden="true" size={12} strokeWidth={1.75} className="shrink-0" />
              <span>
                {t("g2.materials.shortText", { count: material.extractedChars })}
              </span>
            </span>
          )}
          <div className={cx(
            "grid w-full max-w-full grid-cols-[minmax(0,1fr)_6rem_2rem_2rem] items-center gap-0.5 min-[360px]:gap-1 sm:grid-cols-[minmax(0,1fr)_7rem_2rem_2rem] sm:gap-2",
            isEnglish ? "sm:w-88" : "sm:w-76",
          )}>
            <div className="flex min-w-0 justify-end max-[360px]:[&>span>svg]:hidden [&>span]:w-full [&>span]:shrink [&>span]:justify-center [&>span]:text-center [&>span]:whitespace-normal [&>span]:px-1">
              {statusBadge}
            </div>
            {showRetry ? (
              <Button variant="secondary" size="sm" className="w-full whitespace-nowrap max-sm:px-1" onClick={onRetry} disabled={!courseActive}>
                {t("g2.materials.retry")}
              </Button>
            ) : material.hasPreview ? (
              <Button variant="secondary" size="sm" className="w-full whitespace-nowrap max-sm:px-1" onClick={onView}>
                {t("g2.materials.scan.readText")}
              </Button>
            ) : showSources && (
              <Button
                variant="secondary"
                size="sm"
                className="w-full max-sm:px-1"
                title={t("g2.materials.downloadOriginal")}
                aria-label={`${t("g2.materials.downloadOriginal")} ${material.originalFilename}`}
                onClick={onDownload}
              >
                <Download aria-hidden="true" className="size-4 sm:hidden" />
                <span className="hidden sm:inline">{t("g2.materials.downloadOriginal")}</span>
              </Button>
            )}
            {(showSources || showRetry) && (
              <button
                type="button"
                disabled={sourceUnavailable}
                onClick={showSources ? onInspect : onView}
                title={secondaryLabel}
                aria-label={`${secondaryLabel} · ${material.originalFilename}`}
                className={cx(
                  "col-start-3 inline-flex size-8 items-center justify-center rounded-eb-md border border-line bg-surface text-link transition-colors",
                  sourceUnavailable ? "cursor-not-allowed opacity-40" : "cursor-pointer hover:bg-selected",
                  FOCUS_RING,
                )}
              >
                <FileText aria-hidden="true" size={15} strokeWidth={1.75} />
              </button>
            )}
            <button
              type="button"
              onClick={onDelete}
              aria-label={t("g2.materials.delete", { name: material.originalFilename })}
              className={cx(
                "col-start-4 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-eb-md border border-line-soft bg-surface text-ink-secondary transition-colors hover:bg-error-bg hover:text-error-text",
                FOCUS_RING,
              )}
            >
              <Trash2 aria-hidden="true" size={15} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

interface QueuedFile {
  key: string;
  file: File;
  error?: "processingFailed" | "invalidType" | "tooLarge" | "invalidFileRejected" | "archivedRejected" | "failed";
  progress?: number;
  done?: boolean;
}

interface ReuploadTarget {
  id: string;
  name: string;
}

function queueFiles(files: File[]): QueuedFile[] {
  return files.map((file) => ({
    key: crypto.randomUUID(),
    file,
    error: file.size > MAX_BYTES ? "tooLarge" : !isAcceptedFile(file) ? "invalidType" : undefined,
  }));
}

function useFileDrop(enabled: boolean, accept: (files: File[]) => void) {
  const [active, setActive] = useState(false);
  return {
    border: enabled && active ? "border-solid border-accent shadow-eb-focus" : "border-dashed border-line-strong",
    handlers: {
      onDragOver(event: DragEvent<HTMLElement>) {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = enabled ? "copy" : "none";
        setActive(enabled);
      },
      onDragLeave(event: DragEvent<HTMLElement>) {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        setActive(false);
      },
      onDrop(event: DragEvent<HTMLElement>) {
        event.preventDefault();
        setActive(false);
        if (enabled && event.dataTransfer.files.length) accept(Array.from(event.dataTransfer.files));
      },
    },
  };
}

function UploadDialog({
  initialFiles,
  courseId,
  onClose,
  onUploaded,
  reuploadTarget,
  onDeferReplaceCleanup,
  onResult,
}: {
  initialFiles: File[];
  courseId: string;
  onClose: () => void;
  onUploaded: () => Promise<boolean>;
  reuploadTarget?: ReuploadTarget | null;
  onDeferReplaceCleanup?: (newMaterialId: string, oldFailedId: string) => void;
  onResult?: (result: {
    uploaded: number;
    failed: number;
    invalidRejected: number;
    pending: string[];
    cleanupFailed: boolean;
  }) => void;
}) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<QueuedFile[]>(() => queueFiles(initialFiles));
  const [uploading, setUploading] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const active = queue.find(q => q.progress !== undefined && !q.done);
  const processing = active?.progress === 100;
  const valid = queue.filter((q) => !q.error && !q.done);
  const showUploadResult = !uploading && valid.length === 0 && queue.some((q) => q.done);

  const drop = useFileDrop(!uploading, add);

  function add(files: File[]) {
    const next = queueFiles(files);
    setQueue((prev) => (reuploadTarget ? next.slice(-1) : [...prev, ...next]));
  }

  async function upload(files = valid) {
    setUploading(true);
    let anyUploaded = false;
    let processingFailed = 0;
    const pending: string[] = [];
    let uploaded = 0;
    let failed = 0;
    let invalidRejected = 0;
    let cleanupFailed = false;
    let pendingReplaceCleaned = false;

    for (const item of files) {
      const update = (patch: Partial<QueuedFile>) =>
        setQueue((prev) => prev.map((q) => (q.key === item.key ? { ...q, ...patch } : q)));
      update({ error: undefined, progress: 0 });
      try {
        const created = await materialService.uploadMaterial(courseId, item.file, (percent) =>
          {
            update({ progress: percent });
            if (percent === 100 && files.length === 1) setMinimized(true);
          }, !reuploadTarget,
        );
        anyUploaded = true;
        if (created.processingStatus === "FAILED") {
          processingFailed++;
          update({ done: true, error: "processingFailed", progress: undefined });
          failed++;
          continue;
        }
        update({ done: true, progress: undefined });
        uploaded++;
        if (created.processingStatus === "PENDING" || created.processingStatus === "PROCESSING") pending.push(created.id);
        if (reuploadTarget && !pendingReplaceCleaned && created.id !== reuploadTarget.id) {
          if (created.processingStatus === "COMPLETED") {
            pendingReplaceCleaned = true;
            try {
              await materialService.deleteMaterial(reuploadTarget.id);
            } catch {
              cleanupFailed = true;
            }
          } else if (
            created.processingStatus === "PENDING" ||
            created.processingStatus === "PROCESSING"
          ) {
            pendingReplaceCleaned = true;
            onDeferReplaceCleanup?.(created.id, reuploadTarget.id);
          }
        }
      } catch (err: unknown) {
        const status = isAxiosError(err) ? (err.response?.status ?? 0) : 0;
        if (status === 413) {
          update({ error: "tooLarge", progress: undefined });
          invalidRejected++;
        } else if (status === 400 || status === 415 || status === 422) {
          update({ error: "invalidFileRejected", progress: undefined });
          invalidRejected++;
        } else if (status === 409) {
          update({ error: "archivedRejected", progress: undefined });
          failed++;
        } else {
          update({ error: "failed", progress: undefined });
          failed++;
        }
      }
    }
    setUploading(false);
    setMinimized(false);
    const hasRejected = queue.some(q => q.error && !q.done && !files.includes(q));
    if (!hasRejected && !invalidRejected && failed === processingFailed) onClose();
    onResult?.({ uploaded, failed, invalidRejected: invalidRejected + Number(hasRejected), pending, cleanupFailed });
    if (anyUploaded) void onUploaded();
  }

  if (uploading && minimized) {
    return (
      <div role="status" className="flex flex-wrap items-center gap-3 rounded-eb-lg bg-selected p-4 text-sm text-primary">
        <LoaderCircle aria-hidden="true" className="shrink-0 motion-safe:animate-spin" size={18}/>
        <div className="min-w-0 flex-1 basis-48 wrap-anywhere">
          {active?.file.name} · {processing || !active
            ? t("g2.materials.uploadDialog.waiting")
            : t("g2.materials.uploadDialog.uploading", { size: formatFileSize(active.file.size, t), percent: active.progress })}
        </div>
        <Button variant="secondary" size="sm" onClick={() => setMinimized(false)}>{t("g2.materials.uploadDialog.details")}</Button>
      </div>
    );
  }

  return (
    <Dialog
      open
      onClose={() => uploading ? setMinimized(true) : onClose()}
      width={560}
      title={t("g2.materials.uploadDialog.title")}
      className="[&>h2]:pr-10 max-sm:p-4"
      actions={
        <>
          <Button variant={showUploadResult ? "primary" : "secondary"} size="md" onClick={() => uploading ? setMinimized(true) : onClose()}>
            {t(uploading ? "g2.materials.uploadDialog.minimize" : showUploadResult ? "g2.common.close" : "g2.common.cancel")}
          </Button>
          {!showUploadResult && !uploading && (
            <Button variant="primary" size="md" onClick={() => void upload()} disabled={valid.length === 0 || uploading}>
              {t("g2.materials.uploadDialog.submit", { count: valid.length })}
            </Button>
          )}
        </>
      }
    >
      {reuploadTarget && (
        <p role="note" className="rounded-eb-md bg-canvas p-3 text-[12px] leading-4 text-ink-secondary">
          {t("g2.materials.reuploadReplaceNotice", { name: reuploadTarget.name })}
        </p>
      )}
      <button
        type="button"
        disabled={uploading}
        onClick={onClose}
        aria-label={t("g2.common.close")}
        className={cx("absolute top-4 right-4 flex size-10 max-sm:top-2 max-sm:right-2 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary", FOCUS_RING)}
      >
        <X aria-hidden="true" size={20} absoluteStrokeWidth strokeWidth={1.33} />
      </button>
      <div className="flex flex-col gap-3">
        <input
          ref={inputRef}
          type="file"
          multiple={!reuploadTarget}
          accept={ACCEPTED.join(",")}
          className="sr-only"
          tabIndex={-1}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            if (e.target.files) add(Array.from(e.target.files));
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          {...drop.handlers}
          className={cx("flex cursor-pointer flex-col items-center justify-center gap-2 rounded-eb-lg border-[1.5px] bg-canvas p-6", drop.border, FOCUS_RING)}
        >
          <CloudUpload aria-hidden="true" size={28} absoluteStrokeWidth strokeWidth={1.09} className="text-link" />
          <span className="text-[14px] leading-5 font-medium text-ink">{t("g2.materials.uploadDialog.dropTitle")}</span>
          <span className="text-[12px] leading-4 text-ink-secondary">{t("g2.materials.uploadDialog.dropHint")}</span>
        </button>
        <NoticeBanner tone="info" compact>
          {t("g2.materials.scan.singleLecturePolicy")}
        </NoticeBanner>
        {queue.length > 0 && (
          <ul aria-live="polite" className="flex flex-col gap-3">
            {queue.map((q) => {
              const size = formatFileSize(q.file.size, t);
              const failed = Boolean(q.error);
              const line = q.error
                ? q.error === "processingFailed"
                  ? t("g2.materials.statusFailed")
                  : t(`g2.materials.uploadDialog.${q.error}`)
                : q.done
                  ? t("g2.materials.uploadDialog.uploaded", { size })
                  : q.progress === 100 ? t("g2.materials.uploadDialog.waiting")
                  : q.progress !== undefined
                    ? t("g2.materials.uploadDialog.uploading", { size, percent: q.progress })
                    : t("g2.materials.uploadDialog.ready", { size });
              return (
                <li key={q.key} className={cx("flex items-center gap-3 rounded-eb-lg border px-3 py-2.5", failed ? "border-error-border bg-error-bg" : "border-line-soft bg-surface")}>
                  <span className={cx("flex size-9 shrink-0 items-center justify-center rounded-eb-md", failed ? "bg-surface" : "bg-selected")}>
                    {failed ? (
                      <CircleAlert aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.5} className="text-error" />
                    ) : (
                      <FileText aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.7} className="text-link" />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="wrap-anywhere text-[14px] leading-5 font-medium text-ink">{q.file.name}</span>
                    <span role={failed ? "alert" : "status"} className={cx("text-[12px] leading-4", failed ? "text-danger-hover" : "text-ink-secondary")}>{line}</span>
                    {q.error === "invalidFileRejected" && (
                      <span className="text-[12px] leading-4 text-ink-secondary">
                        {t("g2.materials.uploadDialog.invalidFileRejectedHint")}
                      </span>
                    )}
                    {q.progress !== undefined && q.progress < 100 && (
                      <span className="mt-0.5 h-1 rounded-[2px] bg-surface-muted">
                        <span className="block h-1 rounded-[2px] bg-accent" style={{ width: `${q.progress}%` }} />
                      </span>
                    )}
                  </span>
                  {q.error === "failed" && !uploading && (
                    <button
                      type="button"
                      onClick={() => void upload([q])}
                      className={cx("text-[12px] leading-4 font-medium text-ink hover:underline cursor-pointer", FOCUS_RING)}
                    >
                      {t("g2.common.retry")}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => setQueue((prev) => prev.filter((x) => x.key !== q.key))}
                    aria-label={t("g2.materials.uploadDialog.remove", { name: q.file.name })}
                    className={cx("-m-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary disabled:cursor-not-allowed", FOCUS_RING)}
                  >
                    <X aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.33} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Dialog>
  );
}

function MaterialsShellTitleSync({ title }: { title?: string }) {
  useShellTitle(title);
  return null;
}

export interface MaterialsPageProps {
  propCourseId?: string;
  hideWorkflowBar?: boolean;
}

export function MaterialsPage({ propCourseId, hideWorkflowBar = false }: MaterialsPageProps = {}) {
  const { courseId: routeCourseId = "" } = useParams<{ courseId: string }>();
  const courseId = propCourseId ?? routeCourseId;
  const { t } = useTranslation();

  const [course, setCourse] = useState<Course | null>(null);
  const [insights, setInsights] = useState<CourseInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadErrorCode, setLoadErrorCode] = useState<number | undefined>(undefined);
  const [reloadKey, setReloadKey] = useState(0);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [reuploadTarget, setReuploadTarget] = useState<ReuploadTarget | null>(null);
  const [droppedFiles, setDroppedFiles] = useState<File[]>([]);
  const drop = useFileDrop(Boolean(course?.active) && !uploadOpen, (files) => {
    setReuploadTarget(null);
    setDroppedFiles(files);
    setUploadOpen(true);
  });
  const previewRequest = useRef(0);
  const [preview, setPreview] = useState<TeachingMaterial | null>(null);
  const [inspectMaterialId, setInspectMaterialId] = useState<string | null>(null);
  const deferredReplaceRef = useRef<{
    newMaterialId: string;
    oldFailedId: string;
  } | null>(null);
  const recent = useRef<string[][]>([]);
  const [toast, setToast] = useState<{ type: "success" | "error"; title: string } | null>(null);
  const notifyUpload = useCallback((success: boolean) => {
    setToast({
      type: success ? "success" : "error",
      title: t(success ? "g2.materials.toast.success" : "g2.materials.toast.failure"),
    });
  }, [t]);
  const downloadOriginal = async (material: TeachingMaterial) => {
    try {
      await materialService.downloadOriginal(material);
    } catch {
      setToast({ type: "error", title: t("g2.materials.downloadFailed") });
    }
  };
  const [allFailures, setAllFailures] = useState(false);
  const [statusFilter, setStatusFilter] = useState<MaterialStatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<MaterialTypeFilter>("ALL");
  const [toDelete, setToDelete] = useState<TeachingMaterial | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([courseService.getCourseById(courseId), loadCourseInsights(courseId)])
      .then(([c, ins]) => {
        if (cancelled) return;
        setCourse(c);
        setInsights(ins);
        setLoadError(false);
        setLoadErrorCode(undefined);
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(true);
        setLoadErrorCode(httpStatusOf(error));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [courseId, reloadKey]);

  const refreshMaterials = useCallback(async () => {
    try {
      const materials = await materialService.getMaterialsByCourse(courseId);
      recent.current = recent.current.filter(ids => {
        const result = uploadOutcome(ids, materials);
        if (result === "pending") return true;
        if (result === "failure" || !ids.includes(deferredReplaceRef.current?.newMaterialId ?? "")) {
          notifyUpload(result === "success");
        }
        return false;
      });
      setInsights((prev) => (prev ? { ...prev, materials } : prev));
      return true;
    } catch {
      setToast({ type: "error", title: t("g2.materials.loadError") });
      return false;
    }
  }, [courseId, t, notifyUpload]);

  useEffect(() => {
    const hasProcessing = insights?.materials.some(
      (m) => (m.processingStatus === "PENDING" || m.processingStatus === "PROCESSING") &&
        Date.now() - Date.parse(m.updatedAt ?? m.uploadedAt) < 5 * 60_000,
    );
    if (!hasProcessing) return;

    const interval = window.setInterval(() => {
      void refreshMaterials();
    }, 1500);

    return () => window.clearInterval(interval);
  }, [insights?.materials, refreshMaterials]);

  useEffect(() => {
    const pending = deferredReplaceRef.current;
    if (!pending || !insights) return;
    const replacement = insights.materials.find((m) => m.id === pending.newMaterialId);
    if (!replacement) return;
    if (replacement.processingStatus === "COMPLETED") {
      const oldId = pending.oldFailedId;
      deferredReplaceRef.current = null;
      void materialService
        .deleteMaterial(oldId)
        .then(() => {
          setInsights((prev) => (prev ? { ...prev, materials: prev.materials.filter((m) => m.id !== oldId) } : prev));
          notifyUpload(true);
        })
        .catch(() => notifyUpload(false));
    } else if (replacement.processingStatus === "FAILED") {
      deferredReplaceRef.current = null;
    }
  }, [insights, notifyUpload]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await materialService.deleteMaterial(toDelete.id);
      setInsights((prev) => (prev ? { ...prev, materials: prev.materials.filter((m) => m.id !== toDelete.id) } : prev));
      setToDelete(null);
      setToast({ type: "success", title: t("g2.materials.toast.deleted") });
    } catch {
      setDeleteError(t("g2.materials.deleteDialog.failed"));
      setToast({ type: "error", title: t("g2.materials.deleteDialog.failed") });
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <SkeletonRegion className="flex flex-col gap-5">
        <SkeletonBlock height={280} className="w-full rounded-eb-xl bg-surface" />
        <SkeletonBlock height={320} className="w-full rounded-eb-xl bg-surface" />
      </SkeletonRegion>
    );
  }
  if (loadError || !course || !insights) {
    const retry = () => {
      setLoading(true);
      setReloadKey((k) => k + 1);
    };
    return loadErrorCode === 403 ? (
      <ErrorState title={t("states.forbidden.title")} description={t("states.forbidden.description")} errorCode={403} onRetry={retry} />
    ) : (
      <ErrorState title={t("g2.materials.loadError")} errorCode={loadErrorCode} onRetry={retry} />
    );
  }

  const s = summarize(insights);
  const filtered = filterMaterials(insights.materials, statusFilter, typeFilter);
  const failedNames = new Set<string>();
  const unique = filtered.filter(m => {
    if (m.processingStatus !== "FAILED") return true;
    if (failedNames.has(m.originalFilename)) return false;
    failedNames.add(m.originalFilename);
    return true;
  });
  const visibleMaterials = allFailures ? filtered : unique;
  const indexedPercent = s.documents > 0 ? (s.ready / s.documents) * 100 : 0;
  return (
    <div className="flex flex-col gap-5">
      {!hideWorkflowBar && <MaterialsShellTitleSync title={course.name} />}
      {!hideWorkflowBar && (
        <CourseWorkflowBar
          courseId={course.id}
          courseCode={course.courseCode}
          courseName={course.name}
          activeTab="materials"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <section className="flex flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[16px] leading-6 font-medium text-ink">
              {t("g2.materials.sectionTitle", { count: s.documents })}
            </h2>
            <Button
              variant="primary"
              size="sm"
              leadingIcon={Upload}
              disabled={!course.active || uploadOpen}
              onClick={() => {
                setReuploadTarget(null);
                setUploadOpen(true);
              }}
            >
              {t("g2.materials.choose")}
            </Button>
          </div>
          <div {...drop.handlers} className={cx("rounded-eb-md border border-dashed bg-canvas px-4 py-3 text-sm text-ink-secondary", drop.border)}>
            {t("g2.materials.dropHint")}
          </div>
          <NoticeBanner tone="info" compact>
            {t("g2.materials.scan.singleLecturePolicy")}
          </NoticeBanner>
        </section>

      {uploadOpen && (
        <UploadDialog
          initialFiles={droppedFiles}
          courseId={courseId}
          reuploadTarget={reuploadTarget}
          onClose={() => {
            setDroppedFiles([]);
            setUploadOpen(false);
            setReuploadTarget(null);
          }}
          onUploaded={refreshMaterials}
          onDeferReplaceCleanup={(newMaterialId, oldFailedId) => {
            deferredReplaceRef.current = { newMaterialId, oldFailedId };
          }}
          onResult={({ uploaded, failed, invalidRejected, pending, cleanupFailed }) => {
            if (cleanupFailed || failed || invalidRejected) notifyUpload(false);
            else if (pending.length) recent.current.push(pending);
            else if (uploaded) notifyUpload(true);
          }}
        />
      )}
        <section className="flex flex-col gap-1 rounded-eb-xl bg-surface px-2 py-5 shadow-eb-card min-[360px]:px-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="sr-only">{t("g2.materials.uploadedTitle", { count: s.documents })}</h2>
            {s.documents > 0 && (
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] leading-4 text-ink-secondary">{t("g2.materials.indexedSummary", { ready: s.ready, total: s.documents })}</span>
                <span aria-hidden="true" className="h-1.5 w-24 rounded-full bg-line">
                  <span className="block h-1.5 rounded-full bg-primary" style={{ width: `${indexedPercent}%` }} />
                </span>
              </span>
            )}
          </div>
          {insights.materials.length > 0 && (
            <div className="grid grid-cols-1 items-center gap-2 py-2 sm:flex sm:flex-wrap">
              <FilterControl
                label={t("g2.materials.filterStatus")}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                options={[
                  { value: "ALL", label: t("g2.materials.filterAllStatuses") },
                  { value: "PENDING", label: t("g2.materials.statusPending") },
                  { value: "PROCESSING", label: t("g2.materials.statusProcessing") },
                  { value: "COMPLETED", label: t("g2.materials.statusDone") },
                  { value: "FAILED", label: t("g2.materials.statusFailed") },
                ]}
              />
              <FilterControl
                label={t("g2.materials.filterType")}
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                options={[
                  { value: "ALL", label: t("g2.materials.filterAllTypes") },
                  { value: "PDF", label: "PDF" },
                  { value: "DOCX", label: "DOCX" },
                ]}
              />
            </div>
          )}
          {insights.materials.length === 0 ? (
            <p className="py-4 text-[14px] leading-5 text-ink-secondary">{t("g2.materials.noMaterials")}</p>
          ) : (
            <ul>
              {visibleMaterials.length === 0 && (
                <li className="py-4 text-[14px] leading-5 text-ink-secondary">{t("g2.materials.noFilterMatch")}</li>
              )}
              {unique.length < filtered.length && (
                <li>
                  <button type="button" aria-expanded={allFailures} onClick={() => setAllFailures(!allFailures)}
                    className={cx("min-h-11 cursor-pointer text-sm font-medium text-link", FOCUS_RING)}>
                    {allFailures ? t("g4.dashboard.less") : t("g2.materials.older", { count: filtered.length - unique.length })}
                  </button>
                </li>
              )}
              {visibleMaterials.map((m) => (
                <MaterialRow
                  key={m.id}
                  material={m}
                  courseActive={course.active && !uploadOpen}
                  onView={async () => {
                    const request = ++previewRequest.current;
                    try {
                      const source = await materialService.getMaterialById(m.id);
                      if (request !== previewRequest.current) return;
                      if (!source.previewText) throw new Error("Missing preview");
                      setPreview(source);
                    } catch {
                      if (request !== previewRequest.current) return;
                      setToast({ type: "error", title: t("g2.materials.loadError") });
                    }
                  }}
                  onInspect={() => setInspectMaterialId(m.id)}
                  onDownload={() => downloadOriginal(m)}
                  onDelete={() => {
                    setDeleteError(null);
                    setToDelete(m);
                  }}
                  onRetry={() => {
                    setReuploadTarget({ id: m.id, name: m.originalFilename });
                    setUploadOpen(true);
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      {preview && preview.courseId === courseId && (
        <Dialog
          open
          width={760}
          title={
            <span className="line-clamp-2 [overflow-wrap:anywhere]" title={preview.originalFilename}>
              {preview.originalFilename}
            </span>
          }
          onClose={() => setPreview(null)}
          cancelLabel={t("g2.common.close")}
        >
          <div className="max-h-[55vh] overflow-y-auto whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-6 text-ink" tabIndex={0}>
            {preview.previewText}
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={() => downloadOriginal(preview)}
            leadingIcon={Download}
          >
            {t("g2.materials.downloadOriginal")}
          </Button>
        </Dialog>
      )}
      <RagSourceDrawer
        open={inspectMaterialId !== null}
        onClose={() => setInspectMaterialId(null)}
        courseId={courseId}
        materialId={inspectMaterialId}
      />

      {toast && (
        <ToastRegion>
          <Toast type={toast.type} title={toast.title} onClose={() => setToast(null)} />
        </ToastRegion>
      )}

      <Dialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        type="destructive"
        title={t("g2.materials.deleteDialog.title")}
        description={
          toDelete ? t("g2.materials.deleteDialog.summary", { name: toDelete.originalFilename, count: toDelete.chunkCount ?? 0 }) : undefined
        }
        cancelLabel={t("g2.common.cancel")}
        confirmLabel={t("g2.materials.deleteDialog.confirm")}
        onConfirm={() => void confirmDelete()}
        confirmDisabled={deleting}
      >
        <NoticeBanner tone="important" compact className="mt-2">
          {t("g2.materials.deleteDialog.message")}
        </NoticeBanner>
        {deleteError && (
          <p role="alert" className="text-[12px] leading-4 text-error-text">
            {deleteError}
          </p>
        )}
      </Dialog>
    </div>
  );
}
