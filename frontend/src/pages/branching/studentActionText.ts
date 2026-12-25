// Only strip presentation labels from old snapshots. Keep domain terms like B-tree and A/B.
export function studentActionText(raw: string): string {
  const text = raw.trim();
  return text
    .replace(/^[-–—•·]+\s*/, "")
    .replace(/^(?:(?:Đáp\s+án|Phương\s+án|Answer|Option|Choice)\s+)?[A-D1-4]\s*(?:[.):·]\s+|[–—-]\s+)/i, "")
    .trim() || text;
}
