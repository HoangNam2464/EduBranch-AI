/**
 * CaseReviewPage — Giảng viên · Trình chỉnh sửa Case Study
 * Figma page EduBranch AI – Screens (section 03):
 *  - 03.4 Branching Study editor: left column (Tình huống · Nội dung tình huống chi tiết ·
 *    Các phương án lựa chọn), right column 478 (Cây quyết định · Kiểm tra cây · Đoạn nguồn được trích),
 *    columns 20 apart, then the action bar (03.6) and the publish dialog (03.7).
 *  - 03.5 Review Study editor: Nội dung Review Study · Bối cảnh & số liệu · Vấn đề cần phân tích |
 *    Thông tin case · Sinh viên sẽ nộp · Đoạn nguồn được trích.
 * The case title is shown in the shell header (useShellTitle).
 * Route: /lecturer/cases/:caseId/review
 *
 * Data: GET /cases/:id (lecturer projection with nodes + options). PUT /cases/:id saves the case
 * title/description; PUT /cases/:id/nodes/:nodeId (BE-017, FE-009/FE-010) saves each changed node —
 * situation, options (add / remove / text / consequence) and the next node of each option — and the
 * backend rejects loops, orphan nodes and option counts outside 2–4 (FND §5). The case status does
 * not change on save (PO 2026-11-19). Creating new nodes has no API yet (PO 2026-11-19: relink to
 * existing nodes only). Fields the backend cannot store keep their Figma slot, read-only, with a hint.
 */
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import {
  ChartColumn,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  ClipboardList,
  GitFork,
  Link2,
  MessageSquare,
  Plus,
  Trash2,
} from "lucide-react";
import { caseService } from "@/services/caseService";
import { courseService } from "@/services/courseService";
import { materialService } from "@/services/materialService";
import type {
  CaseDetail,
  CaseGrounding,
  CaseGroundingChunk,
  CaseNode,
  CaseOption,
  CaseStatus,
  CaseVersionSummary,
  LatePolicy,
  TeachingMaterial,
} from "@/types";
import { CaseGovernanceBar, type PublishSummary, type RequestError } from "@/components/cases/CaseGovernanceBar";
import {
  Button,
  Dialog,
  NoticeBanner,
  SlideOverDrawer,
  Toast,
  ToastRegion,
  cleanOptionContent,
  cx,
  FOCUS_RING,
  optionLetterAt,
  type NoticeTone,
  type ToastType,
} from "@/components/ds";
import { ErrorState, SkeletonBlock, SkeletonLine, SkeletonRegion } from "@/components/feedback";
import { RagSourceDrawer } from "@/pages/materials/components/RagSourceDrawer";
import { RubricWorkspace } from "@/pages/rubric/RubricWorkspace";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import { useShellHeader, useShellTitle } from "@/layouts/shell/ShellTitleContext";
import { analyzeTree } from "@/pages/cases/caseTree";
import { isEditable } from "@/pages/cases/caseUi";
import {
  buildCaseScalarUpdate,
  canAddOptionsToDraft,
  changedNodes,
  datetimeLocalValueToIso,
  isoToDatetimeLocalValue,
  MAX_OPTIONS,
  NEW_OPTION_PREFIX,
  stripDuplicateOutcomePrefix,
  toNodeRequest,
  withDerivedTerminal,
} from "@/pages/cases/caseEdits";
import {
  CAPTION,
  CARD_TITLE,
  DecisionTreeCanvas,
  EDITOR_BOX,
  EditorCard,
  FIELD_BOX,
  FIELD_LABEL,
  Row,
  RowList,
  orderNodes,
} from "@/pages/cases/CaseReviewParts";

/** VARCHAR(500) of cases.title. */
const TITLE_MAX = 500;

type LoadState = { status: "loading" } | { status: "error"; code?: number | string; at: Date } | { status: "ready" };

interface ToastState {
  type: ToastType;
  title: string;
  message?: ReactNode;
}

type InvalidField =
  | { kind: "titleRequired" }
  | { kind: "dueAtInvalid" }
  | { kind: "maxAttemptsInvalid" }
  | { kind: "situationRequired"; nodeId: string }
  | { kind: "optionRequired"; nodeId: string; optionId: string }
  | { kind: "nextRequired"; nodeId: string; optionId: string };

function httpStatus(error: unknown): number | string | undefined {
  if (isAxiosError(error)) return error.response?.status ?? error.code;
  return undefined;
}

/** Message the backend put in the error body (Nest: { message }), if any. */
function backendMessage(error: unknown): string | undefined {
  if (!isAxiosError(error)) return undefined;
  const message = (error.response?.data as { message?: unknown } | undefined)?.message;
  if (typeof message === "string" && message.trim()) return message;
  if (Array.isArray(message) && message.length > 0) return message.join(", ");
  return undefined;
}

/** HTTP status → translated summary key; the backend text is kept only as secondary detail. */
function errorKind(error: unknown): "invalid" | "forbidden" | "notFound" | "conflict" | "network" | "generic" {
  if (!isAxiosError(error)) return "generic";
  if (!error.response) return "network";
  switch (error.response.status) {
    case 400:
      return "invalid";
    case 403:
      return "forbidden";
    case 404:
      return "notFound";
    case 409:
      return "conflict";
    default:
      return "generic";
  }
}

/** First field PUT /cases/:id would otherwise skip or null out. */
function findInvalid(
  c: CaseDetail,
  order: CaseNode[],
  changedIds: Set<string>,
  dueAtInvalid: boolean,
): InvalidField | null {
  if (!c.title.trim()) return { kind: "titleRequired" };
  if (dueAtInvalid) return { kind: "dueAtInvalid" };
  if (c.learningMode !== "BRANCHING_STUDY") return null;
  if (
    c.maxAttempts !== undefined &&
    c.maxAttempts !== null &&
    (!Number.isInteger(c.maxAttempts) || c.maxAttempts < 1)
  ) {
    return { kind: "maxAttemptsInvalid" };
  }
  for (const n of order) {
    if (!n.situation.trim()) return { kind: "situationRequired", nodeId: n.id };
    const bad = n.options.find((o) => !o.text.trim() || !o.consequence.trim());
    if (bad) return { kind: "optionRequired", nodeId: n.id, optionId: bad.id };
    // FND §5: an option leads to a node. Checked only on nodes being saved, so an older tree
    // with an option that has no next node still lets the lecturer save other nodes (the backend
    // applies the per-node rules to the saved node only, too).
    const noNext = changedIds.has(n.id) ? n.options.find((o) => !o.nextNodeId) : undefined;
    if (noNext) return { kind: "nextRequired", nodeId: n.id, optionId: noNext.id };
  }
  return null;
}

export type SourcesCardResolution =
  | { mode: "tracked"; sourceChunks: CaseGroundingChunk[] }
  | { mode: "untracked" };

/**
 * Resolves RAG grounding display mode for `SourcesCard`:
 * - Tracked AI case (`grounding.tracked && sourceChunks.length > 0`) -> render exact cited chunks
 * - Manual or legacy untracked case -> NEVER fabricate chunk citations; list course materials only
 */
export function resolveSourcesCardMode(grounding?: CaseGrounding | null): SourcesCardResolution {
  if (grounding?.tracked && Array.isArray(grounding.sourceChunks) && grounding.sourceChunks.length > 0) {
    return { mode: "tracked", sourceChunks: grounding.sourceChunks };
  }
  return { mode: "untracked" };
}

export function CaseReviewPage() {
  const { caseId } = useParams<{ caseId: string }>();
  const { t } = useTranslation();
  if (!caseId) {
    return <ErrorState title={t("caseReview.load.notFoundTitle")} description={t("caseReview.load.notFoundDescription")} errorCode={404} />;
  }
  // The route element stays mounted when :caseId changes; a new key drops every state of the previous case.
  return <CaseEditor key={caseId} caseId={caseId} />;
}

