import asyncio
import hashlib
import uuid
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.core.config import settings
from app.core.exceptions import ProviderCooldownError, ProviderRateLimitError
from app.generation.case_generator import CaseGenerator
from app.generation.schemas.requests import CaseGenerationRequest
from app.providers.factory import approved_case_fallback
from app.retrieval.retriever import RetrievedChunk


def digest(text):
    return hashlib.sha256(text.encode("utf8")).hexdigest()


@pytest.mark.asyncio
@pytest.mark.parametrize("parallel,error", [
    (False, ProviderRateLimitError(90)), (True, ProviderRateLimitError(90)),
    (False, ProviderCooldownError(10)), (False, TimeoutError()),
])
async def test_transient_switch_once_only_with_approved_text_and_original_citations(monkeypatch, parallel, error):
    monkeypatch.setattr(settings, "parallel_case_generation", parallel)
    course, material = uuid.uuid4(), uuid.uuid4()
    topic = "Đối chiếu giao dịch"
    text = "Giao dịch giữ chỗ cần ghi nhận kết quả commit để đối chiếu."
    chunk = RetrievedChunk(str(uuid.uuid4()), text, 0.99, str(material), 0)
    primary, alternate = MagicMock(), MagicMock(model_name="alternate-test")
    primary.generate_structured = AsyncMock(side_effect=error)
    alternate.generate_structured = AsyncMock(return_value={
        "source_supports_topic": True, "title": topic, "description": text, "root_node_index": 0,
        "nodes": [{"situation": text, "options": [
            {"text": "Tra cứu giao dịch", "consequence": "Đã đối chiếu kết quả.", "next_node_index": 1},
            {"text": "Gửi lại yêu cầu", "consequence": "Có thể ghi trùng.", "next_node_index": 2},
            {"text": "Tạm dừng xử lý", "consequence": "Đơn hàng chờ kiểm tra.", "next_node_index": 3},
        ]}, {"situation": "Hệ thống đã đối chiếu kết quả giao dịch.", "options": []},
            {"situation": "Hệ thống phát hiện hai yêu cầu giống nhau.", "options": []},
            {"situation": "Đơn hàng phải chờ xác nhận thủ công.", "options": []}],
    })
    monkeypatch.setattr(settings, "ai_provider", "gemini")
    monkeypatch.setattr(settings, "openai_api_key", "")
    monkeypatch.setattr(settings, "openai_approved_topic_sha256", digest(topic))
    monkeypatch.setattr(settings, "openai_approved_chunk_sha256", digest(text))
    assert approved_case_fallback(topic, [text]) is None
    monkeypatch.setattr(settings, "openai_api_key", "unit-test")
    assert approved_case_fallback(topic, [text, "private"]) is None
    assert approved_case_fallback("private", [text]) is None
    request = CaseGenerationRequest(course_id=course, material_ids=[material], topic_hint=topic)
    with patch("app.generation.case_generator.retrieve_chunks", AsyncMock(return_value=[chunk])) as retrieval, \
            patch("app.providers.factory._instantiate_provider", return_value=alternate):
        result = await CaseGenerator(provider=primary).generate(request)
    assert result.provider == "openai" and result.model == "alternate-test"
    assert list(map(str, result.source_chunks)) == [chunk.chunk_id]
    retrieval.assert_awaited_once()
    primary.generate_structured.assert_awaited_once()
    alternate.generate_structured.assert_awaited_once()
    prompt = alternate.generate_structured.await_args.kwargs["prompt"]
    assert text in prompt and str(material) not in prompt and chunk.chunk_id not in prompt

