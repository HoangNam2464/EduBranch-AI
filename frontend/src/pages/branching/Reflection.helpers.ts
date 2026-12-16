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
