import type { CaseStatisticsDto } from "@/services/statisticsService";
import { groupCaseFamilies } from "@/pages/cases/caseUi";
import type { Case } from "@/types";

/**
 * Pure helper functions for StatisticsPage and BranchStatsChart.
 * Kept in a dedicated helpers file to satisfy react(only-export-components) and support unit testing.
 */

export function isCaseStatisticsEmpty(stats: CaseStatisticsDto | null): boolean {
  if (!stats) return true;
  if (stats.learningMode === "BRANCHING_STUDY" || stats.branching) {
    return !stats.branching || stats.branching.totalAttempts === 0;
  }
  if (stats.learningMode === "REVIEW_STUDY" || stats.reviewStudy) {
    return !stats.reviewStudy || stats.reviewStudy.totalSubmissions === 0;
  }
  return true;
}

export function formatPercentage(val: number): string {
  if (typeof val !== "number" || Number.isNaN(val)) return "0%";
  const clamped = Math.min(Math.max(val, 0), 100);
  return `${Math.round(clamped)}%`;
}

export function mapStatisticsErrorStatus(status?: number): string {
  switch (status) {
    case 400:
    case 404:
      return "g4.stats.errors.notFound";
    case 403:
      return "g4.stats.errors.forbidden";
    case 500:
    case 502:
    case 503:
      return "g4.stats.errors.serverError";
    default:
      return "g4.stats.errors.network";
  }
}

export function truncateSituation(text: string, maxLength = 80): string {
  if (!text) return "";
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength).trimEnd()}…`;
}

export function getOptionBarColor(isFocal: boolean, optIdx: number): string {
  if (isFocal) return "bg-primary";
  if (optIdx === 1) return "bg-primary/75";
  return "bg-primary/50";
}

/**
 * Sorts cases for the Statistics selector (`PX-A`):
 * `PUBLISHED` cases come first, highest `version` first, then newest `updatedAt` first.
 */
export function sortCasesForStatisticsSelector(cases: Case[]): Case[] {
  return [...cases].sort((a, b) => {
    const pubDiff = Number(b.status === "PUBLISHED") - Number(a.status === "PUBLISHED");
    if (pubDiff !== 0) return pubDiff;
    const verDiff = (b.version ?? 1) - (a.version ?? 1);
    if (verDiff !== 0) return verDiff;
    return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
  });
}

/**
 * Picks the initial default case on `/lecturer/statistics` so lecturers immediately see
 * real cohort analytics instead of an empty blank prompt screen:
 * 1. `preferredCaseId` if present in `cases`
 * 2. First `PUBLISHED` case (highest version first)
 * 3. First available case
 */
export function pickInitialStatisticsCaseId(cases: Case[], preferredCaseId?: string | null): string {
  if (cases.length === 0) return "";
  const trimmedPreferred = (preferredCaseId ?? "").trim();
  if (trimmedPreferred && cases.some((c) => c.id === trimmedPreferred)) {
    return trimmedPreferred;
  }
  const sorted = sortCasesForStatisticsSelector(cases);
  return sorted[0]?.id ?? "";
}

/**
 * Deduplicates published "Case đang mở" items by `caseGroupId ?? id` (picking highest PUBLISHED version).
 */
export function deduplicateOpenPublishedCases(cases: Case[]): Case[] {
  return groupCaseFamilies(cases)
    .map((f) => f.primary)
    .filter((c) => c.status === "PUBLISHED")
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
}
