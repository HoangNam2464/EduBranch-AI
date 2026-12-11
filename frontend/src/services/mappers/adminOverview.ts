/**
 * EduBranch AI — Admin Overview Mapper (BE-032 / FE-031).
 * Maps backend GET /admin/overview payload to frontend domain model.
 */

export type AttentionAlertType =
  | "pending_lecturer"
  | "indexing_failure"
  | "ai_generation_failure"
  | "login_failure"
  | "locked_account"
  | "general";

export interface AdminAlertStateRow {
  id?: string;
  type?: AttentionAlertType;
  count?: number;
  fingerprint?: string;
  latest_at?: string | null;
  latestAt?: string | null;
  acknowledged_at?: string | null;
  acknowledgedAt?: string | null;
  course_codes?: string[];
  courseCodes?: string[];
}

export interface AdminAlertState {
  id: string;
  type: AttentionAlertType;
  count: number;
  fingerprint: string;
  latestAt: string | null;
  acknowledgedAt: string | null;
  courseCodes: string[];
}

export interface WeeklySignupPoint {
  weekStart: string;
  count: number;
}

export interface AdminCaseBreakdown {
  total: number;
  draft: number;
  reviewed: number;
  approved: number;
  published: number;
  branching: number;
  review: number;
  publishedBranching: number;
  publishedReview: number;
}

export interface AdminMaterialBreakdown {
  total: number;
  completed: number;
  processing: number;
  pending: number;
  failed: number;
  failedCourseCodes: string[];
}

export interface AdminAiBreakdown {
  succeeded: number;
  failedTotal: number;
  timeoutFailures: number;
  upstreamFailures: number;
  avgDurationSeconds: number;
  provider: string | null;
  model: string | null;
}

export interface AttentionAlertRow {
  id?: string;
  message: string;
  type?: AttentionAlertType;
  count?: number;
}

export interface CourseCaseStatRow {
  course_code?: string;
  courseCode?: string;
  course_name?: string;
  courseName?: string;
  published_count?: number;
  publishedCount?: number;
  draft_count?: number;
  draftCount?: number;
  total_count?: number;
  totalCount?: number;
}

export type AdminActivityRange = "7d" | "30d";

export interface AdminActivityPointRow {
  date: string;
  logins?: number;
  learning_completions?: number;
  learningCompletions?: number;
  published_cases?: number;
  publishedCases?: number;
}

export interface AdminActivityPoint {
  date: string;
  logins: number;
  learningCompletions: number;
  publishedCases: number;
}

export interface RecentLogRow {
  id: string;
  description: string;
  meta?: string;
  tone?: "success" | "info" | "warning" | "error";
  occurred_at?: string;
  occurredAt?: string;
}

export interface AdminOverviewRow {
  attention_alerts?: AttentionAlertRow[];
  attentionAlerts?: AttentionAlertRow[];
  alert_states?: AdminAlertStateRow[];
  alertStates?: AdminAlertStateRow[];
  pending_lecturers_count?: number;
  pendingLecturersCount?: number;
  locked_users_count?: number;
  lockedUsersCount?: number;
  total_users?: number;
  totalUsers?: number;
  user_growth_this_month?: number;
  userGrowthThisMonth?: number;
  open_courses?: number;
  openCourses?: number;
  course_growth_this_month?: number;
  courseGrowthThisMonth?: number;
  published_cases?: number;
  publishedCases?: number;
  case_growth_this_month?: number;
  caseGrowthThisMonth?: number;
  ai_case_generations?: number;
  aiCaseGenerations?: number;
  ai_case_failures?: number;
  aiCaseFailures?: number;
  students_count?: number;
  studentsCount?: number;
  lecturers_count?: number;
  lecturersCount?: number;
  admins_count?: number;
  adminsCount?: number;
  student_percent?: number;
  studentPercent?: number;
  lecturer_percent?: number;
  lecturerPercent?: number;
  admin_percent?: number;
  adminPercent?: number;
  weekly_signups?: Array<{ week_start?: string; weekStart?: string; count?: number }>;
  weeklySignups?: Array<{ week_start?: string; weekStart?: string; count?: number }>;
  case_breakdown?: Partial<AdminCaseBreakdown> & { published_branching?: number; published_review?: number };
  caseBreakdown?: Partial<AdminCaseBreakdown> & { published_branching?: number; published_review?: number };
  material_breakdown?: Partial<AdminMaterialBreakdown> & { failed_course_codes?: string[] };
  materialBreakdown?: Partial<AdminMaterialBreakdown> & { failed_course_codes?: string[] };
  ai_breakdown?: Partial<AdminAiBreakdown>;
  aiBreakdown?: Partial<AdminAiBreakdown>;
  cases_by_course?: CourseCaseStatRow[];
  casesByCourse?: CourseCaseStatRow[];
  activity_range?: AdminActivityRange;
  activityRange?: AdminActivityRange;
  activity_series?: AdminActivityPointRow[];
  activitySeries?: AdminActivityPointRow[];
  recent_logs?: RecentLogRow[];
  recentLogs?: RecentLogRow[];
  system_health?: {
    app_server?: "UP" | "DOWN";
    database?: "UP" | "DOWN";
    ai_service?: "UP" | "DOWN";
    indexing?: "UP" | "DOWN";
    indexing_processing_count?: number;
  };
}

