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
    assert.equal(i18n.t("g5.common.attemptRun", { n: 2 }), "Lần làm thứ 2");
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
    assert.doesNotMatch(deskSource, /g3\.list\.versionBadge/);
    assert.doesNotMatch(deskSource, /g5\.desk\.newCases\b/);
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

  it("PX-A / Wave 2A: resolveStudentDeskAssignmentPath links completed attempts/reviews directly and StudentDeskPage supports ?courseId= + MonthCalendar ChevronLeft/ChevronRight", async () => {
    const { resolveStudentDeskAssignmentPath, courseService } = await import("@/services/courseService");
    const { default: apiClient } = await import("@/services/apiClient");

    assert.equal(
      resolveStudentDeskAssignmentPath({
        id: "case-b",
        learning_mode: "BRANCHING_STUDY",
        is_completed_by_student: true,
        latest_completed_attempt_id: "att-42",
      }),
      "/student/cases/case-b/attempt/att-42/review",
    );
    assert.equal(
      resolveStudentDeskAssignmentPath({
        id: "case-r",
        learning_mode: "REVIEW_STUDY",
        is_completed_by_student: true,
        has_lecturer_feedback: true,
        review_submission_id: "sub-7",
      }),
      "/student/cases/case-r/review-study/sub-7/feedback",
    );
    assert.equal(
      resolveStudentDeskAssignmentPath({
        id: "case-r-pending",
        learning_mode: "REVIEW_STUDY",
        is_completed_by_student: true,
        has_lecturer_feedback: false,
        review_submission_id: "sub-7",
      }),
      "/student/cases/case-r-pending/review-study",
    );

    const originalGet = apiClient.get;
    try {
      apiClient.get = (async () => ({
        data: {
          status: "SUCCESS",
          data: {
            enrolledCourses: [],
            recentCases: [
              {
                id: "cs-v2",
                title: "Supply Chain Crisis",
                description: null,
                learning_mode: "BRANCHING_STUDY",
                course_id: "c-1",
                status: "PUBLISHED",
                course_name: "Operations",
                course_code: "OPS301",
                version: 2,
                due_at: "2026-12-20T10:00:00Z",
                is_completed_by_student: true,
                has_lecturer_feedback: true,
                latest_completed_attempt_id: "att-2",
                created_at: "2026-12-07T00:00:00Z",
                updated_at: "2026-12-07T00:00:00Z",
              },
            ],
            activeCases: [
              {
                id: "att-1",
                case_id: "cs-v2",
                attempt_number: 1,
                current_node_id: "n-1",
                is_completed: false,
                started_at: "2026-12-07T00:00:00Z",
                completed_at: null,
                case_title: "Supply Chain Crisis",
                course_name: "Operations",
                course_id: "c-1",
                course_code: "OPS301",
                version: 2,
              },
            ],
            stats: { totalEnrolled: 1, totalActiveCases: 1, totalPublishedCases: 1 },
          },
        },
      })) as typeof apiClient.get;

      const dash = await courseService.getStudentDashboard();
      assert.equal(dash.recentCases[0].version, 2);
      assert.equal(dash.recentCases[0].isCompletedByStudent, true);
      assert.equal(dash.recentCases[0].hasLecturerFeedback, true);
      assert.equal(dash.activeCases[0].courseId, "c-1");
      assert.equal(dash.activeCases[0].version, 2);
    } finally {
      apiClient.get = originalGet;
    }

    const deskSource = readFileSync(fileURLToPath(new URL("./StudentDeskPage.tsx", import.meta.url)), "utf8");
    assert.match(deskSource, /ChevronLeft/);
    assert.match(deskSource, /ChevronRight/);
    assert.doesNotMatch(deskSource, /ChevronUp|ChevronDown/);
    assert.equal(deskSource.includes('searchParams.get("courseId")'), true);
  });

  it("routes BRANCHING_STUDY feedback CTA to latest_feedback_attempt_id over latest_completed_attempt_id and disables reflection retry at maxAttempts", async () => {
    const { resolveStudentDeskCasePath, resolveStudentDeskAssignmentPath } = await import("@/services/courseService");
    const { isReflectionRetryDisabled } = await import("@/pages/branching/Reflection.helpers");

    assert.equal(
      resolveStudentDeskCasePath({
        id: "case-fb",
        learning_mode: "BRANCHING_STUDY",
        has_lecturer_feedback: true,
        latest_feedback_attempt_id: "att-1-with-fb",
        latest_completed_attempt_id: "att-2-no-fb",
      }),
      "/student/cases/case-fb/attempt/att-1-with-fb/review",
    );
    assert.equal(
      resolveStudentDeskAssignmentPath({
        id: "case-fb",
        learning_mode: "BRANCHING_STUDY",
        is_completed_by_student: true,
        has_lecturer_feedback: true,
        latest_feedback_attempt_id: "att-1-with-fb",
        latest_completed_attempt_id: "att-2-no-fb",
      }),
      "/student/cases/case-fb/attempt/att-1-with-fb/review",
    );

    assert.equal(isReflectionRetryDisabled({ maxAttempts: 2, attemptsCount: 2 }), true);
    assert.equal(isReflectionRetryDisabled({ maxAttempts: 2, attemptsCount: 1, attemptsLoading: true }), true);
    assert.equal(isReflectionRetryDisabled({ maxAttempts: 2, attemptsCount: 1, attemptsLoading: false }), false);
    assert.equal(isReflectionRetryDisabled({ maxAttempts: null, attemptsCount: 5, attemptsLoading: false }), false);
  });
});
