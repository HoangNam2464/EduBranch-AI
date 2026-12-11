import { AUDIT_EVENT_TYPES, type AuditEventType } from "../../common/audit/audit.types";

/**
 * Pure helpers for the admin module (spec 007). No I/O, unit-tested in admin-format.spec.ts.
 * Bilingual VI/EN event & login-reason search helpers selectively ported from PR #103
 * (EBA-114, Co-authored-by: Nguyen Duc Anh).
 */

const EVENT_SEARCH_LABELS: Record<AuditEventType, string[]> = {
  LOGIN_SUCCEEDED: ["đăng nhập thành công", "sign-in succeeded", "sign in succeeded", "signed in"],
  LOGIN_FAILED: ["đăng nhập thất bại", "sign-in failed", "sign in failed", "login failed"],
  USER_LOCKED: ["khóa tài khoản", "account locked"],
  USER_UNLOCKED: ["mở khóa tài khoản", "account unlocked"],
  USER_ROLE_CHANGED: ["đổi vai trò người dùng", "user role changed"],
  LECTURER_VERIFIED: ["xác minh giảng viên", "duyệt giảng viên", "lecturer verified"],
  LECTURER_REJECTED: ["từ chối xác minh giảng viên", "lecturer verification rejected", "lecturer rejected"],
  COURSE_ARCHIVED: ["lưu trữ khóa học", "đóng khóa học", "course archived"],
  COURSE_RESTORED: ["khôi phục khóa học", "mở lại khóa học", "course restored"],
  CASE_GENERATED: ["sinh case bằng ai", "ai case generated", "case generated"],
  CASE_GENERATION_FAILED: ["sinh case bằng ai thất bại", "ai case generation failed", "case generation failed"],
  CASE_STATUS_CHANGED: ["đổi trạng thái case", "case status changed"],
  MATERIAL_UPLOADED: ["tải lên tài liệu", "material uploaded"],
  SETTINGS_UPDATED: ["cập nhật cài đặt hệ thống", "system settings updated"],
};

const LOGIN_REASON_SEARCH_LABELS: Record<string, string[]> = {
  UNKNOWN_ACCOUNT: ["tài khoản không tồn tại", "unknown account"],
  BAD_PASSWORD: ["sai mật khẩu", "wrong password", "bad password"],
  ACCOUNT_LOCKED: ["tài khoản đang bị khóa", "account is locked", "account locked"],
};

/** Audit event types whose Vietnamese or English label contains `search` (case-insensitive, EBA-114). */
export function matchingAuditEventTypes(search: string): AuditEventType[] {
  const needle = (search ?? "").trim().toLowerCase();
  if (!needle) return [];
  return AUDIT_EVENT_TYPES.filter((code) =>
    EVENT_SEARCH_LABELS[code].some((label) => label.includes(needle)),
  );
}

/** Login failure reason codes whose Vietnamese or English label contains `search` (case-insensitive, EBA-114). */
export function matchingLoginFailureReasons(search: string): string[] {
  const needle = (search ?? "").trim().toLowerCase();
  if (!needle) return [];
  return Object.entries(LOGIN_REASON_SEARCH_LABELS)
    .filter(([, labels]) => labels.some((label) => label.includes(needle)))
    .map(([code]) => code);
}

/** Time zone used for "today" / "this month" boundaries (INFERENCE: the product runs at a Vietnamese university). */
export const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";

export function pageParams(page?: number, size?: number) {
  const p = page && page > 0 ? Math.floor(page) : 1;
  const s = size && size > 0 ? Math.min(Math.floor(size), 100) : 20;
  return { page: p, size: s, offset: (p - 1) * s };
}

/** Escapes LIKE wildcards so a search term is matched literally (used with `ESCAPE '\'`). */
export function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export function toInt(v: unknown): number {
  const n = typeof v === "number" ? v : parseInt(String(v ?? "0"), 10);
  return Number.isFinite(n) ? n : 0;
}

export function percentages(students: number, lecturers: number, admins: number) {
  const total = students + lecturers + admins;
  if (total === 0) return { studentPercent: 0, lecturerPercent: 0, adminPercent: 0 };
  const studentPercent = Math.round((students / total) * 100);
  const lecturerPercent = Math.round((lecturers / total) * 100);
  return { studentPercent, lecturerPercent, adminPercent: Math.max(0, 100 - studentPercent - lecturerPercent) };
}

