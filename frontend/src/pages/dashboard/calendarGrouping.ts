import type { Case } from "@/types";

/**
 * Groups cases by local deadline date key (YYYY-M-D) matching `buildMonthWeeks`.
 * Only cases with a non-null, valid `dueAt` deadline are plotted.
 */
export function groupCasesByDay(cases: Case[]): Map<string, Case[]> {
  const map = new Map<string, Case[]>();
  for (const c of cases) {
    if (!c.dueAt) continue;
    const date = new Date(c.dueAt);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    const list = map.get(key) ?? [];
    list.push(c);
    map.set(key, list);
  }
  return map;
}
