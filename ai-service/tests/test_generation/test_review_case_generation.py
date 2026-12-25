"""
Unit & Schema Guardrail Tests for AI Review Study Case Generation (Spec 020 / US1, T010).

Verifies:
  1. ReviewCaseGenerationOutput accepts valid open-ended university Review Study drafts.
  2. Strict Zero-Grading validator rejects numerical scores (8/10, 85/100), letter grades,
     pass/fail verdicts, and student grading rubrics while allowing legitimate domain ratios.
  3. Strict Non-Solution validator rejects pre-written sample solutions / model answers (VI & EN).
  4. source_chunks subset check rejects chunk UUIDs outside retrieved course materials.
  5. CaseGenerator.generate(learning_mode="REVIEW_STUDY") wraps chunks in <sources>...</sources>,
     retries on guardrail violation, and returns DRAFT-ready context_text & problem_text with nodes=[].
"""

import uuid
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from pydantic import ValidationError

from app.core.exceptions import GenerationValidationError, InsufficientGroundingContextError
from app.generation.case_generator import CaseGenerator
from app.generation.schemas.requests import (
    CaseGenerationRequest,
    ReviewCaseGenerationOutput,
)
from app.retrieval.retriever import RetrievedChunk

CHUNK_UUID_1 = uuid.UUID("11111111-1111-4111-8111-111111111111")
CHUNK_UUID_2 = uuid.UUID("22222222-2222-4222-8222-222222222222")
FOREIGN_UUID = uuid.UUID("99999999-9999-4999-8999-999999999999")

VALID_CONTEXT = (
    "Công ty bán dẫn Đông Á vận hành mô hình tồn kho tức thời (JIT) với mức đệm linh kiện quang khắc "
    "chỉ đủ cho 6 ngày sản xuất. Báo cáo vận hành quý 3 ghi nhận 8/10 nhà cung cấp hóa chất tinh khiết "
    "phụ thuộc vào cùng một tuyến vận tải biển khu vực đang có nguy cơ đình trệ kéo dài 21 ngày."
)
VALID_PROBLEM = (
    "Trên cương vị Giám đốc Chuỗi cung ứng, bạn hãy phân tích sự đánh đổi giữa chi phí vốn lưu động "
    "và rủi ro gián đoạn dây chuyền fab, từ đó đề xuất cấu trúc dự trữ chiến lược kèm lập luận định lượng."
)


def test_valid_review_case_output_passes_with_domain_ratios_and_subset_check():
    out = ReviewCaseGenerationOutput.model_validate(
        {
            "title": "Xung đột giữa Tối ưu Tồn kho JIT và Dự phòng Đứt gãy Bán dẫn",
            "description": "Phân tích chiến lược chuỗi cung ứng bán dẫn trước rủi ro gián đoạn tuyến vận tải biển.",
            "context_text": VALID_CONTEXT,
            "problem_text": VALID_PROBLEM,
            "source_chunks": [str(CHUNK_UUID_1)],
        },
        context={"allowed_chunk_ids": {str(CHUNK_UUID_1), str(CHUNK_UUID_2)}},
    )
    assert out.source_chunks == [CHUNK_UUID_1]
    assert "8/10 nhà cung cấp" in out.context_text


@pytest.mark.parametrize(
    "bad_field,bad_snippet",
    [
        ("context_text", "Lời giải mẫu: Sinh viên cần đề xuất tăng tồn kho an toàn lên 30 ngày."),
        ("problem_text", "Đáp án chuẩn: Chuyển sang hợp đồng hai nhà cung cấp song song."),
        ("problem_text", "Sample Solution: Diversify Tier-1 wafer suppliers across two regions."),
        ("context_text", "Model Answer: Establish a 21-day buffer stock and dual-source logistics."),
        ("problem_text", "Thang điểm chấm: Phân tích bối cảnh (4 điểm), Giải pháp (6 điểm)."),
        ("problem_text", "Grading rubric: Score: 8/10 for identifying working capital risk."),
        ("problem_text", "Đánh giá bài nộp theo tiêu chí Đạt / Không đạt hoặc Pass/Fail."),
        ("problem_text", "Mức kỳ vọng cần đạt 85/100 cho phần lập luận tài chính."),
    ],
)
def test_review_output_rejects_sample_solutions_and_grading_scores(bad_field: str, bad_snippet: str):
    payload = {
        "title": "Phân tích Rủi ro Thanh khoản và Chuỗi Cung ứng",
        "description": "Tình huống phân tích mở dành cho sinh viên đại học ngành quản trị vận hành.",
        "context_text": VALID_CONTEXT,
        "problem_text": VALID_PROBLEM,
        "source_chunks": [str(CHUNK_UUID_1)],
    }
    payload[bad_field] = f"{payload[bad_field]} {bad_snippet}"

    with pytest.raises(ValidationError):
        ReviewCaseGenerationOutput.model_validate(payload)


