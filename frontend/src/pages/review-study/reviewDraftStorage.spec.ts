import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

const mockLocalMap = new Map<string, string>();
const mockSessionMap = new Map<string, string>();

function makeStorage(map: Map<string, string>): Storage {
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => {
      map.clear();
    },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    get length() {
      return map.size;
    },
  };
}

const fakeLocalStorage = makeStorage(mockLocalMap);
const fakeSessionStorage = makeStorage(mockSessionMap);

(globalThis as Record<string, unknown>).localStorage = fakeLocalStorage;
(globalThis as Record<string, unknown>).sessionStorage = fakeSessionStorage;
if (typeof (globalThis as Record<string, unknown>).window === "undefined") {
  (globalThis as Record<string, unknown>).window = globalThis;
}
((globalThis as Record<string, unknown>).window as Record<string, unknown>).localStorage = fakeLocalStorage;
((globalThis as Record<string, unknown>).window as Record<string, unknown>).sessionStorage = fakeSessionStorage;

const { useAuthStore } = await import("@/stores/authStore");
const {
  buildReviewDraftStorageKey,
  readReviewDraft,
  writeReviewDraft,
  removeReviewDraft,
  purgeAllReviewDrafts,
} = await import("./reviewDraftStorage");

describe("reviewDraftStorage (Review Study Essay Draft Isolation & Logout Hygiene)", () => {
  beforeEach(() => {
    mockLocalMap.clear();
    mockSessionMap.clear();
    useAuthStore.getState().logout();
  });

  it("isolates storage keys strictly by userId, caseId, and version", () => {
    assert.equal(
      buildReviewDraftStorageKey("stu-1", "case-99", 2),
      "edubranch:review-draft:stu-1:case-99:v2",
    );
    assert.equal(
      buildReviewDraftStorageKey("stu-1", "case-99", null),
      "edubranch:review-draft:stu-1:case-99:v1",
    );

    writeReviewDraft("stu-1", "case-99", 1, {
      analysis: "Student 1 v1 analysis",
      solution: "Student 1 v1 solution",
      reasoning: "Student 1 v1 reasoning",
    });
    writeReviewDraft("stu-2", "case-99", 1, {
      analysis: "Student 2 v1 analysis",
      solution: "",
      reasoning: "",
    });
    writeReviewDraft("stu-1", "case-99", 2, {
      analysis: "Student 1 v2 analysis",
      solution: "",
      reasoning: "",
    });

    assert.equal(readReviewDraft("stu-1", "case-99", 1)?.analysis, "Student 1 v1 analysis");
    assert.equal(readReviewDraft("stu-2", "case-99", 1)?.analysis, "Student 2 v1 analysis");
    assert.equal(readReviewDraft("stu-1", "case-99", 2)?.analysis, "Student 1 v2 analysis");
  });

  it("stores only { analysis, solution, reasoning, updatedAt } with zero tokens, emails, or secrets", () => {
    writeReviewDraft("stu-1", "case-10", 1, {
      analysis: "Phân tích vấn đề",
      solution: "Giải pháp đề xuất",
      reasoning: "Lập luận bảo vệ",
      updatedAt: "2026-12-09T04:00:00.000Z",
    });
    const raw = mockLocalMap.get("edubranch:review-draft:stu-1:case-10:v1");
    assert.ok(raw);
    const parsed = JSON.parse(raw);
    assert.deepEqual(Object.keys(parsed).sort(), ["analysis", "reasoning", "solution", "updatedAt"]);
  });

  it("deletes key when cleared or submitted and purges all review drafts on logout()", () => {
    writeReviewDraft("stu-1", "case-a", 1, {
      analysis: "Draft A",
      solution: "",
      reasoning: "",
    });
    writeReviewDraft(
      "stu-1",
      "case-b",
      3,
      {
        analysis: "Draft B in session",
        solution: "",
        reasoning: "",
      },
      fakeSessionStorage,
    );
    fakeLocalStorage.setItem("unrelated-ui-pref", "keep-me");

    removeReviewDraft("stu-1", "case-a", 1);
    assert.equal(readReviewDraft("stu-1", "case-a", 1), null);
    assert.equal(readReviewDraft("stu-1", "case-b", 3)?.analysis, "Draft B in session");

    writeReviewDraft("stu-1", "case-c", 1, {
      analysis: "Draft C",
      solution: "",
      reasoning: "",
    });
    useAuthStore.getState().logout();

    assert.equal(readReviewDraft("stu-1", "case-b", 3), null);
    assert.equal(readReviewDraft("stu-1", "case-c", 1), null);
    assert.equal(fakeLocalStorage.getItem("unrelated-ui-pref"), "keep-me");

    purgeAllReviewDrafts([fakeLocalStorage, fakeSessionStorage]);
    assert.equal(fakeLocalStorage.getItem("unrelated-ui-pref"), "keep-me");
  });
});
