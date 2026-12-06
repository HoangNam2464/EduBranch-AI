import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

describe("StudentDeskPage & Spec 026 Regression Suite", () => {
  it("UI-SD-02 / RUN-03: resolveStudentDeskCasePath routes REVIEW_STUDY directly to /review-study and BRANCHING_STUDY to /branching-play", async () => {
    const { resolveStudentDeskCasePath } = await import("@/services/courseService");

    assert.equal(
      resolveStudentDeskCasePath({ id: "case-rs-1", learning_mode: "REVIEW_STUDY" }),
      "/student/cases/case-rs-1/review-study",
    );
    assert.equal(
      resolveStudentDeskCasePath({ id: "case-rs-2", learningMode: "review_study" }),
      "/student/cases/case-rs-2/review-study",
    );
    assert.equal(
      resolveStudentDeskCasePath({ id: "case-bs-1", learning_mode: "BRANCHING_STUDY" }),
      "/student/cases/case-bs-1/branching-play",
    );
    assert.equal(
      resolveStudentDeskCasePath({ id: "case-default" }),
      "/student/cases/case-default/branching-play",
    );
  });

  it("UI-SD-02: courseService.getStudentDashboard normalizes learning_mode and learningMode on recentCases", async () => {
    const { courseService } = await import("@/services/courseService");
    const { default: apiClient } = await import("@/services/apiClient");

    const originalGet = apiClient.get;
    try {
      apiClient.get = (async (url: string) => {
        assert.equal(url, "/student/dashboard");
        return {
          data: {
            status: "SUCCESS",
            data: {
              enrolledCourses: [],
              recentCases: [
                {
                  id: "c-review",
                  title: "Open Review Case",
                  description: null,
                  learningMode: "REVIEW_STUDY",
                  course_id: "course-1",
                  status: "PUBLISHED",
                  course_name: "Corporate Law",
                  course_code: "LAW301",
                  created_at: "2026-12-07T00:00:00.000Z",
                  updated_at: "2026-12-07T00:00:00.000Z",
                },
              ],
              activeCases: [],
              stats: { totalEnrolled: 1, totalActiveCases: 0, totalPublishedCases: 1 },
            },
          },
        };
      }) as typeof apiClient.get;

      const dashboard = await courseService.getStudentDashboard();
      assert.equal(dashboard.recentCases.length, 1);
      assert.equal(dashboard.recentCases[0].learning_mode, "REVIEW_STUDY");
      assert.equal(dashboard.recentCases[0].learningMode, "REVIEW_STUDY");
    } finally {
      apiClient.get = originalGet;
    }
  });

  it("UI-SD-01 & RUN-05: attempt badge and AI-assisted badge are strictly single-language in VI and EN", async () => {
    const { default: i18n } = await import("@/lib/i18n");
    const vi = (await import("@/locales/vi.json")).default;
    const en = (await import("@/locales/en.json")).default;

    await i18n.changeLanguage("vi");
    assert.equal(i18n.t("g5.common.attemptRun", { n: 2 }), "Lượt làm #2");
    assert.equal(i18n.t("g5.common.aiAssisted"), "AI hỗ trợ");

    await i18n.changeLanguage("en");
    assert.equal(i18n.t("g5.common.attemptRun", { n: 2 }), "Attempt #2");
    assert.equal(i18n.t("g5.common.aiAssisted"), "AI-assisted");

    for (const retiredKey of ["simulationBadge", "statusPaused", "statusPlaying"]) {
      assert.equal(retiredKey in vi.g1.landing.hero.diagram, false, `vi.json still has ${retiredKey}`);
      assert.equal(retiredKey in en.g1.landing.hero.diagram, false, `en.json still has ${retiredKey}`);
    }

    const deskSource = readFileSync(fileURLToPath(new URL("./StudentDeskPage.tsx", import.meta.url)), "utf8");
    assert.doesNotMatch(deskSource, /Lượt làm #/);
    assert.match(deskSource, /resolveStudentDeskCasePath/);
  });

  it("RUN-01: PATHS.SERVER_ERROR is /500 and ErrorBoundary derives error state with timestamp", async () => {
    const { PATHS } = await import("@/routes/paths");
    const { ErrorBoundary } = await import("@/components/feedback/ErrorBoundary");

    assert.equal(PATHS.SERVER_ERROR, "/500");
    const nextState = ErrorBoundary.getDerivedStateFromError();
    assert.equal(nextState.hasError, true);
    assert.ok(nextState.occurredAt instanceof Date);

    const appSource = readFileSync(fileURLToPath(new URL("../../App.tsx", import.meta.url)), "utf8");
    assert.match(appSource, /<ErrorBoundary>/);
  });

  it("FE-A01 & FE-A06: invalid error tokens and dead orphan files remain absent", () => {
    const reviewStudySource = readFileSync(
      fileURLToPath(new URL("../review-study/ReviewStudyPage.tsx", import.meta.url)),
      "utf8",
    );
    const profileEditSource = readFileSync(
      fileURLToPath(new URL("../profile/ProfileEditPage.tsx", import.meta.url)),
      "utf8",
    );
    const heroSource = readFileSync(
      fileURLToPath(new URL("../landing/sections/HeroSection.tsx", import.meta.url)),
      "utf8",
    );

    for (const src of [reviewStudySource, profileEditSource]) {
      assert.doesNotMatch(src, /\bbg-danger-bg\b|\btext-danger-text\b|\bborder-danger\b|\bbg-error-surface\b/);
    }
    assert.doesNotMatch(heroSource, /simulationBadge|statusPaused|statusPlaying/);

    for (const deadRelPath of [
      "../../stores/caseStudyStore.ts",
      "../StatisticsPage.tsx",
      "../student/ReviewFeedbackPage.tsx",
    ]) {
      const absPath = fileURLToPath(new URL(deadRelPath, import.meta.url));
      assert.equal(existsSync(absPath), false, `Dead file still exists: ${absPath}`);
    }
  });
});
