import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { caseService } from "@/services/caseService";
import { courseService } from "@/services/courseService";
import { branchingAttemptService } from "@/services/branchingAttemptService";
import { errorCode, loadStudentCase, loadAttempt, loadCaseAttempts } from "./useStudentCase";
import type { CaseDetail, Course, AttemptDetail } from "@/types";

const original = {
  case: caseService.getCaseById,
  course: courseService.getCourseById,
  attempt: branchingAttemptService.getAttempt,
  attempts: branchingAttemptService.getAttemptsByCase,
};
const caseData: CaseDetail = {
  id: "case-id", courseId: "course-id", title: "Published fixture", status: "PUBLISHED",
  learningMode: "BRANCHING_STUDY", nodes: [], createdAt: "2026-11-30T00:00:00Z", updatedAt: "2026-11-30T00:00:00Z",
};
const course = { id: "course-id", name: "Course", courseCode: "QA" } as Course;
const httpError = (status: number) => Object.assign(new Error(`HTTP ${status}`), { isAxiosError: true, response: { status } });
afterEach(() => {
  caseService.getCaseById = original.case;
  courseService.getCourseById = original.course;
  branchingAttemptService.getAttempt = original.attempt;
  branchingAttemptService.getAttemptsByCase = original.attempts;
});

describe("approved direct PUBLISHED link: course metadata is optional only for its own403", () => {
  it("preserves enrolled course metadata and requests the authorized case first", async () => {
    const requests: string[] = [];
    caseService.getCaseById = async id => { requests.push(id); return caseData; };
    courseService.getCourseById = async id => { requests.push(id); return course; };
    assert.deepEqual(await loadStudentCase("case-id"), { caseData, course });
    assert.deepEqual(requests, ["case-id", "course-id"]);
  });
  it("opens an authorized case with unavailable metadata after course403", async () => {
    caseService.getCaseById = async () => caseData;
    courseService.getCourseById = async () => { throw httpError(403); };
    const result = await loadStudentCase("case-id");
    assert.equal(result.caseData, caseData);
    assert.equal(result.course, undefined);
  });
  for (const status of [401, 403, 404, 500]) {
    it(`propagates case${status} without requesting metadata`, async () => {
      const failure = httpError(status);
      let metadataRequests = 0;
      caseService.getCaseById = async () => { throw failure; };
      courseService.getCourseById = async () => { metadataRequests++; return course; };
      await assert.rejects(loadStudentCase("case-id"), error => error === failure);
      assert.equal(metadataRequests, 0);
    });
  }
  for (const failure of [httpError(401), httpError(404), httpError(500), new Error("network unavailable")]) {
    it(`propagates course failure: ${failure.message}`, async () => {
      caseService.getCaseById = async () => caseData;
      courseService.getCourseById = async () => { throw failure; };
      await assert.rejects(loadStudentCase("case-id"), error => error === failure);
    });
  }
  it("retains authorized attempt identity without course metadata", async () => {
    const attempt = { id: "attempt-id", caseId: caseData.id } as AttemptDetail;
    caseService.getCaseById = async () => caseData;
    courseService.getCourseById = async () => { throw httpError(403); };
    branchingAttemptService.getAttempt = async id => { assert.equal(id, "attempt-id"); return attempt; };
    assert.deepEqual(await loadAttempt("case-id", "attempt-id"), { caseData, course: undefined, attempt });
  });
  it("rejects a link that combines an owned attempt with a different case", async () => {
    caseService.getCaseById = async () => caseData;
    courseService.getCourseById = async () => course;
    branchingAttemptService.getAttempt = async () => ({ id: "attempt-id", caseId: "different-case" }) as AttemptDetail;
    await assert.rejects(loadAttempt("case-id", "attempt-id"), error => errorCode(error) === 404);
  });
  it("does not suppress attempt authorization failure when course metadata is unavailable", async () => {
    const denied = httpError(403);
    caseService.getCaseById = async () => caseData;
    courseService.getCourseById = async () => { throw httpError(403); };
    branchingAttemptService.getAttempt = async () => { throw denied; };
    await assert.rejects(loadAttempt("case-id", "foreign-attempt"), error => error === denied);
  });
  it("loads actual attempt history without inventing a course or attempts", async () => {
    caseService.getCaseById = async () => caseData;
    courseService.getCourseById = async () => { throw httpError(403); };
    branchingAttemptService.getAttemptsByCase = async () => [];
    assert.deepEqual(await loadCaseAttempts("case-id"), { caseData, course: undefined, attempts: [], details: {} });
  });
  it("UI-DC-01: skips GET /courses/:courseId entirely when PUBLISHED caseData already carries courseName", async () => {
    let courseCalls = 0;
    const enrichedCase: CaseDetail = {
      ...caseData,
      courseName: "Quản trị Chiến lược",
      courseCode: "BUS-301",
    };
    caseService.getCaseById = async () => enrichedCase;
    courseService.getCourseById = async () => {
      courseCalls += 1;
      throw httpError(403);
    };
    const res = await loadStudentCase("case-id");
    assert.equal(courseCalls, 0);
    assert.equal(res.course?.name, "Quản trị Chiến lược");
    assert.equal(res.course?.courseCode, "BUS-301");
  });
});
