import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import * as fs from "fs";
import * as path from "path";
import { DatabaseService } from "../../common/database/database.service";
import { AuditService } from "../../common/audit/audit.service";
import { AiHealthService } from "./ai-health.service";
import { resolveMaxUploadMb } from "../material/material.service";
import {
  APP_TIME_ZONE,
  describeEventDetails,
  describeEventMeta,
  describeGenerationNote,
  eventCode,
  generationStatus,
  likePattern,
  matchingAuditEventTypes,
  matchingLoginFailureReasons,
  pageParams,
  percentages,
  resolveAiProviderAndModel,
  toInt,
  toneOf,
} from "./admin-format";
import type {
  AcknowledgeAdminAlertsDto,
  AdminCasesQueryDto,
  AdminCoursesQueryDto,
  AdminLogsQueryDto,
  AdminUsersQueryDto,
  OverviewActivityRange,
  UpdateSettingsDto,
} from "./dto/admin-query.dto";

/** Start of "today" and "this month" in the app time zone, as SQL fragments. */
const TODAY = `(date_trunc('day', NOW() AT TIME ZONE '${APP_TIME_ZONE}') AT TIME ZONE '${APP_TIME_ZONE}')`;
const MONTH = `(date_trunc('month', NOW() AT TIME ZONE '${APP_TIME_ZONE}') AT TIME ZONE '${APP_TIME_ZONE}')`;

const SETTINGS_DEFAULTS = {
  platformName: "EduBranch AI",
  operatorUnit: "Đồ án C1SE.65 · Trường Đại học Duy Tân",
  loginNotice: "",
  supportEmail: "support@edubranch.ai",
  aiPolicyNote: "",
} as const;
type SettingKey = keyof typeof SETTINGS_DEFAULTS;
const SETTING_KEYS = Object.keys(SETTINGS_DEFAULTS) as SettingKey[];

/** 409 with the standard Nest error fields plus a stable code for the FE. */
function conflict(message: string, code: string) {
  return new ConflictException({ statusCode: 409, error: "Conflict", message, code });
}

function readPackageVersion(): string | null {
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf8");
    const version = JSON.parse(raw).version;
    return typeof version === "string" ? version : null;
  } catch {
    return null;
  }
}

/**
 * Admin read models and account actions (BE-032, spec 007 US3).
 * Never reads reasoning, submissions, reflections or Challenge Support messages (AC-A12).
 */
