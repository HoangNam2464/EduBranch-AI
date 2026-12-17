"""
Trường Đại học Duy Tân (Duy Tan University — DTU) Authentic Undergraduate Single-Lecture Pack Builder.

Generates multi-page, university-rigor single-lecture documents (PDF digital text,
PDF scanned raster image for live OCR verification, and structured DOCX with tables)
across DTU's major schools & programs:
  1. CMU-CS303 (SET / CMU): Hệ quản trị Cơ sở dữ liệu — Bài giảng 06: Strict 2PL, Wait-For Graph & Deadlock 40P01 (PDF)
  2. CMU-SE403 (SET / CMU): Kiến trúc và Thiết kế Phần mềm — Bài giảng 08: Saga, Transactional Outbox & Circuit Breaker (DOCX)
  3. SEC-302   (SET / ATTT): An ninh mạng và Ứng cứu Sự cố — Bài giảng 05: Ứng cứu Xâm nhập theo NIST SP 800-61r2 (SCANNED PDF for OCR)
  4. MGT-302   (SBE / PSU): Quản trị Chuỗi cung ứng & Logistics — Bài giảng 07: Safety Stock, ROP & Bullwhip Effect (PDF)
  5. FIN-301   (SBE / PSU): Quản trị Tài chính Doanh nghiệp — Bài giảng 09: WACC, Hệ số ICR & Tái cơ cấu Thanh khoản (DOCX)
  6. LAW-304   (Khoa Luật): Pháp luật Hợp đồng Thương mại — Bài giảng 07: Bất khả kháng (Đ.156 BLDS) & Chế tài Thương mại (PDF)
  7. NUR-301   (CMP / Điều dưỡng): Điều dưỡng Cấp cứu — Bài giảng 03: Phân loại Cấp cứu ESI 5 mức & Bàn giao SBAR (DOCX)
  8. HOS-302   (HTi / PSU): Quản trị Vận hành Khách sạn — Bài giảng 06: Mô hình Overbooking, RevPAR & Phục hồi Dịch vụ (DOCX)
  9. NEGATIVE-SCOPE-TEST: Giáo trình gộp 4 chương (PDF) — verifies automatic cancellation (`SCOPE_TOO_BROAD`).

Nội dung do nhóm biên soạn theo khung chương trình các khoa của ĐH Duy Tân để kiểm thử.
Không phải bài giảng chính thức của trường; giảng viên cần rà soát trước khi dùng cho lớp thật.
"""

from __future__ import annotations

import io
import json
from html import escape
from pathlib import Path
from typing import Any

from docx import Document
from PIL import Image, ImageDraw, ImageFont
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _resolve_vn_font_paths() -> tuple[str, str]:
    regular_candidates = [
        "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    bold_candidates = [
        "C:/Windows/Fonts/arialbd.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    reg = next(p for p in regular_candidates if Path(p).is_file())
    bold = next(p for p in bold_candidates if Path(p).is_file())
    return reg, bold


_FONTS_REGISTERED = False


def _ensure_reportlab_fonts() -> None:
    global _FONTS_REGISTERED
    if _FONTS_REGISTERED:
        return
    reg, bold = _resolve_vn_font_paths()
    pdfmetrics.registerFont(TTFont("DTUSans", reg))
    pdfmetrics.registerFont(TTFont("DTUSansBold", bold))
    _FONTS_REGISTERED = True


def render_digital_pdf(spec: dict[str, Any]) -> bytes:
    _ensure_reportlab_fonts()
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=46,
        rightMargin=46,
        topMargin=46,
        bottomMargin=46,
        title=spec["title"],
        author="Trường Đại học Duy Tân (DTU)",
    )

    st_school = ParagraphStyle("school", fontName="DTUSansBold", fontSize=10, leading=14, textColor=colors.HexColor("#1E3A8A"), spaceAfter=4)
    st_title = ParagraphStyle("title", fontName="DTUSansBold", fontSize=15, leading=21, textColor=colors.HexColor("#0F172A"), spaceAfter=8)
    st_meta = ParagraphStyle("meta", fontName="DTUSans", fontSize=9.5, leading=14, textColor=colors.HexColor("#475569"), spaceAfter=14)
    st_h1 = ParagraphStyle("h1", fontName="DTUSansBold", fontSize=12.5, leading=18, textColor=colors.HexColor("#0F172A"), spaceBefore=12, spaceAfter=6)
    st_h2 = ParagraphStyle("h2", fontName="DTUSansBold", fontSize=11, leading=16, textColor=colors.HexColor("#1E293B"), spaceBefore=8, spaceAfter=4)
    st_body = ParagraphStyle("body", fontName="DTUSans", fontSize=10.5, leading=16, textColor=colors.HexColor("#1E293B"), spaceAfter=7)
    st_cell_hdr = ParagraphStyle("cell_hdr", fontName="DTUSansBold", fontSize=9.5, leading=13, textColor=colors.HexColor("#0F172A"))
    st_cell = ParagraphStyle("cell", fontName="DTUSans", fontSize=9.2, leading=13, textColor=colors.HexColor("#1E293B"))

    flow: list[Any] = [
        Paragraph(escape(f"HỌC LIỆU THỬ NGHIỆM · KHÔNG PHẢI TÀI LIỆU CHÍNH THỨC · {spec['faculty'].upper()}"), st_school),
        Paragraph(escape(spec["title"]), st_title),
        Paragraph(
            escape(
                f"Mã thử nghiệm: {spec['course_code']} — {spec['course_name']} · Thời lượng: 03 tiết lý thuyết & thảo luận tình huống · Lưu hành nội bộ bậc Đại học"
            ),
            st_meta,
        ),
    ]

    for sec in spec["sections"]:
        flow.append(Paragraph(escape(sec["heading"]), st_h1))
        for para in sec.get("paragraphs", []):
            flow.append(Paragraph(escape(para), st_body))
        for sub in sec.get("subsections", []):
            flow.append(Paragraph(escape(sub["heading"]), st_h2))
            for para in sub.get("paragraphs", []):
                flow.append(Paragraph(escape(para), st_body))
        if "table" in sec:
            tbl_data = []
            headers = sec["table"]["headers"]
            tbl_data.append([Paragraph(escape(h), st_cell_hdr) for h in headers])
            for row in sec["table"]["rows"]:
                tbl_data.append([Paragraph(escape(str(cell)), st_cell) for cell in row])
            col_width = (A4[0] - 92) / len(headers)
            t = Table(tbl_data, colWidths=[col_width] * len(headers))
            t.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#EFF6FF")),
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("TOPPADDING", (0, 0), (-1, -1), 5),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                        ("LEFTPADDING", (0, 0), (-1, -1), 6),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                    ]
                )
            )
            flow.append(Spacer(1, 4))
            flow.append(t)
            flow.append(Spacer(1, 8))
        if sec.get("page_break_after"):
            flow.append(PageBreak())

    doc.build(flow)
    return buf.getvalue()


