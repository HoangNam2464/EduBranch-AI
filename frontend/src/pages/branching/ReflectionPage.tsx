import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Navigate, useParams } from "react-router-dom";
import { FOCUS_RING, cx } from "@/components/ds";
import { PATHS, buildPath, withQuery } from "@/routes/paths";

/**
 * Compatible deep-link redirect: Phase 3 Reflection & Retry now lives directly
 * inside the unified `BranchingReviewPage` workspace (`#reflection`).
 */
export function ReflectionPage() {
  const { caseId = "", attemptId = "" } = useParams();
  if (!caseId || !attemptId) {
    return <Navigate to={PATHS.STUDENT.ROOT} replace />;
  }
  return (
    <Navigate
      to={withQuery(buildPath(PATHS.STUDENT.BRANCHING_REVIEW, { caseId, attemptId }), {
        section: "reflection",
      })}
      replace
    />
  );
}

/**
 * Shared action-bar button primitive used across Student Challenge / Review flows.
 */
export function BarButton({
  variant,
  children,
  ...rest
}: { variant: "outline" | "soft" | "primary"; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        "inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-eb-md px-4 text-[14px] leading-5 font-normal disabled:cursor-not-allowed",
        variant === "outline" && "border border-surface-hover bg-surface text-ink hover:bg-canvas",
        variant === "soft" && "bg-selected text-link hover:bg-primary-subtle-hover",
        variant === "primary" && "bg-primary text-ink-inverse hover:bg-primary-hover disabled:bg-primary-disabled",
        FOCUS_RING,
      )}
    >
      {children}
    </button>
  );
}

export function isReflectionRetryDisabled(opts: {
  maxAttempts: number | null | undefined;
  attemptsCount: number;
  attemptsLoading?: boolean;
  starting?: boolean;
  deadlineClosed?: boolean;
}): boolean {
  if (opts.starting || opts.attemptsLoading || opts.deadlineClosed) return true;
  return opts.maxAttempts != null && opts.attemptsCount >= opts.maxAttempts;
}