function CaseEditor({ caseId }: { caseId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const uid = useId();

  const [reloadTick, setReloadTick] = useState(0);
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  /** Last state confirmed by the backend. */
  const [saved, setSaved] = useState<CaseDetail | null>(null);
  /** Editor copy of `saved`. */
  const [draft, setDraft] = useState<CaseDetail | null>(null);
  const [versions, setVersions] = useState<CaseVersionSummary[]>([]);
  const [dueAtInput, setDueAtInput] = useState("");
  const [dueAtInvalid, setDueAtInvalid] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [expandedOptionId, setExpandedOptionId] = useState<string | null>(null);
  const [course, setCourse] = useState<{ id: string; name: string; code?: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [pendingVersionTargetId, setPendingVersionTargetId] = useState<string | null>(null);
  const [rubricDrawerOpen, setRubricDrawerOpen] = useState(false);
  const [inspectMaterialId, setInspectMaterialId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const mounted = useRef(true);
  /** Counter for local ids of options added and not saved yet. */
  const newOptionSeq = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useShellTitle(saved?.title ?? null);

  const courseCasesPath = saved
    ? withQuery(buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId: saved.courseId }), { tab: "cases" })
    : null;
  const headerCourseName = (course && course.id === saved?.courseId ? course.name : undefined) ?? saved?.courseName;
  const headerCourseCode = (course && course.id === saved?.courseId ? course.code : undefined) ?? saved?.courseCode;
  const courseCrumbLabel = headerCourseName
    ? `${headerCourseCode ? `${headerCourseCode} · ` : ""}${headerCourseName}`
    : t("shell.titles.cases");

  useShellHeader(
    saved && courseCasesPath
      ? {
          back: { to: courseCasesPath, label: t("shell.back") },
          crumbs: [
            { label: courseCrumbLabel, to: courseCasesPath },
            { label: t("shell.titles.caseEditor") },
          ],
        }
      : null,
  );

  // ── Load the case (GET /cases/:id) ──
  useEffect(() => {
    let alive = true;
    caseService.getCaseById(caseId).then(
      (detail) => {
        if (!alive) return;
        const first = orderNodes(detail.nodes, detail.rootNodeId)[0];
        setSaved(detail);
        setDraft(detail);
        setDueAtInput(isoToDatetimeLocalValue(detail.dueAt));
        setDueAtInvalid(false);
        setSelectedNodeId(first?.id ?? null);
        setExpandedOptionId(first?.options[0]?.id ?? null);
        setLoad({ status: "ready" });
      },
      (error: unknown) => alive && setLoad({ status: "error", code: httpStatus(error), at: new Date() }),
    );
    return () => {
      alive = false;
    };
  }, [caseId, reloadTick]);

  // Course name / code for 03.5 info card and the 03.7 dialog ("—" / omitted when it cannot be read).
  const courseId = saved?.courseId;
  useEffect(() => {
    if (!courseId) return;
    let alive = true;
    courseService.getCourseById(courseId).then(
      (c) => alive && setCourse({ id: c.id, name: c.name, code: c.courseCode }),
      () => alive && setCourse(null),
    );
    return () => {
      alive = false;
    };
  }, [courseId]);

  // Load lineage version history for version switcher & student-activity badges.
  const savedStatus = saved?.status;
  useEffect(() => {
    if (!savedStatus) return;
    let alive = true;
    caseService.getCaseVersions(caseId).then(
      (list) => alive && setVersions(list),
      () => alive && setVersions([]),
    );
    return () => {
      alive = false;
    };
  }, [caseId, reloadTick, savedStatus]);

  // Success toasts close by themselves; error toasts stay until closed.
  useEffect(() => {
    if (toast?.type !== "success") return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const describeError = useCallback(
    (error: unknown): RequestError => ({ summary: t(`caseReview.errors.${errorKind(error)}`), detail: backendMessage(error) }),
    [t],
  );
  const showError = useCallback((title: string, error: RequestError) => setToast({ type: "error", title, message: <ErrorMessage error={error} /> }), []);

  if (load.status === "loading") return <EditorSkeleton label={t("caseReview.load.loading")} />;

  if (load.status === "error" || !draft || !saved) {
    const code = load.status === "error" ? load.code : undefined;
    const kind = code === 404 ? "notFound" : code === 403 ? "forbidden" : "error";
    return (
      <ErrorState
        title={t(`caseReview.load.${kind}Title`)}
        description={t(`caseReview.load.${kind}Description`)}
        onRetry={
          kind === "error"
            ? () => {
                setLoad({ status: "loading" });
                setReloadTick((n) => n + 1);
              }
            : undefined
        }
        errorCode={code}
        occurredAt={load.status === "error" ? load.at : undefined}
      />
    );
  }

  // ── Ready ──
  const status = saved.status;
  const editable = isEditable(status);
  const fieldsDisabled = !editable || pending;
  const order = orderNodes(draft.nodes, draft.rootNodeId);
  const update = buildCaseScalarUpdate(saved, draft);
  const nodeChanges = changedNodes(saved, draft, order);
  const dirty = dueAtInvalid || update !== null || nodeChanges.length > 0;

  const tree = analyzeTree(draft.nodes, draft.rootNodeId);
  const pointNo = new Map<string, number>();
  const outcomeNo = new Map<string, number>();
  for (const n of order) {
    const map = n.isTerminal ? outcomeNo : pointNo;
    map.set(n.id, map.size + 1);
  }
  const nodeById = new Map(draft.nodes.map((n) => [n.id, n]));
  const nodeTag = (n: CaseNode) =>
    n.isTerminal ? t("caseReview.branching.nodeOutcome", { n: outcomeNo.get(n.id) }) : t("caseReview.branching.nodeSituation", { n: pointNo.get(n.id) });
  const selectedNode = (selectedNodeId && nodeById.get(selectedNodeId)) || order[0];
  const optionLetter = (i: number) => optionLetterAt(i);
  const allConsequences = draft.nodes.every((n) => n.options.every((o) => o.consequence.trim()));

  async function saveContent(): Promise<boolean> {
    if (!draft || !saved) return false;
    const toSave = changedNodes(saved, draft, order);
    const invalid = findInvalid(draft, order, new Set(toSave.map((n) => n.id)), dueAtInvalid);
    if (invalid) {
      const node =
        invalid.kind === "titleRequired" || invalid.kind === "dueAtInvalid" || invalid.kind === "maxAttemptsInvalid"
          ? undefined
          : nodeById.get(invalid.nodeId);
      if (node) {
        setSelectedNodeId(node.id);
        setExpandedOptionId(
          invalid.kind === "optionRequired" || invalid.kind === "nextRequired" ? invalid.optionId : (node.options[0]?.id ?? null),
        );
      }
      setToast({
        type: "error",
        title: t("caseReview.validation.title"),
        message: t(`caseReview.validation.${invalid.kind}`, { node: node ? nodeTag(node) : "" }),
      });
      return false;
    }
    // FND §5 checked here first so the lecturer gets the translated reason; the backend checks again.
    // Only issues the draft introduces block the save (a flaw already in the saved tree does not).
    const savedIssues = new Set(analyzeTree(saved.nodes, saved.rootNodeId).issues);
    const newIssues = tree.issues.filter((issue) => !savedIssues.has(issue));
    if (toSave.length > 0 && newIssues.length > 0) {
      setToast({
        type: "error",
        title: t("caseReview.validation.title"),
        message: newIssues.map((issue) => t(`caseReview.branching.issue.${issue}`)).join(" "),
      });
      return false;
    }
    const body = buildCaseScalarUpdate(saved, draft);
    if (!body && toSave.length === 0) return true;
    setPending(true);
    let latest: CaseDetail | null = null;
    const savedIds = new Set<string>();
    try {
      if (body) latest = await caseService.updateCase(caseId, body);
      // One request per changed node; the backend checks the tree after each one (FND §5). A node
      // rejected only because another changed node is not saved yet (e.g. a target still orphaned)
      // is retried after the others, until a pass saves nothing more.
      let remaining = toSave;
      let lastRejection: unknown = null;
      while (remaining.length > 0) {
        const rejected: CaseNode[] = [];
        for (const node of remaining) {
          try {
            latest = await caseService.updateNode(caseId, node.id, toNodeRequest(node));
            savedIds.add(node.id);
          } catch (error) {
            if (!isAxiosError(error) || error.response?.status !== 400) throw error;
            rejected.push(node);
            lastRejection = error;
          }
        }
        if (rejected.length === remaining.length) throw lastRejection;
        remaining = rejected;
      }
      if (!mounted.current) return false;
      if (latest) {
        setSaved(latest);
        setDraft(latest);
        setDueAtInput(isoToDatetimeLocalValue(latest.dueAt));
        setDueAtInvalid(false);
      }
      setToast({ type: "success", title: t("caseReview.toast.savedTitle") });
      return true;
    } catch (error) {
      if (!mounted.current) return false;
      // Keep what the backend already accepted; the rest of the draft stays as typed.
      if (latest) {
        const confirmed = latest;
        setSaved(confirmed);
        setDraft((prev) =>
          prev
            ? {
                ...prev,
                status: confirmed.status,
                title: body?.title !== undefined ? confirmed.title : prev.title,
                description: body?.description !== undefined ? confirmed.description : prev.description,
                contextText: body?.contextText !== undefined ? confirmed.contextText : prev.contextText,
                problemText: body?.problemText !== undefined ? confirmed.problemText : prev.problemText,
                maxAttempts: body?.maxAttempts !== undefined ? confirmed.maxAttempts : prev.maxAttempts,
                dueAt: body?.dueAt !== undefined ? confirmed.dueAt : prev.dueAt,
                latePolicy: body?.latePolicy !== undefined ? confirmed.latePolicy : prev.latePolicy,
                nodes: prev.nodes.map((n) => (savedIds.has(n.id) ? (confirmed.nodes.find((c) => c.id === n.id) ?? n) : n)),
              }
            : prev,
        );
      }
      showError(t("caseReview.toast.saveFailedTitle"), describeError(error));
      return false;
    } finally {
      if (mounted.current) setPending(false);
    }
  }

  /** PATCH /cases/:id/status — refreshes version lineage immediately so badges/notices/actions never stay stale. */
  async function requestStatus(target: CaseStatus): Promise<RequestError | null> {
    setPending(true);
    try {
      const result = await caseService.updateCaseStatus(caseId, target);
      const freshVersions = await caseService.getCaseVersions(caseId).catch(() => null);
      if (!mounted.current) return null;

      if (freshVersions) {
        setVersions(freshVersions);
      }

      const applyPostTransition = (prev: CaseDetail | null): CaseDetail | null => {
        if (!prev) return prev;
        const curVer = prev.version ?? 1;
        const computedLatestPub = freshVersions
          ? freshVersions.filter((v) => v.status === "PUBLISHED").reduce((m, v) => Math.max(m, v.version), 0)
          : result.status === "PUBLISHED"
            ? Math.max(prev.latestPublishedVersion ?? 0, curVer)
            : prev.latestPublishedVersion;
        const computedSiblingDraft = freshVersions
          ? freshVersions.find((v) => v.id !== prev.id && v.status !== "PUBLISHED")?.id
          : prev.unpublishedDraftCaseId && prev.unpublishedDraftCaseId !== prev.id
            ? prev.unpublishedDraftCaseId
            : undefined;
        const selfSummary = freshVersions?.find((v) => v.id === prev.id);
        return {
          ...prev,
          status: result.status,
          latestPublishedVersion: computedLatestPub || undefined,
          unpublishedDraftCaseId: computedSiblingDraft,
          hasStudentActivity: selfSummary ? selfSummary.hasStudentActivity : prev.hasStudentActivity,
        };
      };

      setSaved(applyPostTransition);
      setDraft(applyPostTransition);
      setToast({
        type: "success",
        title: t("caseReview.toast.statusChangedTitle"),
        message: t("caseReview.toast.statusChangedMessage", { status: t(`caseReview.status.${result.status}`) }),
      });
      return null;
    } catch (error) {
      return describeError(error);
    } finally {
      if (mounted.current) setPending(false);
    }
  }

  async function changeStatus(target: CaseStatus) {
    const error = await requestStatus(target);
    if (error && mounted.current) showError(t("caseReview.toast.statusFailedTitle"), error);
  }

  async function handleSaveReviewed() {
    if (saved?.learningMode === "REVIEW_STUDY" && draft) {
      const missing: string[] = [];
      if (!draft.contextText?.trim()) {
        missing.push(`${t("caseReview.publishModal.checkContext")}: ${t("caseReview.publishModal.checkFailed")}`);
      }
      if (!draft.problemText?.trim()) {
        missing.push(`${t("caseReview.review.problem")}: ${t("caseReview.publishModal.checkFailed")}`);
      }
      if (missing.length > 0) {
        setToast({
          type: "error",
          title: t("caseReview.validation.title"),
          message: missing.join(" · "),
        });
        return;
      }
    }
    if (dirty && !(await saveContent())) return;
    await changeStatus("REVIEWED");
  }

  function handleCopyLink() {
    const link = `${window.location.origin}${buildPath(
      saved!.learningMode === "REVIEW_STUDY" ? PATHS.STUDENT.REVIEW_STUDY : PATHS.STUDENT.BRANCHING_PLAY,
      { caseId: saved!.id },
    )}`;
    const failed = () => setToast({ type: "error", title: t("caseReview.bar.copyFailed"), message: link });
    if (!navigator.clipboard) return failed();
    navigator.clipboard.writeText(link).then(() => mounted.current && setToast({ type: "success", title: t("caseReview.bar.copied") }), () => mounted.current && failed());
  }

  async function handleCreateNewVersion(): Promise<boolean> {
    setPending(true);
    try {
      const cloned = await caseService.createNewVersion(caseId);
      if (!mounted.current) return true;
      navigate(buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: cloned.id }));
      return true;
    } catch (error) {
      if (!mounted.current) return false;
      const existingDraftId = isAxiosError(error)
        ? (error.response?.data as { code?: string; draftCaseId?: string } | undefined)?.draftCaseId
        : undefined;
      if (existingDraftId) {
        navigate(buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: existingDraftId }));
        return true;
      }
      showError(t("caseReview.versioning.toast.createFailedTitle"), describeError(error));
      return false;
    } finally {
      if (mounted.current) setPending(false);
    }
  }

  function updateDraft(change: (c: CaseDetail) => CaseDetail) {
    setDraft((prev) => (prev ? change(prev) : prev));
  }
  function updateNode(nodeId: string, change: (n: CaseNode) => CaseNode) {
    updateDraft((c) => ({ ...c, nodes: c.nodes.map((n) => (n.id === nodeId ? withDerivedTerminal(change(n)) : n)) }));
  }
  function updateOption(nodeId: string, optionId: string, field: "text" | "consequence", value: string) {
    updateNode(nodeId, (n) => ({ ...n, options: n.options.map((o) => (o.id === optionId ? { ...o, [field]: value } : o)) }));
  }
  function setNext(nodeId: string, optionId: string, nextNodeId: string) {
    updateNode(nodeId, (n) => ({ ...n, options: n.options.map((o) => (o.id === optionId ? { ...o, nextNodeId: nextNodeId || undefined } : o)) }));
  }
  function addOption(nodeId: string) {
    newOptionSeq.current += 1;
    const id = `${NEW_OPTION_PREFIX}${newOptionSeq.current}`;
    updateNode(nodeId, (n) => ({ ...n, options: [...n.options, { id, nodeId, text: "", consequence: "", nextNodeId: undefined }] }));
    setExpandedOptionId(id);
  }
  function removeOption(nodeId: string, optionId: string) {
    updateNode(nodeId, (n) => ({ ...n, options: n.options.filter((o) => o.id !== optionId) }));
    if (expandedOptionId === optionId) setExpandedOptionId(null);
  }
  function selectNode(nodeId: string) {
    setSelectedNodeId(nodeId);
    setExpandedOptionId(nodeById.get(nodeId)?.options[0]?.id ?? null);
  }

  function requestSwitchVersion(targetCaseId: string) {
    if (!targetCaseId || !saved || targetCaseId === saved.id) return;
    if (dirty) {
      setPendingVersionTargetId(targetCaseId);
      return;
    }
    navigate(buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: targetCaseId }));
  }

  const modeLabel = t(`caseReview.mode.${saved.learningMode}`);
  const courseLabel = course && course.id === saved.courseId ? (course.code ?? course.name) : undefined;

  const publish: PublishSummary =
    saved.learningMode === "BRANCHING_STUDY"
      ? {
          title: saved.title,
          meta: [courseLabel, modeLabel, t("caseReview.publishModal.points", { count: tree.situations }), t("caseReview.publishModal.outcomes", { count: tree.outcomes })]
            .filter(Boolean)
            .join(" · "),
          course: courseLabel,
          checks: [
            { label: t("caseReview.publishModal.checkTree"), ok: tree.nodeCount > 0 && tree.issues.length === 0 },
            { label: t("caseReview.publishModal.checkConsequences"), ok: allConsequences },
            { label: t("caseReview.publishModal.checkApproved"), ok: status === "APPROVED" },
          ],
        }
      : {
          title: saved.title,
          meta: [courseLabel, modeLabel].filter(Boolean).join(" · "),
          course: courseLabel,
          checks: [
            { label: t("caseReview.publishModal.checkContext"), ok: !!saved.contextText?.trim() },
            { label: t("caseReview.publishModal.checkProblem"), ok: !!saved.problemText?.trim() },
            { label: t("caseReview.publishModal.checkApproved"), ok: status === "APPROVED" },
          ],
        };

  const currentVersion = saved.version ?? 1;
  const maxVersionInGroup = versions.reduce((m, v) => Math.max(m, v.version), currentVersion);
  const nextVersion = maxVersionInGroup + 1;
  const latestPublishedVer =
    versions.length > 0
      ? versions
          .filter((v) => (v.id === saved.id ? status === "PUBLISHED" : v.status === "PUBLISHED"))
          .reduce((m, v) => Math.max(m, v.version), 0)
      : status === "PUBLISHED"
        ? Math.max(saved.latestPublishedVersion ?? 0, currentVersion)
        : (saved.latestPublishedVersion ?? 0);
  const currentVersionSummary = versions.find((v) => v.id === saved.id);
  const hasStudentActivity = Boolean(saved.hasStudentActivity || currentVersionSummary?.hasStudentActivity);
  const siblingDraftFromVersions = versions.find((v) => v.id !== saved.id && v.status !== "PUBLISHED")?.id;
  const savedSiblingDraftId =
    saved.unpublishedDraftCaseId && saved.unpublishedDraftCaseId !== saved.id ? saved.unpublishedDraftCaseId : undefined;
  const unpublishedDraftId = versions.length > 0 ? siblingDraftFromVersions : savedSiblingDraftId;
  const isSuperseded = maxVersionInGroup > currentVersion || latestPublishedVer > currentVersion;

  let topNotice: string | null = null;
  let topNoticeTone: NoticeTone = "info";
  if (status === "PUBLISHED" && latestPublishedVer > currentVersion) {
    topNotice = t("caseReview.versioning.supersededNotice", {
      version: currentVersion,
      latest: latestPublishedVer,
    });
    topNoticeTone = "warning";
  } else if (status === "PUBLISHED" && unpublishedDraftId) {
    topNotice = t("caseReview.versioning.draftExistsNotice");
    topNoticeTone = "warning";
  } else if (status === "PUBLISHED" && hasStudentActivity) {
    topNotice = t("caseReview.versioning.lockedByStudentsNotice", { version: currentVersion });
    topNoticeTone = "important";
  } else if (!editable) {
    topNotice = t("caseReview.readOnlyNotice");
    topNoticeTone = "info";
  }

  return (
    <div className="flex flex-col gap-5">
      {toast && (
        <ToastRegion>
          <Toast type={toast.type} title={toast.title} message={toast.message} onClose={() => setToast(null)} closeLabel={t("caseReview.toast.close")} />
        </ToastRegion>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {topNotice ? (
          <NoticeBanner
            tone={topNoticeTone}
            compact
            className="min-w-0 flex-1"
          >
            {topNotice}
          </NoticeBanner>
        ) : (
          <span />
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          {versions.length > 1 && (
            <div className="relative flex h-10 items-center rounded-eb-md border border-line-strong bg-surface">
              <select
                aria-label={t("caseReview.versioning.switcherLabel")}
                value={saved.id}
                disabled={pending}
                onChange={(e) => {
                  const targetId = e.target.value;
                  requestSwitchVersion(targetId);
                }}
                className={cx(
                  "h-full cursor-pointer appearance-none rounded-eb-md bg-transparent pr-8 pl-3 text-[13px] leading-5 text-ink disabled:cursor-not-allowed",
                  FOCUS_RING,
                )}
              >
                {versions.map((ver) => {
                  const effectiveStatus = ver.id === saved.id ? status : ver.status;
                  return (
                    <option key={ver.id} value={ver.id}>
                      {ver.learningMode === "REVIEW_STUDY"
                        ? t("caseReview.versioning.optionReview", {
                            version: ver.version,
                            status: t(`caseReview.status.${effectiveStatus}`),
                            count: ver.submissionCount,
                          })
                        : t("caseReview.versioning.optionBranching", {
                            version: ver.version,
                            status: t(`caseReview.status.${effectiveStatus}`),
                            count: ver.attemptCount,
                          })}
                    </option>
                  );
                })}
              </select>
              <ChevronDown
                aria-hidden="true"
                size={15}
                absoluteStrokeWidth
                strokeWidth={1.7}
                className="pointer-events-none absolute right-2.5 shrink-0 text-control-icon"
              />
            </div>
          )}
          {(status === "PUBLISHED" || hasStudentActivity) && (
            <>
              <Button
                variant="secondary"
                size="md"
                leadingIcon={MessageSquare}
                iconStrokeWidth={1.7}
                to={withQuery(PATHS.LECTURER.FEEDBACK, { courseId: saved.courseId, caseId })}
                className="shrink-0 whitespace-nowrap"
              >
                {t("nav.lecturer.feedback")}
              </Button>
              <Button
                variant="secondary"
                size="md"
                leadingIcon={ChartColumn}
                iconStrokeWidth={1.7}
                to={withQuery(buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId: saved.courseId }), {
                  tab: "statistics",
                  caseId,
                })}
                className="shrink-0 whitespace-nowrap"
              >
                {t("nav.lecturer.statistics")}
              </Button>
            </>
          )}
          <Button
            variant="secondary"
            size="md"
            leadingIcon={ClipboardList}
            iconStrokeWidth={1.7}
            onClick={() => setRubricDrawerOpen(true)}
            className="shrink-0 whitespace-nowrap"
          >
            {t("caseReview.openRubric")}
          </Button>
        </div>
      </div>

      {/* ══ 03.6 sticky above-the-fold governance bar & 03.7 publish dialog ══ */}
      <CaseGovernanceBar
        className="sticky top-2 z-20 shadow-eb-card"
        status={status}
        version={currentVersion}
        nextVersion={nextVersion}
        hasStudentActivity={hasStudentActivity}
        unpublishedDraftCaseId={unpublishedDraftId}
        isSuperseded={isSuperseded}
        saving={pending}
        dirty={dirty}
        publish={publish}
        onSaveReviewed={() => void handleSaveReviewed()}
        onSaveDraft={() => void saveContent()}
        onApprove={() => void changeStatus("APPROVED")}
        onConfirmPublish={() => requestStatus("PUBLISHED")}
        onPublishErrorAfterClose={(error) => showError(t("caseReview.toast.statusFailedTitle"), error)}
        onRevertToDraft={() => void changeStatus("DRAFT")}
        onCopyLink={handleCopyLink}
        onCreateNewVersion={() => handleCreateNewVersion()}
        onOpenDraftVersion={(draftId) => requestSwitchVersion(draftId)}
      />

      {/* Dirty-state version switch confirmation guard */}
      <Dialog
        open={pendingVersionTargetId !== null}
        onClose={() => !pending && setPendingVersionTargetId(null)}
        width={520}
        title={`${t("caseReview.versioning.switcherLabel")}: ${t("caseReview.validation.title")}`}
        description={t("caseReview.bar.approveNeedsSave")}
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              disabled={pending}
              onClick={() => setPendingVersionTargetId(null)}
            >
              {t("g2.common.cancel")}
            </Button>
            <Button
              variant="danger"
              size="md"
              disabled={pending}
              onClick={() => {
                const targetId = pendingVersionTargetId;
                setPendingVersionTargetId(null);
                if (targetId) {
                  navigate(buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: targetId }));
                }
              }}
            >
              {t("g6.settings.actions.cancel")}
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={pending}
              onClick={() => {
                const targetId = pendingVersionTargetId;
                if (!targetId) return;
                void (async () => {
                  if (await saveContent()) {
                    setPendingVersionTargetId(null);
                    navigate(buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: targetId }));
                  }
                })();
              }}
            >
              {pending ? t("caseReview.bar.saving") : t("caseReview.bar.saveChanges")}
            </Button>
          </>
        }
      />

      <div className="flex flex-col items-stretch gap-5 lg:flex-row lg:items-start">
        {saved.learningMode === "BRANCHING_STUDY" ? (
          <>
            {/* ══ 03.4 left column ══ */}
            <div className="flex min-w-0 flex-1 flex-col gap-5">
              <EditorCard className="gap-5" labelledBy={`${uid}-branching-meta`}>
                <div className="flex flex-col gap-[18px]">
                  <div className="flex flex-col gap-2">
                    <label id={`${uid}-branching-meta`} htmlFor={`${uid}-branching-title`} className={FIELD_LABEL}>
                      {t("caseReview.review.title")} *
                    </label>
                    <input
                      id={`${uid}-branching-title`}
                      type="text"
                      value={draft.title}
                      maxLength={TITLE_MAX}
                      disabled={fieldsDisabled}
                      aria-required="true"
                      aria-invalid={!draft.title.trim() || undefined}
                      onChange={(e) => updateDraft((c) => ({ ...c, title: e.target.value }))}
                      className={cx(FIELD_BOX, "h-[46px]")}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor={`${uid}-branching-desc`} className={FIELD_LABEL}>
                      {t("caseReview.review.shortDesc")}
                    </label>
                    <input
                      id={`${uid}-branching-desc`}
                      type="text"
                      value={draft.description ?? ""}
                      disabled={fieldsDisabled}
                      onChange={(e) => updateDraft((c) => ({ ...c, description: e.target.value }))}
                      className={cx(FIELD_BOX, "h-11 px-[15px] py-0")}
                    />
                  </div>
                </div>
              </EditorCard>

              {!selectedNode ? (
                <EditorCard>
                  <p className={CAPTION}>{t("caseReview.branching.noNodes")}</p>
                </EditorCard>
              ) : (
                <>
                  <SituationCard
                    node={selectedNode}
                    tag={nodeTag(selectedNode)}
                    disabled={fieldsDisabled}
                    onTogglePivotal={(next) =>
                      updateNode(selectedNode.id, (n) => ({ ...n, isPivotal: next }))
                    }
                    uid={uid}
                  />

                  <EditorCard className="gap-[23px]">
                    <label htmlFor={`${uid}-situation`} className={CARD_TITLE}>
                      {selectedNode.isTerminal ? t("caseReview.branching.outcomeContent") : t("caseReview.branching.situationContent")} *
                    </label>
                    <textarea
                      id={`${uid}-situation`}
                      value={selectedNode.situation}
                      disabled={fieldsDisabled}
                      aria-required="true"
                      aria-invalid={!selectedNode.situation.trim() || undefined}
                      onChange={(e) => updateNode(selectedNode.id, (n) => ({ ...n, situation: e.target.value }))}
                      className={EDITOR_BOX}
                    />
                  </EditorCard>

                  <EditorCard className="gap-6" labelledBy={`${uid}-options`}>
                    <h2 id={`${uid}-options`} className={CARD_TITLE}>
                      {t("caseReview.branching.optionsTitle", { count: selectedNode.options.length })}
                    </h2>
                    <div className="flex flex-col gap-5">
                      <p className={CAPTION}>
                        {selectedNode.isTerminal ? t("caseReview.branching.noOptions") : t("caseReview.branching.optionsHelp")}
                      </p>
                      {selectedNode.options.map((option, index) =>
                        option.id === expandedOptionId ? (
                          <OptionEditor
                            key={option.id}
                            uid={uid}
                            index={index}
                            option={option}
                            targets={order.filter((n) => n.id !== selectedNode.id)}
                            targetTag={nodeTag}
                            disabled={fieldsDisabled}
                            onChange={(field, value) => updateOption(selectedNode.id, option.id, field, value)}
                            onNextChange={(next) => setNext(selectedNode.id, option.id, next)}
                            onDelete={() => removeOption(selectedNode.id, option.id)}
                          />
                        ) : (
                          <OptionCollapsed
                            key={option.id}
                            letter={optionLetter(index)}
                            text={cleanOptionContent(option.text, optionLetter(index)) || option.text}
                            target={
                              option.nextNodeId && nodeById.get(option.nextNodeId)
                                ? nodeTag(nodeById.get(option.nextNodeId)!)
                                : t("caseReview.branching.endsJourney")
                            }
                            expandLabel={t("caseReview.branching.expandOption", { n: optionLetter(index) })}
                            deleteLabel={t("caseReview.branching.deleteOptionN", { n: optionLetter(index) })}
                            disabled={fieldsDisabled}
                            onExpand={() => setExpandedOptionId(option.id)}
                            onDelete={() => removeOption(selectedNode.id, option.id)}
                          />
                        ),
                      )}
                      {canAddOptionsToDraft(selectedNode, saved.nodes.find((n) => n.id === selectedNode.id)) && (
                        <Button
                          variant="secondary"
                          size="sm"
                          leadingIcon={Plus}
                          disabled={fieldsDisabled || selectedNode.options.length >= MAX_OPTIONS}
                          title={selectedNode.options.length >= MAX_OPTIONS ? t("caseReview.branching.maxOptions", { max: MAX_OPTIONS }) : undefined}
                          onClick={() => addOption(selectedNode.id)}
                          className="self-start"
                        >
                          {t("caseReview.branching.addOption")}
                        </Button>
                      )}
                    </div>
                  </EditorCard>
                </>
              )}
            </div>

            {/* ══ 03.4 right column ══ */}
            <div className="flex min-w-0 flex-col gap-5 lg:w-[45%] lg:shrink-0 xl:w-[46%] xl:max-w-[560px]">
              <EditorCard className="gap-[23px]" labelledBy={`${uid}-tree`}>
                <div className="flex items-center gap-2">
                  <h2 id={`${uid}-tree`} className={cx(CARD_TITLE, "min-w-0 flex-1")}>
                    {t("caseReview.branching.treeTitle")}
                  </h2>
                  <span className={CAPTION}>{t("caseReview.branching.nodeCount", { count: tree.nodeCount })}</span>
                </div>
                {tree.nodeCount > 0 && tree.issues.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-[12px] leading-4 text-success">
                    <CircleCheck aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={0.85} className="shrink-0" />
                    {t("caseReview.branching.treeValid")}
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 text-[12px] leading-4 text-error-text">
                    <CircleAlert aria-hidden="true" size={14} absoluteStrokeWidth strokeWidth={1.2} className="shrink-0" />
                    {t("caseReview.branching.treeInvalid", { count: Math.max(1, tree.issues.length) })}
                  </p>
                )}
                {order.length > 0 && (
                  <DecisionTreeCanvas
                    order={order}
                    rootId={draft.rootNodeId}
                    depth={tree.depth}
                    selectedId={selectedNode?.id}
                    activeOptionId={expandedOptionId ?? undefined}
                    onSelect={selectNode}
                    badge={(n) => {
                      const baseBadge =
                        n.id === draft.rootNodeId
                          ? t("caseReview.branching.badgeStart")
                          : n.isTerminal
                            ? t("caseReview.branching.badgeOutcome")
                            : t("caseReview.branching.badgePoint", { n: pointNo.get(n.id) });
                      return n.isPivotal && !n.isTerminal
                        ? `${baseBadge} · ${t("caseReview.branching.pivotalBadge")}`
                        : baseBadge;
                    }}
                    nodeLabel={(n) =>
                      t("caseReview.branching.nodeLabel", {
                        label: nodeTag(n),
                        text: stripDuplicateOutcomePrefix(n.situation, n.isTerminal),
                      })
                    }
                    optionLetter={optionLetter}
                    ariaLabel={t("caseReview.branching.treeTitle")}
                  />
                )}
                <p className={CAPTION}>{t("caseReview.branching.treeHint")}</p>
              </EditorCard>

              <EditorCard className="gap-[23px]" labelledBy={`${uid}-check`}>
                <h2 id={`${uid}-check`} className={CARD_TITLE}>
                  {t("caseReview.branching.treeCheck")}
                </h2>
                <RowList>
                  <Row icon={<GitFork aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.333} className="shrink-0 text-link" />}>
                    <span className="text-ink-secondary">{t("caseReview.branching.topologyLabel")} </span>
                    <span className="inline-flex flex-wrap gap-x-2 text-ink">
                      <span>{t("caseReview.branching.nodeCount", { count: tree.nodeCount })}</span>
                      <span>{t("caseReview.branching.situationCount", { count: tree.situations })}</span>
                      <span>{t("caseReview.branching.outcomeCount", { count: tree.outcomes })}</span>
                    </span>
                  </Row>
                  <Row
                    icon={
                      tree.issues.length === 0 ? (
                        <CircleCheck aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={0.85} className="shrink-0 text-status-published-text" />
                      ) : (
                        <CircleAlert aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.333} className="shrink-0 text-error-text" />
                      )
                    }
                  >
                    <span className="text-ink-secondary">{t("caseReview.branching.checkLabel")} </span>
                    <span className="text-ink">{t("caseReview.branching.issueCount", { count: tree.issues.length })}</span>
                  </Row>
                  {tree.issues.map((issue) => (
                    <Row key={issue} className="pl-6 text-error-text">
                      {t(`caseReview.branching.issue.${issue}`)}
                    </Row>
                  ))}
                </RowList>
              </EditorCard>

              <EditorCard className="gap-4" labelledBy={`${uid}-max-attempts-h`}>
                <h2 id={`${uid}-max-attempts-h`} className={CARD_TITLE}>
                  {t("caseReview.branching.maxAttemptsTitle")}
                </h2>
                <div className="flex flex-col gap-2">
                  <label htmlFor={`${uid}-max-attempts`} className={FIELD_LABEL}>
                    {t("caseReview.branching.maxAttemptsLabel")}
                  </label>
                  <input
                    id={`${uid}-max-attempts`}
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    disabled={fieldsDisabled}
                    value={draft.maxAttempts ?? ""}
                    placeholder={t("caseReview.branching.maxAttemptsPlaceholder")}
                    aria-describedby={`${uid}-max-attempts-help`}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      if (!raw) {
                        updateDraft((c) => ({ ...c, maxAttempts: null }));
                        return;
                      }
                      const parsed = Number(raw);
                      updateDraft((c) => ({
                        ...c,
                        maxAttempts: Number.isFinite(parsed) ? Math.trunc(parsed) : 0,
                      }));
                    }}
                    className={cx(FIELD_BOX, "h-11 px-[15px] py-0")}
                  />
                  <p id={`${uid}-max-attempts-help`} className={CAPTION}>
                    {t("caseReview.branching.maxAttemptsHelp")}
                  </p>
                </div>
              </EditorCard>

              <DeadlineSettingsCard
                uid={uid}
                dueAtInput={dueAtInput}
                hasDueAt={Boolean(dueAtInput || draft.dueAt)}
                dueAtInvalid={dueAtInvalid}
                latePolicy={draft.latePolicy ?? "ALLOW_LATE_WITH_TAG"}
                disabled={fieldsDisabled}
                onDueAtInputChange={(raw) => {
                  setDueAtInput(raw);
                  const converted = datetimeLocalValueToIso(raw);
                  if (converted === "INVALID") {
                    setDueAtInvalid(true);
                    return;
                  }
                  setDueAtInvalid(false);
                  updateDraft((c) => ({ ...c, dueAt: converted }));
                }}
                onClearDueAt={() => {
                  setDueAtInput("");
                  setDueAtInvalid(false);
                  updateDraft((c) => ({ ...c, dueAt: null }));
                }}
                onChangeLatePolicy={(policy) => updateDraft((c) => ({ ...c, latePolicy: policy }))}
              />

              <SourcesCard
                courseId={saved.courseId}
                grounding={saved.grounding}
                uid={uid}
                onInspectMaterial={(matId) => setInspectMaterialId(matId)}
              />
            </div>
          </>
        ) : (
          <>
            {/* ══ 03.5 left column ══ */}
            <div className="flex min-w-0 flex-1 flex-col gap-5">
              <EditorCard className="gap-6" labelledBy={`${uid}-review`}>
                <h2 id={`${uid}-review`} className={CARD_TITLE}>
                  {t("caseReview.review.contentCard")}
                </h2>
                <div className="flex flex-col gap-[21px]">
                  <div className="flex flex-col gap-2">
                    <label htmlFor={`${uid}-title`} className={FIELD_LABEL}>
                      {t("caseReview.review.title")} *
                    </label>
                    <input
                      id={`${uid}-title`}
                      type="text"
                      value={draft.title}
                      maxLength={TITLE_MAX}
                      disabled={fieldsDisabled}
                      aria-required="true"
                      aria-invalid={!draft.title.trim() || undefined}
                      onChange={(e) => updateDraft((c) => ({ ...c, title: e.target.value }))}
                      className={cx(FIELD_BOX, "h-[46px]")}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor={`${uid}-desc`} className={FIELD_LABEL}>
                      {t("caseReview.review.shortDesc")}
                    </label>
                    <input
                      id={`${uid}-desc`}
                      type="text"
                      value={draft.description ?? ""}
                      disabled={fieldsDisabled}
                      onChange={(e) => updateDraft((c) => ({ ...c, description: e.target.value }))}
                      className={cx(FIELD_BOX, "h-11 px-[15px] py-0")}
                    />
                  </div>
                </div>
              </EditorCard>

              {(["context", "problem"] as const).map((key) => {
                const fieldValue = (key === "context" ? draft.contextText : draft.problemText) ?? "";
                return (
                  <EditorCard key={key} className="gap-[23px]">
                    <label htmlFor={`${uid}-${key}`} className={CARD_TITLE}>
                      {t(`caseReview.review.${key}`)} *
                    </label>
                    <textarea
                      id={`${uid}-${key}`}
                      value={fieldValue}
                      maxLength={20000}
                      disabled={fieldsDisabled}
                      aria-required="true"
                      aria-invalid={!fieldValue.trim() || undefined}
                      onChange={(e) =>
                        updateDraft((c) =>
                          key === "context"
                            ? { ...c, contextText: e.target.value }
                            : { ...c, problemText: e.target.value },
                        )
                      }
                      className={cx(EDITOR_BOX, "text-ink")}
                    />
                  </EditorCard>
                );
              })}
            </div>

            {/* ══ 03.5 right column ══ */}
            <div className="flex min-w-0 flex-col gap-5 lg:w-[45%] lg:shrink-0 xl:w-[46%] xl:max-w-[560px]">
              <EditorCard className="gap-[23px]" labelledBy={`${uid}-info`}>
                <h2 id={`${uid}-info`} className={CARD_TITLE}>
                  {t("caseReview.review.infoCard")}
                </h2>
                <RowList>
                  {(
                    [
                      ["modeLabel", modeLabel],
                      ["courseLabel", course && course.id === saved.courseId ? course.name : t("caseReview.review.unknown")],
                      ["statusLabel", t(`caseReview.status.${status}`)],
                      ...(versions.length > 1
                        ? ([
                            [
                              "versionLabel",
                              saved.version !== undefined
                                ? t("caseReview.review.version", { version: saved.version })
                                : t("caseReview.review.unknown"),
                            ],
                          ] as const)
                        : []),
                      ["structureLabel", t("caseReview.review.noTree")],
                    ] as const
                  ).map(([label, value]) => (
                    <Row key={label}>
                      <span className="text-ink-secondary">{t(`caseReview.review.${label}`)} </span>
                      <span className="text-ink">{value}</span>
                    </Row>
                  ))}
                </RowList>
              </EditorCard>

              <DeadlineSettingsCard
                uid={`${uid}-rs`}
                dueAtInput={dueAtInput}
                hasDueAt={Boolean(dueAtInput || draft.dueAt)}
                dueAtInvalid={dueAtInvalid}
                latePolicy={draft.latePolicy ?? "ALLOW_LATE_WITH_TAG"}
                disabled={fieldsDisabled}
                onDueAtInputChange={(raw) => {
                  setDueAtInput(raw);
                  const converted = datetimeLocalValueToIso(raw);
                  if (converted === "INVALID") {
                    setDueAtInvalid(true);
                    return;
                  }
                  setDueAtInvalid(false);
                  updateDraft((c) => ({ ...c, dueAt: converted }));
                }}
                onClearDueAt={() => {
                  setDueAtInput("");
                  setDueAtInvalid(false);
                  updateDraft((c) => ({ ...c, dueAt: null }));
                }}
                onChangeLatePolicy={(policy) => updateDraft((c) => ({ ...c, latePolicy: policy }))}
              />

              <EditorCard className="gap-[23px]" labelledBy={`${uid}-answers`}>
                <h2 id={`${uid}-answers`} className={CARD_TITLE}>
                  {t("caseReview.review.studentAnswers")}
                </h2>
                <RowList>
                  {(["g3.editor.submitAnalysis", "g3.editor.submitSolution", "g3.editor.submitReasoning"] as const).map((key) => (
                    <Row key={key} className="text-ink">
                      {t(key)}
                    </Row>
                  ))}
                </RowList>
                <p className={CAPTION}>{t("caseReview.review.answersHint")}</p>
              </EditorCard>

              <SourcesCard
                courseId={saved.courseId}
                grounding={saved.grounding}
                uid={uid}
                onInspectMaterial={(matId) => setInspectMaterialId(matId)}
              />
            </div>
          </>
        )}
      </div>

      <SlideOverDrawer
        open={rubricDrawerOpen}
        onClose={() => setRubricDrawerOpen(false)}
        title={t("g3.rubric.title")}
        subtitle={saved.title}
        expandable
        defaultExpanded
        expandLabel={t("g2.materials.expand")}
        collapseLabel={t("g2.materials.collapse")}
        closeLabel={t("g2.common.close")}
        widthClassName="w-full max-w-[720px]"
        expandedWidthClassName="w-full max-w-[980px]"
      >
        <RubricWorkspace role="LECTURER" caseId={caseId} embeddedInDrawer />
      </SlideOverDrawer>

      <RagSourceDrawer
        open={inspectMaterialId !== null}
        onClose={() => setInspectMaterialId(null)}
        courseId={saved.courseId}
        materialId={inspectMaterialId}
      />
    </div>
  );
}

