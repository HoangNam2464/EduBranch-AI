import { courseLabel } from "@/pages/courses/courseLabel";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Archive, ArchiveRestore, Trash2, BookOpen, ClipboardList, Database, FileText, FlaskConical, GitBranch, Plus } from "lucide-react";
import { isAxiosError } from "axios";
import {
  Button,
  CaseStatusBadge,
  Dialog,
  Field,
  FOCUS_RING,
  LearningModeBadge,
  NoticeBanner,
  Pagination,
  ResultCount,
  SearchField,
  SectionHeading,
  StatusPill,
  StatusTabs,
  cx,
  type CaseStatus as CaseBadgeStatus,
} from "@/components/ds";
import {
  EmptyState,
  ErrorState,
  NoResultsState,
  SkeletonRegion,
} from "@/components/feedback";
import { caseService, type GenerateCaseRequest } from "@/services/caseService";
import { courseService } from "@/services/courseService";
import { materialService } from "@/services/materialService";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import type { Case, CaseStatus, Course, TeachingMaterial } from "@/types";
import { CourseQuickSwitcher } from "@/pages/courses/components/CourseQuickSwitcher";
import { CourseWorkflowBar } from "@/pages/courses/components/CourseWorkflowBar";
import {
  CASE_STATUSES,
  STATUS_TAB_TONE,
  formatDay,
  groupCaseFamilies,
  isEditable,
  type CaseFamily,
} from "@/pages/cases/caseUi";
import { resolveGenerationErrorKey, type GenerationErrorKey } from "@/pages/cases/aiStudioValidation";
import {
  canCreateManualReviewCase,
  createStudioIdempotencyKey,
  formatStudioCourseLabel,
  MANUAL_TITLE_MAX,
  resolveManualCreateErrorKey,
} from "@/pages/cases/AiStudioPage";
import { CaseAnalyticsStrip } from "@/pages/cases/components/CaseAnalytics";
import { GenerationDialog } from "@/pages/cases/components/GenerationDialog";

export { groupCaseFamilies, type CaseFamily };

export interface CaseGenerationState {
  generate: { request: GenerateCaseRequest; materialCount: number; materialNames?: string[] };
}

type GenerationContext = CaseGenerationState["generate"];

const PAGE_SIZES = [10, 20, 50];
export type CasesStatusTab = "ALL" | CaseStatus;

export interface VisibleCaseFamilyItem {
  family: CaseFamily;
  displayCase: Case;
}

export function filterCaseFamiliesByTab(
  families: CaseFamily[],
  tab: CasesStatusTab,
): VisibleCaseFamilyItem[] {
  if (tab === "ALL") {
    return families.map((family) => ({ family, displayCase: family.allVersions[0] ?? family.primary }));
  }
  if (tab === "PUBLISHED") {
    return families
      .filter((family) => family.primary.status === "PUBLISHED")
      .map((family) => ({ family, displayCase: family.primary }));
  }
  const matched: VisibleCaseFamilyItem[] = [];
  for (const family of families) {
    if (family.primary.status === tab) {
      matched.push({ family, displayCase: family.primary });
    } else if (family.latestDraft?.status === tab) {
      matched.push({ family, displayCase: family.latestDraft });
    }
  }
  return matched;
}

export function resolveRetryGenerateRequest(
  request: GenerateCaseRequest,
  errorCode?: string,
): GenerateCaseRequest {
  const existingKey = (request.idempotencyKey ?? "").trim();
  if (existingKey && errorCode !== "IDEMPOTENCY_PARAMETER_MISMATCH") {
    return { ...request, idempotencyKey: existingKey };
  }
  return { ...request, idempotencyKey: createStudioIdempotencyKey() };
}

function isGenerationState(state: unknown): state is CaseGenerationState {
  return typeof state === "object" && state !== null && "generate" in state;
}

export interface CasesPageProps {
  propCourseId?: string;
  hideWorkflowBar?: boolean;
}

