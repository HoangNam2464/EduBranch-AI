/**
 * EduBranch AI — Shared TypeScript Types
 *
 * All types mirror the Backend Gateway API response structures.
 */

// ============================================================================
// Auth & User
// ============================================================================
export type Role = "LECTURER" | "STUDENT" | "ADMIN";

export type LecturerVerificationStatus =
  | "NOT_APPLICABLE"
  | "PENDING"
  | "VERIFIED"
  | "REJECTED";

export type OAuthProvider = "google" | "microsoft";
export type OAuthProviderCode = "GOOGLE" | "MICROSOFT";

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  avatarUrl?: string;
  studentCode?: string | null;
  department?: string | null;
  lecturerVerificationStatus?: LecturerVerificationStatus;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  role: Role;
  studentCode?: string;
  department?: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface OAuthAuthorizeResponse {
  provider: OAuthProviderCode;
  authorizationUrl: string;
  state: string;
  redirectUri: string;
}

export type OAuthExchangeResponse =
  | ({ outcome: "AUTHENTICATED" } & AuthResponse)
  | {
      outcome: "ONBOARDING_REQUIRED";
      onboardingToken: string;
      provider: OAuthProviderCode;
      roleHint?: "STUDENT" | "LECTURER";
      profile: {
        email: string;
        fullName: string;
      };
    }
  | {
      outcome: "LINK_VERIFICATION_REQUIRED";
      linkTicket: string;
      maskedEmail: string;
      provider: OAuthProviderCode;
      hasPassword: boolean;
      methods: Array<"PASSWORD" | "EMAIL">;
    };

export interface OAuthCompleteOnboardingRequest {
  onboardingToken: string;
  role: "STUDENT" | "LECTURER";
  fullName: string;
  studentCode?: string;
  department?: string;
  rememberMe?: boolean;
}

/**
 * Canonical 29-item University Faculty/Department catalog.
 * Values are language-neutral keys (`computerScience`, `law`, `other`, etc.);
 * UI screens always render `t("g1.register.faculties." + key)` so switching VI/EN
 * translates stored department codes cleanly without hardcoded Vietnamese strings.
 */
export const OTHER_FACULTY_KEY = "other" as const;

export const FACULTY_CATALOG = [
  { category: "engineering", key: "computerScience", legacyVi: "Khoa Công nghệ Thông tin & Khoa học Máy tính" },
  { category: "engineering", key: "softwareSecurity", legacyVi: "Khoa Kỹ thuật Phần mềm & An toàn Thông tin" },
  { category: "engineering", key: "electronics", legacyVi: "Khoa Điện - Điện tử & Viễn thông" },
  { category: "engineering", key: "mechanical", legacyVi: "Khoa Cơ khí, Ô tô & Tự động hóa" },
  { category: "engineering", key: "construction", legacyVi: "Khoa Xây dựng & Kỹ thuật Công trình" },
  { category: "engineering", key: "architecture", legacyVi: "Khoa Kiến trúc, Mỹ thuật & Thiết kế Số" },
  { category: "business", key: "management", legacyVi: "Khoa Quản trị Kinh doanh" },
  { category: "business", key: "economics", legacyVi: "Khoa Kinh tế & Thương mại Quốc tế" },
  { category: "business", key: "finance", legacyVi: "Khoa Tài chính - Ngân hàng" },
  { category: "business", key: "accounting", legacyVi: "Khoa Kế toán & Kiểm toán" },
  { category: "business", key: "marketing", legacyVi: "Khoa Marketing & Truyền thông số" },
  { category: "business", key: "logistics", legacyVi: "Khoa Logistics & Quản lý Chuỗi Cung ứng" },
  { category: "law", key: "law", legacyVi: "Khoa Luật (Kinh tế, Dân sự & Quốc tế)" },
  { category: "law", key: "publicPolicy", legacyVi: "Khoa Quản trị Công & Chính sách Công" },
  { category: "health", key: "medicine", legacyVi: "Khoa Y (Y Đa khoa, Răng Hàm Mặt)" },
  { category: "health", key: "pharmacy", legacyVi: "Khoa Dược" },
  { category: "health", key: "nursing", legacyVi: "Khoa Điều dưỡng & Kỹ thuật Y học" },
  { category: "health", key: "publicHealth", legacyVi: "Khoa Y tế Công cộng & Quản trị Bệnh viện" },
  { category: "humanities", key: "languages", legacyVi: "Khoa Ngoại ngữ & Ngôn ngữ học Ứng dụng" },
  { category: "humanities", key: "tourism", legacyVi: "Khoa Du lịch, Khách sạn & Nhà hàng" },
  { category: "humanities", key: "communications", legacyVi: "Khoa Báo chí, Truyền thông & Quan hệ Công chúng" },
  { category: "humanities", key: "socialScience", legacyVi: "Khoa Khoa học Xã hội & Nhân văn (Tâm lý, Xã hội)" },
  { category: "education", key: "basicScience", legacyVi: "Khoa Khoa học Cơ bản & Ứng dụng (Toán, Lý, Hóa, Sinh)" },
  { category: "education", key: "education", legacyVi: "Khoa Sư phạm & Khoa học Giáo dục" },
  { category: "education", key: "environment", legacyVi: "Khoa Môi trường & Quản trị Tài nguyên" },
  { category: "institutes", key: "international", legacyVi: "Viện Đào tạo Quốc tế" },
  { category: "institutes", key: "postgraduate", legacyVi: "Viện Đào tạo Sau Đại học" },
  { category: "institutes", key: "research", legacyVi: "Phòng / Ban / Trung tâm Nghiên cứu" },
  { category: "institutes", key: OTHER_FACULTY_KEY, legacyVi: "Đơn vị / Khoa khác..." },
] as const;