function ErrorMessage({ error }: { error: RequestError }) {
  const { t } = useTranslation();
  return (
    <>
      {error.summary}
      {error.detail && <span className="mt-0.5 block text-ink-secondary">{t("caseReview.errors.detail", { detail: error.detail })}</span>}
    </>
  );
}

// ── 03.4 "Tình huống" card ───────────────────────────────────────────────────

function SituationCard({
  node,
  tag,
  disabled,
  onTogglePivotal,
  uid,
}: {
  node: CaseNode;
  tag: string;
  disabled: boolean;
  onTogglePivotal: (next: boolean) => void;
  uid: string;
}) {
  const { t } = useTranslation();
  const isPivotal = Boolean(node.isPivotal);
  const kindLabel = node.isTerminal
    ? t("caseReview.branching.outcomeCard")
    : t("caseReview.branching.situationCard");
  const headingText = tag.toLocaleLowerCase().startsWith(kindLabel.toLocaleLowerCase())
    ? tag
    : `${tag} · ${kindLabel}`;
  return (
    <EditorCard className="gap-4" labelledBy={`${uid}-node`}>
      <h2 id={`${uid}-node`} className={CARD_TITLE}>
        {headingText}
      </h2>
      {!node.isTerminal && (
        <div className="flex flex-col gap-3">
          <div className="flex h-11 items-center gap-2.5 rounded-eb-md border border-line-strong px-[15px]">
            <span id={`${uid}-key`} className="min-w-0 flex-1 text-[14px] leading-5 text-ink">
              {t("caseReview.branching.keyDecision")}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isPivotal}
              aria-labelledby={`${uid}-key`}
              disabled={disabled}
              onClick={() => onTogglePivotal(!isPivotal)}
              className={cx(
                "flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                isPivotal ? "justify-end bg-primary" : "justify-start bg-line-strong",
                FOCUS_RING,
              )}
            >
              <span className="size-4 rounded-full bg-surface shadow-xs" />
            </button>
          </div>
          <p className={`${CAPTION} max-w-[68ch]`}>{t("caseReview.branching.keyDecisionRequiredHelp")}</p>
        </div>
      )}
    </EditorCard>
  );
}

