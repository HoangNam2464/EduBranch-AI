import type { CaseGrounding, CaseGroundingChunk } from "@/types";

export type SourcesCardResolution =
  | { mode: "tracked"; sourceChunks: CaseGroundingChunk[] }
  | { mode: "untracked" };

export function resolveSourcesCardMode(grounding?: CaseGrounding | null): SourcesCardResolution {
  if (grounding?.tracked && Array.isArray(grounding.sourceChunks) && grounding.sourceChunks.length > 0) {
    return { mode: "tracked", sourceChunks: grounding.sourceChunks };
  }
  return { mode: "untracked" };
}
