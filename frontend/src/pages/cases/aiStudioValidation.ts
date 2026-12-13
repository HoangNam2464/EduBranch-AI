import type { GenerateCaseRequest, TeachingMaterial } from "@/types";

export function studioSourceSignature(ids: string[]): string {
  return [...ids].sort().join(",");
}

export function restoreStudioRequest(courseId: string, request?: GenerateCaseRequest) {
  if (!courseId || request?.courseId !== courseId || !Array.isArray(request.materialIds)) return;
  return request;
}

export type StudioStep = 1 | 2 | 3;

export type GenerationErrorKey =
  | "g3.generation.failedInsufficientContext"
  | "g3.generation.failedEmbeddingMismatch"
  | "g3.generation.failedMaterialNotReady"
  | "g3.generation.failedAlreadyInProgress"
  | "g3.generation.failedIdempotencyConflict"
  | "g3.generation.failedInvalidRequest"
  | "g3.generation.failedTimeout"
  | "caseReview.errors.generic";

export function isMaterialReady(material: Pick<TeachingMaterial, "processingStatus" | "chunkCount">): boolean {
  return material.processingStatus === "COMPLETED" && (material.chunkCount ?? 0) > 0;
}

export function canAdvanceStudioStep(params: {
  step: StudioStep;
  hasCourse: boolean;
  topic: string;
  selectedMaterialIds: string[];
  readyMaterialIds: string[];
}): boolean {
  if (params.step === 1) {
    return params.hasCourse;
  }
  const readySet = new Set(params.readyMaterialIds);
  const validSelectedCount = params.selectedMaterialIds.filter((id) => readySet.has(id)).length;
  return params.topic.trim().length > 0 && validSelectedCount >= 1;
}

/**
 * Map HTTP status and optional error code from POST /cases/generate to a strictly localized i18n key
 * so 03.3 Toast stays single-language in both VI and EN (AGENTS.md Rule 12).
 */
export function resolveGenerationErrorKey(status: number, errorCode?: string): GenerationErrorKey {
  switch (status) {
    case 422:
      if (errorCode === "EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED") {
        return "g3.generation.failedEmbeddingMismatch";
      }
      if (errorCode === "INVALID_GENERATED_STRUCTURE") {
        return "caseReview.errors.generic";
      }
      return "g3.generation.failedInsufficientContext";
    case 409:
      if (errorCode === "GENERATION_ALREADY_IN_PROGRESS") {
        return "g3.generation.failedAlreadyInProgress";
      }
      if (errorCode === "IDEMPOTENCY_PARAMETER_MISMATCH") {
        return "g3.generation.failedIdempotencyConflict";
      }
      return "g3.generation.failedMaterialNotReady";
    case 400:
      return "g3.generation.failedInvalidRequest";
    case 504:
      return "g3.generation.failedTimeout";
    default:
      return "caseReview.errors.generic";
  }
}
