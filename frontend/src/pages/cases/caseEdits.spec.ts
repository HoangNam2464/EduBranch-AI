import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCaseScalarUpdate,
  canAddOptionsToDraft,
  changedNodes,
  datetimeLocalValueToIso,
  isNewOption,
  isoToDatetimeLocalValue,
  stripDuplicateOutcomePrefix,
  toNodeRequest,
  withDerivedTerminal,
} from "./caseEdits";
import { analyzeTree, numberOutcomes, optionAnchorX } from "./caseTree";
import { computeTreeFitScale, orderNodes, layoutDecisionRows, routeLongEdges } from "./CaseReviewParts.helpers";
import type { CaseDetail, CaseNode } from "@/types";

const node = (id: string, options: Array<{ id: string; next?: string; text?: string }> = []): CaseNode => ({
  id,
  caseId: "c1",
  situation: `Situation ${id}`,
  isTerminal: options.length === 0,
  options: options.map((o) => ({ id: o.id, nodeId: id, text: o.text ?? `Text ${o.id}`, consequence: `Cons ${o.id}`, nextNodeId: o.next })),
});

const detail = (nodes: CaseNode[]): CaseDetail =>
  ({ id: "c1", courseId: "k1", title: "T", status: "DRAFT", learningMode: "BRANCHING_STUDY", rootNodeId: "r", nodes }) as unknown as CaseDetail;

const saved = detail([node("r", [{ id: "o1", next: "a" }, { id: "o2", next: "b" }]), node("a"), node("b")]);

describe("caseEdits (FE-009 / FE-010)", () => {
  it("places descendants below a shared decision reached later via a longer path", () => {
    const nodes = [
      node("root", [{ id: "a", next: "x" }, { id: "b", next: "y" }]),
      node("x", [{ id: "c", next: "t" }, { id: "d", next: "u" }]),
      node("y", [{ id: "e", next: "x" }, { id: "f", next: "u" }]),
      node("t"), node("u"),
    ];
    for (let i = 0; i < 2; i++) {
      const { issues, depth } = analyzeTree(nodes, "root");
      assert.deepEqual(issues, []);
      assert.deepEqual(["root", "y", "x", "t", "u"].map((id) => depth.get(id)), [0, 1, 2, 3, 3]);
      nodes[0].options.reverse();
    }
  });

  it("separates 20px option markers even for a shared destination", () => {
    for (const count of [2, 3, 4]) {
      const xs = Array.from({ length: count }, (_, i) => optionAnchorX(100, 128, i, count));
      for (let i = 1; i < count; i++) assert.ok(xs[i] - xs[i - 1] > 20);
      assert.ok(xs[0] > 110 && xs[count - 1] < 218);
    }
  });

  it("keeps outcome labels stable when a new shortcut reaches the second outcome first", () => {
    const nodes = [node("r", [{ id: "1", next: "a" }, { id: "2", next: "b" }]), node("a"), node("b")];
    const before = numberOutcomes(nodes);
    nodes[0].options[0].nextNodeId = "b";
    nodes[0].options[1].nextNodeId = "a";
    assert.deepEqual(orderNodes(nodes, "r").map((n) => n.id), ["r", "b", "a"]);
    assert.deepEqual([...numberOutcomes(nodes)], [["a", 1], ["b", 2]]);
    assert.deepEqual(numberOutcomes(nodes), before);
  });

  it("reports no change for an identical draft", () => {
    assert.deepEqual(changedNodes(saved, saved), []);
  });

  it("detects a relinked option, an added option and a removed option on the edited node only", () => {
    const relinked = detail([node("r", [{ id: "o1", next: "b" }, { id: "o2", next: "b" }]), node("a"), node("b")]);
    assert.deepEqual(changedNodes(saved, relinked).map((n) => n.id), ["r"]);

    const added = detail([node("r", [{ id: "o1", next: "a" }, { id: "o2", next: "b" }, { id: "new-1", next: "a" }]), node("a"), node("b")]);
    assert.deepEqual(changedNodes(saved, added).map((n) => n.id), ["r"]);

    const removed = detail([node("r", [{ id: "o1", next: "a" }]), node("a"), node("b")]);
    assert.deepEqual(changedNodes(saved, removed).map((n) => n.id), ["r"]);
  });

  it("detects a text change", () => {
    const edited = detail([node("r", [{ id: "o1", next: "a", text: "New" }, { id: "o2", next: "b" }]), node("a"), node("b")]);
    assert.deepEqual(changedNodes(saved, edited).map((n) => n.id), ["r"]);
  });

  it("builds the PUT body: kept options keep their id, new ones have none", () => {
    const n = node("r", [{ id: "o1", next: "a" }, { id: "new-3", next: "b" }]);
    const body = toNodeRequest(n);
    assert.equal(body.situation, "Situation r");
    assert.deepEqual(body.options.map((o) => o.id), ["o1", undefined]);
    assert.deepEqual(body.options.map((o) => o.nextNodeId), ["a", "b"]);
    assert.equal(isNewOption("new-3"), true);
    assert.equal(isNewOption("o1"), false);
  });

  it("sends an ending node with no options", () => {
    assert.deepEqual(toNodeRequest(node("a")).options, []);
  });
});

