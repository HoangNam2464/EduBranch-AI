import type { Role } from "@/types";
import { PATHS, ROLE_HOME, ROLE_ROOT } from "@/routes/paths";

export const DEFAULT_ROLE_REDIRECT: Record<Role, string> = ROLE_HOME;

function isInsideRoleTree(pathname: string, role: Role): boolean {
  const root = ROLE_ROOT[role];
  return pathname === root || pathname.startsWith(`${root}/`);
}

const PROHIBITED_RETURN_PATHS = new Set([`${PATHS.STUDENT.ROOT}/cases`, `${PATHS.STUDENT.ROOT}/cases/`]);

/**
 * Rejects user-private attempt, submission feedback, and Socratic challenge instance sub-paths
 * so shared-browser sign-in never routes a newly signed-in user into another user's private UUID,
 * while preserving direct case entry links (`/student/cases/:caseId/branching-play` & `/review-study`).
 */
function isUserPrivateInstancePath(pathname: string): boolean {
  if (pathname.includes("/attempt/")) return true;
  if (pathname.includes("/challenge/")) return true;
  if (/^\/student\/cases\/[^/]+\/review-study\/.+/.test(pathname)) return true;
  return false;
}

export function resolveSafeReturnUrl(
  rawReturnUrl: unknown,
  role: Role,
): string {
  const fallback = ROLE_HOME[role] || PATHS.STUDENT.ROOT;

  if (!rawReturnUrl || typeof rawReturnUrl !== "string") {
    return fallback;
  }

  const trimmed = rawReturnUrl.trim();
  if (!trimmed) {
    return fallback;
  }

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return fallback;
  }

  if (trimmed.startsWith("//")) {
    return fallback;
  }

  if (trimmed.includes("\\")) {
    return fallback;
  }

  if (!trimmed.startsWith("/")) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") {
      return fallback;
    }
  } catch {
    return fallback;
  }

  const pathname = parsed.pathname;

  if (PROHIBITED_RETURN_PATHS.has(pathname) || isUserPrivateInstancePath(pathname)) {
    return fallback;
  }

  if (!ROLE_ROOT[role] || !isInsideRoleTree(pathname, role)) {
    return fallback;
  }

  return `${pathname}${parsed.search}${parsed.hash}`;
}
