"""
Unit tests for Hybrid OCR Engine and Single-Lecture Scope Guard.
"""

import io
import pytest
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from app.core.exceptions import DocumentParsingException
from app.ingestion.lecture_scope import (
    MAX_LECTURE_PAGES,
    inspect_and_enforce_lecture_scope,
    resolve_sla_target_seconds,
)
from app.ingestion.parser import DocumentParser


def _make_scanned_pdf_with_raster_text(lines: list[str], num_pages: int = 1) -> bytes:
    """Create an image-only PDF (zero native PDF text operators) by embedding a PIL bitmap."""
    from PIL import Image, ImageDraw, ImageFont

    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 26)
    except Exception:
        font = ImageFont.load_default()

    for p in range(num_pages):
        img = Image.new("RGB", (1200, 1600), "white")
        draw = ImageDraw.Draw(img)
        y = 100
        for line in lines:
            draw.text((80, y), f"{line} (Page {p + 1})", fill="black", font=font)
            y += 60
        img_buf = io.BytesIO()
        img.save(img_buf, format="PNG")
        img_buf.seek(0)
        from reportlab.lib.utils import ImageReader

        c.drawImage(ImageReader(img_buf), 0, 0, width=A4[0], height=A4[1])
        c.showPage()
    c.save()
    return buf.getvalue()


def test_scanned_pdf_triggers_ocr_fallback_and_progress_callback():
    pdf_bytes = _make_scanned_pdf_with_raster_text(
        [
            "DUY TAN UNIVERSITY - DATABASE SYSTEMS LECTURE 06",
            "Two Phase Locking and Deadlock Detection 40P01",
            "Transaction T1 locks Row A while Transaction T2 locks Row B",
        ],
        num_pages=2,
    )
    progress_events: list[tuple[int, int, bool]] = []
    parser = DocumentParser(
        max_pdf_pages=MAX_LECTURE_PAGES,
        enable_ocr=True,
        progress_cb=lambda cur, tot, ocr: progress_events.append((cur, tot, ocr)),
    )

    extracted = parser.parse_bytes(pdf_bytes, "application/pdf")
    assert "DUY TAN" in extracted.upper() or "DATABASE" in extracted.upper()
    assert "40P01" in extracted
    assert parser.last_extraction_result is not None
    assert parser.last_extraction_result.extraction_mode == "OCR_FULL"
    assert parser.last_extraction_result.ocr_pages == 2
    assert progress_events == [(1, 2, True), (2, 2, True)]


def test_scope_guard_rejects_multi_chapter_compilation():
    multi_chapter_text = (
        "Chương 1: Tổng quan về Kiến trúc Hệ thống Phân tán\n"
        + ("Nội dung lý thuyết chi tiết về mô hình client-server và đồng bộ hóa tiến trình mạng. " * 20)
        + "\n\nChương 2: Giao thức Đồng thuận Raft và Paxos\n"
        + ("Phân tích bầu chọn leader, nhân bản nhật ký trạng thái và xử lý phân mảnh mạng. " * 20)
    )
    with pytest.raises(DocumentParsingException, match="SCOPE_TOO_BROAD"):
        inspect_and_enforce_lecture_scope(multi_chapter_text, filename="giao-trinh-he-phan-tan.pdf", total_pages=18)


def test_scope_guard_rejects_excessive_page_count():
    with pytest.raises(DocumentParsingException, match="SCOPE_TOO_BROAD"):
        inspect_and_enforce_lecture_scope(
            "Bài giảng dài vượt chuẩn cho phép. " * 50,
            filename="full-book.pdf",
            total_pages=MAX_LECTURE_PAGES + 5,
        )


def test_scope_guard_accepts_focused_university_lecture_and_extracts_outline():
    lecture_text = """# Bài giảng 06: Quản lý Giao dịch Đồng thời và Xử lý Bế tắc (Deadlock)
## 1. Nguyên lý ACID và Mức cô lập Giao dịch (Isolation Levels)
Trong PostgreSQL, mức Read Committed và Serializable kiểm soát hiện tượng đọc bẩn và xung đột ghi giữa các phiên đồng thời.
## 2. Cơ chế Khóa hai pha (Two-Phase Locking) và Mã lỗi SQLSTATE 40P01
Khi hai giao dịch giữ khóa dòng theo thứ tự ngược nhau trên bảng `enrollments` và `sections`, đồ thị chờ (Wait-For Graph) xuất hiện chu trình.
### 2.1 Chiến lược sắp xếp thứ tự khóa (Lock Ordering) và Retry Idempotent
Ứng dụng cần khóa tài nguyên theo thứ tự khóa chính tăng dần và gắn khóa chống trùng lặp (Idempotency Key) trước khi thử lại giao dịch.
"""
    meta = inspect_and_enforce_lecture_scope(
        lecture_text,
        filename="CMU-CS303-Bai-06-Deadlock.docx",
        total_pages=6,
    )
    assert meta["scope_status"] == "VALID_SINGLE_LECTURE"
    assert "Bài giảng 06" in meta["detected_title"]
    assert len(meta["outline"]) >= 3
    assert len(meta["key_concepts"]) >= 2
    assert resolve_sla_target_seconds("NATIVE_TEXT") == 15
    assert resolve_sla_target_seconds("OCR_HYBRID") == 60
    assert resolve_sla_target_seconds("OCR_FULL") == 90


@pytest.mark.parametrize("text", [
    "Chương IV. Xử lý giao dịch\nTổng quan, lý thuyết và bài tập",
    "Chapter 1\nIntro\nChapter 2\nQueries",
    "Bài giảng 01. Mô hình dữ liệu\nBài giảng 02. Truy vấn",
])
def test_rejects_combined_lessons_even_for_short_files(text):
    with pytest.raises(DocumentParsingException, match="SCOPE_TOO_BROAD"):
        inspect_and_enforce_lecture_scope(text)


@pytest.mark.asyncio
async def test_scope_model_does_not_receive_unbounded_documents():
    from unittest.mock import AsyncMock
    from app.ingestion.lecture_scope import check_semantic_scope

    provider = AsyncMock()
    provider.generate_structured.return_value = {"scope": "BROAD"}
    with pytest.raises(DocumentParsingException, match="SCOPE_TOO_BROAD"):
        await check_semantic_scope("a" * 65_000, provider)
    assert len(provider.generate_structured.call_args.kwargs["prompt"]) < 4300
    provider.generate_structured.return_value = {"scope": "SINGLE", "concepts": ["Database design", "invented"]}
    assert await check_semantic_scope("Lecture 3. Database design", provider, timeout_seconds=150) == ["Database design"]
    assert provider.generate_structured.call_args.kwargs["timeout_seconds"] == 150
    provider.generate_structured.return_value = {}
    with pytest.raises(ValueError):
        await check_semantic_scope("incomplete result", provider)


def test_focus_keeps_numbered_exercises_and_dotted_academic_headings():
    result = inspect_and_enforce_lecture_scope(
        "Bài giảng 4. Tính doanh thu\n1.3.1. ADR\nBài 1: Tính ADR\nBài 2: Đổi giá phòng"
    )
    assert result["scope_status"] == "VALID_SINGLE_LECTURE"
    assert any(item["heading"] == "1.3.1. ADR" for item in result["outline"])
