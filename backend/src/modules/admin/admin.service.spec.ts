import { ConflictException, NotFoundException } from "@nestjs/common";
import { AdminService } from "./admin.service";

/** Spec 007 AC-A4 / AC-A13: account status and role changes. */
describe("AdminService — status and role (BE-032)", () => {
  function make(targetRows: any[], otherAdmins: any[] = [{ id: "a-2" }]) {
    const client = {
      query: jest.fn(async (sql: string) => {
        if (sql.startsWith("SELECT id, role, is_active, full_name")) return { rows: targetRows };
        if (sql.includes("role = 'ADMIN' AND is_active = TRUE")) return { rows: otherAdmins };
        return { rows: [] };
      }),
      release: jest.fn(),
    };
    const db = { query: jest.fn(), getClient: jest.fn().mockResolvedValue(client) };
    const audit = { record: jest.fn().mockResolvedValue(undefined) };
    const service = new AdminService(db as any, audit as any, { check: jest.fn() } as any);
    return { service, client, audit };
  }

  const target = (role: string, active = true) => [{ id: "t-1", role, is_active: active, full_name: "Tran B" }];

  it("refuses to lock the caller's own account with SELF_LOCK_FORBIDDEN (409), and refuses self-unlock with CANNOT_LOCK_SELF", async () => {
    const { service } = make(target("ADMIN"));
    const err = await service.setUserStatus("t-1", "t-1", "LOCKED").catch((e) => e);
    expect(err).toBeInstanceOf(ConflictException);
    expect(err.getResponse()).toEqual({
      statusCode: 409,
      error: "Conflict",
      message: "Cannot lock your own active admin account",
      code: "SELF_LOCK_FORBIDDEN",
    });

    const unlockErr = await service.setUserStatus("t-1", "t-1", "ACTIVE").catch((e) => e);
    expect(unlockErr).toBeInstanceOf(ConflictException);
    expect(unlockErr.getResponse()).toEqual({
      statusCode: 409,
      error: "Conflict",
      message: "You cannot lock or unlock your own account",
      code: "CANNOT_LOCK_SELF",
    });
  });

  it("requires CLI provisioning for Admin", async () => {
    const { service } = make(target("STUDENT"));
    await expect(service.setUserRole("a-1", "t-1", "ADMIN")).rejects.toBeInstanceOf(ConflictException);
  });

  it("locks admin rows in id order before the target row (no deadlock between two admins)", async () => {
    const { service, client } = make(target("STUDENT"));
    await service.setUserStatus("a-1", "t-1", "LOCKED");
    const sqls = client.query.mock.calls.map((c: any[]) => c[0] as string);
    const adminsLock = sqls.findIndex((q) => q.includes("ORDER BY id FOR UPDATE"));
    const targetLock = sqls.findIndex((q) => q.startsWith("SELECT id, role, is_active, full_name"));
    expect(adminsLock).toBeGreaterThan(-1);
    expect(adminsLock).toBeLessThan(targetLock);
  });

  it("refuses to lock the last active admin", async () => {
    const { service, client } = make(target("ADMIN"), []);
    await expect(service.setUserStatus("a-1", "t-1", "LOCKED")).rejects.toBeInstanceOf(ConflictException);
    expect(client.query).toHaveBeenCalledWith("ROLLBACK");
  });

  it("locks a student, revokes active auth_sessions, commits and logs USER_LOCKED", async () => {
    const { service, client, audit } = make(target("STUDENT"));
    await expect(service.setUserStatus("a-1", "t-1", "LOCKED")).resolves.toEqual({ id: "t-1", status: "LOCKED" });
    expect(client.query).toHaveBeenCalledWith(expect.stringContaining("UPDATE users SET is_active"), ["t-1", false]);
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE auth_sessions SET revoked_at = NOW()"),
      ["t-1"],
    );
    expect(client.query).toHaveBeenCalledWith("COMMIT");
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ type: "USER_LOCKED", targetId: "t-1" }));
  });

  it("verifies or rejects a LECTURER account and rejects non-lecturer targets with 409 NOT_A_LECTURER (Spec 021 A1)", async () => {
    const { service, client, audit } = make(target("LECTURER"));
    const res = await service.setLecturerVerification("a-1", "t-1", "VERIFIED");
    expect(res).toMatchObject({
      id: "t-1",
      lecturerVerificationStatus: "VERIFIED",
      lecturerVerifiedBy: "a-1",
    });
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining("SET lecturer_verification_status = $2"),
      ["t-1", "VERIFIED", "a-1"],
    );
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ type: "LECTURER_VERIFIED", outcome: "SUCCESS", actorId: "a-1", targetId: "t-1" }),
    );

    const { service: nonLectSvc } = make(target("STUDENT"));
    const err = await nonLectSvc.setLecturerVerification("a-1", "t-1", "VERIFIED").catch((e) => e);
    expect(err).toBeInstanceOf(ConflictException);
    expect(err.getResponse()).toMatchObject({ code: "NOT_A_LECTURER" });
  });

  it("does not log when the status does not change", async () => {
    const { service, audit } = make(target("STUDENT", true));
    await service.setUserStatus("a-1", "t-1", "ACTIVE");
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("404 for an unknown user", async () => {
    const { service } = make([]);
    await expect(service.setUserStatus("a-1", "t-1", "LOCKED")).rejects.toBeInstanceOf(NotFoundException);
  });

  it("refuses to change the caller's own role", async () => {
    const { service } = make(target("ADMIN"));
    await expect(service.setUserRole("t-1", "t-1", "STUDENT")).rejects.toBeInstanceOf(ConflictException);
  });

  it("refuses to demote the last active admin", async () => {
    const { service } = make(target("ADMIN"), []);
    await expect(service.setUserRole("a-1", "t-1", "LECTURER")).rejects.toBeInstanceOf(ConflictException);
  });

  it("changes a role and logs from/to", async () => {
    const { service, audit } = make(target("STUDENT"));
    await expect(service.setUserRole("a-1", "t-1", "LECTURER")).resolves.toEqual({ id: "t-1", role: "LECTURER" });
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ type: "USER_ROLE_CHANGED", meta: { targetName: "Tran B", from: "STUDENT", to: "LECTURER" } }),
    );
  });

  // Selective port from PR #103 (EBA-114, Co-authored-by: Nguyen Duc Anh) + wildcard escaping check
  describe("listLogs translated event search (EBA-114)", () => {
    function makeLogDb() {
      const db = {
        query: jest.fn(async (sql: string, _params?: unknown[]) => {
          if (sql.includes("COUNT(*) FILTER")) {
            return { rows: [{ events_today: "0", logins: "0", generations: "0", errors: "0" }] };
          }
          if (sql.startsWith("SELECT COUNT(*) AS total")) {
            return { rows: [{ total: "0" }] };
          }
          return { rows: [] };
        }),
        getClient: jest.fn(),
      };
      const service = new AdminService(db as any, { record: jest.fn() } as any, { check: jest.fn() } as any);
      return { service, db };
    }

    it("matches Vietnamese event titles and login failure reasons in parameterized SQL", async () => {
      const { service, db } = makeLogDb();
      await service.listLogs({ search: "Đăng nhập thất bại" });
      const [listSql, listParams] = db.query.mock.calls[0] as [string, unknown[]];
      expect(listSql).toContain("ae.event_type = ANY($2::text[])");
      expect(listParams).toContainEqual(["LOGIN_FAILED"]);

      db.query.mockClear();
      await service.listLogs({ search: "Khóa tài khoản" });
      const [lockSql, lockParams] = db.query.mock.calls[0] as [string, unknown[]];
      expect(lockSql).toContain("ae.event_type = ANY($2::text[])");
      expect(lockParams).toContainEqual(["USER_LOCKED", "USER_UNLOCKED"]);

      db.query.mockClear();
      await service.listLogs({ search: "Tài khoản đang bị khóa" });
      const [reasonSql, reasonParams] = db.query.mock.calls[0] as [string, unknown[]];
      expect(reasonSql).toContain("ae.meta->>'reason' = ANY($2::text[])");
      expect(reasonParams).toContainEqual(["ACCOUNT_LOCKED"]);
    });

    it("matches Vietnamese reason label 'Sai mật khẩu' against meta->>'reason'", async () => {
      const { service, db } = makeLogDb();
      await service.listLogs({ search: "Sai mật khẩu" });
      const [listSql, listParams] = db.query.mock.calls[0] as [string, unknown[]];
      expect(listSql).toContain("ae.meta->>'reason' = ANY($2::text[])");
      expect(listParams).toContainEqual(["BAD_PASSWORD"]);
    });

    it("matches English event titles including hyphenated Sign-in labels and escapes SQL LIKE wildcards", async () => {
      const { service, db } = makeLogDb();
      await service.listLogs({ search: "Case generated" });
      const [, params] = db.query.mock.calls[0] as [string, unknown[]];
      expect(params).toContainEqual(["CASE_GENERATED"]);

      db.query.mockClear();
      await service.listLogs({ search: "Sign-in failed" });
      const [signInFailSql, signInFailParams] = db.query.mock.calls[0] as [string, unknown[]];
      expect(signInFailSql).toContain("ae.event_type = ANY($2::text[])");
      expect(signInFailParams).toContainEqual(["LOGIN_FAILED"]);

      db.query.mockClear();
      await service.listLogs({ search: "Sign-in succeeded" });
      const [, signInOkParams] = db.query.mock.calls[0] as [string, unknown[]];
      expect(signInOkParams).toContainEqual(["LOGIN_SUCCEEDED"]);

      db.query.mockClear();
      await service.listLogs({ search: "Account is locked" });
      const [lockedSql, lockedParams] = db.query.mock.calls[0] as [string, unknown[]];
      expect(lockedSql).toContain("ae.meta->>'reason' = ANY($2::text[])");
      expect(lockedParams).toContainEqual(["ACCOUNT_LOCKED"]);

      db.query.mockClear();
      await service.listLogs({ search: "100%_test\\raw" });
      const [wildSql, wildParams] = db.query.mock.calls[0] as [string, unknown[]];
      expect(wildSql).toContain("ESCAPE '\\'");
      expect(wildParams[0]).toBe("%100\\%\\_test\\\\raw%");
      expect(wildSql).not.toContain("ae.event_type = ANY");
      expect(wildSql).not.toContain("meta->>'reason'");
    });
  });

  describe("getSettings upload limit synchronization (F-07)", () => {
    const prevMax = process.env.MAX_UPLOAD_SIZE_MB;

    afterEach(() => {
      if (prevMax === undefined) {
        delete process.env.MAX_UPLOAD_SIZE_MB;
      } else {
        process.env.MAX_UPLOAD_SIZE_MB = prevMax;
      }
    });

    it("reflects dynamic MAX_UPLOAD_SIZE_MB in limits.maxFileSize and defaults to 50 MB", async () => {
      const db = { query: jest.fn().mockResolvedValue({ rows: [] }), getClient: jest.fn() };
      const service = new AdminService(db as any, { record: jest.fn() } as any, { check: jest.fn() } as any);

      delete process.env.MAX_UPLOAD_SIZE_MB;
      const defaultSettings = await service.getSettings();
      expect(defaultSettings.limits.maxFileSize).toBe("50 MB");

      process.env.MAX_UPLOAD_SIZE_MB = "25";
      const customSettings = await service.getSettings();
      expect(customSettings.limits.maxFileSize).toBe("25 MB");
    });
  });

  describe("archiveCourse, restoreCourse & legacy null courseCode (Spec 022 B1, B5, B6)", () => {
    it("archives an active course, writes COURSE_ARCHIVED to audit_events, and stays idempotent when already archived", async () => {
      const db = {
        query: jest
          .fn()
          .mockResolvedValueOnce({
            rows: [{ id: "c-1", name: "Corporate Law", course_code: "LAW301", is_active: true }],
          })
          .mockResolvedValueOnce({
            rows: [{ id: "c-1", name: "Corporate Law", course_code: "LAW301" }],
          })
          .mockResolvedValueOnce({
            rows: [{ id: "c-1", name: "Corporate Law", course_code: "LAW301", is_active: false }],
          }),
        getClient: jest.fn(),
      };
      const audit = { record: jest.fn().mockResolvedValue(undefined) };
      const service = new AdminService(db as any, audit as any, { check: jest.fn() } as any);

      const res1 = await service.archiveCourse("admin-1", "c-1");
      expect(res1).toEqual({
        id: "c-1",
        name: "Corporate Law",
        courseCode: "LAW301",
        status: "ARCHIVED",
        active: false,
        is_active: false,
      });
      expect(audit.record).toHaveBeenCalledTimes(1);
      expect(audit.record).toHaveBeenCalledWith({
        type: "COURSE_ARCHIVED",
        outcome: "SUCCESS",
        actorId: "admin-1",
        targetId: "c-1",
        meta: { courseName: "Corporate Law", courseCode: "LAW301" },
      });

      const res2 = await service.archiveCourse("admin-1", "c-1");
      expect(res2.status).toBe("ARCHIVED");
      expect(audit.record).toHaveBeenCalledTimes(1);
    });

    it("restores an archived legacy course (course_code = null), writes COURSE_RESTORED without fabricated code, and throws 404 when missing", async () => {
      const db = {
        query: jest
          .fn()
          .mockResolvedValueOnce({
            rows: [{ id: "c-legacy", name: "Legacy Seminar", course_code: null, is_active: false }],
          })
          .mockResolvedValueOnce({
            rows: [{ id: "c-legacy", name: "Legacy Seminar", course_code: null }],
          })
          .mockResolvedValueOnce({ rows: [] }),
        getClient: jest.fn(),
      };
      const audit = { record: jest.fn().mockResolvedValue(undefined) };
      const service = new AdminService(db as any, audit as any, { check: jest.fn() } as any);

      const restored = await service.restoreCourse("admin-1", "c-legacy");
      expect(restored).toEqual({
        id: "c-legacy",
        name: "Legacy Seminar",
        courseCode: null,
        status: "ACTIVE",
        active: true,
        is_active: true,
      });
      expect(audit.record).toHaveBeenCalledWith({
        type: "COURSE_RESTORED",
        outcome: "SUCCESS",
        actorId: "admin-1",
        targetId: "c-legacy",
        meta: { courseName: "Legacy Seminar" },
      });

      await expect(service.restoreCourse("admin-1", "missing-id")).rejects.toThrow("Course missing-id not found");
    });

    it("preserves null courseCode on listCourses for historical rows and matches VI/EN course log labels", async () => {
      const db = {
        query: jest
          .fn()
          .mockResolvedValueOnce({
            rows: [
              {
                id: "c-legacy",
                name: "Legacy Seminar",
                course_code: null,
                description: null,
                is_active: true,
                created_at: new Date(),
                lecturer_name: "Dr. Tran",
                materials_count: "0",
                materials_ready: "0",
                materials_failed: "0",
                cases_count: "0",
                attempts_count: "0",
                total: "1",
              },
            ],
          })
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({ rows: [{ events_today: "0", logins: "0", generations: "0", errors: "0" }] })
          .mockResolvedValueOnce({ rows: [{ total: "0" }] }),
        getClient: jest.fn(),
      };
      const service = new AdminService(db as any, { record: jest.fn() } as any, { check: jest.fn() } as any);

      const list = await service.listCourses({});
      expect(list.courses[0].courseCode).toBeNull();

      await service.listLogs({ search: "Khôi phục khóa học" });
      const [, logParams] = db.query.mock.calls[1] as [string, unknown[]];
      expect(logParams).toContainEqual(["COURSE_RESTORED"]);
    });
  });

  describe("getOverview 7d / 30d real activity series (Spec 025 E3 / CHK001)", () => {
    it("queries 7-day (daysBack=6) or 30-day (daysBack=29) continuous generate_series and maps activitySeries", async () => {
      const makeOverviewDb = (seriesRows: any[]) => ({
        query: jest.fn(async (sql: string, _params?: unknown[]) => {
          void _params;
          if (sql.includes("WITH days AS")) {
            return { rows: seriesRows };
          }
          if (sql.includes("WITH weeks AS")) {
            return { rows: [] };
          }
          if (sql.includes("FROM users") && sql.includes("AS students")) {
            return { rows: [{ total: "10", growth: "2", students: "7", lecturers: "2", admins: "1", locked: "0" }] };
          }
          if (sql.includes("FROM courses") && sql.includes("AS open")) {
            return { rows: [{ open: "3", growth: "1" }] };
          }
          if (sql.includes("FROM cases") && sql.includes("AS published") && !sql.includes("JOIN cases")) {
            return { rows: [{ published: "4", growth: "1" }] };
          }
          if (sql.includes("CASE_GENERATION_FAILED")) {
            return { rows: [{ generations: "5", generation_failures: "0", login_failures: "0" }] };
          }
          if (sql.includes("FROM teaching_materials")) {
            return { rows: [{ failed: "0", processing: "0" }] };
          }
          return { rows: [] };
        }),
        getClient: jest.fn(),
      });

      const db7 = makeOverviewDb([
        { date: "2026-12-06", logins: "8", learning_completions: "5", published_cases: "2" },
      ]);
      const svc7 = new AdminService(
        db7 as any,
        { record: jest.fn() } as any,
        { check: jest.fn().mockResolvedValue({ status: "UP" }) } as any,
      );
      const ov7 = await svc7.getOverview("7d");
      expect(ov7.activityRange).toBe("7d");
      expect(ov7.activitySeries).toEqual([
        { date: "2026-12-06", logins: 8, learningCompletions: 5, publishedCases: 2 },
      ]);
      const daysCall7 = db7.query.mock.calls.find(([q]) => q.includes("WITH days AS"));
      expect(daysCall7?.[1]).toEqual([6]);

      const db30 = makeOverviewDb([]);
      const svc30 = new AdminService(
        db30 as any,
        { record: jest.fn() } as any,
        { check: jest.fn().mockResolvedValue({ status: "UP" }) } as any,
      );
      const ov30 = await svc30.getOverview("30d");
      expect(ov30.activityRange).toBe("30d");
      const daysCall30 = db30.query.mock.calls.find(([q]) => q.includes("WITH days AS"));
      expect(daysCall30?.[1]).toEqual([29]);
    });

    it("includes pending_lecturer alert + pendingLecturersCount on getOverview, pendingLecturers in listUsers.metrics, and case_group_id deduplication + version metadata on listCases (PX-A)", async () => {
      const dbOverview = {
        query: jest.fn(async (sql: string) => {
          if (sql.includes("FROM users") && sql.includes("AS pending_lecturers")) {
            return {
              rows: [
                {
                  total: "12",
                  growth: "3",
                  students: "8",
                  lecturers: "3",
                  admins: "1",
                  locked: "0",
                  pending_lecturers: "2",
                },
              ],
            };
          }
          if (sql.includes("FROM courses") && sql.includes("AS open")) {
            return { rows: [{ open: "2", growth: "1" }] };
          }
          if (sql.includes("FROM cases") && sql.includes("AS published") && !sql.includes("JOIN")) {
            return { rows: [{ published: "3", growth: "1" }] };
          }
          if (sql.includes("CASE_GENERATION_FAILED")) {
            return { rows: [{ generations: "4", generation_failures: "0", login_failures: "0" }] };
          }
          if (sql.includes("FROM teaching_materials")) {
            return { rows: [{ failed: "0", processing: "0" }] };
          }
          return { rows: [] };
        }),
        getClient: jest.fn(),
      };
      const svc = new AdminService(
        dbOverview as any,
        { record: jest.fn() } as any,
        { check: jest.fn().mockResolvedValue({ status: "UP" }) } as any,
      );
      const ov = await svc.getOverview("7d");
      expect(ov.pendingLecturersCount).toBe(2);
      expect(ov.attentionAlerts).toContainEqual({
        id: "pending_lecturer",
        type: "pending_lecturer",
        message: "pending_lecturer",
        count: 2,
      });

      // listUsers includes pendingLecturers in metrics
      const dbUsers = {
        query: jest
          .fn()
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({
            rows: [{ total: "12", lecturers: "3", students: "8", locked: "0", pending_lecturers: "2" }],
          })
          .mockResolvedValueOnce({ rows: [{ total: "12" }] }),
        getClient: jest.fn(),
      };
      const usersSvc = new AdminService(dbUsers as any, { record: jest.fn() } as any, { check: jest.fn() } as any);
      const usersRes = await usersSvc.listUsers({});
      expect(usersRes.metrics.pendingLecturers).toBe(2);
      expect(usersRes.pendingLecturers).toBe(2);

      // listCases exposes caseGroupId, version, versionsCount, hasDraftVersion and deduplicates by case_group_id
      const dbCases = {
        query: jest
          .fn()
          .mockResolvedValueOnce({
            rows: [
              {
                id: "case-v3",
                case_group_id: "grp-1",
                version: 3,
                versions_count: 4,
                has_draft_version: true,
                title: "Corporate Crisis",
                course_id: "c-1",
                course_name: "Corporate Law",
                course_code: "LAW301",
                lecturer_name: "Dr. Tran",
                learning_mode: "BRANCHING_STUDY",
                status: "PUBLISHED",
                nodes_count: "5",
                updated_at: "2026-12-07T00:00:00.000Z",
                total: "1",
              },
            ],
          })
          .mockResolvedValueOnce({
            rows: [{ total: "1", draft: "0", reviewed: "0", approved: "0", published: "1", branching: "1", review: "0" }],
          })
          .mockResolvedValueOnce({
            rows: [
              {
                id: "case-v3",
                case_group_id: "grp-1",
                version: 3,
                versions_count: 4,
                has_draft_version: true,
                title: "Corporate Crisis",
                updated_at: "2026-12-07T00:00:00.000Z",
                learning_mode: "BRANCHING_STUDY",
              },
            ],
          }),
        getClient: jest.fn(),
      };
      const casesSvc = new AdminService(dbCases as any, { record: jest.fn() } as any, { check: jest.fn() } as any);
      const casesRes = await casesSvc.listCases({});
      expect(dbCases.query.mock.calls[0][0]).toContain("DISTINCT ON (c_all.case_group_id)");
      expect(dbCases.query.mock.calls[0][0]).toContain("JOIN users u ON u.id = co.lecturer_id");
      expect(casesRes.cases[0]).toMatchObject({
        id: "case-v3",
        caseGroupId: "grp-1",
        version: 3,
        versionsCount: 4,
        hasDraftVersion: true,
        lecturerName: "Dr. Tran",
        status: "PUBLISHED",
      });
      expect(casesRes.analytics.recentUpdates[0]).toMatchObject({
        id: "case-v3",
        caseGroupId: "grp-1",
        version: 3,
        versionsCount: 4,
        hasDraftVersion: true,
      });

      const dbFilteredCases = {
        query: jest
          .fn()
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({
            rows: [{ total: "2", draft: "1", reviewed: "0", approved: "0", published: "1", branching: "2", review: "0" }],
          })
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({ rows: [{ total: "1" }] }),
        getClient: jest.fn(),
      };
      const filteredSvc = new AdminService(dbFilteredCases as any, { record: jest.fn() } as any, { check: jest.fn() } as any);
      await filteredSvc.listCases({ search: "Tran", courseId: "c-1", status: "DRAFT" } as any);
      expect(dbFilteredCases.query.mock.calls[0][0]).toContain("u.full_name ILIKE");
      expect(dbFilteredCases.query.mock.calls[0][0]).toContain("ca.status = $3");
      expect(dbFilteredCases.query.mock.calls[1][0]).toContain("u.full_name ILIKE");
      expect(dbFilteredCases.query.mock.calls[1][0]).toContain("ca.course_id = $2");
      expect(dbFilteredCases.query.mock.calls[1][0]).not.toContain("ca.status = $");
      expect(dbFilteredCases.query.mock.calls[1][1]).toEqual(["%Tran%", "c-1"]);
    });

    it("persists admin alert acknowledgements by fingerprint and re-escalates when count or timestamp changes", async () => {
      const settingsStore = new Map<string, string>();
      let failedMaterialsCount = "5";
      const dbAck = {
        query: jest.fn(async (sql: string, params?: unknown[]) => {
          if (sql.includes("FROM users") && sql.includes("AS pending_lecturers")) {
            return {
              rows: [{ total: "19", growth: "6", students: "14", lecturers: "3", admins: "2", locked: "0", pending_lecturers: "0" }],
            };
          }
          if (sql.includes("FROM courses") && sql.includes("AS open")) {
            return { rows: [{ open: "11", growth: "2" }] };
          }
          if (sql.includes("FROM cases") && sql.includes("AS published") && !sql.includes("JOIN")) {
            return {
              rows: [
                {
                  total: "6",
                  draft: "0",
                  reviewed: "0",
                  approved: "0",
                  published: "6",
                  growth: "3",
                  branching: "3",
                  review: "3",
                  published_branching: "3",
                  published_review: "3",
                },
              ],
            };
          }
          if (sql.includes("CASE_GENERATION_FAILED")) {
            return {
              rows: [{ generations: "0", generation_failures: "13", timeout_failures: "5", login_failures: "3" }],
            };
          }
          if (sql.includes("FROM teaching_materials")) {
            return {
              rows: [{ total: "12", completed: "7", processing: "0", pending: "0", failed: failedMaterialsCount, failed_courses: ["CS402"] }],
            };
          }
          if (sql.includes("SELECT value FROM system_settings WHERE key = $1")) {
            const k = String(params?.[0] ?? "");
            const val = settingsStore.get(k);
            return { rows: val !== undefined ? [{ value: val }] : [] };
          }
          if (sql.includes("INSERT INTO system_settings")) {
            settingsStore.set(String(params?.[0]), String(params?.[1]));
            return { rows: [] };
          }
          return { rows: [] };
        }),
        getClient: jest.fn(),
      };
      const svc = new AdminService(
        dbAck as any,
        { record: jest.fn() } as any,
        { check: jest.fn().mockResolvedValue({ status: "UP", provider: "gemini", model: "gemini-3.5-flash" }) } as any,
      );

      const initial = await svc.getOverview("7d", "admin-1");
      expect(initial.caseBreakdown).toEqual({
        total: 6,
        draft: 0,
        reviewed: 0,
        approved: 0,
        published: 6,
        branching: 3,
        review: 3,
        publishedBranching: 3,
        publishedReview: 3,
      });
      expect(initial.materialBreakdown).toMatchObject({
        total: 12,
        completed: 7,
        failed: 5,
        failedCourseCodes: ["CS402"],
      });
      expect(initial.aiBreakdown).toMatchObject({
        succeeded: 0,
        failedTotal: 13,
        timeoutFailures: 5,
        upstreamFailures: 8,
      });
      expect(initial.alertStates.find((a) => a.id === "indexing_failure")?.acknowledgedAt).toBeNull();

      const acked = await svc.acknowledgeAlerts("admin-1", { alertIds: ["indexing_failure"] });
      const ackStamp = acked.alertStates.find((a) => a.id === "indexing_failure")?.acknowledgedAt;
      expect(typeof ackStamp).toBe("string");

      const afterReload = await svc.getOverview("7d", "admin-1");
      expect(afterReload.alertStates.find((a) => a.id === "indexing_failure")?.acknowledgedAt).toBe(ackStamp);
      expect(afterReload.alertStates.find((a) => a.id === "ai_generation_failure")?.acknowledgedAt).toBeNull();

      // When a new material fails (count 5 -> 6), fingerprint changes and alert re-escalates automatically
      failedMaterialsCount = "6";
      const afterNewFailure = await svc.getOverview("7d", "admin-1");
      expect(afterNewFailure.alertStates.find((a) => a.id === "indexing_failure")?.acknowledgedAt).toBeNull();
    });

    it("enforces Wave 3 server-side log outcome filter, timeRange-synced log metrics, sanitized log details, deduplicated daily published_cases, AI failure telemetry, and course studentsCount", async () => {
      // 1. listLogs with outcome = WARNING and timeRange = 30d filters in SQL BEFORE LIMIT/OFFSET and syncs metrics window
      const logDb = {
        query: jest.fn(async (sql: string, _params?: unknown[]) => {
          if (sql.includes("COUNT(*) FILTER")) {
            return { rows: [{ events_today: "13", logins: "0", generations: "0", errors: "13" }] };
          }
          return {
            rows: [
              {
                id: "12345678-1234-1234-1234-1234567890ab",
                event_type: "CASE_GENERATION_FAILED",
                outcome: "ERROR",
                target_id: "abcdef12-3456-7890-abcd-ef1234567890",
                course_code: "CS402",
                meta: {
                  courseId: "c-1",
                  durationMs: 45100,
                  errorCode: "HTTP_504",
                  apiKey: "sk-live-secret-must-never-leak",
                },
                created_at: "2026-12-08T10:00:00Z",
                actor_name: "TS. An",
                actor_email: "an@dtu.edu.vn",
                total: "13",
              },
            ],
          };
        }),
        getClient: jest.fn(),
      };
      const logSvc = new AdminService(logDb as any, { record: jest.fn() } as any, { check: jest.fn() } as any);
      const logRes = await logSvc.listLogs({
        eventType: ["CASE_GENERATED", "CASE_GENERATION_FAILED"],
        outcome: "ERROR",
        timeRange: "30d",
        page: 1,
        size: 10,
      });

      const [listSql, listParams] = logDb.query.mock.calls[0] as [string, unknown[]];
      const [metricsSql, metricsParams] = logDb.query.mock.calls[1] as [string, unknown[]];
      expect(listSql).toContain("ae.outcome = $2");
      expect(listSql.indexOf("ae.outcome = $2")).toBeLessThan(listSql.indexOf("LIMIT"));
      expect(listParams).toEqual([["CASE_GENERATED", "CASE_GENERATION_FAILED"], "ERROR", 10, 0]);
      expect(metricsSql).toContain("ae.created_at >= NOW() - INTERVAL '30 days'");
      expect(metricsSql).toContain("ae.event_type = ANY($1::text[]) AND ae.outcome = $2");
      expect(metricsParams).toEqual(listParams.slice(0, -2));
      expect(logRes.total).toBe(logRes.metrics.eventsToday);
      expect(logRes.metrics.errorsCount).toBe(13);
      expect(logRes.logs[0].eventMeta).toBe("CS402 · HTTP_504 · 45.1s");
      expect(logRes.logs[0].details).toContain("45100ms");
      expect(logRes.logs[0].details).toContain("REF-ABCDEF12");
      expect(logRes.logs[0].details).not.toContain("sk-live");
      expect(logRes.logs[0].details).not.toBe(logRes.logs[0].eventMeta);

      // 2. getAiService returns failedTotal, timeoutCount, sanitized human-readable provider/model, and generation note
      const aiDb = {
        query: jest
          .fn()
          .mockResolvedValueOnce({
            rows: [{ total: "9", avg_ms: "18400", failed_total: "13", timeout_count: "5" }],
          })
          .mockResolvedValueOnce({ rows: [{ ready: "7" }] })
          .mockResolvedValueOnce({
            rows: [
              {
                id: "gen-fail-1",
                event_type: "CASE_GENERATION_FAILED",
                meta: { durationMs: 45200, errorCode: "HTTP_504" },
                created_at: "2026-12-08T11:00:00Z",
                lecturer_name: "TS. An",
                case_title: null,
                course_code: "CS402",
              },
            ],
          })
          .mockResolvedValueOnce({ rows: [] }),
        getClient: jest.fn(),
      };
      const aiSvc = new AdminService(
        aiDb as any,
        { record: jest.fn() } as any,
        { check: jest.fn().mockResolvedValue({ status: "UP", provider: "gemini", model: null }) } as any,
      );
      const aiData = await aiSvc.getAiService();
      expect(aiData.metrics).toEqual({
        totalGenerated: 9,
        failedTotal: 13,
        timeoutCount: 5,
        avgDurationSeconds: 18.4,
        readyMaterials: 7,
      });
      expect(aiData.config.provider).toBe("Google Gemini");
      expect(aiData.config.model).toBeTruthy();
      expect(aiData.recentGenerations[0].status).toBe("TIMEOUT");
      expect(aiData.recentGenerations[0].note).toBe("HTTP_504");

      // 3. listCourses maps students_count -> studentsCount
      const coursesDb = {
        query: jest.fn().mockResolvedValueOnce({
          rows: [
            {
              id: "c-1",
              name: "Cybersecurity",
              course_code: "CS402",
              description: "",
              is_active: true,
              created_at: "2026-12-01T00:00:00Z",
              lecturer_name: "TS. An",
              students_count: "14",
              materials_count: "3",
              materials_ready: "3",
              materials_failed: "0",
              cases_count: "2",
              attempts_count: "8",
              total: "1",
            },
          ],
        }),
        getClient: jest.fn(),
      };
      const coursesSvc = new AdminService(coursesDb as any, { record: jest.fn() } as any, { check: jest.fn() } as any);
      const coursesList = await coursesSvc.listCourses({});
      expect(coursesList.courses[0].studentsCount).toBe(14);
    });
  });
});
