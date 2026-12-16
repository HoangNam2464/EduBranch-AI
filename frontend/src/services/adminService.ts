import apiClient from "@/services/apiClient";
import {
  toAdminOverview,
  type AdminActivityRange,
  type AdminAlertState,
  type AdminAlertStateRow,
  type AdminOverview,
  type AdminOverviewRow,
} from "@/services/mappers/adminOverview";

export const ADMIN_ALERTS_UPDATED_EVENT = "edubranch:admin-alerts-updated";

type Envelope<T> = { status?: string; success?: boolean; data: T };

function extractData<T>(res: { data: any }): T {
  if (res.data && typeof res.data === "object" && "data" in res.data) {
    return res.data.data;
  }
  return res.data;
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  role: "STUDENT" | "LECTURER" | "ADMIN";
  coursesInfo?: string;
  attemptCount?: number;
  status: "ACTIVE" | "LOCKED";
  studentCode?: string | null;
  department?: string | null;
  lecturerVerificationStatus?: "NOT_APPLICABLE" | "PENDING" | "VERIFIED" | "REJECTED";
  lecturerVerifiedAt?: string | null;
}

export interface AdminUsersResponse {
  users: AdminUserItem[];
  metrics: {
    totalUsers: number;
    lecturers: number;
    students: number;
    lockedUsers: number;
    pendingLecturers?: number;
  };
  pendingLecturers?: number;
  total: number;
  page: number;
  size: number;
}

export interface AdminCourseItem {
  id: string;
  name: string;
  courseCode: string | null;
  lecturerName: string;
  status: "ACTIVE" | "ARCHIVED";
  materialsCount: number;
  materialsReady: number;
  casesCount: number;
  studentsCount?: number;
  errorCount?: number;
  description?: string;
  attemptsCount?: number;
  createdAt?: string;
}

export interface AdminCaseItem {
  id: string;
  caseGroupId?: string;
  version?: number;
  versionsCount?: number;
  hasDraftVersion?: boolean;
  title: string;
  courseId: string;
  courseName: string;
  courseCode?: string;
  lecturerName?: string;
  learningMode: "BRANCHING_STUDY" | "REVIEW_STUDY";
  status: "DRAFT" | "REVIEWED" | "APPROVED" | "PUBLISHED";
  isAiDraft?: boolean;
  nodesCount?: number;
  updatedAt: string;
}

export interface AdminCaseAnalytics {
  totalCases: number;
  byStatus: {
    draft: number;
    reviewed: number;
    approved: number;
    published: number;
  };
  byMode: {
    branching: number;
    review: number;
  };
  recentUpdates: Array<{
    id: string;
    caseGroupId?: string;
    version?: number;
    versionsCount?: number;
    hasDraftVersion?: boolean;
    title: string;
    updatedAt: string;
    learningMode: "BRANCHING_STUDY" | "REVIEW_STUDY";
  }>;
}

export interface AdminAiGenerationLog {
  id: string;
  caseTitle: string;
  courseCode: string;
  lecturerName: string;
  createdAt: string;
  durationSeconds: number;
  decisionsCount?: number;
  materialsCitedCount?: number;
  status: "COMPLETED" | "TIMEOUT" | "FAILED";
  learningMode?: string;
  note?: string;
}

export interface AdminAiIndexingLog {
  id: string;
  filename: string;
  courseCode: string;
  status: "COMPLETED" | "PENDING" | "PROCESSING" | "FAILED";
  progressPercent?: number;
  chunksCount?: number;
  errorMessage?: string;
}

export interface AdminAiServiceData {
  metrics: {
    totalGenerated: number;
    failedTotal?: number;
    timeoutCount?: number;
    avgDurationSeconds: number;
    readyMaterials: number;
  };
  config: {
    provider: string;
    model: string;
    lastUpdated: string;
    status: "ACTIVE" | "DEGRADED" | "DOWN";
  };
  recentGenerations: AdminAiGenerationLog[];
  indexingStatuses: AdminAiIndexingLog[];
}

export interface AdminSystemLogItem {
  id: string;
  code: string;
  actorName: string;
  actorEmail: string;
  timestamp: string;
  eventTitle: string;
  eventMeta?: string;
  status: "SUCCESS" | "WARNING" | "ERROR";
  details?: string;
}

export const ADMIN_LOG_TIME_RANGES = ["today", "24h", "7d", "30d", "all"] as const;
export type AdminLogTimeRange = (typeof ADMIN_LOG_TIME_RANGES)[number];

export type AdminLogOrder = "newest" | "oldest";

export const ADMIN_LOG_EVENT_GROUPS = {
  login: ["LOGIN_SUCCEEDED", "LOGIN_FAILED"],
  aiGen: ["CASE_GENERATED", "CASE_GENERATION_FAILED"],
  material: ["MATERIAL_UPLOADED"],
  course: ["COURSE_ARCHIVED", "COURSE_RESTORED"],
} as const satisfies Record<string, readonly string[]>;
export type AdminLogEventGroup = keyof typeof ADMIN_LOG_EVENT_GROUPS;

export interface AdminLogsResponse {
  logs: AdminSystemLogItem[];
  metrics: {
    eventsToday: number;
    loginCount: number;
    aiGenerationsCount: number;
    errorsCount: number;
  };
  total: number;
  page: number;
  size: number;
}

export interface AdminSystemSettings {
  platformName: string;
  operatorUnit: string;
  loginNotice: string;
  supportEmail: string;
  limits: {
    fileFormats: string;
    maxFileSize: string;
    registration: string;
    version: string;
    timezone: string;
  };
  aiPolicyNote: string;
}