def test_review_output_rejects_unretrieved_source_chunk_uuids():
    with pytest.raises(ValidationError, match="outside retrieved"):
        ReviewCaseGenerationOutput.model_validate(
            {
                "title": "Phân tích Rủi ro Thanh khoản và Chuỗi Cung ứng",
                "description": "Tình huống phân tích mở dành cho sinh viên đại học ngành quản trị vận hành.",
                "context_text": VALID_CONTEXT,
                "problem_text": VALID_PROBLEM,
                "source_chunks": [str(FOREIGN_UUID)],
            },
            context={"allowed_chunk_ids": {str(CHUNK_UUID_1)}},
        )


@pytest.mark.asyncio
async def test_case_generator_review_study_self_heals_guardrail_violation_and_wraps_sources():
    course_id = uuid.uuid4()
    mat_id = uuid.uuid4()
    retrieved = [
        RetrievedChunk(
            chunk_id=str(CHUNK_UUID_1),
            text="Tài liệu môn học: Mô hình JIT giúp giảm 22% chi phí lưu kho nhưng nhạy cảm với đứt gãy cảng biển.",
            similarity=0.92,
            material_id=str(mat_id),
            chunk_index=0,
            course_id=str(course_id),
            page_number=4,
        )
    ]

    invalid_attempt_1 = {
        "source_supports_topic": True,
        "title": "Tình huống Chuỗi cung ứng JIT",
        "description": "Tình huống phân tích mở dựa trên giáo trình quản trị chuỗi cung ứng.",
        "context_text": VALID_CONTEXT,
        "problem_text": f"{VALID_PROBLEM} Lời giải mẫu: Tăng tồn kho lên 20 ngày (10 điểm).",
        "source_chunks": [str(CHUNK_UUID_1)],
    }
    valid_attempt_2 = {
        "source_supports_topic": True,
        "title": "Chiến lược Tồn kho JIT Trước Rủi ro Gián đoạn Tuyến Hàng hải",
        "description": "Tình huống phân tích mở đánh giá đánh đổi giữa hiệu quả vốn và độ bền chuỗi cung ứng.",
        "context_text": VALID_CONTEXT,
        "problem_text": VALID_PROBLEM,
        "source_chunks": [str(CHUNK_UUID_1)],
    }

    mock_provider = MagicMock()
    mock_provider.model_name = "gemini-3.5-flash"
    mock_provider.generate_structured = AsyncMock(side_effect=[invalid_attempt_1, valid_attempt_2])

    gen = CaseGenerator(
        provider=mock_provider,
        total_timeout_seconds=10.0,
        attempt_timeout_seconds=5.0,
        max_attempts=3,
        retry_base_delay=0.01,
    )
    req = CaseGenerationRequest(
        course_id=course_id,
        material_ids=[mat_id],
        learning_mode="REVIEW_STUDY",
        topic_hint="Đánh đổi tồn kho JIT và rủi ro đứt gãy nguồn cung",
    )

    with patch("app.generation.case_generator.retrieve_chunks", new=AsyncMock(return_value=retrieved)):
        resp = await gen.generate(req)

    assert resp.learning_mode == "REVIEW_STUDY"
    assert resp.nodes == []
    assert resp.root_node_index is None
    assert resp.context_text == VALID_CONTEXT
    assert resp.problem_text == VALID_PROBLEM
    assert resp.source_chunks == [str(CHUNK_UUID_1)]
    assert resp.source_chunk_ids == [str(CHUNK_UUID_1)]
    assert mock_provider.generate_structured.await_count == 2

    first_prompt = mock_provider.generate_structured.await_args_list[0].kwargs["prompt"]
    second_prompt = mock_provider.generate_structured.await_args_list[1].kwargs["prompt"]
    assert "<sources>" in first_prompt and "</sources>" in first_prompt
    assert "CRITICAL CORRECTIONS REQUIRED" in second_prompt


