/**
 * 10.9 System logs: turn the API's audit codes into translated labels.
 * The API sends `eventTitle` = audit event type (e.g. `LOGIN_FAILED`) and `eventMeta` = context parts joined
 * by " · " (case title, file name, `DRAFT → REVIEWED`, a login failure reason, …). Only known codes are
 * translated; names typed by users and technical details (error codes, setting keys) are shown as sent.
 */
import {
  ADMIN_LOG_EVENT_GROUPS,
  ADMIN_LOG_TIME_RANGES,
  type AdminLogEventGroup,
  type AdminLogTimeRange,
} from "@/services/adminService";

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** Audit event types written by the backend (`backend/src/common/audit/audit.types.ts`). */
export const AUDIT_EVENT_TYPES = [
  "LOGIN_SUCCEEDED",
  "LOGIN_FAILED",
  "USER_LOCKED",
  "USER_UNLOCKED",
  "USER_ROLE_CHANGED",
  "LECTURER_VERIFIED",
  "LECTURER_REJECTED",
  "COURSE_ARCHIVED",
  "COURSE_RESTORED",
  "CASE_GENERATED",
  "CASE_GENERATION_FAILED",
  "CASE_STATUS_CHANGED",
  "MATERIAL_UPLOADED",
  "SETTINGS_UPDATED",
] as const;

/** `meta.reason` values of LOGIN_FAILED (`backend/src/modules/auth/auth.service.ts`). */
export const LOGIN_FAILURE_REASONS = ["UNKNOWN_ACCOUNT", "BAD_PASSWORD", "ACCOUNT_LOCKED"] as const;

const CASE_STATUSES = ["DRAFT", "REVIEWED", "APPROVED", "PUBLISHED"];
/** `meta.from` / `meta.to` of USER_ROLE_CHANGED (`admin.service.ts` changeRole). */
const USER_ROLES = ["STUDENT", "LECTURER", "ADMIN"];
const has = (list: readonly string[], value: string) => list.includes(value);

/** "A → B" where both sides are case statuses or both are user roles; anything else stays as sent. */
function changeLabel(t: Translate, from: string, to: string): string | null {
  if (has(CASE_STATUSES, from) && has(CASE_STATUSES, to)) return `${t(`g3.status.${from}`)} → ${t(`g3.status.${to}`)}`;
  if (has(USER_ROLES, from) && has(USER_ROLES, to)) {
    return `${t(`g6.users.role.${from.toLowerCase()}`)} → ${t(`g6.users.role.${to.toLowerCase()}`)}`;
  }
  return null;
}

/** Translated event name; an unknown future code is shown as sent rather than hidden. */
export function eventLabel(t: Translate, eventType: string): string {
  return has(AUDIT_EVENT_TYPES, eventType) ? t(`g6.logs.events.${eventType}`) : eventType;
}

function flattenParsedJsonValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (Array.isArray(val)) {
    return val.map(flattenParsedJsonValue).filter(Boolean).join(" · ");
  }
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if ("detail" in obj && Object.keys(obj).length === 1) {
      return flattenParsedJsonValue(obj.detail);
    }
    const priorityKeys = ["code", "detail", "message", "error", "reason"];
    const parts: string[] = [];
    const used = new Set<string>();
    for (const k of priorityKeys) {
      if (k in obj && obj[k] !== undefined && obj[k] !== null) {
        const rendered = flattenParsedJsonValue(obj[k]);
        if (rendered) parts.push(rendered);
        used.add(k);
      }
    }
    for (const [k, v] of Object.entries(obj)) {
      if (used.has(k) || v === undefined || v === null) continue;
      const rendered = flattenParsedJsonValue(v);
      if (rendered) parts.push(`${k}: ${rendered}`);
    }
    return parts.join(" · ");
  }
  return "";
}