@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);
  private readonly version = readPackageVersion();

  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly aiHealth: AiHealthService,
  ) {}

  // ---------------------------------------------------------------------------
  // 10.2 Overview
  // ---------------------------------------------------------------------------
  async getOverview(range: OverviewActivityRange = "7d", actorId?: string) {
    const normalizedRange: OverviewActivityRange = range === "30d" ? "30d" : "7d";
    const daysBack = normalizedRange === "30d" ? 29 : 6;
    const ackKey = actorId ? `admin_alert_acks:${actorId}` : null;
    const [users, courses, cases, events, materials, weekly, activity, byCourse, recent, ai, storedAcksRes] =
      await Promise.all([
        this.db.query(
          `SELECT COUNT(*)                                             AS total,
                  COUNT(*) FILTER (WHERE created_at >= ${MONTH})        AS growth,
                  COUNT(*) FILTER (WHERE role = 'STUDENT')             AS students,
                  COUNT(*) FILTER (WHERE role = 'LECTURER')            AS lecturers,
                  COUNT(*) FILTER (WHERE role = 'ADMIN')               AS admins,
                  COUNT(*) FILTER (WHERE is_active = FALSE)            AS locked,
                  COUNT(*) FILTER (WHERE role = 'LECTURER' AND lecturer_verification_status = 'PENDING') AS pending_lecturers,
                  MAX(created_at) FILTER (WHERE role = 'LECTURER' AND lecturer_verification_status = 'PENDING') AS last_pending_at,
                  MAX(updated_at) FILTER (WHERE is_active = FALSE)     AS last_locked_at
             FROM users`,
        ),
        this.db.query(
          `SELECT COUNT(*) FILTER (WHERE is_active = TRUE)                          AS open,
                  COUNT(*) FILTER (WHERE is_active = TRUE AND created_at >= ${MONTH}) AS growth
             FROM courses`,
        ),
        this.db.query(
          `SELECT COUNT(*)                                                                  AS total,
                  COUNT(*) FILTER (WHERE rc.status = 'DRAFT')                               AS draft,
                  COUNT(*) FILTER (WHERE rc.status = 'REVIEWED')                            AS reviewed,
                  COUNT(*) FILTER (WHERE rc.status = 'APPROVED')                            AS approved,
                  COUNT(*) FILTER (WHERE rc.status = 'PUBLISHED')                           AS published,
                  COUNT(*) FILTER (WHERE rc.status = 'PUBLISHED' AND rc.updated_at >= ${MONTH}) AS growth,
                  COUNT(*) FILTER (WHERE rc.learning_mode = 'BRANCHING_STUDY')              AS branching,
                  COUNT(*) FILTER (WHERE rc.learning_mode = 'REVIEW_STUDY')                 AS review,
                  COUNT(*) FILTER (WHERE rc.status = 'PUBLISHED' AND rc.learning_mode = 'BRANCHING_STUDY') AS published_branching,
                  COUNT(*) FILTER (WHERE rc.status = 'PUBLISHED' AND rc.learning_mode = 'REVIEW_STUDY')    AS published_review
             FROM (
               SELECT DISTINCT ON (case_group_id)
                      id, status, learning_mode, created_at, updated_at
                 FROM cases
                ORDER BY case_group_id, (status = 'PUBLISHED') DESC, version DESC, updated_at DESC
             ) rc`,
        ),
        this.db.query(
          `SELECT COUNT(*) FILTER (WHERE event_type = 'CASE_GENERATED'
                                     AND created_at >= NOW() - INTERVAL '30 days')        AS generations,
                  COUNT(*) FILTER (WHERE event_type = 'CASE_GENERATION_FAILED'
                                     AND created_at >= NOW() - INTERVAL '30 days')        AS generation_failures,
                  COUNT(*) FILTER (WHERE event_type = 'CASE_GENERATION_FAILED'
                                     AND created_at >= NOW() - INTERVAL '30 days'
                                     AND COALESCE(meta->>'errorCode', '') IN ('HTTP_504', 'HTTP_408')) AS timeout_failures,
                  AVG((meta->>'durationMs')::numeric) FILTER (WHERE event_type = 'CASE_GENERATED'
                                     AND created_at >= NOW() - INTERVAL '30 days')        AS avg_gen_ms,
                  MAX(created_at) FILTER (WHERE event_type = 'CASE_GENERATION_FAILED'
                                     AND created_at >= NOW() - INTERVAL '30 days')        AS last_gen_fail_at,
                  COUNT(*) FILTER (WHERE event_type = 'LOGIN_FAILED'
                                     AND created_at >= NOW() - INTERVAL '24 hours')       AS login_failures,
                  MAX(created_at) FILTER (WHERE event_type = 'LOGIN_FAILED'
                                     AND created_at >= NOW() - INTERVAL '24 hours')       AS last_login_fail_at
             FROM audit_events`,
        ),
        this.db.query(
          `SELECT COUNT(*)                                                     AS total,
                  COUNT(*) FILTER (WHERE m.processing_status = 'COMPLETED')    AS completed,
                  COUNT(*) FILTER (WHERE m.processing_status = 'PROCESSING')   AS processing,
                  COUNT(*) FILTER (WHERE m.processing_status = 'PENDING')      AS pending,
                  COUNT(*) FILTER (WHERE m.processing_status = 'FAILED')       AS failed,
                  MAX(m.updated_at) FILTER (WHERE m.processing_status = 'FAILED') AS last_failed_at,
                  ARRAY_REMOVE(ARRAY_AGG(DISTINCT co.course_code) FILTER (WHERE m.processing_status = 'FAILED'), NULL) AS failed_courses
             FROM teaching_materials m
             LEFT JOIN courses co ON co.id = m.course_id`,
        ),
        this.db.query(
          `WITH weeks AS (
             SELECT generate_series(
                      date_trunc('week', NOW() AT TIME ZONE '${APP_TIME_ZONE}') - INTERVAL '7 weeks',
                      date_trunc('week', NOW() AT TIME ZONE '${APP_TIME_ZONE}'),
                      INTERVAL '1 week') AS week_start
           )
           SELECT to_char(w.week_start, 'YYYY-MM-DD') AS week_start,
                  (SELECT COUNT(*) FROM users u
                    WHERE (u.created_at AT TIME ZONE '${APP_TIME_ZONE}') >= w.week_start
                      AND (u.created_at AT TIME ZONE '${APP_TIME_ZONE}') <  w.week_start + INTERVAL '1 week') AS count
             FROM weeks w
            ORDER BY w.week_start`,
        ),
        this.db.query(
          `WITH days AS (
             SELECT generate_series(
                      date_trunc('day', NOW() AT TIME ZONE '${APP_TIME_ZONE}') - ($1::int * INTERVAL '1 day'),
                      date_trunc('day', NOW() AT TIME ZONE '${APP_TIME_ZONE}'),
                      INTERVAL '1 day'
                    ) AS day_start
           )
           SELECT to_char(d.day_start, 'YYYY-MM-DD') AS date,
                  (SELECT COUNT(*)
                     FROM audit_events ae
                    WHERE ae.event_type = 'LOGIN_SUCCEEDED'
                      AND (ae.created_at AT TIME ZONE '${APP_TIME_ZONE}') >= d.day_start
                      AND (ae.created_at AT TIME ZONE '${APP_TIME_ZONE}') <  d.day_start + INTERVAL '1 day') AS logins,
                  ((SELECT COUNT(*)
                      FROM branching_attempts ba
                     WHERE ba.is_completed = TRUE
                       AND (COALESCE(ba.completed_at, ba.updated_at) AT TIME ZONE '${APP_TIME_ZONE}') >= d.day_start
                       AND (COALESCE(ba.completed_at, ba.updated_at) AT TIME ZONE '${APP_TIME_ZONE}') <  d.day_start + INTERVAL '1 day')
                   +
                   (SELECT COUNT(*)
                      FROM review_study_submissions rss
                     WHERE (rss.submitted_at AT TIME ZONE '${APP_TIME_ZONE}') >= d.day_start
                       AND (rss.submitted_at AT TIME ZONE '${APP_TIME_ZONE}') <  d.day_start + INTERVAL '1 day')) AS learning_completions,
                  (SELECT COUNT(*)
                     FROM (
                       SELECT DISTINCT ON (ca.case_group_id) ca.case_group_id, ca.updated_at
                         FROM cases ca
                        WHERE ca.status = 'PUBLISHED'
                        ORDER BY ca.case_group_id, ca.version DESC, ca.updated_at DESC
                     ) rep_pub
                    WHERE (rep_pub.updated_at AT TIME ZONE '${APP_TIME_ZONE}') >= d.day_start
                      AND (rep_pub.updated_at AT TIME ZONE '${APP_TIME_ZONE}') <  d.day_start + INTERVAL '1 day') AS published_cases
             FROM days d
            ORDER BY d.day_start ASC`,
          [daysBack],
        ),
        this.db.query(
          `SELECT co.course_code, co.name,
                  COUNT(ca.id) FILTER (WHERE ca.status = 'PUBLISHED') AS pub_count,
                  COUNT(ca.id) FILTER (WHERE ca.status = 'DRAFT')     AS draft_count,
                  COUNT(ca.id)                                        AS total_count
             FROM courses co
             JOIN (
               SELECT DISTINCT ON (case_group_id)
                      id, course_id, status
                 FROM cases
                ORDER BY case_group_id, (status = 'PUBLISHED') DESC, version DESC, updated_at DESC
             ) ca ON ca.course_id = co.id
            GROUP BY co.id, co.course_code, co.name
            ORDER BY COUNT(ca.id) DESC, co.name
            LIMIT 8`,
        ),
        this.recentEvents(5),
        this.aiHealth.check(),
        ackKey
          ? this.db.query(`SELECT value FROM system_settings WHERE key = $1`, [ackKey])
          : Promise.resolve({ rows: [] as Array<{ value?: string }> }),
      ]);

    const u = users.rows[0] ?? {};
    const students = toInt(u.students);
    const lecturers = toInt(u.lecturers);
    const admins = toInt(u.admins);
    const lockedUsersCount = toInt(u.locked);
    const pendingLecturersCount = toInt(u.pending_lecturers);
    const cs = cases.rows[0] ?? {};
    const ev = events.rows[0] ?? {};
    const mat = materials.rows[0] ?? {};

    const alerts = [
      { id: "pending_lecturer", type: "pending_lecturer", message: "pending_lecturer", count: pendingLecturersCount },
      { id: "indexing_failure", type: "indexing_failure", message: "indexing_failure", count: toInt(mat.failed) },
      { id: "login_failure", type: "login_failure", message: "login_failure", count: toInt(ev.login_failures) },
      { id: "locked_account", type: "locked_account", message: "locked_account", count: lockedUsersCount },
    ].filter((a) => a.count > 0);

    const storedAcks = this.parseAlertAckMap(storedAcksRes?.rows?.[0]?.value);
    const toIsoOrNull = (val: unknown): string | null => {
      if (!val) return null;
      const d = val instanceof Date ? val : new Date(String(val));
      return Number.isNaN(d.getTime()) ? null : d.toISOString();
    };
    const failedCourseCodes = Array.isArray(mat.failed_courses)
      ? mat.failed_courses.map((c: unknown) => String(c)).filter(Boolean)
      : [];
    const aiGenFailures = toInt(ev.generation_failures);
    const timeoutFailures = toInt(ev.timeout_failures);
    const upstreamFailures = Math.max(0, aiGenFailures - timeoutFailures);
    const avgGenMs = ev.avg_gen_ms === null || ev.avg_gen_ms === undefined ? 0 : Number(ev.avg_gen_ms);

    const rawAlertCandidates = [
      {
        id: "pending_lecturer",
        type: "pending_lecturer",
        count: pendingLecturersCount,
        latestAt: toIsoOrNull(u.last_pending_at),
        courseCodes: [] as string[],
      },
      {
        id: "indexing_failure",
        type: "indexing_failure",
        count: toInt(mat.failed),
        latestAt: toIsoOrNull(mat.last_failed_at),
        courseCodes: failedCourseCodes,
      },
      {
        id: "ai_generation_failure",
        type: "ai_generation_failure",
        count: aiGenFailures,
        latestAt: toIsoOrNull(ev.last_gen_fail_at),
        courseCodes: [] as string[],
      },
      {
        id: "login_failure",
        type: "login_failure",
        count: toInt(ev.login_failures),
        latestAt: toIsoOrNull(ev.last_login_fail_at),
        courseCodes: [] as string[],
      },
      {
        id: "locked_account",
        type: "locked_account",
        count: lockedUsersCount,
        latestAt: toIsoOrNull(u.last_locked_at),
        courseCodes: [] as string[],
      },
    ].filter((c) => c.count > 0);

    const alertStates = rawAlertCandidates.map((item) => {
      const fingerprint = `${item.id}:${item.count}:${item.latestAt ?? "none"}`;
      const ack = storedAcks[item.id];
      const acknowledgedAt = ack && ack.fingerprint === fingerprint ? ack.acknowledgedAt : null;
      return {
        id: item.id,
        type: item.type,
        count: item.count,
        fingerprint,
        latestAt: item.latestAt,
        acknowledgedAt,
        courseCodes: item.courseCodes,
      };
    });

    const publishedCases = toInt(cs.published);
    const draftCases = toInt(cs.draft);
    const reviewedCases = toInt(cs.reviewed);
    const approvedCases = toInt(cs.approved);
    const totalCases = toInt(cs.total) || publishedCases + draftCases + reviewedCases + approvedCases;
    const completedMaterials = toInt(mat.completed);
    const processingMaterials = toInt(mat.processing);
    const pendingMaterials = toInt(mat.pending);
    const failedMaterials = toInt(mat.failed);
    const totalMaterials =
      toInt(mat.total) || completedMaterials + processingMaterials + pendingMaterials + failedMaterials;

    return {
      attentionAlerts: alerts,
      alertStates,
      pendingLecturersCount,
      lockedUsersCount,
      totalUsers: toInt(u.total),
      userGrowthThisMonth: toInt(u.growth),
      openCourses: toInt(courses.rows[0]?.open),
      courseGrowthThisMonth: toInt(courses.rows[0]?.growth),
      publishedCases,
      caseGrowthThisMonth: toInt(cs.growth),
      aiCaseGenerations: toInt(ev.generations),
      aiCaseFailures: aiGenFailures,
      studentsCount: students,
      lecturersCount: lecturers,
      adminsCount: admins,
      ...percentages(students, lecturers, admins),
      weeklySignups: (weekly?.rows ?? []).map((r) => ({ weekStart: r.week_start, count: toInt(r.count) })),
      activityRange: normalizedRange,
      activitySeries: (activity?.rows ?? []).map((r) => ({
        date: String(r.date),
        logins: toInt(r.logins),
        learningCompletions: toInt(r.learning_completions),
        publishedCases: toInt(r.published_cases),
      })),
      caseBreakdown: {
        total: totalCases,
        draft: draftCases,
        reviewed: reviewedCases,
        approved: approvedCases,
        published: publishedCases,
        branching: toInt(cs.branching),
        review: toInt(cs.review),
        publishedBranching: toInt(cs.published_branching),
        publishedReview: toInt(cs.published_review),
      },
      materialBreakdown: {
        total: totalMaterials,
        completed: completedMaterials,
        processing: processingMaterials,
        pending: pendingMaterials,
        failed: failedMaterials,
        failedCourseCodes,
      },
      aiBreakdown: {
        succeeded: toInt(ev.generations),
        failedTotal: aiGenFailures,
        timeoutFailures,
        upstreamFailures,
        avgDurationSeconds: Math.round(avgGenMs / 100) / 10,
        ...resolveAiProviderAndModel(ai),
      },
      casesByCourse: (byCourse?.rows ?? []).map((r) => ({
        courseCode: r.course_code ?? "",
        courseName: r.name,
        publishedCount: toInt(r.pub_count ?? r.published),
        draftCount: toInt(r.draft_count ?? r.draft),
        totalCount: toInt(r.total_count ?? r.total),
      })),
      recentLogs: recent.map((e) => ({
        id: e.id,
        description: e.eventTitle,
        meta: [e.actorName, e.eventMeta].filter(Boolean).join(" · "),
        tone: toneOf(e.status),
        occurredAt: e.timestamp,
      })),
      // snake_case: the merged FE mapper (toAdminOverview) reads only this key.
      system_health: {
        app_server: "UP",
        database: "UP",
        ai_service: ai?.status,
        indexing: failedMaterials > 0 ? "DOWN" : "UP",
        indexing_processing_count: processingMaterials,
      },
    };
  }

  private parseAlertAckMap(raw?: string | null): Record<string, { fingerprint: string; acknowledgedAt: string }> {
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return {};
      const out: Record<string, { fingerprint: string; acknowledgedAt: string }> = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (
          v &&
          typeof v === "object" &&
          typeof (v as { fingerprint?: unknown }).fingerprint === "string" &&
          typeof (v as { acknowledgedAt?: unknown }).acknowledgedAt === "string"
        ) {
          out[k] = {
            fingerprint: (v as { fingerprint: string }).fingerprint,
            acknowledgedAt: (v as { acknowledgedAt: string }).acknowledgedAt,
          };
        }
      }
      return out;
    } catch {
      return {};
    }
  }

  async acknowledgeAlerts(actorId: string, dto: AcknowledgeAdminAlertsDto) {
    const key = `admin_alert_acks:${actorId}`;
    const currentOverview = await this.getOverview("7d", actorId);
    const existingRes = await this.db.query(`SELECT value FROM system_settings WHERE key = $1`, [key]);
    const nextMap = this.parseAlertAckMap(existingRes.rows?.[0]?.value);
    const targetIds =
      dto.alertIds && dto.alertIds.length > 0
        ? new Set<string>(dto.alertIds)
        : new Set<string>(currentOverview.alertStates.map((a) => a.id));
    const nowIso = new Date().toISOString();

    if (dto.reset) {
      for (const id of targetIds) {
        delete nextMap[id];
      }
    } else {
      for (const state of currentOverview.alertStates) {
        if (targetIds.has(state.id)) {
          nextMap[state.id] = {
            fingerprint: state.fingerprint,
            acknowledgedAt: nextMap[state.id]?.fingerprint === state.fingerprint
              ? nextMap[state.id].acknowledgedAt
              : nowIso,
          };
        }
      }
    }

    await this.db.query(
      `INSERT INTO system_settings (key, value, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
      [key, JSON.stringify(nextMap), actorId],
    );

    const updatedAlertStates = currentOverview.alertStates.map((item) => {
      const ack = nextMap[item.id];
      return {
        ...item,
        acknowledgedAt: ack && ack.fingerprint === item.fingerprint ? ack.acknowledgedAt : null,
      };
    });

    return { alertStates: updatedAlertStates };
  }

  // ---------------------------------------------------------------------------
  // 10.3 / 10.4 Users
  // ---------------------------------------------------------------------------
  async listUsers(q: AdminUsersQueryDto) {
    const { page, size, offset } = pageParams(q.page, q.size);
    const where: string[] = [];
    const params: unknown[] = [];
    if (q.search) {
      params.push(likePattern(q.search));
      where.push(`(u.full_name ILIKE $${params.length} ESCAPE '\\' OR u.email ILIKE $${params.length} ESCAPE '\\')`);
    }
    if (q.role) {
      params.push(q.role);
      where.push(`u.role = $${params.length}`);
    }
    if (q.status) where.push(q.status === "ACTIVE" ? "u.is_active = TRUE" : "u.is_active = FALSE");
    if (q.verificationStatus) {
      params.push(q.verificationStatus);
      where.push(`u.lecturer_verification_status = $${params.length}`);
    }
    params.push(size, offset);

    const [rows, metrics] = await Promise.all([
      this.db.query(
        `SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.created_at,
                u.student_code, u.department, u.lecturer_verification_status, u.lecturer_verified_at,
                CASE u.role
                  WHEN 'LECTURER' THEN (SELECT COUNT(*) FROM courses c WHERE c.lecturer_id = u.id)
                  WHEN 'STUDENT'  THEN (SELECT COUNT(*) FROM course_enrollments ce WHERE ce.student_id = u.id)
                  ELSE 0
                END AS courses_count,
                (SELECT COUNT(*) FROM branching_attempts ba WHERE ba.student_id = u.id) AS attempt_count,
                COUNT(*) OVER () AS total
           FROM users u
          ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
          ORDER BY u.created_at DESC, u.id
          LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params,
      ),
      this.db.query(
        `SELECT COUNT(*) AS total,
                COUNT(*) FILTER (WHERE role = 'LECTURER') AS lecturers,
                COUNT(*) FILTER (WHERE role = 'STUDENT')  AS students,
                COUNT(*) FILTER (WHERE is_active = FALSE) AS locked,
                COUNT(*) FILTER (WHERE role = 'LECTURER' AND lecturer_verification_status = 'PENDING') AS pending_lecturers
           FROM users`,
      ),
    ]);

    const m = metrics.rows[0];
    return {
      users: rows.rows.map((r) => ({
        id: r.id,
        name: r.full_name,
        email: r.email,
        role: r.role,
        status: r.is_active ? "ACTIVE" : "LOCKED",
        createdAt: r.created_at,
        coursesInfo: String(toInt(r.courses_count)),
        attemptCount: toInt(r.attempt_count),
        studentCode: r.student_code ?? null,
        department: r.department ?? null,
        lecturerVerificationStatus:
          r.lecturer_verification_status ??
          (r.role === "LECTURER" ? "VERIFIED" : "NOT_APPLICABLE"),
        lecturerVerifiedAt: r.lecturer_verified_at ?? null,
      })),
      metrics: {
        totalUsers: toInt(m.total),
        lecturers: toInt(m.lecturers),
        students: toInt(m.students),
        lockedUsers: toInt(m.locked),
        pendingLecturers: toInt(m.pending_lecturers),
      },
      pendingLecturers: toInt(m.pending_lecturers),
      total: await this.pageTotal(
        rows.rows,
        `FROM users u ${where.length ? `WHERE ${where.join(" AND ")}` : ""}`,
        params.slice(0, -2),
      ),
      page,
      size,
    };
  }

  /**
   * Total for a paged list: read from `COUNT(*) OVER ()` on the page, or, when the page is
   * past the end (no rows), from a separate count over the same FROM/WHERE (QG2 M3).
   */
  private async pageTotal(rows: { total?: unknown }[], fromWhere: string, params: unknown[]) {
    if (rows.length) return toInt(rows[0].total);
    const res = await this.db.query(`SELECT COUNT(*) AS total ${fromWhere}`, params);
    return toInt(res.rows[0].total);
  }

  /** AC-A4: lock / unlock; never the caller, never the last active admin. */
  async setUserStatus(actorId: string, targetId: string, status: "ACTIVE" | "LOCKED") {
    if (actorId && actorId === targetId && status === "LOCKED") {
      throw conflict("Cannot lock your own active admin account", "SELF_LOCK_FORBIDDEN");
    }
    if (actorId === targetId) {
      throw conflict("You cannot lock or unlock your own account", "CANNOT_LOCK_SELF");
    }
    const active = status === "ACTIVE";
    const target = await this.inUserTransaction(targetId, async (client, user) => {
      if (user.is_active === active) return { user, changed: false };
      if (!active && user.role === "ADMIN") await this.assertAnotherActiveAdmin(client, targetId);
      await client.query("UPDATE users SET is_active = $2, updated_at = NOW() WHERE id = $1", [targetId, active]);
      if (!active) {
        await client.query(
          "UPDATE auth_sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL",
          [targetId],
        );
      }
      return { user, changed: true };
    });

    if (target.changed) {
      await this.audit.record({
        type: active ? "USER_UNLOCKED" : "USER_LOCKED",
        outcome: "SUCCESS",
        actorId,
        targetId,
        meta: { targetName: target.user.full_name },
      });
    }
    return { id: targetId, status };
  }

  /** AC-A13 (PO 2026-11-21): change role; never the caller's own, never demote the last active admin. */
  async setUserRole(actorId: string, targetId: string, role: "STUDENT" | "LECTURER" | "ADMIN") {
    if (actorId === targetId) {
      throw conflict("You cannot change your own role", "CANNOT_CHANGE_OWN_ROLE");
    }
    const target = await this.inUserTransaction(targetId, async (client, user) => {
      if (user.role === role) return { user, changed: false };
      if (user.role === "ADMIN" && user.is_active) await this.assertAnotherActiveAdmin(client, targetId);
      const isNewLecturer = role === "LECTURER";
      const nextVerStatus = isNewLecturer ? "VERIFIED" : "NOT_APPLICABLE";
      await client.query(
        `UPDATE users
            SET role = $2,
                lecturer_verification_status = $3,
                lecturer_verified_at = CASE WHEN $4::boolean THEN NOW() ELSE lecturer_verified_at END,
                lecturer_verified_by = CASE WHEN $4::boolean THEN $5::uuid ELSE lecturer_verified_by END,
                updated_at = NOW()
          WHERE id = $1`,
        [targetId, role, nextVerStatus, isNewLecturer, actorId],
      );
      return { user, changed: true };
    });

    if (target.changed) {
      await this.audit.record({
        type: "USER_ROLE_CHANGED",
        outcome: "SUCCESS",
        actorId,
        targetId,
        meta: { targetName: target.user.full_name, from: target.user.role, to: role },
      });
    }
    return { id: targetId, role };
  }

  /** Spec 021 A1 / Contract §3: verify or reject a LECTURER account on 10.3. */
  async setLecturerVerification(
    actorId: string,
    targetId: string,
    status: "VERIFIED" | "REJECTED",
    note?: string,
  ) {
    const target = await this.inUserTransaction(targetId, async (client, user) => {
      if (user.role !== "LECTURER") {
        throw conflict("Target account is not a lecturer", "NOT_A_LECTURER");
      }
      const updated = await client.query(
        `UPDATE users
            SET lecturer_verification_status = $2,
                lecturer_verified_at = NOW(),
                lecturer_verified_by = $3,
                updated_at = NOW()
          WHERE id = $1
        RETURNING lecturer_verified_at`,
        [targetId, status, actorId],
      );
      return {
        user,
        verifiedAt: updated.rows[0]?.lecturer_verified_at ?? new Date(),
      };
    });

    await this.audit.record({
      type: status === "VERIFIED" ? "LECTURER_VERIFIED" : "LECTURER_REJECTED",
      outcome: status === "VERIFIED" ? "SUCCESS" : "WARNING",
      actorId,
      targetId,
      meta: {
        targetName: target.user.full_name,
        ...(note ? { reason: note } : {}),
      },
    });

    return {
      id: targetId,
      lecturerVerificationStatus: status,
      lecturerVerifiedAt: target.verifiedAt,
      lecturerVerifiedBy: actorId,
    };
  }

  private async inUserTransaction<T>(
    targetId: string,
    fn: (client: any, user: { id: string; role: string; is_active: boolean; full_name: string }) => Promise<T>,
  ): Promise<T> {
    const client = await this.db.getClient();
    try {
      await client.query("BEGIN");
      // Lock every active admin row in id order first, then the target: two admins
      // acting on each other at the same time serialise instead of deadlocking.
      await client.query("SELECT id FROM users WHERE role = 'ADMIN' AND is_active = TRUE ORDER BY id FOR UPDATE");
      const res = await client.query(
        "SELECT id, role, is_active, full_name FROM users WHERE id = $1 FOR UPDATE",
        [targetId],
      );
      if (res.rows.length === 0) throw new NotFoundException("User not found");
      const out = await fn(client, res.rows[0]);
      await client.query("COMMIT");
      return out;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  private async assertAnotherActiveAdmin(client: any, exceptId: string) {
    // Admin rows are already locked by inUserTransaction.
    const res = await client.query(
      "SELECT id FROM users WHERE role = 'ADMIN' AND is_active = TRUE AND id <> $1",
      [exceptId],
    );
    if (res.rows.length === 0) {
      throw conflict("At least one active admin must remain", "LAST_ACTIVE_ADMIN");
    }
  }

  // ---------------------------------------------------------------------------
  // 10.5 Courses (list + soft-archive / restore — Spec 022 OPT-D B1, B5, B6)
  // ---------------------------------------------------------------------------
  async listCourses(q: AdminCoursesQueryDto) {
    const { page, size, offset } = pageParams(q.page, q.size);
    const where: string[] = [];
    const params: unknown[] = [];
    if (q.search) {
      params.push(likePattern(q.search));
      const n = params.length;
      where.push(
        `(co.name ILIKE $${n} ESCAPE '\\' OR co.course_code ILIKE $${n} ESCAPE '\\' OR u.full_name ILIKE $${n} ESCAPE '\\')`,
      );
    }
    if (q.status) where.push(q.status === "ACTIVE" ? "co.is_active = TRUE" : "co.is_active = FALSE");
    params.push(size, offset);

    const res = await this.db.query(
      `SELECT co.id, co.name, co.course_code, co.description, co.is_active, co.created_at,
              u.full_name AS lecturer_name,
              (SELECT COUNT(*) FROM course_enrollments ce WHERE ce.course_id = co.id)                                    AS students_count,
              (SELECT COUNT(*) FROM teaching_materials m WHERE m.course_id = co.id)                                    AS materials_count,
              (SELECT COUNT(*) FROM teaching_materials m WHERE m.course_id = co.id AND m.processing_status = 'COMPLETED') AS materials_ready,
              (SELECT COUNT(*) FROM teaching_materials m WHERE m.course_id = co.id AND m.processing_status = 'FAILED')    AS materials_failed,
              (SELECT COUNT(DISTINCT ca.case_group_id) FROM cases ca WHERE ca.course_id = co.id)                          AS cases_count,
              ((SELECT COUNT(*) FROM branching_attempts ba JOIN cases ca ON ca.id = ba.case_id WHERE ca.course_id = co.id)
               + (SELECT COUNT(*) FROM review_study_submissions rss JOIN cases ca ON ca.id = rss.case_id WHERE ca.course_id = co.id)) AS attempts_count,
              COUNT(*) OVER () AS total
         FROM courses co
         JOIN users u ON u.id = co.lecturer_id
        ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
        ORDER BY co.created_at DESC, co.id
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return {
      courses: res.rows.map((r) => ({
        id: r.id,
        name: r.name,
        courseCode: r.course_code ?? null,
        lecturerName: r.lecturer_name,
        status: r.is_active ? "ACTIVE" : "ARCHIVED",
        studentsCount: toInt(r.students_count),
        materialsCount: toInt(r.materials_count),
        materialsReady: toInt(r.materials_ready),
        errorCount: toInt(r.materials_failed),
        casesCount: toInt(r.cases_count),
        attemptsCount: toInt(r.attempts_count),
        description: r.description ?? "",
        createdAt: r.created_at,
      })),
      total: await this.pageTotal(
        res.rows,
        `FROM courses co JOIN users u ON u.id = co.lecturer_id ${where.length ? `WHERE ${where.join(" AND ")}` : ""}`,
        params.slice(0, -2),
      ),
      page,
      size,
    };
  }

  /** Spec 022 B5 / Contract §1.3: soft-archive a course and record COURSE_ARCHIVED in audit_events. */
  async archiveCourse(actorId: string, courseId: string) {
    const existing = await this.db.query(
      "SELECT id, name, course_code, is_active FROM courses WHERE id = $1",
      [courseId],
    );
    if (existing.rows.length === 0) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }
    const course = existing.rows[0];
    if (course.is_active !== false) {
      const updated = await this.db.query(
        `UPDATE courses
            SET is_active = FALSE, updated_at = NOW()
          WHERE id = $1 AND is_active = TRUE
        RETURNING id, name, course_code`,
        [courseId],
      );
      if (updated.rows.length > 0) {
        const row = updated.rows[0];
        await this.audit.record({
          type: "COURSE_ARCHIVED",
          outcome: "SUCCESS",
          actorId,
          targetId: courseId,
          meta: {
            courseName: row.name,
            ...(row.course_code ? { courseCode: row.course_code } : {}),
          },
        });
        this.logger.log(`Course archived by admin ${actorId}: ${courseId}`);
      }
    }
    return {
      id: course.id,
      name: course.name,
      courseCode: course.course_code ?? null,
      status: "ARCHIVED" as const,
      active: false,
      is_active: false,
    };
  }

  /** Spec 022 B6 / Contract §1.3: restore an archived course and record COURSE_RESTORED in audit_events. */
  async restoreCourse(actorId: string, courseId: string) {
    const existing = await this.db.query(
      "SELECT id, name, course_code, is_active FROM courses WHERE id = $1",
      [courseId],
    );
    if (existing.rows.length === 0) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }
    const course = existing.rows[0];
    if (course.is_active !== true) {
      const updated = await this.db.query(
        `UPDATE courses
            SET is_active = TRUE, updated_at = NOW()
          WHERE id = $1 AND is_active = FALSE
        RETURNING id, name, course_code`,
        [courseId],
      );
      if (updated.rows.length > 0) {
        const row = updated.rows[0];
        await this.audit.record({
          type: "COURSE_RESTORED",
          outcome: "SUCCESS",
          actorId,
          targetId: courseId,
          meta: {
            courseName: row.name,
            ...(row.course_code ? { courseCode: row.course_code } : {}),
          },
        });
        this.logger.log(`Course restored by admin ${actorId}: ${courseId}`);
      }
    }
    return {
      id: course.id,
      name: course.name,
      courseCode: course.course_code ?? null,
      status: "ACTIVE" as const,
      active: true,
      is_active: true,
    };
  }

  // ---------------------------------------------------------------------------
  // 10.6 Cases (read-only, no node/option content)
  // ---------------------------------------------------------------------------
  async listCases(q: AdminCasesQueryDto) {
    const { page, size, offset } = pageParams(q.page, q.size);
    const analyticsWhere: string[] = [];
    const analyticsParams: unknown[] = [];
    if (q.search) {
      analyticsParams.push(likePattern(q.search));
      const n = analyticsParams.length;
      analyticsWhere.push(
        `(ca.title ILIKE $${n} ESCAPE '\\' OR co.name ILIKE $${n} ESCAPE '\\' OR co.course_code ILIKE $${n} ESCAPE '\\' OR u.full_name ILIKE $${n} ESCAPE '\\')`,
      );
    }
    if (q.learningMode) {
      analyticsParams.push(q.learningMode);
      analyticsWhere.push(`ca.learning_mode = $${analyticsParams.length}`);
    }
    if (q.courseId) {
      analyticsParams.push(q.courseId);
      analyticsWhere.push(`ca.course_id = $${analyticsParams.length}`);
    }

    const listWhere = [...analyticsWhere];
    const listParams = [...analyticsParams];
    if (q.status) {
      listParams.push(q.status);
      listWhere.push(`ca.status = $${listParams.length}`);
    }
    const filterParams = [...listParams];
    listParams.push(size, offset);

    const representativeCasesSubquery = `(
      SELECT DISTINCT ON (c_all.case_group_id)
             c_all.id,
             c_all.case_group_id,
             c_all.version,
             c_all.title,
             c_all.course_id,
             c_all.learning_mode,
             c_all.status,
             c_all.updated_at,
             (SELECT COUNT(*)::int FROM cases cv WHERE cv.case_group_id = c_all.case_group_id) AS versions_count,
             EXISTS (
               SELECT 1 FROM cases cd
                WHERE cd.case_group_id = c_all.case_group_id AND cd.status <> 'PUBLISHED'
             ) AS has_draft_version
        FROM cases c_all
       ORDER BY c_all.case_group_id, (c_all.status = 'PUBLISHED') DESC, c_all.version DESC, c_all.updated_at DESC
    )`;

    const baseJoins = `FROM ${representativeCasesSubquery} ca
           JOIN courses co ON co.id = ca.course_id
           JOIN users u ON u.id = co.lecturer_id`;

    const [list, analytics, recent] = await Promise.all([
      this.db.query(
        `SELECT ca.id, ca.case_group_id, ca.version, ca.versions_count, ca.has_draft_version,
                ca.title, ca.course_id, ca.learning_mode, ca.status, ca.updated_at,
                co.name AS course_name, co.course_code,
                u.full_name AS lecturer_name,
                (SELECT COUNT(*) FROM case_nodes n WHERE n.case_id = ca.id) AS nodes_count,
                COUNT(*) OVER () AS total
           ${baseJoins}
          ${listWhere.length ? `WHERE ${listWhere.join(" AND ")}` : ""}
          ORDER BY ca.updated_at DESC, ca.id
          LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
        listParams,
      ),
      this.db.query(
        `SELECT COUNT(*) AS total,
                COUNT(*) FILTER (WHERE ca.status = 'DRAFT')     AS draft,
                COUNT(*) FILTER (WHERE ca.status = 'REVIEWED')  AS reviewed,
                COUNT(*) FILTER (WHERE ca.status = 'APPROVED')  AS approved,
                COUNT(*) FILTER (WHERE ca.status = 'PUBLISHED') AS published,
                COUNT(*) FILTER (WHERE ca.learning_mode = 'BRANCHING_STUDY') AS branching,
                COUNT(*) FILTER (WHERE ca.learning_mode = 'REVIEW_STUDY')    AS review
           ${baseJoins}
          ${analyticsWhere.length ? `WHERE ${analyticsWhere.join(" AND ")}` : ""}`,
        analyticsParams,
      ),
      this.db.query(
        `SELECT ca.id, ca.case_group_id, ca.version, ca.versions_count, ca.has_draft_version,
                ca.title, ca.updated_at, ca.learning_mode
           FROM ${representativeCasesSubquery} ca
          ORDER BY ca.updated_at DESC, ca.id
          LIMIT 5`,
      ),
    ]);

    const a = analytics.rows[0];
    return {
      cases: list.rows.map((r) => ({
        id: r.id,
        caseGroupId: r.case_group_id ?? r.id,
        version: r.version !== undefined && r.version !== null ? toInt(r.version) : 1,
        versionsCount: r.versions_count !== undefined && r.versions_count !== null ? toInt(r.versions_count) : 1,
        hasDraftVersion: Boolean(r.has_draft_version),
        title: r.title,
        courseId: r.course_id,
        courseName: r.course_name,
        courseCode: r.course_code ?? "",
        lecturerName: r.lecturer_name ?? "",
        learningMode: r.learning_mode,
        status: r.status,
        nodesCount: toInt(r.nodes_count),
        updatedAt: r.updated_at,
      })),
      analytics: {
        totalCases: toInt(a.total),
        byStatus: {
          draft: toInt(a.draft),
          reviewed: toInt(a.reviewed),
          approved: toInt(a.approved),
          published: toInt(a.published),
        },
        byMode: { branching: toInt(a.branching), review: toInt(a.review) },
        recentUpdates: recent.rows.map((r) => ({
          id: r.id,
          caseGroupId: r.case_group_id ?? r.id,
          version: r.version !== undefined && r.version !== null ? toInt(r.version) : 1,
          versionsCount: r.versions_count !== undefined && r.versions_count !== null ? toInt(r.versions_count) : 1,
          hasDraftVersion: Boolean(r.has_draft_version),
          title: r.title,
          updatedAt: r.updated_at,
          learningMode: r.learning_mode,
        })),
      },
      total: await this.pageTotal(
        list.rows,
        `${baseJoins} ${listWhere.length ? `WHERE ${listWhere.join(" AND ")}` : ""}`,
        filterParams,
      ),
      page,
      size,
    };
  }

  // ---------------------------------------------------------------------------
  // 10.7 AI service (read-only, OPD-013)
  // ---------------------------------------------------------------------------
  async getAiService() {
    const [health, metrics, ready, generations, indexing] = await Promise.all([
      this.aiHealth.check(),
      this.db.query(
        `SELECT COUNT(*) FILTER (WHERE event_type = 'CASE_GENERATED') AS total,
                AVG((meta->>'durationMs')::numeric) FILTER (WHERE event_type = 'CASE_GENERATED') AS avg_ms,
                COUNT(*) FILTER (
                  WHERE event_type = 'CASE_GENERATION_FAILED'
                    AND created_at >= NOW() - INTERVAL '30 days'
                ) AS failed_total,
                COUNT(*) FILTER (
                  WHERE event_type = 'CASE_GENERATION_FAILED'
                    AND created_at >= NOW() - INTERVAL '30 days'
                    AND (
                      COALESCE(meta->>'errorCode', '') IN ('HTTP_504', 'HTTP_408', 'AbortError')
                      OR COALESCE(meta->>'reason', '') ILIKE '%timeout%'
                    )
                ) AS timeout_count
           FROM audit_events
          WHERE event_type IN ('CASE_GENERATED', 'CASE_GENERATION_FAILED')`,
      ),
      this.db.query(`SELECT COUNT(*) AS ready FROM teaching_materials WHERE processing_status = 'COMPLETED'`),
      this.db.query(
        `SELECT ae.id, ae.event_type, ae.meta, ae.created_at,
                u.full_name AS lecturer_name,
                COALESCE(ca.title, ae.meta->>'caseTitle') AS case_title,
                co.course_code
           FROM audit_events ae
           LEFT JOIN users u    ON u.id = ae.actor_id
           LEFT JOIN cases ca   ON ca.id = ae.target_id
           LEFT JOIN courses co ON co.id::text = ae.meta->>'courseId'
          WHERE ae.event_type IN ('CASE_GENERATED', 'CASE_GENERATION_FAILED')
          ORDER BY ae.created_at DESC
          LIMIT 10`,
      ),
      this.db.query(
        `SELECT m.id, m.original_filename, m.processing_status, m.chunk_count, m.processing_error, co.course_code
           FROM teaching_materials m
           JOIN courses co ON co.id = m.course_id
          ORDER BY m.updated_at DESC, m.id
          LIMIT 10`,
      ),
    ]);

    const mRow = metrics.rows[0] ?? {};
    const avgMs = mRow.avg_ms === null || mRow.avg_ms === undefined ? 0 : Number(mRow.avg_ms);
    const resolvedConfig = resolveAiProviderAndModel(health);
    return {
      metrics: {
        totalGenerated: toInt(mRow.total),
        failedTotal: toInt(mRow.failed_total),
        timeoutCount: toInt(mRow.timeout_count),
        avgDurationSeconds: Math.round(avgMs / 100) / 10,
        readyMaterials: toInt(ready.rows[0]?.ready),
      },
      config: {
        provider: resolvedConfig.provider,
        model: resolvedConfig.model,
        lastUpdated: null,
        status: health.status === "UP" ? "ACTIVE" : "DOWN",
      },
      recentGenerations: generations.rows.map((r) => {
        const note = describeGenerationNote(r.event_type, r.meta);
        return {
          id: r.id,
          caseTitle: r.case_title ?? "",
          courseCode: r.course_code ?? "",
          lecturerName: r.lecturer_name ?? "",
          createdAt: r.created_at,
          durationSeconds: typeof r.meta?.durationMs === "number" ? Math.round(r.meta.durationMs / 100) / 10 : 0,
          decisionsCount: typeof r.meta?.decisionsCount === "number" ? r.meta.decisionsCount : undefined,
          materialsCitedCount: typeof r.meta?.materialsCount === "number" ? r.meta.materialsCount : undefined,
          status: generationStatus(r.event_type, r.meta),
          learningMode: typeof r.meta?.learningMode === "string" ? r.meta.learningMode : undefined,
          ...(note ? { note } : {}),
        };
      }),
      indexingStatuses: indexing.rows.map((r) => ({
        id: r.id,
        filename: r.original_filename,
        courseCode: r.course_code ?? "",
        status: r.processing_status,
        chunksCount: r.chunk_count ?? undefined,
        errorMessage: r.processing_error ? String(r.processing_error).slice(0, 200) : undefined,
      })),
    };
  }

  // ---------------------------------------------------------------------------
  // 10.9 Logs
  // ---------------------------------------------------------------------------
  async listLogs(q: AdminLogsQueryDto) {
    const { page, size, offset } = pageParams(q.page, q.size);
    const where: string[] = [];
    const params: unknown[] = [];
    if (q.search) {
      params.push(likePattern(q.search));
      const n = params.length;
      const clauses = [
        `u.full_name ILIKE $${n} ESCAPE '\\'`,
        `u.email ILIKE $${n} ESCAPE '\\'`,
        `ae.event_type ILIKE $${n} ESCAPE '\\'`,
        `ae.meta->>'caseTitle' ILIKE $${n} ESCAPE '\\'`,
        `ae.meta->>'courseName' ILIKE $${n} ESCAPE '\\'`,
        `ae.meta->>'courseCode' ILIKE $${n} ESCAPE '\\'`,
        `ae.meta->>'fileName' ILIKE $${n} ESCAPE '\\'`,
        `ae.meta->>'targetName' ILIKE $${n} ESCAPE '\\'`,
      ];
      const matchedTypes = matchingAuditEventTypes(q.search);
      if (matchedTypes.length > 0) {
        params.push(matchedTypes);
        clauses.push(`ae.event_type = ANY($${params.length}::text[])`);
      }
      const matchedReasons = matchingLoginFailureReasons(q.search);
      if (matchedReasons.length > 0) {
        params.push(matchedReasons);
        clauses.push(`ae.meta->>'reason' = ANY($${params.length}::text[])`);
      }
      where.push(`(${clauses.join(" OR ")})`);
    }
    // A filter group (e.g. sign-in = LOGIN_SUCCEEDED + LOGIN_FAILED) arrives as a list; one type still works.
    const eventTypes = q.eventType === undefined ? [] : Array.isArray(q.eventType) ? q.eventType : [q.eventType];
    if (eventTypes.length) {
      params.push(eventTypes);
      where.push(`ae.event_type = ANY($${params.length}::text[])`);
    }
    if (q.outcome) {
      params.push(q.outcome);
      where.push(`ae.outcome = $${params.length}`);
    }
    // Fixed SQL keywords chosen from the validated value, never the raw input.
    const direction = q.order === "oldest" ? "ASC" : "DESC";
    if (q.timeRange === "today") where.push(`ae.created_at >= ${TODAY}`);
    if (q.timeRange === "7d") where.push(`ae.created_at >= NOW() - INTERVAL '7 days'`);
    if (q.timeRange === "30d") where.push(`ae.created_at >= NOW() - INTERVAL '30 days'`);
    params.push(size, offset);

    const metricsTimeWhere =
      q.timeRange === "all"
        ? ""
        : q.timeRange === "30d"
          ? "WHERE created_at >= NOW() - INTERVAL '30 days'"
          : q.timeRange === "7d"
            ? "WHERE created_at >= NOW() - INTERVAL '7 days'"
            : `WHERE created_at >= ${TODAY}`;

    const [list, metrics] = await Promise.all([
      this.db.query(
        `SELECT ae.id, ae.event_type, ae.outcome, ae.target_id, ae.meta, ae.created_at,
                u.full_name AS actor_name, u.email AS actor_email,
                co_m.course_code AS course_code,
                COUNT(*) OVER () AS total
           FROM audit_events ae
           LEFT JOIN users u ON u.id = ae.actor_id
           LEFT JOIN courses co_m ON co_m.id::text = ae.meta->>'courseId'
          ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
          ORDER BY ae.created_at ${direction}, ae.id ${direction}
          LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params,
      ),
      this.db.query(
        `SELECT COUNT(*)                                               AS events_today,
                COUNT(*) FILTER (WHERE event_type = 'LOGIN_SUCCEEDED') AS logins,
                COUNT(*) FILTER (WHERE event_type = 'CASE_GENERATED')  AS generations,
                COUNT(*) FILTER (WHERE outcome = 'ERROR')              AS errors
           FROM audit_events
          ${metricsTimeWhere}`,
      ),
    ]);

    const m = metrics.rows[0];
    return {
      logs: list.rows.map((r) => this.toLogItem(r)),
      metrics: {
        eventsToday: toInt(m.events_today),
        loginCount: toInt(m.logins),
        aiGenerationsCount: toInt(m.generations),
        errorsCount: toInt(m.errors),
      },
      total: await this.pageTotal(
        list.rows,
        `FROM audit_events ae LEFT JOIN users u ON u.id = ae.actor_id ${where.length ? `WHERE ${where.join(" AND ")}` : ""}`,
        params.slice(0, -2),
      ),
      page,
      size,
    };
  }

  private async recentEvents(limit: number) {
    const res = await this.db.query(
      `SELECT ae.id, ae.event_type, ae.outcome, ae.target_id, ae.meta, ae.created_at,
              u.full_name AS actor_name, u.email AS actor_email,
              co_m.course_code AS course_code
         FROM audit_events ae
         LEFT JOIN users u ON u.id = ae.actor_id
         LEFT JOIN courses co_m ON co_m.id::text = ae.meta->>'courseId'
        ORDER BY (ae.event_type = 'LOGIN_SUCCEEDED' AND ae.outcome = 'SUCCESS') ASC,
                 ae.created_at DESC,
                 ae.id DESC
        LIMIT $1`,
      [limit],
    );
    return res.rows.map((r) => this.toLogItem(r));
  }

  private toLogItem(r: any) {
    const details = describeEventDetails(r.event_type, r.meta, r.target_id, r.course_code);
    return {
      id: r.id,
      code: eventCode(r.id),
      actorName: r.actor_name ?? "",
      actorEmail: r.actor_email ?? "",
      timestamp: r.created_at,
      eventTitle: r.event_type,
      eventMeta: describeEventMeta(r.meta, r.course_code),
      status: r.outcome as "SUCCESS" | "WARNING" | "ERROR",
      ...(details ? { details } : {}),
    };
  }

  // ---------------------------------------------------------------------------
  // 10.10 Settings
  // ---------------------------------------------------------------------------
  async getSettings() {
    const res = await this.db.query(`SELECT key, value FROM system_settings`);
    const stored = new Map<string, string>(res.rows.map((r) => [r.key, r.value]));
    const values = Object.fromEntries(
      SETTING_KEYS.map((k) => {
        const val = stored.get(k);
        if ((k === "platformName" || k === "operatorUnit" || k === "supportEmail") && (!val || !val.trim())) {
          return [k, SETTINGS_DEFAULTS[k]];
        }
        return [k, val ?? SETTINGS_DEFAULTS[k]];
      }),
    ) as Record<SettingKey, string>;

    return {
      ...values,
      limits: {
        fileFormats: "PDF, DOCX",
        // Dynamic limit matching MaterialService + Multer (MAX_UPLOAD_SIZE_MB, default 50 MB; Spec 019 F-01/F-07).
        maxFileSize: `${resolveMaxUploadMb()} MB`,
        registration: "OPEN_LECTURER_STUDENT",
        version: this.version,
        timezone: APP_TIME_ZONE,
      },
    };
  }

  async updateSettings(actorId: string, dto: UpdateSettingsDto) {
    const entries = SETTING_KEYS.filter((k) => dto[k] !== undefined).map((k) => [k, dto[k] as string] as const);
    if (entries.length > 0) {
      const client = await this.db.getClient();
      try {
        await client.query("BEGIN");
        for (const [key, value] of entries) {
          await client.query(
            `INSERT INTO system_settings (key, value, updated_by, updated_at)
             VALUES ($1, $2, $3, NOW())
             ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
            [key, value, actorId],
          );
        }
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
      await this.audit.record({
        type: "SETTINGS_UPDATED",
        outcome: "SUCCESS",
        actorId,
        meta: { fields: entries.map(([k]) => k).join(", ") },
      });
    }
    return this.getSettings();
  }
}
