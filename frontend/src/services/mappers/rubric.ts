import type { RubricCriterionItem, RubricEvaluation, RubricScoresDto } from "@/types";

export const RUBRIC_CRITERIA = [
  { id: "realism", apiKey: "REALISM", field: "realismScore" },
  { id: "difficulty", apiKey: "DIFFICULTY", field: "difficultyScore" },
  { id: "curriculumFit", apiKey: "ALIGNMENT", field: "alignmentScore" },
] as const;

export type RubricCriterionId = (typeof RUBRIC_CRITERIA)[number]["id"];

export type RubricDraftScores = Partial<Record<RubricCriterionId, number | null>>;

export function isRubricFormComplete(scores: RubricDraftScores): boolean {
  return RUBRIC_CRITERIA.every((c) => {
    const val = scores[c.id];
    return typeof val === "number" && Number.isInteger(val) && val >= 1 && val <= 5;
  });
}

export function canModifyRubricEvaluation(
  evaluation: Pick<RubricEvaluation, "evaluatorId">,
  currentUserId: string | null | undefined,
): boolean {
  return Boolean(currentUserId && evaluation.evaluatorId && evaluation.evaluatorId === currentUserId);
}

export function calculateAverageScore(criteria: Array<{ score: number }>): number {
  if (!criteria || criteria.length === 0) return 0;
  const sum = criteria.reduce((acc, curr) => acc + (curr.score || 0), 0);
  return Math.round((sum / criteria.length) * 10) / 10;
}

export function toRubricScores(criteria: Array<{ id?: string; score?: number | null }>): RubricScoresDto {
  const scores = {} as RubricScoresDto;
  for (const c of RUBRIC_CRITERIA) {
    const item = criteria.find((x) => x.id === c.id);
    const score = item?.score;
    if (typeof score !== "number" || !Number.isInteger(score) || score < 1 || score > 5) {
      throw new Error(`Rubric criterion ${c.id} needs a score from 1 to 5`);
    }
    scores[c.field] = score;
  }
  return scores;
}

export interface RubricRow {
  id: string;
  caseId: string;
  caseTitle?: string;
  evaluatorId?: string;
  evaluatorName?: string;
  realismScore: number;
  difficultyScore: number;
  alignmentScore: number;
  averageScore?: number;
  notes?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export function fromRubricRow(row: RubricRow): RubricEvaluation {
  const criteria: RubricCriterionItem[] = RUBRIC_CRITERIA.map((c) => ({
    id: c.id,
    name: "",
    score: row[c.field],
    maxScore: 5,
  }));
  return {
    id: row.id,
    caseId: row.caseId,
    caseTitle: row.caseTitle,
    evaluatorId: row.evaluatorId,
    evaluatorName: row.evaluatorName,
    criteria,
    averageScore: row.averageScore ?? calculateAverageScore(criteria),
    notes: row.notes ? row.notes : undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
