import { PATHS, buildPath } from "@/routes/paths";
import { type LecturerTodo } from "@/pages/statistics/useLecturerCourseCases";
import type { Case } from "@/types";

export function formatPendingReviewCaseTitle(caseTitle: string, _caseVersion?: number): string {
  void _caseVersion;
  const base = (caseTitle ?? "").trim();
  return base || "—";
}

export function resolveCalendarCasePath(caseItem: Pick<Case, "id">): string {
  return buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: caseItem.id });
}

export function sumLecturerTodoItems(todos: LecturerTodo[]): number {
  return todos.reduce((sum, todo) => sum + (todo.kind === "materialFailed" ? 1 : todo.count), 0);
}
