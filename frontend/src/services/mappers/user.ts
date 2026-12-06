import type { LecturerVerificationStatus, Role } from "@/types";

/**
 * Wire format of `GET /users/me` (backend/src/modules/user/user.service.ts `getProfile`).
 */
export interface UserProfileRow {
  id: string;
  email: string;
  fullName: string;
  role: string;
  createdAt: string;
  language?: string;
  studentCode?: string | null;
  department?: string | null;
  lecturerVerificationStatus?: LecturerVerificationStatus;
}

/** Account profile shown on 09.1 / 09.2 (Spec 021 A5 adds optional studentCode & department). */
export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  /** Account creation time = "Ngày tham gia" (ISO string). */
  joinedAt: string;
  studentCode?: string | null;
  department?: string | null;
  lecturerVerificationStatus?: LecturerVerificationStatus;
}

const ROLES: readonly Role[] = ["LECTURER", "STUDENT", "ADMIN"];

export function toUserProfile(row: UserProfileRow): UserProfile {
  const role = ROLES.find((r) => r === row.role);
  if (!role) throw new Error(`Unknown role "${row.role}" in /users/me`);
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    role,
    joinedAt: row.createdAt,
    ...(row.studentCode !== undefined ? { studentCode: row.studentCode } : {}),
    ...(row.department !== undefined ? { department: row.department } : {}),
    ...(row.lecturerVerificationStatus !== undefined
      ? { lecturerVerificationStatus: row.lecturerVerificationStatus }
      : {}),
  };
}
