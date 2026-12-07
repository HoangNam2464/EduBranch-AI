/**
 * EduBranch AI — Evaluation & Anonymized Research CSV Export Service
 * Backend contract: `GET /api/v1/evaluation/export?dataset=activity|rubrics&courseId=&caseId=`
 * (`backend/src/modules/evaluation/evaluation.controller.ts`, BE-033 / Spec 007 US4).
 *
 * Restricted to LECTURER (own courses) and ADMIN (all courses).
 * Anonymizes student identifiers (HMAC pseudonyms only; zero emails, names, or student codes).
 */

import apiClient from "@/services/apiClient";

export type EvaluationExportDataset = "activity" | "rubrics";

export interface DownloadEvaluationExportParams {
  dataset: EvaluationExportDataset;
  courseId?: string;
  caseId?: string;
}

export interface EvaluationCsvExportResult {
  blob: Blob;
  filename: string;
}

function parseContentDispositionFilename(headerValue: unknown, fallback: string): string {
  if (typeof headerValue !== "string" || !headerValue.trim()) return fallback;
  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;\s]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].replace(/^["']|["']$/g, ""));
    } catch {
      // fall through
    }
  }
  const plainMatch = headerValue.match(/filename=["']?([^"';]+)["']?/i);
  if (plainMatch?.[1]?.trim()) {
    return plainMatch[1].trim();
  }
  return fallback;
}

function triggerBrowserBlobDownload(blob: Blob, filename: string): void {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return;
  }
  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body?.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}

export const evaluationService = {
  /**
   * Fetches `GET /evaluation/export` (`responseType: "blob"`), triggers a 1-click browser CSV download
   * when running in the DOM, and returns `{ blob, filename }`.
   */
  async downloadExportCsv(params: DownloadEvaluationExportParams): Promise<EvaluationCsvExportResult> {
    const query: Record<string, string> = { dataset: params.dataset };
    if (params.courseId?.trim()) query.courseId = params.courseId.trim();
    if (params.caseId?.trim()) query.caseId = params.caseId.trim();

    const res = await apiClient.get<Blob>("/evaluation/export", {
      params: query,
      responseType: "blob",
    });

    const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const fallbackName = `edubranch-${params.dataset}-${day}.csv`;
    const disposition =
      res.headers?.["content-disposition"] ?? res.headers?.["Content-Disposition"];
    const filename = parseContentDispositionFilename(disposition, fallbackName);
    const blob =
      res.data instanceof Blob
        ? res.data
        : new Blob([res.data as unknown as BlobPart], { type: "text/csv;charset=utf-8" });

    triggerBrowserBlobDownload(blob, filename);
    return { blob, filename };
  },
};
