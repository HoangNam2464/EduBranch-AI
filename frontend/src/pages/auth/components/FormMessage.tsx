import { useEffect, useRef, type ReactNode } from "react";
import { NoticeBanner } from "@/components/ds";

export type FormMessageTone = "error" | "info" | "warning" | "important" | "success";

export function FormMessage({ tone, children }: { tone: FormMessageTone; children: ReactNode }) {
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (tone === "error") errorRef.current?.focus();
  }, [tone, children]);
  return (
    <div ref={errorRef} tabIndex={tone === "error" ? -1 : undefined} className="scroll-mt-20 wrap-anywhere rounded-eb-md focus-visible:outline-2 focus-visible:outline-focus">
    <NoticeBanner tone={tone} compact>
      {children}
    </NoticeBanner>
    </div>
  );
}
