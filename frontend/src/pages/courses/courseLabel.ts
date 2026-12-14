export function academicYearLabel(year?: number | null) {
  return year ? `${year}–${year + 1}` : "";
}

export function courseLabel(name: string, code?: string | null, year?: number | null) {
  const normalized = code?.trim().toUpperCase();
  const label = !normalized ? name : normalized === name.trim().toUpperCase() ? normalized : `${normalized} · ${name}`;
  return year ? `${label} · ${academicYearLabel(year)}` : label;
}
