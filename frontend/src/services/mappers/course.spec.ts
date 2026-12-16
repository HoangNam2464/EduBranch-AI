import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { toCourse, type CourseRow } from "./course";

const row: CourseRow = {
  id: "c1",
  name: "An ninh mạng & Ứng cứu sự cố",
  description: null,
  course_code: "CS402",
  academic_year: 2026,
  section_code: "A",
  semester: 1,
  lecturer_id: "u1",
  active: true,
  is_active: true,
  created_at: "2026-11-14T15:07:14.474Z",
  updated_at: "2026-11-14T15:07:14.474Z",
};

describe("toCourse (backend snake_case row → Course)", () => {
  it("maps every column to the camelCase domain field", () => {
    assert.deepEqual(toCourse(row), {
      id: "c1",
      name: "An ninh mạng & Ứng cứu sự cố",
      description: undefined,
      courseCode: "CS402",
      academicYear: 2026,
      sectionCode: "A",
      semester: 1,
      lecturerId: "u1",
      active: true,
      inviteCode: undefined,
      inviteCodeActive: undefined,
      enrolledAt: undefined,
      createdAt: "2026-11-14T15:07:14.474Z",
      updatedAt: "2026-11-14T15:07:14.474Z",
    });
  });

  it("maps invite_code, invite_code_active, and enrolled_at when present", () => {
    const course = toCourse({
      ...row,
      invite_code: "ABC12345",
      invite_code_active: true,
      enrolled_at: "2026-11-19T00:00:00.000Z",
    });
    assert.equal(course.inviteCode, "ABC12345");
    assert.equal(course.inviteCodeActive, true);
    assert.equal(course.enrolledAt, "2026-11-19T00:00:00.000Z");
  });

  it("falls back to is_active and treats null course_code as absent", () => {
    const course = toCourse({ ...row, active: undefined, is_active: false, course_code: null });
    assert.equal(course.active, false);
    assert.equal(course.courseCode, undefined);
  });

  it("maps Wave 1 enriched lecturer & student course aggregates when present", () => {
    const enriched = toCourse({
      ...row,
      lecturer_name: "TS. Nguyễn Văn An",
      enrolled_count: 34,
      materials_count: 5,
      materials_ready: 4,
      total_chunks: 120,
      cases_count: 3,
      published_cases_count: 2,
      completed_cases_count: 1,
      attempts_count: 18,
    });
    assert.equal(enriched.lecturerName, "TS. Nguyễn Văn An");
    assert.equal(enriched.enrolledCount, 34);
    assert.equal(enriched.materialsCount, 5);
    assert.equal(enriched.materialsReady, 4);
    assert.equal(enriched.totalChunks, 120);
    assert.equal(enriched.casesCount, 3);
    assert.equal(enriched.publishedCasesCount, 2);
    assert.equal(enriched.completedCasesCount, 1);
    assert.equal(enriched.attemptsCount, 18);
  });
});
