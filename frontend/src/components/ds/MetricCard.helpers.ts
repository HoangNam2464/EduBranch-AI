import { type ReactNode } from "react";

/** Pure decision helper for empty metric values (null, undefined, or empty string). */
export function isEmptyMetricValue(value: ReactNode): boolean {
  return value === null || value === undefined || value === "";
}
