import { useAdminSearch } from "./useAdminSearch";
/**
 * Admin · Quản lý người dùng — Figma page EduBranch AI – Screens, frames 10.3 (533:7204) and 10.4 (534:7373, lock dialog).
 *
 * Includes Lecturer verification filter (`PENDING` / `VERIFIED` / `REJECTED`),
 * localized department/studentCode subtitles, and Admin Verify / Reject confirmation actions.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Eye,
  GraduationCap,
  Lock,
  Unlock,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Button,
  Dialog,
  FilterControl,
  FOCUS_RING,
  MetricCard,
  Pagination,
  SearchField,
  SectionHeading,
  SlideOverDrawer,
  StatusPill,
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
import { initialsOf } from "@/layouts/shell/shellRoutes";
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
  // KPI cards show "—" until real metrics arrive, and again after a failed load — never a placeholder 0.
  const [metricsReady, setMetricsReady] = useState(false);
  const kpi = (value: number) => (metricsReady && !loadError ? value : "—");
  const [reloadToken, setReloadToken] = useState(0);

  // Filters & Pagination
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const query = useAdminSearch(search);
  const [roleFilter, setRoleFilter] = useState<AdminRoleFilter>(initialUrlFilters.roleFilter);
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>(initialUrlFilters.statusFilter);
  const [verificationFilter, setVerificationFilter] = useState<AdminVerificationFilter>(
    initialUrlFilters.verificationFilter,
  );
  const [sortOrder, setSortOrder] = useState("NEWEST");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [previousParams, setPreviousParams] = useState(searchParams);
  if (previousParams !== searchParams) {
    setPreviousParams(searchParams);
    const parsed = parseAdminUsersSearchParams(searchParams);
    setSearch(searchParams.get("q") ?? "");
    setRoleFilter(parsed.roleFilter);
    setVerificationFilter(parsed.verificationFilter);
    setStatusFilter(parsed.statusFilter);
    setCurrentPage(1);
  }

  // Dialog & User Detail Drawer State (Figma 10.4 + Lecturer Verification + User Detail Drawer)
  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<UserActionType>("LOCK");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const detailUser = useMemo(
    () => (detailUserId ? (users.find((u) => u.id === detailUserId) ?? null) : null),
    [detailUserId, users],
  );

  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    setReloadToken((k) => k + 1);
  }, []);

  useEffect(() => {
    if (query === null) return;
    let cancelled = false;
    adminService
      .getUsers({
        search: query || undefined,
        role: roleFilter !== "ALL" ? roleFilter : undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        verificationStatus: verificationFilter !== "ALL" ? verificationFilter : undefined,
        page: currentPage,
        size: pageSize,
      })
      .then((res) => {
        if (cancelled) return;
        setLoadError(null);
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
  }, [query, roleFilter, statusFilter, verificationFilter, currentPage, reloadToken]);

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
      <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <MetricCard
          variant="stacked"
          className="max-sm:gap-2 max-sm:p-3 max-sm:[&>div]:flex-wrap max-sm:[&>div]:gap-1.5"
          icon={Users}
          label={t("g6.users.kpi.totalUsers")}
          value={kpi(metrics.totalUsers)}
        />
        <MetricCard
          variant="stacked"
          className="max-sm:gap-2 max-sm:p-3 max-sm:[&>div]:flex-wrap max-sm:[&>div]:gap-1.5"
          icon={GraduationCap}
          label={t("g6.users.kpi.lecturers")}
          value={kpi(metrics.lecturers)}
        />
        <MetricCard
          variant="stacked"
          className="max-sm:gap-2 max-sm:p-3 max-sm:[&>div]:flex-wrap max-sm:[&>div]:gap-1.5"
          icon={UserCheck}
          label={t("g6.users.kpi.students")}
          value={kpi(metrics.students)}
        />
        <MetricCard
          variant="stacked"
          className="max-sm:gap-2 max-sm:p-3 max-sm:[&>div]:flex-wrap max-sm:[&>div]:gap-1.5"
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
          <div className="@container/list overflow-x-auto rounded-eb-md">
            <table className="w-full text-left text-[14px] @max-5xl/list:table-fixed">
              <thead className="@max-5xl/list:sr-only bg-surface-muted text-[12px] font-medium text-ink-secondary">
                <tr>
                  <th className="rounded-l-eb-md py-3 pr-4 pl-4">{t("g6.users.columns.user")}</th>
                  <th className="hidden px-3 py-3 xl:px-4 @5xl/list:table-cell">{t("g6.users.columns.createdAt")}</th>
                  <th className="px-3 py-3 xl:px-4">{t("g6.users.columns.role")}</th>
                  <th className="hidden px-3 py-3 xl:px-4 text-right whitespace-nowrap @5xl/list:table-cell">{t("g6.users.columns.attempts")}</th>
                  <th className="px-3 py-3 xl:px-4 whitespace-nowrap">{t("g6.users.columns.status")}</th>
                  <th className="w-px rounded-r-eb-md py-3 pr-4 pl-3 text-center whitespace-nowrap">{t("g6.users.columns.action")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {filteredUsers.map((user) => {
                  const isLocked = user.status === "LOCKED";
                  const initials = initialsOf(user.name) || "—";
                  const verStatus = user.lecturerVerificationStatus;
                  const deptLabel = resolveDepartmentLabel(user.department, t);
                  const isSelf = isAdminSelfAccount(user.id, currentUserId);
                  const isActiveDrawerRow = detailUserId === user.id;

                  return (
                    <tr
                      key={user.id}
                      onClick={() => setDetailUserId(user.id)}
                      className={cx(
                        "cursor-pointer transition-colors @max-5xl/list:grid @max-5xl/list:grid-cols-[minmax(0,1fr)_auto] @max-5xl/list:items-start @max-5xl/list:gap-x-2 @max-5xl/list:gap-y-2 @max-5xl/list:py-4",
                        isActiveDrawerRow ? "bg-selected/65" : "hover:bg-surface-hover/50",
                      )}
                    >
                      {/* Column 1: User */}
                      <td className="py-3.5 pr-4 pl-4 @max-5xl/list:col-span-2 @max-5xl/list:min-w-0 @max-5xl/list:p-0">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-[13px] font-semibold text-primary">
                            {initials}
                          </span>
                          <div className="flex min-w-0 flex-col">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailUserId(user.id);
                              }}
                              className={cx("cursor-pointer truncate text-left font-medium text-ink hover:text-primary", FOCUS_RING)}
                            >
                              {user.name}
                            </button>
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
                      <td className="hidden px-3 py-3.5 xl:px-4 whitespace-nowrap tabular-nums text-ink-secondary @5xl/list:table-cell">
                        {isValidDate(new Date(user.createdAt))
                          ? formatDateTime(new Date(user.createdAt))
                          : "—"}
                      </td>

                      {/* Column 3: Role & Courses */}
                      <td className="px-3 py-3.5 xl:px-4 @max-5xl/list:min-w-0 @max-5xl/list:p-0">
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
                            <span className="text-[12px] whitespace-nowrap tabular-nums text-ink-secondary @5xl/list:hidden">
                              {t("g6.users.attemptsCount", { count: user.attemptCount })}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Column 4: Attempts ("—" for non-students instead of misleading "0") */}
                      <td className="hidden px-3 py-3.5 xl:px-4 text-right font-medium tabular-nums text-ink @5xl/list:table-cell">
                        {user.role === "STUDENT" ? (user.attemptCount ?? 0) : "—"}
                      </td>

                      {/* Column 5: Status Pill */}
                      <td className="px-3 py-3.5 xl:px-4 whitespace-nowrap @max-5xl/list:p-0 @max-5xl/list:text-right">
                        <span
                          className={cx(
                            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap",
                            isLocked
                              ? "bg-error-bg text-danger-hover"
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

                      {/* Column 6: Action Buttons (Rightmost) */}
                      <td
                        className="py-3.5 pr-4 pl-3 text-right @max-5xl/list:col-span-2 @max-5xl/list:p-0 @max-5xl/list:text-left"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="grid max-w-72 grid-cols-2 gap-1.5 @5xl/list:ml-auto @5xl/list:w-60 [&>button]:min-h-9 [&>button]:leading-4 @5xl/list:[&>button]:min-h-8">
                          <button
                            type="button"
                            onClick={() => setDetailUserId(user.id)}
                            aria-label={`${t("g3.list.view")}: ${user.name}`}
                            className={cx(
                              "inline-flex cursor-pointer items-center justify-center gap-1 rounded-eb-sm border border-line bg-canvas px-2.5 py-1 text-[12.5px] font-medium text-ink transition-colors hover:bg-surface-hover",
                              FOCUS_RING,
                            )}
                          >
                            <Eye aria-hidden="true" size={13} />
                            <span>{t("g3.list.view")}</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`${isLocked ? t("g6.users.action.unlock") : t("g6.users.action.lock")}: ${user.name}`}
                            disabled={isSelf}
                            aria-disabled={isSelf || undefined}
                            onClick={() =>
                              handleOpenDialog(user, isLocked ? "UNLOCK" : "LOCK")
                            }
                            className={cx(
                              "rounded-eb-sm border px-2.5 py-1 text-[12.5px] font-medium transition-colors",
                              FOCUS_RING,
                              isSelf
                                ? "cursor-not-allowed border-line text-ink-muted opacity-45"
                                : isLocked
                                  ? "cursor-pointer border-primary text-primary hover:bg-primary-subtle"
                                  : "cursor-pointer border-line text-ink hover:bg-canvas hover:text-error",
                            )}
                          >
                            {isLocked ? t("g6.users.action.unlock") : t("g6.users.action.lock")}
                          </button>
                          {user.role === "LECTURER" &&
                            (verStatus === "PENDING" || verStatus === "REJECTED") && (
                              <button
                                type="button"
                                aria-label={`${t("g6.users.action.verifyLecturer")}: ${user.name}`}
                                onClick={() => handleOpenDialog(user, "VERIFY_LECTURER")}
                                className={cx(
                                  "cursor-pointer rounded-eb-sm border border-primary bg-primary px-2.5 py-1 text-[12.5px] font-medium text-ink-inverse transition-opacity hover:opacity-90",
                                  FOCUS_RING,
                                )}
                              >
                                {t("g6.users.action.verifyLecturer")}
                              </button>
                            )}
                          {user.role === "LECTURER" && verStatus === "PENDING" && (
                            <button
                              type="button"
                              aria-label={`${t("g6.users.action.rejectLecturer")}: ${user.name}`}
                              onClick={() => handleOpenDialog(user, "REJECT_LECTURER")}
                              className={cx(
                                "cursor-pointer rounded-eb-sm border border-line px-2.5 py-1 text-[12.5px] font-medium text-error transition-colors hover:bg-error-bg/50",
                                FOCUS_RING,
                              )}
                            >
                              {t("g6.users.action.rejectLecturer")}
                            </button>
                          )}
                        </div>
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

      {/* User Detail Drawer (A-06) */}
      <SlideOverDrawer
        open={detailUser !== null}
        onClose={() => setDetailUserId(null)}
        title={detailUser?.name ?? t("g6.users.columns.user")}
        subtitle={detailUser?.email}
        headerBadges={
          detailUser ? (
            <>
              <StatusPill tone="info" size="xs">
                {detailUser.role === "LECTURER"
                  ? t("g6.users.role.lecturer")
                  : detailUser.role === "ADMIN"
                    ? t("g6.users.role.admin")
                    : t("g6.users.role.student")}
              </StatusPill>
              <StatusPill tone={detailUser.status === "LOCKED" ? "error" : "success"} size="xs">
                {detailUser.status === "LOCKED"
                  ? t("g6.users.status.locked")
                  : t("g6.users.status.active")}
              </StatusPill>
            </>
          ) : undefined
        }
        closeLabel={t("g2.common.close")}
        widthClassName="w-full max-w-[540px]"
        footer={
          detailUser ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={detailUser.status === "LOCKED" ? Unlock : Lock}
                disabled={isAdminSelfAccount(detailUser.id, currentUserId)}
                onClick={() =>
                  handleOpenDialog(
                    detailUser,
                    detailUser.status === "LOCKED" ? "UNLOCK" : "LOCK",
                  )
                }
              >
                {detailUser.status === "LOCKED"
                  ? t("g6.users.action.unlock")
                  : t("g6.users.action.lock")}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setDetailUserId(null)}>
                {t("g2.common.close")}
              </Button>
            </div>
          ) : undefined
        }
      >
        {detailUser && (
          <div className="flex flex-col gap-5">
            {/* Profile identity card */}
            <div className="flex items-center gap-3.5 rounded-eb-xl border border-line-soft bg-canvas p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-[16px] font-semibold text-primary">
                {initialsOf(detailUser.name) || "—"}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="truncate text-[16px] leading-6 font-semibold text-ink">
                  {detailUser.name}
                </p>
                <p className="truncate text-[13px] leading-5 text-ink-secondary">
                  {detailUser.email}
                </p>
              </div>
            </div>

            {/* Profile metadata grid */}
            <dl className="flex flex-col divide-y divide-line-soft rounded-eb-xl border border-line-soft bg-surface px-4 py-1 text-[13.5px]">
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-ink-secondary">{t("g6.users.columns.role")}</dt>
                <dd className="font-medium text-ink">
                  {detailUser.role === "LECTURER"
                    ? t("g6.users.role.lecturer")
                    : detailUser.role === "ADMIN"
                      ? t("g6.users.role.admin")
                      : t("g6.users.role.student")}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-ink-secondary">{t("g6.users.columns.createdAt")}</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {isValidDate(new Date(detailUser.createdAt))
                    ? formatDateTime(new Date(detailUser.createdAt))
                    : detailUser.createdAt || "—"}
                </dd>
              </div>

              {detailUser.role === "STUDENT" && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-ink-secondary">{t("g4.profile.studentCode")}</dt>
                  <dd className="font-medium tabular-nums text-ink">
                    {detailUser.studentCode || "—"}
                  </dd>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-ink-secondary">{t("g4.profile.department")}</dt>
                <dd className="max-w-[260px] truncate text-right font-medium text-ink">
                  {resolveDepartmentLabel(detailUser.department, t) || "—"}
                </dd>
              </div>

              {detailUser.role !== "ADMIN" && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-ink-secondary">{t("nav.admin.courses")}</dt>
                  <dd className="font-medium tabular-nums text-ink">
                    {t(
                      detailUser.role === "LECTURER"
                        ? "g6.users.coursesTaught"
                        : "g6.users.coursesJoined",
                      { count: Number(detailUser.coursesInfo) || 0 },
                    )}
                  </dd>
                </div>
              )}

              {detailUser.role === "STUDENT" && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-ink-secondary">{t("g6.users.columns.attempts")}</dt>
                  <dd className="font-semibold tabular-nums text-ink">
                    {detailUser.attemptCount ?? 0}
                  </dd>
                </div>
              )}
            </dl>

            {/* Lecturer Verification Section */}
            {detailUser.role === "LECTURER" && (
              <section className="flex flex-col gap-3 rounded-eb-xl border border-line-soft bg-canvas p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13.5px] leading-5 font-semibold text-ink">
                    {t("g6.users.filterVerificationAria")}
                  </span>
                  <StatusPill
                    tone={
                      detailUser.lecturerVerificationStatus === "VERIFIED"
                        ? "success"
                        : detailUser.lecturerVerificationStatus === "REJECTED"
                          ? "error"
                          : "warning"
                    }
                    size="xs"
                  >
                    {detailUser.lecturerVerificationStatus === "VERIFIED"
                      ? t("g6.users.filterVerification.verified")
                      : detailUser.lecturerVerificationStatus === "REJECTED"
                        ? t("g6.users.verification.rejected")
                        : t("g6.users.verification.pending")}
                  </StatusPill>
                </div>

                {detailUser.lecturerVerifiedAt && isValidDate(new Date(detailUser.lecturerVerifiedAt)) && (
                  <p className="text-[12px] leading-4 tabular-nums text-ink-secondary">
                    {formatDateTime(new Date(detailUser.lecturerVerifiedAt))}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {detailUser.lecturerVerificationStatus !== "VERIFIED" && (
                    <Button
                      variant="primary"
                      size="sm"
                      leadingIcon={UserCheck}
                      onClick={() => handleOpenDialog(detailUser, "VERIFY_LECTURER")}
                    >
                      {t("g6.users.action.verifyLecturer")}
                    </Button>
                  )}
                  {detailUser.lecturerVerificationStatus !== "REJECTED" && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleOpenDialog(detailUser, "REJECT_LECTURER")}
                    >
                      {t("g6.users.action.rejectLecturer")}
                    </Button>
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </SlideOverDrawer>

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
