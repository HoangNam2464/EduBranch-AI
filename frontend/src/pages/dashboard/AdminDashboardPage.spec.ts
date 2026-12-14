import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "@/services/notificationService.spec";

describe("AdminDashboardPage (FE-031 / Figma 10.1–10.2)", () => {
  it("AC-1: evaluateRouteGuard restricts Admin portal exclusively to ADMIN role", async () => {
    const { evaluateRouteGuard } = await import("@/routes/guards");

    // Guest / Unauthenticated
    const guestResult = evaluateRouteGuard(false, undefined, "ADMIN");
    assert.equal(guestResult.allowed, false);
    assert.equal(guestResult.kind, "signIn");

    // Student attempting to access Admin
    const studentResult = evaluateRouteGuard(true, "STUDENT", "ADMIN");
    assert.equal(studentResult.allowed, false);
    assert.equal(studentResult.kind, "forbidden");

    // Lecturer attempting to access Admin
    const lecturerResult = evaluateRouteGuard(true, "LECTURER", "ADMIN");
    assert.equal(lecturerResult.allowed, false);
    assert.equal(lecturerResult.kind, "forbidden");

    // Admin accessing Admin
    const adminResult = evaluateRouteGuard(true, "ADMIN", "ADMIN");
    assert.equal(adminResult.allowed, true);
  });

  it("AC-2 & AC-3: KPI metrics, attention banner and change chips keys exist in both VI and EN", async () => {
    const { default: i18n } = await import("@/lib/i18n");

    const requiredKeys = [
      "g6.dashboard.attentionTitle",
      "g6.dashboard.viewDetails",
      "g6.dashboard.kpi.users",
      "g6.dashboard.kpi.openCourses",
      "g6.dashboard.kpi.publishedCases",
      "g6.dashboard.kpi.aiGenerations",
      "g6.dashboard.kpi.growthThisMonth",
      "g6.dashboard.kpi.aiErrors",
      "g6.dashboard.kpi.noAiErrors",
      "g6.dashboard.activity.title",
      "g6.dashboard.usersByRole.title",
      "g6.dashboard.health.title",
      "g6.dashboard.casesByCourse.title",
      "g6.dashboard.recentLog.title",
    ];

    for (const lang of ["vi", "en"]) {
      await i18n.changeLanguage(lang);
      for (const key of requiredKeys) {
        const text = i18n.t(key, { count: 3, month: 11 });
        assert.ok(text && text !== key, `Translation key ${key} must exist in ${lang}`);
      }
    }
  });

  it("AC-4: handles empty or zeroed metrics gracefully without crashing", async () => {
    const { toAdminOverview } = await import("@/services/mappers/adminOverview");

    const emptyOverview = toAdminOverview({});
    assert.equal(emptyOverview.kpis.totalUsers, 0);
    assert.equal(emptyOverview.kpis.openCourses, 0);
    assert.equal(emptyOverview.kpis.publishedCases, 0);
    assert.equal(emptyOverview.kpis.aiCaseGenerations, 0);
    assert.equal(emptyOverview.kpis.aiCaseFailures, 0);
    assert.deepEqual(emptyOverview.attentionAlerts, []);
    assert.deepEqual(emptyOverview.casesByCourse, []);
    assert.deepEqual(emptyOverview.recentLogs, []);
  });

  it("never shows invented data: no fallback numbers, sample courses, sample log rows or hard-coded week labels (rule F2)", async () => {
    const { readFileSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");
    const source = readFileSync(fileURLToPath(new URL("./AdminDashboardPage.tsx", import.meta.url)), "utf8");
    for (const invented of [
      /\|\|\s*(92|186|6|2)\b/,
      /Tu\u1ea7n\s*4\d/,
      /courseCode:\s*"[A-Z]{2}\d{3}"/,
      /state="UP"/,
      /indexingProcessing",\s*\{\s*count:\s*\d/,
      /code === 404 \|\| code === 501/,
      /description:\s*"[^"]*(n\u1ed9p b\u00e0i|sinh case|\u0110\u0103ng nh\u1eadp th\u1ea5t b\u1ea1i)/,
    ]) {
      assert.doesNotMatch(source, invented);
    }
  });

  it("health and alerts come from the overview: a missing AI/indexing status stays unknown, alert counts are kept", async () => {
    const { toAdminOverview } = await import("@/services/mappers/adminOverview");
    const o = toAdminOverview({
      attention_alerts: [{ id: "indexing_failure", type: "indexing_failure", message: "indexing_failure", count: 3 }],
      system_health: { app_server: "UP", database: "UP", indexing_processing_count: 0 },
    } as never);
    assert.equal(o.systemHealth?.aiService, undefined);
    assert.equal(o.systemHealth?.indexing, undefined);
    assert.equal(o.attentionAlerts[0].count, 3);
  });

  it("adminService.getOverview supports 7d and 30d range query and all activity chart L10N keys exist in VI and EN", async () => {
    const { default: apiClient } = await import("@/services/apiClient");
    const { adminService } = await import("@/services/adminService");
    const { default: i18n } = await import("@/lib/i18n");

    const originalGet = apiClient.get;
    const seenParams: Array<Record<string, unknown> | undefined> = [];
    try {
      apiClient.get = (async (_url: string, cfg?: { params?: Record<string, unknown> }) => {
        seenParams.push(cfg?.params);
        return {
          data: {
            status: "SUCCESS",
            data: {
              activityRange: cfg?.params?.range ?? "7d",
              activitySeries: [
                { date: "2026-12-06", logins: 4, learningCompletions: 2, publishedCases: 1 },
              ],
            },
          },
        };
      }) as any;

      const ov7 = await adminService.getOverview("7d");
      const ov30 = await adminService.getOverview("30d");
      assert.deepEqual(seenParams, [{ range: "7d" }, { range: "30d" }]);
      assert.equal(ov7.activityRange, "7d");
      assert.equal(ov30.activityRange, "30d");
      assert.equal(ov30.activitySeries[0].learningCompletions, 2);
    } finally {
      apiClient.get = originalGet;
    }

    for (const lang of ["vi", "en"]) {
      await i18n.changeLanguage(lang);
      for (const key of [
        "g6.dashboard.activity.range7d",
        "g6.dashboard.activity.range30d",
        "g6.dashboard.activity.seriesLogins",
        "g6.dashboard.activity.seriesCompletions",
        "g6.dashboard.activity.seriesPublished",
      ]) {
        const val = i18n.t(key);
        assert.ok(val && val !== key, `Missing ${lang} translation for ${key}`);
      }
    }
  });

  it("maps executive operational breakdowns and persisted alert acknowledgement states cleanly", async () => {
    const { toAdminOverview } = await import("@/services/mappers/adminOverview");
    const { default: apiClient } = await import("@/services/apiClient");
    const { adminService } = await import("@/services/adminService");

    const mapped = toAdminOverview({
      lockedUsersCount: 1,
      caseBreakdown: { total: 6, branching: 3, review: 3, draft: 0, reviewed: 0, approved: 0, published: 6 },
      materialBreakdown: { total: 12, completed: 7, processing: 0, pending: 0, failed: 5, failedCourseCodes: ["CS402"] },
      aiBreakdown: { succeeded: 0, failedTotal: 13, timeoutFailures: 5, upstreamFailures: 8, avgDurationSeconds: 0 },
      alertStates: [
        {
          id: "indexing_failure",
          type: "indexing_failure",
          count: 5,
          fingerprint: "indexing_failure:5:2026-12-08T00:00:00Z",
          latestAt: "2026-12-08T00:00:00Z",
          acknowledgedAt: "2026-12-08T01:00:00Z",
          courseCodes: ["CS402"],
        },
      ],
    });

    assert.equal(mapped.lockedUsersCount, 1);
    assert.equal(mapped.caseBreakdown.branching, 3);
    assert.equal(mapped.materialBreakdown.failed, 5);
    assert.deepEqual(mapped.materialBreakdown.failedCourseCodes, ["CS402"]);
    assert.equal(mapped.aiBreakdown.timeoutFailures, 5);
    assert.equal(mapped.aiBreakdown.upstreamFailures, 8);
    assert.equal(mapped.alertStates[0].acknowledgedAt, "2026-12-08T01:00:00Z");

    const originalPost = apiClient.post;
    try {
      let postedBody: unknown;
      apiClient.post = (async (url: string, body?: unknown) => {
        assert.equal(url, "/admin/alerts/acknowledge");
        postedBody = body;
        return {
          data: {
            status: "SUCCESS",
            data: {
              alertStates: [
                {
                  id: "indexing_failure",
                  type: "indexing_failure",
                  count: 5,
                  fingerprint: "indexing_failure:5:2026-12-08T00:00:00Z",
                  acknowledgedAt: "2026-12-08T01:00:00Z",
                },
              ],
            },
          },
        };
      }) as any;

      const updated = await adminService.acknowledgeAlerts({ alertIds: ["indexing_failure"], reset: false });
      assert.deepEqual(postedBody, { alertIds: ["indexing_failure"], reset: false });
      assert.equal(updated.alertStates.length, 1);
      assert.equal(updated.alertStates[0].acknowledgedAt, "2026-12-08T01:00:00Z");
    } finally {
      apiClient.post = originalPost;
    }
  });
});