export function resolveFacultyKey(rawDepartment?: string | null): string | null {
  const trimmed = (rawDepartment ?? "").trim();
  if (!trimmed) return null;
  const matched = FACULTY_CATALOG.find(
    (item) => item.key === trimmed || item.legacyVi === trimmed,
  );
  return matched ? matched.key : null;
}

export function resolveDepartmentLabel(
  rawDepartment: string | null | undefined,
  t: (key: string) => string,
): string {
  const trimmed = (rawDepartment ?? "").trim();
  if (!trimmed) return "";
  const matchedKey = resolveFacultyKey(trimmed);
  if (matchedKey && matchedKey !== OTHER_FACULTY_KEY) {
    return t(`g1.register.faculties.${matchedKey}`);
  }
  return trimmed;
}

// ============================================================================
// Course
// ============================================================================
export interface Course {
  academicYear?: number | null;
  sectionCode?: string | null;
  semester?: number | null;
  id: string;
  name: string;
  description?: string;
  courseCode?: string;
  lecturerId: string;
  lecturerName?: string;
  active: boolean;
  enrolledCount?: number;
  materialsCount?: number;
  materialsReady?: number;
  totalChunks?: number;
  casesCount?: number;
  publishedCasesCount?: number;
  draftCasesCount?: number;
  unpublishedVersionsCount?: number;
  completedCasesCount?: number;
  attemptsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourseStudentItem {
  studentId: string;
  fullName: string;
  email: string;
  studentCode: string | null;
  department: string | null;
  enrolledAt: string;
  completedCasesCount: number;
  totalAttemptsCount: number;
}

// ============================================================================
// Teaching Material
// ============================================================================
export type ProcessingStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface TeachingMaterial {
  hasPreview?: boolean;
  previewText?: string;
  id: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  courseId: string;
  processingStatus: ProcessingStatus;
  chunkCount?: number;
  extractedPages?: number;
  extractedChars?: number;
  /** Reason stored by the backend when AI ingestion failed (`processing_error`). */
  processingError?: string;
  uploadedAt: string;
  updatedAt?: string;
}

export interface MaterialChunk {
  id: string;
  chunkIndex: number;
  pageNumber: number | null;
  tokenCount: number;
  embeddingModel: string;
  chunkText: string;
  createdAt: string;
}

export interface MaterialChunksSummary {
  materialId: string;
  courseId: string;
  processingStatus: ProcessingStatus;
  chunkCount: number;
  pageCount: number | null;
  totalTokens: number;
  embeddingModel: string | null;
  chunks: MaterialChunk[];
}

// ============================================================================
// Learning Mode
// ============================================================================
export type LearningMode = "BRANCHING_STUDY" | "REVIEW_STUDY";

// ============================================================================
// Case
// ============================================================================
export type CaseStatus = "DRAFT" | "REVIEWED" | "APPROVED" | "PUBLISHED";

export type LatePolicy = "ALLOW_LATE_WITH_TAG" | "CLOSE_AFTER_DEADLINE";

export interface CaseGroundingChunk {
  sha256?: string;
  available?: boolean;
  chunkId: string;
  materialId: string;
  fileName: string;
  chunkIndex: number;
  pageNumber: number | null;
  chunkText: string;
}

export interface CaseGrounding {
  tracked: boolean;
  materialIds: string[];
  sourceChunks: CaseGroundingChunk[];
  provider?: string | null;
  model: string | null;
  topicHint?: string | null;
  generatedAt: string | null;
}

/**
 * A case as the lecturer/student case endpoints return it (backend/src/modules/case).
 * Mapped from the snake_case SQL row in services/mappers/case.ts.
 */
export interface Case {
  id: string;
  /** Lineage root identifier shared across versions of the same case. */
  caseGroupId?: string;
  /** Source case ID from which this version was cloned, if version > 1. */
  parentCaseId?: string;
  title: string;
  description?: string;
  courseId: string;
  /** Course display metadata included on PUBLISHED case detail. */
  courseName?: string;
  courseCode?: string;
  /** Owning lecturer full name included on ADMIN case detail. */
  lecturerName?: string;
  /** Lecturer who created the case (absent in the student projection). */
  createdBy?: string;
  learningMode: LearningMode;
  /** Optional retry ceiling per student on BRANCHING_STUDY cases (NULL/undefined = unlimited). */
  maxAttempts?: number | null;
  /** Optional ISO-8601 deadline timestamp. */
  dueAt?: string | null;
  /** Late submission policy (`ALLOW_LATE_WITH_TAG` | `CLOSE_AFTER_DEADLINE`). */
  latePolicy?: LatePolicy;
  contextText?: string;    // REVIEW_STUDY only
  problemText?: string;    // REVIEW_STUDY only
  status: CaseStatus;
  version?: number;
  versionsCount?: number;
  /** True when >= 1 branching attempt or review submission exists on this version. */
  archivedAt?: string;
  hasStudentActivity?: boolean;
  /** Highest PUBLISHED version number in this caseGroupId (lecturer/admin detail view). */
  latestPublishedVersion?: number;
  /** Sibling unpublished draft case ID in this caseGroupId, if one already exists. */
  unpublishedDraftCaseId?: string;
  /** RAG grounding provenance attached on lecturer/admin case detail. */
  grounding?: CaseGrounding;
  /** Student-scoped progress/feedback metadata returned on GET /courses/:courseId/cases (STUDENT). */
  isCompletedByStudent?: boolean;
  hasLecturerFeedback?: boolean;
  latestCompletedAttemptId?: string;
  latestFeedbackAttemptId?: string;
  activeAttemptId?: string;
  reviewSubmissionId?: string;
  rootNodeId?: string;     // BRANCHING_STUDY only
  createdAt: string;
  updatedAt: string;
}

export interface CaseVersionSummary {
  id: string;
  caseGroupId: string;
  parentCaseId?: string;
  courseId: string;
  title: string;
  learningMode: LearningMode;
  status: CaseStatus;
  version: number;
  attemptCount: number;
  submissionCount: number;
  hasStudentActivity: boolean;
  isLatestPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CaseNode {
  id: string;
  caseId: string;
  situation: string;
  isTerminal: boolean;
  /** Marks a pivotal decision node requiring non-empty trimmed reasoning before reflection. */
  isPivotal?: boolean;
  nodeIndex?: number;
  options: CaseOption[];
}

export interface CaseOption {
  id: string;
  nodeId: string;
  text: string;
  consequence: string;
  optionIndex?: number;
  /** Null/absent = the option ends the journey. */
  nextNodeId?: string;
}

/** Lecturer view of a case: metadata plus the full decision tree (GET /cases/:id). */
export interface CaseDetail extends Case {
  nodes: CaseNode[];
}

export interface GenerateCaseRequest {
  courseId: string;
  learningMode?: LearningMode;
  materialIds: string[];
  topicHint?: string;
  numNodes?: number;
  idempotencyKey?: string;
}

// ============================================================================
// Reflection (shared concept, two modes)
// ============================================================================
export type ReflectionStatus = "NOT_STARTED" | "SUBMITTED";

// ============================================================================
// Branching Study
// ============================================================================
export interface BranchingAttempt {
  id: string;
  studentId: string;
  caseId: string;
  attemptNumber: number;
  currentNodeId?: string;
  outcomeNodeId?: string;
  completed: boolean;
  reflectionText?: string;
  reflectionStatus: ReflectionStatus;
  reflectionSubmittedAt?: string;
  startedAt: string;
  completedAt?: string;
}

export interface StudentReasoning {
  id: string;
  attemptId: string;
  nodeId: string;
  selectedOptionId: string;  // always set in Branching Study
  reasoningText?: string;    // captured retrospectively in REVIEW phase
  submittedAt: string;
}

/** One attempt in a student's list for a case (GET /cases/:caseId/attempts). */
export interface AttemptSummary {
  id: string;
  attemptNumber: number;
  completed: boolean;
  isLate?: boolean;
  reflectionStatus: ReflectionStatus;
  startedAt: string;
  completedAt?: string;
  lecturerFeedback?: LecturerFeedback | null;
}

/** An option as a student sees it: text only (no consequence, no next node). */
export interface AttemptOption {
  id: string;
  text: string;
}

/** The decision point a student is at during Phase 1 (Experience). */
export interface AttemptCurrentNode {
  id: string;
  situation: string;
  isTerminal: boolean;
  nodeIndex?: number;
  options: AttemptOption[];
}

/** A decision taken in an attempt. Consequence / alternatives are only present once the attempt is completed. */
export interface AttemptStep {
  nodeId: string;
  situation: string;
  isPivotal?: boolean;
  selectedOptionId: string;
  selectedOptionText: string;
  selectedOptionIndex?: number;
  consequence?: string;
  reasoningId: string;
  reasoningText?: string;
  challengeSessionId?: string;
  submittedAt: string;
  otherOptions: AttemptOption[];
}

/** Terminal node reached by a completed attempt. */
export interface AttemptOutcome {
  id: string;
  situation: string;
  nodeIndex?: number;
}

/** Full attempt as GET /branching-attempts/:id returns it to its owner. */
export interface AttemptDetail {
  id: string;
  caseId: string;
  caseTitle: string;
  caseDescription?: string;
  maxAttempts?: number | null;
  attemptNumber: number;
  currentNodeId?: string;
  outcomeNodeId?: string;
  outcome?: AttemptOutcome;
  completed: boolean;
  isLate?: boolean;
  reflectionText?: string;
  reflectionStatus: ReflectionStatus;
  reflectionSubmittedAt?: string;
  startedAt: string;
  completedAt?: string;
  lecturerFeedback?: LecturerFeedback | null;
  /** Present only while the attempt is in progress. */
  currentNode?: AttemptCurrentNode;
  steps: AttemptStep[];
}

// ============================================================================
// Review Study
// ============================================================================
export type SubmissionStatus = "SUBMITTED" | "REVIEWED" | "REFLECTED";

export interface ReviewStudySubmission {
  id: string;
  studentId: string;
  caseId: string;
  studentAnalysis?: string;  // R2 = CONFIRMED OPTION A: nullable
  proposedSolution: string;
  reasoningText: string;
  submissionStatus: SubmissionStatus;
  isLate?: boolean;
  reflectionText?: string;
  reflectionStatus: ReflectionStatus;
  reflectionSubmittedAt?: string;
  submittedAt: string;
}

// ============================================================================
// AI Reasoning / Challenge Support (both modes)
// ============================================================================
export type ChallengeMessageRole = "CHALLENGE_SUPPORT" | "STUDENT";

export interface ChallengeMessage {
  id: string;
  sessionId: string;
  roundNumber: number;     // 1 or 2
  role: ChallengeMessageRole;
  content: string;
  createdAt: string;
}

export interface ChallengeSupportSession {
  id: string;
  reasoningId?: string;        // set when Branching Study
  reviewSubmissionId?: string; // set when Review Study
  currentRound: number;        // 0-2
  completed: boolean;
  messages: ChallengeMessage[];
}

// ============================================================================
// Lecturer Feedback (both modes)
// ============================================================================
export interface LecturerFeedback {
  id: string;
  lecturerId: string;
  lecturerName?: string | null;
  branchingAttemptId?: string;  // set when Branching Study
  reviewSubmissionId?: string;  // set when Review Study
  feedbackText: string;
  createdAt: string;
  updatedAt?: string;
}

// ============================================================================
// Rubric & Case Quality Evaluation (Research export)
// ============================================================================
export interface RubricCriterionItem {
  id?: string;
  name: string;
  description?: string;
  score: number;
  maxScore?: number;
}

export interface RubricEvaluation {
  id: string;
  caseId: string;
  caseTitle?: string;
  evaluatorId?: string;
  evaluatorName?: string;
  criteria: RubricCriterionItem[];
  averageScore: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

/** The three fixed criteria of FR-EVAL-01, each an integer 1–5. */
export interface RubricScoresDto {
  realismScore: number;
  difficultyScore: number;
  alignmentScore: number;
}

export interface CreateRubricEvaluationDto extends RubricScoresDto {
  caseId: string;
  notes?: string;
}

export interface UpdateRubricEvaluationDto extends Partial<RubricScoresDto> {
  /** Empty string clears the note. */
  notes?: string;
}

// ============================================================================
// API Response Wrapper
// ============================================================================
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
}

// ============================================================================
// In-App Notifications
// ============================================================================
export interface NotificationItem {
  id: string;
  caseId: string | null;
  type: string;
  title: string;
  body: string;
  linkPath: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  unreadCount: number;
}
