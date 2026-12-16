import { useSyncExternalStore } from "react";

// One clock for every visible row. Refresh on tab return as timers can be suspended.
let snapshot = Date.now();
const listeners = new Set<() => void>();
let interval: ReturnType<typeof setInterval> | undefined;

function tick() {
  snapshot = Date.now();
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void) {
  if (!listeners.size) {
    interval = setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    tick();
  }
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    }
  };
}

const read = () => snapshot;

export function useClock() {
  return useSyncExternalStore(subscribe, read, read);
}