@pytest.mark.asyncio
@pytest.mark.parametrize("bad_chunks", [[], None])
async def test_case_generator_review_study_never_fabricates_empty_or_missing_source_chunks(bad_chunks):
    """F-QG2-03: LLM returning empty or missing source_chunks MUST raise GenerationValidationError (never auto-filled)."""
    course_id = uuid.uuid4()
    mat_id = uuid.uuid4()
    retrieved = [
        RetrievedChunk(
            chunk_id=str(CHUNK_UUID_1),
            text="Tài liệu môn học về quản trị rủi ro chuỗi cung ứng bán dẫn.",
            similarity=0.91,
            material_id=str(mat_id),
            chunk_index=0,
            course_id=str(course_id),
        )
    ]

    llm_payload = {
        "source_supports_topic": True,
        "title": "Chiến lược Tồn kho JIT Trước Rủi ro Gián đoạn Tuyến Hàng hải",
        "description": "Tình huống phân tích mở đánh giá đánh đổi giữa hiệu quả vốn và độ bền chuỗi cung ứng.",
        "context_text": VALID_CONTEXT,
        "problem_text": VALID_PROBLEM,
    }
    if bad_chunks is not None:
        llm_payload["source_chunks"] = bad_chunks

    mock_provider = MagicMock()
    mock_provider.model_name = "gemini-3.5-flash"
    mock_provider.generate_structured = AsyncMock(return_value=llm_payload)

    gen = CaseGenerator(
        provider=mock_provider,
        total_timeout_seconds=10.0,
        attempt_timeout_seconds=5.0,
        max_attempts=2,
        retry_base_delay=0.01,
    )
    req = CaseGenerationRequest(
        course_id=course_id,
        material_ids=[mat_id],
        learning_mode="REVIEW_STUDY",
        topic_hint="Rủi ro đứt gãy chuỗi cung ứng",
    )

    with patch("app.generation.case_generator.retrieve_chunks", new=AsyncMock(return_value=retrieved)):
        with pytest.raises(GenerationValidationError, match="source_chunks"):
            await gen.generate(req)

    assert mock_provider.generate_structured.await_count == 2


@pytest.mark.asyncio
@pytest.mark.parametrize("mode", ["REVIEW_STUDY", "BRANCHING_STUDY"])
async def test_case_generation_stops_when_sources_do_not_support_requested_topic(mode):
    course_id, material_id = uuid.uuid4(), uuid.uuid4()
    chunk = RetrievedChunk(
        chunk_id=str(CHUNK_UUID_1),
        text="Course notes describe supply-chain inventory and order lead time.",
        similarity=0.91,
        material_id=str(material_id),
        chunk_index=0,
        course_id=str(course_id),
        page_number=1,
    )
    provider = MagicMock()
    provider.generate_structured = AsyncMock(return_value={"source_supports_topic": False})
    request = CaseGenerationRequest(
        course_id=course_id,
        material_ids=[material_id],
        topic_hint="Compare alternative approaches to literary translation.",
        learning_mode=mode,
    )
    with patch("app.generation.case_generator.retrieve_chunks", AsyncMock(return_value=[chunk])):
        with pytest.raises(InsufficientGroundingContextError):
            await CaseGenerator(provider=provider).generate(request)
    provider.generate_structured.assert_awaited_once()
    schema = provider.generate_structured.await_args.kwargs["schema"]
    assert "source_supports_topic" in schema["required"]
