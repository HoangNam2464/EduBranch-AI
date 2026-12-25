"""Regression checks for source layout, page boundaries and lecture scope."""
import io

import pytest
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject
from reportlab.pdfgen.canvas import Canvas

from app.core.exceptions import DocumentParsingException
from app.ingestion.layout import table_text
from app.ingestion.lecture_scope import inspect_and_enforce_lecture_scope
from app.ingestion.parser import DocumentParser
from app.ingestion.text_quality import clean_lecture_text


def test_ruled_pdf_rows_keep_labels_and_prose():
    writer = PdfWriter()
    page = writer.add_blank_page(width=500, height=500)
    font = DictionaryObject({NameObject("/Type"): NameObject("/Font"),
                             NameObject("/Subtype"): NameObject("/Type1"),
                             NameObject("/BaseFont"): NameObject("/Helvetica")})
    page[NameObject("/Resources")] = DictionaryObject({
        NameObject("/Font"): DictionaryObject({NameObject("/F1"): writer._add_object(font)})
    })
    stream = DecodedStreamObject()
    stream.set_data(b"""50 200 400 120 re S 250 200 m 250 320 l S
50 240 m 450 240 l S 50 280 m 450 280 l S
BT /F1 12 Tf 60 360 Td (Lecture outcomes) Tj ET
BT /F1 12 Tf 60 300 Td (Outcome) Tj 200 0 Td (Topics) Tj ET
BT /F1 12 Tf 60 260 Td (CLO.1) Tj 200 0 Td (A and B) Tj ET
BT /F1 12 Tf 60 220 Td (CLO.2) Tj 200 0 Td (C) Tj ET
BT /F1 12 Tf 60 150 Td (Conclusion) Tj ET""")
    page[NameObject("/Contents")] = writer._add_object(stream)
    buf = io.BytesIO()
    writer.write(buf)
    text = DocumentParser().parse_bytes(buf.getvalue(), "application/pdf")
    assert text.startswith("Lecture outcomes")
    assert "Outcome: CLO.1 | Topics: A and B" in text
    assert "Outcome: CLO.2 | Topics: C" in text
    assert text.endswith("Conclusion")


def test_table_with_merged_title_and_wrapped_cells():
    text = table_text([["Kế hoạch", None], ["Chủ\nđề", "Thời lượng"],
                       ["Quản trị vốn\nlưu động", "6 giờ"]])
    assert text == "Kế hoạch\n\nChủ đề: Quản trị vốn lưu động | Thời lượng: 6 giờ"
    assert table_text([["1", "2"], ["3", "4"]]) == "1 | 2\n\n3 | 4"


def test_margin_and_contact_cleanup_preserves_lesson():
    raw = ("CHƢƠNG 1\nTỷ giá\nEmail: test@example.org\nCell: 0900000000\n"
           "Downloaded by Reader (demo@example.org)\nScan to open on Studeersnel\nlOMoARcPSD|123")
    assert clean_lecture_text(raw) == "CHƯƠNG 1\nTỷ giá"


def test_short_excerpt_is_distinct_from_multiple_chapters():
    body = "Chương 1. Cơ sở\n1. Khái niệm\n" + "Nội dung bài học. " * 80 + "\n2. Ví dụ\n"
    assert inspect_and_enforce_lecture_scope(body, total_pages=4)["scope_status"] == "VALID_SINGLE_LECTURE"
    with pytest.raises(DocumentParsingException, match="SCOPE_TOO_BROAD"):
        inspect_and_enforce_lecture_scope(body + "Chương 2. Áp dụng", total_pages=4)


def test_pdf_does_not_promote_first_text_row_to_labels():
    buf = io.BytesIO()
    canvas = Canvas(buf)
    canvas.grid([40, 250, 500], [500, 550, 600, 650])
    rows = [('Alpha', 'North'), ('Beta', 'South'), ('Gamma', 'West')]
    for i, (left, right) in enumerate(rows):
        canvas.drawString(60, 617 - 50 * i, left)
        canvas.drawString(270, 617 - 50 * i, right)
    canvas.save()
    text = DocumentParser().parse_bytes(buf.getvalue(), "application/pdf")
    assert text.splitlines()[::2] == ["Alpha | North", "Beta | South", "Gamma | West"]


