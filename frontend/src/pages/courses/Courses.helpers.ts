import { courseLabel } from "@/pages/courses/courseLabel";
import type { Course } from "@/types";

export function courseDisplayLabel(course: Pick<Course, "name" | "courseCode" | "sectionCode" | "semester" | "academicYear">): string {
  return courseLabel(course.name, course.courseCode, course);
}
