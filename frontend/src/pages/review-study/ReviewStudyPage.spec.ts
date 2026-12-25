import { describe, it } from "node:test";
import assert from "node:assert/strict";
import vi from "@/locales/vi.json";
import en from "@/locales/en.json";
import { PATHS, buildPath } from "@/routes/paths";
import { mapReviewSubmissionBadge, mapReviewSubmissionNoticeKey } from "./ReviewStudy.helpers";

function getKey(obj: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((acc, part) => (acc as Record<string, unknown>)?.[part], obj);
}

describe("ReviewStudyPage (06.1 / 06.2 — RCV-04)", () => {
  it("maps all three backend submissionStatus states to SubmissionBadge props and APPROVED L10N keys", () => {
    const submitted = mapReviewSubmissionBadge("SUBMITTED");
    assert.deepEqual(submitted, { status: "submitted", labelKey: "g5.reviewStudy.submittedBadge" });

    const reviewed = mapReviewSubmissionBadge("REVIEWED");
    assert.deepEqual(reviewed, { status: "reviewed", labelKey: "g5.feedback.reviewedBadge" });

    const reflected = mapReviewSubmissionBadge("REFLECTED");
    assert.deepEqual(reflected, { status: "reflected", labelKey: "g5.feedback.reflectedBadge" });

    for (const key of [submitted.labelKey, reviewed.labelKey, reflected.labelKey, "g4.queue.actions.viewFeedback"]) {
      assert.equal(typeof getKey(vi, key), "string", `Missing VI key: ${key}`);
      assert.equal(typeof getKey(en, key), "string", `Missing EN key: ${key}`);
    }
  });

  it("maps status banner notice per submissionStatus so REVIEWED/REFLECTED never show awaiting-feedback copy (R04-QG3-M04)", () => {
    const submittedKey = mapReviewSubmissionNoticeKey("SUBMITTED");
    const reviewedKey = mapReviewSubmissionNoticeKey("REVIEWED");
    const reflectedKey = mapReviewSubmissionNoticeKey("REFLECTED");

    assert.equal(submittedKey, "g5.reviewStudy.submittedNotice");
    assert.equal(reviewedKey, "g5.feedback.reflectionDescription");
    assert.equal(reflectedKey, "g5.feedback.reflectionSubmittedNotice");

    for (const key of [submittedKey, reviewedKey, reflectedKey]) {
      assert.equal(typeof getKey(vi, key), "string", `Missing VI notice key: ${key}`);
      assert.equal(typeof getKey(en, key), "string", `Missing EN notice key: ${key}`);
    }

    assert.notEqual(reviewedKey, submittedKey);
    assert.notEqual(reflectedKey, submittedKey);
  });

  it("builds valid 06.3 feedback route when submission exists", () => {
    assert.equal(
      buildPath(PATHS.STUDENT.REVIEW_FEEDBACK, { caseId: "case-1", submissionId: "sub-1" }),
      "/student/cases/case-1/review-study/sub-1/feedback",
    );
  });

  it("builds valid /student/courses/:courseId route and embeds unified #feedback & instant ChallengeDialog in ReviewStudyPage", async () => {
    const { readFileSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");

    assert.equal(
      buildPath(PATHS.STUDENT.COURSE_DETAIL, { courseId: "course-42" }),
      "/student/courses/course-42",
    );

    const reviewSrc = readFileSync(fileURLToPath(new URL("./ReviewStudyPage.tsx", import.meta.url)), "utf8");
    assert.match(reviewSrc, /lg:grid-cols-12/);
    assert.match(reviewSrc, /lg:sticky/);
    assert.match(reviewSrc, /ChallengeDialog/);
    assert.match(reviewSrc, /id="feedback"/);
    assert.doesNotMatch(reviewSrc, /tone="important"/);

    const courseDetailSrc = readFileSync(
      fileURLToPath(new URL("../courses/StudentCourseDetailPage.tsx", import.meta.url)),
      "utf8",
    );
    assert.doesNotMatch(courseDetailSrc, /materialService|teaching_materials|MATERIAL_SOURCES/);
  });
});
