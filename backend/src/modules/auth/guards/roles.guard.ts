import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Role } from "../auth.types";
import { ROLES_KEY } from "../decorators/roles.decorator";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";

/**
 * RolesGuard — Enforces role-based authorization and Lecturer verification gate (Spec 021 A1).
 *
 * Rules:
 * - If route is marked with @Public(), access is granted without checking roles.
 * - If @Roles(...) specifies allowed roles, req.user must exist and req.user.role must match first.
 * - Across all non-Public controllers except AuthController (`GET /auth/me`, `POST /auth/logout`),
 *   if req.user.role === 'LECTURER' and lecturerVerificationStatus is 'PENDING' or 'REJECTED',
 *   reject immediately with 403 LECTURER_NOT_VERIFIED — even when @Roles() metadata is omitted.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request?.user;

    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (requiredRoles && requiredRoles.length > 0) {
      if (!user || !user.role) {
        throw new ForbiddenException("Forbidden resource: missing authenticated user role");
      }

      const hasRole = requiredRoles.includes(user.role as Role);
      if (!hasRole) {
        throw new ForbiddenException(
          `Forbidden resource: requires role ${requiredRoles.join(" or ")}`,
        );
      }
    }

    const controllerName = context.getClass()?.name;
    if (
      controllerName !== "AuthController" &&
      user?.role === "LECTURER" &&
      (user.lecturerVerificationStatus === "PENDING" ||
        user.lecturerVerificationStatus === "REJECTED")
    ) {
      throw new ForbiddenException({
        statusCode: 403,
        error: "Forbidden",
        message: "Lecturer account is pending administrator verification",
        code: "LECTURER_NOT_VERIFIED",
      });
    }

    return true;
  }
}
