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

export const MATERIAL_UPLOAD_TIMEOUT_MS = 90_000;

export const materialService = {
  async getMaterialsByCourse(courseId: string): Promise<TeachingMaterial[]> {
    const res = await apiClient.get<Envelope<MaterialRow[]>>(`/courses/${courseId}/materials`);
    return res.data.data.map(toMaterial);
  },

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

  async getMaterialChunks(materialId: string): Promise<MaterialChunksSummary> {
    const res = await apiClient.get<Envelope<MaterialChunksResponseDto>>(`/materials/${materialId}/chunks`);
    return toMaterialChunksSummary(res.data.data);
  },

  async uploadMaterial(
    courseId: string,
    file: File,
    onProgress?: (percent: number) => void,
    background = false,
  ): Promise<TeachingMaterial> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiClient.post<Envelope<MaterialRow>>(`/courses/${courseId}/materials`, formData, {
      headers: { "Content-Type": "multipart/form-data", ...(background ? { Prefer: "respond-async" } : {}) },
      timeout: MATERIAL_UPLOAD_TIMEOUT_MS,
      onUploadProgress: (event) => {
        if (onProgress && event.total) onProgress(Math.min(100, Math.floor((event.loaded / event.total) * 100)));
      },
    });
    invalidateLecturerCourseCases();
    return toMaterial(res.data.data);
  },

  async deleteMaterial(materialId: string): Promise<void> {
    await apiClient.delete(`/materials/${materialId}`);
    invalidateLecturerCourseCases();
  },
};