export interface AttentionAlert {
  id: string;
  message: string;
  type: AttentionAlertType;
  count?: number;
}

export interface CourseCaseStat {
  courseCode: string;
  courseName: string;
  publishedCount: number;
  draftCount: number;
  totalCount: number;
}

export interface RecentLogItem {
  id: string;
  description: string;
  meta: string;
  tone: "success" | "info" | "warning" | "error";
  occurredAt?: string;
}

export interface AdminOverview {
  attentionAlerts: AttentionAlert[];
  alertStates: AdminAlertState[];
  pendingLecturersCount: number;
  lockedUsersCount: number;
  kpis: {
    totalUsers: number;
    userGrowthThisMonth: number;
    openCourses: number;
    courseGrowthThisMonth: number;
    publishedCases: number;
    caseGrowthThisMonth: number;
    aiCaseGenerations: number;
    aiCaseFailures: number;
  };
  roleBreakdown: {
    studentsCount: number;
    lecturersCount: number;
    adminsCount: number;
    studentPercent: number;
    lecturerPercent: number;
    adminPercent: number;
  };
  weeklySignups: WeeklySignupPoint[];
  caseBreakdown: AdminCaseBreakdown;
  materialBreakdown: AdminMaterialBreakdown;
  aiBreakdown: AdminAiBreakdown;
  activityRange: AdminActivityRange;
  activitySeries: AdminActivityPoint[];
  casesByCourse: CourseCaseStat[];
  recentLogs: RecentLogItem[];
  systemHealth?: {
    appServer: "UP" | "DOWN";
    database: "UP" | "DOWN";
    /** Absent when the API did not report it — shown as "—", never assumed UP (rule F2). */
    aiService?: "UP" | "DOWN";
    indexing?: "UP" | "DOWN";
    indexingProcessingCount: number;
  };
}

