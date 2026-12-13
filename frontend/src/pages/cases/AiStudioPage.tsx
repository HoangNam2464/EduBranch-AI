/**
 * AiStudioPage — Giảng viên · AI Studio (3-step wizard, OPD-006)
 * - 07.6 Bước 1 Khóa học và chế độ [483:16515]
 * - 07.5 Bước 2 Chủ đề và tài liệu [483:16602]
 * - 07.7 Bước 3 Xác nhận cấu hình [483:16702]
 * Route: /lecturer/ai-studio. Data: GET /courses, GET /courses/:id/materials.
 * "Sinh bản nháp" hands the request to the Case Study list (03.2 / 03.3), which calls
 * POST /cases/generate and opens the editor of the created DRAFT.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { ArrowLeft, BookOpen, Check, CircleCheck, FileText, GitBranch, SquarePen } from "lucide-react";
import { AiOriginBadge, Field, FOCUS_RING, NoticeBanner, OptionCard, cx } from "@/components/ds";
import { ErrorState, SkeletonBlock, SkeletonLine, SkeletonRegion } from "@/components/feedback";
import { caseService, type GenerateCaseRequest } from "@/services/caseService";
import { courseService } from "@/services/courseService";
import { materialService } from "@/services/materialService";
import { PATHS, buildPath, withQuery } from "@/routes/paths";
import type { Course, TeachingMaterial } from "@/types";
import type { CaseGenerationState } from "@/pages/cases/CasesPage";
import { ConfigRow, StepRow, StudioCard, WizardActions, type StepState } from "@/pages/cases/components/StudioParts";
import { canAdvanceStudioStep, isMaterialReady, restoreStudioRequest, studioSourceSignature, type StudioStep } from "@/pages/cases/aiStudioValidation";
import { CourseQuickSwitcher } from "@/pages/courses/components/CourseQuickSwitcher";
import { RagSourceDrawer } from "@/pages/materials/components/RagSourceDrawer";

type Step = StudioStep;
/** Branching Study & Review Study use AI generation (DEC-01 A); Manual mode creates a REVIEW_STUDY draft (D-07 A). */
export type StudioMode = "BRANCHING" | "REVIEW" | "MANUAL";
export const MANUAL_TITLE_MAX = 500;

export function createStudioIdempotencyKey(): string {
  return `studio-${crypto.randomUUID()}`;
}

export function formatStudioCourseLabel(course: Pick<Course, "name" | "courseCode">): string {
  return course.courseCode ? `${course.courseCode} · ${course.name}` : course.name;
}

export function resolveInitialStudioCourseId(
  stateCourseId?: string | null,
  queryCourseId?: string | null,
): string {
  const fromState = (stateCourseId ?? "").trim();
  if (fromState) return fromState;
  return (queryCourseId ?? "").trim();
}

export function toggleAllReadyMaterials(readyIds: string[], selectedReadyIds: string[]): string[] {
  if (readyIds.length === 0) return [];
  const allSelected = readyIds.every((id) => selectedReadyIds.includes(id));
  return allSelected ? [] : [...readyIds];
}

export function buildStudioGenerateRequest(params: {
  courseId: string;
  mode: Exclude<StudioMode, "MANUAL">;
  materialIds: string[];
  topic: string;
  idempotencyKey?: string;
}): GenerateCaseRequest {
  const trimmedTopic = params.topic.trim();
  return {
    courseId: params.courseId,
    learningMode: params.mode === "REVIEW" ? "REVIEW_STUDY" : "BRANCHING_STUDY",
    materialIds: params.materialIds,
    topicHint: trimmedTopic || undefined,
    idempotencyKey: params.idempotencyKey ?? createStudioIdempotencyKey(),
  };
}

export function canCreateManualReviewCase(params: {
  hasCourse: boolean;
  title: string;
  creating?: boolean;
}): boolean {
  const trimmed = params.title.trim();
  return params.hasCourse && !params.creating && trimmed.length >= 1 && trimmed.length <= MANUAL_TITLE_MAX;
}

