import { type ReactNode } from "react";

export function isEmptyMetricValue(value: ReactNode): boolean {
  return value === null || value === undefined || value === "";
}