export function CasesPage({ propCourseId, hideWorkflowBar = false }: CasesPageProps = {}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { courseId: paramCourseId } = useParams<{ courseId: string }>();
  const routeCourseId = propCourseId ?? paramCourseId;
  const [searchParams] = useSearchParams();
  const manualCourseSelectId = useId();

  const [courses, setCourses] = useState<Course[]>([]);
  const [archived, setArchived] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    item: Case; selected: Case; course: string; count: number; action: "delete" | "archive" | "restore";
  } | null>(null);
  const [managing, setManaging] = useState(false);
  const [managementError, setManagementError] = useState(false);
  const loadSequence = useRef(0);
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [nodeCounts, setNodeCounts] = useState<Record<string, number>>({});

  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [status, setStatus] = useState<CasesStatusTab>("ALL");
  const [courseFilter, setCourseFilter] = useState(routeCourseId ?? "");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualCourseId, setManualCourseId] = useState(routeCourseId ?? "");
  const [manualTitle, setManualTitle] = useState("");
  const [manualDescription, setManualDescription] = useState("");
  const [manualContext, setManualContext] = useState("");
  const [manualProblem, setManualProblem] = useState("");
  const [creatingManual, setCreatingManual] = useState(false);
  const [manualErrorKey, setManualErrorKey] = useState<string | null>(null);

  useEffect(() => {
    setSearch(searchParams.get("q") ?? "");
    setPage(1);
  }, [searchParams]);

  const [materials, setMaterials] = useState<TeachingMaterial[] | null>(null);

  const [generating, setGenerating] = useState<GenerationContext | null>(null);
  const [generationFailure, setGenerationFailure] = useState<(GenerationContext & {
    errorKey: GenerationErrorKey;
    errorCode?: string;
  }) | null>(null);
  const sourceContextMissing = generationFailure?.errorKey === "g3.generation.failedInsufficientContext";
  const generationStarted = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const request = ++loadSequence.current;
    setLoading(true);
    setLoadError(false);
    try {
      const myCourses = await courseService.getMyCourses();
      const rows = await caseService.getCasesByCourses(myCourses.map((c) => c.id), archived);
      if (request !== loadSequence.current) return;
      setCourses(myCourses);
      setCases(rows);
    } catch {
      if (request === loadSequence.current) setLoadError(true);
    } finally {
      if (request === loadSequence.current) setLoading(false);
    }
  }, [archived]);

  async function confirmManagement() {
    if (!pendingAction || managing) return;
    setManaging(true);
    try {
      await caseService.manageFamily(pendingAction.item.id, pendingAction.action);
    } catch {
      setManagementError(true);
    } finally {
      setPendingAction(null);
      await load();
      setManaging(false);
    }
  }

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setCourseFilter(routeCourseId ?? "");
  }, [routeCourseId]);

  const runCaseGeneration = useCallback(
    (context: GenerationContext) => {
      setGenerationFailure(null);
      setGenerating(context);
      caseService
        .generateCase(context.request)
        .then((created) => {
          if (!mountedRef.current) return;
          navigate(buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: created.id }));
        })
        .catch((error: unknown) => {
          if (!mountedRef.current) return;
          const isClientTimeout = isAxiosError(error) && error.code === "ECONNABORTED";
          const errStatus = isClientTimeout
            ? 504
            : isAxiosError(error)
              ? error.response?.status ?? 0
              : 0;
          const data = isAxiosError(error)
            ? (error.response?.data as { code?: string; detail?: { code?: string } } | undefined)
            : undefined;
          const errorCode = data?.code ?? data?.detail?.code;
          setGenerationFailure({
            ...context,
            errorKey: resolveGenerationErrorKey(errStatus, errorCode),
            errorCode,
          });
        })
        .finally(() => {
          if (mountedRef.current) setGenerating(null);
        });
    },
    [navigate],
  );

  useEffect(() => {
    if (generationStarted.current || !isGenerationState(location.state)) return;
    generationStarted.current = true;
    const context = location.state.generate;
    navigate(location.pathname, { replace: true, state: null });
    runCaseGeneration(context);
  }, [location.state, location.pathname, navigate, runCaseGeneration]);

  const effectiveCourseFilter = routeCourseId ?? courseFilter;

  useEffect(() => {
    if (!effectiveCourseFilter) {
      setMaterials(null);
      return;
    }
    let active = true;
    materialService
      .getMaterialsByCourse(effectiveCourseFilter)
      .then((list) => active && setMaterials(list))
      .catch(() => active && setMaterials(null));
    return () => {
      active = false;
    };
  }, [effectiveCourseFilter]);

  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);
  const courseOptions = useMemo(
    () => [
      { value: "", label: t("g3.list.allCourses") },
      ...courses.map((c) => ({ value: c.id, label: courseLabel(c.name, c.courseCode, c.academicYear) })),
    ],
    [courses, t],
  );

  const rootScopedCases = useMemo(
    () => (routeCourseId ? cases.filter((c) => c.courseId === routeCourseId) : cases),
    [cases, routeCourseId],
  );
  const allFamilies = useMemo(() => groupCaseFamilies(rootScopedCases), [rootScopedCases]);

  const scopedFamilies = useMemo(
    () =>
      effectiveCourseFilter
        ? allFamilies.filter((f) => f.primary.courseId === effectiveCourseFilter)
        : allFamilies,
    [allFamilies, effectiveCourseFilter],
  );

  const keyword = search.trim().toLowerCase();
  const searchedFamilies = useMemo(() => {
    if (!keyword) return scopedFamilies;
    return scopedFamilies.filter((f) => {
      const courseName = (courseById.get(f.primary.courseId)?.name ?? "").toLowerCase();
      const courseCode = (courseById.get(f.primary.courseId)?.courseCode ?? "").toLowerCase();
      return (
        courseName.includes(keyword) ||
        courseCode.includes(keyword) ||
        f.allVersions.some((v) => v.title.toLowerCase().includes(keyword))
      );
    });
  }, [scopedFamilies, keyword, courseById]);

  const visible = useMemo(
    () => filterCaseFamiliesByTab(searchedFamilies, status),
    [searchedFamilies, status],
  );

  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const missingCounts = pageItems
    .map((entry) => entry.displayCase)
    .filter((c) => c.learningMode === "BRANCHING_STUDY" && nodeCounts[c.id] === undefined)
    .map((c) => c.id)
    .join(",");
  useEffect(() => {
    if (!missingCounts) return;
    let active = true;
    for (const id of missingCounts.split(",")) {
      caseService
        .getCaseById(id)
        .then((detail) => active && setNodeCounts((prev) => ({ ...prev, [id]: detail.nodes.length })))
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, [missingCounts]);

  const tabItems = [
    { value: "ALL", label: t("g3.list.tabAll", { count: searchedFamilies.length }), tone: "default" as const },
    ...CASE_STATUSES.map((s) => ({
      value: s,
      label: t("g3.list.tabStatus", {
        label: t(`g3.status.${s}`),
        count: filterCaseFamiliesByTab(searchedFamilies, s).length,
      }),
      tone: STATUS_TAB_TONE[s],
    })),
  ];

  const selectedCourse = effectiveCourseFilter ? courseById.get(effectiveCourseFilter) : undefined;
  let notice = t("g3.list.notice");
  if (selectedCourse && materials && materials.length > 0) {
    const ready = materials.filter((m) => m.processingStatus === "COMPLETED").length;
    const failed = materials.filter((m) => m.processingStatus === "FAILED").length;
    const values = { code: selectedCourse.courseCode ?? selectedCourse.name, ready, total: materials.length, failed };
    notice = failed > 0 ? t("g3.list.noticeCourseFailed", values) : t("g3.list.noticeCourse", values);
  }

  const toStudio = () =>
    navigate(
      effectiveCourseFilter
        ? withQuery(PATHS.LECTURER.AI_STUDIO, { courseId: effectiveCourseFilter })
        : PATHS.LECTURER.AI_STUDIO,
      { state: effectiveCourseFilter ? { courseId: effectiveCourseFilter } : undefined },
    );

  const activeCourses = useMemo(() => courses.filter((c) => c.active), [courses]);

  const openManualDialog = () => {
    const preferredCourse =
      effectiveCourseFilter ||
      activeCourses[0]?.id ||
      courses[0]?.id ||
      "";
    setManualCourseId(preferredCourse);
    setManualTitle("");
    setManualDescription("");
    setManualContext("");
    setManualProblem("");
    setManualErrorKey(null);
    setManualOpen(true);
  };

  async function handleCreateManualReview(event?: FormEvent) {
    event?.preventDefault();
    if (
      !canCreateManualReviewCase({
        hasCourse: Boolean(manualCourseId),
        title: manualTitle,
        creating: creatingManual,
      })
    ) {
      return;
    }
    setCreatingManual(true);
    setManualErrorKey(null);
    try {
      const created = await caseService.createCase({
        courseId: manualCourseId,
        learningMode: "REVIEW_STUDY",
        title: manualTitle.trim(),
        description: manualDescription.trim() || undefined,
        contextText: manualContext.trim() || undefined,
        problemText: manualProblem.trim() || undefined,
      });
      setManualOpen(false);
      navigate(buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: created.id }));
    } catch (error) {
      setManualErrorKey(resolveManualCreateErrorKey(error));
    } finally {
      setCreatingManual(false);
    }
  }

  let library;
  if (loading) {
    library = (
      <SkeletonRegion label={t("g3.list.loading")} className="flex flex-col gap-2.5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-12 w-full rounded-eb-md bg-canvas" />
        ))}
      </SkeletonRegion>
    );
  } else if (loadError) {
    library = <ErrorState framed={false} title={t("g3.list.loadError")} onRetry={() => void load()} />;
  } else if (courses.length === 0) {
    library = (
      <EmptyState
        framed={false}
        icon={BookOpen}
        title={t("g3.list.noCoursesTitle")}
        description={t("g3.list.noCoursesDescription")}
        action={{ label: t("g3.list.goToCourses"), to: PATHS.LECTURER.COURSES }}
      />
    );
  } else if (archived && scopedFamilies.length === 0) {
    library = <EmptyState framed={false} icon={Archive} title={t("g3.retention.empty")} />;
  } else if (scopedFamilies.length === 0) {
    library = (
      <EmptyState
        framed={false}
        icon={GitBranch}
        title={t("g3.list.emptyTitle")}
        description={t("g3.list.emptyDescription")}
        action={{ label: t("g3.list.create"), onClick: toStudio }}
      />
    );
  } else if (visible.length === 0) {
    library = (
      <NoResultsState
        framed={false}
        keyword={search}
        onClear={() => {
          setSearch("");
          setStatus("ALL");
        }}
      />
    );
  } else {
    library = (
      <div id="g3-case-grid" role="tabpanel" className="@container/cases overflow-x-auto rounded-eb-md">
        <table className="w-full @max-[900px]/cases:block @min-[900px]/cases:table-fixed text-left text-[13.5px]">
          <thead className="@max-[900px]/cases:sr-only bg-surface-muted text-[12px] font-semibold text-ink-secondary">
            <tr>
              <th className="rounded-l-eb-md px-3 py-2.5 whitespace-nowrap">{t("g4.queue.columns.case")}</th>
              <th className="w-[144px] px-2.5 py-2.5 whitespace-nowrap">{t("g4.queue.columns.mode")}</th>
              <th className="w-[112px] px-2.5 py-2.5 whitespace-nowrap">
                {t("caseReview.review.structureLabel").replace(/:$/, "")}
              </th>
              <th className="w-[206px] px-3 py-2.5 whitespace-nowrap">{t("g6.users.columns.status")}</th>
              <th className="w-[112px] px-2.5 py-2.5 whitespace-nowrap">{t("g6.logs.columns.time")}</th>
              <th className="w-[190px] rounded-r-eb-md px-3 py-2.5 text-right whitespace-nowrap">
                {t("g6.users.columns.action")}
              </th>
            </tr>
          </thead>
          <tbody className="@max-[900px]/cases:block divide-y divide-line-soft">
            {pageItems.map(({ family, displayCase: item }) => {
              const isBranching = item.learningMode === "BRANCHING_STUDY";
              const editable = !archived && isEditable(item.status);
              const latest = family.allVersions[0];
              const action = archived ? "restore" : family.allVersions.some((v) => v.hasStudentActivity !== false)
                ? "archive" : "delete";
              const ActionIcon = archived ? ArchiveRestore : action === "delete" ? Trash2 : Archive;
              const actionLabel = t(`g3.retention.${action}`);
              const courseObj = courseById.get(item.courseId);
              const rowCourse = courseObj ? courseLabel(courseObj.name, courseObj.courseCode, courseObj.academicYear) : "";
              const alternate = item.status === "PUBLISHED" ? family.latestDraft
                : family.primary.status === "PUBLISHED" ? family.primary : undefined;
              const reviewPath = buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: item.id });
              const rubricPath = buildPath(PATHS.LECTURER.CASE_RUBRIC, { caseId: item.id });

              return (
                <tr key={item.id} className="@max-[900px]/cases:flex @max-[900px]/cases:flex-wrap @max-[900px]/cases:items-center @max-[900px]/cases:gap-y-1.5 @max-[900px]/cases:py-4 @max-[900px]/cases:[&>td]:p-1 transition-colors hover:bg-surface-hover">
                  <td className="@max-[900px]/cases:w-full @max-[900px]/cases:min-w-0 px-3 py-2.5">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={cx(
                          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-eb-md",
                          isBranching ? "bg-selected text-link" : "bg-mode-review-bg text-note-info",
                        )}
                      >
                        {isBranching ? (
                          <GitBranch size={15} strokeWidth={1.7} aria-hidden="true" />
                        ) : (
                          <FileText size={15} strokeWidth={1.7} aria-hidden="true" />
                        )}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <Link
                          to={reviewPath}
                          className={cx("@max-[900px]/cases:break-words @min-[900px]/cases:truncate font-medium text-ink hover:text-primary", FOCUS_RING)}
                          title={item.title}
                        >
                          {item.title}
                        </Link>
                        <span className="@max-[900px]/cases:break-words @min-[900px]/cases:truncate text-[12px] text-ink-secondary">{rowCourse}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5 whitespace-nowrap">
                    <LearningModeBadge mode={isBranching ? "branching" : "review"}>
                      {t(`g3.mode.${item.learningMode}`)}
                    </LearningModeBadge>
                  </td>
                  <td className="px-2.5 py-2.5 text-[12.5px] whitespace-nowrap tabular-nums text-ink-secondary">
                    {isBranching
                      ? nodeCounts[item.id] !== undefined
                        ? t("g3.list.nodes", { count: nodeCounts[item.id] })
                        : "—"
                      : t("g3.list.noTree")}
                  </td>
                  <td className="min-w-0 max-w-full px-2.5 py-2.5">
                    <div className="flex flex-col items-start gap-1.5">
                      <CaseStatusBadge status={item.status.toLowerCase() as CaseBadgeStatus}>
                        {alternate && t("g3.list.versionBadge", { version: item.version })}
                        {alternate && " · "}{t(`g3.status.${item.status}`)}
                      </CaseStatusBadge>
                      {alternate && (
                        <Link
                          to={buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: alternate.id })}
                          title={alternate.title}
                          className={cx("rounded-full", FOCUS_RING)}
                        >
                          <StatusPill tone="info" size="xs">
                            {t("g3.list.versionBadge", { version: alternate.version })} · {t(`g3.status.${alternate.status}`)}
                          </StatusPill>
                        </Link>
                      )}
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5 text-[12.5px] whitespace-nowrap tabular-nums text-ink-secondary">
                    {formatDay(item.updatedAt)}
                  </td>
                  <td className="@max-[900px]/cases:ml-auto px-3 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button variant="secondary" size="sm" className="w-20" to={reviewPath}>
                        {editable ? t("g3.list.edit") : t("g3.list.view")}
                      </Button>
                      {!archived && <Link
                        to={rubricPath}
                        aria-label={t("caseReview.openRubric")}
                        title={t("caseReview.openRubric")}
                        className={cx(
                          "inline-flex size-8 shrink-0 items-center justify-center rounded-eb-md border border-line bg-canvas text-ink-secondary transition-colors hover:bg-surface-hover hover:text-primary",
                          FOCUS_RING,
                        )}
                      >
                        <ClipboardList size={15} aria-hidden="true" />
                      </Link>}
                      <button
                        type="button"
                        title={actionLabel}
                        aria-label={`${actionLabel} · ${latest.title}`}
                        disabled={managing}
                        className={cx(
                          "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-eb-md border border-line hover:bg-surface-hover",
                          action === "delete" ? "text-error-text" : "text-link", FOCUS_RING,
                        )}
                        onClick={() => {
                          setManagementError(false);
                          setPendingAction({ item: latest, selected: item, course: rowCourse, count: family.allVersions.length, action });
                        }}
                      >
                        <ActionIcon size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-5">
      {!hideWorkflowBar && routeCourseId && selectedCourse && (
        <CourseWorkflowBar
          courseId={selectedCourse.id}
          courseCode={selectedCourse.courseCode}
          courseName={selectedCourse.name}
          courses={courses}
          activeTab="cases"
        />
      )}

      {generationFailure && (
        <NoticeBanner
          tone="error"
          title={t("g3.generation.failedTitle")}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {!sourceContextMissing && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => runCaseGeneration({
                    ...generationFailure,
                    request: resolveRetryGenerateRequest(generationFailure.request, generationFailure.errorCode),
                  })}
                >
                  {t("g2.common.retry")}
                </Button>
              )}
              <Button
                variant={sourceContextMissing ? "primary" : "secondary"}
                size="sm"
                onClick={() =>
                  navigate(
                    withQuery(PATHS.LECTURER.AI_STUDIO, { courseId: generationFailure.request.courseId }),
                    {
                      state: {
                        courseId: generationFailure.request.courseId,
                        failedRequest: resolveRetryGenerateRequest(generationFailure.request, generationFailure.errorCode),
                      },
                    },
                  )
                }
              >
                {t("g3.studio.title")}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setGenerationFailure(null)}>
                {t("g3.generation.close")}
              </Button>
            </div>
          }
        >
          <p>{t(generationFailure.errorKey)}</p>
          {sourceContextMissing && (
            <dl className="mt-2 space-y-1">
              {generationFailure.request.topicHint && (
                <div>
                  <dt className="font-medium">{t("g3.studio.configTopic")}</dt>
                  <dd className="line-clamp-2 break-words" title={generationFailure.request.topicHint}>
                    {generationFailure.request.topicHint}
                  </dd>
                </div>
              )}
              {!!generationFailure.materialNames?.length && (
                <div>
                  <dt className="font-medium">{t("g3.studio.configMaterials")}</dt>
                  <dd className="line-clamp-2 break-words" title={generationFailure.materialNames.join(", ")}>
                    {generationFailure.materialNames.join(", ")}
                  </dd>
                </div>
              )}
            </dl>
          )}
        </NoticeBanner>
      )}

      <CaseAnalyticsStrip
        families={allFamilies}
        courseOptions={courseOptions}
        courseId={effectiveCourseFilter}
        hideCourseFilter={Boolean(routeCourseId)}
        onCourseChange={(nextId) => {
          setCourseFilter(nextId);
          setPage(1);
        }}
      />

      <section
        aria-labelledby="g3-library"
        className="flex min-w-0 max-w-full flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card"
      >
        <SectionHeading
          id="g3-library"
          className="[&>div:first-child]:basis-40"
          title={archived ? t("g3.retention.archived") : routeCourseId ? t("g2.courses.details.cases") : t("g3.list.library")}
          count={!loading && !loadError ? visible.length : undefined}
          actions={
            <div className={cx(
              "grid max-w-full auto-rows-fr gap-2 [&>*]:h-auto [&>*]:min-h-8 [&>*]:min-w-0 [&>*]:whitespace-normal [&>*]:text-center max-sm:[&>*]:min-h-12 max-sm:[&>*]:px-2 max-sm:[&>*>svg]:shrink-0",
              archived ? "grid-cols-1" : "w-full grid-cols-2 sm:w-auto xl:grid-flow-col xl:auto-cols-fr xl:grid-cols-none",
              !archived && routeCourseId && "max-xl:[&>*:last-child]:col-span-2",
            )}>
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={archived ? ArchiveRestore : Archive}
                disabled={loading || managing}
                onClick={() => {
                  setArchived(!archived);
                  setSearch("");
                  setCases([]);
                  setStatus("ALL");
                  setManagementError(false);
                  setPage(1);
                }}
              >
                {t(archived ? "g3.retention.active" : "g3.retention.archived")}
              </Button>
              {!archived && (<>
                {!routeCourseId && (
                  <Button
                    variant="secondary"
                    size="sm"
                    leadingIcon={FlaskConical}
                    iconStrokeWidth={1.7}
                    to={PATHS.LECTURER.RUBRIC}
                  >
                    {t("nav.admin.rubric")}
                  </Button>
                )}
                {courses.length > 0 && (!selectedCourse || selectedCourse.active) && (
                  <Button
                    variant="secondary"
                    size="sm"
                    leadingIcon={FileText}
                    iconStrokeWidth={1.7}
                    onClick={openManualDialog}
                  >
                    {t("g3.studio.manualProgress")}
                  </Button>
                )}
                <Button
                  variant="primary"
                  size="sm"
                  leadingIcon={Plus}
                  iconStrokeWidth={1.7}
                  disabled={Boolean(selectedCourse && !selectedCourse.active)}
                  onClick={toStudio}
                >
                  {t("g3.list.create")}
                </Button>
              </>)}
            </div>
          }
        />

        <div className="flex min-w-0 max-w-full flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5 max-sm:w-full max-sm:[&>*]:w-full">
            {!routeCourseId && (
              <CourseQuickSwitcher
                className="max-sm:[&>button]:w-full"
                courseId={courseFilter}
                courseCode={selectedCourse?.courseCode}
                courseName={selectedCourse?.name}
                courses={courses}
                allowAllCourses
                allCoursesLabel={t("g3.list.allCourses")}
                onSelectCourse={(nextId) => {
                  setCourseFilter(nextId);
                  setPage(1);
                }}
              />
            )}
            <SearchField
              label={t("g3.list.search")}
              placeholder={t("g3.list.search")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2.5">
            <StatusTabs
              label={t("g3.list.statusTabs")}
              items={tabItems}
              value={status}
              panelId="g3-case-grid"
              className="h-auto max-w-full flex-wrap gap-y-1"
              onChange={(v) => {
                setStatus(v as CasesStatusTab);
                setPage(1);
              }}
            />
          </div>
        </div>

        {!archived && <div className="flex flex-wrap items-center gap-2.5 rounded-eb-md bg-selected/70 px-3.5 py-2 text-[13px]">
          <Database aria-hidden="true" size={15} absoluteStrokeWidth strokeWidth={2} className="shrink-0 text-note-info" />
          <p className="min-w-0 flex-1 leading-5 text-ink">{notice}</p>
          {selectedCourse && (
            <Link
              className="shrink-0 rounded-eb-sm text-[12px] leading-4 font-medium whitespace-nowrap text-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              to={withQuery(buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId: selectedCourse.id }), { tab: "materials" })}
            >
              {t("g3.list.manageMaterials")}
            </Link>
          )}
        </div>}

        {managementError && <p role="alert" className="text-sm text-error-text">{t("g3.retention.failed")}</p>}
        {library}

        {!loading && !loadError && visible.length > pageSize && (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3">
            <ResultCount
              leadingLabel={t("g3.list.showing")}
              trailingLabel={t("g3.list.ofTotal", { count: visible.length })}
              shownCount={pageItems.length}
              pageSize={pageSize}
              pageSizeOptions={PAGE_SIZES}
              onPageSizeChange={(n) => {
                setPageSize(n);
                setPage(1);
              }}
              pageSizeLabel={t("g3.list.pageSize")}
            />
            <Pagination
              page={currentPage}
              pageCount={pageCount}
              onPageChange={setPage}
              labels={{
                nav: t("g3.list.pagination"),
                previous: t("g3.list.previous"),
                next: t("g3.list.next"),
                page: (n) => t("g3.list.page", { page: n }),
              }}
            />
          </div>
        )}
      </section>

      {pendingAction && (
        <Dialog
          balancedActions
          open
          type={pendingAction.action === "delete" ? "destructive" : "confirm"}
          title={t(`g3.retention.${pendingAction.action}`)}
          description={t(`g3.retention.${pendingAction.action}Hint`, { count: pendingAction.count })}
          cancelLabel={t("g2.common.cancel")}
          confirmLabel={t(`g3.retention.${pendingAction.action}`)}
          confirmDisabled={managing}
          onClose={() => !managing && setPendingAction(null)}
          onConfirm={() => void confirmManagement()}
        >
          <div className="space-y-1 wrap-anywhere">
            <p className="text-sm text-ink-secondary">{pendingAction.course}</p>
            <p className="font-medium text-ink">
              {t("g3.list.versionBadge", { version: pendingAction.selected.version ?? 1 })} · {pendingAction.selected.title}
            </p>
            {pendingAction.selected.id !== pendingAction.item.id && (
              <p className="text-sm text-ink-secondary">
                {t("g3.list.versionBadge", { version: pendingAction.item.version })} · {pendingAction.item.title}
              </p>
            )}
          </div>
        </Dialog>
      )}
      <Dialog
        balancedActions
        open={manualOpen}
        onClose={() => !creatingManual && setManualOpen(false)}
        width={600}
        title={t("g3.studio.manualProgress")}
        description={t("g3.studio.manualHelp")}
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              disabled={creatingManual}
              onClick={() => setManualOpen(false)}
            >
              {t("g3.studio.cancel")}
            </Button>
            <Button
              variant="primary"
              size="md"
              type="submit"
              form="manual-review-study-form"
              disabled={
                !canCreateManualReviewCase({
                  hasCourse: Boolean(manualCourseId),
                  title: manualTitle,
                  creating: creatingManual,
                })
              }
            >
              {t(creatingManual ? "g3.studio.creatingDraft" : "g3.studio.createDraft")}
            </Button>
          </>
        }
      >
        <form id="manual-review-study-form" noValidate onSubmit={handleCreateManualReview} className="flex flex-col gap-4">
          {!routeCourseId && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={manualCourseSelectId} className="text-[13.5px] leading-5 font-medium text-ink">
                {t("g3.studio.course")} *
              </label>
              <div className="flex h-10 items-center gap-2 rounded-eb-md border border-line-strong bg-surface px-3 focus-within:border-accent focus-within:shadow-eb-focus">
                <BookOpen aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-ink-secondary" />
                <select
                  id={manualCourseSelectId}
                  disabled={creatingManual}
                  value={manualCourseId}
                  onChange={(e) => setManualCourseId(e.target.value)}
                  className="min-w-0 flex-1 cursor-pointer bg-transparent text-[14px] leading-5 text-ink outline-none"
                >
                  <option value="" disabled>
                    {t("g3.studio.coursePlaceholder")}
                  </option>
                  {(activeCourses.length > 0 ? activeCourses : courses).map((c) => (
                    <option key={c.id} value={c.id}>
                      {formatStudioCourseLabel(c)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <Field
            label={`${t("caseReview.review.title")} *`}
            placeholder={t("caseReview.review.title")}
            value={manualTitle}
            maxLength={MANUAL_TITLE_MAX}
            disabled={creatingManual}
            onChange={(e) => {
              setManualTitle(e.target.value);
              if (manualErrorKey) setManualErrorKey(null);
            }}
            required
          />
          <Field
            label={t("caseReview.review.shortDesc")}
            placeholder={t("caseReview.review.shortDesc")}
            value={manualDescription}
            maxLength={1000}
            disabled={creatingManual}
            onChange={(e) => setManualDescription(e.target.value)}
          />
          <Field
            multiline
            label={t("caseReview.review.context")}
            placeholder={t("caseReview.review.context")}
            value={manualContext}
            disabled={creatingManual}
            onChange={(e) => setManualContext(e.target.value)}
          />
          <Field
            multiline
            label={t("caseReview.review.problem")}
            placeholder={t("caseReview.review.problem")}
            value={manualProblem}
            disabled={creatingManual}
            onChange={(e) => setManualProblem(e.target.value)}
          />

          {manualErrorKey && (
            <NoticeBanner tone="error" compact>
              {t(manualErrorKey)}
            </NoticeBanner>
          )}
        </form>
      </Dialog>

      <GenerationDialog
        open={generating !== null}
        materialCount={generating?.materialCount ?? 0}
        learningMode={generating?.request.learningMode}
        topicHint={generating?.request.topicHint}
      />
    </div>
  );
}
