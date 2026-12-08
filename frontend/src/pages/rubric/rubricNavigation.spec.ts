import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { rubricBackPath, rubricCasePath, rubricCasesPath } from "./rubricNavigation.ts";

const CASE = "fa000000-0000-4000-8000-0000000000fa";

describe("rubric navigation (FE-029 D3c, Figma 10.8 header)", () => {
  it("breadcrumb 'Case Study' points to the role's case list", () => {
    assert.equal(rubricCasesPath("ADMIN"), "/admin/cases");
    assert.equal(rubricCasesPath("LECTURER"), "/lecturer/cases");
  });

  it("rubric of a case stays inside the role's area", () => {
    assert.equal(rubricCasePath("ADMIN", CASE), `/admin/rubric/${CASE}`);
    assert.equal(rubricCasePath("LECTURER", CASE), `/lecturer/cases/${CASE}/rubric`);
  });

  it("back returns to where the rubric was opened from", () => {
    assert.equal(rubricBackPath("ADMIN", CASE), "/admin/cases");
    assert.equal(rubricBackPath("LECTURER", CASE), `/lecturer/cases/${CASE}/review`);
  });

  it("back avoids a dead end when the case is forbidden or missing", () => {
    assert.equal(rubricBackPath("LECTURER", CASE, 403), "/lecturer/cases");
    assert.equal(rubricBackPath("LECTURER", CASE, 404), "/lecturer/cases");
    assert.equal(rubricBackPath("LECTURER", CASE, 500), `/lecturer/cases/${CASE}/review`);
    assert.equal(rubricBackPath("ADMIN", CASE, 404), "/admin/cases");
  });

  it("never sends an admin into lecturer routes", () => {
    for (const p of [rubricCasesPath("ADMIN"), rubricCasePath("ADMIN", CASE), rubricBackPath("ADMIN", CASE)]) {
      assert.ok(p.startsWith("/admin/"), p);
    }
  });

  it("sorts inline rubric picker options with PUBLISHED & highest version first and builds CSV export params", async () => {
    const {
      buildRubricExportParams,
      formatRubricPickerOptionLabel,
      sortRubricPickerOptions,
    } = await import("./rubricNavigation.ts");

    const sorted = sortRubricPickerOptions([
      { id: "d-1", caseGroupId: "grp-multi", title: "Draft Case", courseCode: "CS101", version: 3, status: "DRAFT" },
      { id: "p-1", caseGroupId: "grp-single", title: "Single Case", courseCode: "CS101", version: 1, status: "PUBLISHED" },
      { id: "p-2", caseGroupId: "grp-multi", title: "Multi Case", courseCode: "CS101", version: 2, status: "PUBLISHED" },
    ]);
    assert.deepEqual(
      sorted.map((o) => o.id),
      ["p-2", "p-1", "d-1"],
    );
    assert.equal(formatRubricPickerOptionLabel(sorted[0], "Bản 2"), "CS101 · Multi Case (Bản 2)");
    assert.equal(formatRubricPickerOptionLabel(sorted[1], "Bản 1"), "CS101 · Single Case");
    assert.deepEqual(buildRubricExportParams("rubrics", undefined), { dataset: "rubrics" });
    assert.deepEqual(buildRubricExportParams("activity", CASE), { dataset: "activity", caseId: CASE });
  });
});