def render_docx(spec: dict[str, Any]) -> bytes:
    doc = Document()
    doc.add_paragraph(f"HỌC LIỆU THỬ NGHIỆM · KHÔNG PHẢI TÀI LIỆU CHÍNH THỨC · {spec['faculty'].upper()}")
    doc.add_heading(spec["title"], level=1)
    doc.add_paragraph(
        f"Mã thử nghiệm: {spec['course_code']} — {spec['course_name']} | Phạm vi: Tài liệu 01 bài giảng chuyên đề bậc Đại học"
    )

    for sec in spec["sections"]:
        doc.add_heading(sec["heading"], level=2)
        for para in sec.get("paragraphs", []):
            doc.add_paragraph(para)
        for sub in sec.get("subsections", []):
            doc.add_heading(sub["heading"], level=3)
            for para in sub.get("paragraphs", []):
                doc.add_paragraph(para)
        if "table" in sec:
            headers = sec["table"]["headers"]
            rows = sec["table"]["rows"]
            table = doc.add_table(rows=1, cols=len(headers))
            table.style = "Table Grid"
            for cell, h in zip(table.rows[0].cells, headers):
                cell.text = h
            for row in rows:
                row_cells = table.add_row().cells
                for cell, val in zip(row_cells, row):
                    cell.text = str(val)

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def render_scanned_ocr_pdf(spec: dict[str, Any]) -> bytes:
    """
    Render a genuine image-only scanned PDF (0 native PDF text streams) by drawing
    each lecture page onto a high-resolution A4 bitmap and embedding as page images.
    Used to test the real CPU OCR pipeline and page-by-page OCR progress bar.
    """
    from reportlab.pdfgen import canvas

    reg_path, bold_path = _resolve_vn_font_paths()
    f_hdr = ImageFont.truetype(bold_path, 22)
    f_title = ImageFont.truetype(bold_path, 28)
    f_h1 = ImageFont.truetype(bold_path, 24)
    f_body = ImageFont.truetype(reg_path, 21)

    def wrap_line(text: str, max_chars: int = 80) -> list[str]:
        words = text.split()
        lines: list[str] = []
        cur: list[str] = []
        cur_len = 0
        for w in words:
            if cur and cur_len + 1 + len(w) > max_chars:
                lines.append(" ".join(cur))
                cur = [w]
                cur_len = len(w)
            else:
                cur.append(w)
                cur_len += len(w) + (1 if cur_len else 0)
        if cur:
            lines.append(" ".join(cur))
        return lines

    buf = io.BytesIO()
    pdf_canvas = canvas.Canvas(buf, pagesize=A4)

    for page_idx, sec in enumerate(spec["sections"], start=1):
        img = Image.new("RGB", (1240, 1754), (252, 252, 250))
        draw = ImageDraw.Draw(img)
        y = 70
        draw.text((75, y), f"DEMO - NOT OFFICIAL DTU MATERIAL - {spec['faculty']}", fill=(30, 58, 138), font=f_hdr)
        y += 42
        if page_idx == 1:
            for tline in wrap_line(spec["title"], 62):
                draw.text((75, y), tline, fill=(15, 23, 42), font=f_title)
                y += 40
            y += 14
        for hline in wrap_line(sec["heading"], 68):
            draw.text((75, y), hline, fill=(15, 23, 42), font=f_h1)
            y += 36
        y += 10
        for para in sec.get("paragraphs", []):
            for line in wrap_line(para, 82):
                draw.text((75, y), line, fill=(30, 41, 59), font=f_body)
                y += 31
            y += 14
        for sub in sec.get("subsections", []):
            for sline in wrap_line(sub["heading"], 72):
                draw.text((75, y), sline, fill=(15, 23, 42), font=f_h1)
                y += 34
            for para in sub.get("paragraphs", []):
                for line in wrap_line(para, 82):
                    draw.text((75, y), line, fill=(30, 41, 59), font=f_body)
                    y += 31
                y += 12
        draw.text((75, 1670), f"{spec['course_code']} - Trang scan {page_idx}/{len(spec['sections'])}", fill=(100, 116, 139), font=f_hdr)

        img_buf = io.BytesIO()
        img.save(img_buf, format="PNG")
        img_buf.seek(0)
        pdf_canvas.drawImage(ImageReader(img_buf), 0, 0, width=A4[0], height=A4[1])
        pdf_canvas.showPage()

    pdf_canvas.save()
    return buf.getvalue()


