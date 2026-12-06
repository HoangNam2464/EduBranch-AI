/**
 * EduBranch AI — Root component.
 * Routing lives in routes/AppRoutes.tsx; providers in providers/AppProviders.tsx.
 */

import { ErrorBoundary } from "@/components/feedback";
import { AppRoutes } from "@/routes/AppRoutes";

export function App() {
  return (
    <ErrorBoundary>
      <AppRoutes />
    </ErrorBoundary>
  );
}
