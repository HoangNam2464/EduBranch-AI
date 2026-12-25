import type { AdminAlertState } from "@/services/mappers/adminOverview";

export function formatAdminAlertLabel(
  alert: Pick<AdminAlertState, "type" | "count" | "courseCodes">,
  t: (key: string, opts?: Record<string, unknown>) => string,
): string {
  const base =
    alert.type === "pending_lecturer"
      ? `${t("g6.users.filterVerification.pending")} (${alert.count})`
      : alert.type === "ai_generation_failure"
        ? t("g6.dashboard.kpi.aiErrors", { count: alert.count })
        : t(`g6.dashboard.alerts.${alert.type}`, { count: alert.count });
  if (alert.courseCodes && alert.courseCodes.length > 0) {
    return `${base} (${alert.courseCodes.join(", ")})`;
  }
  return base;
}
