import type { ReactNode } from "react";
import { NoticeBanner } from "@/components/ds";

export type FormMessageTone = "error" | "info" | "warning" | "important" | "success";

export function FormMessage({ tone, children }: { tone: FormMessageTone; children: ReactNode }) {
  return (
    <NoticeBanner tone={tone} compact>
      {children}
    </NoticeBanner>
  );
}
