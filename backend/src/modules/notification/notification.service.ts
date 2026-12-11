import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomUUID } from "crypto";
import { DatabaseService } from "../../common/database/database.service";
import { MailService } from "../../common/mail/mail.service";

export const DEADLINE_REMINDER_LOCK_KEY = 2026025001;
export const DEFAULT_REMINDER_INTERVAL_MS = 60_000;

const REMINDER_GROUP = `CASE
  WHEN n.case_id IS NOT NULL AND n.type IN ('DEADLINE_REMINDER_24H', 'DEADLINE_REMINDER_2H')
    THEN n.case_id::text || ':' || n.type
  ELSE n.id::text
END`;

const VISIBLE_NOTIFICATIONS = `
  SELECT DISTINCT ON (${REMINDER_GROUP})
         n.id, n.case_id, n.type, n.title, n.body, n.link_path, n.read_at, n.created_at
    FROM notifications n
   WHERE n.user_id = $1
     AND (
       n.read_at IS NOT NULL
       OR n.type <> 'DEADLINE_REMINDER_24H'
       OR NOT EXISTS (
         SELECT 1 FROM notifications newer
          WHERE newer.user_id = n.user_id AND newer.case_id = n.case_id
            AND newer.type = 'DEADLINE_REMINDER_2H' AND newer.created_at >= n.created_at
       )
     )
   ORDER BY ${REMINDER_GROUP}, n.created_at DESC, n.id DESC`;

const VISIBLE_UNREAD_COUNT = `SELECT COUNT(*)::int AS unread_count
  FROM (${VISIBLE_NOTIFICATIONS}) visible WHERE read_at IS NULL`;

export type ReminderWindow = "24H" | "2H";
export type NotificationChannel = "IN_APP" | "EMAIL";

export interface NotificationItemDto {
  id: string;
  caseId: string | null;
  type: string;
  title: string;
  body: string;
  linkPath: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListDto {
  items: NotificationItemDto[];
  unreadCount: number;
}

export interface ReminderRunSummary {
  skipped: boolean;
  dispatchedInApp: number;
  dispatchedEmail: number;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDueAtForLocale(dueAt: Date, locale: "vi" | "en"): string {
  try {
    return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(dueAt);
  } catch {
    return dueAt.toISOString();
  }
}

/**
 * NotificationService (Spec 025 / ADR-003 §2.4):
 * 1. User-scoped In-App Bell notifications (`listForUser`, `markRead`, `markAllRead`).
 * 2. Deduplicated `24H` & `2H` deadline reminder scheduler using `OnModuleInit`/`OnModuleDestroy`
 *    + `pg_try_advisory_lock(2026025001)` + `notification_deliveries` UNIQUE ledger.
 */
@Injectable()
export class NotificationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationService.name);
  private timer: ReturnType<typeof setInterval> | null = null;
  private running = false;

  constructor(
    private readonly db: DatabaseService,
    private readonly mail: MailService,
    @Optional() private readonly config?: ConfigService,
  ) {}

  onModuleInit(): void {
    const nodeEnv = String(
      process.env.NODE_ENV ?? this.config?.get<string>("NODE_ENV") ?? "development",
    )
      .trim()
      .toLowerCase();
    if (nodeEnv === "test") {
      return;
    }

    const rawInterval =
      process.env.NOTIFICATION_REMINDER_INTERVAL_MS ??
      this.config?.get<string | number>("NOTIFICATION_REMINDER_INTERVAL_MS");
    const parsed = rawInterval !== undefined && String(rawInterval).trim() !== ""
      ? Number(rawInterval)
      : DEFAULT_REMINDER_INTERVAL_MS;
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return;
    }

    const intervalMs = Math.max(5_000, Math.trunc(parsed));
    this.timer = setInterval(() => {
      if (this.running) return;
      this.running = true;
      void this.processDeadlineReminders()
        .catch((err) => {
          this.logger.warn(`Deadline reminder scan failed: ${(err as Error)?.message ?? String(err)}`);
        })
        .finally(() => {
          this.running = false;
        });
    }, intervalMs);