export function resolveManualCreateErrorKey(error: unknown): string {
  if (!isAxiosError(error)) return "caseReview.errors.generic";
  if (!error.response) return "caseReview.errors.network";
  switch (error.response.status) {
    case 400:
      return "caseReview.errors.invalid";
    case 403:
      return "caseReview.errors.forbidden";
    case 404:
      return "caseReview.errors.notFound";
    case 409:
      return "caseReview.errors.conflict";
    default:
      return "caseReview.errors.generic";
  }
}

function stepState(index: number, step: Step): StepState {
  if (index < step) return "done";
  return index === step ? "current" : "upcoming";
}

export function AiStudioPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const preselected = resolveInitialStudioCourseId(
    (location.state as { courseId?: string } | null)?.courseId,
    searchParams.get("courseId"),
  );
  const [restored] = useState(() =>
    restoreStudioRequest(preselected, (location.state as { failedRequest?: GenerateCaseRequest } | null)?.failedRequest),
  );
  const courseSelectId = useId();

  const [step, setStep] = useState<Step>(1);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [courseId, setCourseId] = useState(preselected);
  const [mode, setMode] = useState<StudioMode>(restored?.learningMode === "REVIEW_STUDY" ? "REVIEW" : "BRANCHING");
  const [manualTitle, setManualTitle] = useState("");
  const [creatingManual, setCreatingManual] = useState(false);
  const creatingManualRef = useRef(false);
  const [createErrorKey, setCreateErrorKey] = useState<string | null>(null);
  const [topic, setTopic] = useState(restored?.topicHint ?? "");
  const [materials, setMaterials] = useState<TeachingMaterial[] | null>(null);
  const [materialsError, setMaterialsError] = useState(false);
  const [materialsReload, setMaterialsReload] = useState(0);
  const [selected, setSelected] = useState<string[]>(restored?.materialIds ?? []);
  const [inspectMaterialId, setInspectMaterialId] = useState<string | null>(null);

  const hasDraft = Boolean(topic.trim() || manualTitle.trim() || selected.length);
  useEffect(() => {
    if (!hasDraft) return;
    const warnOnReload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnOnReload);
    return () => window.removeEventListener("beforeunload", warnOnReload);
  }, [hasDraft]);

  async function loadCourses() {
    setLoading(true);
    setLoadError(false);
    try {
      setCourses(await courseService.getMyCourses());
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCourses();
  }, []);

  useEffect(() => {
    if (courseId !== restored?.courseId) setSelected([]);
    setMaterials(null);
    setMaterialsError(false);
    if (!courseId) return;
    let active = true;
    materialService
      .getMaterialsByCourse(courseId)
      .then((list) => active && setMaterials(list))
      .catch(() => active && setMaterialsError(true));
    return () => {
      active = false;
    };
  }, [courseId, materialsReload, restored]);

  const course = courses.find((c) => c.id === courseId);
  const readyMaterials = useMemo(() => (materials ?? []).filter(isMaterialReady), [materials]);
  const readyMaterialIds = useMemo(() => readyMaterials.map((m) => m.id), [readyMaterials]);
  const selectedReadyIds = useMemo(() => {
    const readySet = new Set(readyMaterialIds);
    return selected.filter((id) => readySet.has(id));
  }, [selected, readyMaterialIds]);
  const selectedMaterials = useMemo(
    () => (materials ?? []).filter((m) => selectedReadyIds.includes(m.id)),
    [materials, selectedReadyIds],
  );
  const allReadySelected = readyMaterialIds.length > 0 && selectedReadyIds.length === readyMaterialIds.length;
  const stepLabels = [t("g3.studio.step1"), t("g3.studio.step2"), t("g3.studio.step3")];
  const selectedKeySignature = studioSourceSignature(selectedReadyIds);
  const idempotencyKey = useMemo(
    () => {
      if (
        restored?.idempotencyKey &&
        restored.courseId === courseId &&
        restored.learningMode === (mode === "REVIEW" ? "REVIEW_STUDY" : "BRANCHING_STUDY") &&
        restored.topicHint === topic.trim() &&
        studioSourceSignature(restored.materialIds) === selectedKeySignature
      ) return restored.idempotencyKey;
      return createStudioIdempotencyKey();
    },
    [restored, courseId, mode, topic, selectedKeySignature],
  );

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleToggleAllReady() {
    setSelected(toggleAllReadyMaterials(readyMaterialIds, selectedReadyIds));
  }

  function generate() {
    if (!course || mode === "MANUAL" || !topic.trim() || selectedReadyIds.length === 0) return;
    const state: CaseGenerationState = {
      generate: {
        request: buildStudioGenerateRequest({
          courseId: course.id,
          mode,
          materialIds: selectedReadyIds,
          topic,
          idempotencyKey,
        }),
        materialCount: selectedReadyIds.length,
        materialNames: selectedMaterials.map((material) => material.originalFilename),
      },
    };
    navigate(PATHS.LECTURER.CASES, { state });
  }

  async function createManualReviewCase() {
    if (!course || !canCreateManualReviewCase({ hasCourse: true, title: manualTitle, creating: creatingManualRef.current })) return;
    creatingManualRef.current = true;
    setCreatingManual(true);
    setCreateErrorKey(null);
    try {
      const created = await caseService.createCase({
        courseId: course.id,
        learningMode: "REVIEW_STUDY",
        title: manualTitle.trim(),
      });
      navigate(buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: created.id }));
    } catch (error) {
      setCreateErrorKey(resolveManualCreateErrorKey(error));
    } finally {
      creatingManualRef.current = false;
      setCreatingManual(false);
    }
  }

  if (loading) {
    return (
      <SkeletonRegion label={t("g3.studio.loading")}>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,678fr)_minmax(0,478fr)]">
          <div className="flex flex-col gap-4 rounded-eb-xl bg-surface p-5">
            <SkeletonLine width="40%" />
            <SkeletonBlock height={40} />
            <SkeletonBlock height={78} />
            <SkeletonBlock height={78} />
          </div>
          <div className="flex flex-col gap-4 rounded-eb-xl bg-surface p-5">
            <SkeletonLine width="50%" />
            <SkeletonBlock height={52} />
            <SkeletonBlock height={52} />
          </div>
        </div>
      </SkeletonRegion>
    );
  }
  if (loadError) return <ErrorState className="self-center" title={t("g3.studio.loadError")} onRetry={() => void loadCourses()} />;

  const isManual = mode === "MANUAL";
  const isReviewAi = mode === "REVIEW";
  const modeLabel = mode === "BRANCHING" ? t("g3.mode.BRANCHING_STUDY") : t("g3.mode.REVIEW_STUDY");
  const topicValue = topic.trim();

  function canSelectStudioStep(targetStep: Step): boolean {
    if (isManual || targetStep === step) return false;
    if (targetStep === 1) return true;
    const step1Valid = canAdvanceStudioStep({
      step: 1,
      hasCourse: Boolean(course),
      topic: topicValue,
      selectedMaterialIds: selectedReadyIds,
      readyMaterialIds,
    });
    if (targetStep === 2) return step > 2 || step1Valid;
    const step2Valid = canAdvanceStudioStep({
      step: 2,
      hasCourse: Boolean(course),
      topic: topicValue,
      selectedMaterialIds: selectedReadyIds,
      readyMaterialIds,
    });
    return step1Valid && step2Valid;
  }

  const config = (
    <StudioCard title={t("g3.studio.config")}>
      <dl className="flex flex-col gap-[23px]">
        <ConfigRow label={t("g3.studio.configCourse")}>
          {course ? formatStudioCourseLabel(course) : t("g3.studio.notSelected")}
        </ConfigRow>
        <ConfigRow label={t("g3.studio.configMode")}>{modeLabel}</ConfigRow>
        {isManual ? (
          <ConfigRow label={t("caseReview.review.title")}>
            {manualTitle.trim() || t("g3.studio.notEntered")}
          </ConfigRow>
        ) : (
          <>
            <ConfigRow label={t("g3.studio.configTopic")}>{step >= 2 && topicValue ? topicValue : t("g3.studio.notEntered")}</ConfigRow>
            <ConfigRow label={t("g3.studio.configMaterials")}>
              {selectedReadyIds.length > 0 ? t("g3.studio.materialsSelected", { count: selectedReadyIds.length }) : t("g3.studio.notSelected")}
            </ConfigRow>
          </>
        )}
      </dl>
      {!isManual && <AiDraftNote />}
    </StudioCard>
  );

  const backHref = course
    ? withQuery(buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId: course.id }), { tab: "cases" })
    : PATHS.LECTURER.CASES;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-eb-xl bg-surface px-4 py-2.5 shadow-eb-card">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <Link
            to={backHref}
            className={cx(
              "inline-flex shrink-0 items-center gap-1.5 rounded-eb-md px-2 py-1 text-[13px] leading-5 font-medium whitespace-nowrap text-ink-secondary transition-colors hover:bg-canvas hover:text-ink",
              FOCUS_RING,
            )}
          >
            <ArrowLeft aria-hidden="true" size={15} strokeWidth={1.75} />
            <span>{t("g3.studio.back")}</span>
          </Link>
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-line" />
          <CourseQuickSwitcher
            courseId={courseId}
            courseCode={course?.courseCode}
            courseName={course?.name}
            courses={courses}
            placeholderLabel={t("g3.studio.coursePlaceholder")}
            onSelectCourse={(nextId) => setCourseId(nextId)}
          />
        </div>
        <AiOriginBadge type="draft">{t("g3.studio.title")}</AiOriginBadge>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,678fr)_minmax(0,478fr)]">
        <div className="flex flex-col gap-5">
          {step === 1 && (
            <StudioCard title={t("g3.studio.step1")} gap="gap-5">
              <p className="text-[14px] leading-5 text-ink-secondary">{t("g3.studio.intro")}</p>
              <div className="flex flex-col gap-2">
                <label htmlFor={courseSelectId} className="text-[14px] leading-5 text-ink">
                  {t("g3.studio.course")} *
                </label>
                <div className="flex h-10 items-center gap-2 rounded-eb-md border border-line-strong bg-surface px-3 transition-[box-shadow,border-color] focus-within:border-accent focus-within:shadow-eb-focus">
                  <BookOpen aria-hidden="true" size={16} absoluteStrokeWidth strokeWidth={1.7} className="shrink-0 text-ink-secondary" />
                  <select
                    id={courseSelectId}
                    disabled={creatingManual}
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className={cx(
                      "min-w-0 flex-1 cursor-pointer appearance-none bg-transparent text-[14px] leading-5 outline-none",
                      courseId ? "text-ink" : "text-ink-secondary",
                    )}
                  >
                    <option value="" disabled>
                      {t("g3.studio.coursePlaceholder")}
                    </option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {formatStudioCourseLabel(c)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Immediate Step 1 course material readiness feedback for AI modes */}
                {course && !isManual && materials !== null && (
                  readyMaterials.length === 0 ? (
                    <NoticeBanner
                      tone="warning"
                      compact
                      className="mt-1"
                      actions={
                        <Link
                          to={buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: course.id })}
                          className={cx(
                            "inline-flex shrink-0 items-center rounded-eb-sm bg-surface px-2.5 py-1 text-[12px] leading-4 font-medium whitespace-nowrap text-link shadow-xs hover:underline",
                            FOCUS_RING,
                          )}
                        >
                          {t("g3.list.manageMaterials")}
                        </Link>
                      }
                    >
                      {materials.length === 0 ? t("g3.studio.materialsEmpty") : t("g3.studio.materialsNeedReady")}
                    </NoticeBanner>
                  ) : (
                    <div
                      role="status"
                      className="mt-1 flex items-center justify-between gap-2 rounded-eb-lg bg-canvas px-3.5 py-2 text-[12px] leading-4 text-ink-secondary"
                    >
                      <span className="flex items-center gap-1.5">
                        <CircleCheck aria-hidden="true" size={14} className="shrink-0 text-success" />
                        <span>
                          {t("g2.courses.documentsReady", {
                            ready: readyMaterials.length,
                            total: materials.length,
                          })}
                        </span>
                      </span>
                      <Link
                        to={buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: course.id })}
                        className={cx("font-medium whitespace-nowrap text-link hover:underline", FOCUS_RING)}
                      >
                        {t("g2.courses.details.materials")}
                      </Link>
                    </div>
                  )
                )}
              </div>

              <div role="radiogroup" aria-label={t("g3.studio.modeLabel")} className="flex flex-col gap-3">
                <p className="text-[12px] leading-4 font-medium text-ink">{t("g3.studio.modeLabel")} *</p>
                <OptionCard
                  optionKey={<GitBranch size={17} />}
                  selected={mode === "BRANCHING"}
                  disabled={creatingManual}
                  onSelect={() => {
                    setMode("BRANCHING");
                    setCreateErrorKey(null);
                  }}
                >
                  {t("g3.studio.modeBranching")}
                </OptionCard>
                <OptionCard
                  optionKey={<BookOpen size={17} />}
                  selected={mode === "REVIEW"}
                  disabled={creatingManual}
                  onSelect={() => {
                    setMode("REVIEW");
                    setCreateErrorKey(null);
                  }}
                >
                  {t("g3.studio.modeReview")}
                </OptionCard>
                <OptionCard
                  optionKey={<SquarePen size={17} />}
                  selected={mode === "MANUAL"}
                  disabled={creatingManual}
                  onSelect={() => {
                    setMode("MANUAL");
                    setCreateErrorKey(null);
                  }}
                >
                  {t("g3.studio.modeManual")}
                </OptionCard>
              </div>
              {isManual && (
                <div className="flex flex-col gap-3">
                  <Field
                    label={`${t("caseReview.review.title")} *`}
                    placeholder={t("caseReview.review.title")}
                    value={manualTitle}
                    maxLength={MANUAL_TITLE_MAX}
                    disabled={creatingManual}
                    onChange={(e) => {
                      setManualTitle(e.target.value);
                      if (createErrorKey) setCreateErrorKey(null);
                    }}
                  />
                  {createErrorKey && (
                    <NoticeBanner tone="error" compact>
                      {t(createErrorKey)}
                    </NoticeBanner>
                  )}
                </div>
              )}
            </StudioCard>
          )}

          {step === 2 && (
            <>
              <StudioCard title={t("g3.studio.step2")} gap="gap-6">
                <Field
                  multiline
                  label={`${t("g3.studio.topic")} *`}
                  placeholder={t("g3.studio.topicPlaceholder")}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </StudioCard>
              <StudioCard title={`${t("g3.studio.materials")} *`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12px] leading-4 text-ink-secondary">
                    {t("g3.studio.materialsSelected", { count: selectedReadyIds.length })}
                  </p>
                  {readyMaterials.length > 1 && (
                    <button
                      type="button"
                      aria-pressed={allReadySelected}
                      onClick={handleToggleAllReady}
                      className={cx(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-eb-md border px-2.5 py-1 text-[12px] leading-4 font-medium whitespace-nowrap transition-colors",
                        allReadySelected
                          ? "border-primary bg-selected text-link"
                          : "border-line bg-surface text-ink hover:bg-canvas",
                        FOCUS_RING,
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cx(
                          "inline-flex size-3.5 items-center justify-center rounded-[3px] border",
                          allReadySelected ? "border-primary bg-primary text-ink-inverse" : "border-line-strong bg-surface",
                        )}
                      >
                        {allReadySelected && <Check size={10} strokeWidth={2.2} />}
                      </span>
                      <span>
                        {t("g4.common.all")} ({selectedReadyIds.length}/{readyMaterials.length})
                      </span>
                    </button>
                  )}
                </div>
                {materialsError ? (
                  <ErrorState framed={false} className="self-center" title={t("g3.studio.materialsError")} onRetry={() => setMaterialsReload((current) => current + 1)} />
                ) : materials === null ? (
                  <p role="status" className="text-sm text-ink-secondary">{t("common.loading")}</p>
                ) : materials.length === 0 ? (
                  <div className="flex flex-col items-start gap-2 rounded-eb-lg bg-canvas p-3">
                    <p className="text-[14px] leading-5 text-ink-secondary">{t("g3.studio.materialsEmpty")}</p>
                    {course && (
                      <Link
                        to={buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: course.id })}
                        className="text-[13px] font-medium text-link underline underline-offset-2"
                      >
                        {t("g3.list.manageMaterials")}
                      </Link>
                    )}
                  </div>
                ) : (
                  <>
                    <ul className="flex flex-col gap-3">
                      {(materials ?? []).map((m) => (
                        <MaterialRow
                          key={m.id}
                          material={m}
                          checked={selectedReadyIds.includes(m.id)}
                          onToggle={() => toggle(m.id)}
                          onInspect={() => setInspectMaterialId(m.id)}
                        />
                      ))}
                    </ul>
                    {materials !== null && readyMaterials.length === 0 && course && (
                      <div className="flex flex-col items-start gap-2 rounded-eb-lg bg-canvas p-3">
                        <p className="text-[13px] leading-5 text-ink-secondary">{t("g3.studio.materialsNeedReady")}</p>
                        <Link
                          to={buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: course.id })}
                          className="text-[13px] font-medium text-link underline underline-offset-2"
                        >
                          {t("g3.list.manageMaterials")}
                        </Link>
                      </div>
                    )}
                  </>
                )}
                <NoticeBanner tone="info" compact>
                  {t(isReviewAi ? "g3.studio.noteReview" : "g3.studio.note")}
                </NoticeBanner>
              </StudioCard>
            </>
          )}

          {step === 3 && (
            <>
              <StudioCard title={t("g3.studio.confirmTitle")} gap="gap-6">
                <dl className="flex flex-col gap-6">
                  <ConfigRow label={t("g3.studio.configCourse")}>
                    {course ? formatStudioCourseLabel(course) : ""}
                  </ConfigRow>
                  <ConfigRow label={t("g3.studio.configMode")}>{modeLabel}</ConfigRow>
                  <ConfigRow label={t("g3.studio.configTopic")}>{topicValue || t("g3.studio.notEntered")}</ConfigRow>
                  <ConfigRow label={t("g3.studio.configMaterials")}>
                    {selectedMaterials.length > 0
                      ? t("g3.studio.materialsSummary", {
                          count: selectedMaterials.length,
                          names: selectedMaterials.map((m) => m.originalFilename).join(", "),
                        })
                      : t("g3.studio.noMaterials")}
                  </ConfigRow>
                </dl>
              </StudioCard>
              <StudioCard title={t("g3.studio.after")}>
                <ol className="flex flex-col gap-[23px]">
                  {[
                    t("g3.studio.after1"),
                    t(isReviewAi ? "g3.studio.after2Review" : "g3.studio.after2"),
                    t(isReviewAi ? "g3.studio.after3Review" : "g3.studio.after3"),
                    t("g3.studio.after4"),
                  ].map((label, i) => (
                    <StepRow key={label} index={i + 1} state="plain">
                      {label}
                    </StepRow>
                  ))}
                </ol>
              </StudioCard>
            </>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <StudioCard title={t("g3.studio.steps")}>
            <ol aria-label={t("g3.studio.steps")} className="flex flex-col gap-3">
              {(isManual ? stepLabels.slice(0, 1) : stepLabels).map((label, i) => {
                const targetStep = (i + 1) as Step;
                return (
                  <StepRow
                    key={label}
                    index={targetStep}
                    state={stepState(targetStep, step)}
                    onSelect={canSelectStudioStep(targetStep) ? () => setStep(targetStep) : undefined}
                  >
                    {label}
                  </StepRow>
                );
              })}
            </ol>
            {!isManual && step === 3 && <AiDraftNote />}
          </StudioCard>
          {(isManual || step < 3) && config}
        </div>
      </div>

      <WizardActions
        status={t(isManual ? "g3.studio.manualProgress" : `g3.studio.footer${step}`)}
        secondaryLabel={isManual || step === 1 ? t("g3.studio.cancel") : t("g3.studio.previous")}
        onSecondary={() => (isManual || step === 1 ? navigate(backHref) : setStep((s) => (s - 1) as Step))}
        primaryLabel={isManual
          ? t(creatingManual ? "g3.studio.creatingDraft" : "g3.studio.createDraft")
          : t(step === 3 ? "g3.studio.generate" : "g3.studio.next")}
        primaryDisabled={
          isManual
            ? !canCreateManualReviewCase({
                hasCourse: Boolean(course),
                title: manualTitle,
                creating: creatingManual,
              })
            : !canAdvanceStudioStep({
                step,
                hasCourse: Boolean(course),
                topic: topicValue,
                selectedMaterialIds: selectedReadyIds,
                readyMaterialIds,
              })
        }
        onPrimary={() => {
          if (isManual) {
            void createManualReviewCase();
          } else if (step === 3) {
            generate();
          } else {
            setStep((s) => (s + 1) as Step);
          }
        }}
      />

      <RagSourceDrawer
        open={inspectMaterialId !== null}
        onClose={() => setInspectMaterialId(null)}
        courseId={courseId}
        materialId={inspectMaterialId}
      />
    </div>
  );
}

