import { Navigate, useParams } from "react-router-dom";
import { PATHS, buildPath } from "@/routes/paths";

export function StudentAttemptsHistoryPage() {
  const { caseId } = useParams();
  if (!caseId) {
    return <Navigate to={PATHS.STUDENT.ROOT} replace />;
  }
  return <Navigate to={buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId })} replace />;
}
