import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuthStore } from "@/stores/authStore";
import { evaluateRouteGuard } from "@/routes/guards";
import { ForbiddenPage } from "@/pages/errors/ForbiddenPage";
import type { Role } from "@/types";

interface PrivateRouteProps {
  children: ReactNode;
  role?: Role;
  allowUnverifiedLecturer?: boolean;
}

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
