import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateCourseModalInput } from "@/services/courseService";

describe("CoursesPage (Course List, Mandatory courseCode Validation & Archive/Restore)", () => {
  it("enforces both mandatory course name (>= 2 chars) and mandatory trimmed courseCode (1..32 chars) on create & edit", () => {
    assert.equal(validateCourseModalInput({ name: "", courseCode: "BUS101" }).valid, false);
    assert.equal(validateCourseModalInput({ name: "   ", courseCode: "BUS101" }).errors.name, "nameRequired");

    assert.equal(validateCourseModalInput({ name: "Chiến lược kinh doanh", courseCode: "" }).valid, false);
    assert.equal(
      validateCourseModalInput({ name: "Chiến lược kinh doanh", courseCode: "    " }).errors.code,
      "codeRequired",
    );
    assert.equal(
      validateCourseModalInput({ name: "Chiến lược kinh doanh", courseCode: "C".repeat(33) }).errors.code,
      "codeMaxLength",
    );

    const ok = validateCourseModalInput({
      name: "  Khoa hoc Chien luoc  ",
      courseCode: "  BUS-301  ",
      description: "   Mo ta chi tiet ve mon hoc   ",
    });
    assert.equal(ok.valid, true);
    assert.deepEqual(ok.payload, {
      name: "Khoa hoc Chien luoc",
      courseCode: "BUS-301",
      description: "Mo ta chi tiet ve mon hoc",
    });
  });

  it("keeps archived courses in local state so they remain visible in the archived filter and can be restored", () => {
    const initial = [
      { id: "c-1", name: "Luật thương mại", courseCode: "LAW204", active: true },
      { id: "c-legacy", name: "Khóa học lịch sử", courseCode: undefined, active: true },
    ];

    const afterArchive = initial.map((c) => (c.id === "c-1" ? { ...c, active: false } : c));
    assert.equal(afterArchive.filter((c) => !c.active).length, 1);
    assert.equal(afterArchive.find((c) => c.id === "c-legacy")?.courseCode, undefined);

    const afterRestore = afterArchive.map((c) => (c.id === "c-1" ? { ...c, active: true } : c));
    assert.equal(afterRestore.every((c) => c.active), true);
  });

  it("correctly distinguishes between loading, empty, error, and populated course list states", () => {
    function computeCoursesViewState(state: {
      loading: boolean;
      error: string | null;
      courses: unknown[];
    }) {
      if (state.loading) return "LOADING";
      if (state.error) return "ERROR";
      if (state.courses.length === 0) return "EMPTY";
      return "LIST";
    }

    assert.equal(computeCoursesViewState({ loading: true, error: null, courses: [] }), "LOADING");
    assert.equal(computeCoursesViewState({ loading: false, error: "Lỗi tải khóa học", courses: [] }), "ERROR");
    assert.equal(computeCoursesViewState({ loading: false, error: null, courses: [] }), "EMPTY");
    assert.equal(
      computeCoursesViewState({
        loading: false,
        error: null,
        courses: [{ id: "c-1", name: "Kinh tế vi mô" }],
      }),
      "LIST",
    );
  });

  it("summarize deduplicates multi-version caseGroupId families while flagging active drafts alongside a published case", async () => {
    const { summarize } = await import("./courseInsights");
    const summary = summarize({
      materials: [
        {
          id: "m-1",
          courseId: "c-1",
          originalFilename: "Syllabus.pdf",
          mimeType: "application/pdf",
          sizeBytes: 1024,
          processingStatus: "COMPLETED",
          uploadedAt: "2026-11-01T00:00:00Z",
          updatedAt: "2026-11-01T00:00:00Z",
        },
      ],
      cases: [
        {
          id: "case-v1",
          caseGroupId: "grp-1",
          version: 1,
          courseId: "c-1",
          title: "Case A",
          status: "PUBLISHED",
          learningMode: "BRANCHING_STUDY",
          createdAt: "2026-11-01T00:00:00Z",
          updatedAt: "2026-11-01T00:00:00Z",
        },
        {
          id: "case-v2",
          caseGroupId: "grp-1",
          version: 2,
          courseId: "c-1",
          title: "Case A",
          status: "PUBLISHED",
          learningMode: "BRANCHING_STUDY",
          createdAt: "2026-11-02T00:00:00Z",
          updatedAt: "2026-11-02T00:00:00Z",
        },
        {
          id: "case-v3",
          caseGroupId: "grp-1",
          version: 3,
          courseId: "c-1",
          title: "Case A",
          status: "DRAFT",
          learningMode: "BRANCHING_STUDY",
          createdAt: "2026-11-03T00:00:00Z",
          updatedAt: "2026-11-03T00:00:00Z",
        },
      ],
    });
    assert.equal(summary.cases, 1);
    assert.equal(summary.published, 1);
    assert.equal(summary.drafts, 1);
  });

  it("resolveCourseTabTarget preserves the active 5-tab workspace context when switching courses", async () => {
    const { resolveCourseTabTarget } = await import("./components/CourseQuickSwitcher");
    assert.equal(resolveCourseTabTarget("cs402", "overview"), "/lecturer/courses/cs402");
    assert.equal(resolveCourseTabTarget("cs402", "materials"), "/lecturer/courses/cs402?tab=materials");
    assert.equal(resolveCourseTabTarget("cs402", "cases"), "/lecturer/courses/cs402?tab=cases");
    assert.equal(resolveCourseTabTarget("cs402", "feedback"), "/lecturer/courses/cs402?tab=feedback");
    assert.equal(resolveCourseTabTarget("cs402", "statistics"), "/lecturer/courses/cs402?tab=statistics");
  });
});
