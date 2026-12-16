import type { Course, CourseStudentItem } from "@/types";

/**
 * Wire format of a course as the backend returns it today (raw SQL rows,
 * snake_case columns; see backend/src/modules/course/course.service.ts).
 * Requests already use camelCase DTOs. Mapping happens here, in one place,
 * so pages only ever see the typed domain model.
 */
export interface CourseRow {
  id: string;
  name: string;
  description: string | null;
  course_code: string | null;
  academic_year?: number | null;
  section_code?: string | null;
  semester?: number | null;
  lecturer_id: string;
  lecturer_name?: string | null;
  lecturerName?: string | null;
  active?: boolean;
  is_active?: boolean;
  invite_code?: string | null;
  invite_code_active?: boolean;
  enrolled_at?: string;
  enrolled_count?: number | string | null;
  enrolledCount?: number | null;
  materials_count?: number | string | null;
  materialsCount?: number | null;
  materials_ready?: number | string | null;
  materialsReady?: number | null;
  total_chunks?: number | string | null;
  totalChunks?: number | null;
  cases_count?: number | string | null;
  casesCount?: number | null;
  published_cases_count?: number | string | null;
  publishedCasesCount?: number | null;
  draft_cases_count?: number | string | null;
  draftCasesCount?: number | null;
  unpublished_versions_count?: number | string | null;
  unpublishedVersionsCount?: number | null;
  completed_cases_count?: number | string | null;
  completedCasesCount?: number | null;
  attempts_count?: number | string | null;
  attemptsCount?: number | null;
  created_at: string;
  updated_at: string;
}

export interface CourseStudentRow {
  studentId?: string;
  student_id?: string;
  fullName?: string;
  full_name?: string;
  email: string;
  studentCode?: string | null;
  student_code?: string | null;
  department?: string | null;
  enrolledAt?: string;
  enrolled_at?: string;
  completedCasesCount?: number | string | null;
  completed_cases_count?: number | string | null;
  totalAttemptsCount?: number | string | null;
  total_attempts_count?: number | string | null;
}

export interface EnrolledCourse extends Course {
  inviteCode?: string;
  inviteCodeActive?: boolean;
  enrolledAt?: string;
}

function toOptionalCount(value: number | string | null | undefined): number | undefined {
  if (value === undefined || value === null) return undefined;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function toCourse(row: CourseRow): EnrolledCourse {
  const mapped: EnrolledCourse = {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    courseCode: row.course_code?.toUpperCase() ?? undefined,
    ...(row.section_code && { sectionCode: row.section_code }),
    ...(row.semester != null && { semester: row.semester }),
    ...(row.academic_year != null && { academicYear: row.academic_year }),
    lecturerId: row.lecturer_id,
    active: row.active ?? row.is_active ?? false,
    inviteCode: row.invite_code ?? undefined,
    inviteCodeActive: row.invite_code_active ?? undefined,
    enrolledAt: row.enrolled_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  const lecturerName = row.lecturerName ?? row.lecturer_name;
  if (lecturerName !== undefined && lecturerName !== null && lecturerName !== "") {
    mapped.lecturerName = lecturerName;
  }
  const enrolledCount = toOptionalCount(row.enrolledCount ?? row.enrolled_count);
  if (enrolledCount !== undefined) mapped.enrolledCount = enrolledCount;

  const materialsCount = toOptionalCount(row.materialsCount ?? row.materials_count);
  if (materialsCount !== undefined) mapped.materialsCount = materialsCount;

  const materialsReady = toOptionalCount(row.materialsReady ?? row.materials_ready);
  if (materialsReady !== undefined) mapped.materialsReady = materialsReady;

  const totalChunks = toOptionalCount(row.totalChunks ?? row.total_chunks);
  if (totalChunks !== undefined) mapped.totalChunks = totalChunks;

  const casesCount = toOptionalCount(row.casesCount ?? row.cases_count);
  if (casesCount !== undefined) mapped.casesCount = casesCount;

  const publishedCasesCount = toOptionalCount(row.publishedCasesCount ?? row.published_cases_count);
  if (publishedCasesCount !== undefined) mapped.publishedCasesCount = publishedCasesCount;

  const draftCasesCount = toOptionalCount(row.draftCasesCount ?? row.draft_cases_count);
  if (draftCasesCount !== undefined) mapped.draftCasesCount = draftCasesCount;

  const unpublishedVersionsCount = toOptionalCount(
    row.unpublishedVersionsCount ?? row.unpublished_versions_count,
  );
  if (unpublishedVersionsCount !== undefined) mapped.unpublishedVersionsCount = unpublishedVersionsCount;

  const completedCasesCount = toOptionalCount(row.completedCasesCount ?? row.completed_cases_count);
  if (completedCasesCount !== undefined) mapped.completedCasesCount = completedCasesCount;

  const attemptsCount = toOptionalCount(row.attemptsCount ?? row.attempts_count);
  if (attemptsCount !== undefined) mapped.attemptsCount = attemptsCount;

  return mapped;
}

export function toCourseStudent(row: CourseStudentRow): CourseStudentItem {
  return {
    studentId: String(row.studentId ?? row.student_id ?? ""),
    fullName: String(row.fullName ?? row.full_name ?? ""),
    email: String(row.email ?? ""),
    studentCode: row.studentCode ?? row.student_code ?? null,
    department: row.department ?? null,
    enrolledAt: String(row.enrolledAt ?? row.enrolled_at ?? ""),
    completedCasesCount: toOptionalCount(row.completedCasesCount ?? row.completed_cases_count) ?? 0,
    totalAttemptsCount: toOptionalCount(row.totalAttemptsCount ?? row.total_attempts_count) ?? 0,
  };
}
