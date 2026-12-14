/**
 * EduBranch AI — Material Service
 * Teaching material upload, listing and deletion (backend `MaterialController`).
 * Rows are mapped to the camelCase `TeachingMaterial` in `mappers/material.ts`.
 */

import apiClient from "@/services/apiClient";
import { MaterialChunksSummary, TeachingMaterial } from "@/types";
import {
  toMaterial,
  toMaterialChunksSummary,
  type MaterialChunksResponseDto,
  type MaterialRow,
} from "@/services/mappers/material";
import { invalidateLecturerCourseCases } from "@/pages/statistics/useLecturerCourseCases";

type Envelope<T> = { status: string; data: T };

/**
 * Exceeds Gateway AI ingestion timeout (65s) + multipart upload/MinIO transfer,
 * preventing Axios client timeout from aborting valid large PDF/DOCX uploads (ADR-003).
 */
export const MATERIAL_UPLOAD_TIMEOUT_MS = 90_000;

export const materialService = {
  /** `GET /courses/:courseId/materials` (course owner only), newest first. */
  async getMaterialsByCourse(courseId: string): Promise<TeachingMaterial[]> {
    const res = await apiClient.get<Envelope<MaterialRow[]>>(`/courses/${courseId}/materials`);
    return res.data.data.map(toMaterial);
  },

  /** `GET /materials/:id` (course owner only). */
  async getMaterialById(materialId: string): Promise<TeachingMaterial> {
    const res = await apiClient.get<Envelope<MaterialRow>>(`/materials/${materialId}`);
    return toMaterial(res.data.data);
  },

  async downloadOriginal(material: TeachingMaterial): Promise<void> {
    const response = await apiClient.get<Blob>(`/materials/${material.id}/file`, { responseType: "blob" });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = material.originalFilename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  },

  /** `GET /materials/:id/chunks` (course-owning lecturer only). */
  async getMaterialChunks(materialId: string): Promise<MaterialChunksSummary> {
    const res = await apiClient.get<Envelope<MaterialChunksResponseDto>>(`/materials/${materialId}/chunks`);
    return toMaterialChunksSummary(res.data.data);
  },

  /**
   * `POST /courses/:courseId/materials` (multipart, field `file`). The backend runs AI ingestion
   * synchronously and returns the row as COMPLETED or FAILED.
   */
  async uploadMaterial(
    courseId: string,
    file: File,
    onProgress?: (percent: number) => void,
  ): Promise<TeachingMaterial> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiClient.post<Envelope<MaterialRow>>(`/courses/${courseId}/materials`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: MATERIAL_UPLOAD_TIMEOUT_MS,
      onUploadProgress: (event) => {
        if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
      },
    });
    invalidateLecturerCourseCases();
    return toMaterial(res.data.data);
  },

  /** `DELETE /materials/:id` — removes the file and its indexed chunks. */
  async deleteMaterial(materialId: string): Promise<void> {
    await apiClient.delete(`/materials/${materialId}`);
    invalidateLecturerCourseCases();
  },
};