DTU_LECTURES: list[dict[str, Any]] = [
    {
        "filename": "CMU-CS303-Bai-06-Dieu-khien-Dong-thoi-2PL-va-Deadlock-40P01.pdf",
        "format": "pdf",
        "faculty": "Trường Công nghệ & Kỹ thuật — Chương trình CMU",
        "course_code": "CMU-CS303",
        "course_name": "Hệ quản trị Cơ sở dữ liệu",
        "title": "Bài giảng 06: Điều khiển Đồng thời bằng Khóa hai pha (Strict 2PL), Phát hiện Bế tắc (SQLSTATE 40P01) và Giao dịch Idempotent",
        "topic_hint": "Xử lý xung đột khóa chéo và lỗi bế tắc SQLSTATE 40P01 khi hai phiên đồng thời cập nhật chỉ tiêu lớp học phần trong PostgreSQL",
        "sections": [
            {
                "heading": "1. Mô hình cô lập MVCC và tranh chấp khóa ghi trong PostgreSQL",
                "paragraphs": [
                    "Trong hệ quản trị cơ sở dữ liệu PostgreSQL, cơ chế kiểm soát đồng thời đa phiên bản (MVCC — Multi-Version Concurrency Control) cho phép truy vấn SELECT không chặn thao tác UPDATE. Tuy nhiên, khi nhiều giao dịch đồng thời cập nhật hoặc khóa tường minh cùng một tập bản ghi bằng SELECT ... FOR UPDATE, bộ quản lý khóa dòng (Row-Level Lock Manager) áp dụng cơ chế Khóa hai pha nghiêm ngặt (Strict Two-Phase Locking — Strict 2PL): mọi khóa độc quyền (Exclusive Lock) phải được giữ cho tới khi giao dịch thực thi COMMIT hoặc ROLLBACK.",
                    "Ở mức cô lập mặc định Read Committed, nếu giao dịch T2 cố cập nhật một dòng đang bị T1 giữ khóa, T2 phải chờ T1 kết thúc rồi mới đánh giá lại điều kiện WHERE trên phiên bản bản ghi mới nhất (Read-Eval-Write). Sai lầm phổ biến của sinh viên khi lập trình nghiệp vụ đăng ký tín chỉ là đọc sĩ số bằng SELECT thường ở đầu giao dịch rồi mới UPDATE cuối giao dịch, dẫn tới hiện tượng Lost Update hoặc vượt trần sĩ số lớp (Capacity Overrun)."
                ],
                "subsections": [
                    {
                        "heading": "1.1 Điều kiện hình thành đồ thị chờ chu trình (Wait-For Graph Cycle)",
                        "paragraphs": [
                            "Bế tắc (Deadlock) xảy ra khi tồn tại chu trình có hướng trên đồ thị chờ G = (V, E). Xét bài toán hoán đổi nhóm thực hành giữa hai lớp học phần S101 (còn 1 chỗ) và S102 (đã đầy 35/35 chỗ): Phiên A khóa dòng S101 trước rồi yêu cầu khóa S102; đồng thời Phiên B khóa dòng S102 trước rồi yêu cầu khóa S101. Sau khoảng thời gian deadlock_timeout (mặc định 1000ms), tiến trình kiểm tra của PostgreSQL phát hiện chu trình A -> B -> A và hủy bỏ một phiên nạn nhân với mã lỗi SQLSTATE 40P01 (deadlock_detected)."
                        ]
                    }
                ],
                "table": {
                    "headers": ["Chiến lược xử lý", "Cơ chế kỹ thuật", "Độ trễ dưới tải cao", "Rủi ro vận hành cần kiểm soát"],
                    "rows": [
                        ["Canonical Lock Ordering", "Sắp xếp ID tài nguyên tăng dần (ORDER BY section_id) trước SELECT FOR UPDATE", "Thấp (chờ tuần tự có thứ tự)", "Phải biết trước toàn bộ tập khóa từ đầu giao dịch; dễ bỏ sót khóa phụ thuộc ngoại"],
                        ["Serializable Snapshot (SSI)", "Mức cô lập SERIALIZABLE phát hiện rw-antidependency, trả mã lỗi 40001", "Trung bình - Cao khi tỷ lệ xung đột > 15%", "Tỷ lệ hủy giao dịch tăng vọt nếu thiếu cơ chế Retry có Exponential Backoff + Jitter"],
                        ["NOWAIT / SKIP LOCKED", "Trả lỗi 55P03 ngay lập tức hoặc bỏ qua hàng đang khóa", "Rất thấp (< 5ms)", "Không phù hợp khi bắt buộc khóa đúng cặp lớp cụ thể; dễ báo hết chỗ giả tạo"],
                        ["Idempotent Application Retry", "Lưu khóa chống trùng (idempotency_key) trong bảng trạng thái cùng transaction", "Tăng 15-40ms mỗi vòng thử lại", "Nếu mất kết nối sau COMMIT mà không kiểm tra idempotency_key sẽ gây ghi danh kép"]
                    ]
                }
            },
            {
                "heading": "2. Quy trình thiết kế giao dịch hoán đổi nhiều bước an toàn",
                "paragraphs": [
                    "Một quy trình giao dịch đạt chuẩn sản xuất trên PostgreSQL phải giải quyết liên hoàn 4 tầng quyết định kỹ thuật: (1) Chuẩn hóa thứ tự chiếm giữ khóa dòng giữa bảng lớp học phần và bảng đăng ký; (2) Tái xác minh ràng buộc sức chứa (enrolled_count < max_capacity) ngay sau khi chiếm được khóa để tránh dữ liệu cũ (stale snapshot); (3) Phân biệt mã lỗi có thể thử lại (40P01 deadlock_detected, 40001 serialization_failure) với lỗi ràng buộc nghiệp vụ không được thử lại (23505 unique_violation, 23514 check_violation); và (4) Đối soát khóa Idempotency khi client gặp timeout mạng không rõ COMMIT đã thành công hay chưa.",
                    "Khi kiểm toán sau sự cố (Post-Incident Audit), việc chỉ kiểm tra tổng sĩ số lớp bằng tổng số lượt đăng ký là chưa đủ: nếu hai giao dịch thử lại không có khóa Idempotency hoặc đọc nhầm trạng thái trung gian, tổng số chỗ vẫn có thể khớp trần nhưng sinh viên bị gán sai nhóm thực hành hoặc mất lượt đăng ký gốc."
                ]
            }
        ],
    },
    {
        "filename": "CMU-SE403-Bai-08-Saga-Outbox-va-Circuit-Breaker-Microservices.docx",
        "format": "docx",
        "faculty": "Trường Công nghệ & Kỹ thuật — Khoa Kỹ thuật Phần mềm CMU",
        "course_code": "CMU-SE403",
        "course_name": "Kiến trúc và Thiết kế Phần mềm",
        "title": "Bài giảng 08: Quản lý Giao dịch Phân tán bằng Mẫu Saga, Transactional Outbox và Bộ ngắt mạch (Circuit Breaker)",
        "topic_hint": "Xử lý mất nhất quán dữ liệu giữa Order Service, Inventory Service và Payment Gateway khi dịch vụ thanh toán phản hồi chậm vượt ngưỡng timeout",
        "sections": [
            {
                "heading": "1. Giới hạn của Giao thức Cam kết Hai pha (2PC) và Mẫu thiết kế Saga",
                "paragraphs": [
                    "Trong kiến trúc Microservices, mỗi dịch vụ sở hữu cơ sở dữ liệu độc lập (Database-per-Service). Việc sử dụng giao thức XA / Two-Phase Commit (2PC) xuyên qua mạng HTTP/gRPC làm giảm nghiêm trọng tính sẵn sàng do khóa đồng bộ kéo dài và điểm lỗi đơn tại bộ điều phối. Mẫu thiết kế Saga thay thế giao dịch toàn cục bằng chuỗi các giao dịch cục bộ T1, T2, ..., Tn kèm theo các giao dịch bù trừ (Compensating Transactions) C1, C2, ..., C(n-1) chạy ngược thứ tự khi một bước trung gian thất bại.",
                    "Kiến trúc sư phần mềm phải lựa chọn giữa hai mô hình điều phối: Choreography (các dịch vụ tự lắng nghe sự kiện qua Message Broker, giảm phụ thuộc trung tâm nhưng khó truy vết chu trình sự kiện khi có từ 4 dịch vụ trở lên) và Orchestration (một Saga Orchestrator duy trì máy trạng thái hữu hạn bền vững, dễ kiểm soát timeout và thứ tự bù trừ nhưng đòi hỏi thiết kế chịu lỗi cao cho chính Orchestrator)."
                ],
                "table": {
                    "headers": ["Thành phần mẫu", "Vấn đề giải quyết", "Điều kiện kích hoạt", "Đánh đổi kiến trúc (Trade-offs)"],
                    "rows": [
                        ["Transactional Outbox", "Tránh lỗi Dual-Write khi ghi DB thành công nhưng gửi Kafka/RabbitMQ thất bại", "Ghi sự kiện vào bảng outbox_events trong cùng ACID transaction nghiệp vụ", "Độ trễ phát tán sự kiện tăng 50-200ms; consumer bắt buộc xử lý Idempotent (At-least-once)"],
                        ["Semantic Lock & Pivot Step", "Ngăn giao dịch khác tiêu thụ tài nguyên đang chờ thanh toán", "Đánh dấu trạng thái PENDING_RESERVATION trước bước chốt (Pivot Transaction)", "Cần cơ chế TTL / Reaper giải phóng tồn kho treo nếu Orchestrator sập giữa chừng"],
                        ["Circuit Breaker", "Ngăn hiệu ứng thác đổ (Cascading Failure) khi dịch vụ đích suy giảm", "Tỷ lệ lỗi hoặc timeout vượt ngưỡng (ví dụ >= 50% trong cửa sổ trượt 20 request)", "Trạng thái OPEN từ chối nhanh yêu cầu mới; cần chế độ HALF-OPEN thăm dò khôi phục"]
                    ]
                }
            },
            {
                "heading": "2. Xử lý bất định mạng ở bước Pivot và đối soát giao dịch bù trừ",
                "paragraphs": [
                    "Nguy cơ nghiêm trọng nhất trong Saga xảy ra tại bước Pivot (ví dụ gọi cổng thanh toán bên thứ ba): Order Service gặp lỗi Read Timeout sau 5 giây nên kích hoạt giao dịch bù trừ hoàn trả tồn kho, nhưng thực tế cổng thanh toán đã trừ tiền khách hàng ở giây thứ 4.8. Để ngăn sai lệch tài chính, trước khi phát lệnh giải phóng tồn kho, Orchestrator phải truy vấn trạng thái đối soát với khóa Idempotency của lệnh thanh toán hoặc chuyển đơn sang trạng thái VERIFICATION_PENDING chờ webhook xác nhận."
                ]
            }
        ],
    },
    {
        "filename": "SEC-302-Bai-05-Ung-cuu-Su-co-Xam-nhap-NIST-800-61r2-SCAN.pdf",
        "format": "scanned_pdf",
        "faculty": "Truong Cong nghe & Ky thuat - Khoa An toan Thong tin",
        "course_code": "SEC-302",
        "course_name": "An ninh mạng và Ứng cứu Sự cố",
        "title": "Bai giang 05: Quy trinh Ung cuu Su co Xam nhap Mang Doanh nghiep theo NIST SP 800-61r2 va Co lap Ma doc",
        "topic_hint": "Quyết định cô lập máy chủ xác thực nội bộ và bảo toàn chứng cứ bộ nhớ RAM khi phát hiện kết nối C2 bất thường lúc rạng sáng",
        "sections": [
            {
                "heading": "1. Vong doi 4 giai doan Ung cuu Su co theo NIST SP 800-61r2",
                "paragraphs": [
                    "Khung tieu chuan NIST SP 800-61 Revision 2 chia quy trinh ung cuu su co an ninh mang thanh 4 pha lien ket chat che: (1) Preparation - Chuan bi cong cu giam sat EDR, SIEM va ban sao luu bat bien; (2) Detection and Analysis - Phat hien va phan tich chi dau xam nhap IoC tu nhat ky DNS, NetFlow va canh bao tien trinh; (3) Containment, Eradication and Recovery - Co lap, triet tieu nguyen nhan goc va khoi phuc dich vu; (4) Post-Incident Activity - Rut kinh nghiem va cap nhat luat phat hien.",
                    "Sai lam nghiem trong nhat cua doi van hanh SOC khi phat hien may chu bi chiem quyen la rut day mang hoac tat nguon may chu ngay lap tuc. Hanh dong tat nguon lam mat toan bo bang chung bay hoi trong RAM (Volatile Memory) nhu khoa giai ma ransomware, bang ket noi socket dang mo va tien trinh doc hai Fileless Malware chay truc tiep trong bo nho."
                ]
            },
            {
                "heading": "2. Danh doi giua Co lap tuc thi (Short-term Containment) va Thu thap Phap y So",
                "paragraphs": [
                    "Theo thu tu do bay hoi RFC 3227 (Order of Volatility), ky su ung cuu phai thu thap anh bo nho RAM (Memory Dump), bang dinh tuyen va danh sach tien trinh truoc khi dong bang o dia. Tuy nhien, neu kenh Command-and-Control (C2) dang truyen du lieu nhay cam ra ngoai (Data Exfiltration > 50 MB/phut) hoac dang quet SMB de lay lan ngang sang Domain Controller, doi SOC buoc phai ap dung Network Quarantine tai tang Switch/Firewall (chan outbound C2 va SMB 445 nhung giu VLAN quan tri phap y) thay vi tat may."
                ]
            },
            {
                "heading": "3. Xac minh Nguyen nhan goc (Root Cause) truoc khi Khoi phuc San xuat",
                "paragraphs": [
                    "Chi xoa tep doc hai ma khong thu hoi Kerberos Golden Ticket / Refresh Token bi danh cap hoac khong va lo hong leo thang dac quyen ban dau se khien ke tan cong tai xam nhap trong vong vai gio. Qua trinh Eradication bat buoc xoay vong toan bo khoa dich vu lien quan, doi chieu hash anh he thong voi ban chuan (Golden Image) va giam sat tang cuong 72 gio sau khi mo lai luu luong."
                ]
            }
        ],
    },
    {
        "filename": "MGT-302-Bai-07-Ton-kho-An-toan-ROP-va-Bullwhip-Logistics.pdf",
        "format": "pdf",
        "faculty": "Trường Kinh tế & Kinh doanh — Khoa Logistics & Chuỗi cung ứng",
        "course_code": "MGT-302",
        "course_name": "Quản trị Chuỗi cung ứng và Kho vận (Logistics)",
        "title": "Bài giảng 07: Mô hình Tồn kho An toàn dưới Biến động Lead-Time, Điểm đặt hàng lại (ROP) và Kiểm soát Hiệu ứng Roi da (Bullwhip Effect)",
        "topic_hint": "Điều chỉnh chính sách tồn kho an toàn và phân bổ lô hàng lạnh giữa cụm kho Khu công nghiệp Hòa Khánh và Cảng Tiên Sa khi thời gian thông quan biến động",
        "sections": [
            {
                "heading": "1. Định lượng Tồn kho An toàn khi cả Nhu cầu và Thời gian Giao hàng cùng biến động",
                "paragraphs": [
                    "Trong quản trị kho vận hiện đại, giả định thời gian cung ứng (Lead Time — L) cố định dẫn tới thiếu hụt hàng nghiêm trọng khi chuỗi cung ứng gặp tắc nghẽn cảng biển hoặc gián đoạn vận tải lạnh. Khi nhu cầu ngày D ~ N(μ_D, σ_D^2) và thời gian giao hàng L ~ N(μ_L, σ_L^2) độc lập thống kê, độ lệch chuẩn của nhu cầu trong suốt chu kỳ chờ hàng là σ_DL = sqrt(μ_L * σ_D^2 + μ_D^2 * σ_L^2). Mức tồn kho an toàn (Safety Stock) đạt mức phục vụ chu kỳ CSL = 1 - α được xác định bởi SS = z * σ_DL, và điểm đặt hàng lại là ROP = μ_D * μ_L + SS.",
                    "Công thức trên cho thấy biến thiên của Lead Time (σ_L) được nhân bình phương với nhu cầu trung bình (μ_D^2), nghĩa là đối với các mặt hàng tốc độ luân chuyển nhanh (nhóm A theo phân tích ABC-XYZ), chỉ cần độ trễ thông quan lệch chuẩn tăng từ 1 ngày lên 3 ngày thì lượng tồn kho bảo hiểm cần thiết tăng hơn gấp đôi."
                ],
                "table": {
                    "headers": ["Phân nhóm SKU (ABC-XYZ)", "Mức phục vụ mục tiêu (CSL)", "Hệ số z", "Chính sách điều phối kho khuyến nghị"],
                    "rows": [
                        ["AX (Giá trị cao, cầu ổn định)", "98.0%", "2.05", "Giữ tồn kho tập trung (Risk Pooling) + hợp đồng vận chuyển ưu tiên giảm σ_L"],
                        ["AZ (Giá trị cao, cầu thất thường)", "95.0%", "1.65", "Đặt hàng chu kỳ ngắn, chia sẻ dữ liệu POS thời gian thực (VMI/CPFR) để cắt Bullwhip"],
                        ["CX (Giá trị thấp, cầu ổn định)", "99.0%", "2.33", "Tối ưu cỡ lô kinh tế EOQ, tự động phát lệnh bổ sung hai ngăn (Two-Bin System)"],
                        ["CZ (Giá trị thấp, cầu biến động)", "90.0%", "1.28", "Tránh tích trữ dàn trải ở kho nhánh; chỉ chuyển kho ngang (Lateral Transshipment) khi phát sinh đơn"]
                    ]
                }
            },
            {
                "heading": "2. Cơ chế khuếch đại Hiệu ứng Roi da (Bullwhip Effect) và chiến lược Risk Pooling",
                "paragraphs": [
                    "Hiệu ứng Roi da xảy ra khi phương sai đơn đặt hàng tăng dần từ điểm bán lẻ ngược lên nhà phân phối và nhà máy sản xuất do 4 nguyên nhân: (1) Cập nhật dự báo nhu cầu theo trung bình trượt ngắn hạn; (2) Gom lô đặt hàng theo đợt (Order Batching); (3) Đầu cơ tích trữ khi có khuyến mãi giá sỉ; và (4) Đặt hàng phóng đại (Phantom Ordering) khi nhà cung cấp phân bổ hạn ngạch lúc khan hàng.",
                    "Khi một kho khu vực đối mặt nguy cơ đứt gãy nguồn cung ngắn hạn, nhà quản trị chuỗi cung ứng phải cân nhắc giữa điều chuyển ngang khẩn cấp từ kho lân cận (tăng chi phí vận tải chặng ngắn nhưng giữ mức phục vụ SLA hợp đồng B2B) với việc áp dụng cơ chế phân bổ theo nhu cầu lịch sử thực tế thay vì phân bổ theo tỷ lệ đơn đặt hàng mới để triệt tiêu hành vi đặt khống."
                ]
            }
        ],
    },
    {
        "filename": "FIN-301-Bai-09-WACC-Giao-uoc-Tin-dung-ICR-va-Tai-co-cau-Thanh-khoan.docx",
        "format": "docx",
        "faculty": "Trường Kinh tế & Kinh doanh — Khoa Tài chính - Ngân hàng",
        "course_code": "FIN-301",
        "course_name": "Quản trị Tài chính Doanh nghiệp",
        "title": "Bài giảng 09: Cấu trúc Vốn Tối ưu, Chi phí Vốn Bình quân (WACC), Giao ước Hệ số Chi trả Lãi vay (ICR) và Tái cơ cấu Thanh khoản",
        "topic_hint": "Xử lý nguy cơ vi phạm giao ước tín dụng ngân hàng (Debt Covenant ICR < 2.0x) khi lãi suất thả nổi tăng và vòng quay khoản phải thu kéo dài",
        "sections": [
            {
                "heading": "1. Đánh đổi Đòn bẩy Tài chính, Lá chắn Thuế và Rủi ro Kiệt quệ Tài chính",
                "paragraphs": [
                    "Theo lý thuyết đánh đổi cấu trúc vốn (Static Trade-Off Theory), việc gia tăng tỷ trọng nợ vay giúp doanh nghiệp hưởng lợi từ lá chắn thuế của chi phí lãi vay, hạ thấp chi phí sử dụng vốn bình quân gia quyền WACC = (E/V)*Re + (D/V)*Rd*(1 - Tc) ở ngưỡng nợ vừa phải. Tuy nhiên, khi đòn bẩy vượt ngưỡng chịu đựng của dòng tiền hoạt động (EBITDA), phần bù rủi ro tín dụng làm Rd và hệ số Beta có đòn bẩy β_L = β_U * [1 + (1 - Tc)*(D/E)] tăng mạnh.",
                    "Trong các hợp đồng tín dụng trung hạn tại Việt Nam, ngân hàng thương mại thường áp đặt hai giao ước tài chính định kỳ (Maintenance Covenants): Hệ số khả năng thanh toán lãi vay ICR = EBIT / Chi phí lãi vay >= 2.0 lần, và Tỷ lệ Nợ ròng / EBITDA <= 3.5 lần. Vi phạm giao ước (Technical Default) cho phép ngân hàng kích hoạt điều khoản thu hồi nợ trước hạn (Acceleration Clause) hoặc nâng biên độ lãi suất phạt thêm 2.5% - 3.5%/năm."
                ],
                "table": {
                    "headers": ["Giải pháp tái cơ cấu ngắn hạn", "Tác động lên ICR & Thanh khoản", "Chi phí tài chính thực tế", "Hệ quả chiến lược cần lưu ý"],
                    "rows": [
                        ["Bao thanh toán không truy đòi (Non-recourse Factoring)", "Thu tiền ngay 92-95% khoản phải thu để trả bớt nợ vay ngắn hạn, giảm lãi vay kỳ sau", "Chi phí chiết khấu tương đương 11-14%/năm quy đổi", "Thu hẹp biên EBIT kỳ hiện tại do phí chiết khấu; chỉ hiệu quả với khoản phải thu khách hàng hạng A"],
                        ["Đàm phán miễn trừ tạm thời (Covenant Waiver) kèm thế chấp bổ sung", "Ngăn kích hoạt thu hồi nợ chéo (Cross-Default)", "Phí thu xếp Waiver 0.5-1.0% dư nợ + ràng buộc cổ tức = 0", "Mất linh hoạt đầu tư CAPEX mới trong 4 quý tiếp theo"],
                        ["Cắt giảm kỳ tín dụng thương mại khách hàng từ Net-60 xuống Net-30", "Rút ngắn Chu kỳ chuyển đổi tiền mặt (CCC = DIO + DSO - DPO)", "Doanh thu có nguy cơ sụt giảm 8-15% ở nhóm đại lý vừa", "Nếu EBIT giảm nhanh hơn mức giảm lãi vay thì hệ số ICR càng suy yếu thêm"]
                    ]
                }
            },
            {
                "heading": "2. Trình tự ra quyết định ứng phó nguy cơ Technical Default trước kỳ chốt sổ quý",
                "paragraphs": [
                    "Giám đốc tài chính (CFO) không được trì hoãn tới sau ngày chốt báo cáo tài chính mới thông báo cho ngân hàng. Quy trình chuẩn gồm: (1) Chạy mô phỏng dòng tiền 13 tuần (13-Week Cash Flow Forecast) và kiểm tra độ nhạy EBIT dưới các kịch bản thu hồi công nợ; (2) Phân tách tài sản hoạt động cốt lõi khỏi hàng tồn kho chậm luân chuyển để giải phóng vốn lưu động ròng mà không làm đứt doanh thu biên cao; và (3) Chủ động trình gói đề xuất Waiver kèm kế hoạch giảm đòn bẩy khả kiểm chứng trước ngày đo lường Covenant."
                ]
            }
        ],
    },
    {
        "filename": "LAW-304-Bai-07-Bat-kha-khang-va-Che-tai-Vi-pham-Hop-dong-Thuong-mai.pdf",
        "format": "pdf",
        "faculty": "Khoa Luật — Ngành Luật Kinh tế",
        "course_code": "LAW-304",
        "course_name": "Pháp luật Hợp đồng Thương mại và Giải quyết Tranh chấp",
        "title": "Bài giảng 07: Căn cứ Miễn trách nhiệm do Sự kiện Bất khả kháng, Thực hiện Hợp đồng khi Hoàn cảnh Thay đổi Cơ bản và Hệ thống Chế tài Thương mại",
        "topic_hint": "Phân định căn cứ miễn trách nhiệm bất khả kháng với hoàn cảnh thay đổi cơ bản và giới hạn gộp phạt vi phạm 8% cùng bồi thường thiệt hại theo Luật Thương mại",
        "sections": [
            {
                "heading": "1. Ba điều kiện cấu thành Sự kiện Bất khả kháng và Nghĩa vụ Thông báo",
                "paragraphs": [
                    "Theo khoản 1 Điều 156 Bộ luật Dân sự 2015 và Điều 294 Luật Thương mại 2005, một bên vi phạm nghĩa vụ giao hàng chỉ được miễn trách nhiệm khi chứng minh đồng thời 3 yếu tố bắt buộc của sự kiện bất khả kháng: (1) Sự kiện xảy ra một cách khách quan nằm ngoài sự kiểm soát của bên có nghĩa vụ; (2) Không thể lường trước được tại thời điểm giao kết hợp đồng; và (3) Không thể khắc phục được mặc dù đã áp dụng mọi biện pháp cần thiết và khả năng cho phép.",
                    "Biến động tăng giá nguyên liệu đầu vào hoặc việc một nhà cung cấp phụ đơn lẻ chậm giao hàng thông thường KHÔNG đương nhiên là sự kiện bất khả kháng nếu trên thị trường vẫn tồn tại nguồn cung thay thế dù với chi phí cao hơn. Trong trường hợp đó, bên bị ảnh hưởng chỉ có thể viện dẫn Điều 420 Bộ luật Dân sự 2015 về Thực hiện hợp đồng khi hoàn cảnh thay đổi cơ bản (Hardship) để yêu cầu đàm phán lại trong thời hạn hợp lý, chứ không được tự ý ngừng thực hiện hợp đồng trong thời gian đàm phán."
                ],
                "table": {
                    "headers": ["Chế định pháp lý", "Cơ sở luật định", "Hệ quả pháp lý", "Lỗi thủ tục làm mất quyền bảo vệ"],
                    "rows": [
                        ["Miễn trách nhiệm Bất khả kháng", "Đ.156 BLDS 2015; Đ.294, 295 LTM 2005", "Miễn phạt vi phạm và miễn bồi thường thiệt hại; kéo dài thời hạn tương ứng", "Không thông báo bằng văn bản ngay cho bên kia hoặc không có chứng thư xác nhận sự kiện"],
                        ["Hoàn cảnh thay đổi cơ bản (Hardship)", "Điều 420 BLDS 2015", "Quyền yêu cầu đàm phán sửa đổi hoặc Tòa án chấm dứt/điều chỉnh hợp đồng", "Tự ý ngừng giao hàng khi chưa đạt thỏa thuận hoặc chưa có phán quyết của Tòa án"],
                        ["Phạt vi phạm & Bồi thường thiệt hại", "Điều 300, 301, 302, 307 LTM 2005", "Mức phạt tối đa 8% giá trị phần nghĩa vụ bị vi phạm (trừ giám định); được áp dụng đồng thời với bồi thường thiệt hại thực tế", "Tính phạt 8% trên tổng giá trị toàn bộ hợp đồng thay vì phần nghĩa vụ bị vi phạm"],
                        ["Hủy bỏ hợp đồng thương mại", "Điều 310, 312 LTM 2005", "Chỉ áp dụng khi có Vi phạm cơ bản (Điều 3.13 LTM) làm bên kia không đạt mục đích giao kết", "Tuyên bố hủy bỏ khi vi phạm nhỏ khiến chính bên tuyên bố trở thành bên đơn phương vi phạm"]
                    ]
                }
            },
            {
                "heading": "2. Nghĩa vụ hạn chế tổn thất của bên bị vi phạm (Điều 305 Luật Thương mại)",
                "paragraphs": [
                    "Ngay cả khi bên bán vi phạm rõ ràng nghĩa vụ giao hàng mà không thuộc trường hợp bất khả kháng, bên mua yêu cầu bồi thường thiệt hại vẫn chịu ràng buộc bởi Điều 305 Luật Thương mại 2005: phải áp dụng các biện pháp hợp lý để hạn chế tổn thất (ví dụ chủ động mua hàng thay thế hợp lý để kịp dây chuyền sản xuất). Nếu bên mua thụ động để thiệt hại dây chuyền lan rộng dù có khả năng khắc phục, bên vi phạm có quyền yêu cầu giảm mức bồi thường tương ứng với phần tổn thất lẽ ra có thể hạn chế được."
                ]
            }
        ],
    },
    {
        "filename": "NUR-301-Bai-03-Phan-loai-Cap-cuu-ESI-va-Ban-giao-Lam-sang-SBAR.docx",
        "format": "docx",
        "faculty": "Trường Y Dược — Khoa Điều dưỡng",
        "course_code": "NUR-301",
        "course_name": "Điều dưỡng Cấp cứu, Phân loại Lâm sàng và Bàn giao Ca trực",
        "title": "Bài giảng 03: Phân loại Bệnh nhân Cấp cứu theo Thang điểm ESI 5 Mức (Emergency Severity Index) và Giao thức Bàn giao An toàn SBAR",
        "topic_hint": "Phân loại ưu tiên cấp cứu đồng thời 3 bệnh nhân nhập viện trong ca trực đêm và xử lý dấu hiệu sinh tồn nguy cơ cao ở mức ESI-2",
        "sections": [
            {
                "heading": "1. Thuật toán 4 điểm quyết định của Thang phân loại Cấp cứu ESI (Phiên bản v4)",
                "paragraphs": [
                    "Khác với các hệ thống phân loại chỉ dựa trên thời gian chờ ước tính, thang điểm Emergency Severity Index (ESI) kết hợp đồng thời mức độ đe dọa tính mạng/cơ quan đích và số lượng nguồn lực cận lâm sàng dự kiến cần sử dụng tại Khoa Cấp cứu. Điều dưỡng phân loại (Triage Nurse) thực hiện tuần tự 4 điểm quyết định A, B, C, D.",
                    "Điểm quyết định A hỏi: Bệnh nhân có cần can thiệp cứu mạng ngay lập tức (đặt nội khí quản, sốc điện, ép tim, truyền dịch vận mạch cấp) không? Nếu CÓ -> xếp ESI-1. Nếu KHÔNG -> chuyển sang Điểm quyết định B: Đây có phải tình trạng nguy cơ cao không thể chờ (lú lẫn/lơ mơ mới khởi phát, đau ngực kiểu mạch vành, suy hô hấp, nguy cơ tự gây hại hoặc đau dữ dội >= 7/10 kèm rối loạn huyết động) không? Nếu CÓ -> xếp ESI-2 và chuyển ngay vào giường theo dõi liên tục."
                ],
                "table": {
                    "headers": ["Phân mức ESI", "Tiêu chuẩn lâm sàng cốt lõi", "Ngưỡng dấu hiệu sinh tồn cảnh báo (Danger Zone Vitals)", "Hành động điều dưỡng bắt buộc"],
                    "rows": [
                        ["ESI-1 (Hồi sức tối khẩn)", "Ngừng tuần hoàn/hô hấp, SpO2 < 90% cấp tính không đáp ứng oxy, hôn mê sâu", "Mạch = 0 hoặc huyết áp tâm thu < 70 mmHg kèm sốc", "Kích hoạt Code Blue / buồng hồi sức ngay lập tức (0 phút chờ)"],
                        ["ESI-2 (Nguy cơ cao)", "Tình trạng đe dọa cơ quan đích: nghi hội chứng vành cấp, đột quỵ giờ vàng, nhiễm khuẩn huyết", "Người lớn: HR > 100, RR > 20, hoặc SpO2 < 92% buộc cân nhắc nâng từ ESI-3 lên ESI-2", "Đưa vào buồng theo dõi monitor trong <= 10 phút, báo bác sĩ trực ngay"],
                        ["ESI-3 (Ổn định, >= 2 nguồn lực)", "Sinh hiệu ổn định nhưng cần >= 2 nhóm nguồn lực (xét nghiệm máu + X-quang/CT + thuốc tĩnh mạch)", "Sinh hiệu nằm ngoài ngưỡng nguy hiểm; tái đánh giá mỗi 30-60 phút khi phòng chờ đông", "Lấy dấu hiệu sinh tồn đầy đủ; lưu ý 2 xét nghiệm máu vẫn chỉ tính là 1 nhóm nguồn lực"],
                        ["ESI-4 / ESI-5 (1 hoặc 0 nguồn lực)", "Chấn thương phần mềm nhẹ cần khâu đơn thuần (ESI-4) hoặc khám kê đơn uống (ESI-5)", "Sinh hiệu hoàn toàn bình thường", "Phân luồng Fast-Track để giải tỏa ứ đọng khu cấp cứu chính"]
                    ]
                }
            },
            {
                "heading": "2. Chuẩn hóa Bàn giao Ca trực Lâm sàng bằng Cấu trúc SBAR",
                "paragraphs": [
                    "Mọi ca chuyển buồng hoặc bàn giao giữa các kíp điều dưỡng với bác sĩ trực phải tuân thủ cấu trúc 4 phần SBAR để loại bỏ sai sót thông tin miệng: Situation (Tình huống hiện tại, tên bệnh nhân, lý do gọi khẩn); Background (Tiền sử bệnh lý, dị ứng thuốc, diễn tiến từ lúc nhập viện); Assessment (Nhận định lâm sàng kèm chỉ số sinh tồn định lượng mới nhất và xu hướng thay đổi); Recommendation (Đề xuất y lệnh/can thiệp cụ thể và xác nhận lặp lại Read-Back đối với y lệnh miệng khẩn cấp)."
                ]
            }
        ],
    },
    {
        "filename": "HOS-302-Bai-06-Quan-tri-Overbooking-RevPAR-va-Phuc-hoi-Dich-vu-Khach-san.docx",
        "format": "docx",
        "faculty": "Trường Du lịch (HTi) — Chương trình PSU Quản trị Khách sạn",
        "course_code": "HOS-302",
        "course_name": "Quản trị Vận hành Khách sạn và Xử lý Khủng hoảng Dịch vụ",
        "title": "Bài giảng 06: Mô hình Tối ưu Doanh thu Phòng (RevPAR), Kiểm soát Hạn mức Overbooking và Quy trình Phục hồi Dịch vụ (Service Recovery)",
        "topic_hint": "Xử lý tình huống vượt công suất buồng phòng (Overbooking Walk) lúc 22:30 mùa cao điểm lễ hội pháo hoa Đà Nẵng đối với đoàn khách hội nghị và khách thành viên hạng thẻ cao",
        "sections": [
            {
                "heading": "1. Chỉ số RevPAR và Bài toán Cân bằng Biên trong Chính sách Overbooking",
                "paragraphs": [
                    "Trong quản trị doanh thu khách sạn (Hotel Revenue Management), buồng phòng là tài sản dịch vụ không thể lưu kho qua đêm. Để bù đắp tỷ lệ hủy phòng phút chót (No-Show & Late Cancellation), bộ phận đặt phòng áp dụng hạn mức nhận đặt vượt công suất vật lý (Overbooking Limit x*) dựa trên nguyên lý phân tích biên của Littlewood/Newsvendor: P(No-Show >= x*) = C_walk / (C_walk + C_spoil), trong đó C_spoil là doanh thu phòng bị bỏ trống mất đi (ADR trừ chi phí biến đổi dọn phòng), còn C_walk là tổng chi phí trực tiếp và tổn thất thương hiệu khi phải chuyển khách đã có xác nhận đặt phòng sang khách sạn khác (Walking a Guest).",
                    "Sai lầm phổ biến tại quầy Tiền sảnh (Front Office) là trì hoãn rà soát danh sách khách đến muộn tới tận đêm khuya, khiến khách sạn đối tác tương đương hạng sao trong khu vực cũng hết sạch phòng trống, làm C_walk tăng gấp 3-4 lần kèm khủng hoảng đánh giá trực tuyến trên OTA."
                ],
                "table": {
                    "headers": ["Nhóm khách đặt phòng", "Rủi ro tổn thất khi bị Walk", "Ưu tiên phân bổ phòng tại chỗ", "Giao thức xử lý tiêu chuẩn"],
                    "rows": [
                        ["Khách đoàn Hội nghị MICE / Hợp đồng Doanh nghiệp", "Vi phạm điều khoản SLA hợp đồng khung; mất tài khoản khách hàng B2B cả năm", "Tuyệt đối không tách lẻ trưởng đoàn hoặc diễn giả chính", "Khóa trước (Pre-block) quỹ phòng đoàn từ 14:00 và xác nhận danh sách Rooming List với điều phối viên"],
                        ["Hội viên thân thiết hạng Bạch kim / Khách lưu trú nhiều đêm", "Mất giá trị vòng đời khách hàng (CLV) cao; ảnh hưởng chuỗi đêm lưu trú tiếp theo", "Ưu tiên nâng hạng miễn phí (Complimentary Upgrade) lên Suite còn trống tại chỗ", "Nếu buộc phải Walk đêm đầu, hỗ trợ xe đưa đón hai chiều và ưu tiên nhận lại phòng VIP vào trưa hôm sau"],
                        ["Khách lẻ OTA trả sau lưu trú 01 đêm đến muộn chưa bảo lãnh thẻ", "Chi phí bù đắp giới hạn trong 01 đêm và phí hoa hồng OTA", "Nhóm xem xét giải phóng giữ phòng sau mốc Cutoff Time hợp lệ hoặc chuyển đối tác tương đương", "Thanh toán 100% đêm đầu tại khách sạn tương đương >= hạng sao, xe đưa đón và thư xin lỗi của Duty Manager"]
                    ]
                }
            },
            {
                "heading": "2. Nghịch lý Phục hồi Dịch vụ (Service Recovery Paradox) và Phân quyền L.E.A.R.N",
                "paragraphs": [
                    "Theo mô hình L.E.A.R.N (Listen - Empathize - Apologize - React - Notify), sự hài lòng sau khủng hoảng chỉ phục hồi khi nhân viên tiền sảnh được trao hạn mức tự quyết tại chỗ (Empowerment Limit) để giải quyết ngay trong vòng 15 phút đầu mà không đùn đẩy khách chờ phê duyệt nhiều cấp, đồng thời ghi nhận biên bản bàn giao ca sáng để bộ phận Quản trị Doanh thu hiệu chỉnh lại dự báo No-Show."
                ]
            }
        ],
    },
    {
        "filename": "TEST-REJECT-Giao-trinh-gop-4-chuong-He-thong-Thong-tin.pdf",
        "format": "pdf",
        "expect_rejected_scope": True,
        "faculty": "Trường Công nghệ & Kỹ thuật — Tài liệu kiểm thử chặn phạm vi quá rộng",
        "course_code": "IS-301",
        "course_name": "Phân tích và Thiết kế Hệ thống Thông tin",
        "title": "Giáo trình Toàn tập: Phân tích và Thiết kế Hệ thống Thông tin Doanh nghiệp (Bản gộp 4 Chương)",
        "topic_hint": "Tệp kiểm thử tự động từ chối khi giảng viên cố gửi cả cuốn giáo trình gộp nhiều chương",
        "sections": [
            {
                "heading": "Chương 1: Tổng quan về Hệ thống Thông tin và Quy trình Phát triển Phần mềm",
                "paragraphs": [
                    "Chương này trình bày khái niệm tổng quát về các thành phần của hệ thống thông tin quản lý trong tổ chức, vòng đời phát triển hệ thống SDLC từ khảo sát sơ bộ đến bảo trì vận hành trên diện rộng toàn doanh nghiệp. " * 8
                ],
            },
            {
                "heading": "Chương 2: Kỹ thuật Thu thập Yêu cầu và Mô hình hóa Quy trình Nghiệp vụ BPMN",
                "paragraphs": [
                    "Chương hai đi sâu vào phương pháp phỏng vấn các bên liên quan, phân tích tài liệu biểu mẫu hiện hành và xây dựng sơ đồ luồng công việc liên phòng ban bằng ký hiệu chuẩn BPMN 2.0. " * 8
                ],
            },
            {
                "heading": "Chương 3: Thiết kế Mô hình Dữ liệu Quan hệ và Chuẩn hóa Lược đồ 3NF",
                "paragraphs": [
                    "Chương ba bao quát toàn bộ lý thuyết phụ thuộc hàm, phép tách bảo toàn thông tin không mất mát và quy tắc chuyển đổi từ lược đồ thực thể kết hợp ERD sang lược đồ cơ sở dữ liệu vật lý. " * 8
                ],
            },
            {
                "heading": "Chương 4: Thiết kế Giao diện Người dùng, Kiểm thử Tích hợp và Triển khai Hệ thống",
                "paragraphs": [
                    "Chương bốn tổng hợp các nguyên tắc thiết kế tương tác người máy, chiến lược chuyển đổi hệ thống song song hoặc cuốn chiếu và đào tạo người sử dụng cuối trong doanh nghiệp lớn. " * 8
                ],
            },
        ],
    },
]


