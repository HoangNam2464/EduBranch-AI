/**
 * Building blocks of the case editor (Figma page EduBranch AI – Screens · 03.4 / 03.5), measured on the frames:
 *  - Card: bg/surface, radius 18, padding 20; title Eduva/H3 (Roboto Regular 16/24, text/primary).
 *  - Row list ("Resource file"): rows 36 high, padding 8 0, gap 8, 1px bottom border/default,
 *    16px icon + Eduva/Body 14/20; rows are 8 apart.
 *  - Decision tree canvas (03.4 "Canvas"): bg/canvas 438 wide, radius 8; 128-wide node cards,
 *    1.5px curved edges with 20px A/B labels.
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { Flag, Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { optionAnchorX } from "./caseTree";
import type { CaseNode } from "@/types";
import { cx, FOCUS_RING } from "@/components/ds";
import { stripDuplicateOutcomePrefix } from "@/pages/cases/caseEdits";

// ── Card ────────────────────────────────────────────────────────────────────

export function EditorCard({ className, children, labelledBy }: { className?: string; children: ReactNode; labelledBy?: string }) {
  return (
    <section aria-labelledby={labelledBy} className={cx("flex flex-col rounded-eb-xl bg-surface p-5 shadow-eb-card", className)}>
      {children}
    </section>
  );
}

/** Card title. */
export const CARD_TITLE = "text-[16px] leading-6 font-semibold text-ink";
/** Field label. */
export const FIELD_LABEL = "text-[12px] leading-4 font-medium text-ink";
/** Helper text (text/secondary). */
export const CAPTION = "text-[12px] leading-4 font-normal text-ink-secondary";

/** "Field box": 1px border/strong inside, radius 8, padding 12, Eduva/Body. Stroke is part of the layout box. */
export const FIELD_BOX =
  "w-full rounded-eb-md border border-line-strong bg-surface p-3 text-[14px] leading-5 font-normal text-ink outline-none " +
  "focus-visible:border-focus focus-visible:shadow-eb-focus disabled:cursor-not-allowed disabled:text-ink-secondary read-only:cursor-default";
/** "Course description editor": 1px border/strong, radius 8, padding 12/16 measured from the outer edge. */
export const EDITOR_BOX =
  "w-full resize-y rounded-eb-md border border-line-strong bg-surface px-[15px] py-[11px] text-[14px] leading-5 font-normal text-ink outline-none field-sizing-content " +
  "focus-visible:border-focus focus-visible:shadow-eb-focus disabled:cursor-not-allowed disabled:resize-none disabled:text-ink-secondary read-only:resize-none";

// ── Row list ────────────────────────────────────────────────────────────────

export function RowList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul aria-label={label} className="flex flex-col gap-2">
      {children}
    </ul>
  );
}

export function Row({ icon, children, className }: { icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <li className={cx("flex min-h-9 items-center gap-2 border-b border-line-soft py-2 text-[14px] leading-5 font-normal", className)}>
      {icon}
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  );
}

// ── Tree order / numbering ──────────────────────────────────────────────────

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

// ── Decision tree canvas ────────────────────────────────────────────────────

const CANVAS_WIDTH = 438;
const NODE_WIDTH = 128;
const EDGE_PAD = 8;
const MAX_SPACING = 230;
const MIN_SPACING = NODE_WIDTH + 8;
const DEFAULT_NODE_HEIGHT = 78;

