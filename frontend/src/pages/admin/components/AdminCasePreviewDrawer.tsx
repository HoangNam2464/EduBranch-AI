import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ClipboardList, FileText, Flag, GitBranch, User } from "lucide-react";
import {
  Button,
  CaseStatusBadge,
  FOCUS_RING,
  LearningModeBadge,
  OptionCard,
  SlideOverDrawer,
  StatusPill,
  cleanOptionContent,
  cx,
  optionLetterAt,
  type CaseStatus as CaseBadgeStatus,
} from "@/components/ds";
import { ErrorState, SkeletonBlock, SkeletonLine, SkeletonRegion } from "@/components/feedback";
import { stripDuplicateOutcomePrefix } from "@/pages/cases/caseEdits";
import { DecisionTreeCanvas } from "@/pages/cases/CaseReviewParts";
import { orderNodes } from "@/pages/cases/CaseReviewParts.helpers";
import { analyzeTree } from "@/pages/cases/caseTree";
import { formatDay } from "@/pages/cases/caseUi";
import { buildPath, PATHS } from "@/routes/paths";
import { caseService } from "@/services/caseService";
import type { CaseDetail, CaseNode } from "@/types";

function errorCodeOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status;
}

export interface AdminCasePreviewDrawerProps {
  open: boolean;
  onClose: () => void;
  caseId: string | null;
  fallbackLecturerName?: string;
  hideRubricLink?: boolean;
}

