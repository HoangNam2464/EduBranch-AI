import apiClient from "@/services/apiClient";
import type { AttemptDetail, AttemptSummary } from "@/types";
import {
  toAttemptDetail,
  toAttemptSummary,
  type AttemptDetailRow,
  type AttemptSummaryRow,
} from "@/services/mappers/branchingAttempt";

type Envelope<T> = { status: string; data: T };

export const REASONING_MIN_LENGTH = 1;
export const REASONING_MAX_LENGTH = 2000;
export const REFLECTION_MAX_LENGTH = 2000;

export const branchingAttemptService = {
  async startAttempt(caseId: string): Promise<AttemptDetail> {
    const res = await apiClient.post<Envelope<AttemptDetailRow>>(`/cases/${caseId}/branching-attempts`);
    return toAttemptDetail(res.data.data);
  },

  async getAttempt(attemptId: string): Promise<AttemptDetail> {
    const res = await apiClient.get<Envelope<AttemptDetailRow>>(`/branching-attempts/${attemptId}`);
    return toAttemptDetail(res.data.data);
  },

  async getAttemptsByCase(caseId: string): Promise<AttemptSummary[]> {
    const res = await apiClient.get<Envelope<AttemptSummaryRow[]>>(`/cases/${caseId}/attempts`);
    return res.data.data.map(toAttemptSummary);
  },

  async chooseOption(attemptId: string, nodeId: string, selectedOptionId: string): Promise<AttemptDetail> {
    const res = await apiClient.post<Envelope<AttemptDetailRow>>(`/branching-attempts/${attemptId}/step`, {
      nodeId,
      selectedOptionId,
    });
    return toAttemptDetail(res.data.data);
  },

  async saveReasoning(attemptId: string, nodeId: string, reasoningText: string): Promise<void> {
    await apiClient.put(`/branching-attempts/${attemptId}/reasoning`, { nodeId, reasoningText });
  },

  async submitReflection(attemptId: string, reflectionText: string): Promise<void> {
    await apiClient.post(`/branching-attempts/${attemptId}/reflection`, { reflectionText });
  },
};
