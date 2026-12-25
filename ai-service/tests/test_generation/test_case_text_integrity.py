import json
import uuid
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.core.exceptions import GenerationValidationError
from app.generation.case_generator import CaseGenerator
from app.generation.schemas.requests import CaseGenerationRequest
from app.retrieval.retriever import RetrievedChunk


@pytest.mark.asyncio
@pytest.mark.parametrize("mode", ["REVIEW_STUDY", "BRANCHING_STUDY"])
@pytest.mark.parametrize("broken", [
    "Ph&acirc;n T&iacute;ch Xᚑ L&yacute; Tranh Chᚕp",
    "m&#227; y&#xEA;u c&#7847;u",
    "&Eacute;tude &Eacute;cole",
    "Giao dịch bị \ufffd lỗi",
    "Chuỗi lỗi \ud800",
])
async def test_rejects_corrupt_case_before_retry_or_persistence(mode, broken):
    course, material = uuid.uuid4(), uuid.uuid4()
    chunk = RetrievedChunk(
        chunk_id=str(uuid.uuid4()), text="Đổi nhóm và kiểm tra giao dịch.",
        similarity=0.94, material_id=str(material), chunk_index=0,
        course_id=str(course), page_number=1,
    )
    payload = {
        "source_supports_topic": True,
        "title": "Đổi nhóm thực hành",
        "description": "Phân tích nhật ký xử lý hai yêu cầu chuyển nhóm cùng lúc.",
        "source_chunks": [chunk.chunk_id],
    }
    if mode == "REVIEW_STUDY":
        payload["context_text"] = (
            "Hai sinh viên cùng đăng ký đổi nhóm thực hành khi mỗi nhóm còn một chỗ. "
            "Máy khách nhận thông báo từ hệ thống: " + broken
        )
        payload["problem_text"] = "Em cần thêm bằng chứng nào để quyết định có gửi lại yêu cầu không?"
    else:
        payload["root_node_index"] = 0
        payload["nodes"] = [
            {"situation": "Có hai yêu cầu đổi nhóm đồng thời.", "options": [
                {"text": broken, "consequence": "Phải chờ nhóm khác.", "next_node_index": 1},
                {"text": "Kiểm tra lại ghi danh", "consequence": "Đã đối soát.", "next_node_index": 1},
            ]},
            {"situation": "Hệ thống ghi nhận kết quả đổi nhóm.", "options": []},
        ]
    provider = MagicMock()
    provider.generate_structured = AsyncMock(return_value=json.loads(json.dumps(payload)))
    request = CaseGenerationRequest(
        course_id=course, material_ids=[material], topic_hint="Kiểm tra yêu cầu đổi nhóm",
        learning_mode=mode,
    )
    with patch("app.generation.case_generator.retrieve_chunks", AsyncMock(return_value=[chunk])):
        with pytest.raises(GenerationValidationError, match="text integrity"):
            await CaseGenerator(provider=provider).generate(request)
    provider.generate_structured.assert_awaited_once()


def test_unicode_and_technical_examples_are_unchanged():
    from app.generation.case_generator import _validate_case_text

    text = "Đo đạc ở Đà Nẵng, 日本語, α ≤ β. Ví dụ HTML: &amp; &lt; &eacute; &#233;."
    payload = {"title": text, "nodes": [{"content": "Mã hóa &amp; trong URL"}]}
    _validate_case_text(payload)
    example = "Fran&ccedil;ais &amp; caf&eacute;"
    _validate_case_text({"description": example}, "HTML examples: " + example)
    assert payload["title"] == text
    assert payload["nodes"][0]["content"] == "Mã hóa &amp; trong URL"
