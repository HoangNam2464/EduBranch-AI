import { describe, it } from "node:test";
import assert from "node:assert/strict";

const { default: apiClient } = await import("@/services/apiClient");
const { ADMIN_LOG_EVENT_GROUPS, adminService } = await import("@/services/adminService");

describe("adminService (BE-032 / FE-031 Overview API)", () => {
  it("getOverview calls GET /admin/overview and returns mapped AdminOverview (AC-2)", async () => {
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async (url: string) => {
        assert.equal(url, "/admin/overview");
        return {
          data: {
            status: "SUCCESS",
            data: {
              total_users: 186,
              user_growth_this_month: 14,
              open_courses: 8,
              course_growth_this_month: 1,
              published_cases: 23,
              case_growth_this_month: 5,
              ai_case_generations: 64,
              ai_case_failures: 2,
            },
          },
        };
      }) as any;

      const overview = await adminService.getOverview();
      assert.equal(overview.kpis.totalUsers, 186);
      assert.equal(overview.kpis.openCourses, 8);
      assert.equal(overview.kpis.publishedCases, 23);
      assert.equal(overview.kpis.aiCaseGenerations, 64);
      assert.equal(overview.kpis.aiCaseFailures, 2);
    } finally {
      apiClient.get = originalGet;
    }
  });

  it("archiveCourse & restoreCourse call PATCH /admin/courses/:id/{archive,restore} and expose course log event group (Spec 022 B5/B6)", async () => {
    const originalPatch = apiClient.patch;
    try {
      assert.deepEqual([...ADMIN_LOG_EVENT_GROUPS.course], ["COURSE_ARCHIVED", "COURSE_RESTORED"]);

      const calledUrls: string[] = [];
      apiClient.patch = (async (url: string) => {
        calledUrls.push(url);
        const isArchive = url.endsWith("/archive");
        return {
          data: {
            status: "SUCCESS",
            data: {
              id: "course-1",
              name: "Corporate Law",
              courseCode: "LAW301",
              status: isArchive ? "ARCHIVED" : "ACTIVE",
              active: !isArchive,
              is_active: !isArchive,
            },
          },
        };
      }) as any;

      const arch = await adminService.archiveCourse("course-1");
      assert.equal(arch.status, "ARCHIVED");
      assert.equal(arch.active, false);

      const rest = await adminService.restoreCourse("course-1");
      assert.equal(rest.status, "ACTIVE");
      assert.equal(rest.active, true);

      assert.deepEqual(calledUrls, [
        "/admin/courses/course-1/archive",
        "/admin/courses/course-1/restore",
      ]);
    } finally {
      apiClient.patch = originalPatch;
    }
  });

  it("evaluationService.downloadExportCsv calls GET /evaluation/export with responseType blob and extracts filename", async () => {
    const { evaluationService } = await import("@/services/evaluationService");
    const originalGet = apiClient.get;
    try {
      apiClient.get = (async (url: string, config?: any) => {
        assert.equal(url, "/evaluation/export");
        assert.equal(config?.responseType, "blob");
        assert.deepEqual(config?.params, { dataset: "activity", courseId: "course-1" });
        return {
          data: new Blob(["pseudonym,mode\nuser_1,BRANCHING_STUDY\n"], { type: "text/csv" }),
          headers: {
            "content-disposition": 'attachment; filename="edubranch-activity-20261207.csv"',
          },
        };
      }) as any;

      const exported = await evaluationService.downloadExportCsv({
        dataset: "activity",
        courseId: "course-1",
      });
      assert.equal(exported.filename, "edubranch-activity-20261207.csv");
      assert.ok(exported.blob instanceof Blob);
    } finally {
      apiClient.get = originalGet;
    }
  });
});
