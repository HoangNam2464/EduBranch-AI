import { useTranslation } from "react-i18next";
import { ChevronLeft, Compass, LayoutDashboard } from "lucide-react";
import { StatusPage } from "@/components/feedback/StatusPage";
import { SupportEmailLink, type StateActionTarget } from "@/components/feedback/StateButton";

export interface NotFoundStatusPageProps {
  back: StateActionTarget;
  home: StateActionTarget;
  path?: string;
}

export function NotFoundStatusPage({ back, home, path }: NotFoundStatusPageProps) {
  const { t } = useTranslation();
  return (
    <StatusPage
      tone="info"
      icon={Compass}
      iconStrokeWidth={1.36}
      code={t("states.notFound.code")}
      title={t("states.notFound.title")}
      description={t("states.notFound.description")}
      meta={path ? t("states.notFound.path", { path }) : undefined}
      secondaryAction={{
        ...back,
        label: t("states.notFound.back"),
        icon: ChevronLeft,
        iconStrokeWidth: 1.14,
        iconClassName: "text-primary",
      }}
      primaryAction={{ ...home, label: t("states.notFound.home"), icon: LayoutDashboard, iconStrokeWidth: 1.5 }}
      help={
        <>
          {t("states.notFound.helpBefore").trimEnd()}{" "}
          <SupportEmailLink />
        </>
      }
    />
  );
}
