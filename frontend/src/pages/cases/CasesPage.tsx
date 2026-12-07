/**
 * CasesPage — Giảng viên · Quản lý Case Study (Figma page EduBranch AI – Screens)
 * - 03.1 Quản lý Case Study [483:14030]: status + learning-mode analytics, case library grid
 * - 03.2 Đang sinh case nháp [483:14338]: progress dialog while POST /cases/generate runs
 * - 03.3 Sinh case thất bại [483:14666]: error toast with the real failure
 * Routes: /lecturer/cases and /lecturer/courses/:courseId/cases (course preselected).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookOpen, Database, GitBranch, Plus } from "lucide-react";
import { isAxiosError } from "axios";
import { Button, FilterControl, FOCUS_RING, Pagination, ResultCount, SearchField, StatusTabs, Toast, ToastRegion, cx } from "@/components/ds";
import {
  EmptyState,
  ErrorState,
  NoResultsState,
  SkeletonBlock,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/feedback";
import { caseService, type GenerateCaseRequest } from "@/services/caseService";
import { courseService } from "@/services/courseService";
import { materialService } from "@/services/materialService";
import { useAuthStore } from "@/stores/authStore";
import { initialsOf } from "@/layouts/shell/shellRoutes";
import { PATHS, buildPath } from "@/routes/paths";
import type { Case, CaseStatus, Course, TeachingMaterial } from "@/types";
import {
  CASE_STATUSES,
  STATUS_TAB_TONE,
  groupCaseFamilies,
  type CaseFamily,
} from "@/pages/cases/caseUi";
import { resolveGenerationErrorKey } from "@/pages/cases/aiStudioValidation";
import { CaseModePanel, CaseStatusPanel } from "@/pages/cases/components/CaseAnalytics";
import { CaseLibraryCard } from "@/pages/cases/components/CaseLibraryCard";
import { GenerationDialog } from "@/pages/cases/components/GenerationDialog";

export { groupCaseFamilies, type CaseFamily };

/** Router state AI Studio (07.7) passes when the lecturer clicks "Sinh bản nháp". */
export interface CaseGenerationState {
  generate: { request: GenerateCaseRequest; materialCount: number };
}

const PAGE_SIZES = [10, 20, 50];
export type CasesStatusTab = "ALL" | CaseStatus;

export interface VisibleCaseFamilyItem {
  family: CaseFamily;
  displayCase: Case;
}

/**
 * Resolves which deduplicated case card to display per family for a given status tab (`PX-A`):
 * - `ALL`: 1 card per family (`family.primary`)
 * - `PUBLISHED`: families whose `primary.status === "PUBLISHED"`, rendering `family.primary`
 * - `DRAFT` | `REVIEWED` | `APPROVED`: families whose `primary` OR `latestDraft` matches that status,
 *   rendering the matching version (`family.latestDraft` when filtering a draft alongside a `PUBLISHED` primary).
 */