type Meta = Record<string, unknown>;

/**
 * Short, non-sensitive description of an audit event's context for tables (10.2 / 10.9).
 * Only keys written by the services are read; anything else in meta is ignored.
 */
export function describeEventMeta(meta: Meta | null | undefined, fallbackCourseCode?: string | null): string {
  if (!meta && !fallbackCourseCode) return "";
  const parts: string[] = [];
  const courseCode =
    typeof meta?.courseCode === "string" && meta.courseCode
      ? meta.courseCode
      : typeof fallbackCourseCode === "string" && fallbackCourseCode
        ? fallbackCourseCode
        : "";
  if (courseCode) parts.push(courseCode);
  if (typeof meta?.courseName === "string" && meta.courseName) parts.push(meta.courseName);
  if (typeof meta?.caseTitle === "string" && meta.caseTitle) parts.push(meta.caseTitle);
  if (typeof meta?.fileName === "string" && meta.fileName) parts.push(meta.fileName);
  if (typeof meta?.from === "string" && typeof meta?.to === "string") parts.push(`${meta.from} → ${meta.to}`);
  if (typeof meta?.targetName === "string" && meta.targetName) parts.push(meta.targetName);
  if (Array.isArray(meta?.fields)) parts.push(meta.fields.join(", "));
  else if (typeof meta?.fields === "string" && meta.fields) parts.push(meta.fields);
  if (typeof meta?.reason === "string" && meta.reason) parts.push(meta.reason);
  if (typeof meta?.errorCode === "string" && meta.errorCode) parts.push(meta.errorCode);
  if (typeof meta?.durationMs === "number") parts.push(`${(meta.durationMs / 1000).toFixed(1)}s`);
  return parts.join(" · ");
}

function isSafeDiagnosticToken(value: string): boolean {
  if (!value) return false;
  if (/(api[_-]?key|secret|token|bearer|password|sk-[a-z0-9]|AIza[0-9A-Za-z_-]|https?:\/\/)/i.test(value)) {
    return false;
  }
  return true;
}

function sanitizeDiagnosticString(raw: unknown, maxLen = 160): string {
  if (typeof raw !== "string") return "";
  const singleLine = raw.replace(/\s+/g, " ").trim();
  if (!singleLine || !isSafeDiagnosticToken(singleLine)) return "";
  return singleLine.slice(0, maxLen);
}

/**
 * Distinct, sanitized structured diagnostic details for the 10.9 Log Detail Dialog.
 * Never exposes secrets, tokens, URLs, or stack traces, and avoids repeating `eventTitle` or `eventMeta`.
 */
export function describeEventDetails(
  eventType: string,
  meta: Meta | null | undefined,
  targetId?: string | null,
  fallbackCourseCode?: string | null,
): string {
  const details: string[] = [];
  const courseCode =
    sanitizeDiagnosticString(meta?.courseCode, 32) || sanitizeDiagnosticString(fallbackCourseCode, 32);
  const courseName = sanitizeDiagnosticString(meta?.courseName, 80);
  const caseTitle = sanitizeDiagnosticString(meta?.caseTitle, 100);
  const fileName = sanitizeDiagnosticString(meta?.fileName, 100);
  const targetName = sanitizeDiagnosticString(meta?.targetName, 80);
  const learningMode = sanitizeDiagnosticString(meta?.learningMode, 32);
  const scope = sanitizeDiagnosticString(meta?.scope, 40);
  const reason = sanitizeDiagnosticString(meta?.reason, 120);
  const errorCode = sanitizeDiagnosticString(meta?.errorCode, 40);

  if (learningMode) {
    details.push(learningMode === "REVIEW_STUDY" ? "Review Study" : learningMode === "BRANCHING_STUDY" ? "Branching Study" : learningMode);
  }
  if (courseCode && courseName) {
    details.push(`${courseCode} (${courseName})`);
  } else if (courseCode) {
    details.push(courseCode);
  } else if (courseName) {
    details.push(courseName);
  }
  if (caseTitle) details.push(caseTitle);
  if (fileName) details.push(fileName);
  if (targetName && !(typeof meta?.from === "string" && typeof meta?.to === "string")) {
    details.push(targetName);
  }
  if (typeof meta?.from === "string" && typeof meta?.to === "string") {
    const prefix = targetName ? `${targetName}: ` : "";
    details.push(`${prefix}${meta.from} → ${meta.to}`);
  }
  if (scope) details.push(scope);
  if (Array.isArray(meta?.fields) && meta.fields.length > 0) {
    details.push(meta.fields.map((f) => String(f)).join(", "));
  } else if (typeof meta?.fields === "string" && meta.fields.trim()) {
    details.push(meta.fields.trim());
  }
  if (typeof meta?.decisionsCount === "number") {
    details.push(`decisions=${meta.decisionsCount}`);
  }
  if (typeof meta?.materialsCount === "number") {
    details.push(`materials=${meta.materialsCount}`);
  }
  if (typeof meta?.durationMs === "number") {
    details.push(`${(meta.durationMs / 1000).toFixed(1)}s (${Math.round(meta.durationMs)}ms)`);
  }
  if (errorCode) {
    details.push(errorCode);
  }
  if (reason && reason !== errorCode) {
    details.push(reason);
  }
  if (typeof targetId === "string" && targetId.trim()) {
    const shortRef = targetId.replace(/-/g, "").slice(0, 8).toUpperCase();
    if (shortRef) details.push(`REF-${shortRef}`);
  }

  const joined = details.join(" · ");
  const metaSummary = describeEventMeta(meta, fallbackCourseCode);
  if (!joined || joined === eventType || joined === metaSummary) {
    return "";
  }
  return joined;
}

