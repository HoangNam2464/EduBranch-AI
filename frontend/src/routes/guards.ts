import type { LecturerVerificationStatus, Role } from "@/types";
import { PATHS, ROLE_HOME } from "@/routes/paths";

export type GuardDecision =
  | { allowed: true }
  | { allowed: false; kind: "signIn"; redirectTo: string }
  | { allowed: false; kind: "pendingVerification"; redirectTo: string }
  | { allowed: false; kind: "forbidden"; home: string; requiredRole: Role; userRole: Role };

export interface RouteGuardOptions {
  lecturerVerificationStatus?: LecturerVerificationStatus;
  allowUnverifiedLecturer?: boolean;
}

export function evaluateRouteGuard(
  isAuthenticated: boolean,
  userRole: Role | undefined,
  requiredRole?: Role,
  options?: RouteGuardOptions,
): GuardDecision {
  if (!isAuthenticated || !userRole) {
    return {
      allowed: false,
      kind: "signIn",
      redirectTo: requiredRole === "ADMIN" ? PATHS.AUTH.ADMIN_LOGIN : PATHS.AUTH.LOGIN,
    };
  }
  if (requiredRole && userRole !== requiredRole) {
    const lecturerUnverified =
      userRole === "LECTURER" &&
      (options?.lecturerVerificationStatus === "PENDING" ||
        options?.lecturerVerificationStatus === "REJECTED");
    const home = lecturerUnverified
      ? PATHS.LECTURER.PENDING_VERIFICATION
      : ROLE_HOME[userRole];
    return { allowed: false, kind: "forbidden", home, requiredRole, userRole };
  }
  if (
    userRole === "LECTURER" &&
    requiredRole === "LECTURER" &&
    !options?.allowUnverifiedLecturer &&
    (options?.lecturerVerificationStatus === "PENDING" ||
      options?.lecturerVerificationStatus === "REJECTED")
  ) {
    return {
      allowed: false,
      kind: "pendingVerification",
      redirectTo: PATHS.LECTURER.PENDING_VERIFICATION,
    };
  }
  return { allowed: true };
}

export type PortalLabelKey = "login" | "lecturer" | "student" | "admin";

export function resolvePortal(
  isAuthenticated: boolean,
  userRole: Role | undefined,
): { path: string; labelKey: PortalLabelKey } {
  if (!isAuthenticated || !userRole) {
    return { path: PATHS.AUTH.LOGIN, labelKey: "login" };
  }
  const labelKey: PortalLabelKey =
    userRole === "LECTURER" ? "lecturer" : userRole === "ADMIN" ? "admin" : "student";
  return { path: ROLE_HOME[userRole], labelKey };
}
