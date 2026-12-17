import type { TeachingMaterial } from "@/types";

// Report one result per batch, even when files finish in different polling cycles.
export function uploadOutcome(ids: string[], materials: Pick<TeachingMaterial, "id" | "processingStatus">[]) {
  const statuses = ids.map(id => materials.find(file => file.id === id)?.processingStatus);
  if (statuses.includes("FAILED")) return "failure";
  if (statuses.length && statuses.every(status => status === "COMPLETED")) return "success";
  return "pending";
}
