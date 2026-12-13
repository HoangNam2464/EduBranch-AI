"""GeminiProvider embedding calls (BE-010/BE-011 fix, 2026-11-16).

Google retired text-embedding-004 (embedContent returns 404) and the SDK needs a
"models/<id>" resource name. Embeddings must stay 768-dim for document_chunks.
No network: google.generativeai.embed_content_async is mocked.
"""
from unittest.mock import AsyncMock, patch

import pytest

from app.core.config import settings
from app.core.exceptions import ProviderException
from app.providers import gemini_provider
from app.providers.gemini_provider import GeminiProvider, _model_path


def test_model_path_adds_models_prefix_once():
    assert _model_path("gemini-embedding-001") == "models/gemini-embedding-001"
    assert _model_path("models/gemini-embedding-001") == "models/gemini-embedding-001"
    assert _model_path(" tunedModels/x ") == "tunedModels/x"


def test_default_embedding_model_is_not_the_retired_one():
    assert "text-embedding-004" not in settings.gemini_embedding_model


@pytest.fixture
def provider(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "test-key-not-called")
    monkeypatch.setattr(settings, "gemini_embedding_model", "gemini-embedding-001")
    with patch.object(gemini_provider.genai, "configure"):
        yield GeminiProvider()


@pytest.mark.asyncio
async def test_single_embedding_requests_768_dims_with_resource_name(provider):
    mock = AsyncMock(return_value={"embedding": [0.1] * 768})
    with patch.object(gemini_provider.genai, "embed_content_async", mock):
        vec = await provider.generate_embedding("xin chào")
    assert len(vec) == 768
    kwargs = mock.await_args.kwargs
    assert kwargs["model"] == "models/gemini-embedding-001"
    assert kwargs["output_dimensionality"] == 768
    assert kwargs["content"] == "xin chào"


@pytest.mark.asyncio
async def test_batch_embedding_requests_768_dims_with_resource_name(provider):
    mock = AsyncMock(return_value={"embedding": [[0.1] * 768, [0.2] * 768]})
    with patch.object(gemini_provider.genai, "embed_content_async", mock):
        vecs = await provider.generate_embeddings_batch(["a", "b"])
    assert [len(v) for v in vecs] == [768, 768]
    kwargs = mock.await_args.kwargs
    assert kwargs["model"] == "models/gemini-embedding-001"
    assert kwargs["output_dimensionality"] == 768
    assert kwargs["content"] == ["a", "b"]


@pytest.mark.asyncio
async def test_batch_fallback_to_single_items_keeps_768_dims(provider):
    calls = []

    async def fake(**kwargs):
        calls.append(kwargs)
        if isinstance(kwargs["content"], list):
            raise RuntimeError("batch payload rejected")
        return {"embedding": [0.3] * 768}

    with patch.object(gemini_provider.genai, "embed_content_async", side_effect=fake):
        vecs = await provider.generate_embeddings_batch(["a", "b"])
    assert len(vecs) == 2
    assert all(c["output_dimensionality"] == 768 and c["model"] == "models/gemini-embedding-001" for c in calls)


@pytest.mark.asyncio
async def test_gemini_generation_never_enables_search_or_web_grounding(provider):
    """DEC-01: Gemini generation must use internal RAG context only (zero Google Search / tools)."""
    created_models: list[dict] = []

    class FakeModel:
        def __init__(self, **kwargs):
            created_models.append(kwargs)

        async def generate_content_async(self, _prompt):
            return type("Resp", (), {"text": '{"title":"T"}'})()

    with patch.object(gemini_provider.genai, "GenerativeModel", side_effect=FakeModel):
        await provider.generate_text("p", system_prompt="sys")
        await provider.generate_structured("p", schema={"type": "object", "properties": {}}, system_prompt="sys")

    assert len(created_models) == 2
    for kwargs in created_models:
        assert "tools" not in kwargs
        assert "tool_config" not in kwargs


@pytest.mark.asyncio
@pytest.mark.parametrize("texts", [
    ('{"evidence', '_access":"unknown"}'),
    ('{"evidence\n_access":"unknown"}',),
    ('{"focus":1,"focus":2}',),
])
async def test_json_mode_preserves_text_parts_without_inserting_or_removing_bytes(provider, texts):
    genai = gemini_provider.genai
    parts = [{"text": text} for text in texts]
    response = genai.types.GenerateContentResponse.from_response(
        genai.protos.GenerateContentResponse(candidates=[{"content": {"parts": parts}}]),
    )
    with patch.object(genai, "GenerativeModel") as model_type:
        generate = model_type.return_value.generate_content_async = AsyncMock(return_value=response)
        result = await provider.generate_text("challenge", system_prompt="sys", json_mode=True)

    assert result == "".join(texts)
    model_type.assert_called_once()
    generate.assert_awaited_once_with("challenge", generation_config=genai.GenerationConfig(
        response_mime_type="application/json",
    ))


