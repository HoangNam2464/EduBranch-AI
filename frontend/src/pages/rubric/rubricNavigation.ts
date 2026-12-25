import { PATHS, buildPath } from "../../routes/paths.ts";

export type RubricRole = "LECTURER" | "ADMIN";

export function rubricCasesPath(role: RubricRole): string {
  return role === "ADMIN" ? PATHS.ADMIN.CASES : PATHS.LECTURER.CASES;
}

export function rubricCasePath(role: RubricRole, caseId: string): string {
  return buildPath(role === "ADMIN" ? PATHS.ADMIN.CASE_RUBRIC : PATHS.LECTURER.CASE_RUBRIC, { caseId });
}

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