# Original exercise based on the DTU faculty article, not a reproduction of IS 401.
DTU_LECTURES.insert(0, {
    "course_code": "IS-401",
    "course_name": "Hệ quản trị cơ sở dữ liệu",
    "faculty": "Khoa Công nghệ Thông tin",
    "title": "Bài giảng 01 — Từ yêu cầu mượn thiết bị đến mô hình dữ liệu",
    "filename": "IS-401-mo-hinh-du-lieu.pdf",
    "format": "pdf",
    "topic_hint": "Thiết kế dữ liệu mượn thiết bị khi có nhiều bản sao và yêu cầu đặt trước",
    "sources": [
        "https://kcntt.duytan.edu.vn/bai-viet-suu-tam/su-dung-mo-hinh-quan-niem-bac-cao-cho-viec-thiet-ke-co-so-du-lieu",
        "https://elib.duytan.edu.vn/csdl/Detail/1058",
    ],
    "sections": [
        {"heading": "1. Phân tích yêu cầu của hai nhóm người dùng", "paragraphs": [
            "Phòng thực hành có 12 máy ảnh cùng loại. Sinh viên muốn đặt bất kỳ máy nào còn trống trong một khoảng giờ. Thủ kho phải biết chính xác số sê-ri đã giao, thời điểm nhận lại và tình trạng máy. Nếu chỉ hỏi sinh viên, nhóm thiết kế dễ bỏ sót yêu cầu truy vết từng máy.",
            "Phân biệt dữ liệu cần ghi nhớ với thao tác cần hỗ trợ. Số sê-ri là dữ liệu. Kiểm tra một máy có thể giao từ 9 giờ đến 11 giờ là thao tác. Hãy nêu đầu vào, kết quả và điều kiện từ chối của thao tác trước khi chọn bảng."
        ]},
        {"heading": "2. Chọn thực thể và định danh", "paragraphs": [
            "Loại máy có mã loại và tên. Mỗi bản sao có một số sê-ri duy nhất và thuộc đúng một loại. Một loại có thể chưa có bản sao nếu đang chờ nhập kho. Đặt chỗ tham chiếu sinh viên và loại máy. Lượt giao tham chiếu đặt chỗ và bản sao thực tế.",
            "Nếu dùng tên loại làm khóa của bản sao, cả 12 máy trở thành cùng một đối tượng. Nếu bắt buộc nhập sê-ri khi đặt chỗ, người đặt phải biết trước chiếc máy sẽ được giao. Hai lỗi này xuất phát từ việc đồng nhất nhu cầu với tài sản."
        ]},
        {"heading": "3. Kiểm tra quan hệ qua dòng thời gian", "paragraphs": [
            "Quy ước khoảng mượn gồm giờ bắt đầu và loại trừ giờ kết thúc. Hai khoảng giao nhau khi thời điểm bắt đầu của mỗi khoảng nhỏ hơn thời điểm kết thúc của khoảng kia. Một máy đã đặt từ 9 đến 11 giờ có thể nhận lịch từ 11 đến 12 giờ, nhưng không thể nhận lịch từ 10 đến 12 giờ.",
            "Nếu hai người cùng yêu cầu chiếc cuối, kết quả đọc số lượng trống có thể giống nhau. Việc kiểm tra và giữ chỗ phải tạo thành một giao dịch. Khi xung đột, yêu cầu sau phải kiểm tra lại trước khi báo thành công."
        ]},
        {"heading": "4. Xử lý ngoại lệ khi bàn giao", "paragraphs": [
            "Máy A bị phát hiện hỏng sau khi đặt nhưng trước khi giao. Nếu có máy B cùng loại, thủ kho thay bản sao ở lượt giao và giữ nguyên yêu cầu ban đầu. Nếu hết máy, ghi trạng thái chờ hoặc hủy kèm lý do. Xóa yêu cầu sẽ làm mất căn cứ giải quyết khiếu nại.",
            "Khi máy B được trả muộn, giữ cả hạn trả dự kiến và thời điểm trả thực tế. Ghi đè hạn trả khiến hệ thống không thể tính số lượt quá hạn. Một lần đổi máy giữa buổi cần lưu hai lượt giao nối tiếp, thay vì thay số sê-ri trong lịch sử."
        ]},
        {"heading": "5. Đối chiếu mô hình với nghiệp vụ", "paragraphs": [
            "Thử lần lượt một đặt chỗ chưa được giao, một lượt trả đúng hạn, hai yêu cầu trùng giờ và một lượt đổi máy. Với mỗi tình huống, chỉ ra đối tượng nào xuất hiện, liên kết nào được phép vắng mặt và điều kiện nào phải kiểm tra khi ghi.",
            "Nộp sơ đồ thực thể và quan hệ kèm bảng kiểm cho từng thao tác. Chỉ chuyển sang lược đồ quan hệ khi thủ kho truy ra được người giữ từng máy và sinh viên xem được lịch trống mà không cần biết số sê-ri.",
            "Tham khảo phương pháp từ bài Sử dụng mô hình quan niệm bậc cao cho việc thiết kế cơ sở dữ liệu của Khoa CNTT, Đại học Duy Tân. Tình huống phòng thực hành do nhóm biên soạn. Xem liên kết trong manifest.json."
        ]},
    ],
})


