import { type GenerateCaseRequest } from "@/services/caseService";
import type { Case, CaseStatus } from "@/types";
import { groupCaseFamilies, type CaseFamily } from "@/pages/cases/caseUi";
import { createStudioIdempotencyKey } from "@/pages/cases/AiStudio.helpers";

export { groupCaseFamilies, type CaseFamily };

export type CasesStatusTab = "ALL" | CaseStatus;

export interface VisibleCaseFamilyItem {
  family: CaseFamily;
  displayCase: Case;
}

export function filterCaseFamiliesByTab(
  families: CaseFamily[],
  tab: CasesStatusTab,
): VisibleCaseFamilyItem[] {
  if (tab === "ALL") {
    return families.map((family) => ({ family, displayCase: family.allVersions[0] ?? family.primary }));
  }
  if (tab === "PUBLISHED") {
    return families
      .filter((family) => family.primary.status === "PUBLISHED")
      .map((family) => ({ family, displayCase: family.primary }));
  }
  const matched: VisibleCaseFamilyItem[] = [];
  for (const family of families) {
    if (family.primary.status === tab) {
      matched.push({ family, displayCase: family.primary });
    } else if (family.latestDraft?.status === tab) {
      matched.push({ family, displayCase: family.latestDraft });
    }
  }
  return matched;
}

export function resolveRetryGenerateRequest(
  request: GenerateCaseRequest,
  errorCode?: string,
): GenerateCaseRequest {
  const existingKey = (request.idempotencyKey ?? "").trim();
  if (existingKey && errorCode !== "IDEMPOTENCY_PARAMETER_MISMATCH") {
    return { ...request, idempotencyKey: existingKey };
  }
  return { ...request, idempotencyKey: createStudioIdempotencyKey() };
}
