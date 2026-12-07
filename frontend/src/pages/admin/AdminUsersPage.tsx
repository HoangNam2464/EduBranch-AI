/**
 * Admin · Quản lý người dùng — Figma page EduBranch AI – Screens, frames 10.3 (533:7204) and 10.4 (534:7373, lock dialog).
 *
 * Spec 021 (A1 / OPD-008): adds Lecturer verification filter (`PENDING` / `VERIFIED` / `REJECTED`),
 * localized department/studentCode subtitles, and Admin Verify / Reject confirmation actions.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  GraduationCap,
  Lock,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import { Dialog, MetricCard, Toast, ToastRegion, cx } from "@/components/ds";
import {
  EmptyState,
  ErrorState,
  SkeletonRegion,
  formatDateTime,
  isValidDate,
} from "@/components/feedback";
import { adminService, type AdminUserItem } from "@/services/adminService";
import { useAuthStore } from "@/stores/authStore";
import { resolveDepartmentLabel } from "@/types";
import {
  isAdminSelfAccount,
  mapAdminHttpErrorToKey,
  parseAdminUsersSearchParams,
  type AdminRoleFilter,
  type AdminStatusFilter,
  type AdminVerificationFilter,
} from "@/pages/admin/adminErrorHelper";

type UserActionType = "LOCK" | "UNLOCK" | "VERIFY_LECTURER" | "REJECT_LECTURER";

export function AdminUsersPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const initialUrlFilters = parseAdminUsersSearchParams(searchParams);

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    lecturers: 0,
    students: 0,
    lockedUsers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Rule F2: KPI cards show "—" until real metrics arrive, and again after a failed load — never a placeholder 0.
  const [metricsReady, setMetricsReady] = useState(false);
  const kpi = (value: number) => (metricsReady && !loadError ? value : "—");
  const [reloadToken, setReloadToken] = useState(0);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<AdminRoleFilter>(initialUrlFilters.roleFilter);
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>(initialUrlFilters.statusFilter);
  const [verificationFilter, setVerificationFilter] = useState<AdminVerificationFilter>(
    initialUrlFilters.verificationFilter,
  );
  const [sortOrder, setSortOrder] = useState("NEWEST");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const parsed = parseAdminUsersSearchParams(searchParams);
    setRoleFilter(parsed.roleFilter);
    setVerificationFilter(parsed.verificationFilter);
    setStatusFilter(parsed.statusFilter);
    setCurrentPage(1);
  }, [searchParams]);

  // Dialog State (Figma 10.4 + Lecturer Verification A1)
  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);
  const [actionType, setActionType] = useState<UserActionType>("LOCK");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    adminService
      .getUsers({
        search: search.trim() || undefined,
        role: roleFilter !== "ALL" ? roleFilter : undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        verificationStatus: verificationFilter !== "ALL" ? verificationFilter : undefined,
        page: currentPage,
        size: pageSize,
      })
      .then((res) => {
        if (cancelled) return;
        setUsers(res.users ?? []);
        setTotalFiltered(Number.isFinite(res.total) ? res.total : (res.users?.length ?? 0));
        if (res.metrics) {
          setMetrics(res.metrics);
          setMetricsReady(true);
        }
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
  }, [search, roleFilter, statusFilter, verificationFilter, currentPage, reloadToken]);

  const filteredUsers = useMemo(() => {
    let result = [...users];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
      );
    }
    if (roleFilter !== "ALL") {
      result = result.filter((u) => u.role === roleFilter);
    }
    if (statusFilter !== "ALL") {
      result = result.filter((u) => u.status === statusFilter);
    }
    if (verificationFilter !== "ALL") {
      result = result.filter((u) => u.lecturerVerificationStatus === verificationFilter);
    }
    if (sortOrder === "NAME") {
      result.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    }
    return result;
  }, [users, search, roleFilter, statusFilter, verificationFilter, sortOrder]);

  const handleOpenDialog = (user: AdminUserItem, action: UserActionType) => {
    if (isAdminSelfAccount(user.id, currentUserId) && (action === "LOCK" || action === "UNLOCK")) {
      return;
    }
    setSelectedUser(user);
    setActionType(action);
    setIsDialogOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!selectedUser) return;
    try {
      if (actionType === "VERIFY_LECTURER" || actionType === "REJECT_LECTURER") {
        const nextVerStatus = actionType === "VERIFY_LECTURER" ? "VERIFIED" : "REJECTED";
        const updated = await adminService.verifyLecturer(selectedUser.id, nextVerStatus);
        setUsers((prev) =>
          prev.map((u) =>
            u.id === selectedUser.id
              ? {
                  ...u,
                  lecturerVerificationStatus: updated.lecturerVerificationStatus,
                  lecturerVerifiedAt: updated.lecturerVerifiedAt,
                }
              : u,
          ),
        );
        setToastMessage(
          nextVerStatus === "VERIFIED"
            ? t("g6.users.toast.verifySuccess", { name: selectedUser.name })
            : t("g6.users.toast.rejectSuccess", { name: selectedUser.name }),
        );
      } else {
        const newIsLocked = actionType === "LOCK";
        const wasLocked = selectedUser.status === "LOCKED";
        const updated = await adminService.toggleUserLock(selectedUser.id, newIsLocked);
        const effectiveLocked = updated.status === "LOCKED";
        setUsers((prev) =>
          prev.map((u) =>
            u.id === selectedUser.id
              ? { ...u, status: effectiveLocked ? "LOCKED" : "ACTIVE" }
              : u,
          ),
        );
        if (effectiveLocked !== wasLocked) {
          setMetrics((prev) => ({
            ...prev,
            lockedUsers: Math.max(0, prev.lockedUsers + (effectiveLocked ? 1 : -1)),
          }));
        }
        setToastMessage(
          effectiveLocked
            ? t("g6.users.toast.lockSuccess", { name: selectedUser.name })
            : t("g6.users.toast.unlockSuccess", { name: selectedUser.name }),
        );
        void adminService
          .getUsers({
            search: search.trim() || undefined,
            role: roleFilter !== "ALL" ? roleFilter : undefined,
            status: statusFilter !== "ALL" ? statusFilter : undefined,
            verificationStatus: verificationFilter !== "ALL" ? verificationFilter : undefined,
            page: currentPage,
            size: pageSize,
          })
          .then((fresh) => {
            setUsers(fresh.users ?? []);
            if (fresh.metrics) {
              setMetrics(fresh.metrics);
              setMetricsReady(true);
            }
          })
          .catch(() => undefined);
      }
    } catch {
      setToastMessage(t("g6.users.toast.actionError"));
    } finally {
      setIsDialogOpen(false);
      setSelectedUser(null);
    }
  };

  const dialogTitle = selectedUser
    ? actionType === "VERIFY_LECTURER"
      ? t("g6.users.dialog.verifyTitle", { name: selectedUser.name })
      : actionType === "REJECT_LECTURER"
      ? t("g6.users.dialog.rejectTitle", { name: selectedUser.name })
      : actionType === "LOCK"
      ? t("g6.users.dialog.lockTitle", { name: selectedUser.name })
      : t("g6.users.dialog.unlockTitle", { name: selectedUser.name })
    : "";

  const dialogDescription =
    actionType === "VERIFY_LECTURER"
      ? t("g6.users.dialog.verifyDescription")
      : actionType === "REJECT_LECTURER"
      ? t("g6.users.dialog.rejectDescription")
      : actionType === "LOCK"
      ? t("g6.users.dialog.lockDescription")
      : t("g6.users.dialog.unlockDescription");

  const dialogConfirmLabel =
    actionType === "VERIFY_LECTURER"
      ? t("g6.users.dialog.verifyConfirm")
      : actionType === "REJECT_LECTURER"
      ? t("g6.users.dialog.rejectConfirm")
      : actionType === "LOCK"
      ? t("g6.users.dialog.lockConfirm")
      : t("g6.users.dialog.unlockConfirm");

  return (
    <div className="flex flex-1 flex-col gap-5 pb-6">
      {/* Toast Region */}
      {toastMessage && (
        <ToastRegion>
          <Toast
            type="info"
            title={toastMessage}
            onClose={() => setToastMessage(null)}
          />
        </ToastRegion>
      )}

      {/* KPI Cards (Figma 10.3) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={Users}
          label={t("g6.users.kpi.totalUsers")}
          value={kpi(metrics.totalUsers)}
        />
        <MetricCard
          icon={GraduationCap}
          label={t("g6.users.kpi.lecturers")}
          value={kpi(metrics.lecturers)}
        />
        <MetricCard
          icon={UserCheck}
          label={t("g6.users.kpi.students")}
          value={kpi(metrics.students)}
        />
        <MetricCard
          icon={Lock}
          label={t("g6.users.kpi.lockedUsers")}
          value={kpi(metrics.lockedUsers)}
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-eb-xl bg-surface p-4 shadow-eb-card">
        {/* Search */}
        <div className="relative flex min-w-[260px] flex-1 items-center">
          <Search aria-hidden="true" size={16} className="absolute left-3 text-ink-muted" />
          <input
            type="search"
            aria-label={t("g6.users.searchPlaceholder")}
            placeholder={t("g6.users.searchPlaceholder")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-eb-md border border-line bg-canvas py-2 pr-3 pl-9 text-[14px] text-ink placeholder:text-ink-muted focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as AdminRoleFilter);
              setCurrentPage(1);
            }}
            aria-label={t("g6.users.filterRoleAria")}
            className="rounded-eb-md border border-line bg-canvas px-3 py-2 text-[14px] text-ink focus:border-primary focus:outline-none"
          >
            <option value="ALL">{t("g6.users.filterRole.all")}</option>
            <option value="LECTURER">{t("g6.users.filterRole.lecturer")}</option>
            <option value="STUDENT">{t("g6.users.filterRole.student")}</option>
            <option value="ADMIN">{t("g6.users.filterRole.admin")}</option>
          </select>

          <select
            value={verificationFilter}
            onChange={(e) => {
              setVerificationFilter(e.target.value as AdminVerificationFilter);
              setCurrentPage(1);
            }}
            aria-label={t("g6.users.filterVerificationAria")}
            className="rounded-eb-md border border-line bg-canvas px-3 py-2 text-[14px] text-ink focus:border-primary focus:outline-none"
          >
            <option value="ALL">{t("g6.users.filterVerification.all")}</option>
            <option value="PENDING">{t("g6.users.filterVerification.pending")}</option>
            <option value="VERIFIED">{t("g6.users.filterVerification.verified")}</option>
            <option value="REJECTED">{t("g6.users.filterVerification.rejected")}</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as AdminStatusFilter);
              setCurrentPage(1);
            }}
            aria-label={t("g6.users.filterStatusAria")}
            className="rounded-eb-md border border-line bg-canvas px-3 py-2 text-[14px] text-ink focus:border-primary focus:outline-none"
          >
            <option value="ALL">{t("g6.users.filterStatus.all")}</option>
            <option value="ACTIVE">{t("g6.users.filterStatus.active")}</option>
            <option value="LOCKED">{t("g6.users.filterStatus.locked")}</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-label={t("g6.users.sortAria")}
            className="rounded-eb-md border border-line bg-canvas px-3 py-2 text-[14px] text-ink focus:border-primary focus:outline-none"
          >
            <option value="NEWEST">{t("g6.users.sort.newest")}</option>
            <option value="NAME">{t("g6.users.sort.name")}</option>
          </select>
        </div>
      </div>

      {/* User Table (Figma 10.3) */}
      <div className="overflow-hidden rounded-eb-xl bg-surface shadow-eb-card">
        {loading ? (
          <div className="p-6">
            <SkeletonRegion label={t("g6.users.loading")} className="flex flex-col gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-12 w-full rounded-eb-md bg-canvas/60" />
              ))}
            </SkeletonRegion>
          </div>
        ) : loadError ? (
          <div className="p-6">
            <ErrorState title={t("g6.users.loadErrorTitle")} description={t(loadError)} onRetry={reload} />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Users}
              title={t("g6.users.emptyFilteredTitle")}
              description={t("g6.users.emptyFilteredDescription")}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-line bg-canvas text-[12px] font-medium text-ink-secondary">
                <tr>
                  <th className="py-3 pr-4 pl-5">{t("g6.users.columns.user")}</th>
                  <th className="hidden px-3 py-3 xl:px-4 xl:table-cell">{t("g6.users.columns.createdAt")}</th>
                  <th className="px-3 py-3 xl:px-4">{t("g6.users.columns.role")}</th>
                  <th className="hidden px-3 py-3 xl:px-4 text-center whitespace-nowrap xl:table-cell">{t("g6.users.columns.attempts")}</th>
                  <th className="px-3 py-3 xl:px-4 text-center whitespace-nowrap">{t("g6.users.columns.action")}</th>
                  <th className="py-3 pr-5 pl-4 text-right whitespace-nowrap">{t("g6.users.columns.status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredUsers.map((user) => {
                  const isLocked = user.status === "LOCKED";
                  const initials =
                    user.name
                      .split(" ")
                      .filter(Boolean)
                      .slice(-2)
                      .map((w) => w[0])
                      .join("")
                      .toUpperCase() || "ND";
                  const verStatus = user.lecturerVerificationStatus;
                  const deptLabel = resolveDepartmentLabel(user.department, t);
                  const isSelf = isAdminSelfAccount(user.id, currentUserId);

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-surface-hover/50 transition-colors"
                    >
                      {/* Column 1: User */}
                      <td className="py-3.5 pr-4 pl-5">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-eb-full bg-primary-subtle text-[13px] font-semibold text-primary">
                            {initials}
                          </span>
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate font-medium text-ink">{user.name}</span>
                            <span
                              className="max-w-[180px] truncate text-[12px] text-ink-secondary xl:max-w-none"
                              title={user.email}
                            >
                              {user.email}
                            </span>
                            {user.role === "STUDENT" && user.studentCode && (
                              <span className="truncate text-[12px] text-ink-secondary">
                                {user.studentCode}
                              </span>
                            )}
                            {user.role === "LECTURER" && deptLabel && (
                              <span
                                className="max-w-[240px] truncate text-[12px] text-ink-secondary"
                                title={deptLabel}
                              >
                                {deptLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Column 2: Created Date */}
                      <td className="hidden px-3 py-3.5 xl:px-4 whitespace-nowrap text-ink-secondary xl:table-cell">
                        {isValidDate(new Date(user.createdAt))
                          ? formatDateTime(new Date(user.createdAt))
                          : "—"}
                      </td>

                      {/* Column 3: Role & Courses */}
                      <td className="px-3 py-3.5 xl:px-4">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium text-ink">
                              {user.role === "LECTURER"
                                ? t("g6.users.role.lecturer")
                                : user.role === "ADMIN"
                                ? t("g6.users.role.admin")
                                : t("g6.users.role.student")}
                            </span>
                            {user.role === "LECTURER" && verStatus === "PENDING" && (
                              <span className="inline-flex shrink-0 items-center rounded-full bg-warning-bg px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-warning-text">
                                {t("g6.users.verification.pending")}
                              </span>
                            )}
                            {user.role === "LECTURER" && verStatus === "REJECTED" && (
                              <span className="inline-flex shrink-0 items-center rounded-full bg-error-bg px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-error-text">
                                {t("g6.users.verification.rejected")}
                              </span>
                            )}
                          </div>
                          {user.coursesInfo !== undefined && user.role !== "ADMIN" && (
                            <span className="text-[12px] whitespace-nowrap text-ink-secondary">
                              {t(
                                user.role === "LECTURER"
                                  ? "g6.users.coursesTaught"
                                  : "g6.users.coursesJoined",
                                { count: Number(user.coursesInfo) || 0 },
                              )}
                            </span>
                          )}
                          {user.role === "STUDENT" && user.attemptCount !== undefined && (
                            <span className="text-[12px] whitespace-nowrap text-ink-secondary xl:hidden">
                              {t("g6.users.attemptsCount", { count: user.attemptCount })}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Column 4: Attempts */}
                      <td className="hidden px-3 py-3.5 xl:px-4 text-center font-medium text-ink xl:table-cell">
                        {user.attemptCount !== undefined ? user.attemptCount : "—"}
                      </td>

                      {/* Column 5: Action Buttons */}
                      <td className="px-3 py-3.5 xl:px-4 text-center">
                        <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                          {user.role === "LECTURER" &&
                            (verStatus === "PENDING" || verStatus === "REJECTED") && (
                              <button
                                type="button"
                                onClick={() => handleOpenDialog(user, "VERIFY_LECTURER")}
                                className="rounded-eb-md border border-primary bg-primary px-3 py-1 text-[13px] font-medium whitespace-nowrap text-ink-inverse hover:opacity-90 transition-opacity"
                              >
                                {t("g6.users.action.verifyLecturer")}
                              </button>
                            )}
                          {user.role === "LECTURER" && verStatus === "PENDING" && (
                            <button
                              type="button"
                              onClick={() => handleOpenDialog(user, "REJECT_LECTURER")}
                              className="rounded-eb-md border border-line px-2.5 py-1 text-[13px] font-medium whitespace-nowrap text-error hover:bg-error-bg/50 transition-colors"
                            >
                              {t("g6.users.action.rejectLecturer")}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isSelf}
                            aria-disabled={isSelf || undefined}
                            onClick={() =>
                              handleOpenDialog(user, isLocked ? "UNLOCK" : "LOCK")
                            }
                            className={cx(
                              "rounded-eb-md border px-3 py-1 text-[13px] font-medium whitespace-nowrap transition-colors",
                              isSelf
                                ? "cursor-not-allowed border-line text-ink-muted opacity-45"
                                : isLocked
                                  ? "border-primary text-primary hover:bg-primary-subtle"
                                  : "border-line text-ink hover:bg-canvas hover:text-error",
                            )}
                          >
                            {isLocked ? t("g6.users.action.unlock") : t("g6.users.action.lock")}
                          </button>
                        </div>
                      </td>

                      {/* Column 6: Status Pill */}
                      <td className="py-3.5 pr-5 pl-4 text-right">
                        <span
                          className={cx(
                            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap",
                            isLocked
                              ? "bg-error-bg text-error-text"
                              : "bg-success-bg text-success-text",
                          )}
                        >
                          <span
                            className={cx(
                              "size-1.5 rounded-full",
                              isLocked ? "bg-error" : "bg-success",
                            )}
                          />
                          {isLocked ? t("g6.users.status.locked") : t("g6.users.status.active")}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalFiltered > pageSize && (
          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[13px] text-ink-secondary">
            <span>
              {t("g6.users.pagination.showing", {
                shown: Math.min(filteredUsers.length, pageSize),
                total: totalFiltered,
              })}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="flex size-7 items-center justify-center rounded border border-line text-ink disabled:opacity-40"
                aria-label={t("g6.users.pagination.prev")}
              >
                &lt;
              </button>
              <span className="flex size-7 items-center justify-center rounded bg-primary text-[12px] font-semibold text-white">
                {currentPage}
              </span>
              <button
                type="button"
                disabled={currentPage * pageSize >= totalFiltered}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="flex size-7 items-center justify-center rounded border border-line text-ink disabled:opacity-40"
                aria-label={t("g6.users.pagination.next")}
              >
                &gt;
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Dialog (10.4 Lock/Unlock & Spec 021 Lecturer Verification) */}
      {selectedUser && (
        <Dialog
          open={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          type={
            actionType === "LOCK" || actionType === "REJECT_LECTURER"
              ? "destructive"
              : "confirm"
          }
          title={dialogTitle}
          description={dialogDescription}
          confirmLabel={dialogConfirmLabel}
          cancelLabel={t("g6.users.dialog.cancel")}
          onConfirm={() => void handleConfirmAction()}
        />
      )}
    </div>
  );
}