export function toAdminOverview(row?: AdminOverviewRow | null): AdminOverview {
  if (!row) {
    return {
      attentionAlerts: [],
      alertStates: [],
      pendingLecturersCount: 0,
      lockedUsersCount: 0,
      kpis: {
        totalUsers: 0,
        userGrowthThisMonth: 0,
        openCourses: 0,
        courseGrowthThisMonth: 0,
        publishedCases: 0,
        caseGrowthThisMonth: 0,
        aiCaseGenerations: 0,
        aiCaseFailures: 0,
      },
      roleBreakdown: {
        studentsCount: 0,
        lecturersCount: 0,
        adminsCount: 0,
        studentPercent: 0,
        lecturerPercent: 0,
        adminPercent: 0,
      },
      weeklySignups: [],
      caseBreakdown: {
        total: 0,
        draft: 0,
        reviewed: 0,
        approved: 0,
        published: 0,
        branching: 0,
        review: 0,
        publishedBranching: 0,
        publishedReview: 0,
      },
      materialBreakdown: { total: 0, completed: 0, processing: 0, pending: 0, failed: 0, failedCourseCodes: [] },
      aiBreakdown: {
        succeeded: 0,
        failedTotal: 0,
        timeoutFailures: 0,
        upstreamFailures: 0,
        avgDurationSeconds: 0,
        provider: null,
        model: null,
      },
      activityRange: "7d",
      activitySeries: [],
      casesByCourse: [],
      recentLogs: [],
    };
  }

  const rawAlerts = row.attentionAlerts ?? row.attention_alerts ?? [];
  const attentionAlerts: AttentionAlert[] = rawAlerts.map((a, i) => ({
    id: a.id ?? `alert-${i}`,
    message: a.message,
    type: a.type ?? "general",
    count: typeof a.count === "number" ? a.count : undefined,
  }));

  const totalUsers = row.totalUsers ?? row.total_users ?? 0;
  const userGrowthThisMonth = row.userGrowthThisMonth ?? row.user_growth_this_month ?? 0;
  const openCourses = row.openCourses ?? row.open_courses ?? 0;
  const courseGrowthThisMonth = row.courseGrowthThisMonth ?? row.course_growth_this_month ?? 0;
  const publishedCases = row.publishedCases ?? row.published_cases ?? 0;
  const caseGrowthThisMonth = row.caseGrowthThisMonth ?? row.case_growth_this_month ?? 0;
  const aiCaseGenerations = row.aiCaseGenerations ?? row.ai_case_generations ?? 0;
  const aiCaseFailures = row.aiCaseFailures ?? row.ai_case_failures ?? 0;

  const studentsCount = row.studentsCount ?? row.students_count ?? 0;
  const lecturersCount = row.lecturersCount ?? row.lecturers_count ?? 0;
  const adminsCount = row.adminsCount ?? row.admins_count ?? 0;

  const totalSum = studentsCount + lecturersCount + adminsCount || totalUsers || 1;
  const studentPercent =
    row.studentPercent ?? row.student_percent ?? Math.round((studentsCount / totalSum) * 100);
  const lecturerPercent =
    row.lecturerPercent ?? row.lecturer_percent ?? Math.round((lecturersCount / totalSum) * 100);
  const adminPercent =
    row.adminPercent ?? row.admin_percent ?? Math.max(0, 100 - studentPercent - lecturerPercent);

  const rawSeries = row.activitySeries ?? row.activity_series ?? [];
  const activityRange: AdminActivityRange =
    (row.activityRange ?? row.activity_range) === "30d" ? "30d" : "7d";
  const activitySeries: AdminActivityPoint[] = rawSeries.map((pt) => ({
    date: String(pt.date),
    logins: Number(pt.logins ?? 0),
    learningCompletions: Number(pt.learningCompletions ?? pt.learning_completions ?? 0),
    publishedCases: Number(pt.publishedCases ?? pt.published_cases ?? 0),
  }));

  const rawCourses = row.casesByCourse ?? row.cases_by_course ?? [];
  const casesByCourse: CourseCaseStat[] = rawCourses.map((c) => {
    const pub = c.publishedCount ?? c.published_count ?? 0;
    const dft = c.draftCount ?? c.draft_count ?? 0;
    return {
      courseCode: c.courseCode ?? c.course_code ?? "",
      courseName: c.courseName ?? c.course_name ?? "",
      publishedCount: pub,
      draftCount: dft,
      totalCount: c.totalCount ?? c.total_count ?? pub + dft,
    };
  });

  const rawLogs = row.recentLogs ?? row.recent_logs ?? [];
  const recentLogs: RecentLogItem[] = rawLogs.map((log, i) => ({
    id: log.id ?? `log-${i}`,
    description: log.description,
    meta: log.meta ?? "",
    tone: log.tone ?? "info",
    occurredAt: log.occurredAt ?? log.occurred_at,
  }));

  let systemHealth: AdminOverview["systemHealth"];
  if (row.system_health) {
    systemHealth = {
      appServer: row.system_health.app_server ?? "UP",
      database: row.system_health.database ?? "UP",
      aiService: row.system_health.ai_service,
      indexing: row.system_health.indexing,
      indexingProcessingCount: row.system_health.indexing_processing_count ?? 0,
    };
  }

  const pendingAlertCount = attentionAlerts.find((a) => a.type === "pending_lecturer")?.count;
  const pendingLecturersCount = Number(
    row.pendingLecturersCount ?? row.pending_lecturers_count ?? pendingAlertCount ?? 0,
  );
  const lockedAlertCount = attentionAlerts.find((a) => a.type === "locked_account")?.count;
  const lockedUsersCount = Number(
    row.lockedUsersCount ?? row.locked_users_count ?? lockedAlertCount ?? 0,
  );

  const rawAlertStates = row.alertStates ?? row.alert_states ?? [];
  const alertStates: AdminAlertState[] =
    rawAlertStates.length > 0
      ? rawAlertStates.map((s, idx) => ({
          id: s.id ?? s.type ?? `alert-state-${idx}`,
          type: s.type ?? "general",
          count: Number(s.count ?? 0),
          fingerprint: s.fingerprint ?? `${s.type ?? "general"}:${s.count ?? 0}`,
          latestAt: s.latestAt ?? s.latest_at ?? null,
          acknowledgedAt: s.acknowledgedAt ?? s.acknowledged_at ?? null,
          courseCodes: Array.isArray(s.courseCodes ?? s.course_codes)
            ? ((s.courseCodes ?? s.course_codes) as string[]).map(String).filter(Boolean)
            : [],
        }))
      : attentionAlerts
          .filter((a) => (a.count ?? 0) > 0)
          .map((a) => ({
            id: a.id,
            type: a.type,
            count: a.count ?? 0,
            fingerprint: `${a.id}:${a.count ?? 0}`,
            latestAt: null,
            acknowledgedAt: null,
            courseCodes: [],
          }));

  const rawWeekly = row.weeklySignups ?? row.weekly_signups ?? [];
  const weeklySignups: WeeklySignupPoint[] = rawWeekly.map((w) => ({
    weekStart: String(w.weekStart ?? w.week_start ?? ""),
    count: Number(w.count ?? 0),
  }));

  const rawCb = row.caseBreakdown ?? row.case_breakdown;
  const caseBreakdown: AdminCaseBreakdown = {
    total: Number(rawCb?.total ?? publishedCases),
    draft: Number(rawCb?.draft ?? 0),
    reviewed: Number(rawCb?.reviewed ?? 0),
    approved: Number(rawCb?.approved ?? 0),
    published: Number(rawCb?.published ?? publishedCases),
    branching: Number(rawCb?.branching ?? 0),
    review: Number(rawCb?.review ?? 0),
    publishedBranching: Number(rawCb?.publishedBranching ?? rawCb?.published_branching ?? 0),
    publishedReview: Number(rawCb?.publishedReview ?? rawCb?.published_review ?? 0),
  };

  const rawMb = row.materialBreakdown ?? row.material_breakdown;
  const rawFailedCodes = rawMb?.failedCourseCodes ?? rawMb?.failed_course_codes;
  const failedFromAlert = attentionAlerts.find((a) => a.type === "indexing_failure")?.count ?? 0;
  const materialBreakdown: AdminMaterialBreakdown = {
    total: Number(rawMb?.total ?? 0),
    completed: Number(rawMb?.completed ?? 0),
    processing: Number(rawMb?.processing ?? systemHealth?.indexingProcessingCount ?? 0),
    pending: Number(rawMb?.pending ?? 0),
    failed: Number(rawMb?.failed ?? failedFromAlert),
    failedCourseCodes: Array.isArray(rawFailedCodes)
      ? rawFailedCodes.map(String).filter(Boolean)
      : [],
  };

  const rawAb = row.aiBreakdown ?? row.ai_breakdown;
  const aiBreakdown: AdminAiBreakdown = {
    succeeded: Number(rawAb?.succeeded ?? aiCaseGenerations),
    failedTotal: Number(rawAb?.failedTotal ?? aiCaseFailures),
    timeoutFailures: Number(rawAb?.timeoutFailures ?? 0),
    upstreamFailures: Number(
      rawAb?.upstreamFailures ?? Math.max(0, aiCaseFailures - Number(rawAb?.timeoutFailures ?? 0)),
    ),
    avgDurationSeconds: Number(rawAb?.avgDurationSeconds ?? 0),
    provider: rawAb?.provider ?? null,
    model: rawAb?.model ?? null,
  };

  return {
    attentionAlerts,
    alertStates,
    pendingLecturersCount,
    lockedUsersCount,
    kpis: {
      totalUsers,
      userGrowthThisMonth,
      openCourses,
      courseGrowthThisMonth,
      publishedCases,
      caseGrowthThisMonth,
      aiCaseGenerations,
      aiCaseFailures,
    },
    roleBreakdown: {
      studentsCount,
      lecturersCount,
      adminsCount,
      studentPercent,
      lecturerPercent,
      adminPercent,
    },
    weeklySignups,
    caseBreakdown,
    materialBreakdown,
    aiBreakdown,
    activityRange,
    activitySeries,
    casesByCourse,
    recentLogs,
    systemHealth,
  };
}