export function filterCaseFamiliesByTab(
  families: CaseFamily[],
  tab: CasesStatusTab,
): VisibleCaseFamilyItem[] {
  if (tab === "ALL") {
    return families.map((family) => ({ family, displayCase: family.primary }));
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

function isGenerationState(state: unknown): state is CaseGenerationState {
  return typeof state === "object" && state !== null && "generate" in state;
}

export function CasesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { courseId: routeCourseId } = useParams<{ courseId: string }>();
  const user = useAuthStore((s) => s.user);
  const initials = initialsOf(user?.fullName);

  const [courses, setCourses] = useState<Course[]>([]);
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [nodeCounts, setNodeCounts] = useState<Record<string, number>>({});

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CasesStatusTab>("ALL");
  const [courseFilter, setCourseFilter] = useState(routeCourseId ?? "");
  const [chartCourse, setChartCourse] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);

  const [materials, setMaterials] = useState<TeachingMaterial[] | null>(null);

  const [generating, setGenerating] = useState<{ materialCount: number } | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const generationStarted = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const myCourses = await courseService.getMyCourses();
      setCourses(myCourses);
      setCases(await caseService.getCasesByCourses(myCourses.map((c) => c.id)));
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setCourseFilter(routeCourseId ?? "");
  }, [routeCourseId]);

  // 03.2 / 03.3: run the generation request handed over by AI Studio, once.
  useEffect(() => {
    if (generationStarted.current || !isGenerationState(location.state)) return;
    generationStarted.current = true;
    const { request, materialCount } = location.state.generate;
    navigate(location.pathname, { replace: true, state: null });
    setGenerationError(null);
    setGenerating({ materialCount });
    caseService
      .generateCase(request)
      .then((created) => navigate(buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: created.id })))
      .catch((error: unknown) => {
        const errStatus = isAxiosError(error) ? error.response?.status ?? 0 : 0;
        const data = isAxiosError(error)
          ? (error.response?.data as { code?: string; detail?: { code?: string } } | undefined)
          : undefined;
        const errorCode = data?.code ?? data?.detail?.code;
        setGenerationError(t(resolveGenerationErrorKey(errStatus, errorCode)));
      })
      .finally(() => setGenerating(null));
  }, [location.state, location.pathname, navigate, t]);

  // Material readiness notice for the selected course (03.1 "AI source notice").
  useEffect(() => {
    if (!courseFilter) {
      setMaterials(null);
      return;
    }
    let active = true;
    materialService
      .getMaterialsByCourse(courseFilter)
      .then((list) => active && setMaterials(list))
      .catch(() => active && setMaterials(null));
    return () => {
      active = false;
    };
  }, [courseFilter]);

  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);
  const courseOptions = useMemo(
    () => [
      { value: "", label: t("g3.list.allCourses") },
      ...courses.map((c) => ({ value: c.id, label: c.courseCode ? `${c.courseCode} · ${c.name}` : c.name })),
    ],
    [courses, t],
  );

  // Deduplicated 1-per-family primary list for Status & Mode analytics panels (never 6 duplicate rows!)
  const allFamilies = useMemo(() => groupCaseFamilies(cases), [cases]);
  const primaryCasesForAnalytics = useMemo(() => allFamilies.map((f) => f.primary), [allFamilies]);

  const scopedFamilies = useMemo(
    () => (courseFilter ? allFamilies.filter((f) => f.primary.courseId === courseFilter) : allFamilies),
    [allFamilies, courseFilter],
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

  // Node counts of the visible Branching cards (the list endpoint returns no tree).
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

  const selectedCourse = courseFilter ? courseById.get(courseFilter) : undefined;
  let notice = t("g3.list.notice");
  if (selectedCourse && materials && materials.length > 0) {
    const ready = materials.filter((m) => m.processingStatus === "COMPLETED").length;
    const failed = materials.filter((m) => m.processingStatus === "FAILED").length;
    const values = { code: selectedCourse.courseCode ?? selectedCourse.name, ready, total: materials.length, failed };
    notice = failed > 0 ? t("g3.list.noticeCourseFailed", values) : t("g3.list.noticeCourse", values);
  }

  const toStudio = () => navigate(PATHS.LECTURER.AI_STUDIO, { state: courseFilter ? { courseId: courseFilter } : undefined });

  let library;
  if (loading) {
    library = (
      <SkeletonRegion label={t("g3.list.loading")}>
        <div className="grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] gap-4 min-[1280px]:grid-cols-[repeat(3,minmax(0,1fr))] min-[1440px]:grid-cols-[repeat(4,minmax(0,1fr))]">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex min-w-0 flex-col gap-5 rounded-[14px] bg-canvas p-4">
              <SkeletonBlock height={160} />
              <SkeletonLine width="70%" />
              <SkeletonLine width="90%" />
              <SkeletonLine width="50%" size="sm" />
            </div>
          ))}
        </div>
      </SkeletonRegion>
    );
  } else if (loadError) {
    library = <ErrorState framed={false} className="self-center" title={t("g3.list.loadError")} onRetry={() => void load()} />;
  } else if (courses.length === 0) {
    library = (
      <EmptyState
        framed={false}
        className="self-center"
        icon={BookOpen}
        title={t("g3.list.noCoursesTitle")}
        description={t("g3.list.noCoursesDescription")}
        action={{ label: t("g3.list.goToCourses"), to: PATHS.LECTURER.COURSES }}
      />
    );
  } else if (scopedFamilies.length === 0) {
    library = (
      <EmptyState
        framed={false}
        className="self-center"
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
        className="self-center"
        keyword={search}
        onClear={() => {
          setSearch("");
          setStatus("ALL");
        }}
      />
    );
  } else {
    library = (
      <div
        id="g3-case-grid"
        role="tabpanel"
        className="grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] gap-4 min-[1280px]:grid-cols-[repeat(3,minmax(0,1fr))] min-[1440px]:grid-cols-[repeat(4,minmax(0,1fr))]"
      >
        {pageItems.map(({ family, displayCase: item }) => {
          const ver = item.version ?? 1;
          const siblingDraft =
            item.status === "PUBLISHED" && family.latestDraft && family.latestDraft.id !== item.id
              ? family.latestDraft
              : undefined;
          const siblingDraftVer = siblingDraft ? (siblingDraft.version ?? 1) : 1;

          return (
            <div key={item.id} className="relative min-w-0">
              <CaseLibraryCard
                item={item}
                courseName={courseById.get(item.courseId)?.name ?? ""}
                instructorInitials={initials}
                nodeCount={nodeCounts[item.id]}
              />
              <div className="absolute top-[22px] right-[22px] z-10 flex items-center gap-1.5">
                {siblingDraft && (
                  <Link
                    to={buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: siblingDraft.id })}
                    title={t("caseReview.bar.openDraftVersion")}
                    className={cx(
                      "pointer-events-auto inline-flex items-center gap-1 rounded-full bg-selected/95 px-2.5 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap text-link shadow-xs ring-1 ring-primary/30 transition-colors hover:bg-primary hover:text-ink-inverse",
                      FOCUS_RING,
                    )}
                  >
                    <span>
                      {t("g3.list.versionBadge", { version: siblingDraftVer })} · {t(`g3.status.${siblingDraft.status}`)}
                    </span>
                  </Link>
                )}
                <span className="pointer-events-none rounded-full bg-surface/95 px-2.5 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-ink shadow-xs ring-1 ring-line-soft">
                  {t("g3.list.versionBadge", { version: ver })}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-5">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 [&>*]:min-w-0 [&>*]:max-w-full [&>*]:overflow-hidden [&_.gap-14]:grid [&_.gap-14]:min-w-0 [&_.gap-14]:grid-cols-2 [&_.gap-14]:gap-6 xl:[&_.gap-14]:flex xl:[&_.gap-14]:flex-wrap xl:[&_.gap-14]:gap-14 [&_select]:max-w-[260px] min-[1440px]:grid-cols-[minmax(0,478fr)_minmax(0,678fr)]">
        <CaseStatusPanel cases={primaryCasesForAnalytics} />
        <CaseModePanel
          cases={primaryCasesForAnalytics}
          courseOptions={courseOptions}
          courseId={chartCourse}
          onCourseChange={setChartCourse}
        />
      </div>

      <section aria-labelledby="g3-library" className="flex min-w-0 max-w-full flex-col gap-5 rounded-eb-xl bg-surface p-5 shadow-eb-card">
        <div className="flex min-h-8 min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <h2 id="g3-library" className="text-[16px] leading-6 font-normal text-ink">
            {t("g3.list.library")}
          </h2>
          <div className="flex min-w-0 max-w-full flex-wrap items-center justify-end gap-3">
            <SearchField
              label={t("g3.list.search")}
              placeholder={t("g3.list.search")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <StatusTabs
              label={t("g3.list.statusTabs")}
              items={tabItems}
              value={status}
              panelId="g3-case-grid"
              className="max-w-full overflow-x-auto"
              onChange={(v) => {
                setStatus(v as CasesStatusTab);
                setPage(1);
              }}
            />
            <FilterControl
              variant="dense"
              label={t("g3.list.courseFilter")}
              options={courseOptions}
              value={courseFilter}
              className="max-w-full"
              onChange={(e) => {
                setCourseFilter(e.target.value);
                setPage(1);
              }}
            />
            <Button variant="primary" size="sm" leadingIcon={Plus} iconStrokeWidth={1.7} onClick={toStudio}>
              {t("g3.list.create")}
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-[10px] bg-selected px-3.5 py-2.5">
          <Database aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={2} className="shrink-0 text-note-info" />
          <p className="min-w-0 flex-1 text-[14px] leading-5 text-ink">{notice}</p>
          {selectedCourse && (
            <Link
              className="shrink-0 rounded-eb-sm text-[12px] leading-4 font-medium whitespace-nowrap text-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              to={buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: selectedCourse.id })}
            >
              {t("g3.list.manageMaterials")}
            </Link>
          )}
        </div>

        {library}

        {!loading && !loadError && visible.length > pageSize && (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <ResultCount
              leadingLabel={t("g3.list.showing")}
              trailingLabel={t("g3.list.ofTotal", { count: visible.length })}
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

      <GenerationDialog open={generating !== null} materialCount={generating?.materialCount ?? 0} />
      {generationError && (
        <ToastRegion>
          <Toast
            type="error"
            width={480}
            title={t("g3.generation.failedTitle")}
            message={generationError}
            onClose={() => setGenerationError(null)}
            closeLabel={t("g3.generation.close")}
          />
        </ToastRegion>
      )}
    </div>
  );
}
