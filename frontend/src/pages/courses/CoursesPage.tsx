import { academicYearLabel, matchesOffering, offeringLabel } from "@/pages/courses/courseLabel";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import {
  Archive,
  BookOpen,
  Pencil,
  Plus,
  RotateCw,
  X,
} from "lucide-react";
import {
  Button,
  CourseCard,
  Dialog,
  Field,
  FilterControl,
  Pagination,
  ResultCount,
  SearchField,
  SectionHeading,
  Toast,
  ToastRegion,
  cx,
  FOCUS_RING,
  type CourseNoteTone,
} from "@/components/ds";
import {
  CourseListSkeleton,
  EmptyState,
  ErrorState,
  NoResultsState,
} from "@/components/feedback";
import { httpStatusOf } from "@/pages/statistics/useLecturerCourseCases";
import { useAuthStore } from "@/stores/authStore";
import { initialsOf } from "@/layouts/shell/shellRoutes";
import { courseService, validateCourseModalInput, type Subject } from "@/services/courseService";
import { PATHS, buildPath } from "@/routes/paths";
import type { Course } from "@/types";
import {
  courseVisual,
  loadCourseInsights,
  summarize,
  type CourseInsights,
  type CourseSummary,
} from "@/pages/courses/courseInsights";
import { courseDisplayLabel } from "./Courses.helpers";

type StatusFilter = "all" | "active" | "inactive";
const PAGE_SIZES = [10, 20, 50];

function cardNote(
  s: CourseSummary,
  t: (k: string, o?: Record<string, unknown>) => string,
): { note?: string; tone: CourseNoteTone } {
  if (s.failed > 0) return { note: t("g2.courses.note.failedFiles", { count: s.failed }), tone: "error" };
  if (s.inProgress > 0) return { note: t("g2.courses.note.processingFiles", { count: s.inProgress }), tone: "info" };
  if (s.reviewed > 0) return { note: t("g2.courses.note.reviewedCases", { count: s.reviewed }), tone: "warning" };
  if (s.drafts > 0) return { note: t("g2.courses.note.draftCases", { count: s.drafts }), tone: "warning" };
  return { tone: "neutral" };
}

