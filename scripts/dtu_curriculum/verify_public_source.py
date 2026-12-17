"""Check the public DTU lodging outline without redistributing it or sending it to a model."""
import hashlib
import io
import sys
from pathlib import Path

from pypdf import PdfReader, PdfWriter

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "ai-service"))
from app.core.exceptions import DocumentParsingException  # noqa: E402
from app.ingestion.service import _parse_and_chunk_sync  # noqa: E402

SOURCE = "https://files01.duytan.edu.vn/svruploads/dtu-hti-duytan/upload/file/06.2021_KTCN_PSU-49.pdf"
DIGEST = "087e60329e1410fa9dc162552660a7ba46267a080fee5dd15602b39f64877aa0"


def parse(raw: bytes):
    return _parse_and_chunk_sync(raw, "application/pdf", "00000000-0000-4000-8000-000000000001", "gemini")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(f"Supply a local copy of {SOURCE}")
    data = Path(sys.argv[1]).read_bytes()
    assert hashlib.sha256(data).hexdigest() == DIGEST, "DTU source changed. Review the page range."
    try:
        parse(data)
    except DocumentParsingException as exc:
        assert str(exc).startswith("SCOPE_TOO_BROAD")
    else:
        raise AssertionError("Full examination outline was accepted")
    writer = PdfWriter()
    writer.add_page(PdfReader(io.BytesIO(data)).pages[2])
    page = io.BytesIO()
    writer.write(page)
    chunks, text, summary = parse(page.getvalue())
    assert chunks and "RevPAR" in text and summary["total_pages"] == 1
    assert any("ADR" in item["heading"] for item in summary["outline"])
    print("Rejected whole outline. Page 3:", len(chunks), "chunks,", len(summary["outline"]), "headings")
