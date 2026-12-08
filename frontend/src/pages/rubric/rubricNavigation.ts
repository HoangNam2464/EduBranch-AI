/**
 * Navigation targets of the case-quality rubric screens (FE-029, PO decisions D3a/D3c, Figma 10.8 header).
 * Pure so it runs under the Node test runner.
 */
import { PATHS, buildPath } from "../../routes/paths.ts";

export type RubricRole = "LECTURER" | "ADMIN";

/** The case list the rubric is entered from ("Case Study" breadcrumb step). */
export function rubricCasesPath(role: RubricRole): string {
  return role === "ADMIN" ? PATHS.ADMIN.CASES : PATHS.LECTURER.CASES;
}

/** The rubric screen of one case. */
export function rubricCasePath(role: RubricRole, caseId: string): string {
  return buildPath(role === "ADMIN" ? PATHS.ADMIN.CASE_RUBRIC : PATHS.LECTURER.CASE_RUBRIC, { caseId });
}

/**
 * Header back target when a case is open (D3c entry points): admin returns to the system case
 * list (10.6, where "Xem" opened the rubric); a lecturer returns to the review page of that case.
 * When the case could not be opened (403 / 404) the review page would be another dead end, so
 * back goes to the case list instead.
 */
export function rubricBackPath(role: RubricRole, caseId: string, caseErrorCode?: number): string {
  if (role === "ADMIN" || caseErrorCode === 403 || caseErrorCode === 404) return rubricCasesPath(role);
  return buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId });
}

export interface RubricPickerOption {
  id: string;
  caseGroupId?: string | null;
  hasSiblings?: boolean;
  title: string;
  courseCode?: string | null;
  version?: number;
  status?: string;
  updatedAt?: string;
}

/**
 * Sorts cases for the inline Rubric case picker (`07.8` / `10.8`):
 * `PUBLISHED` cases first, highest `version` first, newest `updatedAt` first.
 * Marks `hasSiblings` so version labels only appear when a case family has >1 revision.
 */
export function sortRubricPickerOptions(options: RubricPickerOption[]): RubricPickerOption[] {
  const groupCounts = new Map<string, number>();
  for (const opt of options) {
    const key = opt.caseGroupId ?? opt.id;
    groupCounts.set(key, (groupCounts.get(key) ?? 0) + 1);
  }
  return options
    .map((opt) => ({
      ...opt,
      hasSiblings: opt.hasSiblings ?? (groupCounts.get(opt.caseGroupId ?? opt.id) ?? 0) > 1,
    }))
    .sort((a, b) => {
      const pubDiff = Number(b.status === "PUBLISHED") - Number(a.status === "PUBLISHED");
      if (pubDiff !== 0) return pubDiff;
      const verDiff = (b.version ?? 1) - (a.version ?? 1);
      if (verDiff !== 0) return verDiff;
      return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
    });
}

export function formatRubricPickerOptionLabel(option: RubricPickerOption, versionBadge?: string): string {
  const prefix = option.courseCode?.trim() ? `${option.courseCode.trim()} · ` : "";
  if (option.hasSiblings && versionBadge) {
    return `${prefix}${option.title} (${versionBadge})`;
  }
  return `${prefix}${option.title}`;
}

export function buildRubricExportParams(
  dataset: "activity" | "rubrics",
  caseId?: string,
): { dataset: "activity" | "rubrics"; caseId?: string } {
  const trimmed = caseId?.trim();
  return trimmed ? { dataset, caseId: trimmed } : { dataset };
}