# Context references for the demo exercises. These are not official course codes or full-text sources.
RELATED_DTU_READING = {
    "CMU-CS303": "https://elib.duytan.edu.vn/eBooks/Index/8/0/149",
    "CMU-SE403": "https://kcntt.duytan.edu.vn/phan-mem-ung-dung-wg3/bat-dau-voi-docker-phan-9-docker-va-kien-truc-microservicesbftt3",
    "MGT-302": "https://kketoan.duytan.edu.vn/bai-viet/bai-viet-ths-le-thi-huyen-tram-hoan-thien-ke-toan-quan-tri-hang-ton-kho-trong-cac-doanh-nghiep-det-may-tai-viet-nam",
    "FIN-301": "https://is.duytan.edu.vn/is/study-corner/moi-quan-he-giua-wacc-va-gia-co-phieu-eps7tika",
    "LAW-304": "https://khoaluat.duytan.edu.vn/footermenu-q4zht/trach-nhiem-do-vi-pham-hop-dong-thuong-mai",
    "NUR-301": "https://kdieuduong.duytan.edu.vn/tai-lieu-hoc-tap-mhb/tai-lieu-cap-cuu-ban-dau",
    "HOS-302": "https://files01.duytan.edu.vn/svruploads/dtu-hti-duytan/upload/file/06.2021_KTCN_PSU-49.pdf#page=3",
}


