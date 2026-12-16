import type { CaseNode } from "@/types";

/**
 * Read-only checks of a Branching Study decision tree, mirroring FND §5
 * (.agents/rules/00-project-foundation.md): valid next-node references, a root,
 * no cycles, no orphan nodes, 2–4 options per non-terminal node, at least one
 * terminal node. Used to *display* the tree state on 03.4 / 03.7; the backend
 * and AI service remain the enforcing layers.
 */
export type TreeIssue = "noRoot" | "danglingNext" | "cycle" | "orphan" | "optionCount" | "noTerminal";

export interface TreeSummary {
  nodeCount: number;
  /** Non-terminal nodes (decision points). */
  situations: number;
  /** Terminal nodes (outcomes). */
  outcomes: number;
  pathRange?: { shortest: number; longest: number };
  issues: TreeIssue[];
  /** Depth (0 = root) of every node reachable from the root. */
  depth: Map<string, number>;
}

export function analyzeTree(nodes: CaseNode[], rootNodeId?: string): TreeSummary {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const issues = new Set<TreeIssue>();
  const outcomes = nodes.filter((n) => n.isTerminal).length;

  if (nodes.length > 0 && (!rootNodeId || !byId.has(rootNodeId))) issues.add("noRoot");
  if (nodes.length < 2) issues.add("noRoot");
  if (nodes.length > 0 && outcomes === 0) issues.add("noTerminal");

  for (const node of nodes) {
    for (const option of node.options) {
      if (!option.nextNodeId || !byId.has(option.nextNodeId)) issues.add("danglingNext");
    }
    if (node.isTerminal && node.options.length !== 0) issues.add("optionCount");
    if (!node.isTerminal && (node.options.length < 2 || node.options.length > 4)) issues.add("optionCount");
  }

  // Iterative 3-colour DFS from the root: cycle detection, reachability and finishing order.
  const depth = new Map<string, number>();
  const minimum = new Map<string, number>();
  if (rootNodeId && byId.has(rootNodeId)) {
    const finished: string[] = [];
    const colour = new Map<string, 1 | 2>();
    const visit = (id: string, d: number) => {
      const stack: Array<{ id: string; d: number; next: number }> = [{ id, d, next: 0 }];
      colour.set(id, 1);
      depth.set(id, d);
      while (stack.length > 0) {
        const top = stack[stack.length - 1];
        const options = byId.get(top.id)?.options ?? [];
        if (top.next >= options.length) {
          colour.set(top.id, 2);
          finished.push(top.id);
          stack.pop();
          continue;
        }
        const target = options[top.next++].nextNodeId;
        if (!target || !byId.has(target)) continue;
        const c = colour.get(target);
        if (c === 1) {
          issues.add("cycle");
        } else if (c === undefined) {
          colour.set(target, 1);
          depth.set(target, top.d + 1);
          stack.push({ id: target, d: top.d + 1, next: 0 });
        }
      }
    };
    visit(rootNodeId, 0);
    minimum.set(rootNodeId, 0);
    // Propagate the longest path to descendants after all parents have been seen.
    if (!issues.has("cycle")) {
      for (const id of finished.reverse()) {
        const nextDepth = depth.get(id)! + 1;
        for (const { nextNodeId } of byId.get(id)!.options) {
          if (nextNodeId && depth.has(nextNodeId)) {
            minimum.set(nextNodeId, Math.min(minimum.get(nextNodeId) ?? Infinity, minimum.get(id)! + 1));
          }
          if (nextNodeId && depth.has(nextNodeId) && depth.get(nextNodeId)! < nextDepth) {
            depth.set(nextNodeId, nextDepth);
          }
        }
      }
    }
    if (depth.size < nodes.length) issues.add("orphan");
  }

  const terminals = nodes.filter(node => node.isTerminal);
  const pathRange = issues.size === 0 && terminals.length > 0 ? {
    shortest: Math.min(...terminals.map(node => minimum.get(node.id)!)),
    longest: Math.max(...terminals.map(node => depth.get(node.id)!)),
  } : undefined;
  return { pathRange, nodeCount: nodes.length, situations: nodes.length - outcomes, outcomes, issues: [...issues], depth };
}

// Keep outcome labels in API order when editing an edge changes traversal order.
export function numberOutcomes(nodes: CaseNode[]): Map<string, number> {
  const numbers = new Map<string, number>();
  for (const node of nodes) {
    if (node.isTerminal) numbers.set(node.id, numbers.size + 1);
  }
  return numbers;
}

// Separate outgoing choices even when they converge on the same target.
export function optionAnchorX(left: number, width: number, index: number, count: number): number {
  return left + (width * (index + 1)) / (count + 1);
}
