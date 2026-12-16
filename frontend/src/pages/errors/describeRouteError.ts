import { isRouteErrorResponse } from "react-router-dom";

export interface RouteErrorView {
  status: number | string;
  message: string | null;
  titleKey: "errors.route.titleNotFound" | "errors.route.titleGeneric";
}

export function describeRouteError(error: unknown): RouteErrorView {
  let status: number | string = "500";
  let message: string | null = null;

  if (isRouteErrorResponse(error)) {
    status = error.status;
    message = error.statusText || error.data?.message || null;
  } else if (error instanceof Error) {
    message = error.message;
  }

  return {
    status,
    message,
    titleKey: status === 404 ? "errors.route.titleNotFound" : "errors.route.titleGeneric",
  };
}
