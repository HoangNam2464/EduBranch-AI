import { Navigate, useParams } from "react-router-dom";
import { PATHS, buildPath } from "@/routes/paths";

/**
 * Compatible redirect for `/student/cases/:caseId/history` and `/student/history`.
 * Attempt History is presented directly inside Case Overview (`BranchingCasePlayerPage`)
 * and via the inline Attempt Switcher in `BranchingReviewPage`.
 */
export function StudentAttemptsHistoryPage() {
  const { caseId } = useParams();
  if (!caseId) {
    return <Navigate to={PATHS.STUDENT.ROOT} replace />;
  }
  return <Navigate to={buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId })} replace />;
}
