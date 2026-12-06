export type Role = "LECTURER" | "STUDENT" | "ADMIN";

export type LecturerVerificationStatus =
  | "NOT_APPLICABLE"
  | "PENDING"
  | "VERIFIED"
  | "REJECTED";

export type OAuthProviderName = "GOOGLE" | "MICROSOFT";

export interface JwtPayload {
  sub: string;       // user UUID
  email: string;
  role: Role;
  sid?: string;      // auth_sessions.id (Spec 021 A7 stateful revocation)
  iat?: number;
  exp?: number;
}

export interface AuthUserSummary {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  studentCode?: string | null;
  department?: string | null;
  lecturerVerificationStatus?: LecturerVerificationStatus;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUserSummary;
}
