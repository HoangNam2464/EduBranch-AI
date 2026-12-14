from html import escape
from io import BytesIO
from pathlib import Path

from docx import Document
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate

DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def documents(syllabus):
    name, metric, baseline, target, a, risk_a, b, risk_b, topics = syllabus
    font = next(
        f
        for f in [
            "C:/Windows/Fonts/arial.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/System/Library/Fonts/Supplemental/Arial.ttf",
        ]
        if Path(f).is_file()
    )
    pdfmetrics.registerFont(TTFont("TextVN", font))
    output = BytesIO()
    lines = [
        name + " — Hướng dẫn phân tích",
        "Tình huống mô phỏng phục vụ giảng dạy. Mọi số liệu trong chuyên đề đều là giả định.",
        f"Chỉ số trọng tâm là tỷ lệ {metric}. Trong 1.000 quan sát đầu kỳ có {baseline * 10} trường hợp. "
        f"Mục tiêu là không quá {target * 10} trên 1.000, tương đương giảm {baseline - target} điểm phần trăm.",
        f"Phương án A là {a}. Lợi ích phải được đánh giá cùng với rủi ro sau: {risk_a}. "
        f"Phương án B là {b}. Khi lập kế hoạch cần dự phòng trường hợp {risk_b}.",
        "Phương pháp kiểm chứng",
        "Chọn hai nhóm cùng quy mô, cùng thời gian và có cơ cấu khách hàng tương tự. "
        "Chỉ thay đổi một yếu tố trong mỗi đợt. Tính số trường hợp trên tổng số quan sát hợp lệ từng nhóm. "
        "So sánh theo điểm phần trăm và báo cáo cả tử số lẫn mẫu số. Không suy ra quan hệ nhân quả chỉ từ một tuần.",
        f"Ví dụ nếu còn {target + 2}% thì vẫn cao hơn mục tiêu 2 điểm phần trăm. "
        "Kiểm tra dữ liệu thiếu và chi phí tăng thêm trước khi quyết định mở rộng.",
        "Thực hành với bảng số liệu kèm theo",
        *[
            f"{j + 1}. {topic}. Đề xuất điều kiện dừng thử nghiệm, một giả định có thể sai và cách đo chi phí."
            for j, topic in enumerate(topics)
        ],
    ]
    SimpleDocTemplate(output, pagesize=A4).build(
        [
            Paragraph(
                escape(line),
                ParagraphStyle(
                    "body", fontName="TextVN", fontSize=15 if i == 0 else 11, leading=17, spaceAfter=9
                ),
            )
            for i, line in enumerate(lines)
        ]
    )
    yield "huong-dan.pdf", "application/pdf", output.getvalue()
    doc = Document()
    doc.add_heading(name + " — Bảng thực hành", 0)
    doc.add_paragraph(
        f"Dữ liệu mô phỏng. Mỗi đợt có 1.000 quan sát. Mục tiêu cho tỷ lệ {metric} là {target}% hoặc thấp hơn."
    )
    table = doc.add_table(rows=1, cols=4)
    table.style = "Table Grid"
    for cell, label in zip(table.rows[0].cells, ["Bối cảnh", "Số trường hợp", "Tổng mẫu", "Ngưỡng"]):
        cell.text = label
    for j, topic in enumerate(topics):
        observed = (baseline + j) * 10
        for cell, value in zip(table.add_row().cells, [topic, observed, 1000, target * 10]):
            cell.text = str(value)
        doc.add_paragraph(
            f"{topic}. Ghi nhận {observed}/1.000 trường hợp {metric}. "
            f"Để đạt mục tiêu cần giảm ít nhất {observed - target * 10} trường hợp."
        )
    doc.add_paragraph(
        f"So sánh hai lựa chọn: {a} và {b}. Đưa ra dự toán, thời hạn, người phụ trách và điều kiện dừng. "
        "Tách kết quả quan sát được khỏi dự báo và ghi rõ lý do chọn nhóm đối chứng."
    )
    output = BytesIO()
    doc.save(output)
    yield "thuc-hanh.docx", DOCX, output.getvalue()
