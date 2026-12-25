import type { CaseGrounding, CaseGroundingChunk } from "@/types";

export type SourcesCardResolution =
  | { mode: "tracked"; removedCount: number; sourceChunks: CaseGroundingChunk[] }
  | { mode: "untracked" };

export function resolveSourcesCardMode(grounding?: CaseGrounding | null): SourcesCardResolution {
  if (grounding?.tracked && Array.isArray(grounding.sourceChunks) && grounding.sourceChunks.length > 0) {
    const sourceChunks = grounding.sourceChunks.filter(
      (chunk) => chunk.available !== false && Boolean(chunk.materialId?.trim()),
    );
    return { mode: "tracked", sourceChunks, removedCount: grounding.sourceChunks.length - sourceChunks.length };
  }
  return { mode: "untracked" };
}
