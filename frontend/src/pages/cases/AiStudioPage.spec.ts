import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canAdvanceStudioStep,
  isMaterialReady,
  resolveGenerationErrorKey,
} from "./aiStudioValidation";

describe("aiStudioValidation (DEC-01 A source grounding)", () => {
  it("marks only COMPLETED materials with chunkCount > 0 as ready", () => {
    assert.equal(isMaterialReady({ processingStatus: "COMPLETED", chunkCount: 4 }), true);
    assert.equal(isMaterialReady({ processingStatus: "COMPLETED", chunkCount: 0 }), false);
    assert.equal(isMaterialReady({ processingStatus: "COMPLETED", chunkCount: undefined }), false);
    assert.equal(isMaterialReady({ processingStatus: "PROCESSING", chunkCount: 5 }), false);
    assert.equal(isMaterialReady({ processingStatus: "PENDING", chunkCount: 2 }), false);
    assert.equal(isMaterialReady({ processingStatus: "FAILED", chunkCount: 0 }), false);
  });

  it("allows step 1 advance only when a course is selected", () => {
    assert.equal(
      canAdvanceStudioStep({
        step: 1,
        hasCourse: false,
        topic: "",
        selectedMaterialIds: [],
        readyMaterialIds: [],
      }),
      false,
    );
    assert.equal(
      canAdvanceStudioStep({
        step: 1,
        hasCourse: true,
        topic: "",
        selectedMaterialIds: [],
        readyMaterialIds: [],
      }),
      true,
    );
  });

  it("blocks step 2 and step 3 without both a non-blank topic and >= 1 ready selected material", () => {
    assert.equal(
      canAdvanceStudioStep({
        step: 2,
        hasCourse: true,
        topic: "Khủng hoảng chuỗi cung ứng",
        selectedMaterialIds: [],
        readyMaterialIds: ["mat-1"],
      }),
      false,
    );
    assert.equal(
      canAdvanceStudioStep({
        step: 2,
        hasCourse: true,
        topic: "   ",
        selectedMaterialIds: ["mat-1"],
        readyMaterialIds: ["mat-1"],
      }),
      false,
    );
    assert.equal(
      canAdvanceStudioStep({
        step: 2,
        hasCourse: true,
        topic: "Khủng hoảng chuỗi cung ứng",
        selectedMaterialIds: ["mat-1"],
        readyMaterialIds: ["mat-1"],
      }),
      true,
    );
    assert.equal(
      canAdvanceStudioStep({
        step: 3,
        hasCourse: true,
        topic: "Khủng hoảng chuỗi cung ứng",
        selectedMaterialIds: ["mat-1"],
        readyMaterialIds: ["mat-1"],
      }),
      true,
    );
  });

  it("rejects stale selected IDs that are no longer in readyMaterialIds", () => {
    assert.equal(
      canAdvanceStudioStep({
        step: 2,
        hasCourse: true,
        topic: "Quản trị rủi ro",
        selectedMaterialIds: ["stale-mat"],
        readyMaterialIds: ["ready-mat"],
      }),
      false,
    );
    assert.equal(
      canAdvanceStudioStep({
        step: 3,
        hasCourse: true,
        topic: "Quản trị rủi ro",
        selectedMaterialIds: ["stale-mat"],
        readyMaterialIds: [],
      }),
      false,
    );
  });

  it("maps POST /cases/generate HTTP status codes to localized error keys", () => {
    assert.equal(resolveGenerationErrorKey(422), "g3.generation.failedInsufficientContext");
    assert.equal(resolveGenerationErrorKey(409), "g3.generation.failedMaterialNotReady");
    assert.equal(resolveGenerationErrorKey(400), "g3.generation.failedInvalidRequest");
    assert.equal(resolveGenerationErrorKey(504), "g3.generation.failedTimeout");
    assert.equal(resolveGenerationErrorKey(502), "g3.generation.failedDescription");
    assert.equal(resolveGenerationErrorKey(503), "g3.generation.failedDescription");
    assert.equal(resolveGenerationErrorKey(500), "g3.generation.failedDescription");
    assert.equal(resolveGenerationErrorKey(403), "g3.generation.failedDescription");
    assert.equal(resolveGenerationErrorKey(404), "g3.generation.failedDescription");
    assert.equal(resolveGenerationErrorKey(0), "g3.generation.failedDescription");
  });
});
