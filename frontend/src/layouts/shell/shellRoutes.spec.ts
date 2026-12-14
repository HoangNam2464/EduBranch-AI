import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { initialsOf, resolveShellNav, resolveTitleKey } from "@/layouts/shell/shellRoutes";
import vi from "@/locales/vi.json";

const at = (pathname: string, search = "") => ({ pathname, search });
const activeIds = (nav: ReturnType<typeof resolveShellNav>) => nav.items.filter((i) => i.active).map((i) => i.id);
const ids = (nav: ReturnType<typeof resolveShellNav>) => nav.items.map((i) => i.id);

/** Reads a dotted key from the Vietnamese locale (fails the test if missing). */
function viText(key: string): string {
  const value = key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], vi);
  assert.equal(typeof value, "string", `missing locale key ${key}`);
  return value as string;
}

describe("resolveShellNav — Lecturer (Course-Centric IA)", () => {
  it("shows strictly the four primary lecturer sidebar items", () => {
    assert.deepEqual(ids(resolveShellNav("LECTURER", at("/lecturer/courses"))), [
      "dashboard",
      "courses",
      "cases",
      "feedback",
    ]);
  });

  it("marks Dashboard active on /lecturer and /lecturer/dashboard", () => {
    for (const p of ["/lecturer", "/lecturer/dashboard"]) {
      assert.deepEqual(activeIds(resolveShellNav("LECTURER", at(p))), ["dashboard"], p);
    }
  });

  it("marks Khóa học active on course list, course workspace, materials, cases, and material sources", () => {
    for (const p of [
      "/lecturer/courses",
      "/lecturer/courses/cs402",
      "/lecturer/courses/cs402/materials",
      "/lecturer/courses/cs402/cases",
      "/lecturer/courses/cs402/materials/m1/rag",
    ]) {
      assert.deepEqual(activeIds(resolveShellNav("LECTURER", at(p))), ["courses"], p);
    }
  });

  it("marks Case Study active on global cases, case review, AI Studio, and Rubric routes, and Feedback on feedback routes", () => {
    for (const p of [
      "/lecturer/cases",
      "/lecturer/cases/c1/review",
      "/lecturer/ai-studio",
      "/lecturer/rubric",
      "/lecturer/cases/c1/rubric",
    ]) {
      assert.deepEqual(activeIds(resolveShellNav("LECTURER", at(p))), ["cases"], p);
    }
    for (const p of ["/lecturer/feedback", "/lecturer/cases/c1/feedback"]) {
      assert.deepEqual(activeIds(resolveShellNav("LECTURER", at(p))), ["feedback"], p);
    }
  });

  it("has no active item on the profile (09.1)", () => {
    assert.deepEqual(activeIds(resolveShellNav("LECTURER", at("/lecturer/profile"))), []);
  });
});

describe("resolveShellNav — Student (Consistent 2-Item Global IA)", () => {
  it("keeps strictly 2 consistent items (Bàn học · Khóa học của tôi) across main, course detail, and case workspaces", () => {
    for (const loc of [
      at("/student"),
      at("/student/desk"),
      at("/student/courses"),
      at("/student/courses", "?join=true"),
      at("/student/courses/cs402"),
      at("/student/cases/cs301/branching-play"),
      at("/student/cases/cs301/attempt/a1/review"),
      at("/student/cases/cs301/attempt/a1/reflect"),
      at("/student/cases/cs301/history"),
      at("/student/cases/mk210/review-study"),
      at("/student/cases/mk210/review-study/sub-9/feedback"),
      at("/student/cases/cs301/challenge/s1"),
      at("/student/profile"),
      at("/student/settings"),
    ]) {
      const nav = resolveShellNav("STUDENT", loc);
      assert.deepEqual(ids(nav), ["desk", "courses"], `${loc.pathname}${loc.search}`);
      assert.equal(nav.items[0].to, "/student");
      assert.equal(nav.items[1].to, "/student/courses");
    }
  });

  it("highlights Bàn học on /student and /student/desk", () => {
    for (const p of ["/student", "/student/desk"]) {
      assert.deepEqual(activeIds(resolveShellNav("STUDENT", at(p))), ["desk"], p);
    }
  });

  it("highlights Khóa học của tôi across /student/courses*, ?join=true modal, and all /student/cases/* workspaces", () => {
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/courses"))), ["courses"]);
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/courses", "?join=true"))), ["courses"]);
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/courses/cs402"))), ["courses"]);

    for (const p of [
      "/student/cases/cs301/branching-play",
      "/student/cases/cs301/attempt/a1/review",
      "/student/cases/cs301/attempt/a1/reflect",
      "/student/cases/cs301/history",
      "/student/cases/mk210/review-study",
      "/student/cases/mk210/review-study/sub-9/feedback",
      "/student/cases/cs301/challenge/s1",
    ]) {
      assert.deepEqual(activeIds(resolveShellNav("STUDENT", at(p))), ["courses"], p);
    }
  });

  it("has no active item on /student/profile and /student/settings", () => {
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/profile"))), []);
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/settings"))), []);
  });
});

