import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { GenerateCaseRequest } from "@/types";
import "../../services/caseService.spec";
import {
  canAdvanceStudioStep,
  isMaterialReady,
  restoreStudioRequest,
  studioSourceSignature,
  resolveGenerationErrorKey,
} from "./aiStudioValidation";
import { buildStudioGenerateRequest, canCreateManualReviewCase, createStudioIdempotencyKey, MANUAL_TITLE_MAX, resolveManualCreateErrorKey } from "./AiStudio.helpers";

describe("aiStudioValidation (DEC-01 A source grounding)", () => {
  it("matches reordered retry sources without mutating the selection", () => {
    const selected = ["b", "a"];
    assert.equal(studioSourceSignature(selected), studioSourceSignature(["a", "b"]));
    assert.notEqual(studioSourceSignature(selected), studioSourceSignature(["a", "c"]));
    assert.deepEqual(selected, ["b", "a"]);
  });

  it("restores only the failed course configuration", () => {
    const request: GenerateCaseRequest = {
      courseId: "db", topicHint: "SQLSTATE", learningMode: "REVIEW_STUDY", materialIds: ["pdf"], idempotencyKey: "key",
    };
    assert.equal(restoreStudioRequest("db", request), request);
    assert.equal(restoreStudioRequest("other", request), undefined);
    assert.equal(restoreStudioRequest("db"), undefined);
  });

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
    assert.equal(resolveGenerationErrorKey(422, "INVALID_GENERATED_STRUCTURE"), "caseReview.errors.generic");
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
    assert.equal(resolveGenerationErrorKey(502), "caseReview.errors.generic");
    assert.equal(resolveGenerationErrorKey(503), "caseReview.errors.generic");
    assert.equal(resolveGenerationErrorKey(500), "caseReview.errors.generic");
    assert.equal(resolveGenerationErrorKey(403), "caseReview.errors.generic");
    assert.equal(resolveGenerationErrorKey(404), "caseReview.errors.generic");
    assert.equal(resolveGenerationErrorKey(0), "caseReview.errors.generic");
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
    assert.equal(branchingReq.numNodes, 10);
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

import { countCaseStatuses } from "./caseUi";
import { filterCaseFamiliesByTab } from "./Cases.helpers";
import { groupCaseFamilies } from "./caseUi";
import type { Case } from "@/types";

describe("CasesPage family grouping & versioning deduplication (Wave 2B / 03.1)", () => {
  const mkCase = (overrides: Partial<Case> & Pick<Case, "id" | "status">): Case => ({
    courseId: "course-1",
    title: "Khủng hoảng thanh khoản",
    learningMode: "BRANCHING_STUDY",
    createdAt: "2026-11-10T08:00:00Z",
    updatedAt: "2026-11-10T08:00:00Z",
    ...overrides,
  });

  it("counts each family once in analytics while retaining the separate reviewed tab", () => {
    const families = groupCaseFamilies([
      mkCase({ id: "v1", caseGroupId: "g", version: 1, status: "PUBLISHED" }),
      mkCase({ id: "v2", caseGroupId: "g", version: 2, status: "REVIEWED" }),
      mkCase({ id: "draft", status: "DRAFT" }),
    ]);
    const counts = countCaseStatuses(families.map((family) => family.primary));
    assert.deepEqual(counts, { DRAFT: 1, REVIEWED: 0, APPROVED: 0, PUBLISHED: 1 });
    assert.equal(filterCaseFamiliesByTab(families, "REVIEWED")[0].displayCase.id, "v2");
  });

  it("collapses v1..v6 of the same caseGroupId into 1 family with highest PUBLISHED primary and latestDraft", () => {
    const versions: Case[] = [
      mkCase({ id: "c-v1", caseGroupId: "grp-1", version: 1, status: "PUBLISHED" }),
      mkCase({ id: "c-v2", caseGroupId: "grp-1", version: 2, status: "PUBLISHED" }),
      mkCase({ id: "c-v3", caseGroupId: "grp-1", version: 3, status: "PUBLISHED" }),
      mkCase({ id: "c-v4", caseGroupId: "grp-1", version: 4, status: "PUBLISHED" }),
      mkCase({ id: "c-v5", caseGroupId: "grp-1", version: 5, status: "PUBLISHED" }),
      mkCase({ id: "c-v6", caseGroupId: "grp-1", version: 6, status: "DRAFT" }),
      mkCase({ id: "c-approved", caseGroupId: "grp-2", version: 1, status: "APPROVED" }),
    ];

    const families = groupCaseFamilies(versions);
    assert.equal(families.length, 2);

    const grp1 = families.find((f) => f.groupId === "grp-1")!;
    assert.equal(grp1.primary.id, "c-v5");
    assert.equal(grp1.latestDraft?.id, "c-v6");
    assert.equal(grp1.versionsCount, 6);
    assert.deepEqual(
      grp1.allVersions.map((v) => v.version),
      [6, 5, 4, 3, 2, 1],
    );

    const allTab = filterCaseFamiliesByTab(families, "ALL");
    assert.equal(allTab.length, 2);
    assert.equal(allTab.find((r) => r.family.groupId === "grp-1")?.displayCase.id, "c-v6");

    const pubTab = filterCaseFamiliesByTab(families, "PUBLISHED");
    assert.equal(pubTab.length, 1);
    assert.equal(pubTab[0].displayCase.id, "c-v5");

    const draftTab = filterCaseFamiliesByTab(families, "DRAFT");
    assert.equal(draftTab.length, 1);
    assert.equal(draftTab[0].displayCase.id, "c-v6");

    const approvedTab = filterCaseFamiliesByTab(families, "APPROVED");
    assert.equal(approvedTab.length, 1);
    assert.equal(approvedTab[0].displayCase.id, "c-approved");
  });
});

describe("GenerationDialog truthful in-progress state (zero timer-simulated completed stages)", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  await import("@/lib/i18n");
  const { GenerationDialog } = await import("@/pages/cases/components/GenerationDialog");

  it("renders a single active processing status with live timer and mode context without fake completed checkmarks", () => {
    const branchingHtml = renderToStaticMarkup(
      createElement(GenerationDialog, {
        open: true,
        materialCount: 2,
        learningMode: "BRANCHING_STUDY",
        topicHint: "Đàm phán nguồn cung kép bán dẫn",
      }),
    );
    assert.match(branchingHtml, /role="alertdialog"/);
    assert.match(branchingHtml, /role="timer"/);
    assert.match(branchingHtml, /role="status"/);
    assert.match(branchingHtml, /Chọn cách xử lý/);
    assert.match(branchingHtml, /Đàm phán nguồn cung kép bán dẫn/);
    assert.doesNotMatch(branchingHtml, /aria-current="step"/);
    assert.doesNotMatch(branchingHtml, /bg-success-bg/);

    const reviewHtml = renderToStaticMarkup(
      createElement(GenerationDialog, {
        open: true,
        materialCount: 1,
        learningMode: "REVIEW_STUDY",
        topicHint: "Đánh giá nghĩa vụ thông báo rò rỉ dữ liệu",
      }),
    );
    assert.match(reviewHtml, /Viết bài phân tích/);
    assert.doesNotMatch(reviewHtml, /mạch nhánh quyết định/);
    assert.doesNotMatch(reviewHtml, /bg-success-bg/);

    const closedHtml = renderToStaticMarkup(
      createElement(GenerationDialog, { open: false, materialCount: 1 }),
    );
    assert.equal(closedHtml, "");
  });

  it("resolves all GenerationDialog and CasesPage failure-banner locale keys in both VI and EN", async () => {
    const i18nMod = await import("@/lib/i18n");
    const i18n = i18nMod.default;
    const keys = [
      "g2.common.retry",
      "g3.studio.title",
      "g3.studio.aiDraftNote",
      "g3.generation.title",
      "g3.generation.description",
      "g3.generation.running",
      "g3.generation.failedTitle",
      "g3.generation.close",
      "g3.generation.failedDescription",
      "g3.generation.failedTimeout",
      "g3.generation.failedInsufficientContext",
    ];
    for (const lng of ["vi", "en"]) {
      const fixedT = i18n.getFixedT(lng);
      for (const key of keys) {
        const val = fixedT(key);
        assert.ok(typeof val === "string" && val.length > 0 && val !== key, `Missing ${lng} translation for ${key}`);
      }
    }
  });

  it("preserves existing idempotencyKey on timeout or network failure retries and rotates only on parameter mismatch", async () => {
    const { resolveRetryGenerateRequest } = await import("@/pages/cases/Cases.helpers");
    const baseReq: GenerateCaseRequest = {
      courseId: "course-bus302",
      learningMode: "BRANCHING_STUDY",
      materialIds: ["mat-1"],
      topicHint: "Đứt gãy chuỗi cung ứng",
      idempotencyKey: "studio-original-key-12345",
    };

    const timeoutRetry = resolveRetryGenerateRequest(baseReq, undefined);
    assert.equal(timeoutRetry.idempotencyKey, "studio-original-key-12345");

    const inProgressRetry = resolveRetryGenerateRequest(baseReq, "GENERATION_ALREADY_IN_PROGRESS");
    assert.equal(inProgressRetry.idempotencyKey, "studio-original-key-12345");

    const mismatchRetry = resolveRetryGenerateRequest(baseReq, "IDEMPOTENCY_PARAMETER_MISMATCH");
    assert.notEqual(mismatchRetry.idempotencyKey, "studio-original-key-12345");
    assert.ok(mismatchRetry.idempotencyKey!.startsWith("studio-"));

    const missingKeyRetry = resolveRetryGenerateRequest({ ...baseReq, idempotencyKey: undefined });
    assert.ok(missingKeyRetry.idempotencyKey!.startsWith("studio-"));
  });
});