export function CourseFormDialog({
  mode,
  course,
  open,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  course?: Course;
  open: boolean;
  onClose: () => void;
  onSaved: (course: Course) => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(course?.name ?? "");
  const [section, setSection] = useState(course?.sectionCode ?? "");
  const [semester, setSemester] = useState(course?.semester ?? null);
  const [duplicateId, setDuplicateId] = useState<string>();
  const [year, setYear] = useState(course?.academicYear ?? null);
  const lastYear = Math.max(new Date().getFullYear() + 5, year ?? 0);
  const [code, setCode] = useState(course?.courseCode?.toUpperCase() ?? "");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [search, setSearch] = useState("");
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogFailed, setCatalogFailed] = useState(false);
  useEffect(() => {
    if (!open) return;
    let active = true;
    courseService.subjects().then(items => {
      if (active) { setSubjects(items); setCatalogFailed(false); }
    }).catch(() => { if (active) setCatalogFailed(true); }).finally(() => { if (active) setLoadingCatalog(false); });
    return () => { active = false; };
  }, [open]);
  const matches = subjects.filter(item =>
    (item.code + " " + item.name).toLowerCase().includes(search.trim().toLowerCase()));
  const [description, setDescription] = useState(course?.description ?? "");
  const [errors, setErrors] = useState<{ name?: string; code?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const validation = validateCourseModalInput({
      name,
      courseCode: code,
      description,
    });
    const next: typeof errors = {};
    if (validation.errors.name) {
      next.name = t(`g2.courses.createDialog.${validation.errors.name}`);
    }
    if (validation.errors.code) {
      next.code = t("g2.pickSubject");
    }
    const sectionCode = section.trim().toUpperCase() || null;
    if (sectionCode && !/^[A-Z0-9][A-Z0-9._-]{0,31}$/.test(sectionCode)) {
      next.form = t("g2.invalidSection");
    } else if ((mode === "create" || sectionCode || semester || course?.sectionCode || course?.semester)
        && (!sectionCode || !semester || !year)) {
      next.form = t("g2.requireOffering");
    }
    setDuplicateId(undefined);
    setErrors(next);
    if (!validation.valid || next.form) {
      requestAnimationFrame(() => document.getElementById(formId)?.querySelector<HTMLElement>('[aria-invalid=true], [role=alert]')?.scrollIntoView({ block: "nearest" }));
      return;
    }

    setSaving(true);
    try {
      const saved =
        mode === "edit" && course
          ? await courseService.updateCourse(course.id, {
              name: validation.payload.name,
              courseCode: validation.payload.courseCode,
              academicYear: year,
              sectionCode,
              semester,
              description: description.trim(),
            })
          : await courseService.createCourse({
              name: validation.payload.name,
              courseCode: validation.payload.courseCode,
              academicYear: year,
              sectionCode,
              semester,
              description: validation.payload.description,
            });
      onSaved(saved);
    } catch (err: unknown) {
      const status = isAxiosError(err) ? (err.response?.status ?? 0) : 0;
      if (status === 409 && isAxiosError(err) && err.response?.data?.code === "COURSE_OFFERING_EXISTS") {
        setErrors({ form: t("g2.duplicateOffering") });
        const normalize = (value?: string | null) => value?.replace(/\s/g, "").toUpperCase();
        const existing = await courseService.getMyCourses().catch(() => []);
        setDuplicateId(existing.find((item) =>
          item.active && item.id !== course?.id && normalize(item.courseCode) === normalize(code)
          && (item.sectionCode ?? null) === sectionCode && (item.semester ?? null) === semester
          && (item.academicYear ?? null) === year
        )?.id);
      } else if (status === 400 && isAxiosError(err) && err.response?.data?.message === "Select an active subject") {
        setCode("");
        setErrors({ form: t("g2.subjectUnavailable") });
        const updated = await courseService.subjects().catch(() => null);
        if (updated) setSubjects(updated);
        else setCatalogFailed(true);
      } else if (mode === "edit" && status === 409) {
        setErrors({ form: t("g2.courses.editDialog.archivedConflict") });
      } else {
        setErrors({
          form: t(mode === "edit" ? "g2.courses.editDialog.failed" : "g2.courses.createDialog.failed"),
        });
      }
    } finally {
      setSaving(false);
    }
  }

  const formId = mode === "edit" ? "edit-course-form" : "create-course-form";

  return (
    <Dialog
      balancedActions
      open={open}
      onClose={onClose}
      width={560}
      className="[&>h2]:pr-9 max-sm:p-4 [&>div:last-child>button]:min-h-11"
      title={t(mode === "edit" ? "g2.courses.editDialog.title" : "g2.courses.createDialog.title")}
      description={t(mode === "edit" ? "g2.courses.editDialog.description" : "g2.courses.createDialog.description")}
      actions={
        <>
          <Button variant="secondary" size="md" onClick={onClose}>
            {t("g2.common.cancel")}
          </Button>
          <Button variant="primary" size="md" type="submit" form={formId} disabled={saving || loadingCatalog || (catalogFailed && mode === "create")}>
            {t(
              mode === "edit"
                ? saving
                  ? "g2.courses.editDialog.saving"
                  : "g2.courses.editDialog.submit"
                : "g2.courses.createDialog.submit",
            )}
          </Button>
        </>
      }
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t("g2.common.close")}
        className={cx(
          "absolute top-4 right-4 max-sm:top-2 max-sm:right-2 flex size-11 cursor-pointer items-center justify-center rounded-eb-sm text-ink-secondary",
          FOCUS_RING,
        )}
      >
        <X aria-hidden="true" size={20} absoluteStrokeWidth strokeWidth={1.33} />
      </button>
      <form id={formId} noValidate onChange={() => { setDuplicateId(undefined); setErrors({}); }} onSubmit={submit} className="flex flex-col gap-3 sm:gap-4">
        <Field
          label={t("g2.courses.createDialog.name")}
          placeholder={t("g2.courses.createDialog.namePlaceholder")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          maxLength={200}
          required
        />
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="col-span-2 flex min-w-0 flex-col gap-2">
            <Field label={t("g2.subjectSearch")} value={search}
              onChange={event => { setSearch(event.target.value); setCode(""); }} />
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-ink">
              {t("g2.courses.createDialog.code")}
              <select value={code} required disabled={loadingCatalog || catalogFailed} aria-invalid={!!errors.code} onChange={event => setCode(event.target.value)}
                className="h-11 w-full min-w-0 truncate rounded-eb-md border border-line-strong bg-surface px-3 font-normal focus-visible:outline-2 focus-visible:outline-primary">
                <option value="">{t("g2.pickSubject")}</option>
                {code && !matches.some(item => item.code === code) && <option value={code}>{code}</option>}
                {matches.map(item => <option key={item.code} value={item.code}>{item.name.toUpperCase().startsWith(item.code + "-") ? item.name : item.code + " · " + item.name}</option>)}
              </select>
            </label>
            {(!loadingCatalog && (catalogFailed || !matches.length || errors.code)) && (
              <p role="status" className="text-sm text-error-text">
                {catalogFailed ? t("g2.subjectFailure") : !matches.length ? t("g2.subjectUnavailable") : errors.code}
              </p>
            )}
          </div>
          <Field
            label={t("g2.sectionCode")}
            placeholder="A01"
            value={section}
            onChange={(event) => setSection(event.target.value.toUpperCase())}
            maxLength={32}
            required={mode === "create" || !!course?.sectionCode}
          />
          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-ink">
            {t("g2.semester")}
            <select
              className="h-11 w-full min-w-0 truncate rounded-eb-md border border-line-strong bg-surface px-3 font-normal focus-visible:outline-2 focus-visible:outline-primary"
              value={semester ?? ""}
              required={mode === "create" || !!course?.semester}
              onChange={(event) => setSemester(Number(event.target.value) || null)}
            >
              <option value="">{t("g2.selectTerm")}</option>
              {[1, 2].map((number) => <option key={number} value={number}>{t("g2.termLabel", { number })}</option>)}
              <option value="3">{t("g2.summer")}</option>
            </select>
          </label>
          <label className="col-span-2 flex min-w-0 flex-col gap-1.5 text-sm font-medium text-ink">
            {t("g2.academicYear")}
            <select
              className="h-11 w-full min-w-0 truncate rounded-eb-md border border-line-strong bg-surface px-3 font-normal focus-visible:outline-2 focus-visible:outline-primary"
              value={year ?? ""}
              required={mode === "create" || !!course?.semester}
              onChange={(event) => setYear(Number(event.target.value) || null)}
            >
              <option value="">{t("g2.noYear")}</option>
              {Array.from({ length: lastYear - 1899 }, (_, index) => lastYear - index).map((start) => (
                <option key={start} value={start}>{academicYearLabel(start)}</option>
              ))}
            </select>
          </label>
        </div>
        <Field
          multiline
          label={t("g2.courses.createDialog.about")}
          placeholder={t("g2.courses.createDialog.aboutPlaceholder")}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
        />
        {errors.form && (
          <p role="alert" className="text-sm leading-5 text-error-text">
            {errors.form}
            {duplicateId && (
              <Link className={cx("ml-2 font-medium text-link underline", FOCUS_RING)}
                to={buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId: duplicateId })} onClick={onClose}>
                {t("g2.openOffering")}
              </Link>
            )}
          </p>
        )}
      </form>
    </Dialog>
  );
}

