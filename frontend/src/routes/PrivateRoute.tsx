import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuthStore } from "@/stores/authStore";
import { evaluateRouteGuard } from "@/routes/guards";
import { ForbiddenPage } from "@/pages/errors/ForbiddenPage";
import type { Role } from "@/types";

interface PrivateRouteProps {
  children: ReactNode;
  /** Role required to enter the wrapped route tree. Omit to only require sign-in. */
  role?: Role;
  /** True only on `/lecturer/pending-verification` so pending lecturers can view their status screen. */
  allowUnverifiedLecturer?: boolean;
}

/**
 * Shared role & lecturer-verification guard for the Lecturer, Student and Admin route trees.
 * UI-only: every protected API call is still authorized by the backend (`JwtAuthGuard` + `RolesGuard`).
 */
export function PrivateRoute({
  children,
  role,
  allowUnverifiedLecturer = false,
}: PrivateRouteProps) {
  const { isAuthenticated, user, explicitLogout } = useAuthStore();
  const location = useLocation();
  const decision = evaluateRouteGuard(isAuthenticated, user?.role, role, {
    lecturerVerificationStatus: user?.lecturerVerificationStatus,
    allowUnverifiedLecturer,
  });

  if (decision.allowed) return <>{children}</>;

  if (decision.kind === "signIn") {
    return (
      <Navigate
        to={decision.redirectTo}
        state={explicitLogout ? undefined : { from: location }}
        replace
      />
    );
  }

  if (decision.kind === "pendingVerification") {
    return <Navigate to={decision.redirectTo} replace />;
  }

  return <ForbiddenPage requiredRole={decision.requiredRole} />;
}
