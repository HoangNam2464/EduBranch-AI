import { findTreeViolation, findGeneratedTreeViolation, findPublishedTreeViolation } from "./case-tree.validator";

const nodes = (...ids: string[]) => ids.map((id) => ({ id }));
const edges = (entries: Array<[string, string[]]>) => new Map(entries);

describe("findTreeViolation (FND §5)", () => {
  it("accepts a root with two branches that end in terminal nodes", () => {
    expect(findTreeViolation("r", nodes("r", "a", "b"), edges([["r", ["a", "b"]]]))).toBeNull();
  });

  it("rejects a missing root", () => {
    expect(findTreeViolation(null, nodes("r"), edges([]))).toMatch(/root/);
    expect(findTreeViolation("x", nodes("r"), edges([]))).toMatch(/root/);
  });

  it("rejects a non-terminal node with one option or more than four", () => {
    expect(findTreeViolation("r", nodes("r", "a"), edges([["r", ["a"]]]))).toMatch(/between 2 and 4/);
    const many = nodes("r", "a", "b", "c", "d", "e");
    expect(findTreeViolation("r", many, edges([["r", ["a", "b", "c", "d", "e"]]]))).toMatch(/between 2 and 4/);
  });

  it("rejects an option that leads outside the case or has no next node", () => {
    expect(findTreeViolation("r", nodes("r", "a"), edges([["r", ["a", "zz"]]]))).toMatch(/node of this case/);
    expect(findTreeViolation("r", nodes("r", "a"), edges([["r", ["a", ""]]]))).toMatch(/node of this case/);
  });

  it("rejects a loop", () => {
    const tree = edges([
      ["r", ["a", "b"]],
      ["a", ["r", "b"]],
    ]);
    expect(findTreeViolation("r", nodes("r", "a", "b"), tree)).toMatch(/loop/);
  });

  it("rejects a self loop", () => {
    expect(findTreeViolation("r", nodes("r", "a"), edges([["r", ["r", "a"]]]))).toMatch(/loop/);
  });

  it("rejects a node that cannot be reached from the root", () => {
    expect(findTreeViolation("r", nodes("r", "a", "b", "orphan"), edges([["r", ["a", "b"]]]))).toMatch(/reachable/);
  });

  it("checks option rules only on the saved node when checkedNodeId is given", () => {
    // older flaw on node a (one option, dangling target) must not block saving r
    const tree = edges([
      ["r", ["a", "b"]],
      ["a", ["b"]],
    ]);
    expect(findTreeViolation("r", nodes("r", "a", "b"), tree)).toMatch(/between 2 and 4/);
    expect(findTreeViolation("r", nodes("r", "a", "b"), tree, "r")).toBeNull();
    expect(findTreeViolation("r", nodes("r", "a", "b"), tree, "a")).toMatch(/between 2 and 4/);
  });

  it("rejects a tree without an ending node", () => {
    // every node has options, so there is no terminal node (and therefore a loop or a dangling edge)
    const tree = edges([
      ["r", ["a", "b"]],
      ["a", ["b", "r"]],
      ["b", ["a", "r"]],
    ]);
    expect(findTreeViolation("r", nodes("r", "a", "b"), tree)).toMatch(/ending node/);
  });
});


describe("Terminal A boundary validation", () => {
  const option = (target: unknown) => ({ text: "Choice", consequence: "Authored consequence", next_node_index: target });
  const graph = () => ({ root_node_index: 1, nodes: [
    { situation: "Shared outcome", options: [] as any[] },
    { situation: "Root", options: [option(2), option(0)] },
    { situation: "Decision", options: [option(0), option(0)] },
  ] });
  it("accepts a shared-child DAG with a nonzero root index", () => {
    expect(findGeneratedTreeViolation(graph())).toBeNull();
  });
  it.each([null, undefined, -1, 3, 1.5, "0", true])("rejects invalid target %p even with an explicit terminal", (target) => {
    const g = graph(); g.nodes[1].options[0] = option(target);
    expect(findGeneratedTreeViolation(g)).not.toBeNull();
  });
  it.each([undefined, null, {}, "", 0])("does not infer an outcome from malformed options %p", (options) => {
    const g: any = graph();
    if (options === undefined) delete g.nodes[0].options; else g.nodes[0].options = options;
    expect(findGeneratedTreeViolation(g)).not.toBeNull();
  });
  it.each([1, 5])("rejects a decision with %i options", (count) => {
    const g = graph(); g.nodes[1].options = Array.from({ length: count }, () => option(0));
    expect(findGeneratedTreeViolation(g)).not.toBeNull();
  });
  it("rejects a singleton terminal root", () => {
    expect(findGeneratedTreeViolation({ root_node_index: 0, nodes: [{ situation: "Outcome", options: [] }] })).not.toBeNull();
    expect(findPublishedTreeViolation("r", [{ id: "r", is_terminal: true }], new Map())).not.toBeNull();
  });
  it("rejects cycle, orphan and missing root", () => {
    const cyclic = graph(); cyclic.nodes[2].options[0] = option(1);
    expect(findGeneratedTreeViolation(cyclic)).toMatch(/loop/);
    const orphan = graph(); orphan.nodes[1].options = [option(0), option(0)];
    expect(findGeneratedTreeViolation(orphan)).toMatch(/reachable/);
    expect(findGeneratedTreeViolation({ ...graph(), root_node_index: 9 })).toMatch(/root/);
  });
  it("enforces persisted terminal flags and same-case targets", () => {
    const nodes = [{ id: "r", is_terminal: false }, { id: "t", is_terminal: true }];
    const edges = new Map([["r", ["t", "t"]]]);
    expect(findPublishedTreeViolation("r", nodes, edges)).toBeNull();
    expect(findPublishedTreeViolation("r", [{ ...nodes[0], is_terminal: true }, nodes[1]], edges)).toMatch(/flags/);
    expect(findPublishedTreeViolation("r", [nodes[0], { ...nodes[1], is_terminal: false }], edges)).toMatch(/flags/);
    for (const target of ["", "foreign", "missing"]) {
      expect(findPublishedTreeViolation("r", nodes, new Map([["r", ["t", target]]]))).toMatch(/this case/);
    }
  });
});
