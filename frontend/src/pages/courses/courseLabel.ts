import { t as translate, type TFunction } from "i18next";
import type { Course } from "@/types";

type Offering = Pick<Course, "sectionCode" | "semester" | "academicYear">;

export function offeringLabel(course?: Offering | null, t: TFunction = translate) {
  if (!course) return "";
  return [
    course.sectionCode && t("g2.sectionLabel", { code: course.sectionCode }),
    course.semester === 3 ? t("g2.summer") : course.semester && t("g2.termLabel", { number: course.semester }),
    academicYearLabel(course.academicYear),
  ].filter(Boolean).join(" · ");
}

export function academicYearLabel(year?: number | null) {
  return year ? `${year}–${year + 1}` : "";
}

export function courseLabel(name: string, code?: string | null, offering?: Offering) {
  const normalized = code?.trim().toUpperCase();
  const label = !normalized ? name : normalized === name.trim().toUpperCase() ? normalized : `${normalized} · ${name}`;
  return [label, offeringLabel(offering)].filter(Boolean).join(" · ");
}

export function matchesOffering(course: Offering, query: string, t: TFunction) {
  const normalize = (value: string) => value.toLowerCase().replace(/–/g, "-");
  return normalize(offeringLabel(course, t)).includes(normalize(query));
}
