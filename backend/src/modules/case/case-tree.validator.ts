/**
 * Decision tree integrity for lecturer edits (FND §5, BE-017 AC-2):
 *  - every option leads to a node of the same case (a terminal node has no options);
 *  - every non-terminal node has 2–4 options; at least one terminal node exists;
 *  - no cycles (3-colour DFS); every node is reachable from the root.
 *
 * `checkedNodeId` limits the per-node rules (option count, option targets) to the node being
 * saved, so an older tree with a flaw elsewhere does not block every edit. The whole-tree rules
 * (root, an ending node, no loop, reachability) always apply. Without it every node is checked.
 * Returns the first violation as a message, or null when the tree is valid.
 */
export interface TreeNode {
  id: string;
}

/** Validate the untrusted AI wire format before deriving flags or inserting any rows. */
export function findGeneratedTreeViolation(output: unknown): string | null {
  const raw = output as { nodes?: unknown; root_node_index?: unknown } | null;
  if (!raw || !Array.isArray(raw.nodes) || raw.nodes.length < 2) return "A branching tree needs at least 2 nodes";
  const nodes = raw.nodes;
  if (!Number.isInteger(raw.root_node_index) || (raw.root_node_index as number) < 0 || (raw.root_node_index as number) >= nodes.length) {
    return "The decision tree has no valid root node";
  }
  const edges = new Map<string, string[]>();
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node || typeof node !== "object" || typeof node.situation !== "string" || !node.situation.trim() || !Array.isArray(node.options)) {
      return "Every generated node requires a situation and an explicit options array";
    }
    const targets: string[] = [];
    for (const option of node.options) {
      if (!option || typeof option !== "object" || typeof option.text !== "string" || !option.text.trim() ||
          typeof option.consequence !== "string" || !option.consequence.trim() || !Number.isInteger(option.next_node_index) ||
          option.next_node_index < 0 || option.next_node_index >= nodes.length) {
        return "Every generated option requires text, consequence and a valid non-null target";
      }
      targets.push(String(option.next_node_index));
    }
    edges.set(String(i), targets);
  }
  return findTreeViolation(String(raw.root_node_index), nodes.map((_, i) => ({ id: String(i) })), edges);
}

/** Full publish validation; draft edits deliberately retain checked-node compatibility. */
export function findPublishedTreeViolation(
  rootNodeId: string | null,
  nodes: Array<TreeNode & { is_terminal: boolean }>,
  targetsByNode: Map<string, string[]>,
): string | null {
  if (nodes.length < 2) return "A branching tree needs a root and at least one child node";
  for (const node of nodes) {
    if (node.is_terminal !== ((targetsByNode.get(node.id) ?? []).length === 0)) {
      return "Terminal flags must match nodes with zero outgoing options";
    }
  }
  return findTreeViolation(rootNodeId, nodes, targetsByNode);
}

export function findTreeViolation(
  rootNodeId: string | null,
  nodes: TreeNode[],
  targetsByNode: Map<string, string[]>,
  checkedNodeId?: string,
): string | null {
  const ids = new Set(nodes.map((n) => n.id));
  if (!rootNodeId || !ids.has(rootNodeId)) return "The decision tree has no valid root node";

  let terminals = 0;
  for (const node of nodes) {
    const targets = targetsByNode.get(node.id) ?? [];
    if (targets.length === 0) {
      terminals++;
      continue;
    }
    if (checkedNodeId !== undefined && node.id !== checkedNodeId) continue;
    if (targets.length < 2 || targets.length > 4) {
      return "A decision node must have between 2 and 4 options, or none if it is an ending";
    }
    for (const target of targets) {
      if (!ids.has(target)) return "Every option must lead to a node of this case";
    }
  }
  if (terminals === 0) return "The decision tree needs at least one ending node";

  // Edges used for the graph rules: only targets that exist (a dangling edge elsewhere is
  // reported by the per-node rule when that node is saved).
  const edges = (id: string) => (targetsByNode.get(id) ?? []).filter((t) => ids.has(t));

  // 0 = unvisited, 1 = on the current DFS path, 2 = done
  const colour = new Map<string, 0 | 1 | 2>();
  const hasCycleFrom = (start: string): boolean => {
    const stack: Array<{ id: string; next: number }> = [{ id: start, next: 0 }];
    colour.set(start, 1);
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const targets = edges(top.id);
      if (top.next < targets.length) {
        const target = targets[top.next++];
        const c = colour.get(target) ?? 0;
        if (c === 1) return true;
        if (c === 0) {
          colour.set(target, 1);
          stack.push({ id: target, next: 0 });
        }
      } else {
        colour.set(top.id, 2);
        stack.pop();
      }
    }
    return false;
  };
  for (const node of nodes) {
    if ((colour.get(node.id) ?? 0) === 0 && hasCycleFrom(node.id)) {
      return "This change creates a loop in the decision tree";
    }
  }

  const reached = new Set<string>([rootNodeId]);
  const queue = [rootNodeId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const target of edges(current)) {
      if (!reached.has(target)) {
        reached.add(target);
        queue.push(target);
      }
    }
  }
  if (reached.size !== nodes.length) return "Every node must be reachable from the start node";
  return null;
}
