import type { CaseGrounding, CaseGroundingChunk } from "@/types";

export type SourcesCardResolution =
  | { mode: "tracked"; sourceChunks: CaseGroundingChunk[] }
  | { mode: "untracked" };

/**
 * Resolves RAG grounding display mode for `SourcesCard`:
 * - Tracked AI case (`grounding.tracked && sourceChunks.length > 0`) -> render exact cited chunks
 * - Manual or legacy untracked case -> NEVER fabricate chunk citations; list course materials only
 */
export function resolveSourcesCardMode(grounding?: CaseGrounding | null): SourcesCardResolution {
  if (grounding?.tracked && Array.isArray(grounding.sourceChunks) && grounding.sourceChunks.length > 0) {
    return { mode: "tracked", sourceChunks: grounding.sourceChunks };
  }
  return { mode: "untracked" };
}