    if (typeof this.timer.unref === "function") {
      this.timer.unref();
    }
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async listForUser(userId: string): Promise<NotificationListDto> {
    const [itemsRes, unreadRes] = await Promise.all([
      this.db.query(
        `SELECT * FROM (${VISIBLE_NOTIFICATIONS}) visible
          ORDER BY created_at DESC, id DESC LIMIT 30`,
        [userId],
      ),
      this.db.query(VISIBLE_UNREAD_COUNT, [userId]),
    ]);

    return {
      items: itemsRes.rows.map((r: any) => ({
        id: r.id,
        caseId: r.case_id ?? null,
        type: r.type,
        title: r.title,
        body: r.body,
        linkPath: r.link_path ?? null,
        readAt: r.read_at ? new Date(r.read_at).toISOString() : null,
        createdAt: new Date(r.created_at).toISOString(),
      })),
      unreadCount: Number(unreadRes.rows[0]?.unread_count ?? 0),
    };
  }

  async markRead(
    userId: string,
    notificationId: string,
  ): Promise<{ id: string; readAt: string; unreadCount: number }> {
    const updated = await this.db.query(
      `UPDATE notifications
          SET read_at = COALESCE(read_at, NOW())
        WHERE id = $1 AND user_id = $2
        RETURNING id, read_at`,
      [notificationId, userId],
    );
    if (updated.rows.length === 0) {
      throw new NotFoundException("Notification not found");
    }

    const unreadRes = await this.db.query(VISIBLE_UNREAD_COUNT, [userId]);

    return {
      id: updated.rows[0].id,
      readAt: new Date(updated.rows[0].read_at).toISOString(),
      unreadCount: Number(unreadRes.rows[0]?.unread_count ?? 0),
    };
  }

  async markAllRead(userId: string): Promise<{ markedCount: number; unreadCount: 0 }> {
    const updated = await this.db.query(
      `UPDATE notifications
          SET read_at = NOW()
        WHERE user_id = $1 AND read_at IS NULL`,
      [userId],
    );
    return {
      markedCount: Number(updated.rowCount ?? 0),
      unreadCount: 0,
    };
  }

