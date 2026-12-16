import { useEffect } from "react";
import { useBlocker } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Dialog } from "@/components/ds";
import { useAuthStore } from "@/stores/authStore";

export function UnsavedChangesGuard({ dirty, title }: { dirty: boolean; title: string }) {
  const { t } = useTranslation();
  const enabled = dirty && useAuthStore.getState().isAuthenticated;
  const blocker = useBlocker(({currentLocation, nextLocation}) =>
    enabled && currentLocation.pathname !== nextLocation.pathname && useAuthStore.getState().isAuthenticated
  );
  useEffect(() => {
    if (!enabled) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [enabled]);

  if (blocker.state !== "blocked") return null;
  return (
    <Dialog open title={title} type="destructive"
      cancelLabel={t("shell.back")} confirmLabel={t("g6.settings.actions.cancel")}
      onClose={blocker.reset} onConfirm={blocker.proceed} />
  );
}
