import { createContext, useContext, useEffect } from "react";

export interface ShellCrumb {
  label: string;
  to?: string;
}

export interface ShellHeaderExtras {
  back?: { to: string; label: string };
  crumbs?: ShellCrumb[];
}

export interface ShellNavContext {
  reviewSubmissionId?: string | null;
  attemptId?: string | null;
  challengeLearningMode?: "BRANCHING_STUDY" | "REVIEW_STUDY" | null;
}

interface ShellTitleState {
  override: string | null;
  setOverride: (title: string | null) => void;
  extras: ShellHeaderExtras | null;
  setExtras: (extras: ShellHeaderExtras | null) => void;
  navContext: ShellNavContext;
  setNavContext: (navContext: ShellNavContext) => void;
}

export const ShellTitleContext = createContext<ShellTitleState | null>(null);

export function useShellTitleOverride(): string | null {
  return useContext(ShellTitleContext)?.override ?? null;
}

export function useShellHeaderExtras(): ShellHeaderExtras | null {
  return useContext(ShellTitleContext)?.extras ?? null;
}

export function useShellNavContextValue(): ShellNavContext {
  return useContext(ShellTitleContext)?.navContext ?? {};
}

export function useShellTitle(title: string | null | undefined) {
  const ctx = useContext(ShellTitleContext);
  useEffect(() => {
    if (!ctx) return;
    ctx.setOverride(title ?? null);
    return () => ctx.setOverride(null);
  }, [ctx?.setOverride, title]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useShellHeader(extras: ShellHeaderExtras | null | undefined) {
  const ctx = useContext(ShellTitleContext);
  const key = extras ? JSON.stringify(extras) : "";
  useEffect(() => {
    if (!ctx) return;
    ctx.setExtras(key ? (JSON.parse(key) as ShellHeaderExtras) : null);
    return () => ctx.setExtras(null);
  }, [ctx?.setExtras, key]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useShellNavContext(navContext: ShellNavContext | null | undefined) {
  const ctx = useContext(ShellTitleContext);
  const key = navContext ? JSON.stringify(navContext) : "";
  useEffect(() => {
    if (!ctx) return;
    ctx.setNavContext(key ? (JSON.parse(key) as ShellNavContext) : {});
    return () => ctx.setNavContext({});
  }, [ctx?.setNavContext, key]); // eslint-disable-line react-hooks/exhaustive-deps
}
