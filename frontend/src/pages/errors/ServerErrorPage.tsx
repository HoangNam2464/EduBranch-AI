import { useState } from "react";
import { ServerErrorStatusPage } from "@/components/feedback";
import { resolvePortal } from "@/routes/guards";
import { useAuthStore } from "@/stores/authStore";

/**
 * Explicit `/500` route screen — full page, no app shell (Figma 01.7, `Spec 026` `RUN-01`).
 */
export function ServerErrorPage() {
  const { isAuthenticated, user } = useAuthStore();
  const portal = resolvePortal(isAuthenticated, user?.role);
  const [occurredAt] = useState(() => new Date());

  return (
    <ServerErrorStatusPage
      home={{ to: portal.path }}
      reload={{ onClick: () => window.location.reload() }}
      occurredAt={occurredAt}
    />
  );
}
