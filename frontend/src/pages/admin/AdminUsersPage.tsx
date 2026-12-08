/**
 * Admin · Quản lý người dùng — Figma page EduBranch AI – Screens, frames 10.3 (533:7204) and 10.4 (534:7373, lock dialog).
 *
 * Includes Lecturer verification filter (`PENDING` / `VERIFIED` / `REJECTED`),
 * localized department/studentCode subtitles, and Admin Verify / Reject confirmation actions (`OPD-008`).
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  GraduationCap,
  Lock,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Dialog,
  FilterControl,
  MetricCard,
  Pagination,
  SearchField,
  SectionHeading,
  Toast,
  ToastRegion,
  cx,
} from "@/components/ds";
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
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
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
    setSearch(searchParams.get("q") ?? "");
    setRoleFilter(parsed.roleFilter);
    setVerificationFilter(parsed.verificationFilter);
    setStatusFilter(parsed.statusFilter);
    setCurrentPage(1);
  }, [searchParams]);

  // Dialog State (Figma 10.4 + Lecturer Verification)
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          variant="inline"
          icon={Users}
          label={t("g6.users.kpi.totalUsers")}
          value={kpi(metrics.totalUsers)}
        />
        <MetricCard
          variant="inline"
          icon={GraduationCap}
          label={t("g6.users.kpi.lecturers")}
          value={kpi(metrics.lecturers)}
        />
        <MetricCard
          variant="inline"
          icon={UserCheck}
          label={t("g6.users.kpi.students")}
          value={kpi(metrics.students)}
        />
        <MetricCard
          variant="inline"
          icon={Lock}
          label={t("g6.users.kpi.lockedUsers")}
          value={kpi(metrics.lockedUsers)}
        />
      </div>

      {/* Unified Management Table Section (Layout 4) */}
      <section
        aria-labelledby="admin-users-heading"
        className="flex flex-col gap-5 rounded-eb-xl bg-surface p-5 shadow-eb-card"
      >
        <SectionHeading
          id="admin-users-heading"
          title={t("shell.titles.adminUsers")}
          count={!loading && !loadError ? totalFiltered : undefined}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SearchField
            className="w-full sm:w-64"
            label={t("g6.users.searchPlaceholder")}
            placeholder={t("g6.users.searchPlaceholder")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <FilterControl
              label={t("g6.users.filterRoleAria")}
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as AdminRoleFilter);
                setCurrentPage(1);
              }}
              options={[
                { value: "ALL", label: t("g6.users.filterRole.all") },
                { value: "LECTURER", label: t("g6.users.filterRole.lecturer") },
                { value: "STUDENT", label: t("g6.users.filterRole.student") },
                { value: "ADMIN", label: t("g6.users.filterRole.admin") },
              ]}
            />
            <FilterControl
              label={t("g6.users.filterVerificationAria")}
              value={verificationFilter}
              onChange={(e) => {
                setVerificationFilter(e.target.value as AdminVerificationFilter);
                setCurrentPage(1);
              }}
              options={[
                { value: "ALL", label: t("g6.users.filterVerification.all") },
                { value: "PENDING", label: t("g6.users.filterVerification.pending") },
                { value: "VERIFIED", label: t("g6.users.filterVerification.verified") },
                { value: "REJECTED", label: t("g6.users.filterVerification.rejected") },
              ]}
            />
            <FilterControl
              label={t("g6.users.filterStatusAria")}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as AdminStatusFilter);
                setCurrentPage(1);
              }}
              options={[
                { value: "ALL", label: t("g6.users.filterStatus.all") },
                { value: "ACTIVE", label: t("g6.users.filterStatus.active") },
                { value: "LOCKED", label: t("g6.users.filterStatus.locked") },
              ]}
            />
            <FilterControl
              label={t("g6.users.sortAria")}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              options={[
                { value: "NEWEST", label: t("g6.users.sort.newest") },
                { value: "NAME", label: t("g6.users.sort.name") },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <SkeletonRegion label={t("g6.users.loading")} className="flex flex-col gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 w-full rounded-eb-md bg-canvas/60" />
            ))}
          </SkeletonRegion>
        ) : loadError ? (
          <ErrorState framed={false} title={t("g6.users.loadErrorTitle")} description={t(loadError)} onRetry={reload} />
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            framed={false}
            icon={Users}
            title={t("g6.users.emptyFilteredTitle")}
            description={t("g6.users.emptyFilteredDescription")}
          />
        ) : (
          <div className="overflow-x-auto rounded-eb-md">
            <table className="w-full text-left text-[14px]">
              <thead className="bg-surface-muted text-[12px] font-medium text-ink-secondary">
                <tr>
                  <th className="rounded-l-eb-md py-3 pr-4 pl-4">{t("g6.users.columns.user")}</th>
                  <th className="hidden px-3 py-3 xl:px-4 xl:table-cell">{t("g6.users.columns.createdAt")}</th>
                  <th className="px-3 py-3 xl:px-4">{t("g6.users.columns.role")}</th>
                  <th className="hidden px-3 py-3 xl:px-4 text-right whitespace-nowrap xl:table-cell">{t("g6.users.columns.attempts")}</th>
                  <th className="px-3 py-3 xl:px-4 text-center whitespace-nowrap">{t("g6.users.columns.action")}</th>
                  <th className="rounded-r-eb-md py-3 pr-4 pl-4 text-right whitespace-nowrap">{t("g6.users.columns.status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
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
                      className="transition-colors hover:bg-surface-hover/50"
                    >
                      {/* Column 1: User */}
                      <td className="py-3.5 pr-4 pl-4">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-[13px] font-semibold text-primary">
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
                      <td className="hidden px-3 py-3.5 xl:px-4 whitespace-nowrap tabular-nums text-ink-secondary xl:table-cell">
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
                              <span className="inline-flex shrink-0 items-center rounded-full bg-warning-bg px-2 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-warning-text">
                                {t("g6.users.verification.pending")}
                              </span>
                            )}
                            {user.role === "LECTURER" && verStatus === "REJECTED" && (
                              <span className="inline-flex shrink-0 items-center rounded-full bg-error-bg px-2 py-0.5 text-[12px] leading-4 font-medium whitespace-nowrap text-error-text">
                                {t("g6.users.verification.rejected")}
                              </span>
                            )}
                          </div>
                          {user.coursesInfo !== undefined && user.role !== "ADMIN" && (
                            <span className="text-[12px] whitespace-nowrap tabular-nums text-ink-secondary">
                              {t(
                                user.role === "LECTURER"
                                  ? "g6.users.coursesTaught"
                                  : "g6.users.coursesJoined",
                                { count: Number(user.coursesInfo) || 0 },
                              )}
                            </span>
                          )}
                          {user.role === "STUDENT" && user.attemptCount !== undefined && (
                            <span className="text-[12px] whitespace-nowrap tabular-nums text-ink-secondary xl:hidden">
                              {t("g6.users.attemptsCount", { count: user.attemptCount })}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Column 4: Attempts */}
                      <td className="hidden px-3 py-3.5 xl:px-4 text-right font-medium tabular-nums text-ink xl:table-cell">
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
                                className="cursor-pointer rounded-eb-sm border border-primary bg-primary px-3 py-1 text-[13px] font-medium whitespace-nowrap text-ink-inverse transition-opacity hover:opacity-90"
                              >
                                {t("g6.users.action.verifyLecturer")}
                              </button>
                            )}
                          {user.role === "LECTURER" && verStatus === "PENDING" && (
                            <button
                              type="button"
                              onClick={() => handleOpenDialog(user, "REJECT_LECTURER")}
                              className="cursor-pointer rounded-eb-sm border border-line px-2.5 py-1 text-[13px] font-medium whitespace-nowrap text-error transition-colors hover:bg-error-bg/50"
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
                              "rounded-eb-sm border px-3 py-1 text-[13px] font-medium whitespace-nowrap transition-colors",
                              isSelf
                                ? "cursor-not-allowed border-line text-ink-muted opacity-45"
                                : isLocked
                                  ? "cursor-pointer border-primary text-primary hover:bg-primary-subtle"
                                  : "cursor-pointer border-line text-ink hover:bg-canvas hover:text-error",
                            )}
                          >
                            {isLocked ? t("g6.users.action.unlock") : t("g6.users.action.lock")}
                          </button>
                        </div>
                      </td>

                      {/* Column 6: Status Pill */}
                      <td className="py-3.5 pr-4 pl-4 text-right">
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
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3 text-[13px] tabular-nums text-ink-secondary">
            <span>
              {t("g6.users.pagination.showing", {
                shown: Math.min(filteredUsers.length, pageSize),
                total: totalFiltered,
              })}
            </span>
            <Pagination
              page={currentPage}
              pageCount={Math.max(1, Math.ceil(totalFiltered / pageSize))}
              onPageChange={setCurrentPage}
              labels={{
                nav: t("g3.list.pagination"),
                previous: t("g6.users.pagination.prev"),
                next: t("g6.users.pagination.next"),
                page: (n) => t("g3.list.page", { page: n }),
              }}
            />
          </div>
        )}
      </section>

      {/* Confirmation Dialog (10.4 Lock/Unlock & Lecturer Verification) */}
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
