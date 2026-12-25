import apiClient from "@/services/apiClient";
import { AxiosError, isAxiosError } from "axios";
import type { Case, CaseDetail, CaseStatus, CaseVersionSummary, GenerateCaseRequest, LatePolicy } from "@/types";
import { toCase, toCaseDetail, toCaseVersionSummary, type CaseDetailRow, type CaseRow, type CaseVersionRow } from "@/services/mappers/case";
import { invalidateLecturerCourseCases } from "@/pages/statistics/useLecturerCourseCases";

export type { GenerateCaseRequest };

type Envelope<T> = { status: string; data: T };

export const CASE_GENERATION_TIMEOUT_MS = 285_000;

export interface CreateCaseRequest {
  courseId: string;
  learningMode: "REVIEW_STUDY";
  title: string;
  description?: string;
  contextText?: string;
  problemText?: string;
}

export interface UpdateCaseRequest {
  title?: string;
  description?: string;
  contextText?: string;
  problemText?: string;
  maxAttempts?: number | null;
  dueAt?: string | null;
  latePolicy?: LatePolicy;
  nodes?: Array<{
    id: string;
    situation?: string;
    isPivotal?: boolean;
    options?: Array<{ id: string; option_text: string; consequence: string }>;
  }>;
}

export interface UpdateCaseNodeRequest {
  situation: string;
  isPivotal?: boolean;
  options: Array<{ id?: string; text: string; consequence: string; nextNodeId: string }>;
}

export const caseService = {
  async manageFamily(caseId: string, action: "archive" | "restore" | "delete") {
    if (action === "delete") await apiClient.delete(`/cases/${caseId}`);
    else await apiClient.patch(`/cases/${caseId}/${action}`);
    invalidateLecturerCourseCases();
  },

  async getCasesByCourse(courseId: string, archived = false): Promise<Case[]> {
    const res = await apiClient.get<Envelope<CaseRow[]>>(`/courses/${courseId}/cases${archived ? "?archived=true" : ""}`);
    return res.data.data.map(toCase);
  },

  async getCasesByCourses(courseIds: string[], archived = false): Promise<Case[]> {
    const lists = await Promise.all(courseIds.map((id) => caseService.getCasesByCourse(id, archived)));
    return lists.flat().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async getCaseById(caseId: string): Promise<CaseDetail> {
    const res = await apiClient.get<Envelope<CaseDetailRow>>(`/cases/${caseId}`);
    return toCaseDetail(res.data.data);
  },

  async createCase(data: CreateCaseRequest): Promise<CaseDetail> {
    const res = await apiClient.post<Envelope<CaseDetailRow>>("/cases", data);
    invalidateLecturerCourseCases();
    return toCaseDetail(res.data.data);
  },

  async generateCase(data: GenerateCaseRequest): Promise<CaseDetail> {
    const headers = data.idempotencyKey ? { "Idempotency-Key": data.idempotencyKey } : undefined;
    const deadline = Date.now() + CASE_GENERATION_TIMEOUT_MS;
    try {
      const res = await apiClient.post<Envelope<CaseDetailRow>>("/cases/generate", data, {
        timeout: CASE_GENERATION_TIMEOUT_MS,
        ...(headers ? { headers } : {}),
      });
      invalidateLecturerCourseCases();
      return toCaseDetail(res.data.data);
    } catch (error) {
      // The edge can close a long request while Nest is still saving its result.
      // Only read the original request. Reposting a FAILED key can spend quota.
      if (!headers || !isAxiosError(error) || ![524, 504, 502].includes(error.response?.status ?? 0)) throw error;
      while (Date.now() < deadline) {
        const { data: result } = await apiClient.get<Envelope<{
          status: string; caseId?: string; errorCode?: string;
        }>>("/cases/generation/status", { headers, timeout: Math.max(1, deadline - Date.now()) });
        const state = result.data;
        if (state.status === "COMPLETED" && state.caseId) {
          invalidateLecturerCourseCases();
          return caseService.getCaseById(state.caseId);
        }
        if (state.status !== "IN_PROGRESS") {
          if (state.errorCode === "HTTP_504") throw new AxiosError("Generation timed out", "ECONNABORTED");
          throw error;
        }
        await new Promise(resolve => setTimeout(resolve, 3000));
      }
      throw new AxiosError("Generation timed out", "ECONNABORTED");
    }
  },

  async updateCase(caseId: string, data: UpdateCaseRequest): Promise<CaseDetail> {
    const res = await apiClient.put<Envelope<CaseDetailRow>>(`/cases/${caseId}`, data);
    invalidateLecturerCourseCases();
    return toCaseDetail(res.data.data);
  },

  async updateNode(caseId: string, nodeId: string, data: UpdateCaseNodeRequest): Promise<CaseDetail> {
    const res = await apiClient.put<Envelope<CaseDetailRow>>(`/cases/${caseId}/nodes/${nodeId}`, data);
    invalidateLecturerCourseCases();
    return toCaseDetail(res.data.data);
  },

  async updateCaseStatus(caseId: string, status: CaseStatus): Promise<{ id: string; status: CaseStatus }> {
    const res = await apiClient.patch<Envelope<{ id: string; status: CaseStatus }>>(`/cases/${caseId}/status`, {
      status,
    });
    invalidateLecturerCourseCases();
    return res.data.data;
  },

  async createNewVersion(caseId: string): Promise<CaseDetail> {
    const res = await apiClient.post<Envelope<CaseDetailRow>>(`/cases/${caseId}/versions`, {});
    invalidateLecturerCourseCases();
    return toCaseDetail(res.data.data);
  },

  async getCaseVersions(caseId: string): Promise<CaseVersionSummary[]> {
    const res = await apiClient.get<Envelope<CaseVersionRow[]>>(`/cases/${caseId}/versions`);
    return res.data.data.map(toCaseVersionSummary);
  },
};