@pytest.mark.asyncio
@pytest.mark.parametrize("envelope", [
    pytest.param({"candidates": []}, id="missing-candidate"),
    pytest.param({"prompt_feedback": {"block_reason": "SAFETY"}}, id="blocked-prompt"),
    pytest.param({"candidates": [{"finish_reason": "STOP"}]}, id="missing-parts"),
    pytest.param({"candidates": [
        {"content": {"parts": [{"text": "{}"}]}},
        {"content": {"parts": [{"text": "{}"}]}},
    ]}, id="ambiguous-candidates"),
    pytest.param({"candidates": [{"content": {"parts": [
        {"function_call": {"name": "unused"}},
    ]}}]}, id="non-text-only"),
    pytest.param({"candidates": [{"content": {"parts": [
        {"text": "{}"}, {"inline_data": {"mime_type": "application/octet-stream", "data": b"x"}},
    ]}}]}, id="mixed-content"),
    pytest.param({"candidates": [{"content": {"parts": [
        {"text": "{}"}, {"executable_code": {"language": "PYTHON", "code": "x = 1"}},
    ]}}]}, id="mixed-executable-code"),
])
async def test_json_mode_reports_no_usable_text_for_invalid_envelopes(provider, envelope):
    genai = gemini_provider.genai
    response = genai.types.GenerateContentResponse.from_response(
        genai.protos.GenerateContentResponse(**envelope),
    )
    with patch.object(genai, "GenerativeModel") as model_type:
        generate = model_type.return_value.generate_content_async = AsyncMock(return_value=response)
        assert await provider.generate_text("challenge", json_mode=True) == ""
    generate.assert_awaited_once()


@pytest.mark.asyncio
@pytest.mark.parametrize("failure", [ConnectionError("connection lost"), TimeoutError("timed out")])
@pytest.mark.parametrize("json_mode", [True, False])
async def test_text_generation_preserves_sdk_call_failure(provider, json_mode, failure):
    with patch.object(gemini_provider.genai, "GenerativeModel") as model_type:
        generate = model_type.return_value.generate_content_async = AsyncMock(side_effect=failure)
        with pytest.raises(ProviderException) as error:
            await provider.generate_text("challenge", json_mode=json_mode)
    assert error.value.__cause__ is failure
    generate.assert_awaited_once()


@pytest.mark.asyncio
async def test_plain_text_mode_keeps_legacy_sdk_text_and_options(provider):
    genai = gemini_provider.genai
    response = genai.types.GenerateContentResponse.from_response(
        genai.protos.GenerateContentResponse(candidates=[{"content": {"parts": [
            {"text": "first"}, {"text": "second"},
        ]}}]),
    )
    with patch.object(genai, "GenerativeModel") as model_type:
        generate = model_type.return_value.generate_content_async = AsyncMock(return_value=response)
        result = await provider.generate_text("ordinary text", system_prompt="sys", temperature=0.7)
    assert result == "first\nsecond"
    model_type.assert_called_once_with(model_name=provider._model_name, system_instruction="sys")
    generate.assert_awaited_once_with("ordinary text")


@pytest.mark.asyncio
async def test_gemini_provider_uses_ipv4_rest_sync_methods_in_runtime(monkeypatch):
    """Ensure Docker bridge environments use IPv4 REST sync SDK methods via asyncio.to_thread."""
    monkeypatch.setattr(settings, "gemini_api_key", "test-rest-key")
    with patch.object(gemini_provider.genai, "configure") as mock_cfg:
        prov = GeminiProvider()
    mock_cfg.assert_called_once_with(api_key="test-rest-key", transport="rest")
    assert gemini_provider._urllib3_conn.HAS_IPV6 is False

    class SyncRestModel:
        def __init__(self, **kwargs):
            self.kwargs = kwargs

        def generate_content(self, prompt, **_kw):
            return type("Resp", (), {"text": f"rest:{prompt}"})()

    with patch.object(gemini_provider.genai, "GenerativeModel", side_effect=SyncRestModel):
        out = await prov.generate_text("hello")
    assert out == "rest:hello"

    with patch.object(gemini_provider.genai, "embed_content", return_value={"embedding": [0.5] * 768}) as mock_emb:
        emb = await prov.generate_query_embedding("query")
    assert len(emb) == 768
    mock_emb.assert_called_once()



@pytest.mark.asyncio
@pytest.mark.parametrize("json_mode", [False, True])
async def test_transport_receives_remaining_generation_budget(provider, json_mode):
    with patch.object(gemini_provider.genai, "GenerativeModel") as model:
        generate = model.return_value.generate_content_async = AsyncMock(
            side_effect=gemini_provider.TransportTimeout("read timeout")
        )
        with pytest.raises(TimeoutError):
            await provider.generate_text("explain", json_mode=json_mode, timeout_seconds=4.25)
        assert generate.await_args.kwargs["request_options"] == {"timeout": 4.25, "retry": None}


@pytest.mark.asyncio
async def test_structured_transport_timeout_does_not_restart_the_budget(provider):
    with patch.object(gemini_provider.genai, "GenerativeModel") as model:
        generate = model.return_value.generate_content_async = AsyncMock(
            side_effect=gemini_provider.DeadlineExceeded("deadline")
        )
        with pytest.raises(TimeoutError):
            await provider.generate_structured("case", {"type": "object"}, timeout_seconds=5)
        assert generate.await_args.kwargs["request_options"] == {"timeout": 5, "retry": None}
