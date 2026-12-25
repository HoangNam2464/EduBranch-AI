import type { CaseNode } from "@/types";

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


// Sort sibling groups by the mean position of their parents. A shared child
// gets a single slot, even when several choices lead to it.
export function layoutDecisionRows(order: CaseNode[], depth: Map<string, number>, height: (id: string) => number) {
  const rows = new Map<number, CaseNode[]>();
  const last = Math.max(-1, ...depth.values()) + 1;
  for (const node of order) {
    const rank = depth.get(node.id) ?? last;
    if (!rows.has(rank)) rows.set(rank, []);
    rows.get(rank)!.push(node);
  }
  const parents = new Map<string, number[]>();
  const levels = [];
  let top = 16;
  for (const [rank, nodes] of [...rows].sort(([a], [b]) => a - b)) {
    function mean(node: CaseNode) {
      const slots = parents.get(node.id);
      return slots ? slots.reduce((sum, x) => sum + x, 0) / slots.length : 0.5;
    }
    nodes.sort((a, b) => mean(a) - mean(b));
    const bottom = top + Math.max(...nodes.map(node => height(node.id)));
    levels.push({ rank, nodes, top, bottom });
    nodes.forEach((node, i) => {
      for (const target of new Set(node.options.map(o => o.nextNodeId))) {
        if (!target) continue;
        if (!parents.has(target)) parents.set(target, []);
        parents.get(target)!.push((i + 0.5) / nodes.length);
      }
    });
    top = bottom + 80;
  }
  return levels;
}

// Allocate a separate gutter lane for each overlapping long edge. A lane
// becomes available after its previous destination has been reached.
export function routeLongEdges(rows: ReturnType<typeof layoutDecisionRows>) {
  const ranks = new Map(rows.flatMap(row => row.nodes.map(node => [node.id, row.rank] as const)));
  const ends: number[][] = [[], []];
  const routes = new Map<string, { left: boolean; slot: number }>();
  for (const row of rows) {
    row.nodes.forEach((node, column) => {
      node.options.forEach((option, index) => {
        const target = option.nextNodeId ? ranks.get(option.nextNodeId) : undefined;
        if (target === undefined || target === row.rank + 1) return;
        const middle = (row.nodes.length - 1) / 2;
        const left = column === middle ? index % 2 === 1 : column < middle;
        const lanes = ends[left ? 0 : 1];
        const free = lanes.findIndex(end => end <= row.rank);
        const slot = free < 0 ? lanes.length : free;
        lanes[slot] = Math.max(row.rank + 1, target);
        routes.set(option.id, { left, slot });
      });
    });
  }
  return { routes, count: Math.max(ends[0].length, ends[1].length) };
}
