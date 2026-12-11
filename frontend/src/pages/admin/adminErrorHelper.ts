/**
 * EduBranch AI — Admin Error Mapping Helper
 *
 * Maps HTTP error status or network conditions to i18n keys under `g6.noData.*`.
 *  - 403: `g6.noData.forbidden`
 *  - 404, 501: `g6.noData.apiUnavailable` (admin endpoint not yet implemented / available)
 *  - 500-599: `g6.noData.serverError`
 *  - Network error / unreachable: `g6.noData.networkError`
 */

export function mapAdminHttpErrorToKey(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const err = error as {
      response?: { status?: number };
      status?: number;
      code?: string;
    };
    const status = err.response?.status ?? err.status;

    if (status === 403) {
      return "g6.noData.forbidden";
    }
    if (status === 404 || status === 501) {
      return "g6.noData.apiUnavailable";
    }
    if (status !== undefined && status >= 500 && status < 600) {
      return "g6.noData.serverError";
    }
    if (err.code === "ERR_NETWORK" || !err.response) {
      return "g6.noData.networkError";
    }
  }
  return "g6.noData.serverError";
}

import { PATHS, withQuery } from "@/routes/paths";
import type { AttentionAlert, AttentionAlertType } from "@/services/mappers/adminOverview";
import type { AdminSystemSettings } from "@/services/adminService";

/**
 * Resolves the target route for an Admin Dashboard attention alert (`10.2`),
 * routing `pending_lecturer` directly to `/admin/users?role=LECTURER&verification=PENDING`.
 */
export function resolveAdminAlertDestination(type: AttentionAlertType): string {
  switch (type) {
    case "pending_lecturer":
      return withQuery(PATHS.ADMIN.USERS, { role: "LECTURER", verification: "PENDING" });
    case "locked_account":
      return withQuery(PATHS.ADMIN.USERS, { status: "LOCKED" });
    case "indexing_failure":
      return PATHS.ADMIN.AI_SERVICE;
    case "ai_generation_failure":
      return withQuery(PATHS.ADMIN.LOGS, { eventGroup: "aiGen", outcome: "ERROR", timeRange: "30d" });
    case "login_failure":
      return withQuery(PATHS.ADMIN.LOGS, { eventGroup: "login", outcome: "WARNING", timeRange: "24h" });
    case "general":
    default:
      return withQuery(PATHS.ADMIN.LOGS, { outcome: "ERROR", timeRange: "30d" });
  }
}

/**
 * Ensures `pendingLecturersCount > 0` surfaces as a `pending_lecturer` alert even if the
 * backend omitted it from `attentionAlerts`.
 */
export function buildEffectiveAdminAlerts(
  alerts: AttentionAlert[],
  pendingLecturersCount?: number,
): AttentionAlert[] {
  const count = pendingLecturersCount ?? 0;
  if (count <= 0 || alerts.some((a) => a.type === "pending_lecturer")) {
    return alerts;
  }
  return [
    {
      id: "pending_lecturer",
      type: "pending_lecturer",
      message: "",
      count,
    },
    ...alerts,
  ];
}

export type AdminRoleFilter = "ALL" | "LECTURER" | "STUDENT" | "ADMIN";
export type AdminStatusFilter = "ALL" | "ACTIVE" | "LOCKED";
export type AdminVerificationFilter = "ALL" | "PENDING" | "VERIFIED" | "REJECTED";

/**
 * Parses URL search parameters (`?role=LECTURER&verification=PENDING&status=LOCKED`) for `AdminUsersPage` (`10.3`).
 */
export function parseAdminUsersSearchParams(params: URLSearchParams): {
  roleFilter: AdminRoleFilter;
  verificationFilter: AdminVerificationFilter;
  statusFilter: AdminStatusFilter;
} {
  const rawRole = (params.get("role") ?? "").toUpperCase();
  const roleFilter: AdminRoleFilter =
    rawRole === "LECTURER" || rawRole === "STUDENT" || rawRole === "ADMIN" ? rawRole : "ALL";

  const rawVer = (params.get("verification") ?? params.get("verificationStatus") ?? "").toUpperCase();
  const verificationFilter: AdminVerificationFilter =
    rawVer === "PENDING" || rawVer === "VERIFIED" || rawVer === "REJECTED" ? rawVer : "ALL";

  const rawStatus = (params.get("status") ?? "").toUpperCase();
  const statusFilter: AdminStatusFilter =
    rawStatus === "ACTIVE" || rawStatus === "LOCKED" ? rawStatus : "ALL";

  return { roleFilter, verificationFilter, statusFilter };
}

/**
 * Prevents self-lock/unlock on the currently signed-in Admin's own row (`10.3`).
 */
export function isAdminSelfAccount(userId: string, currentUserId?: string | null): boolean {
  return Boolean(currentUserId && userId === currentUserId);
}

/**
 * Computes proportional vertical bar heights (`px`) strictly bounded inside `maxBarPx` (`88px` within `h-36`)
 * so the Admin Cases mode chart (`10.6`) never overflows regardless of case count.
 */
export function computeBoundedModeBarHeights(
  branchingCount: number,
  reviewCount: number,
  maxBarPx = 88,
): { branchingHeightPx: number; reviewHeightPx: number } {
  const b = Math.max(0, branchingCount);
  const r = Math.max(0, reviewCount);
  const maxCount = Math.max(1, b, r);
  const scale = (count: number) =>
    count === 0 ? 4 : Math.min(maxBarPx, Math.max(8, Math.round((count / maxCount) * maxBarPx)));
  return {
    branchingHeightPx: scale(b),
    reviewHeightPx: scale(r),
  };
}

/**
 * Determines whether the Admin Settings form (`10.10`) has unsaved edits compared to `initialSettings`.
 */
export function isAdminSettingsDirty(
  initial: AdminSystemSettings | null,
  draft: {
    platformName: string;
    operatorUnit: string;
    loginNotice: string;
    supportEmail: string;
  },
): boolean {
  if (!initial) return false;
  return (
    draft.platformName !== initial.platformName ||
    draft.operatorUnit !== initial.operatorUnit ||
    draft.loginNotice !== initial.loginNotice ||
    draft.supportEmail !== initial.supportEmail
  );
}
