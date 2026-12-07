/**
 * MaterialsPage — Giảng viên · Chi tiết khóa học — Tài liệu môn học
 * (Figma page EduBranch AI – Screens: 02.4 page, 02.5 upload dialog, 02.6 delete dialog).
 * Route: /lecturer/courses/:courseId/materials
 *
 * Real data only: GET /courses/:id, GET /courses/:id/materials, GET /courses/:id/cases,
 * POST /courses/:id/materials (upload + synchronous AI ingestion), DELETE /materials/:id.
 * Spec 022 (OPT-D B3 & UI-MAT-01): FAILED rows offer "Tải lên lại" / "Re-upload" with automatic
 * replacement cleanup upon COMPLETED upload, and HTTP 400 upload errors show dedicated file-format
 * and 50 MB guidance instead of a misleading network error.
 */
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  Clock,
  CloudUpload,
  Database,
  File,
  FileText,
  GitBranch,
  LoaderCircle,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button, CaseStatusBadge, CourseOverview, Dialog, FilterControl, Toast, ToastRegion, buttonClassName, cx, FOCUS_RING, type CaseStatus as CaseBadgeStatus } from "@/components/ds";
import { ErrorState, SkeletonBlock, SkeletonRegion, formatDateTime, isValidDate } from "@/components/feedback";
import { httpStatusOf } from "@/pages/statistics/useLecturerCourseCases";
import { useAuthStore } from "@/stores/authStore";
import { initialsOf } from "@/layouts/shell/shellRoutes";
import { useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { courseService } from "@/services/courseService";
import { materialService } from "@/services/materialService";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import type { Course, TeachingMaterial } from "@/types";
import { groupCaseFamilies } from "@/pages/cases/caseUi";
import {
  ACCEPTED_EXTENSIONS as ACCEPTED,
  extensionOf,
  filterMaterials,
  isAcceptedFile,
  type MaterialStatusFilter,
  type MaterialTypeFilter,
} from "@/pages/materials/materialFileRules";
import { courseVisual, formatFileSize, loadCourseInsights, summarize, type CourseInsights } from "@/pages/courses/courseInsights";

const MAX_BYTES = 50 * 1024 * 1024;
const LOW_EXTRACTED_CHARS_THRESHOLD = 400;

// ── 02.4 uploaded material row ───────────────────────────────────────────────

function MaterialRow({
  material,
  courseId,
  courseActive,
  onDelete,
  onRetry,
}: {
  material: TeachingMaterial;
  courseId: string;
  courseActive: boolean;
  onDelete: () => void;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const ext = extensionOf(material.originalFilename).slice(1).toUpperCase();
  const size = formatFileSize(material.sizeBytes, t);
  const uploadedDate = new Date(material.uploadedAt);
  const uploaded = isValidDate(uploadedDate) ? formatDateTime(uploadedDate) : "—";
  const status = material.processingStatus;
  const completedMetaParts = [
    material.chunkCount !== undefined ? t("g2.materials.chunks", { count: material.chunkCount }) : null,
    (material.extractedPages ?? 0) > 0
      ? `${t("ragInspector.metrics.pages")}: ${material.extractedPages}`
      : null,
    size,
    uploaded,
  ].filter((part): part is string => Boolean(part));

  const meta =
    status === "FAILED"
      ? t("g2.materials.statusFailedReason")
      : status === "COMPLETED"
        ? completedMetaParts.join(" · ")
        : `${size} · ${uploaded}`;
  const sourcesPath = buildPath(PATHS.LECTURER.MATERIAL_SOURCES, { courseId, materialId: material.id });
  const isLowExtractedText =
    status === "COMPLETED" &&
    material.extractedChars !== undefined &&
    material.extractedChars < LOW_EXTRACTED_CHARS_THRESHOLD;

  let statusBadge: ReactNode = null;
  if (status === "COMPLETED") {
    statusBadge = (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-bg px-2.5 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-success-text">
        <CircleCheck aria-hidden="true" size={13} strokeWidth={1.75} className="shrink-0" />
        <span>{t("g2.materials.statusDone")}</span>
      </span>
    );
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
        <span>{t("g2.materials.statusFailed")}</span>
      </span>
    );
  }

  return (
    <li className="border-b border-canvas last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] px-2 py-3 transition-colors hover:bg-canvas">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 flex-col items-center justify-center rounded-eb-md bg-selected text-link"
          >
            <File size={14} absoluteStrokeWidth strokeWidth={1.5} />
            <span className="text-[11px] leading-3.5 font-semibold">{ext}</span>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Link
              to={sourcesPath}
              title={material.originalFilename}
              aria-label={t("g2.materials.openSources", { name: material.originalFilename })}
              className={cx("truncate text-[14px] leading-5 font-medium text-ink hover:text-link", FOCUS_RING)}
            >
              {material.originalFilename}
            </Link>
            <span
              className={cx("truncate text-[12px] leading-4", status === "FAILED" ? "text-error-text" : "text-ink-secondary")}
            >
              {meta}
            </span>
          </span>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {isLowExtractedText && (
            <span
              title={t("g3.generation.failedInsufficientContext")}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning-bg px-2 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-warning-text"
            >
              <CircleAlert aria-hidden="true" size={12} strokeWidth={1.75} className="shrink-0" />
              <span>
                {t("g6.logs.status.warning")} ({material.extractedChars})
              </span>
            </span>
          )}
          {statusBadge}
          {status === "COMPLETED" && (
            <Link
              to={sourcesPath}
              aria-label={t("g2.materials.openSources", { name: material.originalFilename })}
              className={cx(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-eb-md border border-line bg-surface px-2.5 text-[12px] leading-4 font-medium whitespace-nowrap text-link transition-colors hover:bg-selected",
                FOCUS_RING,
              )}
            >
              <FileText aria-hidden="true" size={13} strokeWidth={1.75} />
              <span>{t("shell.titles.materialSources")}</span>
            </Link>
          )}
          {status === "FAILED" && (
            <Button variant="secondary" size="sm" onClick={onRetry} disabled={!courseActive}>
              {t("g2.materials.retry")}
            </Button>
          )}
          <button
            type="button"
            onClick={onDelete}
            aria-label={t("g2.materials.delete", { name: material.originalFilename })}
            className={cx(
              "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-eb-md border border-line-soft bg-surface text-ink-secondary transition-colors hover:bg-error-bg hover:text-error-text",
              FOCUS_RING,
            )}
          >
            <Trash2 aria-hidden="true" size={15} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </li>
  );
}

// ── 02.5 upload dialog ───────────────────────────────────────────────────────

interface QueuedFile {
  key: string;
  file: File;
  error?: "invalidType" | "tooLarge" | "invalidFileRejected" | "archivedRejected" | "failed";
  progress?: number;
  done?: boolean;
}

interface ReuploadTarget {
  id: string;
  name: string;
}

function UploadDialog({
  courseId,
  onClose,
  onUploaded,
  reuploadTarget,
  onDeferReplaceCleanup,
  onResult,
}: {
  courseId: string;
  onClose: () => void;
  onUploaded: () => Promise<void>;
  /** FAILED material record being replaced via "Tải lên lại" / "Re-upload" (Spec 022 B3). */
  reuploadTarget?: ReuploadTarget | null;
  onDeferReplaceCleanup?: (newMaterialId: string, oldFailedId: string) => void;
  onResult?: (result: {
    uploaded: number;
    failed: number;
    invalidRejected: number;
    reuploaded: boolean;
  }) => void;
}) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const valid = queue.filter((q) => !q.error && !q.done);

  function add(files: FileList | null) {
    if (!files) return;
    const next = Array.from(files).map((file, i): QueuedFile => ({
      key: `${Date.now()}-${i}-${file.name}`,
      file,
      error: !isAcceptedFile(file) ? "invalidType" : file.size > MAX_BYTES ? "tooLarge" : undefined,
    }));
    setQueue((prev) => (reuploadTarget ? next.slice(-1) : [...prev, ...next]));
  }

  async function upload() {
    setUploading(true);
    let anyUploaded = false;
    let uploaded = 0;
    let failed = 0;
    let invalidRejected = 0;
    let reuploaded = false;
    let pendingReplaceCleaned = false;

    for (const item of valid) {
      const update = (patch: Partial<QueuedFile>) =>
        setQueue((prev) => prev.map((q) => (q.key === item.key ? { ...q, ...patch } : q)));
      update({ progress: 0 });
      try {
        const created = await materialService.uploadMaterial(courseId, item.file, (percent) =>
          update({ progress: percent }),
        );
        update({ done: true, progress: undefined });
        anyUploaded = true;
        uploaded++;
        if (reuploadTarget && !pendingReplaceCleaned && created.id !== reuploadTarget.id) {
          if (created.processingStatus === "COMPLETED") {
            pendingReplaceCleaned = true;
            await materialService.deleteMaterial(reuploadTarget.id).catch(() => undefined);
            reuploaded = true;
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
        if (status === 400 || status === 413 || status === 415 || status === 422) {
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
    if (anyUploaded) {
      await onUploaded();
      if (reuploaded) onClose();
    }
    onResult?.({ uploaded, failed, invalidRejected, reuploaded });
  }

  return (
    <Dialog
      open
      onClose={onClose}
      width={560}
      title={t("g2.materials.uploadDialog.title")}
      description={t("g2.materials.uploadDialog.description")}
      actions={
        <>
          <Button variant="secondary" size="md" onClick={onClose}>
            {t("g2.common.cancel")}
          </Button>
          <Button variant="primary" size="md" onClick={() => void upload()} disabled={valid.length === 0 || uploading}>
            {t("g2.materials.uploadDialog.submit", { count: valid.length })}
          </Button>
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
        onClick={onClose}
        aria-label={t("g2.common.close")}
        className={cx("absolute top-6 right-6 flex size-5 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary", FOCUS_RING)}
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
            add(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e: DragEvent) => e.preventDefault()}
          onDrop={(e: DragEvent) => {
            e.preventDefault();
            add(e.dataTransfer.files);
          }}
          className={cx("flex cursor-pointer flex-col items-center justify-center gap-2 rounded-eb-lg border-[1.5px] border-dashed border-line-strong bg-canvas p-6", FOCUS_RING)}
        >
          <CloudUpload aria-hidden="true" size={28} absoluteStrokeWidth strokeWidth={1.09} className="text-link" />
          <span className="text-[14px] leading-5 font-medium text-ink">{t("g2.materials.uploadDialog.dropTitle")}</span>
          <span className="text-[12px] leading-4 text-ink-secondary">{t("g2.materials.uploadDialog.dropHint")}</span>
        </button>
        {queue.length > 0 && (
          <ul className="flex flex-col gap-3">
            {queue.map((q) => {
              const size = formatFileSize(q.file.size, t);
              const failed = Boolean(q.error);
              const line = q.error
                ? t(`g2.materials.uploadDialog.${q.error}`)
                : q.done
                  ? t("g2.materials.uploadDialog.uploaded", { size })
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
                    <span className="truncate text-[14px] leading-5 font-medium text-ink">{q.file.name}</span>
                    <span className={cx("text-[12px] leading-4", failed ? "text-error" : "text-ink-secondary")}>{line}</span>
                    {q.error === "invalidFileRejected" && (
                      <span className="text-[12px] leading-4 text-ink-secondary">
                        {t("g2.materials.uploadDialog.invalidFileRejectedHint")}
                      </span>
                    )}
                    {q.progress !== undefined && (
                      <span className="mt-0.5 h-1 rounded-[2px] bg-surface-muted">
                        <span className="block h-1 rounded-[2px] bg-accent" style={{ width: `${q.progress}%` }} />
                      </span>
                    )}
                  </span>
                  {q.error === "failed" && !uploading && (
                    <button
                      type="button"
                      onClick={() =>
                        setQueue((prev) =>
                          prev.map((x) => (x.key === q.key ? { ...x, error: undefined, progress: undefined } : x)),
                        )
                      }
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
                    className={cx("flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary disabled:cursor-not-allowed", FOCUS_RING)}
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

// ── Page ─────────────────────────────────────────────────────────────────────

export function MaterialsPage() {
  const { courseId = "" } = useParams<{ courseId: string }>();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const lecturerName = user?.fullName ?? "";

  const [course, setCourse] = useState<Course | null>(null);
  const [insights, setInsights] = useState<CourseInsights | null>(null);
  const [courseIndex, setCourseIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadErrorCode, setLoadErrorCode] = useState<number | undefined>(undefined);
  const [reloadKey, setReloadKey] = useState(0);

  const [uploadExpanded, setUploadExpanded] = useState(true);
  const [casesExpanded, setCasesExpanded] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [reuploadTarget, setReuploadTarget] = useState<ReuploadTarget | null>(null);
  const deferredReplaceRef = useRef<{
    newMaterialId: string;
    oldFailedId: string;
  } | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; title: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<MaterialStatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<MaterialTypeFilter>("ALL");
  const [toDelete, setToDelete] = useState<TeachingMaterial | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useShellTitle(course?.name);

  useEffect(() => {
    let cancelled = false;
    Promise.all([courseService.getCourseById(courseId), loadCourseInsights(courseId), courseService.getMyCourses({ includeArchived: true })])
      .then(([c, ins, mine]) => {
        if (cancelled) return;
        setCourse(c);
        setInsights(ins);
        setCourseIndex(Math.max(0, mine.findIndex((m) => m.id === c.id)));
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
    const materials = await materialService.getMaterialsByCourse(courseId);
    setInsights((prev) => (prev ? { ...prev, materials } : prev));
  }, [courseId]);

  useEffect(() => {
    const hasProcessing = insights?.materials.some(
      (m) => m.processingStatus === "PENDING" || m.processingStatus === "PROCESSING",
    );
    if (!hasProcessing) return;

    const interval = window.setInterval(() => {
      void refreshMaterials();
    }, 3000);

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
        .catch(() => undefined)
        .then(() => refreshMaterials())
        .then(() => setToast({ type: "success", title: t("g2.materials.toast.reuploaded") }));
    } else if (replacement.processingStatus === "FAILED") {
      deferredReplaceRef.current = null;
    }
  }, [insights, refreshMaterials, t]);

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
      <SkeletonRegion className="flex gap-5">
        <SkeletonBlock width={379} height={604} className="rounded-eb-xl bg-surface" />
        <SkeletonBlock height={544} className="flex-1 rounded-eb-xl bg-surface" />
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
  const deduplicatedCases = groupCaseFamilies(insights.cases).map((f) => f.primary);
  const visibleMaterials = filterMaterials(insights.materials, statusFilter, typeFilter);
  const visual = courseVisual(courseIndex);
  const indexedPercent = s.documents > 0 ? (s.ready / s.documents) * 100 : 0;
  const steps: Array<[string, string]> = [
    [t("g2.materials.step1"), t("g2.materials.stepAuto")],
    [t("g2.materials.step2"), t("g2.materials.stepAuto")],
    [t("g2.materials.step3"), t("g2.materials.stepAuto")],
    [t("g2.materials.step4"), t("g2.materials.step4Hint")],
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Top Navigation Bar: Back to Courses + Course Cases + 1-Click AI Studio CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-eb-xl bg-surface px-5 py-3.5 shadow-eb-card">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to={PATHS.LECTURER.COURSES}
            className={cx(
              "inline-flex items-center gap-1.5 rounded-eb-md px-2 py-1 text-[13px] leading-5 font-medium whitespace-nowrap text-ink-secondary transition-colors hover:bg-canvas hover:text-ink",
              FOCUS_RING,
            )}
          >
            <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.75} />
            <span>{t("g2.materials.back")}</span>
          </Link>
          {course.courseCode && (
            <span className="shrink-0 whitespace-nowrap rounded-md bg-selected px-2 py-0.5 text-[12px] leading-4 font-medium text-link">
              {course.courseCode}
            </span>
          )}
          <span className="hidden truncate text-[14px] leading-5 font-medium text-ink sm:inline">
            {course.name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={GitBranch}
            to={buildPath(PATHS.LECTURER.COURSE_CASES, { courseId })}
          >
            {t("g2.courses.details.cases")}
          </Button>
          {course.active && (
            <Link
              to={withQuery(PATHS.LECTURER.AI_STUDIO, { courseId })}
              state={{ courseId }}
              className={buttonClassName("primary", "sm")}
            >
              <Sparkles aria-hidden="true" size={16} strokeWidth={1.7} className="shrink-0" />
              <span>{t("g3.studio.title")}</span>
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-5 min-[1440px]:flex-row min-[1440px]:items-start">
        {/* ── Course information (379) ── */}
        <div className="flex w-full flex-col gap-5 min-[1440px]:w-[379px] min-[1440px]:shrink-0">
          <section className="rounded-eb-xl bg-surface p-5 shadow-eb-card">
            <CourseOverview
              variant="sidebar"
              title={course.name}
              code={course.courseCode ?? ""}
              coverIcon={visual.icon}
              coverIconStrokeWidth={visual.stroke}
              coverTone="primary"
              instructorName={lecturerName}
              instructorInitials={initialsOf(lecturerName)}
              statuses={[{ label: t(course.active ? "g2.courses.statusActive" : "g2.courses.statusInactive"), tone: course.active ? "success" : "neutral" }]}
              stats={[
                { label: t("g2.materials.statDocuments"), value: t("g2.materials.statDocumentsValue", { count: s.documents }) },
                { label: t("g2.materials.statCases"), value: t("g2.materials.statCasesValue", { count: s.cases }) },
              ]}
            >
              <div className="flex flex-col gap-3 rounded-[13px] bg-canvas p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] leading-5 text-ink-secondary">{t("g2.materials.indexStatus")}</span>
                  <Database aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0 text-link" />
                </div>
                <p className="text-[14px] leading-5 font-medium text-ink">
                  {t("g2.materials.indexStatusValue", { ready: s.ready, total: s.documents })}
                </p>
                <hr className="h-px border-0 bg-line-soft" />
                <h3 className="text-[14px] leading-5 font-medium text-ink">{t("g2.materials.about")}</h3>
                <p className="text-[14px] leading-5 text-ink-secondary">{course.description || t("g2.courses.details.noDescription")}</p>
              </div>
            </CourseOverview>
          </section>
        </div>

        {/* ── Learning content (777) ── */}
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card">
            <h2 className="text-[16px] leading-6 font-normal tracking-normal text-ink">{t("g2.materials.sectionTitle", { count: s.documents })}</h2>
            <div className="flex flex-col gap-2">
              <div className={cx("flex flex-col gap-4 rounded-eb-lg border border-selected px-4", uploadExpanded ? "bg-canvas py-4" : "h-14 justify-center")}>
                <div className="flex items-center gap-[18px]">
                  <h3 className="min-w-0 flex-1 text-[16px] leading-6 font-normal text-ink">{t("g2.materials.uploadSection")}</h3>
                  <button
                    type="button"
                    aria-expanded={uploadExpanded}
                    aria-label={t(uploadExpanded ? "g2.materials.collapse" : "g2.materials.expand")}
                    onClick={() => setUploadExpanded((v) => !v)}
                    className={cx("flex size-7 cursor-pointer items-center justify-center rounded-eb-sm text-ink", FOCUS_RING)}
                  >
                    {uploadExpanded ? (
                      <ChevronUp aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.5} />
                    ) : (
                      <ChevronDown aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.7} className="text-control-icon" />
                    )}
                  </button>
                </div>
                {uploadExpanded && (
                  <div className="flex flex-col gap-4 lg:flex-row">
                    <div className="flex w-full shrink-0 flex-col self-start rounded-[9px] bg-surface p-2 lg:w-[264px]">
                      <p className="h-[35px] pl-3 pt-1.5 text-[12px] leading-4 text-ink-secondary">{t("g2.materials.pipeline")}</p>
                      <hr className="h-px border-0 bg-canvas" />
                      <ol className="flex flex-col gap-1 py-2">
                        {steps.map(([title, hint], i) => (
                          <li key={title} className={cx("flex h-11 items-center gap-3 rounded-eb-md px-3", i === 0 && "border border-selected bg-canvas")}>
                            <CircleCheck aria-hidden="true" size={12} absoluteStrokeWidth strokeWidth={0.85} className="shrink-0 text-link" />
                            <span className="min-w-0 flex-1 text-[12px] leading-4 text-ink">{title}</span>
                            <span className="text-[12px] leading-[14px] whitespace-nowrap text-ink-secondary">{hint}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-[9px] bg-surface p-4">
                      <p className="text-[12px] leading-4 text-ink-secondary">{t("g2.materials.newUpload")}</p>
                      <hr className="h-px border-0 bg-canvas" />
                      <div className="flex h-[220px] flex-col items-center justify-center gap-2.5 rounded-eb-lg border-[1.5px] border-dashed border-line-strong bg-canvas px-4 text-center">
                        <CloudUpload aria-hidden="true" size={32} absoluteStrokeWidth strokeWidth={1.09} className="text-link" />
                        <p className="text-[14px] leading-5 font-medium text-ink">{t("g2.materials.dropTitle")}</p>
                        <p className="text-[12px] leading-4 text-ink-secondary">
                          {course.active ? t("g2.materials.dropHint") : t("g2.materials.archivedUploadLocked")}
                        </p>
                        <Button
                          variant="primary"
                          size="sm"
                          leadingIcon={Upload}
                          disabled={!course.active}
                          onClick={() => {
                            setReuploadTarget(null);
                            setUploadOpen(true);
                          }}
                        >
                          {t("g2.materials.choose")}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className={cx("flex flex-col rounded-eb-lg border border-selected px-4", casesExpanded && "pb-4")}>
                <div className="flex h-14 items-center gap-[18px]">
                  <h3 className="min-w-0 flex-1 text-[16px] leading-6 font-normal text-ink">{t("g2.materials.casesSection", { count: deduplicatedCases.length })}</h3>
                  <span className="flex items-center gap-1.5 rounded-2xl bg-canvas px-[9px] py-[3px] text-[12px] leading-4 whitespace-nowrap text-ink-secondary">
                    <GitBranch aria-hidden="true" size={10} absoluteStrokeWidth strokeWidth={1.5} className="text-link" />
                    {t("g2.materials.casesChip", { count: deduplicatedCases.length })}
                  </span>
                  <button
                    type="button"
                    aria-expanded={casesExpanded}
                    aria-label={t(casesExpanded ? "g2.materials.collapse" : "g2.materials.expand")}
                    onClick={() => setCasesExpanded((v) => !v)}
                    className={cx("flex size-7 cursor-pointer items-center justify-center rounded-eb-sm text-control-icon", FOCUS_RING)}
                  >
                    {casesExpanded ? (
                      <ChevronUp aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.7} />
                    ) : (
                      <ChevronDown aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.7} />
                    )}
                  </button>
                </div>
                {casesExpanded &&
                  (deduplicatedCases.length === 0 ? (
                    <p className="text-[14px] leading-5 text-ink-secondary">{t("g2.materials.noCases")}</p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {deduplicatedCases.map((c) => (
                        <li key={c.id} className="flex items-center justify-between gap-3 rounded-eb-md bg-canvas px-3 py-2">
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <Link
                              to={buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: c.id })}
                              className={cx("truncate text-[14px] leading-5 text-ink hover:text-link", FOCUS_RING)}
                            >
                              {c.title}
                            </Link>
                            <span className="shrink-0 whitespace-nowrap rounded-full bg-surface px-2 py-0.5 text-[11px] leading-4 font-medium text-ink-secondary ring-1 ring-line-soft">
                              {t("g3.list.versionBadge", { version: c.version ?? 1 })}
                            </span>
                          </div>
                          <CaseStatusBadge status={c.status.toLowerCase() as CaseBadgeStatus}>
                            {t(`g2.materials.caseStatus.${c.status}`)}
                          </CaseStatusBadge>
                        </li>
                      ))}
                    </ul>
                  ))}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-1 rounded-eb-xl bg-surface p-5 shadow-eb-card">
            <div className="flex h-6 items-center justify-between gap-3">
              <h2 className="text-[16px] leading-6 font-normal tracking-normal text-ink">{t("g2.materials.uploadedTitle", { count: s.documents })}</h2>
              {s.documents > 0 && (
                <span className="flex items-center gap-2">
                  <span className="text-[12px] leading-4 whitespace-nowrap text-ink-secondary">{t("g2.materials.indexedSummary", { ready: s.ready, total: s.documents })}</span>
                  <span aria-hidden="true" className="h-1 w-20 rounded-[2px] bg-line">
                    <span className="block h-1 rounded-[2px] bg-primary" style={{ width: `${indexedPercent}%` }} />
                  </span>
                </span>
              )}
            </div>
            {insights.materials.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 py-2">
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
                {visibleMaterials.map((m) => (
                  <MaterialRow
                    key={m.id}
                    material={m}
                    courseId={courseId}
                    courseActive={course.active}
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
      </div>

      {uploadOpen && (
        <UploadDialog
          courseId={courseId}
          reuploadTarget={reuploadTarget}
          onClose={() => {
            setUploadOpen(false);
            setReuploadTarget(null);
          }}
          onUploaded={refreshMaterials}
          onDeferReplaceCleanup={(newMaterialId, oldFailedId) => {
            deferredReplaceRef.current = { newMaterialId, oldFailedId };
          }}
          onResult={({ uploaded, failed, invalidRejected, reuploaded }) => {
            if (invalidRejected > 0 && failed === 0) {
              setToast({ type: "error", title: t("g2.materials.toast.uploadInvalidFile") });
            } else if (failed + invalidRejected > 0) {
              setToast({
                type: "error",
                title: t("g2.materials.toast.uploadFailed", { count: failed + invalidRejected }),
              });
            } else if (reuploaded) {
              setToast({ type: "success", title: t("g2.materials.toast.reuploaded") });
            } else if (uploaded > 0) {
              setToast({ type: "success", title: t("g2.materials.toast.uploaded", { count: uploaded }) });
            }
          }}
        />
      )}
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
          toDelete && (
            <>
              {t("g2.materials.deleteDialog.message")}
              <br />
              {t("g2.materials.deleteDialog.summary", { name: toDelete.originalFilename, count: toDelete.chunkCount ?? 0 })}
            </>
          )
        }
        cancelLabel={t("g2.common.cancel")}
        confirmLabel={t("g2.materials.deleteDialog.confirm")}
        onConfirm={() => void confirmDelete()}
        confirmDisabled={deleting}
      >
        {deleteError && (
          <p role="alert" className="text-[12px] leading-4 text-error-text">
            {deleteError}
          </p>
        )}
      </Dialog>
    </div>
  );
}
