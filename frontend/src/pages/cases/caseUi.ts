import { FileText, GitBranch, type LucideIcon } from "lucide-react";
import type { Case, CaseStatus, LearningMode } from "@/types";
import type { StatusPillTone, StatusTabTone } from "@/components/ds";
import type { CaseLifecycleStatus } from "@/components/ds";

export const CASE_STATUSES: CaseStatus[] = ["DRAFT", "REVIEWED", "APPROVED", "PUBLISHED"];

export function countCaseStatuses(cases: readonly Case[]): Record<CaseStatus, number> {
  const counts = { DRAFT: 0, REVIEWED: 0, APPROVED: 0, PUBLISHED: 0 };
  for (const item of cases) counts[item.status]++;
  return counts;
}

export const STATUS_PILL_TONE: Record<CaseStatus, StatusPillTone> = {
  DRAFT: "neutral",
  REVIEWED: "info",
  APPROVED: "warning",
  PUBLISHED: "success",
};

export const STATUS_TAB_TONE: Record<CaseStatus, StatusTabTone> = {
  DRAFT: "neutral",
  REVIEWED: "info",
  APPROVED: "warning",
  PUBLISHED: "success",
};

export const LIFECYCLE: Record<CaseStatus, CaseLifecycleStatus> = {
  DRAFT: "draft",
  REVIEWED: "reviewed",
  APPROVED: "approved",
  PUBLISHED: "published",
};

export const MODE_UI: Record<LearningMode, { icon: LucideIcon; iconStroke: number; tile: string; tag: string; marker: string }> = {
  BRANCHING_STUDY: { icon: GitBranch, iconStroke: 1.5, tile: "bg-selected text-link", tag: "bg-selected text-link", marker: "bg-primary" },
  REVIEW_STUDY: {
    icon: FileText,
    iconStroke: 1.7,
    tile: "bg-mode-review-bg text-mode-review-text",
    tag: "bg-mode-review-bg text-mode-review-text",
    marker: "bg-accent",
  },
};

export function isEditable(status: CaseStatus): boolean {
  return status === "DRAFT" || status === "REVIEWED";
}

export function formatDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

export interface CaseFamily {
  groupId: string;
  primary: Case;
  latestDraft?: Case;
  versionsCount: number;
  allVersions: Case[];
}

export function groupCaseFamilies(cases: Case[]): CaseFamily[] {
  const map = new Map<string, Case[]>();
  for (const c of cases) {
    const groupId = c.caseGroupId ?? c.id;
    const list = map.get(groupId);
    if (list) {
      list.push(c);
    } else {
      map.set(groupId, [c]);
    }
  }

  const families: CaseFamily[] = [];
  for (const [groupId, items] of map.entries()) {
    const allVersions = [...items].sort((a, b) => {
      const diff = (b.version ?? 1) - (a.version ?? 1);
      if (diff !== 0) return diff;
      return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
    });
    const published = allVersions.filter((v) => v.status === "PUBLISHED");
    const nonPublished = allVersions.filter((v) => v.status !== "PUBLISHED");
    const primary = published[0] ?? allVersions[0];
    const latestDraft = primary.status === "PUBLISHED" ? nonPublished[0] : undefined;
    const versionsCount = Math.max(allVersions.length, primary.versionsCount ?? 0);

    families.push({
      groupId,
      primary,
      ...(latestDraft ? { latestDraft } : {}),
      versionsCount,
      allVersions,
    });
  }

  return families;
}
