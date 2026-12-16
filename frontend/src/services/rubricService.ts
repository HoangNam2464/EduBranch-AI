import apiClient from "@/services/apiClient";
import {
  evaluationService,
  type DownloadEvaluationExportParams,
  type EvaluationCsvExportResult,
  type EvaluationExportDataset,
} from "@/services/evaluationService";
import type { CreateRubricEvaluationDto, RubricEvaluation, UpdateRubricEvaluationDto } from "@/types";
import {
  RUBRIC_CRITERIA,
  calculateAverageScore,
  canModifyRubricEvaluation,
  fromRubricRow,
  isRubricFormComplete,
  toRubricScores,
  type RubricRow,
} from "@/services/mappers/rubric";

export {
  RUBRIC_CRITERIA,
  calculateAverageScore,
  canModifyRubricEvaluation,
  evaluationService,
  isRubricFormComplete,
  toRubricScores,
  type DownloadEvaluationExportParams,
  type EvaluationCsvExportResult,
  type EvaluationExportDataset,
};

type Envelope<T> = { status?: string; data: T };

export const rubricService = {
  async getRubrics(params?: { caseId?: string }): Promise<RubricEvaluation[]> {
    const res = await apiClient.get<Envelope<RubricRow[]>>("/evaluation/rubrics", { params });
    return (res.data.data ?? []).map(fromRubricRow);
  },

  async getRubricById(id: string): Promise<RubricEvaluation> {
    const res = await apiClient.get<Envelope<RubricRow>>(`/evaluation/rubrics/${id}`);
    return fromRubricRow(res.data.data);
  },

  async createRubric(dto: CreateRubricEvaluationDto): Promise<RubricEvaluation> {
    const trimmedNotes = dto.notes?.trim();
    const payload: CreateRubricEvaluationDto = {
      caseId: dto.caseId,
      realismScore: dto.realismScore,
      difficultyScore: dto.difficultyScore,
      alignmentScore: dto.alignmentScore,
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    };
    const res = await apiClient.post<Envelope<RubricRow>>("/evaluation/rubrics", payload);
    return fromRubricRow(res.data.data);
  },

  async updateRubric(id: string, dto: UpdateRubricEvaluationDto): Promise<RubricEvaluation> {
    const payload: UpdateRubricEvaluationDto = {
      ...dto,
      ...(dto.notes !== undefined ? { notes: dto.notes.trim() } : {}),
    };
    const res = await apiClient.put<Envelope<RubricRow>>(`/evaluation/rubrics/${id}`, payload);
    return fromRubricRow(res.data.data);
  },

  async deleteRubric(id: string): Promise<void> {
    await apiClient.delete(`/evaluation/rubrics/${id}`);
  },

  downloadExportCsv: evaluationService.downloadExportCsv,
};
