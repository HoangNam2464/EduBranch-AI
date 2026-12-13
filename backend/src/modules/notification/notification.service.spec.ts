import { NotFoundException } from "@nestjs/common";
import {
  DEADLINE_REMINDER_LOCK_KEY,
  NotificationService,
} from "./notification.service";

describe("NotificationService (Spec 025 / E5 & CHK002)", () => {
  const makeHarness = () => {
    const client = {
      query: jest.fn(),
      release: jest.fn(),
    };
    const db = {
      query: jest.fn(),
      getClient: jest.fn().mockResolvedValue(client),
    };
    const mail = {
      getFrontendUrl: jest.fn().mockReturnValue("http://localhost:5173"),
      sendMail: jest.fn().mockResolvedValue({ messageId: "<msg-1@local>" }),
    };
    const service = new NotificationService(db as any, mail as any);
    return { service, db, client, mail };
  };

  it("lists user-scoped notifications with unreadCount, marks individual/all read, and rejects cross-user :id with 404", async () => {
    const { service, db } = makeHarness();
    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: "n-1",
            case_id: "case-1",
            type: "DEADLINE_REMINDER_24H",
            title: "Nhắc hạn nộp bài (24 giờ): Tình huống A",
            body: "Nội dung nhắc hạn",
            link_path: "/student/cases/case-1/branching-play",
            read_at: null,
            created_at: new Date("2026-12-06T10:00:00Z"),
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ unread_count: 1 }] });

    const list = await service.listForUser("stu-1");
    expect(list.unreadCount).toBe(1);
    expect(list.items).toEqual([
      {
        id: "n-1",
        caseId: "case-1",
        type: "DEADLINE_REMINDER_24H",
        title: "Nhắc hạn nộp bài (24 giờ): Tình huống A",
        body: "Nội dung nhắc hạn",
        linkPath: "/student/cases/case-1/branching-play",
        readAt: null,
        createdAt: "2026-12-06T10:00:00.000Z",
      },
    ]);

    db.query.mockResolvedValueOnce({ rows: [] });
    await expect(service.markRead("other-stu", "n-1")).rejects.toThrow(NotFoundException);

    db.query
      .mockResolvedValueOnce({
        rows: [{ id: "n-1", read_at: new Date("2026-12-06T10:05:00Z") }],
      })
      .mockResolvedValueOnce({ rows: [{ unread_count: 0 }] });
    const marked = await service.markRead("stu-1", "n-1");
    expect(marked).toEqual({
      id: "n-1",
      readAt: "2026-12-06T10:05:00.000Z",
      unreadCount: 0,
    });

    db.query.mockResolvedValueOnce({ rowCount: 2, rows: [] });
    await expect(service.markAllRead("stu-1")).resolves.toEqual({
      markedCount: 2,
      unreadCount: 0,
    });
  });

  it("skips immediately and releases connection when pg_try_advisory_lock returns false", async () => {
    const { service, client, mail } = makeHarness();
    client.query.mockResolvedValueOnce({ rows: [{ locked: false }] });

    const res = await service.processDeadlineReminders(new Date("2026-12-06T10:00:00Z"));
    expect(res).toEqual({ skipped: true, dispatchedInApp: 0, dispatchedEmail: 0 });
    expect(client.query).toHaveBeenCalledTimes(1);
    expect(client.query).toHaveBeenCalledWith(
      "SELECT pg_try_advisory_lock($1) AS locked",
      [DEADLINE_REMINDER_LOCK_KEY],
    );
    expect(mail.sendMail).not.toHaveBeenCalled();
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  it("dispatches 1 IN_APP + 1 EMAIL on first claim, deduplicates when ON CONFLICT returns 0 rows, and rolls back EMAIL ledger on SMTP error without losing IN_APP", async () => {
    const { service, client, mail } = makeHarness();
    const candidate = {
      case_id: "case-rv-1",
      case_group_id: "case-rv-1",
      course_id: "course-1",
      case_title: "Corporate Governance Dilemma",
      learning_mode: "REVIEW_STUDY",
      due_at: new Date("2026-12-06T11:30:00Z"),
      course_name: "Corporate Law",
      course_code: "LAW301",
      reminder_window: "2H",
      user_id: "stu-1",
      user_email: "stu1@uni.edu.vn",
      user_full_name: "Minh Anh",
      preferred_language: "en",
    };

    // Run 1: IN_APP commits. The failed SMTP send rolls back only the EMAIL delivery.
    mail.sendMail.mockRejectedValueOnce(new Error("SMTP connection refused"));
    client.query
      .mockResolvedValueOnce({ rows: [{ locked: true }] }) // advisory lock
      .mockResolvedValueOnce({ rows: [candidate] }) // candidates
      .mockResolvedValueOnce({}) // BEGIN IN_APP
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: "deliv-in-1" }] }) // claim IN_APP
      .mockResolvedValueOnce({}) // INSERT notifications
      .mockResolvedValueOnce({}) // COMMIT IN_APP
      .mockResolvedValueOnce({}) // BEGIN EMAIL
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: "deliv-em-1" }] }) // claim EMAIL
      .mockResolvedValueOnce({}) // ROLLBACK EMAIL
      .mockResolvedValueOnce({ rows: [{ pg_advisory_unlock: true }] }); // unlock

    const run1 = await service.processDeadlineReminders(new Date("2026-12-06T10:00:00Z"));
    expect(run1).toEqual({ skipped: false, dispatchedInApp: 1, dispatchedEmail: 0 });
    expect(client.query.mock.calls.every(([sql]) => !/UPDATE notifications/i.test(sql))).toBe(true);
    expect(mail.sendMail).toHaveBeenCalledTimes(1);
    expect(client.query).toHaveBeenCalledWith("ROLLBACK");

    // Run 2: IN_APP conflict (rowCount 0 -> no second notification), EMAIL claimed & sent (rowCount 1)
    client.query.mockReset();
    mail.sendMail.mockResolvedValueOnce({ messageId: "<msg-ok@local>" });
    client.query
      .mockResolvedValueOnce({ rows: [{ locked: true }] })
      .mockResolvedValueOnce({ rows: [candidate] })
      .mockResolvedValueOnce({}) // BEGIN IN_APP
      .mockResolvedValueOnce({ rowCount: 0, rows: [] }) // ON CONFLICT DO NOTHING
      .mockResolvedValueOnce({}) // COMMIT IN_APP
      .mockResolvedValueOnce({}) // BEGIN EMAIL
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: "deliv-em-2" }] }) // claim EMAIL
      .mockResolvedValueOnce({}) // COMMIT EMAIL
      .mockResolvedValueOnce({ rows: [{ pg_advisory_unlock: true }] });

    const run2 = await service.processDeadlineReminders(new Date("2026-12-06T10:01:00Z"));
    expect(run2).toEqual({ skipped: false, dispatchedInApp: 0, dispatchedEmail: 1 });
    expect(mail.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "stu1@uni.edu.vn",
        subject: expect.stringContaining("Upcoming deadline in 2 hours"),
      }),
    );
  });

  it("deduplicates legacy duplicate unread deadline reminder rows for the same (case_id, type) in listForUser", async () => {
    const { service, db } = makeHarness();
    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: "n-dup-new",
            case_id: "case-1",
            type: "DEADLINE_REMINDER_24H",
            title: "Nhắc hạn nộp bài (24 giờ): Tình huống A",
            body: "Nội dung nhắc hạn",
            link_path: "/student/cases/case-1/branching-play",
            read_at: null,
            created_at: new Date("2026-12-08T10:00:00Z"),
          },
          {
            id: "n-sub-1",
            case_id: "case-2",
            type: "STUDENT_SUBMISSION",
            title: "Bài nộp mới",
            body: "Sinh viên vừa nộp bài",
            link_path: "/lecturer/feedback?caseId=case-2",
            read_at: null,
            created_at: new Date("2026-12-08T09:00:00Z"),
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ unread_count: 2 }] });

    const list = await service.listForUser("stu-1");
    expect(list.items.map((i) => i.id)).toEqual(["n-dup-new", "n-sub-1"]);
    expect(list.unreadCount).toBe(2);
    const [[itemsSql], [countSql]] = db.query.mock.calls as [string, string[]][];
    expect(itemsSql).toContain("SELECT DISTINCT ON");
    expect(itemsSql).toContain("THEN n.case_id::text || ':' || n.type");
    expect(itemsSql).toContain("n.created_at DESC, n.id DESC");
    const visibleQuery = countSql.match(/FROM \((\s*SELECT DISTINCT ON[\s\S]+)\) visible WHERE read_at IS NULL/);
    expect(visibleQuery).not.toBeNull();
    expect(itemsSql).toContain(`WITH visible AS (${visibleQuery![1]})`);
    expect(itemsSql).toContain("SELECT * FROM visible ORDER BY created_at DESC, id DESC LIMIT 30");
    expect(itemsSql).toContain("UNION");
    expect(itemsSql).toContain("SELECT * FROM visible WHERE read_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 30");
    expect(countSql).toContain("WHERE read_at IS NULL");
  });
});