function rowTop(depth: number): number {
  return depth === 0 ? 16 : 150 + (depth - 1) * 140;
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

export interface TreeCanvasProps {
  /** Nodes in display order (see orderNodes). */
  order: CaseNode[];
  rootId?: string;
  /** Depth of every node reachable from the root (analyzeTree). */
  depth: Map<string, number>;
  selectedId?: string;
  /** Option of the selected node whose edge is highlighted. */
  activeOptionId?: string;
  onSelect: (nodeId: string) => void;
  /** Badge text of a node ("Bắt đầu", "Điểm 2", "Kết cục"). */
  badge: (node: CaseNode) => string;
  /** Accessible name of a node button. */
  nodeLabel: (node: CaseNode) => string;
  /** Letter of the n-th option (A, B, …). */
  optionLetter: (index: number) => string;
  ariaLabel: string;
}

export function DecisionTreeCanvas({
  order,
  rootId,
  depth,
  selectedId,
  activeOptionId,
  onSelect,
  badge,
  nodeLabel,
  optionLetter,
  ariaLabel,
}: TreeCanvasProps) {
  const { t } = useTranslation();
  const byId = new Map(order.map((node) => [node.id, node]));
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [availableWidth, setAvailableWidth] = useState<number>(CANVAS_WIDTH);
  const [zoomMode, setZoomMode] = useState<"fit" | "manual">("fit");
  const [manualScale, setManualScale] = useState<number>(1);
  const [isDragging, setIsDragging] = useState(false);

  // Edges start at the real bottom of each card (1 or 2 text lines, 1px or 2px border).
  useLayoutEffect(() => {
    const next: Record<string, number> = {};
    refs.current.forEach((el, id) => (next[id] = el.offsetHeight));
    setHeights((prev) => (Object.keys(next).every((k) => prev[k] === next[k]) && Object.keys(prev).length === Object.keys(next).length ? prev : next));
  });

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const inner = Math.max(0, el.clientWidth - 16);
      if (inner > 0) setAvailableWidth(inner);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Rows by depth; nodes the root does not reach go to one extra row below.
  const maxDepth = Math.max(-1, ...[...depth.values()]);
  const rows = new Map<number, CaseNode[]>();
  for (const node of order) {
    const d = depth.get(node.id) ?? maxDepth + 1;
    rows.set(d, [...(rows.get(d) ?? []), node]);
  }
  const widest = Math.max(1, ...[...rows.values()].map((r) => r.length));
  const spacingFor = (n: number) => (n > 1 ? Math.min(MAX_SPACING, (CANVAS_WIDTH - 2 * EDGE_PAD - NODE_WIDTH) / (n - 1)) : 0);
  const contentWidth =
    widest > 1 && spacingFor(widest) < MIN_SPACING ? 2 * EDGE_PAD + NODE_WIDTH + (widest - 1) * MIN_SPACING : CANVAS_WIDTH;

  const pos = new Map<string, { left: number; top: number }>();
  rows.forEach((nodes, d) => {
    const n = nodes.length;
    const s = Math.max(spacingFor(n), contentWidth > CANVAS_WIDTH ? MIN_SPACING : 0);
    nodes.forEach((node, i) => {
      const center = contentWidth / 2 + (i - (n - 1) / 2) * s;
      pos.set(node.id, { left: Math.round(center - NODE_WIDTH / 2), top: rowTop(d) });
    });
  });
  const heightOf = (id: string) => heights[id] ?? DEFAULT_NODE_HEIGHT;
  const bottom = Math.max(0, ...order.map((n) => (pos.get(n.id)?.top ?? 0) + heightOf(n.id)));
  const canvasHeight = Math.max(420, bottom + 52);

  const fitScale = computeTreeFitScale(availableWidth, contentWidth);
  const effectiveScale = zoomMode === "fit" ? fitScale : manualScale;
  const scaledWidth = Math.max(1, Math.floor(contentWidth * effectiveScale));
  const scaledHeight = Math.max(1, Math.ceil(canvasHeight * effectiveScale));
  const canPan = scaledWidth > availableWidth + 2;

  const edges: Array<{ key: string; d: string; mx: number; my: number; letter: string; active: boolean }> = [];
  for (const node of order) {
    const from = pos.get(node.id);
    if (!from) continue;
    node.options.forEach((option, index) => {
      const to = option.nextNodeId ? pos.get(option.nextNodeId) : undefined;
      if (!to) return;
      const x1 = optionAnchorX(from.left, NODE_WIDTH, index, node.options.length);
      const y1 = from.top + heightOf(node.id);
      const x2 = to.left + NODE_WIDTH / 2;
      const y2 = to.top;
      const labelY = y1 + Math.min(20, Math.max(12, (y2 - y1) / 2));
      const ym = (labelY + y2) / 2;
      edges.push({
        key: option.id,
        d: `M ${x1} ${y1} V ${labelY} C ${x1} ${ym}, ${x2} ${ym}, ${x2} ${y2}`,
        mx: x1,
        my: labelY,
        letter: optionLetter(index),
        active: node.id === selectedId && option.id === activeOptionId,
      });
    });
  }
  // Highlighted edge drawn last so it sits above the others.
  edges.sort((a, b) => Number(a.active) - Number(b.active));

  // Very wide trees still overflow at the minimum scale. Keep the start
  // node visible on fit and preserve the point under the viewport centre on zoom.
  const zoomAnchor = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    if (zoomMode === "fit") {
      el.scrollLeft = (scaledWidth - availableWidth) / 2;
    } else if (zoomAnchor.current !== null) {
      el.scrollLeft = zoomAnchor.current * effectiveScale - availableWidth / 2;
    }
    zoomAnchor.current = null;
  }, [zoomMode, scaledWidth, effectiveScale, availableWidth, rootId]);

  const adjustZoom = (delta: number) => {
    const next = Math.max(0.4, Math.min(1.6, Math.round((effectiveScale + delta) * 100) / 100));
    const el = viewportRef.current;
    if (el) zoomAnchor.current = (el.scrollLeft + Math.min(scaledWidth, availableWidth) / 2) / effectiveScale;
    setZoomMode("manual");
    setManualScale(next);
  };

  const resetFit = () => {
    setZoomMode("fit");
    setManualScale(fitScale);
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ left: (scaledWidth - availableWidth) / 2, top: 0 });
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canPan || event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("button")) return;
    const el = viewportRef.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
    setIsDragging(true);
    try {
      el.setPointerCapture(event.pointerId);
    } catch {
      // ignore synthetic pointer events without capture
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    const el = viewportRef.current;
    if (!state?.active || !el) return;
    el.scrollLeft = state.scrollLeft - (event.clientX - state.startX);
    el.scrollTop = state.scrollTop - (event.clientY - state.startY);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state) return;
    dragRef.current = null;
    setIsDragging(false);
    try {
      viewportRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
  };

  const zoomBtnClass = cx(
    "inline-flex size-7 cursor-pointer items-center justify-center rounded-eb-sm border border-line bg-surface text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-45",
    FOCUS_RING,
  );

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-2">
      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          onClick={() => adjustZoom(-0.15)}
          disabled={effectiveScale <= 0.41}
          lang="en"
          aria-label="Zoom out"
          className={zoomBtnClass}
        >
          <ZoomOut size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={resetFit}
          aria-pressed={zoomMode === "fit"}
          lang="en"
          aria-label={`Fit (${Math.round(effectiveScale * 100)}%)`}
          className={cx(
            "inline-flex h-7 cursor-pointer items-center gap-1 rounded-eb-sm border px-2 text-[11.5px] leading-4 font-medium whitespace-nowrap tabular-nums transition-colors",
            zoomMode === "fit"
              ? "border-primary/40 bg-selected text-primary"
              : "border-line bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink",
            FOCUS_RING,
          )}
        >
          <Maximize2 size={12} aria-hidden="true" />
          <span>{`${Math.round(effectiveScale * 100)}%`}</span>
        </button>
        <button
          type="button"
          onClick={() => adjustZoom(0.15)}
          disabled={effectiveScale >= 1.59}
          lang="en"
          aria-label="Zoom in"
          className={zoomBtnClass}
        >
          <ZoomIn size={14} aria-hidden="true" />
        </button>
      </div>

      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={cx(
          "max-w-full overflow-auto rounded-eb-md bg-canvas p-2",
          canPan && (isDragging ? "cursor-grabbing select-none" : "cursor-grab"),
          FOCUS_RING,
        )}
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
      >
        <div
          className="mx-auto overflow-hidden"
          style={{ width: scaledWidth, height: scaledHeight }}
        >
          <div
            className="relative origin-top-left"
            style={{
              width: contentWidth,
              height: canvasHeight,
              transform: effectiveScale === 1 ? undefined : `scale(${effectiveScale})`,
            }}
          >
            <svg aria-hidden="true" width={contentWidth} height={canvasHeight} className="absolute inset-0" fill="none">
              {edges.map((e) => (
                <path key={e.key} d={e.d} strokeWidth={1.5} className={e.active ? "stroke-primary" : "stroke-primary-disabled"} />
              ))}
            </svg>
            {edges.map((e) => (
              <span
                key={`label-${e.key}`}
                aria-hidden="true"
                style={{ left: Math.round(e.mx - 10), top: Math.round(e.my - 10) }}
                className="absolute flex size-5 items-center justify-center rounded-full border border-line-soft bg-surface text-[12px] leading-4 font-medium text-ink-secondary"
              >
                {e.letter}
              </span>
            ))}
            {order.map((node) => {
              const p = pos.get(node.id)!;
              const selected = node.id === selectedId;
              const paths = node.options.map((option, index) => {
                const target = option.nextNodeId ? byId.get(option.nextNodeId) : undefined;
                if (!target) return "";
                return t("caseReview.branching.optionSummary", {
                  n: optionLetter(index),
                  text: option.text,
                  target: target.isTerminal ? nodeLabel(target) : badge(target),
                });
              }).filter(Boolean);
              const isRoot = node.id === rootId;
              const displaySituation = stripDuplicateOutcomePrefix(node.situation, node.isTerminal);
              return (
                <button
                  key={node.id}
                  ref={(el) => {
                    if (el) refs.current.set(node.id, el);
                    else refs.current.delete(node.id);
                  }}
                  type="button"
                  onClick={() => onSelect(node.id)}
                  aria-pressed={selected}
                  aria-label={nodeLabel(node)}
                  aria-description={paths.length ? paths.join(". ") : undefined}
                  title={displaySituation}
                  style={{ left: p.left, top: p.top, width: NODE_WIDTH }}
                  className={cx(
                    "absolute flex cursor-pointer flex-col items-start gap-1 rounded-eb-md bg-surface p-2.5 text-left",
                    selected ? "border-2 border-primary" : cx("border hover:border-primary", node.isTerminal ? "border-line-strong" : "border-line-soft"),
                    FOCUS_RING,
                  )}
                >
                  <span
                    className={cx(
                      "inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[12px] leading-4 font-medium",
                      isRoot ? "bg-selected text-link" : "bg-canvas text-ink-secondary",
                    )}
                  >
                    {node.isTerminal && <Flag aria-hidden="true" size={11} absoluteStrokeWidth strokeWidth={1.943} />}
                    {badge(node)}
                  </span>
                  <span className="line-clamp-2 w-full text-[12px] leading-4 font-normal text-ink">{displaySituation}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