it("derives terminal after an option edit without losing retained option ids or links", () => {
  const original = node("r", [{ id: "o1", next: "a" }, { id: "o2", next: "a" }]);
  const terminal = withDerivedTerminal({ ...original, options: [] });
  assert.equal(terminal.isTerminal, true);
  const decision = withDerivedTerminal({ ...terminal, options: original.options });
  assert.equal(decision.isTerminal, false);
  assert.deepEqual(toNodeRequest(decision).options.map(o => [o.id, o.nextNodeId]), [["o1", "a"], ["o2", "a"]]);
  assert.equal(original.isTerminal, false);
});

it("lets a saved decision recover after all local options are removed without enabling saved outcomes", () => {
  const original = node("r", [{ id: "o1", next: "a" }, { id: "o2", next: "a" }]);
  let draft = withDerivedTerminal({ ...original, options: [] });
  assert.equal(draft.isTerminal, true);
  assert.equal(canAddOptionsToDraft(draft, original), true);
  for (const option of original.options) {
    assert.equal(canAddOptionsToDraft(draft, original), true);
    draft = withDerivedTerminal({ ...draft, options: [...draft.options, option] });
  }
  assert.equal(draft.isTerminal, false);
  assert.deepEqual(toNodeRequest(draft).options, toNodeRequest(original).options);
  const savedOutcome = node("a");
  assert.equal(canAddOptionsToDraft(savedOutcome, savedOutcome), false);
  assert.equal(canAddOptionsToDraft(savedOutcome), false);
});

it("tracks and serializes Spec 024 isPivotal changes and clears isPivotal if a node becomes terminal", () => {
  const baseSaved = detail([
    { ...node("r", [{ id: "o1", next: "a" }, { id: "o2", next: "b" }]), isPivotal: false },
    node("a"),
    node("b"),
  ]);
  const toggled = detail([
    { ...node("r", [{ id: "o1", next: "a" }, { id: "o2", next: "b" }]), isPivotal: true },
    node("a"),
    node("b"),
  ]);
  assert.deepEqual(changedNodes(baseSaved, toggled).map((n) => n.id), ["r"]);
  assert.equal(toNodeRequest(toggled.nodes[0]).isPivotal, true);

  const terminalized = withDerivedTerminal({ ...toggled.nodes[0], options: [] });
  assert.equal(terminalized.isTerminal, true);
  assert.equal(terminalized.isPivotal, false);
  assert.equal(toNodeRequest(terminalized).isPivotal, false);
});

it("tracks & serializes Spec 025 dueAt and latePolicy changes and converts datetime-local <-> ISO-8601", () => {
  const baseCase = detail([node("r", [{ id: "o1", next: "a" }, { id: "o2", next: "a" }]), node("a")]);
  assert.equal(buildCaseScalarUpdate(baseCase, baseCase), null);

  const iso = datetimeLocalValueToIso("2026-12-25T23:59");
  assert.ok(typeof iso === "string" && iso !== "INVALID");
  assert.equal(isoToDatetimeLocalValue(iso), "2026-12-25T23:59");
  assert.equal(datetimeLocalValueToIso(""), null);
  assert.equal(datetimeLocalValueToIso("not-a-date"), "INVALID");

  const withDeadline: CaseDetail = {
    ...baseCase,
    dueAt: iso as string,
    latePolicy: "CLOSE_AFTER_DEADLINE",
  };
  assert.deepEqual(buildCaseScalarUpdate(baseCase, withDeadline), {
    dueAt: iso,
    latePolicy: "CLOSE_AFTER_DEADLINE",
  });

  const clearedDeadline: CaseDetail = {
    ...withDeadline,
    dueAt: null,
  };
  assert.deepEqual(buildCaseScalarUpdate(withDeadline, clearedDeadline), {
    dueAt: null,
  });
});

import { computeGovernanceActionVisibility } from "@/components/cases/CaseGovernanceBar.helpers";
import { resolveSourcesCardMode } from "./CaseReview.helpers";