@pytest.mark.asyncio
@pytest.mark.parametrize("failure", [TimeoutError(), ValueError("invalid tree"), ProviderRateLimitError(1)])
@pytest.mark.parametrize("parallel", [False, True])
async def test_fallback_errors_never_issue_another_paid_request(monkeypatch, failure, parallel):
    monkeypatch.setattr(settings, "parallel_case_generation", parallel)
    from app.core.exceptions import (
        GenerationRetryExhaustedError, GenerationTimeoutError, GenerationValidationError,
    )

    topic = "PostgreSQL"
    material = uuid.uuid4()
    chunk = RetrievedChunk(str(uuid.uuid4()), "PostgreSQL transaction retry", 0.99, str(material), 0)
    primary, alternate = MagicMock(), MagicMock(model_name="alternate-test")
    primary.generate_structured = AsyncMock(side_effect=ProviderRateLimitError(30))
    alternate.generate_structured = AsyncMock(side_effect=failure)
    monkeypatch.setattr(settings, "ai_provider", "gemini")
    request = CaseGenerationRequest(course_id=uuid.uuid4(), material_ids=[material], topic_hint=topic)
    with patch("app.generation.case_generator.retrieve_chunks", AsyncMock(return_value=[chunk])), \
            patch("app.generation.case_generator.approved_case_fallback", return_value=alternate):
        with pytest.raises((GenerationRetryExhaustedError, GenerationTimeoutError, GenerationValidationError)):
            await CaseGenerator(provider=primary, max_attempts=3).generate(request)
    primary.generate_structured.assert_awaited_once()
    alternate.generate_structured.assert_awaited_once()


def test_openai_sdk_does_not_multiply_task_retries(monkeypatch):
    from app.providers.openai_provider import OpenAIProvider

    monkeypatch.setattr(settings, "openai_api_key", "unit-test")
    with patch("app.providers.openai_provider.AsyncOpenAI") as sdk:
        OpenAIProvider()
    sdk.assert_called_once_with(api_key="unit-test", max_retries=0)


@pytest.mark.asyncio
@pytest.mark.parametrize("winner", ["gemini", "openai"])
async def test_parallel_waits_for_valid_graph_and_calls_each_once(monkeypatch, winner):
    monkeypatch.setattr(settings, "parallel_case_generation", True)
    monkeypatch.setattr(settings, "ai_provider", "gemini")
    topic = "Inventory"
    text = "Inventory levels require checking deliveries."
    material = uuid.uuid4()
    chunk = RetrievedChunk(str(uuid.uuid4()), text, 0.99, str(material), 0)
    started = asyncio.Event()
    both = asyncio.Event()

    async def generate(name, **kwargs):
        if started.is_set():
            both.set()
        started.set()
        await asyncio.wait_for(both.wait(), 1)
        if name != winner:
            return {"source_supports_topic": True, "nodes": []}
        await asyncio.sleep(0.01)
        return {
            "source_supports_topic": True, "title": topic, "description": text, "root_node_index": 0,
            "nodes": [{"situation": text, "options": [
                {"text": "Check stock", "consequence": "Stock confirmed.", "next_node_index": 1},
                {"text": "Skip check", "consequence": "Risk of delay.", "next_node_index": 2},
                {"text": "Hold delivery", "consequence": "The customer waits.", "next_node_index": 3},
            ]}, {"situation": "The order is complete.", "options": []},
                {"situation": "The shipment is delayed.", "options": []},
                {"situation": "The order awaits manual approval.", "options": []}],
        }

    from functools import partial
    primary, alternate = MagicMock(model_name="first"), MagicMock(model_name="second")
    primary.generate_structured = AsyncMock(side_effect=partial(generate, "gemini"))
    alternate.generate_structured = AsyncMock(side_effect=partial(generate, "openai"))
    request = CaseGenerationRequest(course_id=uuid.uuid4(), material_ids=[material], topic_hint=topic)
    with patch("app.generation.case_generator.retrieve_chunks", AsyncMock(return_value=[chunk])), \
            patch("app.generation.case_generator.approved_case_fallback", return_value=alternate):
        result = await CaseGenerator(provider=primary).generate(request)
    assert result.provider == winner
    assert result.model == ("first" if winner == "gemini" else "second")
    primary.generate_structured.assert_awaited_once()
    alternate.generate_structured.assert_awaited_once()


@pytest.mark.asyncio
async def test_openai_balance_exhausted_blocks_repeat_calls(monkeypatch):
    from openai import RateLimitError
    from app.providers.openai_provider import OpenAIProvider

    monkeypatch.setattr(settings, "openai_api_key", "unit-test")
    with patch("app.providers.openai_provider.AsyncOpenAI") as sdk:
        client = OpenAIProvider()
        create = AsyncMock(side_effect=RateLimitError(
            "quota", response=MagicMock(status_code=429), body={"code": "credit_balance_exhausted"},
        ))
        sdk.return_value.chat.completions.create = create
        for _ in range(2):
            with pytest.raises(ProviderRateLimitError) as error:
                await client.generate_structured("inventory", {})
            assert error.value.retry_after >= 299
        create.assert_awaited_once()
