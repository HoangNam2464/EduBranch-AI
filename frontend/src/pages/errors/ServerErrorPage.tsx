import { useState } from "react";
import { ServerErrorStatusPage } from "@/components/feedback";
import { resolvePortal } from "@/routes/guards";
import { useAuthStore } from "@/stores/authStore";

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