describe("CaseGovernanceBar & SourcesCard honest RAG grounding (Wave 2B / PX-C)", () => {
  it("renders both Save Draft and Save & Mark Reviewed in DRAFT, and only attaches approveNeedsSave on REVIEWED && dirty", () => {
    const cleanDraft = computeGovernanceActionVisibility({
      status: "DRAFT",
      dirty: false,
      saving: false,
    });
    assert.equal(cleanDraft.showSaveDraft, true);
    assert.equal(cleanDraft.saveDraftDisabled, true);
    assert.equal(cleanDraft.showSaveAndReview, true);
    assert.equal(cleanDraft.showApproveNeedsSaveHint, false);

    const dirtyDraft = computeGovernanceActionVisibility({
      status: "DRAFT",
      dirty: true,
      saving: false,
    });
    assert.equal(dirtyDraft.saveDraftDisabled, false);
    assert.equal(dirtyDraft.showApproveNeedsSaveHint, false);

    const dirtyReviewed = computeGovernanceActionVisibility({
      status: "REVIEWED",
      dirty: true,
      saving: false,
    });
    assert.equal(dirtyReviewed.showApproveNeedsSaveHint, true);

    const cleanReviewed = computeGovernanceActionVisibility({
      status: "REVIEWED",
      dirty: false,
      saving: false,
    });
    assert.equal(cleanReviewed.showApproveNeedsSaveHint, false);
  });

  it("renders tracked sourceChunks when grounding.tracked is true and NEVER fabricates chunks when untracked", () => {
    const tracked = resolveSourcesCardMode({
      tracked: true,
      materialIds: ["mat-1"],
      sourceChunks: [
        {
          chunkId: "chk-9",
          materialId: "mat-1",
          fileName: "Risk_Framework.pdf",
          chunkIndex: 8,
          pageNumber: 14,
          chunkText: "Exact retrieved chunk text.",
        },
      ],
      model: "gemini-3.5-flash",
      generatedAt: "2026-12-07T10:00:00Z",
    });
    assert.equal(tracked.mode, "tracked");
    if (tracked.mode === "tracked") {
      assert.equal(tracked.sourceChunks.length, 1);
      assert.equal(tracked.sourceChunks[0].chunkIndex, 8);
    }

    if (tracked.mode !== "tracked") throw new Error("Expected tracked sources");
    const live = tracked.sourceChunks[0];
    const removed = { ...live, available: false, chunkId: "removed" };
    const redacted = { ...live, materialId: "", chunkId: "blank" };
    const snapshot = { tracked: true, materialIds: [], generatedAt: null, model: null };
    for (const sources of [[removed, redacted], [removed, live]]) {
      const result = resolveSourcesCardMode({ ...snapshot, sourceChunks: sources });
      assert.deepEqual(result, {
        mode: "tracked", removedCount: sources.includes(live) ? 1 : 2, sourceChunks: sources.includes(live) ? [live] : [],
      });
    }

    const untrackedFalse = resolveSourcesCardMode({
      tracked: false,
      materialIds: [],
      sourceChunks: [],
      model: null,
      generatedAt: null,
    });
    assert.equal(untrackedFalse.mode, "untracked");

    const untrackedUndefined = resolveSourcesCardMode(undefined);
    assert.equal(untrackedUndefined.mode, "untracked");
  });

  it("saves trimmed title and description on BRANCHING_STUDY, strips duplicate KẾT CỤC:/OUTCOME: prefix, and computes DecisionTreeCanvas fitScale", () => {
    const baseBranching: CaseDetail = {
      ...saved,
      title: "Original Branching Title",
      description: "Initial short summary",
    };
    const editedBranching: CaseDetail = {
      ...baseBranching,
      title: "  Updated Branching Title  ",
      description: "Updated short summary",
    };
    assert.deepEqual(buildCaseScalarUpdate(baseBranching, editedBranching), {
      title: "Updated Branching Title",
      description: "Updated short summary",
    });

    assert.equal(
      stripDuplicateOutcomePrefix("KẾT CỤC: Doanh nghiệp giữ vững uy tín."),
      "Doanh nghiệp giữ vững uy tín.",
    );
    assert.equal(
      stripDuplicateOutcomePrefix("OUTCOME: Market share recovers within 2 quarters."),
      "Market share recovers within 2 quarters.",
    );
    assert.equal(
      stripDuplicateOutcomePrefix("Doanh nghiệp giữ vững uy tín."),
      "Doanh nghiệp giữ vững uy tín.",
    );

    assert.equal(computeTreeFitScale(380, 760), 0.5);
    assert.equal(computeTreeFitScale(540, 444), 1);
  });
});

it("orders children by parent positions and clears the tallest measured card", () => {
  const nodes = [node("a", [{ id: "a1", next: "x" }]), node("b", [{ id: "b1", next: "y" }]), node("y"), node("x")];
  const rows = layoutDecisionRows(nodes, new Map([["a", 0], ["b", 0], ["x", 1], ["y", 1]]), id => id === "b" ? 175 : 80);
  assert.deepEqual(rows[1].nodes.map(n => n.id), ["x", "y"]);
  assert.ok(rows[1].top > rows[0].top + 175);
});

it("keeps seven overlapping routes on the same side in separate lanes", () => {
  const nodes = Array.from({ length: 7 }, (_, i) => node(String(i), [{ id: "edge" + i, next: "end" }]));
  nodes.push(node("end"));
  const depth = new Map(nodes.map((n, i) => [n.id, i * 2]));
  const { routes, count } = routeLongEdges(layoutDecisionRows(nodes, depth, () => 78));
  assert.equal(count, 7);
  assert.equal(new Set([...routes.values()].map(route => route.slot)).size, 7);
});
