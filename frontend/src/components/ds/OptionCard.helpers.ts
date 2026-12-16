/** Returns the canonical uppercase letter for a 0-based option index (0 -> "A", 1 -> "B", ...). */
export function optionLetterAt(index: number): string {
  return String.fromCharCode(65 + Math.max(0, index));
}

/**
 * Normalizes option display copy so leading markers ("A.", "A)", "A -", "Phương án A:", "- ")
 * are never duplicated alongside the dedicated A/B/C/D key box.
 */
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

/**
 * Resolves the canonical uppercase option letter ("A", "B", "C", "D") for a chosen option
 * by matching its ID or normalized text against the node's ordered options, falling back to
 * an explicit leading marker if present.
 */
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