def build_all_dtu_lecture_files(output_dir: Path) -> list[dict[str, Any]]:
    output_dir.mkdir(parents=True, exist_ok=True)
    manifest: list[dict[str, Any]] = []
    for spec in DTU_LECTURES:
        fmt = spec["format"]
        if fmt == "pdf":
            raw = render_digital_pdf(spec)
            mime = "application/pdf"
        elif fmt == "scanned_pdf":
            raw = render_scanned_ocr_pdf(spec)
            mime = "application/pdf"
        elif fmt == "docx":
            raw = render_docx(spec)
            mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        else:
            raise ValueError(f"Unsupported format: {fmt}")

        out_path = output_dir / spec["filename"]
        out_path.write_bytes(raw)
        manifest.append(
            {
                "filename": spec["filename"],
                "sources": spec.get("sources", []),
                "official": False,
                "related_reading": RELATED_DTU_READING.get(spec["course_code"]),
                "path": str(out_path),
                "format": fmt,
                "mime_type": mime,
                "size_bytes": len(raw),
                "faculty": spec["faculty"],
                "course_code": spec["course_code"],
                "course_name": spec["course_name"],
                "title": spec["title"],
                "topic_hint": spec["topic_hint"],
                "expect_rejected_scope": bool(spec.get("expect_rejected_scope", False)),
            }
        )

    (output_dir / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return manifest


if __name__ == "__main__":
    target_dir = Path(__file__).resolve().parent / "generated_lectures"
    items = build_all_dtu_lecture_files(target_dir)
    for item in items:
        print(
            f"[{item['course_code']}] {item['filename']} ({item['format']}, {item['size_bytes']:,} bytes)"
        )
