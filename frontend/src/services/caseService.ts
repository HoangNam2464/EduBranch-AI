/**
 * EduBranch AI — Case Service
 * Case creation, generation, retrieval and lifecycle (backend `CaseController`, backend/src/modules/case).
 *
 *   POST  /cases                        LECTURER  body { courseId, learningMode: "REVIEW_STUDY", title, ... }
 *   POST  /cases/generate               LECTURER  body { courseId, materialIds, topicHint?, numNodes? }
 *   GET   /courses/:courseId/cases      LECTURER | STUDENT (students: PUBLISHED only)
 *   GET   /cases/:id                    lecturer: full tree · student: published metadata
 *   PUT   /cases/:id                    LECTURER owner, DRAFT/REVIEWED only
 *   PUT   /cases/:id/nodes/:nodeId      LECTURER owner, DRAFT/REVIEWED only; tree checked
 *   PATCH /cases/:id/status             LECTURER owner, DRAFT→REVIEWED→APPROVED→PUBLISHED (+ back to DRAFT)
 */

import apiClient from "@/services/apiClient";
import type { Case, CaseDetail, CaseStatus, CaseVersionSummary, GenerateCaseRequest, LatePolicy } from "@/types";
import { toCase, toCaseDetail, toCaseVersionSummary, type CaseDetailRow, type CaseRow, type CaseVersionRow } from "@/services/mappers/case";
import { invalidateLecturerCourseCases } from "@/pages/statistics/useLecturerCourseCases";

export type { GenerateCaseRequest };

type Envelope<T> = { status: string; data: T };

/**
 * Case Generation Timeout Hierarchy:
 * Local and release: AI (190s total) < Gateway (200s) < SPA (215s) < proxy (225s),
 * ensuring upstream 422/504 responses reach the UI before Axios aborts locally.
 */
export const CASE_GENERATION_TIMEOUT_MS = 215_000;

export interface CreateCaseRequest {
  courseId: string;
  learningMode: "REVIEW_STUDY";
  title: string;
  description?: string;
  contextText?: string;
  problemText?: string;
}

/** Fields `PUT /cases/:id` actually persists (case metadata, Review Study texts, or Branching nodes). */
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

/**
 * Body of `PUT /cases/:id/nodes/:nodeId`: the node's situation, pivotal flag, and its full option list.
 * An option with `id` is kept, one without is created, a missing one is deleted. No options = ending node.
 */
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

  /**
   * All cases of the given courses. The backend has no lecturer-wide case list yet,
   * so the lists of the lecturer's courses are fetched in parallel and merged
   * (newest update first, as each course list is).
   */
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
    const res = await apiClient.post<Envelope<CaseDetailRow>>("/cases/generate", data, {
      timeout: CASE_GENERATION_TIMEOUT_MS,
      ...(headers ? { headers } : {}),
    });
    invalidateLecturerCourseCases();
    return toCaseDetail(res.data.data);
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
