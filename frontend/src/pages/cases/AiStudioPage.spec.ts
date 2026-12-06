import assert from "node:assert/strict";
import { describe, it } from "node:test";
import "../../services/caseService.spec";
import {
  canAdvanceStudioStep,
  isMaterialReady,
  resolveGenerationErrorKey,
} from "./aiStudioValidation";
import {
  buildStudioGenerateRequest,
  canCreateManualReviewCase,
  createStudioIdempotencyKey,
  MANUAL_TITLE_MAX,
  resolveManualCreateErrorKey,
} from "./AiStudioPage";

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

  it("maps POST /cases/generate HTTP status codes and Spec 020 error codes to localized error keys", () => {
    assert.equal(resolveGenerationErrorKey(422), "g3.generation.failedInsufficientContext");
    assert.equal(
      resolveGenerationErrorKey(422, "EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED"),
      "g3.generation.failedEmbeddingMismatch",
    );
    assert.equal(resolveGenerationErrorKey(409), "g3.generation.failedMaterialNotReady");
    assert.equal(
      resolveGenerationErrorKey(409, "GENERATION_ALREADY_IN_PROGRESS"),
      "g3.generation.failedAlreadyInProgress",
    );
    assert.equal(
      resolveGenerationErrorKey(409, "IDEMPOTENCY_PARAMETER_MISMATCH"),
      "g3.generation.failedIdempotencyConflict",
    );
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

describe("AiStudioPage Option B (AI REVIEW_STUDY) & idempotencyKey (Spec 020 C7, T1)", () => {
  it("generates 8..128 char idempotency keys and builds REVIEW_STUDY vs BRANCHING_STUDY payloads", () => {
    const k1 = createStudioIdempotencyKey();
    const k2 = createStudioIdempotencyKey();
    assert.notEqual(k1, k2);
    assert.ok(k1.startsWith("studio-"));
    assert.ok(k1.length >= 8 && k1.length <= 128);

    const reviewReq = buildStudioGenerateRequest({
      courseId: "course-fin",
      mode: "REVIEW",
      materialIds: ["mat-1", "mat-2"],
      topic: "  Khủng hoảng thanh khoản  ",
      idempotencyKey: k1,
    });
    assert.deepEqual(reviewReq, {
      courseId: "course-fin",
      learningMode: "REVIEW_STUDY",
      materialIds: ["mat-1", "mat-2"],
      topicHint: "Khủng hoảng thanh khoản",
      idempotencyKey: k1,
    });

    const branchingReq = buildStudioGenerateRequest({
      courseId: "course-fin",
      mode: "BRANCHING",
      materialIds: ["mat-1"],
      topic: "Quản trị rủi ro",
      idempotencyKey: k2,
    });
    assert.equal(branchingReq.learningMode, "BRANCHING_STUDY");
    assert.equal(branchingReq.idempotencyKey, k2);
  });

  it("unlocks OptionCard B in AiStudioPage.tsx without disabled attribute", async () => {
    const { readFileSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");
    const src = readFileSync(fileURLToPath(new URL("./AiStudioPage.tsx", import.meta.url)), "utf8");
    assert.ok(src.includes('selected={mode === "REVIEW"}'), "OptionCard B must bind selected={mode === 'REVIEW'}");
    assert.ok(src.includes('setMode("REVIEW")'), "OptionCard B must allow selecting REVIEW mode");
    assert.ok(!src.includes('optionKey="B" selected={false} disabled'), "OptionCard B must no longer be locked/disabled");
  });
});

describe("AiStudioPage Manual REVIEW_STUDY mode (D-07 A, RCV-04)", () => {
  it("requires selected course and trimmed non-empty title <= 500 chars", () => {
    assert.equal(canCreateManualReviewCase({ hasCourse: false, title: "Valid" }), false);
    assert.equal(canCreateManualReviewCase({ hasCourse: true, title: "   " }), false);
    assert.equal(canCreateManualReviewCase({ hasCourse: true, title: "a".repeat(MANUAL_TITLE_MAX + 1) }), false);
    assert.equal(canCreateManualReviewCase({ hasCourse: true, title: "Valid Title", creating: true }), false);
    assert.equal(canCreateManualReviewCase({ hasCourse: true, title: "  Phân tích thanh khoản  " }), true);
  });

  it("maps manual createCase HTTP errors to strictly localized caseReview.errors.* keys", () => {
    const mkAxiosErr = (status?: number) => ({
      isAxiosError: true,
      response: status !== undefined ? { status } : undefined,
    });
    assert.equal(resolveManualCreateErrorKey(mkAxiosErr(400)), "caseReview.errors.invalid");
    assert.equal(resolveManualCreateErrorKey(mkAxiosErr(403)), "caseReview.errors.forbidden");
    assert.equal(resolveManualCreateErrorKey(mkAxiosErr(404)), "caseReview.errors.notFound");
    assert.equal(resolveManualCreateErrorKey(mkAxiosErr(409)), "caseReview.errors.conflict");
    assert.equal(resolveManualCreateErrorKey(mkAxiosErr(500)), "caseReview.errors.generic");
    assert.equal(resolveManualCreateErrorKey(mkAxiosErr(undefined)), "caseReview.errors.network");
    assert.equal(resolveManualCreateErrorKey(new Error("non-axios")), "caseReview.errors.generic");
  });
});
