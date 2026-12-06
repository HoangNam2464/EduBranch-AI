import { Component, type ErrorInfo, type ReactNode } from "react";
import { ServerErrorStatusPage } from "@/components/feedback/ServerErrorStatusPage";
import { resolvePortal } from "@/routes/guards";
import { useAuthStore } from "@/stores/authStore";

export interface ErrorBoundaryProps {
  children: ReactNode;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  occurredAt?: Date;
}

/**
 * Global runtime React ErrorBoundary (`Spec 026` `RUN-01` — Figma 01.7 `500` screen).
 * Catches uncaught render/lifecycle exceptions above `<RouterProvider>` and renders
 * `ServerErrorStatusPage` with callback actions so it never depends on Router context.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true, occurredAt: new Date() };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[EduBranch ErrorBoundary]", error, info.componentStack);
  }

  private readonly handleResetAndGoHome = () => {
    const { isAuthenticated, user } = useAuthStore.getState();
    const portal = resolvePortal(isAuthenticated, user?.role);
    this.setState({ hasError: false, occurredAt: undefined }, () => {
      window.location.assign(portal.path);
    });
  };

  private readonly handleReload = () => {
    window.location.reload();
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <ServerErrorStatusPage
          home={{ onClick: this.handleResetAndGoHome }}
          reload={{ onClick: this.handleReload }}
          occurredAt={this.state.occurredAt}
        />
      );
    }
    return this.props.children;
  }
}