describe("resolveShellNav — Admin (10.x)", () => {
  it("shows the eight admin items and highlights the current one", () => {
    assert.deepEqual(ids(resolveShellNav("ADMIN", at("/admin"))), [
      "dashboard", "users", "courses", "cases", "rubric", "logs", "aiService", "settings",
    ]);
    assert.deepEqual(activeIds(resolveShellNav("ADMIN", at("/admin"))), ["dashboard"]);
    assert.deepEqual(activeIds(resolveShellNav("ADMIN", at("/admin/ai-service"))), ["aiService"]);
    assert.deepEqual(activeIds(resolveShellNav("ADMIN", at("/admin/profile"))), []);
  });

  it("always has exactly one or zero active item for every role path", () => {
    for (const p of ["/admin/users", "/admin/logs", "/admin/settings", "/admin/rubric", "/admin/research", "/admin/rubric/c1"]) {
      assert.equal(activeIds(resolveShellNav("ADMIN", at(p))).length, 1, p);
    }
    assert.deepEqual(activeIds(resolveShellNav("ADMIN", at("/admin/rubric/c1"))), ["rubric"]);
    assert.deepEqual(activeIds(resolveShellNav("ADMIN", at("/admin/research"))), ["rubric"]);
  });
});

describe("resolveTitleKey — header titles match Figma", () => {
  const cases: Array<[string, string, string]> = [
    ["/lecturer/courses", "", "Quản lý khóa học"],
    ["/lecturer/courses/cs402", "", "Chi tiết khóa học"],
    ["/lecturer/dashboard", "", "Dashboard"],
    ["/lecturer/cases", "", "Quản lý Case Study"],
    ["/lecturer/feedback", "", "Hàng đợi Review và phản hồi lập luận"],
    ["/lecturer/statistics", "", "Thống kê luồng học tập"],
    ["/student", "", "Bàn học"],
    ["/student/courses", "", "Khóa học của tôi"],
    ["/student/courses/cs402", "", "Chi tiết khóa học"],
    ["/student/courses", "?join=true", "Khóa học của tôi"],
    ["/student/cases/c/attempt/a/reflect", "", "Phản tư & đúc kết"],
    ["/admin/dashboard", "", "Bảng điều khiển"],
    ["/admin/courses", "", "Khóa học toàn hệ thống"],
    ["/admin/cases", "", "Case Study toàn hệ thống"],
    ["/admin/rubric", "", "Nghiên cứu & Rubric"],
    ["/admin/rubric/c1", "", "Nghiên cứu & Rubric"],
  ];
  for (const [pathname, search, expected] of cases) {
    it(`${pathname}${search} → ${expected}`, () => {
      const key = resolveTitleKey({ pathname, search });
      assert.ok(key, "no title key");
      assert.equal(viText(key!), expected);
    });
  }

  it("returns null for unknown paths", () => {
    assert.equal(resolveTitleKey({ pathname: "/nowhere", search: "" }), null);
  });
});

describe("initialsOf", () => {
  it("uses the first and last word and skips academic titles", () => {
    assert.equal(initialsOf("TS. Nguyễn Văn An"), "NA");
    assert.equal(initialsOf("ThS. Trần Thu Hà"), "TH");
    assert.equal(initialsOf("Lê Minh Khôi"), "LK");
    assert.equal(initialsOf("Khôi"), "K");
    assert.equal(initialsOf(""), "");
    assert.equal(initialsOf(undefined), "");
  });
});
