import { useCallback, useState, useSyncExternalStore } from "react";

const COMPACT_QUERY = "(width < 1024px)";
const NARROW_QUERY = "(width < 768px)";

function viewportStore(media: string) {
  return {
    subscribe(onChange: () => void) {
      const query = window.matchMedia(media);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    matches: () => window.matchMedia(media).matches,
  };
}

const compactViewport = viewportStore(COMPACT_QUERY);
const narrowViewport = viewportStore(NARROW_QUERY);
const STORAGE_KEY = "edubranch-sidebar-collapsed";

function readInitial(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Sidebar collapsed state, remembered for the browser session, with optional auto-collapse focus mode. */
export function useSidebarCollapsed(autoCollapse = false) {
  const compact = useSyncExternalStore(compactViewport.subscribe, compactViewport.matches, () => false);
  const narrow = useSyncExternalStore(narrowViewport.subscribe, narrowViewport.matches, () => false);
  const [desktopCollapsed, setCollapsed] = useState<boolean>(readInitial);
  const [focusExpanded, setFocusExpanded] = useState(false);
  const [wasAutoCollapse, setWasAutoCollapse] = useState(autoCollapse);

  if (wasAutoCollapse !== autoCollapse) {
    setWasAutoCollapse(autoCollapse);
    if (!autoCollapse && focusExpanded) {
      setFocusExpanded(false);
    }
  }

  const toggle = useCallback(() => {
    if (compact) return;
    if (autoCollapse) {
      setFocusExpanded((prev) => !prev);
      return;
    }
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.sessionStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* storage unavailable (private mode): keep in-memory state only */
      }
      return next;
    });
  }, [autoCollapse, compact]);

  const effectiveDesktopCollapsed = autoCollapse ? !focusExpanded : desktopCollapsed;
  return { collapsed: compact || effectiveDesktopCollapsed, compact, narrow, toggle };
}
