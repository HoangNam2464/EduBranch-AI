import { useState, type ReactNode } from "react";
import { ShellTitleContext, type ShellHeaderExtras, type ShellNavContext } from "./ShellTitleContext";

export function ShellTitleProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<string | null>(null);
  const [extras, setExtras] = useState<ShellHeaderExtras | null>(null);
  const [navContext, setNavContext] = useState<ShellNavContext>({});
  return (
    <ShellTitleContext.Provider value={{ override, setOverride, extras, setExtras, navContext, setNavContext }}>
      {children}
    </ShellTitleContext.Provider>
  );
}
