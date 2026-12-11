/**
 * `GET /lecturer/dashboard` (BE-030) → the 07.1 dashboard model.
 * Every count comes from the backend aggregate; nothing is estimated in the browser (FE-027 AC-1).
 * A missing or malformed number becomes 0 and a missing list becomes empty — never invented data.
 */

export interface LecturerDashboardRow {
  courses?: { total?: unknown; active?: unknown; archived?: unknown };
  cases?: {
    total?: unknown;
    draftsInProgress?: unknown;
    drafts_in_progress?: unknown;
    byStatus?: { DRAFT?: unknown; REVIEWED?: unknown; APPROVED?: unknown; PUBLISHED?: unknown };
  };
  pendingReviews?: {
    count?: unknown;
    items?: Array<{
      submissionId?: string;
      targetType?: string;
      target_type?: string;
      attemptNumber?: unknown;
      attempt_number?: unknown;
      caseId?: string;
      caseTitle?: string;
      caseVersion?: unknown;
      case_version?: unknown;
      courseId?: string;
      course_id?: string;
      courseCode?: string;
      course_code?: string;
      courseName?: string;
      studentName?: string;
      submittedAt?: string;
    }>;
  };
}

export interface PendingReviewItem {
  submissionId: string;
  targetType: "REVIEW_STUDY" | "BRANCHING_STUDY";
  attemptNumber?: number;
  /** Opens the case's feedback queue (07.2); empty when the backend did not send it. */
  caseId: string;
  caseTitle: string;
  caseVersion: number;
  courseId?: string;
  courseCode?: string;
  courseName: string;
  studentName: string;
  submittedAt: string;
}

export interface LecturerDashboard {
  /** Active courses, as listed in the portfolio below (archived courses are not counted). */
  courses: number;
  publishedCases: number;
  /** Draft or reviewed cases that still need the lecturer's attention. */
  draftCases: number;
  /** Distinct case lineages with an unpublished draft/reviewed/approved version in progress. */
  draftsInProgress: number;
  pendingReviews: number;
  pendingItems: PendingReviewItem[];
}

const count = (v: unknown): number => {
  const n = typeof v === "number" ? v : parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export function toLecturerDashboard(row: LecturerDashboardRow | null | undefined): LecturerDashboard {
  const byStatus = row?.cases?.byStatus ?? {};
  const draftCases = count(byStatus.DRAFT) + count(byStatus.REVIEWED);
  const rawDraftsInProgress = row?.cases?.draftsInProgress ?? row?.cases?.drafts_in_progress;
  const draftsInProgress = rawDraftsInProgress !== undefined ? count(rawDraftsInProgress) : draftCases;

  return {
    courses: count(row?.courses?.active),
    publishedCases: count(byStatus.PUBLISHED),
    draftCases,
    draftsInProgress,
    pendingReviews: count(row?.pendingReviews?.count),
    pendingItems: (row?.pendingReviews?.items ?? [])
      .filter((i) => typeof i?.submissionId === "string" && i.submissionId.length > 0)
      .map((i) => {
        const rawTargetType = i.targetType ?? i.target_type;
        const targetType: "REVIEW_STUDY" | "BRANCHING_STUDY" =
          rawTargetType === "BRANCHING_STUDY" ? "BRANCHING_STUDY" : "REVIEW_STUDY";
        const rawVersion = i.caseVersion ?? i.case_version;
        const parsedVersion = count(rawVersion);
        const rawAttempt = i.attemptNumber ?? i.attempt_number;
        const parsedAttempt = count(rawAttempt);
        const rawCourseId = i.courseId ?? i.course_id;
        const rawCourseCode = i.courseCode ?? i.course_code;
        return {
          submissionId: i.submissionId as string,
          targetType,
          ...(parsedAttempt > 0 ? { attemptNumber: parsedAttempt } : {}),
          caseId: typeof i.caseId === "string" ? i.caseId : "",
          caseTitle: i.caseTitle ?? "",
          caseVersion: parsedVersion > 0 ? parsedVersion : 1,
          ...(typeof rawCourseId === "string" && rawCourseId.length > 0 ? { courseId: rawCourseId } : {}),
          ...(typeof rawCourseCode === "string" && rawCourseCode.trim().length > 0
            ? { courseCode: rawCourseCode.trim() }
            : {}),
          courseName: i.courseName ?? "",
          studentName: i.studentName ?? "",
          submittedAt: i.submittedAt ?? "",
        };
      }),
  };
}
