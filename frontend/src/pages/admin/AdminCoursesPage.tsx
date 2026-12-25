import { isAxiosError } from "axios";
import { courseService, type Subject } from "@/services/courseService";
import { ThumbnailIcon } from "@/components/ds/courseParts";
import { THUMBNAIL_TONES } from "@/components/ds/courseTones";
import { courseVisual } from "@/pages/courses/courseInsights";
import { useAdminSearch } from "./useAdminSearch";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Archive,
  BookOpen,
  ChevronRight,
  FileText,
  GitBranch,
  RotateCw,
  X,
} from "lucide-react";
import {
  Button,
  Field,
  Dialog,
  FilterControl,
  FOCUS_RING,
  Pagination,
  SearchField,
  SectionHeading,
  StatusPill,
  Toast,
  ToastRegion,
  cx,
} from "@/components/ds";
import { EmptyState, ErrorState, SkeletonRegion } from "@/components/feedback";
import { adminService, type AdminCourseItem } from "@/services/adminService";
import { mapAdminHttpErrorToKey } from "@/pages/admin/adminErrorHelper";
import { PATHS, withQuery } from "@/routes/paths";

function SubjectCatalog() {
  const { t } = useTranslation();
  const [items, setItems] = useState<Subject[]>([]);
  const [selected, setSelected] = useState("");
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [item, setItem] = useState<Subject>({ code: "", name: "", active: true });

  useEffect(() => {
    let active = true;
    courseService.subjects().then(list => { if (active) { setItems(list); setReady(true); } })
      .catch(() => { if (active) setMessage("g2.subjectFailure"); });
    return () => { active = false; };
  }, []);

  const duplicate = !selected && items.some(s => s.code === item.code);
  async function save() {
    if (!ready || pending || duplicate) return;
    setPending(true);
    setMessage("");
    try {
      const saved = await courseService.saveSubject(item);
      setItems(prev => [...prev.filter(s => s.code !== saved.code), saved].sort((a,b) => a.code.localeCompare(b.code)));
      setSelected(saved.code);
      setItem(saved);
      setMessage("g2.subjectSaved");
    } catch {
      setMessage("g2.subjectFailure");
    } finally {
      setPending(false);
    }
  }

  return (
    <details className="min-w-0 rounded-eb-xl bg-surface p-5 shadow-eb-card">
      <summary className={`cursor-pointer font-semibold text-ink ${FOCUS_RING}`}>{t("g2.subjects")}{ready && <span className="ml-2 text-sm font-normal text-ink-secondary">({items.length})</span>}</summary>
      <form onSubmit={e => { e.preventDefault(); void save(); }} className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-ink sm:col-span-2">
          {t("g2.pickSubject")}
          <select className="h-11 min-w-0 w-full truncate rounded-eb-md border border-line-strong bg-surface px-3 font-normal focus-visible:outline-2 focus-visible:outline-primary"
            value={selected} disabled={!ready || pending} onChange={e => {
              setSelected(e.target.value);
              setMessage("");
              setItem(items.find(s => s.code === e.target.value) ?? { code: "", name: "", active: true });
            }}>
            <option value="">{t("g2.subjectNew")}</option>
            {items.map(s => <option value={s.code} key={s.code}>{s.code} · {s.name}</option>)}
          </select>
        </label>
        <Field label={t("g2.courses.createDialog.code")} value={item.code} maxLength={32}
          required disabled={!!selected || pending} pattern="[A-Z0-9][A-Z0-9._\-]{0,31}"
          error={duplicate ? t("g2.pickSubject") : undefined}
          onChange={e => setItem({ ...item, code: e.target.value.trim().toUpperCase() })} />
        <Field label={t("g2.subjectName")} value={item.name} minLength={2} maxLength={200}
          required disabled={pending} onChange={e => setItem({ ...item, name: e.target.value })} />
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={item.active} disabled={pending}
            onChange={e => setItem({ ...item, active: e.target.checked })} />
          {t("g2.subjectActive")}
        </label>
        <Button type="submit" disabled={!ready || pending || duplicate}>{t("g2.subjectSave")}</Button>
        {message && <p role="status" className="text-sm text-ink sm:col-span-2">{t(message)}</p>}
      </form>
    </details>
  );
}

