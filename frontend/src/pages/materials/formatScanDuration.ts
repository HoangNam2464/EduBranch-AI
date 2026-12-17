export function formatScanDurationSeconds(elapsedMs?: number): string | null {
  if (typeof elapsedMs !== "number" || !Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return null;
  }
  const seconds = elapsedMs / 1000;
  return seconds < 0.1 ? "<0.1s" : seconds < 10 ? `${seconds.toFixed(1)}s` : `${Math.round(seconds)}s`;
}
