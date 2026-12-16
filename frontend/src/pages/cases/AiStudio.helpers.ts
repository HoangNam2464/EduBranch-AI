import { isAxiosError } from "axios";
import { type GenerateCaseRequest } from "@/services/caseService";
import type { Course } from "@/types";

/** Branching Study & Review Study use AI generation (DEC-01 A); Manual mode creates a REVIEW_STUDY draft (D-07 A). */
export type StudioMode = "BRANCHING" | "REVIEW" | "MANUAL";

export const MANUAL_TITLE_MAX = 500;

export function createStudioIdempotencyKey(): string {
  return `studio-${crypto.randomUUID()}`;
}

export function formatStudioCourseLabel(course: Pick<Course, "name" | "courseCode">): string {
  return course.courseCode ? `${course.courseCode} · ${course.name}` : course.name;
}

export function resolveInitialStudioCourseId(
  stateCourseId?: string | null,
  queryCourseId?: string | null,
): string {
  const fromState = (stateCourseId ?? "").trim();
  if (fromState) return fromState;
  return (queryCourseId ?? "").trim();
}

export function toggleAllReadyMaterials(readyIds: string[], selectedReadyIds: string[]): string[] {
  if (readyIds.length === 0) return [];
  const allSelected = readyIds.every((id) => selectedReadyIds.includes(id));
  return allSelected ? [] : [...readyIds];
}

export function buildStudioGenerateRequest(params: {
  courseId: string;
  mode: Exclude<StudioMode, "MANUAL">;
  materialIds: string[];
  topic: string;
  idempotencyKey?: string;
}): GenerateCaseRequest {
  const trimmedTopic = params.topic.trim();
  return {
    courseId: params.courseId,
    learningMode: params.mode === "REVIEW" ? "REVIEW_STUDY" : "BRANCHING_STUDY",
    materialIds: params.materialIds,
    ...(params.mode === "REVIEW" ? {} : { numNodes: 10 }),
    topicHint: trimmedTopic || undefined,
    idempotencyKey: params.idempotencyKey ?? createStudioIdempotencyKey(),
  };
}

export function canCreateManualReviewCase(params: {
  hasCourse: boolean;
  title: string;
  creating?: boolean;
}): boolean {
  const trimmed = params.title.trim();
  return params.hasCourse && !params.creating && trimmed.length >= 1 && trimmed.length <= MANUAL_TITLE_MAX;
}

export function resolveManualCreateErrorKey(error: unknown): string {
  if (!isAxiosError(error)) return "caseReview.errors.generic";
  if (!error.response) return "caseReview.errors.network";
  switch (error.response.status) {
    case 400:
      return "caseReview.errors.invalid";
    case 403:
      return "caseReview.errors.forbidden";
    case 404:
      return "caseReview.errors.notFound";
    case 409:
      return "caseReview.errors.conflict";
    default:
      return "caseReview.errors.generic";
  }
}
