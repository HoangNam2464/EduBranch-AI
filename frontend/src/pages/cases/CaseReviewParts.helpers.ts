import type { CaseNode } from "@/types";

/**
 * Nodes in breadth-first order from the root, following option order, then any node
 * the root does not reach (in API order).
 */
export function orderNodes(nodes: CaseNode[], rootId?: string): CaseNode[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const order: CaseNode[] = [];
  const queue: string[] = rootId && byId.has(rootId) ? [rootId] : [];
  if (rootId) seen.add(rootId);
  while (queue.length > 0) {
    const node = byId.get(queue.shift()!)!;
    order.push(node);
    for (const option of node.options) {
      const next = option.nextNodeId;
      if (next && byId.has(next) && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  for (const node of nodes) if (!seen.has(node.id)) order.push(node);
  return order;
}

export function computeTreeFitScale(availableWidth: number, contentWidth: number): number {
  if (
    !Number.isFinite(availableWidth) ||
    availableWidth <= 0 ||
    !Number.isFinite(contentWidth) ||
    contentWidth <= 0
  ) {
    return 1;
  }
  return Math.max(0.35, Math.min(1, Number((availableWidth / contentWidth).toFixed(4))));
}