export function AdminCasePreviewDrawer({
  open,
  onClose,
  caseId,
  fallbackLecturerName,
  hideRubricLink = false,
}: AdminCasePreviewDrawerProps) {
  const { t } = useTranslation();
  const [caseData, setCaseData] = useState<CaseDetail | null>(null);
  const [loading, setLoading] = useState(Boolean(open && caseId));
  const [errorCode, setErrorCode] = useState<number | undefined>(undefined);
  const [hasError, setHasError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const target = open ? caseId : null;
  const [previousTarget, setPreviousTarget] = useState(target);
  if (previousTarget !== target) {
    setPreviousTarget(target);
    setCaseData(null);
    setSelectedNodeId(null);
    setLoading(Boolean(target));
    setHasError(false);
    setErrorCode(undefined);
  }

  useEffect(() => {
    if (!open || !caseId) return;
    let cancelled = false;

    caseService
      .getCaseById(caseId)
      .then((detail) => {
        if (cancelled) return;
        setCaseData(detail);
        const ordered = orderNodes(detail.nodes, detail.rootNodeId);
        setSelectedNodeId(ordered[0]?.id ?? null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setCaseData(null);
        setHasError(true);
        setErrorCode(errorCodeOf(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, caseId, reloadTick]);

  const orderedNodes = useMemo(
    () => (caseData ? orderNodes(caseData.nodes, caseData.rootNodeId) : []),
    [caseData],
  );

  const treeAnalysis = useMemo(
    () => (caseData ? analyzeTree(caseData.nodes, caseData.rootNodeId) : null),
    [caseData],
  );

  const { pointNo, outcomeNo, nodeById } = useMemo(() => {
    const pMap = new Map<string, number>();
    const oMap = new Map<string, number>();
    const byId = new Map<string, CaseNode>();
    for (const n of orderedNodes) {
      byId.set(n.id, n);
      const target = n.isTerminal ? oMap : pMap;
      target.set(n.id, target.size + 1);
    }
    return { pointNo: pMap, outcomeNo: oMap, nodeById: byId };
  }, [orderedNodes]);

  const selectedNode = (selectedNodeId && nodeById.get(selectedNodeId)) || orderedNodes[0] || null;

  const nodeBadge = (n: CaseNode): string => {
    if (caseData?.rootNodeId && n.id === caseData.rootNodeId && !n.isTerminal) {
      return t("g3.editor.treeStart");
    }
    if (n.isTerminal) {
      return t("caseReview.branching.nodeOutcome", { n: outcomeNo.get(n.id) ?? 1 });
    }
    return t("caseReview.branching.nodeSituation", { n: pointNo.get(n.id) ?? 1 });
  };

  const lecturerDisplay = caseData?.lecturerName || fallbackLecturerName || "";
  const courseDisplay = caseData
    ? [caseData.courseCode, caseData.courseName].filter(Boolean).join(" · ")
    : "";

  let body: ReactNode;
  if (loading) {
    body = (
      <SkeletonRegion label={t("caseReview.load.loading")} className="flex flex-col gap-4">
        <SkeletonBlock height={76} className="w-full rounded-eb-lg bg-canvas" />
        <SkeletonBlock height={280} className="w-full rounded-eb-lg bg-canvas" />
        <SkeletonLine width="85%" />
        <SkeletonLine width="65%" size="sm" />
      </SkeletonRegion>
    );
  } else if (hasError) {
    const kind = errorCode === 404 ? "notFound" : errorCode === 403 ? "forbidden" : "error";
    body = (
      <ErrorState
        framed={false}
        title={t(`caseReview.load.${kind}Title`)}
        description={t(`caseReview.load.${kind}Description`)}
        errorCode={errorCode}
        onRetry={kind === "error" ? () => { setLoading(true); setHasError(false); setReloadTick((k) => k + 1); } : undefined}
      />
    );
  } else if (!caseData) {
    body = null;
  } else if (caseData.learningMode === "REVIEW_STUDY") {
    body = (
      <div className="flex flex-col gap-5">
        {/* Metadata card */}
        <div className="grid grid-cols-1 gap-3 rounded-eb-lg border border-line-soft bg-canvas p-4 sm:grid-cols-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11.5px] leading-4 text-ink-secondary">{t("g5.common.course")}</span>
            <span className="text-[13.5px] leading-5 font-medium text-ink">{courseDisplay || "—"}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11.5px] leading-4 text-ink-secondary">{t("shell.roles.lecturer")}</span>
            <span className="inline-flex items-center gap-1.5 text-[13.5px] leading-5 font-medium text-ink">
              <User aria-hidden="true" size={13} className="shrink-0 text-primary" />
              <span className="truncate">{lecturerDisplay || "—"}</span>
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11.5px] leading-4 text-ink-secondary">{t("g6.logs.columns.time")}</span>
            <span className="text-[13.5px] leading-5 font-medium tabular-nums text-ink">
              {formatDay(caseData.updatedAt) || "—"}
            </span>
          </div>
        </div>

        {caseData.description?.trim() && (
          <section className="flex flex-col gap-2 rounded-eb-xl border border-line-soft bg-surface p-5">
            <h3 className="text-[13px] leading-5 font-semibold tracking-[0.02em] text-ink-secondary uppercase">
              {t("caseReview.review.shortDesc")}
            </h3>
            <p className="max-w-[75ch] whitespace-pre-line text-[14.5px] leading-6 text-ink">
              {caseData.description}
            </p>
          </section>
        )}

        <section className="flex flex-col gap-2.5 rounded-eb-xl border border-line-soft bg-surface p-5">
          <h3 className="text-[14px] leading-5 font-semibold text-primary">
            {t("caseReview.review.context")}
          </h3>
          <div className="rounded-eb-lg bg-canvas px-4 py-3.5">
            <p className="max-w-[75ch] whitespace-pre-line text-[14.5px] leading-7 text-ink">
              {caseData.contextText?.trim() || "—"}
            </p>
          </div>
        </section>

        <section className="flex flex-col gap-2.5 rounded-eb-xl border border-line-soft bg-surface p-5">
          <h3 className="text-[14px] leading-5 font-semibold text-primary">
            {t("caseReview.review.problem")}
          </h3>
          <div className="rounded-eb-lg bg-canvas px-4 py-3.5">
            <p className="max-w-[75ch] whitespace-pre-line text-[14.5px] leading-7 text-ink">
              {caseData.problemText?.trim() || "—"}
            </p>
          </div>
        </section>
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col gap-5">
        {/* Metadata card */}
        <div className="grid grid-cols-2 gap-3 rounded-eb-lg border border-line-soft bg-canvas p-4 sm:grid-cols-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11.5px] leading-4 text-ink-secondary">{t("g5.common.course")}</span>
            <span className="truncate text-[13.5px] leading-5 font-medium text-ink" title={courseDisplay}>
              {courseDisplay || "—"}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11.5px] leading-4 text-ink-secondary">{t("shell.roles.lecturer")}</span>
            <span className="truncate text-[13.5px] leading-5 font-medium text-ink" title={lecturerDisplay}>
              {lecturerDisplay || "—"}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11.5px] leading-4 text-ink-secondary">
              {t("caseReview.review.structureLabel").replace(/:$/, "")}
            </span>
            <span className="text-[13.5px] leading-5 font-semibold tabular-nums text-ink">
              {t("g3.list.nodes", { count: orderedNodes.length })}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11.5px] leading-4 text-ink-secondary">{t("g6.logs.columns.time")}</span>
            <span className="text-[13.5px] leading-5 font-medium tabular-nums text-ink">
              {formatDay(caseData.updatedAt) || "—"}
            </span>
          </div>
        </div>

        {caseData.description?.trim() && (
          <p className="rounded-eb-lg bg-canvas px-4 py-3 text-[13.5px] leading-6 text-ink-secondary">
            {caseData.description}
          </p>
        )}

        {/* Read-only Decision Tree Canvas + Node Inspector */}
        {orderedNodes.length === 0 ? (
          <p className="rounded-eb-lg bg-canvas p-6 text-center text-[14px] text-ink-secondary">
            {t("g3.editor.treeEmpty")}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
            <section className="flex flex-col gap-3 rounded-eb-xl border border-line-soft bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] leading-5 font-semibold text-ink">
                  {t("g3.editor.tree")}
                </h3>
                <span className="text-[12px] leading-4 text-ink-secondary">
                  {t("g3.list.nodes", { count: orderedNodes.length })}
                </span>
              </div>

              <DecisionTreeCanvas
                order={orderedNodes}
                rootId={caseData.rootNodeId}
                depth={treeAnalysis?.depth ?? new Map()}
                selectedId={selectedNode?.id}
                onSelect={(nodeId) => setSelectedNodeId(nodeId)}
                badge={nodeBadge}
                nodeLabel={(n) => `${nodeBadge(n)}: ${stripDuplicateOutcomePrefix(n.situation, n.isTerminal)}`}
                optionLetter={(idx) => optionLetterAt(idx) ?? "A"}
                ariaLabel={t("g3.editor.tree")}
              />
            </section>

            {/* Read-only Node & Consequence Inspector */}
            {selectedNode && (
              <section className="flex flex-col gap-4 rounded-eb-xl border border-line-soft bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-eb-sm bg-selected px-2.5 py-0.5 text-[12.5px] leading-5 font-semibold text-link">
                      {selectedNode.isTerminal ? (
                        <Flag aria-hidden="true" size={13} />
                      ) : (
                        <GitBranch aria-hidden="true" size={13} />
                      )}
                      <span>{nodeBadge(selectedNode)}</span>
                    </span>
                    {selectedNode.isPivotal && !selectedNode.isTerminal && (
                      <StatusPill tone="info" size="xs">
                        {t("caseReview.branching.pivotalBadge")}
                      </StatusPill>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[12px] leading-4 font-semibold text-ink-secondary">
                    {t("g3.editor.situationContent")}
                  </span>
                  <div className="rounded-eb-lg bg-canvas px-4 py-3.5 text-[14px] leading-6 whitespace-pre-line text-ink">
                    {stripDuplicateOutcomePrefix(selectedNode.situation, selectedNode.isTerminal) || "—"}
                  </div>
                </div>

                {selectedNode.isTerminal ? (
                  <p className="rounded-eb-lg border border-line-soft bg-canvas/70 px-3.5 py-2.5 text-[13px] leading-5 text-ink-secondary">
                    {t("g3.editor.terminalNode")}
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    <span className="text-[12.5px] leading-4 font-semibold text-ink-secondary">
                      {t("g3.editor.options", { count: selectedNode.options.length })}
                    </span>
                    <div className="flex flex-col gap-3">
                      {selectedNode.options.map((opt) => {
                        const letter = opt.optionIndex == null ? null : optionLetterAt(opt.optionIndex);
                        const targetNode = opt.nextNodeId ? nodeById.get(opt.nextNodeId) : undefined;
                        return (
                          <div
                            key={opt.id}
                            className="flex flex-col gap-2 rounded-eb-lg border border-line-soft bg-canvas/60 p-3.5"
                          >
                            {letter ? (
                              <OptionCard optionKey={letter} interactive={false} size="sm">
                                {cleanOptionContent(opt.text, letter)}
                              </OptionCard>
                            ) : (
                              <p className="rounded-eb-md bg-surface px-3 py-2 text-[13px] leading-5 whitespace-pre-wrap text-ink">
                                {opt.text}
                              </p>
                            )}

                            {opt.consequence && (
                              <div className="rounded-eb-md bg-surface px-3 py-2 text-[13px] leading-5 text-ink">
                                <span className="font-semibold text-ink-secondary">
                                  {t("caseReview.branching.consequence")}:{" "}
                                </span>
                                <span className="whitespace-pre-line">{opt.consequence}</span>
                              </div>
                            )}

                            {targetNode && (
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => setSelectedNodeId(targetNode.id)}
                                  className={cx(
                                    "inline-flex cursor-pointer items-center gap-1 rounded-eb-sm px-2 py-0.5 text-[12px] leading-4 font-medium text-link hover:bg-selected/70",
                                    FOCUS_RING,
                                  )}
                                >
                                  <span>{t("g3.editor.nextNode")}:</span>
                                  <span className="font-semibold">{nodeBadge(targetNode)}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <SlideOverDrawer
      open={open && Boolean(caseId)}
      onClose={onClose}
      title={caseData?.title ?? t("g4.queue.columns.case")}
      subtitle={courseDisplay || undefined}
      headerBadges={
        caseData ? (
          <>
            <LearningModeBadge mode={caseData.learningMode === "REVIEW_STUDY" ? "review" : "branching"}>
              {caseData.learningMode === "REVIEW_STUDY" ? (
                <span className="inline-flex items-center gap-1">
                  <FileText aria-hidden="true" size={12} />
                  {t("g6.cases.card.reviewMode")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <GitBranch aria-hidden="true" size={12} />
                  {t("g6.cases.card.branchingMode")}
                </span>
              )}
            </LearningModeBadge>
            <CaseStatusBadge status={caseData.status.toLowerCase() as CaseBadgeStatus}>
              {t(`g3.status.${caseData.status}`)}
            </CaseStatusBadge>
            {caseData.version !== undefined && caseData.version > 1 && (
              <StatusPill tone="neutral" size="xs">
                {t("g3.list.versionBadge", { version: caseData.version })}
              </StatusPill>
            )}
          </>
        ) : undefined
      }
      expandable
      defaultExpanded
      expandLabel={t("g2.materials.expand")}
      collapseLabel={t("g2.materials.collapse")}
      closeLabel={t("g2.common.close")}
      widthClassName="w-full max-w-[760px]"
      expandedWidthClassName="w-full max-w-[1060px]"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!hideRubricLink && caseId ? (
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={ClipboardList}
              to={buildPath(PATHS.ADMIN.CASE_RUBRIC, { caseId })}
              onClick={onClose}
            >
              {t("caseReview.openRubric")}
            </Button>
          ) : (
            <span />
          )}
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t("g2.common.close")}
          </Button>
        </div>
      }
    >
      {body}
    </SlideOverDrawer>
  );
}