export function CoursesPage() {
  const { t, i18n } = useTranslation();
  // The card and confirmation title already name the course. Keep the full
  // accessible labels and only omit the repeated noun in compact actions.
  const courseSuffix = " " + t("g2.sources.course").toLocaleLowerCase(i18n.language);
  const actionLabel = (label: string) =>
    label.endsWith(courseSuffix) ? label.slice(0, -courseSuffix.length) : label;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const lecturerName = user?.fullName ?? "";
  const lecturerInitials = initialsOf(lecturerName);

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadErrorCode, setLoadErrorCode] = useState<number | undefined>(undefined);
  const [insights, setInsights] = useState<Record<string, CourseInsights>>({});

  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);

  const [previousParams, setPreviousParams] = useState(searchParams);
  if (previousParams !== searchParams) {
    setPreviousParams(searchParams);
    setSearch(searchParams.get("q") ?? "");
    setPage(1);
  }

  const [createOpen, setCreateOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [toArchive, setToArchive] = useState<Course | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  const [toRestore, setToRestore] = useState<Course | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const [feedbackToast, setFeedbackToast] = useState<{ title: string; message: string } | null>(null);

  const openArchiveId = useRef<string | null>(null);
  const openRestoreId = useRef<string | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!feedbackToast) return;
    const timer = window.setTimeout(() => setFeedbackToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [feedbackToast]);

  function openArchive(course: Course) {
    openArchiveId.current = course.id;
    setArchiveError(null);
    setToArchive(course);
  }

  function closeArchive() {
    openArchiveId.current = null;
    setToArchive(null);
  }

  function openRestore(course: Course) {
    openRestoreId.current = course.id;
    setRestoreError(null);
    setToRestore(course);
  }

  function closeRestore() {
    openRestoreId.current = null;
    setToRestore(null);
  }

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setLoadErrorCode(undefined);
    try {
      setCourses(await courseService.getMyCourses({ includeArchived: true }));
    } catch (error) {
      setLoadError(true);
      setLoadErrorCode(httpStatusOf(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    courseService
      .getMyCourses({ includeArchived: true })
      .then((list) => !cancelled && setCourses(list))
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadError(true);
        setLoadErrorCode(httpStatusOf(error));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const keyword = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      courses.filter(
        (c) =>
          (status === "all" || (status === "active") === c.active) &&
          (!keyword || matchesOffering(c, keyword, t) || c.name.toLowerCase().includes(keyword) || (c.courseCode ?? "").toLowerCase().includes(keyword)),
      ),
    [courses, status, keyword, t],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const missing = pageItems.filter((c) => !insights[c.id]).map((c) => c.id).join(",");
  useEffect(() => {
    if (!missing) return;
    let cancelled = false;
    void Promise.allSettled(missing.split(",").map(async (id) => [id, await loadCourseInsights(id)] as const)).then(
      (results) => {
        if (cancelled) return;
        const loaded = Object.fromEntries(results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])));
        setInsights((prev) => ({ ...prev, ...loaded }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [missing]);

  async function confirmArchive() {
    const course = toArchive;
    if (!course || archivingId) return;
    setArchivingId(course.id);
    setArchiveError(null);
    try {
      const result = await courseService.archiveCourse(course.id);
      if (!mounted.current) return;
      setCourses((prev) => prev.map((c) => (c.id === course.id ? { ...c, ...result, active: false } : c)));
      setFeedbackToast({
        title: t("g2.courses.archiveDialog.successTitle"),
        message: course.courseCode
          ? t("g2.courses.archiveDialog.successMessage", { code: course.courseCode, name: course.name })
          : course.name,
      });
      if (openArchiveId.current === course.id) closeArchive();
    } catch {
      if (!mounted.current || openArchiveId.current !== course.id) return;
      setArchiveError(t("g2.courses.archiveDialog.failed"));
    } finally {
      if (mounted.current) setArchivingId(null);
    }
  }

  async function confirmRestore() {
    const course = toRestore;
    if (!course || restoringId) return;
    setRestoringId(course.id);
    setRestoreError(null);
    try {
      const result = await courseService.restoreCourse(course.id);
      if (!mounted.current) return;
      setCourses((prev) => prev.map((c) => (c.id === course.id ? { ...c, ...result, active: true } : c)));
      setFeedbackToast({
        title: t("g2.courses.restoreDialog.successTitle"),
        message: t("g2.courses.restoreDialog.successMessage", { label: courseDisplayLabel(result) }),
      });
      if (openRestoreId.current === course.id) closeRestore();
    } catch (error) {
      if (!mounted.current || openRestoreId.current !== course.id) return;
      setRestoreError(t(isAxiosError(error) && error.response?.data?.code === "COURSE_OFFERING_EXISTS"
        ? "g2.duplicateOffering" : "g2.courses.restoreDialog.failed"));
    } finally {
      if (mounted.current) setRestoringId(null);
    }
  }

  const archiveSummary = toArchive
    ? insights[toArchive.id]
      ? summarize(insights[toArchive.id])
      : undefined
    : undefined;

  let listBody: ReactNode;
  if (loading) {
    listBody = <CourseListSkeleton loadingLabel={t("states.loading.courseList")} />;
  } else if (loadError) {
    listBody =
      loadErrorCode === 403 ? (
        <ErrorState
          title={t("states.forbidden.title")}
          description={t("states.forbidden.description")}
          errorCode={403}
          onRetry={() => void loadCourses()}
        />
      ) : (
        <ErrorState
          title={t("states.error.courses.title")}
          description={t("states.error.courses.description")}
          errorCode={loadErrorCode}
          onRetry={() => void loadCourses()}
        />
      );
  } else if (courses.length === 0) {
    listBody = (
      <EmptyState
        icon={BookOpen}
        title={t("states.empty.courses.title")}
        description={t("states.empty.courses.description")}
        action={{ label: t("states.empty.courses.action"), icon: Plus, onClick: () => setCreateOpen(true) }}
      />
    );
  } else if (filtered.length === 0) {
    listBody = (
      <NoResultsState
        keyword={search.trim()}
        title={t("states.noResults.courses.title")}
        description={t("states.noResults.courses.description", { keyword: search.trim() })}
        onClear={() => {
          setSearch("");
          setStatus("all");
        }}
      />
    );
  } else {
    listBody = (
      <>
        <ul className="flex flex-col gap-2.5">
          {pageItems.map((course) => {
            const index = courses.indexOf(course);
            const visual = courseVisual(index);
            const ins = insights[course.id];
            const s = ins ? summarize(ins) : undefined;
            const note = s ? cardNote(s, t) : { tone: "neutral" as const };
            const materialsPath = buildPath(PATHS.LECTURER.COURSE_MATERIALS, { courseId: course.id });

            return (
              <li key={course.id} className="min-w-0">
                <CourseCard
                  title={course.name.trim().toUpperCase()}
                  code={course.courseCode?.trim().toUpperCase() === course.name.trim().toUpperCase()
                    ? ""
                    : course.courseCode?.toUpperCase() ?? ""}
                  statusLabel={t(course.active ? "g2.courses.statusActive" : "g2.courses.statusInactive")}
                  statusTone={course.active ? "success" : "neutral"}
                  academicYear={offeringLabel(course)}
                  instructorName={lecturerName}
                  createdOn={!course.academicYear && Number.isFinite(Date.parse(course.createdAt))
                    ? t("g4.dashboard.createdOn", { date: new Date(course.createdAt).toLocaleDateString(i18n.language) })
                    : undefined}
                  instructorInitials={lecturerInitials}
                  thumbnailIcon={visual.icon}
                  thumbnailIconStrokeWidth={visual.stroke}
                  thumbnailTone={visual.tone}
                  documentsLabel={
                    s
                      ? t("g2.courses.documentsReady", { ready: s.ready, total: s.documents })
                      : course.materialsCount !== undefined
                        ? t("g2.courses.documentsReady", {
                            ready: course.materialsReady ?? 0,
                            total: course.materialsCount,
                          })
                        : ""
                  }
                  casesLabel={
                    s
                      ? s.cases > 0
                        ? t("g2.courses.cases", { count: s.cases })
                        : t("g2.courses.noCases")
                      : course.casesCount !== undefined
                        ? course.casesCount > 0
                          ? t("g2.courses.cases", { count: course.casesCount })
                          : t("g2.courses.noCases")
                        : ""
                  }
                  note={note.note}
                  noteTone={note.tone}
                  to={materialsPath}
                >
                  {course.active && (
                    <button
                      type="button"
                      onClick={() => setEditingCourse(course)}
                      aria-label={[t("g2.courses.editButton"), courseDisplayLabel(course)].join(" ")}
                      title={t("g2.courses.editButton")}
                      className={cx(
                        "flex min-h-11 flex-1 cursor-pointer gap-2 px-3 text-sm font-medium items-center justify-center rounded-eb-sm border border-line-soft bg-canvas text-ink-secondary transition-colors hover:bg-selected hover:text-link",
                        FOCUS_RING,
                      )}
                    >
                      <Pencil aria-hidden="true" size={17} strokeWidth={1.75} />
                      {actionLabel(t("g2.courses.editButton"))}
                    </button>
                  )}
                  {course.active ? (
                    <button
                      type="button"
                      onClick={() => openArchive(course)}
                      aria-label={t("g2.courses.archiveAction", { name: courseDisplayLabel(course) })}
                      title={t("g2.courses.archiveAction", { name: courseDisplayLabel(course) })}
                      className={cx(
                        "flex min-h-11 flex-1 cursor-pointer gap-2 px-3 text-sm font-medium items-center justify-center rounded-eb-sm border border-line-soft bg-canvas text-ink-secondary transition-colors hover:bg-selected hover:text-link",
                        FOCUS_RING,
                      )}
                    >
                      <Archive aria-hidden="true" size={17} strokeWidth={1.75} />
                      {actionLabel(t("g2.courses.archiveButton"))}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openRestore(course)}
                      aria-label={t("g2.courses.restoreAction", { name: courseDisplayLabel(course) })}
                      title={t("g2.courses.restoreAction", { name: courseDisplayLabel(course) })}
                      className={cx(
                        "flex min-h-11 flex-1 cursor-pointer gap-2 px-3 text-sm font-medium items-center justify-center rounded-eb-sm border border-line-soft bg-canvas text-link transition-colors hover:bg-selected",
                        FOCUS_RING,
                      )}
                    >
                      <RotateCw aria-hidden="true" size={17} strokeWidth={1.75} />
                      {actionLabel(t("g2.courses.restoreButton"))}
                    </button>
                  )}
                </CourseCard>
              </li>
            );
          })}
        </ul>
        {filtered.length > pageSize && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-eb-xl bg-surface p-5 shadow-eb-card">
            <ResultCount
              leadingLabel={t("g2.courses.resultLeading")}
              trailingLabel={t("g2.courses.resultTrailing", { count: filtered.length })}
              shownCount={pageItems.length}
              pageSize={pageSize}
              pageSizeOptions={PAGE_SIZES}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              pageSizeLabel={t("g2.courses.pageSizeLabel")}
            />
            <Pagination
              page={currentPage}
              pageCount={pageCount}
              onPageChange={setPage}
              labels={{
                nav: t("g2.courses.paginationNav"),
                previous: t("g2.courses.previousPage"),
                next: t("g2.courses.nextPage"),
                page: (n) => t("g2.courses.pageN", { page: n }),
              }}
            />
          </div>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="course-list-title" className="flex min-w-0 flex-1 flex-col gap-5">
        <div className="flex flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card">
          <SectionHeading
            id="course-list-title"
            className="max-sm:[&>button]:h-10 max-sm:[&>button]:w-full"
            title={t("g2.courses.listTitle")}
            count={!loading && !loadError ? filtered.length : undefined}
            actions={
              <Button variant="primary" size="sm" leadingIcon={Plus} onClick={() => setCreateOpen(true)}>
                {t("g2.courses.create")}
              </Button>
            }
          />
          <div className="flex flex-wrap items-center justify-between gap-3 max-sm:[&>*]:w-full">
            <SearchField
              className="w-full sm:w-72"
              label={t("g2.courses.searchLabel")}
              placeholder={t("g2.courses.searchPlaceholder")}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <FilterControl
              label={t("g2.courses.statusFilterLabel")}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as StatusFilter);
                setPage(1);
              }}
              options={[
                { value: "all", label: t("g2.courses.statusAll") },
                { value: "active", label: t("g2.courses.statusActive") },
                { value: "inactive", label: t("g2.courses.statusInactive") },
              ]}
            />
          </div>
        </div>
        {listBody}
      </section>

      {createOpen && (
        <CourseFormDialog
          mode="create"
          open
          onClose={() => setCreateOpen(false)}
          onSaved={(course) => {
            setCreateOpen(false);
            setCourses((prev) => [course, ...prev]);
            navigate(buildPath(PATHS.LECTURER.COURSE_DETAIL, { courseId: course.id }));
          }}
        />
      )}

      {editingCourse && (
        <CourseFormDialog
          key={editingCourse.id}
          mode="edit"
          course={editingCourse}
          open
          onClose={() => setEditingCourse(null)}
          onSaved={(updated) => {
            setEditingCourse(null);
            setCourses((prev) => prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)));
            setFeedbackToast({
              title: t("g2.courses.editDialog.successTitle"),
              message: t("g2.courses.editDialog.successMessage", { label: courseDisplayLabel(updated) }),
            });
          }}
        />
      )}

      <Dialog
        balancedActions
        className="[&>div:last-child>button]:min-h-11"
        open={toArchive !== null}
        onClose={closeArchive}
        type="destructive"
        title={t("g2.courses.archiveDialog.title")}
        description={
          toArchive && (
            <>
              {t("g2.courses.archiveDialog.message")}
              <br />
              {archiveSummary && toArchive.courseCode
                ? t("g2.courses.archiveDialog.summaryCounts", {
                    code: toArchive.courseCode,
                    name: toArchive.name,
                    documents: archiveSummary.documents,
                    cases: archiveSummary.cases,
                  })
                : courseDisplayLabel(toArchive)}
            </>
          )
        }
        cancelLabel={t("g2.common.cancel")}
        confirmLabel={actionLabel(t(
          archivingId !== null && archivingId === toArchive?.id
            ? "g2.courses.archiveDialog.pending"
            : "g2.courses.archiveButton",
        ))}
        onConfirm={() => void confirmArchive()}
        confirmDisabled={archivingId !== null}
      >
        {archiveError && (
          <p role="alert" className="text-sm leading-5 text-error-text">
            {archiveError}
          </p>
        )}
      </Dialog>

      <Dialog
        balancedActions
        className="[&>div:last-child>button]:min-h-11"
        open={toRestore !== null}
        onClose={closeRestore}
        title={toRestore ? t("g2.courses.restoreDialog.title", { name: courseDisplayLabel(toRestore) }) : ""}
        description={toRestore ? t("g2.courses.restoreDialog.message") : undefined}
        cancelLabel={t("g2.common.cancel")}
        confirmLabel={actionLabel(t(
          restoringId !== null && restoringId === toRestore?.id
            ? "g2.courses.restoreDialog.pending"
            : "g2.courses.restoreButton",
        ))}
        onConfirm={() => void confirmRestore()}
        confirmDisabled={restoringId !== null}
      >
        {restoreError && (
          <p role="alert" className="text-sm leading-5 text-error-text">
            {restoreError}
          </p>
        )}
      </Dialog>

      {feedbackToast && (
        <ToastRegion>
          <Toast
            type="success"
            title={feedbackToast.title}
            message={feedbackToast.message}
            onClose={() => setFeedbackToast(null)}
            closeLabel={t("g2.courses.archiveDialog.closeToast")}
          />
        </ToastRegion>
      )}
    </div>
  );
}
