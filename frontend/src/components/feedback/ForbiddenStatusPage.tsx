import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { LayoutDashboard, Lock, LogOut } from "lucide-react";
import { StatusPage } from "@/components/feedback/StatusPage";
import { SupportEmailLink, type StateActionTarget } from "@/components/feedback/StateButton";

export interface ForbiddenStatusPageProps {
  switchAccount: StateActionTarget;
  home: StateActionTarget;
  pageName?: string;
  allowedRole?: string;
  currentRole?: string;
  description?: ReactNode;
}

export function ForbiddenStatusPage({
  switchAccount,
  home,
  pageName,
  allowedRole,
  currentRole,
  description,
}: ForbiddenStatusPageProps) {
  const { t } = useTranslation();
  const roleSentence =
    pageName && allowedRole && currentRole
      ? t("states.forbidden.descriptionWithRole", { page: pageName, allowedRole, currentRole })
      : t("states.forbidden.description");

  return (
    <StatusPage
      tone="warning"
      icon={Lock}
      iconStrokeWidth={1.7}
      code={t("states.forbidden.code")}
      title={t("states.forbidden.title")}
      description={description ?? roleSentence}
      secondaryAction={{ ...switchAccount, label: t("states.forbidden.switchAccount"), icon: LogOut, iconStrokeWidth: 1.33 }}
      primaryAction={{ ...home, label: t("states.forbidden.home"), icon: LayoutDashboard, iconStrokeWidth: 1.5 }}
      help={
        <>
          {t("states.forbidden.helpBefore").trimEnd()}{" "}
          <SupportEmailLink />
          {t("states.forbidden.helpAfter")}
        </>
      }
    />
  );
}