/**
 * Sanitized failure / status note for 10.7 `recentGenerations` rows.
 */
export function describeGenerationNote(eventType: string, meta: Meta | null | undefined): string {
  if (eventType === "CASE_GENERATED" || !meta) return "";
  const parts: string[] = [];
  const errorCode = sanitizeDiagnosticString(meta.errorCode, 40);
  const reason = sanitizeDiagnosticString(meta.reason, 140);
  const detail = sanitizeDiagnosticString(meta.detail, 140);
  if (errorCode) parts.push(errorCode);
  if (reason && reason !== errorCode) parts.push(reason);
  if (detail && detail !== reason && detail !== errorCode) parts.push(detail);
  return parts.join(" · ");
}

/**
 * Formats active AI provider & model into clean human-readable display strings without exposing keys or URLs.
 */
export function resolveAiProviderAndModel(health?: {
  provider?: string | null;
  model?: string | null;
} | null): { provider: string; model: string } {
  const rawProvider = sanitizeDiagnosticString(
    health?.provider || process.env.AI_PROVIDER || process.env.LLM_PROVIDER || "gemini",
    50,
  );
  const lowerProv = rawProvider.toLowerCase();
  let provider = "Google Gemini";
  if (lowerProv.includes("openai") || lowerProv === "gpt") {
    provider = "OpenAI";
  } else if (lowerProv.includes("gemini") || lowerProv.includes("google")) {
    provider = "Google Gemini";
  } else if (/^[a-zA-Z0-9 ._-]{2,40}$/.test(rawProvider)) {
    provider = rawProvider;
  }

  const envModel =
    provider === "OpenAI"
      ? process.env.OPENAI_MODEL || "gpt-4o-mini"
      : process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const candidateModel = sanitizeDiagnosticString(health?.model || envModel, 64);
  const model = /^[a-zA-Z0-9._-]{2,64}$/.test(candidateModel)
    ? candidateModel
    : provider === "OpenAI"
      ? "gpt-4o-mini"
      : "gemini-3.5-flash";

  return { provider, model };
}

export function toneOf(outcome: string): "success" | "warning" | "error" {
  if (outcome === "ERROR") return "error";
  if (outcome === "WARNING") return "warning";
  return "success";
}

export function generationStatus(eventType: string, meta: Meta | null | undefined): "COMPLETED" | "TIMEOUT" | "FAILED" {
  if (eventType === "CASE_GENERATED") return "COMPLETED";
  const code = typeof meta?.errorCode === "string" ? meta.errorCode : "";
  const reason = typeof meta?.reason === "string" ? meta.reason : "";
  if (
    code === "HTTP_504" ||
    code === "HTTP_408" ||
    code === "AbortError" ||
    /timeout/i.test(reason)
  ) {
    return "TIMEOUT";
  }
  return "FAILED";
}

/** Stable short code shown in the log table, derived from the event UUID. */
export function eventCode(id: string): string {
  return `EV-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}
