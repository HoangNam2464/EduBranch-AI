export function optionLetterAt(index: number): string {
  return String.fromCharCode(65 + Math.max(0, index));
}

export function cleanOptionContent(raw: string, letter?: string): string {
  let text = (raw ?? "").trim();
  if (!text) return "";
  text = text.replace(/^[-–—•·]+\s*/, "");
  if (letter) {
    const escaped = letter.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const prefixedRole = new RegExp(`^(?:Phương\\s+án|Option|Choice)\\s+${escaped}\\s*[:.)\\-–—·]\\s*`, "i");
    const prefixedKey = new RegExp(`^${escaped}\\s*[:.)\\-–—·]\\s*`, "i");
    text = text.replace(prefixedRole, "").replace(prefixedKey, "");
  }
  text = text
    .replace(/^(?:Phương\s+án|Option|Choice)\s+[A-H]\s*[:.)\-–—·]\s*/i, "")
    .replace(/^[A-D]\s*[.)·:]\s+/, "");
  return text.trim();
}

export function resolveNodeOptionLetter(
  options: ReadonlyArray<{ id?: string; text?: string }> | undefined | null,
  selectedOptionId?: string | null,
  selectedOptionText?: string | null,
): string | null {
  if (Array.isArray(options) && options.length > 0) {
    if (selectedOptionId) {
      const byId = options.findIndex((o) => o.id === selectedOptionId);
      if (byId >= 0) return optionLetterAt(byId);
    }
    if (selectedOptionText) {
      const target = cleanOptionContent(selectedOptionText);
      const byText = options.findIndex((o) => cleanOptionContent(o.text ?? "") === target);
      if (byText >= 0) return optionLetterAt(byText);
    }
  }
  const raw = (selectedOptionText ?? "").trim();
  const roleMatch = raw.match(/^(?:Phương\s+án|Option|Choice)\s+([A-H])\s*[:.)\-–—·]/i);
  if (roleMatch) return roleMatch[1].toUpperCase();
  const keyMatch = raw.match(/^([A-D])\s*[.)·:]\s+/);
  if (keyMatch) return keyMatch[1].toUpperCase();
  return null;
}
