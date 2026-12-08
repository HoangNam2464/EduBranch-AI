/**
 * Admin · Khóa học toàn hệ thống — Figma page EduBranch AI – Screens, frame 10.5 (535:7402).
 *
 * Real data integration with BE-032 (`adminService.getCourses`, `adminService.archiveCourse`,
 * `adminService.restoreCourse`) with confirmation dialogs and nullable `courseCode` handling.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Archive,
  BookOpen,
  ChevronRight,
  Database,
  FileText,
  GitBranch,
  Layers,
  RotateCw,
  Shield,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Dialog,
  FilterControl,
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

function adminCourseLabel(course: AdminCourseItem): string {
  return course.courseCode ? `${course.courseCode} · ${course.name}` : course.name;
}

export function AdminCoursesPage() {
  const { t } = useTranslation();

  const [courses, setCourses] = useState<AdminCourseItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  // Filters & Selection
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedCourse, setSelectedCourse] = useState<AdminCourseItem | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Archive / Restore Confirmation Modal & Toast
  const [confirmAction, setConfirmAction] = useState<{
    mode: "archive" | "restore";
    course: AdminCourseItem;
  } | null>(null);
  const [actionSaving, setActionSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; title: string } | null>(null);

  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    adminService
      .getCourses({
        search: search.trim() || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        page: currentPage,
        size: pageSize,
      })
      .then((res) => {
        if (cancelled) return;
        setCourses(res.courses ?? []);
        setTotalCount(res.total ?? 0);
        setSelectedCourse((prev) => {
          if (prev && res.courses?.some((c) => c.id === prev.id)) {
            return res.courses.find((c) => c.id === prev.id) ?? null;
          }
          return res.courses?.[0] ?? null;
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
  }, [search, statusFilter, currentPage, reloadToken]);

  const filteredCourses = useMemo(() => {
    let result = [...courses];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.courseCode ?? "").toLowerCase().includes(q) ||
          c.lecturerName.toLowerCase().includes(q),
      );
    }
    if (statusFilter !== "ALL") {
      result = result.filter((c) => c.status === statusFilter);
    }
    return result;
  }, [courses, search, statusFilter]);

  async function executeCourseAction() {
    if (!confirmAction || actionSaving) return;
    const { mode, course } = confirmAction;
    setActionSaving(true);
    try {
      const res =
        mode === "archive"
          ? await adminService.archiveCourse(course.id)
          : await adminService.restoreCourse(course.id);
      const nextStatus = res.status;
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
    } catch {
      setToast({
        type: "error",
        title: t("g6.courses.toast.actionError"),
      });
    } finally {
      setActionSaving(false);
    }
  }

  const courseIcons = [Shield, Layers, Database, TrendingUp, BookOpen, Users];

  return (
    <div className="flex flex-1 flex-col gap-5 pb-6">
      {/* Main Split Layout: Cohesive Left Courses Management Card + Right Detail Panel */}
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        {/* Left Column: Unified Management Card (Toolbar + Course List + Pagination) */}
        <section
          aria-labelledby="admin-courses-heading"
          className="flex min-w-0 flex-1 flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card"
        >
          <SectionHeading
            id="admin-courses-heading"
            title={t("g6.courses.header")}
            count={!loading && !loadError ? totalCount : undefined}
            actions={
              <div className="flex flex-wrap items-center justify-end gap-3">
                <SearchField
                  className="w-full sm:w-[240px]"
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
            }
          />

          {loading ? (
            <SkeletonRegion label={t("g6.courses.loading")} className="flex flex-col gap-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-28 w-full rounded-eb-lg bg-canvas p-4" />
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
              {filteredCourses.map((c, idx) => {
                const IconComp = courseIcons[idx % courseIcons.length];
                const isSelected = selectedCourse?.id === c.id;

                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCourse(c)}
                    className={cx(
                      "group relative flex cursor-pointer flex-col gap-3 rounded-eb-lg p-4 transition-colors",
                      isSelected
                        ? "bg-selected/60 ring-1 ring-primary"
                        : "bg-canvas hover:bg-surface-hover",
                    )}
                  >
                    {/* Top Row: Status and Code */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cx(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap",
                          c.status === "ARCHIVED"
                            ? "bg-surface text-ink-secondary"
                            : "bg-success-bg text-success-text",
                        )}
                      >
                        <span
                          className={cx(
                            "size-1.5 rounded-full",
                            c.status === "ARCHIVED" ? "bg-ink-muted" : "bg-success",
                          )}
                        />
                        {c.status === "ARCHIVED"
                          ? t("g6.courses.status.archived")
                          : t("g6.courses.status.teaching")}
                      </span>
                      {c.courseCode ? (
                        <StatusPill tone="info">{c.courseCode}</StatusPill>
                      ) : null}
                    </div>

                    {/* Middle Row: Icon & Info */}
                    <div className="flex items-center gap-4">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-eb-lg bg-selected text-primary">
                        <IconComp size={20} strokeWidth={1.75} />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <h3 className="truncate text-[15px] font-semibold text-ink transition-colors group-hover:text-primary">
                          {c.name}
                        </h3>
                        <p className="text-[13px] text-ink-secondary">{c.lecturerName}</p>
                      </div>
                    </div>

                    {/* Bottom Row: Stats, warnings & Archive/Restore action */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-2.5 text-[12px] tabular-nums text-ink-secondary">
                      <div className="flex flex-wrap items-center gap-4">
                        <span>
                          {t("g6.courses.stats.materials", {
                            ready: c.materialsReady,
                            total: c.materialsCount,
                          })}
                        </span>
                        <span>{t("g6.courses.stats.cases", { count: c.casesCount })}</span>
                        {c.errorCount && c.errorCount > 0 ? (
                          <span className="font-medium text-error-text">
                            {t("g6.courses.stats.indexingError", { count: c.errorCount })}
                          </span>
                        ) : null}
                      </div>

                      <div onClick={(e) => e.stopPropagation()}>
                        {c.status === "ARCHIVED" ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            leadingIcon={RotateCw}
                            onClick={() => setConfirmAction({ mode: "restore", course: c })}
                          >
                            {t("g6.courses.action.restore")}
                          </Button>
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            leadingIcon={Archive}
                            onClick={() => setConfirmAction({ mode: "archive", course: c })}
                          >
                            {t("g6.courses.action.archive")}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Pagination */}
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

        {/* Right Column: Compact Course Detail Panel (Figma 10.5) */}
        {selectedCourse && (
          <aside className="flex w-full shrink-0 flex-col gap-4 rounded-eb-xl bg-surface p-5 shadow-eb-card xl:w-[380px]">
            <SectionHeading
              title={t("g6.courses.detail.title")}
              actions={
                <div className="flex items-center gap-2">
                  <Link
                    to={withQuery(PATHS.ADMIN.CASES, { courseId: selectedCourse.id })}
                    className="text-[13px] font-medium text-link hover:underline"
                  >
                    {t("g6.courses.detail.viewDetail")}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedCourse(null)}
                    className="cursor-pointer rounded-eb-sm p-1 text-ink-secondary hover:bg-canvas hover:text-ink"
                    aria-label={t("g6.courses.detail.close")}
                  >
                    <X size={16} />
                  </button>
                </div>
              }
            />

            {/* Cohesive Header + 3-Metric Summary Block */}
            <div className="flex flex-col gap-3 rounded-eb-lg bg-canvas p-4">
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-eb-lg bg-primary text-ink-inverse">
                  <Shield aria-hidden="true" size={22} strokeWidth={1.7} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedCourse.courseCode && <StatusPill tone="info">{selectedCourse.courseCode}</StatusPill>}
                    <StatusPill tone={selectedCourse.status === "ARCHIVED" ? "neutral" : "success"}>
                      {selectedCourse.status === "ARCHIVED"
                        ? t("g6.courses.status.archived")
                        : t("g6.courses.status.teaching")}
                    </StatusPill>
                  </div>
                  <h4 className="text-[16px] leading-6 font-medium text-ink">{selectedCourse.name}</h4>
                  <p className="text-[13px] text-ink-secondary">{selectedCourse.lecturerName}</p>
                </div>
              </div>

              {selectedCourse.description && (
                <p className="text-[13px] leading-5 text-ink-secondary">
                  {selectedCourse.description}
                </p>
              )}

              <div>
                {selectedCourse.status === "ARCHIVED" ? (
                  <Button
                    variant="primary"
                    size="sm"
                    leadingIcon={RotateCw}
                    onClick={() => setConfirmAction({ mode: "restore", course: selectedCourse })}
                  >
                    {t("g6.courses.action.restore")}
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    leadingIcon={Archive}
                    onClick={() => setConfirmAction({ mode: "archive", course: selectedCourse })}
                  >
                    {t("g6.courses.action.archive")}
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-line-soft pt-3 text-center">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[12px] text-ink-secondary">{t("g6.courses.detail.attempts")}</span>
                  <span className="text-[16px] font-semibold tabular-nums text-ink">
                    {selectedCourse.attemptsCount ?? 0}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 border-x border-line-soft">
                  <span className="text-[12px] text-ink-secondary">{t("g6.courses.detail.materials")}</span>
                  <span className="text-[16px] font-semibold tabular-nums text-ink">
                    {selectedCourse.materialsCount}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[12px] text-ink-secondary">{t("g6.courses.detail.cases")}</span>
                  <span className="text-[16px] font-semibold tabular-nums text-ink">
                    {selectedCourse.casesCount}
                  </span>
                </div>
              </div>
            </div>

            {/* Section: Thông tin khóa học */}
            <div className="flex flex-col gap-2 border-t border-line-soft pt-4 text-[13px]">
              <h5 className="font-medium text-ink">{t("g6.courses.detail.infoTitle")}</h5>
              <dl className="flex flex-col gap-1.5 text-ink-secondary">
                <div className="flex items-center justify-between gap-2">
                  <dt>{t("g6.courses.detail.courseCode")}</dt>
                  <dd className="font-medium text-ink">
                    {selectedCourse.courseCode || t("g6.courses.noCode")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt>{t("g6.courses.detail.statusLabel")}</dt>
                  <dd className="font-medium text-ink">
                    {selectedCourse.status === "ARCHIVED"
                      ? t("g6.courses.detail.statusArchived")
                      : t("g6.courses.detail.statusOpen")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt>{t("g6.courses.detail.lecturerLabel")}</dt>
                  <dd className="font-medium text-ink">{selectedCourse.lecturerName}</dd>
                </div>
              </dl>
            </div>

            {/* Section: Đi tới */}
            <div className="flex flex-col gap-2 border-t border-line-soft pt-4 text-[13px]">
              <h5 className="font-medium text-ink">{t("g6.courses.detail.navTitle")}</h5>
              <div className="flex flex-col gap-2">
                <Link
                  to={PATHS.ADMIN.AI_SERVICE}
                  className="flex items-center justify-between rounded-eb-lg bg-canvas p-3 transition-colors hover:bg-surface-hover"
                >
                  <div className="flex items-center gap-3">
                    <FileText size={18} className="text-primary" />
                    <div className="flex flex-col">
                      <span className="font-medium text-ink">{t("g6.courses.detail.navMaterials")}</span>
                      <span className="text-[12px] text-ink-secondary">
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
                  <ChevronRight size={16} className="text-ink-secondary" />
                </Link>

                <Link
                  to={withQuery(PATHS.ADMIN.CASES, { courseId: selectedCourse.id })}
                  className="flex items-center justify-between rounded-eb-lg bg-canvas p-3 transition-colors hover:bg-surface-hover"
                >
                  <div className="flex items-center gap-3">
                    <GitBranch size={18} className="text-primary" />
                    <div className="flex flex-col">
                      <span className="font-medium text-ink">{t("g6.courses.detail.navCases")}</span>
                      <span className="text-[12px] text-ink-secondary">
                        {t("g6.courses.detail.navCasesSub", { count: selectedCourse.casesCount })}
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-ink-secondary" />
                </Link>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Confirmation Dialog for Admin Course Archive / Restore */}
      <Dialog
        open={confirmAction !== null}
        onClose={() => {
          if (!actionSaving) setConfirmAction(null);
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
        confirmDisabled={actionSaving}
      />

      {toast && (
        <ToastRegion>
          <Toast type={toast.type} title={toast.title} onClose={() => setToast(null)} />
        </ToastRegion>
      )}
    </div>
  );
}
