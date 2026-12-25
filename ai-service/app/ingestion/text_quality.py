"""Conservative, source-preserving cleanup for lecture text before chunking."""
import re
import unicodedata
from collections import Counter

from app.core.exceptions import DocumentParsingException

# Keep operators, combining marks, subscripts, emoji joiners and code punctuation.
DAMAGE = re.compile(r"\(cid:\d+\)|[\ufffd\ud800-\udfff\ue000-\uf8ff\U000f0000-\U000ffffd\U00100000-\U0010fffd]", re.I)
INVISIBLE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u00ad\u200b\u202a-\u202e\u2060\u2066-\u2069\ufeff\ufffe]")
BULLET = re.compile(r"(?m)^[ \t]*[◼▪●◆◦■►▶•]+[ \t]+(?=\S)")
LIGATURES = str.maketrans({"ﬀ": "ff", "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl", "\xa0": " "})
PAGE = re.compile(r"(?i)^(?:page|trang|slide)\s+\d+(?:\s*(?:/|of)\s*\d+)?$")
_PLATFORM = r"(?:studeersnel|studocu)"
_DOWNLOADED = r"download(?:e[ \t]*)?d[ \t]+by[ \t]+"
_STAMP = re.compile(
    rf"^[ \t©®|]*(?:{_PLATFORM}[^\w\n]*"
    r"|[li1][o0]m[o0]arcpsd[ \t]*[|il1:][ \t]*\d+[ \t]*"
    rf"|(?:{_PLATFORM}[ \t-]+)?{_DOWNLOADED}[^@\n]{{0,160}}"
    r"(?:\n[ \t]*\(?)?[\w.+-]+@[\w.-]+[ \t)]*)(?:\n|\Z)",
    re.IGNORECASE | re.MULTILINE,
)
_SCAN_SUFFIX = re.compile(
    rf"\bscan[ \t]+to[ \t]+open[ \t]+on[ \t]+{_PLATFORM}[^\w\n]*$",
    re.IGNORECASE | re.MULTILINE,
)


def clean_lecture_text(text: str) -> str:
    text = unicodedata.normalize("NFC", text).translate(LIGATURES)
    # Legacy Vietnamese fonts map the horned U to Latin OI.
    if re.search(r"[ạ-ỹĂăĐđƠơƯư]", text):
        text = text.translate(str.maketrans("Ƣƣ", "Ưư"))
    text = INVISIBLE.sub("", text.replace("\r\n", "\n").replace("\r", "\n"))
    text = _STAMP.sub("", _SCAN_SUFFIX.sub("", text))
    text = re.sub(r"(?i)\b(?:e-?mail|e)\s*:\s*[\w.+-]+@[\w.-]+", "", text)
    text = re.sub(r"(?i)\b(?:tel[l]?|cell|phone|mobile|điện thoại|sđt)\s*:\s*"
                  r"\+?\d[\d .()-]{6,}\d(?:[ \t]*\(ext\.? *\d+\))?", "", text)
    # A private-use glyph in the middle of a formula might be an operator.
    # Never silently convert an unknown relationship into a different one.
    text = re.sub(r"(?m)^[ \t]*[\uf0b7\uf0a7\uf0d8][ \t]+(?=\S)", "• ", text)
    text = re.sub(r"(?m)^[ \t]*[\ue000-\uf8ff][ \t]+(?=[^\W\d_]{2})", "• ", text)
    text = BULLET.sub("• ", text)
    text = re.sub(r"(?m)^[ \t]*[═━─_]{5,}[ \t]*$", "", text)
    return re.sub(r"\n{3,}", "\n\n", "\n".join(line.rstrip() for line in text.split("\n"))).strip()


def ensure_readable(text: str) -> None:
    if DAMAGE.search(text) or not any(ch.isalnum() for ch in text):
        raise DocumentParsingException("Unreadable glyphs in extracted text. Export a searchable PDF or DOCX.")


def clean_pages(pages: list[tuple[int, str]]) -> list[tuple[int, str]]:
    """Remove repeated PDF margins only, retaining original physical page numbers."""
    lines = [(number, clean_lecture_text(body).splitlines()) for number, body in pages]
    edges = Counter()
    for _, rows in lines:
        if len(rows) >= 3:
            edges.update({rows[0], rows[-1]})
    repeated = {line for line, count in edges.items()
                if count >= 3 and count * 3 >= 2 * len(lines) and 4 <= len(line) <= 90
                and not line.isupper() and all(c.isalpha() or c.isspace() for c in line)}
    result = []
    for number, rows in lines:
        kept = [line for i, line in enumerate(rows)
                if not (i in (0, len(rows)-1) and len(rows) >= 3
                        and (line in repeated or PAGE.fullmatch(line)))]
        body = "\n".join(kept).strip()
        if body:
            if DAMAGE.search(body):
                ensure_readable(body)
            result.append((number, body))
    return result
