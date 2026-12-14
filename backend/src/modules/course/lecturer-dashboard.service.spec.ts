import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { LecturerDashboardService } from "./lecturer-dashboard.service";

describe("LecturerDashboardService — Phase 4 Wave 1 (PX-A)", () => {
  it("deduplicates logical case families via DISTINCT ON (case_group_id), exposes draftsInProgress, and unifies pendingReviews across REVIEW_STUDY and BRANCHING_STUDY", async () => {
    const db = {
      query: jest
        .fn()
        .mockResolvedValueOnce({ rows: [{ total: "2", active: "2", archived: "0" }] })
        .mockResolvedValueOnce({
          rows: [
            {
              total: "2",
              draft: "1",
              reviewed: "0",
              approved: "0",
              published: "1",
              branching: "1",
              review: "1",
              drafts_in_progress: "2",
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ count: "2" }] })
        .mockResolvedValueOnce({
          rows: [
            {
              submission_id: "att-1",
              target_type: "BRANCHING_STUDY",
              submitted_at: "2026-12-07T08:00:00.000Z",
              case_id: "case-b-v2",
              case_title: "Supply Chain Crisis",
              case_version: 2,
              course_id: "course-1",
              course_name: "Operations Management",
              student_name: "Nguyen Van A",
            },
            {
              submission_id: "sub-1",
              target_type: "REVIEW_STUDY",
              submitted_at: "2026-12-07T09:00:00.000Z",
              case_id: "case-r-v1",
              case_title: "Liquidity Analysis",
              case_version: 1,
              course_id: "course-1",
              course_name: "Operations Management",
              student_name: "Tran Thi B",
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ count: "1" }] })
        .mockResolvedValueOnce({
          rows: [
            {
              attempt_id: "att-1",
              attempt_number: 1,
              completed_at: "2026-12-07T08:00:00.000Z",
              case_id: "case-b-v2",
              case_title: "Supply Chain Crisis",
              course_id: "course-1",
              course_name: "Operations Management",
              student_name: "Nguyen Van A",
              has_feedback: false,
            },
          ],
        }),
    };

    const service = new LecturerDashboardService(db as any);
    const res = await service.getDashboard("lect-1");

    const casesSql = db.query.mock.calls[1][0] as string;
    expect(casesSql).toContain("DISTINCT ON (case_group_id)");
    expect(casesSql).toContain("(status = 'PUBLISHED') DESC, version DESC");
    expect(casesSql).toContain("AS drafts_in_progress");

    const pendingCountSql = db.query.mock.calls[2][0] as string;
    expect(pendingCountSql).toContain("FROM review_study_submissions s");
    expect(pendingCountSql).toContain("FROM branching_attempts ba");
    expect(pendingCountSql).toContain("NOT EXISTS (SELECT 1 FROM lecturer_feedback");

    expect(res.cases).toEqual({
      total: 2,
      draftsInProgress: 2,
      byStatus: { DRAFT: 1, REVIEWED: 0, APPROVED: 0, PUBLISHED: 1 },
      byMode: { BRANCHING_STUDY: 1, REVIEW_STUDY: 1 },
    });

    expect(res.pendingReviews).toEqual({
      count: 2,
      items: [
        {
          submissionId: "att-1",
          targetType: "BRANCHING_STUDY",
          caseId: "case-b-v2",
          caseTitle: "Supply Chain Crisis",
          caseVersion: 2,
          courseId: "course-1",
          courseName: "Operations Management",
          studentName: "Nguyen Van A",
          submittedAt: "2026-12-07T08:00:00.000Z",
        },
        {
          submissionId: "sub-1",
          targetType: "REVIEW_STUDY",
          caseId: "case-r-v1",
          caseTitle: "Liquidity Analysis",
          caseVersion: 1,
          courseId: "course-1",
          courseName: "Operations Management",
          studentName: "Tran Thi B",
          submittedAt: "2026-12-07T09:00:00.000Z",
        },
      ],
    });
  });

  it("enforces course ownership (404 when missing, 403 when owned by another lecturer)", async () => {
    const db = {
      query: jest
        .fn()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ lecturer_id: "other-lect" }] }),
    };
    const service = new LecturerDashboardService(db as any);

    await expect(service.getDashboard("lect-1", "missing-course")).rejects.toThrow(NotFoundException);
    await expect(service.getDashboard("lect-1", "foreign-course")).rejects.toThrow(ForbiddenException);
  });
});
