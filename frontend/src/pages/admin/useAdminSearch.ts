import { useEffect, useState } from "react";

/** Keep input responsive while batching consecutive keystrokes into a single query. */
export function useAdminSearch(value: string) {
  const query = value.trim();
  const [settled, setSettled] = useState(query);
  useEffect(() => {
    if (query === settled) return;
    const timer = window.setTimeout(() => setSettled(query), 300);
    return () => window.clearTimeout(timer);
  }, [query, settled]);
  return query === settled ? query : null;
}