function sanitizeJsonFragment(fragment: string): string {
  const trimmed = fragment.trim();
  if (!trimmed) return "";

  // 1. Direct JSON object or array
  if (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    try {
      const parsed = JSON.parse(trimmed);
      const flat = flattenParsedJsonValue(parsed);
      if (flat) return flat;
    } catch {
      // Fall through to regex extraction for truncated JSON blobs
    }
  }

  // 2. Prefix followed by embedded JSON object (e.g. `HTTP 502: {"detail":"..."}`)
  const braceIdx = trimmed.indexOf("{");
  const lastBraceIdx = trimmed.lastIndexOf("}");
  if (braceIdx > 0 && lastBraceIdx > braceIdx) {
    const prefix = trimmed.slice(0, braceIdx).trim().replace(/[:\-–]+$/, "").trim();
    const candidate = trimmed.slice(braceIdx, lastBraceIdx + 1);
    const suffix = trimmed.slice(lastBraceIdx + 1).trim();
    try {
      const parsed = JSON.parse(candidate);
      const flat = flattenParsedJsonValue(parsed);
      if (flat) {
        return [prefix, flat, suffix].filter(Boolean).join(" · ");
      }
    } catch {
      // Fall through
    }
  }

  // 3. Truncated JSON blob fallback (`{"detail":"...`)
  if (trimmed.includes('{"') || trimmed.includes('":')) {
    const match = trimmed.match(/"(?:detail|message|error|reason)"\s*:\s*"([^"]+)/i);
    if (match?.[1]) {
      const prefix = braceIdx > 0 ? trimmed.slice(0, braceIdx).trim().replace(/[:\-–]+$/, "").trim() : "";
      return [prefix, match[1].trim()].filter(Boolean).join(" · ");
    }
  }

  return trimmed;
}

/**
 * Converts raw JSON error/detail blobs (`{"detail":...}`) in system logs into clean human-readable text.
 */
export function sanitizeLogText(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .split(" · ")
    .map(sanitizeJsonFragment)
    .filter(Boolean)
    .join(" · ");
}

const TECHNICAL_STATUS_PATTERN = /^HTTP[_\s-]?(\d{3})$/i;

function humanizeTechnicalFragment(part: string, t: Translate): string {
  const trimmed = part.trim();
  if (!trimmed) return "";
  const httpMatch = trimmed.match(TECHNICAL_STATUS_PATTERN);
  if (httpMatch) {
    const code = Number(httpMatch[1]);
    if (code === 429) return t("g3.generation.failedTitle");
    if (code === 408 || code === 504) return t("g6.noData.apiUnavailable");
    if (code === 403) return t("states.forbidden.title");
    return t("g6.logs.events.CASE_GENERATION_FAILED");
  }
  if (
    /^AI Service error\s*\(\d+\)(?:\s*:\s*.*)?$/i.test(trimmed) ||
    /^Internal ingestion error$/i.test(trimmed) ||
    /^AI ingestion failed$/i.test(trimmed)
  ) {
    return t("g2.materials.statusFailed");
  }
  return trimmed;
}

/** Context line with raw JSON blobs and technical status tokens sanitized into readable labels. */
export function eventMetaLabel(t: Translate, eventMeta: string | undefined): string {
  const sanitized = sanitizeLogText(eventMeta);
  if (!sanitized) return "";
  const mapped = sanitized
    .split(" · ")
    .map((part) => {
      if (has(LOGIN_FAILURE_REASONS, part)) return t(`g6.logs.reasons.${part}`);
      const change = part.match(/^([A-Z]+) → ([A-Z]+)$/);
      if (change) {
        const translated = changeLabel(t, change[1], change[2]);
        if (translated) return translated;
      }
      return humanizeTechnicalFragment(part, t);
    })
    .filter(Boolean);
  // Deduplicate adjacent identical phrases (e.g. "AI Service error (500) · Internal ingestion error")
  return mapped.filter((item, idx) => idx === 0 || item !== mapped[idx - 1]).join(" · ");
}