// ── 03.4 options ────────────────────────────────────────────────────────────

function OptionEditor({
  uid,
  index,
  option,
  targets,
  targetTag,
  disabled,
  onChange,
  onNextChange,
  onDelete,
}: {
  uid: string;
  index: number;
  option: CaseOption;
  /** Nodes the option may lead to (every node of the case except the one being edited). */
  targets: CaseNode[];
  targetTag: (n: CaseNode) => string;
  disabled: boolean;
  onChange: (field: "text" | "consequence", value: string) => void;
  onNextChange: (nextNodeId: string) => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const base = `${uid}-opt-${option.id}`;
  const letter = optionLetterAt(index);
  return (
    <div role="group" aria-labelledby={`${base}-h`} className="flex flex-col gap-3.5 rounded-eb-lg border border-primary/35 bg-surface-soft p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-eb-md bg-primary text-[13px] leading-4 font-semibold text-ink-inverse">
          {letter}
        </span>
        <h3 id={`${base}-h`} className="min-w-0 flex-1 text-[14px] leading-5 font-semibold text-ink">
          {t("caseReview.branching.optionLabel", { n: letter })}
        </h3>
        <DeleteIcon label={t("caseReview.branching.deleteOptionN", { n: letter })} disabled={disabled} onDelete={onDelete} />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${base}-text`} className={FIELD_LABEL}>
          {t("caseReview.branching.optionText")} *
        </label>
        <textarea
          id={`${base}-text`}
          rows={1}
          value={option.text}
          disabled={disabled}
          aria-required="true"
          aria-invalid={!option.text.trim() || undefined}
          onChange={(e) => onChange("text", e.target.value)}
          className={cx(FIELD_BOX, "resize-none field-sizing-content")}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${base}-next`} className={FIELD_LABEL}>
          {t("caseReview.branching.nextNode")} *
        </label>
        <div className="relative flex h-9 items-center border-b border-line-soft">
          <select
            id={`${base}-next`}
            value={option.nextNodeId ?? ""}
            disabled={disabled}
            aria-required="true"
            aria-invalid={!option.nextNodeId || undefined}
            onChange={(e) => onNextChange(e.target.value)}
            className={cx(
              "h-full w-full min-w-0 cursor-pointer appearance-none truncate bg-transparent py-2 pr-6 text-[14px] leading-5 text-ink disabled:cursor-not-allowed",
              FOCUS_RING,
            )}
          >
            <option value="" disabled>
              {t("caseReview.branching.selectNextNode")}
            </option>
            {targets.map((n) => (
              <option key={n.id} value={n.id}>
                {`${targetTag(n)}: ${stripDuplicateOutcomePrefix(n.situation, n.isTerminal)}`}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.7} className="pointer-events-none absolute right-0 shrink-0 text-control-icon" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${base}-cons`} className="text-[12px] leading-4 font-medium text-ink">
          {t("caseReview.branching.consequence")} *
        </label>
        <textarea
          id={`${base}-cons`}
          value={option.consequence}
          disabled={disabled}
          aria-required="true"
          aria-invalid={!option.consequence.trim() || undefined}
          aria-describedby={`${base}-cons-help`}
          onChange={(e) => onChange("consequence", e.target.value)}
          className={EDITOR_BOX}
        />
        <p id={`${base}-cons-help`} className={CAPTION}>
          {t("caseReview.branching.consequenceHelp")}
        </p>
      </div>
    </div>
  );
}

function OptionCollapsed({
  letter,
  text,
  target,
  expandLabel,
  deleteLabel,
  disabled,
  onExpand,
  onDelete,
}: {
  letter: string;
  text: string;
  target: string;
  expandLabel: string;
  deleteLabel: string;
  disabled: boolean;
  onExpand: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-eb-lg border border-line bg-surface p-3.5 transition-colors hover:border-primary/45 hover:bg-surface-soft">
      <button
        type="button"
        onClick={onExpand}
        aria-expanded={false}
        aria-label={`${expandLabel}: ${text}`}
        className={cx("flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-eb-sm text-left", FOCUS_RING)}
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-eb-md bg-canvas text-[13px] leading-4 font-semibold text-primary">
          {letter}
        </span>
        <span className="min-w-0 flex-1 whitespace-normal break-words text-[14px] leading-5 font-medium text-ink">{text}</span>
        <span className="hidden shrink-0 rounded-full bg-canvas px-2.5 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-ink-secondary sm:inline-flex">
          {target}
        </span>
        <ChevronRight aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.5} className="shrink-0 text-ink-secondary" />
      </button>
      <DeleteIcon label={deleteLabel} disabled={disabled} onDelete={onDelete} />
    </div>
  );
}

/** Icon/trash-2 (16, stroke 1.511) — removes the option from the draft; saved with the node (BE-017). */
function DeleteIcon({ label, disabled, onDelete }: { label: string; disabled: boolean; onDelete: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onDelete}
      aria-label={label}
      title={label}
      className={cx(
        "flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary hover:text-error-text disabled:cursor-not-allowed disabled:hover:text-ink-secondary",
        FOCUS_RING,
      )}
    >
      <Trash2 aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.511} />
    </button>
  );
}

// ── "Hạn nộp bài & chính sách quá hạn" ───────────────────────────────────────

function DeadlineSettingsCard({
  uid,
  dueAtInput,
  hasDueAt,
  dueAtInvalid,
  latePolicy,
  disabled,
  onDueAtInputChange,
  onClearDueAt,
  onChangeLatePolicy,
}: {
  uid: string;
  dueAtInput: string;
  hasDueAt: boolean;
  dueAtInvalid: boolean;
  latePolicy: LatePolicy;
  disabled: boolean;
  onDueAtInputChange: (raw: string) => void;
  onClearDueAt: () => void;
  onChangeLatePolicy: (policy: LatePolicy) => void;
}) {
  const { t } = useTranslation();
  return (
    <EditorCard className="gap-4" labelledBy={`${uid}-deadline-h`}>
      <h2 id={`${uid}-deadline-h`} className={CARD_TITLE}>
        {t("caseReview.deadline.cardTitle")}
      </h2>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${uid}-due-at`} className={FIELD_LABEL}>
              {t("caseReview.deadline.dueAtLabel")}
            </label>
            {hasDueAt && !disabled && (
              <Button variant="ghost" size="sm" onClick={onClearDueAt}>
                {t("caseReview.deadline.clear")}
              </Button>
            )}
          </div>
          <input
            id={`${uid}-due-at`}
            type="datetime-local"
            value={dueAtInput}
            disabled={disabled}
            aria-invalid={dueAtInvalid || undefined}
            aria-describedby={`${uid}-deadline-help`}
            onChange={(e) => onDueAtInputChange(e.target.value)}
            className={cx(FIELD_BOX, "h-11 px-[15px] py-0")}
          />
          {!hasDueAt && <p className={CAPTION}>{t("caseReview.deadline.noneSet")}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${uid}-late-policy`} className={FIELD_LABEL}>
            {t("caseReview.deadline.latePolicyLabel")}
          </label>
          <select
            id={`${uid}-late-policy`}
            value={latePolicy}
            disabled={disabled}
            onChange={(e) => onChangeLatePolicy(e.target.value as LatePolicy)}
            className={cx(FIELD_BOX, "h-11 cursor-pointer px-[15px] py-0 disabled:cursor-not-allowed")}
          >
            <option value="ALLOW_LATE_WITH_TAG">{t("caseReview.deadline.policyAllowLate")}</option>
            <option value="CLOSE_AFTER_DEADLINE">{t("caseReview.deadline.policyCloseAfter")}</option>
          </select>
        </div>

        <p id={`${uid}-deadline-help`} className={CAPTION}>
          {t("caseReview.deadline.help")}
        </p>
      </div>
    </EditorCard>
  );
}

// ── "Đoạn nguồn được trích" (03.4 / 03.5 — Grounded Source Citations) ────────
// When `grounding?.tracked && grounding.sourceChunks.length > 0`: renders ONLY exact tracked cited chunks.
// When `!grounding?.tracked` (manual or legacy untracked case): NEVER fabricates Chunk #1 & #2 citations;
// lists only the course's indexed TeachingMaterial links so lecturers can inspect sources honestly.

function SourcesCard({
  courseId,
  grounding,
  uid,
  onInspectMaterial,
}: {
  courseId: string;
  grounding?: CaseGrounding;
  uid: string;
  onInspectMaterial: (materialId: string) => void;
}) {
  const { t } = useTranslation();
  const resolution = resolveSourcesCardMode(grounding);
  const [loadedCourseId, setLoadedCourseId] = useState<string | null>(null);
  const [indexedMaterials, setIndexedMaterials] = useState<TeachingMaterial[]>([]);
  const loadingMaterials = resolution.mode === "untracked" && loadedCourseId !== courseId;

  useEffect(() => {
    if (resolution.mode === "tracked") return;
    let alive = true;
    materialService
      .getMaterialsByCourse(courseId)
      .then((materials) => {
        if (!alive) return;
        const completed = materials.filter(
          (m) => m.processingStatus === "COMPLETED" && (m.chunkCount ?? 0) > 0,
        );
        setIndexedMaterials(completed);
        setLoadedCourseId(courseId);
      })
      .catch(() => {
        if (!alive) return;
        setIndexedMaterials([]);
        setLoadedCourseId(courseId);
      });
    return () => {
      alive = false;
    };
  }, [courseId, resolution.mode]);

  if (resolution.mode === "tracked") {
    const citedMaterialsMap = new Map<string, { materialId: string; fileName: string; citedChunks: number }>();
    for (const chunk of resolution.sourceChunks) {
      const existing = citedMaterialsMap.get(chunk.materialId);
      if (existing) {
        existing.citedChunks += 1;
      } else {
        citedMaterialsMap.set(chunk.materialId, {
          materialId: chunk.materialId,
          fileName: chunk.fileName,
          citedChunks: 1,
        });
      }
    }
    const citedMaterials = Array.from(citedMaterialsMap.values());

    return (
      <EditorCard className="gap-4" labelledBy={`${uid}-sources`}>
        <h2 id={`${uid}-sources`} className={CARD_TITLE}>
          {t("caseReview.sources.title")}
        </h2>
        <p className={CAPTION}>{t("g2.sources.chunksSubtitle")}</p>
        <RowList>
          {citedMaterials.map((mat) => (
            <Row
              key={mat.materialId}
              icon={<Link2 aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.333} className="shrink-0 text-link" />}
            >
              <span className="flex min-w-0 items-baseline justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onInspectMaterial(mat.materialId)}
                  aria-label={t("g2.materials.openSources", { name: mat.fileName })}
                  title={mat.fileName}
                  className={cx("min-w-0 flex-1 cursor-pointer truncate text-left font-medium text-link hover:underline", FOCUS_RING)}
                >
                  {mat.fileName}
                </button>
                <span className="shrink-0 text-[12px] leading-4 whitespace-nowrap text-ink-secondary">
                  {t("g2.materials.chunks", { count: mat.citedChunks })}
                </span>
              </span>
            </Row>
          ))}
        </RowList>
        <div className="flex min-w-0 flex-col gap-2.5">
          {resolution.sourceChunks.map((chunk) => (
            <button
              key={chunk.chunkId}
              type="button"
              onClick={() => onInspectMaterial(chunk.materialId)}
              aria-label={t("g2.materials.openSources", { name: chunk.fileName })}
              className={cx(
                "flex min-w-0 cursor-pointer flex-col gap-1.5 rounded-eb-md bg-canvas p-3 text-left transition-colors hover:bg-surface-hover",
                FOCUS_RING,
              )}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[12px] leading-4">
                <span className="shrink-0 whitespace-nowrap rounded bg-selected px-1.5 py-0.5 font-medium text-link">
                  {t("ragInspector.chunks.indexBadge", { index: chunk.chunkIndex + 1 })}
                </span>
                {chunk.pageNumber !== null && (
                  <span className="shrink-0 whitespace-nowrap rounded bg-surface px-1.5 py-0.5 text-ink-secondary">
                    {t("ragInspector.chunks.pageBadge", { page: chunk.pageNumber })}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-ink-secondary" title={chunk.fileName}>
                  {chunk.fileName}
                </span>
              </div>
              <p className="line-clamp-4 text-[12px] leading-4 wrap-anywhere text-ink">
                {chunk.chunkText}
              </p>
            </button>
          ))}
        </div>
      </EditorCard>
    );
  }

  return (
    <EditorCard className="gap-4" labelledBy={`${uid}-sources`}>
      <h2 id={`${uid}-sources`} className={CARD_TITLE}>
        {t("caseReview.sources.title")}
      </h2>
      {loadingMaterials ? (
        <div className="flex flex-col gap-2">
          <SkeletonLine width="75%" size="sm" />
          <SkeletonLine width="55%" size="sm" />
        </div>
      ) : indexedMaterials.length === 0 ? (
        <>
          <RowList>
            <Row icon={<Link2 aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.333} className="shrink-0 text-link" />}>
              <span className="text-ink-secondary">—</span>
            </Row>
          </RowList>
          <p className={CAPTION}>{t("caseReview.sources.unavailable")}</p>
        </>
      ) : (
        <>
          <p className={CAPTION}>{t("caseReview.sources.unavailable")}</p>
          <RowList>
            {indexedMaterials.map((mat) => (
              <Row
                key={mat.id}
                icon={<Link2 aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.333} className="shrink-0 text-link" />}
              >
                <span className="flex min-w-0 items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectMaterial(mat.id)}
                    aria-label={t("g2.materials.openSources", { name: mat.originalFilename })}
                    title={mat.originalFilename}
                    className={cx("min-w-0 flex-1 cursor-pointer truncate text-left font-medium text-link hover:underline", FOCUS_RING)}
                  >
                    {mat.originalFilename}
                  </button>
                  <span className="shrink-0 text-[12px] leading-4 whitespace-nowrap text-ink-secondary">
                    {t("g2.materials.chunks", { count: mat.chunkCount ?? 0 })}
                  </span>
                </span>
              </Row>
            ))}
          </RowList>
        </>
      )}
    </EditorCard>
  );
}

// ── Loading ─────────────────────────────────────────────────────────────────

function EditorSkeleton({ label }: { label: string }) {
  const card = (lines: number[], height?: number) => (
    <div className="flex flex-col gap-6 rounded-eb-xl bg-surface p-5">
      <SkeletonLine width={160} />
      {height !== undefined && <SkeletonBlock height={height} className="w-full rounded-eb-md bg-canvas" />}
      {lines.map((w, i) => (
        <SkeletonLine key={i} width={w} size="sm" />
      ))}
    </div>
  );
  return (
    <SkeletonRegion label={label} className="flex flex-col gap-5">
      <div className="flex flex-col items-stretch gap-5 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {card([120, 520, 120, 520], 46)}
          {card([], 84)}
          {card([360], 300)}
        </div>
        <div className="flex min-w-0 flex-col gap-5 lg:w-[45%] lg:shrink-0 xl:w-[46%] xl:max-w-[560px]">
          {card([200], 420)}
          {card([300, 260])}
          {card([300, 260])}
        </div>
      </div>
      <SkeletonBlock height={84} className="w-full rounded-eb-xl bg-surface" />
    </SkeletonRegion>
  );
}
