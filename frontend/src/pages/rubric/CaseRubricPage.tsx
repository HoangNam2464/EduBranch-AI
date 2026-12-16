import { useParams } from "react-router-dom";
import { RubricWorkspace } from "@/pages/rubric/RubricWorkspace";

export function CaseRubricPage() {
  const { caseId } = useParams<{ caseId?: string }>();
  return <RubricWorkspace role="LECTURER" caseId={caseId} />;
}
