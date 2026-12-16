import type { CaseStatus } from "@/types";

export type GovernanceStatus = CaseStatus;

export interface GovernanceActionVisibility {
  showSaveDraft: boolean;
  saveDraftDisabled: boolean;
  showSaveAndReview: boolean;
  approveDisabled: boolean;
  showApproveNeedsSaveHint: boolean;
}

export function computeGovernanceActionVisibility(params: {
  status: GovernanceStatus;
  dirty: boolean;
  saving: boolean;
}): GovernanceActionVisibility {
  const { status, dirty, saving } = params;
  const showApproveNeedsSaveHint = status === "REVIEWED" && dirty;
  return {
    showSaveDraft: status === "DRAFT" || status === "REVIEWED",
    saveDraftDisabled: saving || !dirty,
    showSaveAndReview: status === "DRAFT",
    approveDisabled: status === "DRAFT" || saving || showApproveNeedsSaveHint,
    showApproveNeedsSaveHint,
  };
}