export const adminService = {
  async getOverview(range?: AdminActivityRange): Promise<AdminOverview> {
    const res = range
      ? await apiClient.get<Envelope<AdminOverviewRow>>("/admin/overview", { params: { range } })
      : await apiClient.get<Envelope<AdminOverviewRow>>("/admin/overview");
    return toAdminOverview(res.data.data);
  },

  async getUsers(params?: {
    search?: string;
    role?: string;
    status?: string;
    verificationStatus?: "PENDING" | "VERIFIED" | "REJECTED" | "NOT_APPLICABLE";
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<AdminUsersResponse> {
    const res = await apiClient.get<Envelope<AdminUsersResponse>>("/admin/users", { params });
    return extractData<AdminUsersResponse>(res);
  },

  async verifyLecturer(
    userId: string,
    status: "VERIFIED" | "REJECTED",
    note?: string,
  ): Promise<{
    id: string;
    lecturerVerificationStatus: "VERIFIED" | "REJECTED";
    lecturerVerifiedAt: string;
  }> {
    const res = await apiClient.patch<
      Envelope<{
        id: string;
        lecturerVerificationStatus: "VERIFIED" | "REJECTED";
        lecturerVerifiedAt: string;
      }>
    >(`/admin/users/${userId}/lecturer-verification`, {
      status,
      ...(note ? { note } : {}),
    });
    return extractData(res);
  },

  async toggleUserLock(userId: string, isLocked: boolean): Promise<{ success: boolean; status: "ACTIVE" | "LOCKED" }> {
    const res = await apiClient.patch<Envelope<{ status: "ACTIVE" | "LOCKED" }>>(`/admin/users/${userId}/status`, {
      status: isLocked ? "LOCKED" : "ACTIVE",
    });
    const data = extractData<{ status: "ACTIVE" | "LOCKED" }>(res);
    return { success: true, status: data.status };
  },

  async getCourses(params?: {
    search?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<{ courses: AdminCourseItem[]; total: number }> {
    const res = await apiClient.get<Envelope<{ courses: AdminCourseItem[]; total: number }>>("/admin/courses", { params });
    return extractData<{ courses: AdminCourseItem[]; total: number }>(res);
  },

  async archiveCourse(courseId: string): Promise<{
    id: string;
    name: string;
    courseCode: string | null;
    status: "ARCHIVED";
    active: boolean;
    is_active: boolean;
  }> {
    const res = await apiClient.patch<
      Envelope<{
        id: string;
        name: string;
        courseCode: string | null;
        status: "ARCHIVED";
        active: boolean;
        is_active: boolean;
      }>
    >(`/admin/courses/${courseId}/archive`);
    return extractData(res);
  },

  async restoreCourse(courseId: string): Promise<{
    id: string;
    name: string;
    courseCode: string | null;
    status: "ACTIVE";
    active: boolean;
    is_active: boolean;
  }> {
    const res = await apiClient.patch<
      Envelope<{
        id: string;
        name: string;
        courseCode: string | null;
        status: "ACTIVE";
        active: boolean;
        is_active: boolean;
      }>
    >(`/admin/courses/${courseId}/restore`);
    return extractData(res);
  },

  async getCases(params?: {
    search?: string;
    status?: string;
    courseId?: string;
    page?: number;
    size?: number;
  }): Promise<{ cases: AdminCaseItem[]; analytics: AdminCaseAnalytics; total: number }> {
    const res = await apiClient.get<Envelope<{ cases: AdminCaseItem[]; analytics: AdminCaseAnalytics; total: number }>>("/admin/cases", { params });
    return extractData<{ cases: AdminCaseItem[]; analytics: AdminCaseAnalytics; total: number }>(res);
  },

  async getAiServiceData(): Promise<AdminAiServiceData> {
    const res = await apiClient.get<Envelope<AdminAiServiceData>>("/admin/ai-service");
    return extractData<AdminAiServiceData>(res);
  },

  async getSystemLogs(params?: {
    search?: string;
    eventTypes?: readonly string[];
    outcome?: "SUCCESS" | "WARNING" | "ERROR";
    timeRange?: AdminLogTimeRange;
    order?: AdminLogOrder;
    page?: number;
    size?: number;
  }): Promise<AdminLogsResponse> {
    const { eventTypes, outcome, ...rest } = params ?? {};
    const withOutcome = outcome ? { ...rest, outcome } : rest;
    const query = eventTypes?.length ? { ...withOutcome, eventType: eventTypes.join(",") } : withOutcome;
    const res = await apiClient.get<Envelope<AdminLogsResponse>>("/admin/logs", { params: query });
    return extractData<AdminLogsResponse>(res);
  },

  async getSystemSettings(): Promise<AdminSystemSettings> {
    const res = await apiClient.get<Envelope<AdminSystemSettings>>("/admin/settings");
    return extractData<AdminSystemSettings>(res);
  },

  async updateSystemSettings(settings: Partial<AdminSystemSettings>): Promise<AdminSystemSettings> {
    const res = await apiClient.put<Envelope<AdminSystemSettings>>("/admin/settings", settings);
    return extractData<AdminSystemSettings>(res);
  },

  async acknowledgeAlerts(payload: {
    alertIds?: string[];
    reset?: boolean;
  }): Promise<{ alertStates: AdminAlertState[] }> {
    const res = await apiClient.post<Envelope<{ alertStates?: AdminAlertStateRow[] }>>(
      "/admin/alerts/acknowledge",
      payload,
    );
    const raw = extractData<{ alertStates?: AdminAlertStateRow[] }>(res);
    const mapped = toAdminOverview({ alertStates: raw.alertStates ?? [] });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(ADMIN_ALERTS_UPDATED_EVENT, { detail: mapped.alertStates }));
    }
    return { alertStates: mapped.alertStates };
  },
};
