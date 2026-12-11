import type { CaseDetail, CaseNode, LatePolicy } from "@/types";
import type { UpdateCaseNodeRequest, UpdateCaseRequest } from "@/services/caseService";

/** Local id prefix of an option added in the editor and not saved yet. */
export const NEW_OPTION_PREFIX = "new-";

export const MAX_OPTIONS = 4;

export function isNewOption(id: string): boolean {
  return id.startsWith(NEW_OPTION_PREFIX);
}

function sameNode(a: CaseNode, b: CaseNode): boolean {
  if (
    a.situation !== b.situation ||
    Boolean(a.isPivotal) !== Boolean(b.isPivotal) ||
    a.options.length !== b.options.length
  ) {
    return false;
  }
  return a.options.every((o, i) => {
    const p = b.options[i];
    return o.id === p.id && o.text === p.text && o.consequence === p.consequence && (o.nextNodeId ?? null) === (p.nextNodeId ?? null);
  });
}

/** Draft nodes that differ from the saved case (situation, isPivotal, options, next nodes), in the given order. */
export function changedNodes(saved: CaseDetail, draft: CaseDetail, order: CaseNode[] = draft.nodes): CaseNode[] {
  const before = new Map(saved.nodes.map((n) => [n.id, n]));
  return order.filter((n) => {
    const prev = before.get(n.id);
    return prev !== undefined && !sameNode(n, prev);
  });
}

/** Body of PUT /cases/:id/nodes/:nodeId (BE-017). New options are sent without an id. */
export function toNodeRequest(node: CaseNode): UpdateCaseNodeRequest {
  return {
    situation: node.situation,
    ...(node.isPivotal !== undefined ? { isPivotal: node.isTerminal ? false : Boolean(node.isPivotal) } : {}),
    options: node.options.map((o) => ({
      ...(isNewOption(o.id) ? {} : { id: o.id }),
      text: o.text,
      consequence: o.consequence,
      nextNodeId: o.nextNodeId ?? "",
    })),
  };
}

/** Recompute only an edited node; never normalize unrelated saved legacy nodes. */
export function withDerivedTerminal(node: CaseNode): CaseNode {
  const isTerminal = node.options.length === 0;
  return {
    ...node,
    isTerminal,
    ...(node.isPivotal !== undefined ? { isPivotal: isTerminal ? false : node.isPivotal } : {}),
  };
}

/** Preserve recovery of an unsaved decision without adding conversion of saved outcomes. */
export function canAddOptionsToDraft(node: CaseNode, savedNode?: CaseNode): boolean {
  return !node.isTerminal || savedNode?.isTerminal === false;
}

/** Formats an ISO-8601 timestamp into local `YYYY-MM-DDTHH:mm` for `<input type="datetime-local">`. */
export function isoToDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Converts a `<input type="datetime-local">` value into an ISO-8601 UTC string (`null` if cleared, `"INVALID"` if malformed). */
export function datetimeLocalValueToIso(localValue: string): string | null | "INVALID" {
  const trimmed = localValue.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "INVALID";
  return parsed.toISOString();
}

/**
 * Removes redundant leading "KẾT CỤC:" / "Kết cục N:" / "OUTCOME:" prefixes from terminal node display text
 * so UI summaries like `Kết cục 1: ...` never double up as `Kết cục 1: KẾT CỤC: ...`.
 */
export function stripDuplicateOutcomePrefix(text: string, isTerminal = true): string {
  if (!isTerminal || !text) return text;
  const cleaned = text.replace(/^\s*(?:kết\s*cục|ket\s*cuc|outcome)\s*(?:\d+\s*)?[:\-–—]\s*/iu, "");
  return cleaned.length > 0 ? cleaned : text;
}

/**
 * Builds the `PUT /cases/:id` scalar update payload (title, description, Review Study texts,
 * Branching `maxAttempts`, and `dueAt` / `latePolicy`), or `null` if unchanged.
 */
export function buildCaseScalarUpdate(saved: CaseDetail, draft: CaseDetail): UpdateCaseRequest | null {
  const body: UpdateCaseRequest = {};
  const draftTitle = draft.title.trim();
  if (draftTitle !== saved.title.trim()) body.title = draftTitle;
  if ((draft.description ?? "") !== (saved.description ?? "")) body.description = draft.description ?? "";

  const savedDue = saved.dueAt ?? null;
  const draftDue = draft.dueAt ?? null;
  if (draftDue !== savedDue) {
    body.dueAt = draftDue;
  }

  const savedPolicy: LatePolicy = saved.latePolicy ?? "ALLOW_LATE_WITH_TAG";
  const draftPolicy: LatePolicy = draft.latePolicy ?? "ALLOW_LATE_WITH_TAG";
  if (draftPolicy !== savedPolicy) {
    body.latePolicy = draftPolicy;
  }

  if (saved.learningMode === "REVIEW_STUDY") {
    if ((draft.contextText ?? "") !== (saved.contextText ?? "")) body.contextText = draft.contextText ?? "";
    if ((draft.problemText ?? "") !== (saved.problemText ?? "")) body.problemText = draft.problemText ?? "";
  } else if ((draft.maxAttempts ?? null) !== (saved.maxAttempts ?? null)) {
    body.maxAttempts = draft.maxAttempts ?? null;
  }

  return Object.keys(body).length > 0 ? body : null;
}
