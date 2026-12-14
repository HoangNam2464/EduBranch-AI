import { Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";
import { PATHS, withQuery } from "@/routes/paths";
import { useAuthStore } from "@/stores/authStore";

/**
 * Legacy route compatibility (`/lecturer/feedback/:submissionId`) — redirects cleanly
 * into the unified Master-Detail `LecturerFeedbackPage` workspace with `?submissionId=`
 * while preserving lecturer auth guard, query parameters (`courseId`, `caseId`), and navigation state.
 */
export function StudentSubmissionFeedbackPage() {
  const { submissionId = "" } = useParams<{ submissionId: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);

  if (user?.role !== "LECTURER") return null;

  const trimmedId = submissionId.trim();
  const courseId = searchParams.get("courseId")?.trim() || undefined;
  const caseId = searchParams.get("caseId")?.trim() || undefined;

  const target = withQuery(PATHS.LECTURER.FEEDBACK, {
    ...(courseId ? { courseId } : {}),
    ...(caseId ? { caseId } : {}),
    ...(trimmedId ? { submissionId: trimmedId } : {}),
  });

  return <Navigate to={target} state={location.state} replace />;
}
