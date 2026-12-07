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

describe("resolveShellNav — Lecturer (Figma 02.x–04.x, 07.1, 07.8)", () => {
  it("shows the seven lecturer items including Dashboard, AI Studio, and Rubric", () => {
    assert.deepEqual(ids(resolveShellNav("LECTURER", at("/lecturer/courses"))), [
      "dashboard",
      "courses",
      "aiStudio",
      "cases",
      "feedback",
      "statistics",
      "rubric",
    ]);
  });

  it("marks Bảng điều khiển active on /lecturer and /lecturer/dashboard", () => {
    for (const p of ["/lecturer", "/lecturer/dashboard"]) {
      assert.deepEqual(activeIds(resolveShellNav("LECTURER", at(p))), ["dashboard"], p);
    }
  });

  it("marks Khóa học active on course list, course detail and material sources", () => {
    for (const p of ["/lecturer/courses", "/lecturer/courses/cs402/materials", "/lecturer/courses/cs402/materials/m1/rag"]) {
      assert.deepEqual(activeIds(resolveShellNav("LECTURER", at(p))), ["courses"], p);
    }
  });

  it("marks AI Studio, Case Study, Feedback, and Rubric active on their dedicated routes", () => {
    assert.deepEqual(activeIds(resolveShellNav("LECTURER", at("/lecturer/ai-studio"))), ["aiStudio"]);
    for (const p of ["/lecturer/cases", "/lecturer/cases/c1/review"]) {
      assert.deepEqual(activeIds(resolveShellNav("LECTURER", at(p))), ["cases"], p);
    }
    for (const p of ["/lecturer/rubric", "/lecturer/cases/c1/rubric"]) {
      assert.deepEqual(activeIds(resolveShellNav("LECTURER", at(p))), ["rubric"], p);
    }
    for (const p of ["/lecturer/feedback", "/lecturer/cases/c1/feedback"]) {
      assert.deepEqual(activeIds(resolveShellNav("LECTURER", at(p))), ["feedback"], p);
    }
  });

  it("has no active item on the profile (09.1)", () => {
    assert.deepEqual(activeIds(resolveShellNav("LECTURER", at("/lecturer/profile"))), []);
  });
});

describe("resolveShellNav — Student", () => {
  it("main area: Bàn học / Khóa học của tôi / Tham gia lớp học (07.2–07.4)", () => {
    assert.deepEqual(ids(resolveShellNav("STUDENT", at("/student"))), ["desk", "courses", "join"]);
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student"))), ["desk"]);
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/desk"))), ["desk"]);
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/courses"))), ["courses"]);
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/courses", "?join=true"))), ["join"]);
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/profile"))), []);
  });

  it("branching case context: Bàn học escape + Tình huống / Lịch sử lần làm / Journey Review / Phản tư (05.x)", () => {
    const play = resolveShellNav("STUDENT", at("/student/cases/cs301/branching-play"));
    assert.deepEqual(ids(play), ["desk", "case", "history", "journey"]);
    assert.deepEqual(activeIds(play), ["case"]);
    assert.equal(play.items[0].to, "/student");
    assert.equal(play.items[1].to, "/student/cases/cs301/branching-play");
    assert.equal(play.items[2].to, "/student/cases/cs301/history");
    // No attempt in the URL yet → Journey Review cannot be opened.
    assert.equal(play.items[3].to, null);

    const review = resolveShellNav("STUDENT", at("/student/cases/cs301/attempt/a1/review"));
    assert.deepEqual(ids(review), ["desk", "case", "history", "journey", "reflection"]);
    assert.deepEqual(activeIds(review), ["journey"]);
    assert.equal(review.items[3].to, "/student/cases/cs301/attempt/a1/review");
    assert.equal(review.items[4].to, "/student/cases/cs301/attempt/a1/reflect");

    const reflect = resolveShellNav("STUDENT", at("/student/cases/cs301/attempt/a1/reflect"));
    assert.deepEqual(ids(reflect), ["desk", "case", "history", "journey", "reflection"]);
    assert.deepEqual(activeIds(reflect), ["reflection"]);

    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/cases/cs301/challenge/s1"))), ["journey"]);
    assert.deepEqual(activeIds(resolveShellNav("STUDENT", at("/student/cases/cs301/history"))), ["history"]);
  });

  it("review study context: Bàn học escape + Bài làm / Phản hồi (06.x)", () => {
    const work = resolveShellNav("STUDENT", at("/student/cases/mk210/review-study"));
    assert.deepEqual(ids(work), ["desk", "work", "feedback"]);
    assert.deepEqual(activeIds(work), ["work"]);
    assert.equal(work.items[0].to, "/student");
    assert.equal(work.items[2].to, null);

    const feedback = resolveShellNav("STUDENT", at("/student/cases/mk210/review-study/sub-9/feedback"));
    assert.deepEqual(activeIds(feedback), ["feedback"]);
    assert.equal(feedback.items[2].to, "/student/cases/mk210/review-study/sub-9/feedback");
    assert.equal(feedback.items[1].to, "/student/cases/mk210/review-study");

    // 06.2: once submission exists in ShellNavContext, sidebar Feedback item unlocks immediately.
    const submitted = resolveShellNav("STUDENT", at("/student/cases/mk210/review-study"), {
      reviewSubmissionId: "sub-9",
    });
    assert.deepEqual(ids(submitted), ["desk", "work", "feedback"]);
    assert.deepEqual(activeIds(submitted), ["work"]);
    assert.equal(submitted.items[2].to, "/student/cases/mk210/review-study/sub-9/feedback");

    // Dedicated Challenge page in REVIEW_STUDY mode uses Review Study sidebar group.
    const reviewChallenge = resolveShellNav("STUDENT", at("/student/cases/mk210/challenge/ses-1"), {
      challengeLearningMode: "REVIEW_STUDY",
      reviewSubmissionId: "sub-9",
    });
    assert.deepEqual(ids(reviewChallenge), ["desk", "work", "feedback"]);
    assert.deepEqual(activeIds(reviewChallenge), ["work"]);
    assert.equal(reviewChallenge.items[1].to, "/student/cases/mk210/review-study");
    assert.equal(reviewChallenge.items[2].to, "/student/cases/mk210/review-study/sub-9/feedback");

    // Dedicated Challenge page in BRANCHING_STUDY mode uses Branching group and links Journey Review & Reflection when attemptId is known.
    const branchingChallenge = resolveShellNav("STUDENT", at("/student/cases/cs301/challenge/ses-2"), {
      challengeLearningMode: "BRANCHING_STUDY",
      attemptId: "att-7",
    });
    assert.deepEqual(ids(branchingChallenge), ["desk", "case", "history", "journey", "reflection"]);
    assert.deepEqual(activeIds(branchingChallenge), ["journey"]);
    assert.equal(branchingChallenge.items[3].to, "/student/cases/cs301/attempt/att-7/review");
    assert.equal(branchingChallenge.items[4].to, "/student/cases/cs301/attempt/att-7/reflect");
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
    ["/lecturer/dashboard", "", "Tổng quan · Lịch hạn nộp"],
    ["/lecturer/cases", "", "Quản lý Case Study"],
    ["/lecturer/feedback", "", "Hàng đợi Review và phản hồi lập luận"],
    ["/lecturer/statistics", "", "Thống kê luồng học tập"],
    ["/student", "", "Bàn học"],
    ["/student/courses", "", "Khóa học của tôi"],
    ["/student/courses", "?join=true", "Tham gia lớp học"],
    ["/student/cases/c/attempt/a/reflect", "", "Phản tư & đúc kết bài học"],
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
