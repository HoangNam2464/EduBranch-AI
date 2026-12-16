import { isValidDate } from "@/components/feedback/stateFormat";
import type { MaterialChunk, TeachingMaterial } from "@/types";

export const pad2 = (value: number): string => String(value).padStart(2, "0");

/** "20/10/2026" — upload date as shown in the Figma "Tải lên" row. */
export function formatUploadDate(value: string | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return isValidDate(date) ? `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}` : null;
}

export function fileTypeOf(material: TeachingMaterial): string {
  const dot = material.originalFilename.lastIndexOf(".");
  if (dot !== -1 && dot < material.originalFilename.length - 1) {
    return material.originalFilename.slice(dot + 1).toUpperCase();
  }
  if (material.mimeType === "application/pdf") return "PDF";
  if (material.mimeType.includes("wordprocessingml")) return "DOCX";
  return material.mimeType;
}

export function filterChunksByKeyword(chunks: MaterialChunk[], keyword: string): MaterialChunk[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return chunks;
  return chunks.filter((chunk) => {
    const padded = pad2(chunk.chunkIndex + 1).toLowerCase();
    const rawNum = String(chunk.chunkIndex + 1);
    const hashLabel = `#${padded}`;
    return (
      chunk.chunkText.toLowerCase().includes(q) ||
      hashLabel.includes(q) ||
      padded === q ||
      rawNum === q
    );
  });
}
