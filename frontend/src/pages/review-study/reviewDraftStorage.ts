import { onAuthLogout } from "@/stores/authStore";

export const REVIEW_DRAFT_KEY_PREFIX = "edubranch:review-draft:";

export interface StoredReviewDraft {
  analysis: string;
  solution: string;
  reasoning: string;
  updatedAt: string;
}

function resolveStorages(custom?: Storage | null): Storage[] {
  if (custom) return [custom];
  const list: Storage[] = [];
  try {
    const local =
      (typeof window !== "undefined" && window.localStorage) ||
      (typeof globalThis !== "undefined" ? (globalThis as { localStorage?: Storage }).localStorage : undefined);
    if (local) list.push(local);
  } catch {
    // ignore storage access errors
  }
  try {
    const session =
      (typeof window !== "undefined" && window.sessionStorage) ||
      (typeof globalThis !== "undefined" ? (globalThis as { sessionStorage?: Storage }).sessionStorage : undefined);
    if (session && !list.includes(session)) list.push(session);
  } catch {
    // ignore storage access errors
  }
  return list;
}

export function buildReviewDraftStorageKey(
  userId: string,
  caseId: string,
  version?: number | null,
): string {
  const normalizedVersion =
    typeof version === "number" && Number.isFinite(version) && version >= 1 ? Math.trunc(version) : 1;
  return `${REVIEW_DRAFT_KEY_PREFIX}${userId}:${caseId}:v${normalizedVersion}`;
}

export function readReviewDraft(
  userId: string,
  caseId: string,
  version?: number | null,
  storage?: Storage | null,
): StoredReviewDraft | null {
  if (!userId || !caseId) return null;
  const key = buildReviewDraftStorageKey(userId, caseId, version);
  for (const target of resolveStorages(storage)) {
    try {
      const raw = target.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<StoredReviewDraft> | null;
      if (!parsed || typeof parsed !== "object") continue;
      const analysis = typeof parsed.analysis === "string" ? parsed.analysis : "";
      const solution = typeof parsed.solution === "string" ? parsed.solution : "";
      const reasoning = typeof parsed.reasoning === "string" ? parsed.reasoning : "";
      if (!analysis && !solution && !reasoning) continue;
      return {
        analysis,
        solution,
        reasoning,
        updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
      };
    } catch {
      // ignore malformed JSON or storage errors
    }
  }
  return null;
}

export function writeReviewDraft(
  userId: string,
  caseId: string,
  version: number | null | undefined,
  draft: { analysis: string; solution: string; reasoning: string; updatedAt?: string },
  storage?: Storage | null,
): void {
  if (!userId || !caseId) return;
  const key = buildReviewDraftStorageKey(userId, caseId, version);
  const analysis = typeof draft.analysis === "string" ? draft.analysis : "";
  const solution = typeof draft.solution === "string" ? draft.solution : "";
  const reasoning = typeof draft.reasoning === "string" ? draft.reasoning : "";

  if (!analysis && !solution && !reasoning) {
    removeReviewDraft(userId, caseId, version, storage);
    return;
  }

  const payload: StoredReviewDraft = {
    analysis,
    solution,
    reasoning,
    updatedAt: draft.updatedAt ?? new Date().toISOString(),
  };
  const serialized = JSON.stringify(payload);
  const targets = resolveStorages(storage);
  for (const target of targets) {
    try {
      target.setItem(key, serialized);
      return;
    } catch {
      // fall through to backup storage if quota/access fails
    }
  }
}

export function removeReviewDraft(
  userId: string,
  caseId: string,
  version?: number | null,
  storage?: Storage | null,
): void {
  if (!userId || !caseId) return;
  const key = buildReviewDraftStorageKey(userId, caseId, version);
  for (const target of resolveStorages(storage)) {
    try {
      target.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }
}

export function purgeAllReviewDrafts(customStorages?: Array<Storage | null | undefined>): void {
  const storages = customStorages
    ? customStorages.filter((s): s is Storage => Boolean(s))
    : resolveStorages();
  for (const storage of storages) {
    try {
      const keysToDelete: string[] = [];
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i);
        if (k && k.startsWith(REVIEW_DRAFT_KEY_PREFIX)) {
          keysToDelete.push(k);
        }
      }
      for (const k of keysToDelete) {
        storage.removeItem(k);
      }
    } catch {
      // ignore storage access errors
    }
  }
}

onAuthLogout(() => {
  purgeAllReviewDrafts();
});
