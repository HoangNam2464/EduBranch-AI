import { useTranslation } from "react-i18next";
import { CircleAlert, LayoutDashboard, RotateCcw } from "lucide-react";
import { StatusPage } from "@/components/feedback/StatusPage";
import type { StateActionTarget } from "@/components/feedback/StateButton";
import { formatDateTime, isValidDate } from "@/components/feedback/stateFormat";

export interface ServerErrorStatusPageProps {
  home: StateActionTarget;
  reload: StateActionTarget;
  incidentId?: string;
  occurredAt?: Date;
}

export function ServerErrorStatusPage({ home, reload, incidentId, occurredAt }: ServerErrorStatusPageProps) {
  const { t } = useTranslation();
  const meta = incidentId
    ? isValidDate(occurredAt)
      ? t("states.serverError.incident", { id: incidentId, time: formatDateTime(occurredAt) })
      : t("states.serverError.incidentNoTime", { id: incidentId })
    : undefined;

  return (
    <StatusPage
      tone="error"
      icon={CircleAlert}
      iconStrokeWidth={1.5}
      code={t("states.serverError.code")}
      title={t("states.serverError.title")}
      description={t("states.serverError.description")}
      meta={meta}
      secondaryAction={{
        ...home,
        label: t("states.serverError.home"),
        icon: LayoutDashboard,
        iconStrokeWidth: 1.5,
        iconClassName: "text-primary",
      }}
      primaryAction={{ ...reload, label: t("states.serverError.reload"), icon: RotateCcw, iconStrokeWidth: 1.7 }}
    />
  );
}