def _parse_word(doc):
    buf = io.BytesIO()
    doc.save(buf)
    return DocumentParser().parse_bytes(
        buf.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )


@pytest.mark.parametrize("flag", ["0", "off", "false", "1", "on", "true", None])
def test_word_header_uses_on_off_semantics(flag):
    doc = Document()
    table = doc.add_table(rows=2, cols=2)
    for row, values in zip(table.rows, [("Môn", "Khoa"), ("Kế toán", "Kinh tế")]):
        for cell, value in zip(row.cells, values):
            cell.text = value
    mark = OxmlElement("w:tblHeader")
    if flag is not None:
        mark.set(qn("w:val"), flag)
    table.rows[0]._tr.get_or_add_trPr().append(mark)
    text = _parse_word(doc)
    if flag in ("0", "off", "false"):
        assert text == "Môn | Khoa\n\nKế toán | Kinh tế"
    else:
        assert text == "Môn: Kế toán | Khoa: Kinh tế"


def test_word_merge_uses_cell_identity_and_preserves_equal_values():
    doc = Document()
    table = doc.add_table(rows=4, cols=2)
    table.cell(0, 0).merge(table.cell(0, 1)).text = "Tổng quan"
    table.cell(1, 0).merge(table.cell(2, 0)).text = "Tháng 1"
    table.cell(1, 1).text = "Gốc"
    table.cell(2, 1).text = "Lãi"
    for cell in table.rows[3].cells:
        cell.text = "100"
    text = _parse_word(doc)
    assert text.count("Tổng quan") == text.count("Tháng 1") == 1
    assert "Gốc" in text and "Lãi" in text and "100 | 100" in text


@pytest.mark.parametrize("stamp", [
    "IOMoARcPSD|1234567", "1OMoARcPSD : 123", "© Studeersnel — — - ¬",
    "Downloade d by Reader (demo@example.org)", "Downloaded by Reader\r\n(demo@example.org)",
])
def test_cleanup_removes_only_stamp_lines(stamp):
    raw = f"Bài 1\n{stamp}\nNghiên cứu về Studocu\nKết quả 750 triệu đồng."
    cleaned = clean_lecture_text(raw)
    assert cleaned == "Bài 1\nNghiên cứu về Studocu\nKết quả 750 triệu đồng."
    assert clean_lecture_text(cleaned) == cleaned


def test_scan_prompt_keeps_preceding_text():
    assert clean_lecture_text("Giá 120 Scan to open on Studeersnel") == "Giá 120"
    assert clean_lecture_text("Studocu là một ví dụ.") == "Studocu là một ví dụ."


def test_native_stamp_does_not_truncate_ocr_body(monkeypatch):
    buf = io.BytesIO()
    canvas = Canvas(buf)
    canvas.drawString(30, 30, "Downloaded by Reader (demo@example.org)")
    canvas.drawString(30, 15, "lOMoARcPSD|123")
    canvas.save()
    body = "Bài đọc\nNghiên cứu về Studocu và dữ liệu\nKết quả là 750 triệu đồng."
    monkeypatch.setattr(
        "app.ingestion.ocr_engine.ocr_pil_image",
        lambda image: (body + "\nIOMoARcPSD|123", "test"),
    )
    assert DocumentParser().parse_bytes(buf.getvalue(), "application/pdf") == body


@pytest.mark.parametrize("title", [
    "MỤC LỤC CHƯƠNG 1", "Table of Contents – Chapter 1", "Mục lục:", "",
])
def test_numbered_contents_are_not_a_lecture(title):
    entries = "\n".join(f"{i}. Các chỉ tiêu trong kinh tế ........ {i}" for i in range(1, 40))
    with pytest.raises(DocumentParsingException, match="SCOPE_TOO_BROAD"):
        inspect_and_enforce_lecture_scope(f"Chương 1. Kinh tế\n{title}\n{entries}", total_pages=2)


def test_lecture_with_contents_and_body_is_valid():
    text = "Bài giảng 1\nMục lục\n1. Khái niệm ... 2\n2. Ví dụ ... 3\n"
    text += "Kinh tế học nghiên cứu việc phân bổ nguồn lực khan hiếm.\n" * 8
    assert inspect_and_enforce_lecture_scope(text, total_pages=3)["scope_status"] == "VALID_SINGLE_LECTURE"
