export function courseLabel(name: string, code?: string | null) {
  const normalized = code?.trim().toUpperCase();
  if (!normalized) return name;
  return normalized === name.trim().toUpperCase() ? normalized : `${normalized} · ${name}`;
}
