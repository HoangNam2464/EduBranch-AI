import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Mock localStorage and sessionStorage for Node test environment
const mockLocalMap = new Map<string, string>();
const mockSessionMap = new Map<string, string>();

function makeStorage(map: Map<string, string>) {
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => map.set(key, value),
    removeItem: (key: string) => map.delete(key),
    clear: () => map.clear(),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    get length() {
      return map.size;
    },
  };
}

const fakeLocalStorage = makeStorage(mockLocalMap);
const fakeSessionStorage = makeStorage(mockSessionMap);

(globalThis as any).localStorage = fakeLocalStorage;
(globalThis as any).sessionStorage = fakeSessionStorage;
if (typeof (globalThis as any).window === "undefined") {
  (globalThis as any).window = globalThis;
}
(globalThis as any).window.localStorage = fakeLocalStorage;
(globalThis as any).window.sessionStorage = fakeSessionStorage;

// Dynamic import so authStore initializes after storages and window are available
const { useAuthStore, AUTH_STORAGE_KEY, syncSharedSession } = await import("@/stores/authStore");
import type { User } from "@/types";

describe("authStore (Session State & Remember Me Dual Storage — Spec 021 A7)", () => {
  const dummyLecturer: User = {
    id: "lec-1",
    email: "lecturer@university.edu.vn",
    fullName: "TS. Nguyen Van A",
    role: "LECTURER",
    lecturerVerificationStatus: "VERIFIED",
  };

  const dummyStudent: User = {
    id: "stu-1",
    email: "student@university.edu.vn",
    fullName: "Tran Van Sinh Vien",
    role: "STUDENT",
    studentCode: "22IT001",
  };

  beforeEach(() => {
    useAuthStore.getState().logout();
    mockLocalMap.clear();
    mockSessionMap.clear();
  });

  it("clears shared sessions and drafts on remote logout without affecting newer or tab-only logins", () => {
    const removal = { storageArea: fakeLocalStorage as Storage, key: AUTH_STORAGE_KEY, newValue: null };
    const draft = "edubranch:review-draft:student";
    useAuthStore.getState().login(dummyStudent, "shared");
    fakeSessionStorage.setItem(draft, "draft");
    syncSharedSession(removal);
    assert.equal(useAuthStore.getState().isAuthenticated, true);
    fakeLocalStorage.removeItem(AUTH_STORAGE_KEY);
    syncSharedSession({ ...removal, key: "unrelated" });
    assert.equal(useAuthStore.getState().isAuthenticated, true);
    syncSharedSession(removal);
    assert.equal(useAuthStore.getState().isAuthenticated, false);
    assert.equal(fakeSessionStorage.getItem(draft), null);
    useAuthStore.getState().login(dummyStudent, "private", { rememberMe: false });
    syncSharedSession(removal);
    assert.equal(useAuthStore.getState().isAuthenticated, true);
  });

  it("discards stale tab data without deleting a replacement session", () => {
    useAuthStore.getState().login(dummyStudent, "older");
    const draft = "edubranch:review-draft:student";
    fakeSessionStorage.setItem(draft, "private");
    const replacement = JSON.stringify({ state: { accessToken: "newer" } });
    fakeLocalStorage.setItem(AUTH_STORAGE_KEY, replacement);
    fakeLocalStorage.setItem("edubranch:review-draft:other", "unrelated");
    syncSharedSession({ key: AUTH_STORAGE_KEY, storageArea: fakeLocalStorage as Storage });
    assert.equal(useAuthStore.getState().isAuthenticated, false);
    assert.equal(useAuthStore.getState().accessToken, null);
    assert.equal(useAuthStore.getState().user, null);
    assert.equal(fakeLocalStorage.getItem("edubranch:review-draft:other"), "unrelated");
    assert.equal(fakeLocalStorage.getItem(AUTH_STORAGE_KEY), replacement);
    assert.equal(fakeSessionStorage.getItem(draft), null);
  });

  it("should initialize with unauthenticated empty state", () => {
    const state = useAuthStore.getState();
    assert.equal(state.isAuthenticated, false);
    assert.equal(state.user, null);
    assert.equal(state.accessToken, null);
    assert.equal(state.isLecturer(), false);
    assert.equal(state.isStudent(), false);
  });

  it("should set user, token, and compute isLecturer correctly on login", () => {
    useAuthStore.getState().login(dummyLecturer, "valid-jwt-token");

    const state = useAuthStore.getState();
    assert.equal(state.isAuthenticated, true);
    assert.equal(state.accessToken, "valid-jwt-token");
    assert.deepEqual(state.user, dummyLecturer);
    assert.equal(state.isLecturer(), true);
    assert.equal(state.isStudent(), false);
  });

  it("should set user, token, and compute isStudent correctly for STUDENT", () => {
    useAuthStore.getState().login(dummyStudent, "student-jwt-token");

    const state = useAuthStore.getState();
    assert.equal(state.isAuthenticated, true);
    assert.equal(state.accessToken, "student-jwt-token");
    assert.deepEqual(state.user, dummyStudent);
    assert.equal(state.isLecturer(), false);
    assert.equal(state.isStudent(), true);
  });

  it("persists to localStorage when rememberMe is true (or omitted) and to sessionStorage when rememberMe is false, clearing both on logout", () => {
    useAuthStore.getState().login(dummyLecturer, "short-lived-8h", { rememberMe: false });
    assert.equal(mockSessionMap.has(AUTH_STORAGE_KEY), true, "sessionStorage must hold 8h session");
    assert.equal(mockLocalMap.has(AUTH_STORAGE_KEY), false, "localStorage must be empty when rememberMe=false");

    useAuthStore.getState().login(dummyLecturer, "remembered-30d", { rememberMe: true });
    assert.equal(mockLocalMap.has(AUTH_STORAGE_KEY), true, "localStorage must hold 30d session");
    assert.equal(mockSessionMap.has(AUTH_STORAGE_KEY), false, "sessionStorage must be cleared when rememberMe=true");

    useAuthStore.getState().logout();
    assert.equal(mockLocalMap.has(AUTH_STORAGE_KEY), false);
    assert.equal(mockSessionMap.has(AUTH_STORAGE_KEY), false);
    assert.equal(useAuthStore.getState().isAuthenticated, false);
    assert.equal(useAuthStore.getState().accessToken, null);
  });

  it("should persist session state to localStorage by default for 2-arg login reload recovery", () => {
    useAuthStore.getState().login(dummyLecturer, "persisted-token");

    const persistedRaw = mockLocalMap.get(AUTH_STORAGE_KEY);
    assert.ok(persistedRaw, "edubranch-auth localStorage key should exist");

    const parsed = JSON.parse(persistedRaw);
    assert.equal(parsed.state.accessToken, "persisted-token");
    assert.equal(parsed.state.isAuthenticated, true);
    assert.deepEqual(parsed.state.user, dummyLecturer);
  });

  it("tracks explicitLogout vs preserveReturnLocation and purges edubranch:review-draft:* keys on logout", () => {
    useAuthStore.getState().login(dummyStudent, "student-token");
    assert.equal(useAuthStore.getState().explicitLogout, false);

    mockLocalMap.set("edubranch:review-draft:stu-1:case-1:v1", JSON.stringify({ analysis: "draft" }));
    mockSessionMap.set("edubranch:review-draft:stu-1:case-2:v1", JSON.stringify({ analysis: "draft2" }));

    useAuthStore.getState().logout();
    assert.equal(useAuthStore.getState().explicitLogout, true);
    assert.equal(mockLocalMap.has("edubranch:review-draft:stu-1:case-1:v1"), false);
    assert.equal(mockSessionMap.has("edubranch:review-draft:stu-1:case-2:v1"), false);

    useAuthStore.getState().login(dummyStudent, "student-token-2");
    assert.equal(useAuthStore.getState().explicitLogout, false);

    useAuthStore.getState().logout({ preserveReturnLocation: true });
    assert.equal(useAuthStore.getState().explicitLogout, false);
  });
});