function AiDraftNote() {
  const { t } = useTranslation();
  return (
    <div className="flex items-start gap-2 rounded-eb-lg bg-selected p-3">
      <AiOriginBadge type="draft">{t("g3.aiDraft")}</AiOriginBadge>
      <p className="min-w-0 flex-1 text-[12px] leading-4 text-link">{t("g3.studio.aiDraftNote")}</p>
    </div>
  );
}

function MaterialRow({
  material,
  checked,
  onToggle,
  onInspect,
}: {
  material: TeachingMaterial;
  checked: boolean;
  onToggle: () => void;
  onInspect: () => void;
}) {
  const { t } = useTranslation();
  const ready = isMaterialReady(material);
  const id = useId();

  return (
    <li>
      <div
        className={cx(
          "flex flex-wrap items-center justify-between gap-3 rounded-eb-lg border px-3.5 py-3 transition-colors",
          checked ? "border-primary bg-selected" : "border-line-soft bg-surface",
        )}
      >
        <label
          htmlFor={id}
          className={cx(
            "relative flex min-w-0 grow basis-64 items-center gap-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
            ready ? "cursor-pointer" : "cursor-not-allowed",
          )}
        >
          <input id={id} type="checkbox" className="absolute inset-0 h-full w-full cursor-[inherit] opacity-0" checked={checked} disabled={!ready} onChange={onToggle} />
          <span
            aria-hidden="true"
            className={cx(
              "inline-flex size-[18px] shrink-0 items-center justify-center rounded-[4px] border-[1.5px]",
              checked ? "border-primary bg-primary text-ink-inverse" : "border-line-strong bg-surface",
            )}
          >
            {checked && <Check size={12} absoluteStrokeWidth strokeWidth={2.09} />}
          </span>
          <FileText aria-hidden="true" size={18} absoluteStrokeWidth strokeWidth={1.7} className="shrink-0 text-link" />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className={cx("min-w-0 [overflow-wrap:anywhere] text-[14px] leading-5 font-medium", ready ? "text-ink" : "text-ink-secondary")}>
              {material.originalFilename}
            </span>
            {ready && (
              <span className="text-[12px] leading-4 text-ink-secondary">
                {[
                  t("g2.materials.chunks", { count: material.chunkCount ?? 0 }),
                  (material.extractedPages ?? 0) > 0
                    ? `${t("ragInspector.metrics.pages")}: ${material.extractedPages}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </span>
        </label>

        {ready ? (
          <button
            type="button"
            onClick={onInspect}
            aria-label={t("g2.materials.openSources", { name: material.originalFilename })}
            className={cx(
              "inline-flex min-h-9 max-w-full cursor-pointer items-center gap-1.5 rounded-eb-md border border-line bg-surface px-2.5 py-1 text-[12px] leading-4 font-medium text-link transition-colors hover:bg-canvas",
              FOCUS_RING,
            )}
          >
            <FileText aria-hidden="true" size={12} strokeWidth={1.75} />
            <span>{t("shell.titles.materialSources")}</span>
          </button>
        ) : (
          <span className="min-w-0 text-[12px] leading-4 text-ink-secondary">
            {material.processingStatus === "FAILED"
              ? t("g3.studio.materialFailed")
              : material.processingStatus === "COMPLETED"
                ? t("g3.studio.materialNoChunks")
                : t("g3.studio.materialNotReady")}
          </span>
        )}
      </div>
    </li>
  );
}