export type AdminLogOutcomeFilter = "ALL" | "SUCCESS" | "WARNING" | "ERROR";

const ERROR_AUDIT_TYPES: readonly string[] = ["LOGIN_FAILED", "CASE_GENERATION_FAILED"];
const NON_SUCCESS_AUDIT_TYPES: readonly string[] = [
  "LOGIN_FAILED",
  "CASE_GENERATION_FAILED",
  "LECTURER_REJECTED",
];

/**
 * Intersects the selected event group with the selected outcome filter (`ALL` | `SUCCESS` | `WARNING` | `ERROR`)
 * using only valid backend `AUDIT_EVENT_TYPES` (`AdminLogsQueryDto` forbids unknown query params).
 */
export function resolveAdminLogEventTypes(
  eventFilter: "ALL" | AdminLogEventGroup,
  outcomeFilter: AdminLogOutcomeFilter,
): { skipFetch: boolean; eventTypes?: readonly string[] } {
  if (eventFilter === "ALL" && outcomeFilter === "ALL") {
    return { skipFetch: false, eventTypes: undefined };
  }
  if (outcomeFilter === "WARNING") {
    return {
      skipFetch: false,
      eventTypes: eventFilter === "ALL" ? undefined : [...ADMIN_LOG_EVENT_GROUPS[eventFilter]],
    };
  }
  const basePool: readonly string[] =
    eventFilter === "ALL" ? AUDIT_EVENT_TYPES : ADMIN_LOG_EVENT_GROUPS[eventFilter];
  const filtered =
    outcomeFilter === "ALL"
      ? [...basePool]
      : outcomeFilter === "ERROR"
        ? basePool.filter((code) => ERROR_AUDIT_TYPES.includes(code))
        : basePool.filter((code) => !NON_SUCCESS_AUDIT_TYPES.includes(code));

  if (filtered.length === 0) {
    return { skipFetch: true, eventTypes: [] };
  }
  return { skipFetch: false, eventTypes: filtered };
}

export function matchesAdminLogOutcome(
  status: "SUCCESS" | "WARNING" | "ERROR",
  outcomeFilter: AdminLogOutcomeFilter,
): boolean {
  if (outcomeFilter === "ALL") return true;
  if (outcomeFilter === "SUCCESS") return status === "SUCCESS";
  if (outcomeFilter === "WARNING") return status === "WARNING";
  return status === "ERROR";
}

export function parseAdminLogsSearchParams(params: URLSearchParams): {
  eventFilter: "ALL" | AdminLogEventGroup;
  outcomeFilter: AdminLogOutcomeFilter;
  timeFilter: AdminLogTimeRange;
} {
  if (params.get("filter") === "case_generation_error") {
    return { eventFilter: "aiGen", outcomeFilter: "ERROR", timeFilter: "all" };
  }
  const rawGroup = (params.get("eventGroup") ?? "").trim();
  const eventFilter: "ALL" | AdminLogEventGroup =
    rawGroup && rawGroup in ADMIN_LOG_EVENT_GROUPS
      ? (rawGroup as AdminLogEventGroup)
      : "ALL";

  const rawOutcome = (params.get("outcome") ?? params.get("result") ?? "").trim().toUpperCase();
  const outcomeFilter: AdminLogOutcomeFilter =
    rawOutcome === "SUCCESS" || rawOutcome === "WARNING" || rawOutcome === "ERROR"
      ? rawOutcome
      : "ALL";

  const rawRange = (params.get("timeRange") ?? params.get("range") ?? "").trim();
  const timeFilter: AdminLogTimeRange = (ADMIN_LOG_TIME_RANGES as readonly string[]).includes(rawRange)
    ? (rawRange as AdminLogTimeRange)
    : outcomeFilter === "ERROR" || eventFilter !== "ALL"
      ? "30d"
      : "today";

  return { eventFilter, outcomeFilter, timeFilter };
}