  /**
   * Scans active courses' latest PUBLISHED cases approaching `due_at` within the `24H` (`[due-24h, due-2h)`)
   * or `2H` (`[due-2h, due)`) windows and dispatches at most 1 IN_APP notification + 1 EMAIL per
   * `(case_id, user_id, reminder_window)` via session advisory lock + `notification_deliveries` UNIQUE ledger.
   */
  async processDeadlineReminders(now: Date = new Date()): Promise<ReminderRunSummary> {
    const client = await this.db.getClient();
    let lockAcquired = false;
    let dispatchedInApp = 0;
    let dispatchedEmail = 0;

    try {
      const lockRes = await client.query(
        "SELECT pg_try_advisory_lock($1) AS locked",
        [DEADLINE_REMINDER_LOCK_KEY],
      );
      lockAcquired = Boolean(lockRes.rows[0]?.locked);
      if (!lockAcquired) {
        return { skipped: true, dispatchedInApp: 0, dispatchedEmail: 0 };
      }

      const nowIso = now.toISOString();
      const candidatesRes = await client.query(
        `WITH latest_published_cases AS (
           SELECT DISTINCT ON (COALESCE(ca.case_group_id, ca.id))
                  ca.id AS case_id,
                  COALESCE(ca.case_group_id, ca.id) AS case_group_id,
                  ca.course_id,
                  ca.title AS case_title,
                  ca.learning_mode,
                  ca.due_at,
                  co.name AS course_name,
                  co.course_code
             FROM cases ca
             JOIN courses co ON co.id = ca.course_id
            WHERE ca.status = 'PUBLISHED'
              AND co.is_active = TRUE
            ORDER BY COALESCE(ca.case_group_id, ca.id), ca.version DESC
         ),
         due_window_cases AS (
           SELECT lpc.*,
                  CASE
                    WHEN $1::timestamptz >= lpc.due_at - INTERVAL '2 hours'
                     AND $1::timestamptz <  lpc.due_at
                      THEN '2H'
                    WHEN $1::timestamptz >= lpc.due_at - INTERVAL '24 hours'
                     AND $1::timestamptz <  lpc.due_at - INTERVAL '2 hours'
                      THEN '24H'
                    ELSE NULL
                  END AS reminder_window
             FROM latest_published_cases lpc
            WHERE lpc.due_at IS NOT NULL
              AND lpc.due_at > $1::timestamptz
              AND $1::timestamptz >= lpc.due_at - INTERVAL '24 hours'
         )
         SELECT dwc.case_id,
                dwc.case_group_id,
                dwc.course_id,
                dwc.case_title,
                dwc.learning_mode,
                dwc.due_at,
                dwc.course_name,
                dwc.course_code,
                dwc.reminder_window,
                u.id AS user_id,
                u.email AS user_email,
                u.full_name AS user_full_name,
                COALESCE(u.preferred_language, 'vi') AS preferred_language
           FROM due_window_cases dwc
           JOIN course_enrollments ce ON ce.course_id = dwc.course_id
           JOIN users u ON u.id = ce.student_id
          WHERE dwc.reminder_window IS NOT NULL
            AND u.role = 'STUDENT'
            AND u.is_active = TRUE
            AND (
              CASE
                WHEN dwc.learning_mode = 'REVIEW_STUDY' THEN NOT EXISTS (
                  SELECT 1
                    FROM review_study_submissions rss
                    JOIN cases cs_r ON cs_r.id = rss.case_id
                   WHERE COALESCE(cs_r.case_group_id, cs_r.id) = dwc.case_group_id
                     AND rss.student_id = u.id
                )
                ELSE NOT EXISTS (
                  SELECT 1
                    FROM branching_attempts ba
                    JOIN cases cs_b ON cs_b.id = ba.case_id
                   WHERE COALESCE(cs_b.case_group_id, cs_b.id) = dwc.case_group_id
                     AND ba.student_id = u.id
                     AND ba.is_completed = TRUE
                )
              END
            )
            AND (
              NOT EXISTS (
                SELECT 1
                  FROM notification_deliveries nd_in
                 WHERE nd_in.case_id = dwc.case_id
                   AND nd_in.user_id = u.id
                   AND nd_in.reminder_window = dwc.reminder_window
                   AND nd_in.channel = 'IN_APP'
              )
              OR NOT EXISTS (
                SELECT 1
                  FROM notification_deliveries nd_em
                 WHERE nd_em.case_id = dwc.case_id
                   AND nd_em.user_id = u.id
                   AND nd_em.reminder_window = dwc.reminder_window
                   AND nd_em.channel = 'EMAIL'
              )
            )`,
        [nowIso],
      );

      for (const cand of candidatesRes.rows) {
        const reminderWindow: ReminderWindow = cand.reminder_window === "2H" ? "2H" : "24H";
        const locale: "vi" | "en" = cand.preferred_language === "en" ? "en" : "vi";
        const dueDate = new Date(cand.due_at);
        const formattedDue = formatDueAtForLocale(dueDate, locale);
        const linkPath =
          cand.learning_mode === "REVIEW_STUDY"
            ? `/student/cases/${cand.case_id}/review-study`
            : `/student/cases/${cand.case_id}/branching-play`;
        const courseTag = cand.course_code
          ? `${cand.course_code} · ${cand.course_name}`
          : String(cand.course_name);
        const notifType =
          reminderWindow === "2H" ? "DEADLINE_REMINDER_2H" : "DEADLINE_REMINDER_24H";

        const title =
          locale === "en"
            ? reminderWindow === "2H"
              ? `Upcoming deadline in 2 hours: ${cand.case_title}`
              : `Upcoming deadline in 24 hours: ${cand.case_title}`
            : reminderWindow === "2H"
              ? `Sắp hết hạn sau 2 giờ: ${cand.case_title}`
              : `Nhắc hạn nộp bài (24 giờ): ${cand.case_title}`;

        const body =
          locale === "en"
            ? `Case "${cand.case_title}" (${courseTag}) is due at ${formattedDue}. Complete your work before the deadline.`
            : `Tình huống "${cand.case_title}" (${courseTag}) có hạn hoàn thành lúc ${formattedDue}. Vui lòng hoàn thành đúng thời hạn.`;

        // 1. Channel IN_APP (atomic ledger + notifications row)
        try {
          await client.query("BEGIN");
          const claimInApp = await client.query(
            `INSERT INTO notification_deliveries (case_id, user_id, reminder_window, channel)
             VALUES ($1, $2, $3, 'IN_APP')
             ON CONFLICT (case_id, user_id, reminder_window, channel) DO NOTHING
             RETURNING id`,
            [cand.case_id, cand.user_id, reminderWindow],
          );
          const claimedInApp = (claimInApp.rowCount ?? claimInApp.rows.length) > 0;
          if (claimedInApp) {
            await client.query(
              `INSERT INTO notifications (id, user_id, case_id, type, title, body, link_path)
               VALUES ($1, $2, $3, $4, $5, $6, $7)`,
              [randomUUID(), cand.user_id, cand.case_id, notifType, title, body, linkPath],
            );
            dispatchedInApp += 1;
          }
          await client.query("COMMIT");
        } catch (err) {
          await client.query("ROLLBACK").catch(() => undefined);
          this.logger.warn(
            `Failed IN_APP reminder for case=${cand.case_id} user=${cand.user_id}: ${(err as Error)?.message}`,
          );
        }

        // 2. Channel EMAIL (transactional claim -> MailService -> COMMIT; ROLLBACK on SMTP error so retry is safe)
        try {
          await client.query("BEGIN");
          const claimEmail = await client.query(
            `INSERT INTO notification_deliveries (case_id, user_id, reminder_window, channel)
             VALUES ($1, $2, $3, 'EMAIL')
             ON CONFLICT (case_id, user_id, reminder_window, channel) DO NOTHING
             RETURNING id`,
            [cand.case_id, cand.user_id, reminderWindow],
          );
          const claimedEmail = (claimEmail.rowCount ?? claimEmail.rows.length) > 0;
          if (!claimedEmail) {
            await client.query("COMMIT");
          } else {
            const caseUrl = `${this.mail.getFrontendUrl()}${linkPath}`;
            const safeName = escapeHtml(cand.user_full_name || cand.user_email);
            const safeTitle = escapeHtml(String(cand.case_title));
            const safeCourse = escapeHtml(courseTag);
            const safeDue = escapeHtml(formattedDue);
            const safeUrl = escapeHtml(caseUrl);

            const subject = `[EduBranch AI] ${title}`;
            const text =
              locale === "en"
                ? `Hello ${cand.user_full_name},\n\n${body}\n\nOpen case:\n${caseUrl}`
                : `Xin chào ${cand.user_full_name},\n\n${body}\n\nMở tình huống học tập:\n${caseUrl}`;
            const html =
              locale === "en"
                ? `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;color:#202124;line-height:1.6">` +
                  `<h2 style="color:#2A4E7F;margin-bottom:12px">${escapeHtml(title)}</h2>` +
                  `<p>Hello <strong>${safeName}</strong>,</p>` +
                  `<p>Case <strong>${safeTitle}</strong> (${safeCourse}) is due at <strong>${safeDue}</strong>.</p>` +
                  `<p style="margin:20px 0"><a href="${safeUrl}" style="background:#2A4E7F;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Open Case Study</a></p>` +
                  `<p style="font-size:12px;color:#696A70;word-break:break-all">${safeUrl}</p>` +
                  `</div>`
                : `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;color:#202124;line-height:1.6">` +
                  `<h2 style="color:#2A4E7F;margin-bottom:12px">${escapeHtml(title)}</h2>` +
                  `<p>Xin chào <strong>${safeName}</strong>,</p>` +
                  `<p>Tình huống <strong>${safeTitle}</strong> (${safeCourse}) có hạn hoàn thành lúc <strong>${safeDue}</strong>.</p>` +
                  `<p style="margin:20px 0"><a href="${safeUrl}" style="background:#2A4E7F;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Mở tình huống học tập</a></p>` +
                  `<p style="font-size:12px;color:#696A70;word-break:break-all">${safeUrl}</p>` +
                  `</div>`;

            await this.mail.sendMail({
              to: cand.user_email,
              subject,
              text,
              html,
            });
            await client.query("COMMIT");
            dispatchedEmail += 1;
          }
        } catch (err) {
          await client.query("ROLLBACK").catch(() => undefined);
          this.logger.warn(
            `Failed EMAIL reminder for case=${cand.case_id} user=${cand.user_id}: ${(err as Error)?.message}`,
          );
        }
      }

      return { skipped: false, dispatchedInApp, dispatchedEmail };
    } finally {
      if (lockAcquired) {
        await client
          .query("SELECT pg_advisory_unlock($1)", [DEADLINE_REMINDER_LOCK_KEY])
          .catch(() => undefined);
      }
      client.release();
    }
  }
}
