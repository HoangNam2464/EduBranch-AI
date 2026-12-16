import { useEffect, useState } from "react";

// Measure elapsed time even when background tabs throttle interval callbacks.
export function useElapsedSeconds(active: boolean, initial = 0) {
  const [seconds, setSeconds] = useState(0);
  if (!active && seconds !== 0) setSeconds(0);
  useEffect(() => {
    if (!active) return;
    const started = performance.now();
    const timer = window.setInterval(() => {
      setSeconds(Math.floor((performance.now() - started) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return seconds + initial;
}
