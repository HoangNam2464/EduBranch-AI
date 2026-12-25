"""Recover ruled tables without mixing cells with surrounding paragraphs."""
import io
import re
import unicodedata
from collections import Counter

import pdfplumber

from app.core.logging import logger


def _has_column_labels(first: list[str], body: list[list[str | None]]) -> bool:
    if any(re.search(r"\d", cell) for cell in first):
        return False
    for col in range(len(first)):
        values = [row[col] for row in body if len(row) == len(first) and row[col]]
        if values and all(re.search(r"\d", value) for value in values):
            return True
    return False


def table_text(rows: list[list[str | None]], *, header: bool | None = None) -> str:
    """Keep each row together. Merged titles are not column labels."""
    lines = []
    labels = None
    for index, row in enumerate(rows):
        cells = [" ".join((value or "").split()) for value in row]
        if not any(cells):
            continue
        if labels is None and header is not False and sum(bool(c) for c in cells) > 1:
            body = rows[index + 1:]
            if (all(cells) and len(set(cells)) == len(cells)
                    and all(len(c) <= 90 and any(ch.isalpha() for ch in c) for c in cells)
                    and all(any(r[i] for r in body if len(r) == len(cells)) for i in range(len(cells)))
                    and (header is True or _has_column_labels(cells, body))):
                labels = cells
                continue
            header = False
        if labels and len(cells) == len(labels):
            lines.append(" | ".join(f"{k}: {v}" for k, v in zip(labels, cells) if v))
        else:
            lines.append(" | ".join(cells).rstrip(" |"))
    return "\n\n".join(lines)


def _characters(text):
    return Counter(ch for ch in unicodedata.normalize("NFC", text) if not ch.isspace())


_SYMBOL = dict(zip("+-=/bsrl", "+−=/βσρλ"))
_SYMBOL.update({"\xb4": "×", "\xe5": "∑", "\xde": "⇒", "\xb7": "•",
                "(": "(", ")": ")", "\xbb": "≈", "\xa5": "∞"})


def _glyph(char):
    value = char["text"]
    if len(value) != 1 or not "\uf000" <= value <= "\uf0ff":
        return value
    font = char["fontname"].split("+")[-1]
    code = chr(ord(value) & 255)
    if font in ("Symbol", "SymbolMT"):
        return _SYMBOL.get(code, value)
    if font in ("Wingdings", "Webdings", "OpenSymbol"):
        if code in "lvw\xa7\xa8\xaf\xb7\xc4\xd8":
            return "•"
        if code in "\xe8\xf0\xde":
            return "→"
    return value


def _structured_page(page, native):
    # Use glyph positions to avoid spurious spaces inside justified words.
    # Never substitute a different set of source characters.
    chars = page.chars
    if len(chars) > 20000 or _characters("".join(c["text"] for c in chars)) != _characters(native):
        return native
    for char in chars:
        char["text"] = _glyph(char)
    baseline = _characters("".join(c["text"] for c in chars))
    if (all(c["upright"] for c in chars)
            and (baseline != _characters(native) or re.search(r"[ạ-ỹĂăĐđƠơƯưƣƢ]", native))):
        positioned = page.extract_text(x_tolerance_ratio=0.18)
        if _characters(positioned) == baseline:
            native = positioned
    # Avoid expensive grid detection on vector drawings.
    if not 4 <= len(page.edges) <= 1200:
        return native
    tables = sorted(page.find_tables(), key=lambda t: t.bbox[1])
    if not tables or len(tables) > 24:
        return native
    blocks = []
    original = []
    remaining = page.chars
    bottom = -1
    for table in tables:
        left, top, right, end = table.bbox
        if top < bottom or len(table.rows) < 2 or len(table.cells) > 500:
            return native
        bottom = end
        before, after = [], []
        for char in remaining:
            x = (char["x0"] + char["x1"]) / 2
            y = (char["top"] + char["bottom"]) / 2
            if y < top:
                before.append(char)
            elif y >= end:
                after.append(char)
            elif not left <= x < right and char["text"].strip():
                return native  # side-by-side prose needs a different reading order
        remaining = after
        prose = pdfplumber.utils.extract_text(before)
        rows = table.extract()
        blocks.extend([prose, table_text(rows)])
        original.append(prose)
        original.extend(c for row in rows for c in row if c)
    tail = pdfplumber.utils.extract_text(remaining)
    # A second parser can disagree on glyphs. Don't silently drop or change any.
    if _characters("".join(original) + tail) != baseline:
        return native
    return "\n\n".join(b for b in [*blocks, tail] if b.strip())


class PDFLayout:
    def __init__(self, content):
        self.content = content
        self.document = None

    def extract(self, index, native):
        if not native.strip():
            return native
        try:
            if self.document is None:
                self.document = pdfplumber.open(io.BytesIO(self.content))
            page = self.document.pages[index]
            try:
                return _structured_page(page, native)
            finally:
                page.close()
        except Exception as exc:
            logger.warning("pdf_layout_fallback", page=index + 1, reason=type(exc).__name__)
            return native

    def close(self):
        if self.document is not None:
            self.document.close()