export function AdminCoursesPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  const [courses, setCourses] = useState<AdminCourseItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const query = useAdminSearch(search);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [previousParams, setPreviousParams] = useState(searchParams);
  if (previousParams !== searchParams) {
    setPreviousParams(searchParams);
    const paramQ = searchParams.get("q") ?? "";
    setSearch(paramQ);
    setCurrentPage(1);
  }

  const [selectedCourse, setSelectedCourse] = useState<AdminCourseItem | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    mode: "archive" | "restore";
    course: AdminCourseItem;
  } | null>(null);
  const [conflictId, setConflictId] = useState<string>();
  const [actionSaving, setActionSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; title: string } | null>(null);

  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((k) => k + 1);
  }, []);

  useEffect(() => {
    if (query === null) return;
    let cancelled = false;
    adminService
      .getCourses({
        search: query || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        page: currentPage,
        size: pageSize,
      })
      .then((res) => {
        if (cancelled) return;
        setLoadError(null);
        const list = res.courses ?? [];
        setCourses(list);
        setTotalCount(Number.isFinite(res.total) ? res.total : list.length);
        setSelectedCourse((prev) => {
          if (!prev || query) return list[0] ?? null;
          return list.find((c) => c.id === prev.id) ?? list[0] ?? null;
        });
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(mapAdminHttpErrorToKey(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, statusFilter, currentPage, reloadToken]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredCourses = useMemo(() => {
    let result = [...courses];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.courseCode && c.courseCode.toLowerCase().includes(q)) ||
          c.lecturerName.toLowerCase().includes(q),
      );
    }
    if (statusFilter !== "ALL") {
      result = result.filter((c) => c.status === statusFilter);
    }
    return result;
  }, [courses, search, statusFilter]);

  const selectedCover = courseVisual(Math.max(0, filteredCourses.findIndex((course) => course.id === selectedCourse?.id)));

  function adminCourseLabel(course: AdminCourseItem): string {
    return course.courseCode && course.courseCode.trim().toUpperCase() !== course.name.trim().toUpperCase() ? `${course.courseCode} · ${course.name}` : course.name;
  }

  async function executeCourseAction() {
    if (!confirmAction || actionSaving) return;
    setActionSaving(true);
    const { mode, course } = confirmAction;
    try {
      const updated =
        mode === "archive"
          ? await adminService.archiveCourse(course.id)
          : await adminService.restoreCourse(course.id);
      const nextStatus = updated.status;
      setCourses((prev) =>
        prev.map((item) => (item.id === course.id ? { ...item, status: nextStatus } : item)),
      );
      setSelectedCourse((prev) =>
        prev && prev.id === course.id ? { ...prev, status: nextStatus } : prev,
      );
      setConfirmAction(null);
      setToast({
        type: "success",
        title: t(
          mode === "archive" ? "g6.courses.toast.archiveSuccess" : "g6.courses.toast.restoreSuccess",
          { name: adminCourseLabel(course) },
        ),
      });
      setReloadToken((k) => k + 1);
    } catch (err) {
      if (mode === "restore" && isAxiosError(err) && err.response?.data?.code === "COURSE_OFFERING_EXISTS") {
        setConflictId(course.id);
        return;
      }
      setToast({
        type: "error",
        title: t("g6.courses.toast.actionError"),
      });
    } finally {
      setActionSaving(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-5 pb-6">
      <SubjectCatalog />
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        <section
          aria-labelledby="admin-courses-heading"
          className="flex min-w-0 flex-1 flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SectionHeading
              id="admin-courses-heading"
              className="sr-only" title={t("g6.courses.header")}
              count={!loading && !loadError ? totalCount : undefined}
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <SearchField
                className="w-full sm:w-60"
                label={t("g6.courses.searchPlaceholder")}
                placeholder={t("g6.courses.searchPlaceholder")}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
              <FilterControl
                label={t("g6.courses.filterStatusAria")}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "ALL", label: t("g6.courses.filterStatus.all") },
                  { value: "ACTIVE", label: t("g6.courses.filterStatus.active") },
                  { value: "ARCHIVED", label: t("g6.courses.filterStatus.archived") },
                ]}
              />
            </div>
          </div>

          {loading ? (
            <SkeletonRegion label={t("g6.courses.loading")} className="flex flex-col gap-2.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-12 w-full rounded-eb-md bg-canvas" />
              ))}
            </SkeletonRegion>
          ) : loadError ? (
            <ErrorState framed={false} title={t("g6.courses.loadErrorTitle")} description={t(loadError)} onRetry={reload} />
          ) : filteredCourses.length === 0 ? (
            <EmptyState
              framed={false}
              icon={BookOpen}
              title={t("g6.courses.emptyFilteredTitle")}
              description={t("g6.courses.emptyFilteredDescription")}
            />
          ) : (
            <div className="flex flex-col gap-3">
              <div className="@container/list overflow-x-auto rounded-eb-md">
                <table className="w-full table-fixed text-left text-[13.5px]">
                  <thead className="@max-xl/list:sr-only bg-surface-muted text-[12px] font-semibold text-ink-secondary">
                    <tr>
                      <th className="rounded-l-eb-md px-3 py-2.5 whitespace-nowrap">
                        {t("g5.common.course")} &amp; {t("shell.roles.lecturer")}
                      </th>
                      <th className="hidden w-[84px] px-2.5 py-2.5 text-right whitespace-nowrap sm:table-cell">
                        {t("g6.users.kpi.students")}
                      </th>
                      <th className="w-[74px] px-2.5 py-2.5 text-right whitespace-nowrap">{t("g6.courses.detail.materials")}</th>
                      <th className="w-[86px] px-2.5 py-2.5 text-right whitespace-nowrap">{t("g6.courses.detail.cases")}</th>
                      <th className="w-[108px] px-2.5 py-2.5 whitespace-nowrap">{t("g6.users.columns.status")}</th>
                      <th className="w-[52px] rounded-r-eb-md px-3 py-2.5 text-right whitespace-nowrap 2xl:w-[156px]">
                        <span className="sr-only 2xl:not-sr-only">{t("g6.users.columns.action")}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {filteredCourses.map((c, index) => {
                      const cover = courseVisual(index);
                      const isSelected = selectedCourse?.id === c.id;
                      const isArchived = c.status === "ARCHIVED";
                      const actionLabel = isArchived
                        ? t("g6.courses.action.restore")
                        : t("g6.courses.action.archive");
                      return (
                        <tr
                          key={c.id}
                          onClick={() => setSelectedCourse(c)}
                          className={cx(
                            "cursor-pointer transition-colors @max-xl/list:grid @max-xl/list:grid-cols-2 @max-xl/list:items-center @max-xl/list:gap-2 @max-xl/list:py-3 @max-xl/list:[&>td]:p-0 @max-xl/list:[&>td]:text-left",
                            isSelected ? "bg-selected/75" : "hover:bg-surface-hover",
                          )}
                        >
                          <td className="px-3 py-2.5 @max-xl/list:col-span-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedCourse(c);
                              }}
                              className={cx(
                                "flex w-full min-w-0 cursor-pointer items-center gap-3 text-left",
                                FOCUS_RING,
                              )}
                            >
                              <span className={cx("grid h-16 w-24 shrink-0 place-items-center rounded-eb-md max-sm:h-12 max-sm:w-14", THUMBNAIL_TONES[cover.tone].box)}>
                                <ThumbnailIcon icon={cover.icon} size={30} strokeWidth={cover.stroke} tone={cover.tone} />
                              </span>
                              <span className="flex min-w-0 flex-col gap-2">
                                <span className="flex min-w-0 flex-wrap items-center gap-2">
                                  {c.courseCode ? (
                                    <StatusPill tone="info" size="xs" weight="medium">
                                      {c.courseCode}
                                    </StatusPill>
                                  ) : (
                                    <span className="shrink-0 text-[12px] font-normal text-ink-secondary">
                                      {t("g6.courses.noCode")}
                                    </span>
                                  )}
                                  <span className="min-w-0 wrap-anywhere font-medium text-ink" title={c.name}>
                                    {c.name}
                                  </span>
                                </span>
                                <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-[12px] text-ink-secondary">
                                  <span className="wrap-anywhere">{c.lecturerName}</span>
                                  {c.errorCount && c.errorCount > 0 ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-medium whitespace-nowrap text-error-text">
                                        {t("g6.courses.stats.indexingError", { count: c.errorCount })}
                                      </span>
                                    </>
                                  ) : null}
                                </span>
                              </span>
                            </button>
                          </td>
                          <td className="hidden px-2.5 py-2.5 text-right whitespace-nowrap tabular-nums text-ink-secondary @xl/list:table-cell">
                            {c.studentsCount ?? 0}
                          </td>
                          <td className="px-2.5 py-2.5 text-right whitespace-nowrap tabular-nums text-ink-secondary">
                            <span className="@xl/list:hidden">{t("g6.courses.detail.materials")} </span>{c.materialsReady}/{c.materialsCount}
                          </td>
                          <td
                            className="px-2.5 py-2.5 text-right whitespace-nowrap tabular-nums"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link
                              to={withQuery(PATHS.ADMIN.CASES, { courseId: c.id })}
                              className={cx(
                                "inline-flex items-center justify-end gap-1.5 rounded-eb-sm px-1.5 py-0.5 font-semibold text-link hover:bg-selected/70 hover:underline",
                                FOCUS_RING,
                              )}
                            >
                              <span className="@xl/list:hidden">{t("g6.courses.detail.cases")} </span>{c.casesCount}
                            </Link>
                          </td>
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <StatusPill tone={isArchived ? "neutral" : "success"} size="xs">
                              {isArchived ? t("g6.courses.status.archived") : t("g6.courses.filterStatus.active")}
                            </StatusPill>
                          </td>
                          <td
                            className="px-3 py-2.5 text-right @max-xl/list:col-span-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              aria-label={`${actionLabel}: ${c.name}`}
                              title={actionLabel}
                              onClick={() =>
                                setConfirmAction({
                                  mode: isArchived ? "restore" : "archive",
                                  course: c,
                                })
                              }
                              className={cx(
                                "inline-flex min-h-8 max-w-full cursor-pointer items-center justify-center gap-1.5 rounded-eb-md border border-line bg-canvas px-2.5 text-[12px] font-medium text-ink transition-colors hover:bg-surface-hover",
                                FOCUS_RING,
                              )}
                            >
                              {isArchived ? (
                                <RotateCw size={14} className="shrink-0 text-link" aria-hidden="true" />
                              ) : (
                                <Archive size={14} className="shrink-0 text-ink-secondary" aria-hidden="true" />
                              )}
                              <span className="hidden @max-xl/list:inline 2xl:inline">{actionLabel}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalCount > pageSize && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3 text-[13px] tabular-nums text-ink-secondary">
                  <span>
                    {t("g6.courses.pagination.showing", {
                      shown: filteredCourses.length,
                      total: totalCount,
                    })}
                  </span>
                  <Pagination
                    page={currentPage}
                    pageCount={Math.max(1, Math.ceil(totalCount / pageSize))}
                    onPageChange={setCurrentPage}
                    labels={{
                      nav: t("g3.list.pagination"),
                      previous: t("g6.courses.pagination.prev"),
                      next: t("g6.courses.pagination.next"),
                      page: (n) => t("g3.list.page", { page: n }),
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {selectedCourse && (
          <aside className="flex w-full shrink-0 flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card xl:w-[324px] 2xl:w-[360px]">
            <div className="grid h-36 place-items-center rounded-eb-lg bg-primary text-ink-inverse">
              <ThumbnailIcon icon={selectedCover.icon} size={64} strokeWidth={selectedCover.stroke} tone="primary" />
            </div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedCourse.courseCode && <StatusPill tone="info">{selectedCourse.courseCode}</StatusPill>}
                  <StatusPill tone={selectedCourse.status === "ARCHIVED" ? "neutral" : "success"}>
                    {selectedCourse.status === "ARCHIVED"
                      ? t("g6.courses.status.archived")
                      : t("g6.courses.filterStatus.active")}
                  </StatusPill>
                </div>
                <h3 className="font-display text-[16px] leading-6 font-semibold text-ink">
                  {selectedCourse.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className={cx("cursor-pointer rounded-eb-sm p-1 text-ink-secondary hover:bg-canvas hover:text-ink", FOCUS_RING)}
                aria-label={t("g6.courses.detail.close")}
              >
                <X size={16} />
              </button>
            </div>

            {selectedCourse.description && (
              <p className="text-[13px] leading-5 text-ink-secondary">{selectedCourse.description}</p>
            )}

            <div className="grid grid-cols-2 gap-2 rounded-eb-lg bg-canvas p-3 text-center sm:grid-cols-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11.5px] text-ink-secondary">{t("g6.users.kpi.students")}</span>
                <span className="text-[16px] font-semibold tabular-nums text-ink">
                  {selectedCourse.studentsCount ?? 0}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 sm:border-l sm:border-line-soft">
                <span className="text-[11.5px] text-ink-secondary">{t("g6.courses.detail.materials")}</span>
                <span className="text-[16px] font-semibold tabular-nums text-ink">
                  {selectedCourse.materialsReady}/{selectedCourse.materialsCount}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 sm:border-x sm:border-line-soft">
                <span className="text-[11.5px] text-ink-secondary">{t("g6.courses.detail.cases")}</span>
                <span className="text-[16px] font-semibold tabular-nums text-ink">{selectedCourse.casesCount}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11.5px] text-ink-secondary">{t("g6.courses.detail.attempts")}</span>
                <span className="text-[16px] font-semibold tabular-nums text-ink">
                  {selectedCourse.attemptsCount ?? 0}
                </span>
              </div>
            </div>

            <dl className="flex flex-col divide-y divide-line-soft border-t border-line-soft pt-2 text-[13px]">
              <div className="flex items-center justify-between gap-2 py-2">
                <dt className="text-ink-secondary">{t("g6.courses.detail.lecturerLabel")}</dt>
                <dd className="wrap-anywhere font-medium text-ink">{selectedCourse.lecturerName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2">
                <dt className="text-ink-secondary">{t("g6.courses.detail.statusLabel")}</dt>
                <dd className="font-medium text-ink">
                  {selectedCourse.status === "ARCHIVED"
                    ? t("g6.courses.status.archived")
                    : t("g6.courses.filterStatus.active")}
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-1.5 border-t border-line-soft pt-3 text-[13px]">
              <div className="flex items-center justify-between rounded-eb-md bg-canvas px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText size={16} className="shrink-0 text-ink-secondary" />
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium text-ink">{t("g6.courses.detail.navMaterials")}</span>
                    <span className="wrap-anywhere text-[12px] text-ink-secondary">
                      {t("g6.courses.detail.navMaterialsSub", {
                        count: selectedCourse.materialsCount,
                        ready: selectedCourse.materialsReady,
                        errorPart: selectedCourse.errorCount
                          ? t("g6.courses.detail.navMaterialsError", { count: selectedCourse.errorCount })
                          : "",
                      })}
                    </span>
                  </div>
                </div>
              </div>

              <Link
                to={withQuery(PATHS.ADMIN.CASES, { courseId: selectedCourse.id })}
                className={cx(
                  "flex items-center justify-between rounded-eb-md bg-canvas px-3 py-2.5 transition-colors hover:bg-surface-hover",
                  FOCUS_RING,
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <GitBranch size={16} className="shrink-0 text-primary" />
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium text-ink">{t("g6.courses.detail.navCases")}</span>
                    <span className="text-[12px] text-ink-secondary">
                      {t("g6.courses.detail.navCasesSub", { count: selectedCourse.casesCount })}
                    </span>
                  </div>
                </div>
                <ChevronRight size={15} className="shrink-0 text-ink-secondary" />
              </Link>
            </div>

            <div className="border-t border-line-soft pt-3">
              <Button
                variant="secondary"
                size="sm"
                className="w-full justify-center"
                leadingIcon={selectedCourse.status === "ARCHIVED" ? RotateCw : Archive}
                onClick={() =>
                  setConfirmAction({
                    mode: selectedCourse.status === "ARCHIVED" ? "restore" : "archive",
                    course: selectedCourse,
                  })
                }
              >
                {selectedCourse.status === "ARCHIVED"
                  ? t("g6.courses.action.restore")
                  : t("g6.courses.action.archive")}
              </Button>
            </div>
          </aside>
        )}
      </div>

      <Dialog
        open={confirmAction !== null}
        onClose={() => {
          if (!actionSaving) { setConfirmAction(null); setConflictId(undefined); }
        }}
        type={confirmAction?.mode === "archive" ? "destructive" : undefined}
        title={
          confirmAction
            ? t(
                confirmAction.mode === "archive"
                  ? "g6.courses.dialog.archiveTitle"
                  : "g6.courses.dialog.restoreTitle",
                { name: adminCourseLabel(confirmAction.course) },
              )
            : ""
        }
        description={
          confirmAction
            ? t(
                confirmAction.mode === "archive"
                  ? "g6.courses.dialog.archiveDescription"
                  : "g6.courses.dialog.restoreDescription",
              )
            : undefined
        }
        cancelLabel={t("g6.courses.dialog.cancel")}
        confirmLabel={
          confirmAction
            ? t(
                confirmAction.mode === "archive"
                  ? actionSaving
                    ? "g6.courses.dialog.archivePending"
                    : "g6.courses.dialog.archiveConfirm"
                  : actionSaving
                    ? "g6.courses.dialog.restorePending"
                    : "g6.courses.dialog.restoreConfirm",
              )
            : undefined
        }
        onConfirm={() => void executeCourseAction()}
        confirmDisabled={actionSaving || !!conflictId}
      >
        {conflictId && <p role="alert" className="mt-3 text-sm text-error-text">{t("g2.duplicateOffering")}</p>}
      </Dialog>

      {toast && (
        <ToastRegion>
          <Toast type={toast.type} title={toast.title} onClose={() => setToast(null)} />
        </ToastRegion>
      )}
    </div>
  );
}
