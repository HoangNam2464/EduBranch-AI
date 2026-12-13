"""
Unit tests for OpenAIProvider (768d dimensions, json_mode -> json_object, timeouts),
GeminiProvider (retrieval_query vs retrieval_document task_type), and Provider Factory
task/embedding resolution (Spec 020 / T3, T10, AI-A01, AI-A06).
"""

import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.core.config import Settings, settings
from app.core.exceptions import ProviderException
from app.providers import factory, gemini_provider
from app.providers.gemini_provider import GeminiProvider
from app.providers.openai_provider import OpenAIProvider


@pytest.fixture(autouse=True)
def clear_factory_cache():
    factory.get_provider.cache_clear()
    yield
    factory.get_provider.cache_clear()


@pytest.fixture
def gemini(monkeypatch):
    monkeypatch.setattr(gemini_provider, "_text_cooldowns", {})
    monkeypatch.setattr(settings, "gemini_api_key", "test-gemini-key")
    monkeypatch.setattr(settings, "gemini_model", "gemini-3.5-flash")
    monkeypatch.setattr(settings, "gemini_embedding_model", "gemini-embedding-001")
    with patch.object(gemini_provider.genai, "configure"):
        yield GeminiProvider()


@pytest.fixture
def openai_prov(monkeypatch):
    monkeypatch.setattr(settings, "openai_api_key", "sk-test-openai-key")
    monkeypatch.setattr(settings, "openai_model", "gpt-4o-mini")
    monkeypatch.setattr(settings, "openai_embedding_model", "text-embedding-3-small")
    mock_client = MagicMock()
    mock_client.chat = MagicMock()
    mock_client.chat.completions = MagicMock()
    mock_client.embeddings = MagicMock()
    with patch("app.providers.openai_provider.AsyncOpenAI", return_value=mock_client):
        prov = OpenAIProvider()
        prov._mock_client = mock_client  # type: ignore[attr-defined]
        yield prov


@pytest.mark.asyncio
async def test_gemini_distinguishes_retrieval_document_vs_retrieval_query(gemini):
    mock_embed = AsyncMock(return_value={"embedding": [0.1] * 768})
    with patch.object(gemini_provider.genai, "embed_content_async", mock_embed):
        doc_vec = await gemini.generate_embedding("Document chunk text")
        query_vec = await gemini.generate_query_embedding("Student search query")

    assert len(doc_vec) == 768
    assert len(query_vec) == 768
    assert gemini.embedding_model == "gemini-embedding-001"

    doc_call = mock_embed.await_args_list[0].kwargs
    query_call = mock_embed.await_args_list[1].kwargs
    assert doc_call["task_type"] == "retrieval_document"
    assert query_call["task_type"] == "retrieval_query"
    assert doc_call["output_dimensionality"] == 768
    assert query_call["output_dimensionality"] == 768


@pytest.mark.asyncio
async def test_openai_embeddings_enforce_768_dimensions_and_model_name(openai_prov):
    assert openai_prov.embedding_dimension == 768
    assert openai_prov.embedding_model == "text-embedding-3-small"

    openai_prov._mock_client.embeddings.create = AsyncMock(
        side_effect=[
            SimpleNamespace(data=[SimpleNamespace(index=0, embedding=[0.2] * 768)]),
            SimpleNamespace(data=[SimpleNamespace(index=0, embedding=[0.3] * 768)]),
            SimpleNamespace(
                data=[
                    SimpleNamespace(index=1, embedding=[0.5] * 768),
                    SimpleNamespace(index=0, embedding=[0.4] * 768),
                ]
            ),
        ]
    )

    single = await openai_prov.generate_embedding("Chunk A")
    query = await openai_prov.generate_query_embedding("Query A")
    batch = await openai_prov.generate_embeddings_batch(["Chunk 1", "Chunk 2"])

    assert len(single) == 768
    assert len(query) == 768
    assert len(batch) == 2 and batch[0][0] == 0.4 and batch[1][0] == 0.5

    for call in openai_prov._mock_client.embeddings.create.await_args_list:
        assert call.kwargs["dimensions"] == 768
        assert call.kwargs["model"] == "text-embedding-3-small"
        assert call.kwargs["timeout"] > 0


@pytest.mark.asyncio
async def test_openai_generate_text_maps_json_mode_to_response_format_without_type_error(openai_prov):
    openai_prov._mock_client.chat.completions.create = AsyncMock(
        return_value=SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content='{"ok": true}'))]
        )
    )

    out = await openai_prov.generate_text(
        "Classify turn",
        system_prompt="Return a JSON object.",
        json_mode=True,
        temperature=0.2,
        timeout_seconds=12.5,
    )
    assert out == '{"ok": true}'

    call_kwargs = openai_prov._mock_client.chat.completions.create.await_args.kwargs
    assert "json_mode" not in call_kwargs
    assert "timeout_seconds" not in call_kwargs
    assert call_kwargs["response_format"] == {"type": "json_object"}
    assert call_kwargs["timeout"] == 12.5
    assert call_kwargs["temperature"] == 0.2


@pytest.mark.asyncio
async def test_openai_generate_structured_injects_schema_and_enforces_timeout(openai_prov):
    schema = {
        "type": "object",
        "properties": {"title": {"type": "string"}},
        "required": ["title"],
    }
    openai_prov._mock_client.chat.completions.create = AsyncMock(
        return_value=SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content='{"title": "Supply Chain Crisis"}'))]
        )
    )

    parsed = await openai_prov.generate_structured(
        prompt="Generate case",
        schema=schema,
        system_prompt="You are a professor.",
        timeout_seconds=18.0,
    )
    assert parsed == {"title": "Supply Chain Crisis"}

    call_kwargs = openai_prov._mock_client.chat.completions.create.await_args.kwargs
    assert call_kwargs["response_format"] == {"type": "json_object"}
    assert call_kwargs["timeout"] == 18.0
    assert "JSON Schema" in call_kwargs["messages"][0]["content"]


def test_settings_supports_both_llm_provider_and_ai_provider_plus_embedding_override(monkeypatch):
    # _env_file=None still inherits deployment overrides from the process.
    monkeypatch.delenv("AI_CASE_GEN_TOTAL_TIMEOUT_SECONDS", raising=False)
    monkeypatch.delenv("AI_CASE_GEN_ATTEMPT_TIMEOUT_SECONDS", raising=False)
    s_llm = Settings(_env_file=None, LLM_PROVIDER="openai", EMBEDDING_PROVIDER="gemini")
    assert s_llm.ai_provider == "openai"
    assert s_llm.llm_provider == "openai"
    assert s_llm.effective_embedding_provider == "gemini"
    assert s_llm.effective_embedding_model_name == "gemini-embedding-001"
    assert s_llm.resolve_task_model("case_gen") == "gpt-4o-mini"

    s_ai = Settings(_env_file=None, AI_PROVIDER="gemini", EMBEDDING_PROVIDER="")
    assert s_ai.ai_provider == "gemini"
    assert s_ai.effective_embedding_provider == "gemini"
    assert s_ai.effective_embedding_model_name == "gemini-embedding-001"
    assert s_ai.rag_chunk_size == 600
    assert s_ai.rag_chunk_overlap == 100
    assert s_ai.ai_case_gen_total_timeout_seconds == 45.0
    assert s_ai.ai_case_gen_attempt_timeout_seconds == 38.0


@pytest.mark.asyncio
async def test_gemini_embeddings_enforce_bounded_timeout(gemini):
    """F-QG2-07: Stalled Gemini query/batch embedding calls abort cleanly via asyncio.wait_for."""
    async def hang_forever(*args, **kwargs):
        await asyncio.sleep(1.0)
        return {"embedding": [0.1] * 768}

    with patch.object(gemini_provider.genai, "embed_content_async", side_effect=hang_forever):
        with pytest.raises(ProviderException, match="Gemini query embedding failed"):
            await gemini.generate_query_embedding("stalled query", timeout_seconds=0.05)

        with pytest.raises(ProviderException, match="Gemini batch embedding failed"):
            await gemini.embed_documents(["doc 1", "doc 2"], timeout_seconds=0.05)


@pytest.mark.asyncio
async def test_gemini_preserves_retry_info_without_provider_body(gemini):
    from google.api_core.exceptions import TooManyRequests
    from app.core.exceptions import ProviderRateLimitError

    err = TooManyRequests("private diagnostic", details=[{"retryDelay": "57299.2s"}])
    with patch.object(gemini_provider, "_invoke_model_generate", side_effect=err):
        with pytest.raises(ProviderRateLimitError) as caught:
            await gemini.generate_text("Question")
    assert caught.value.retry_after == 57300
    assert "private diagnostic" not in str(caught.value)


@pytest.mark.asyncio
@pytest.mark.parametrize("status, delay", [(429, 30), (503, 5)])
async def test_gemini_text_backoff_shared_only_by_same_model(gemini, monkeypatch, status, delay):
    from types import SimpleNamespace
    from google.api_core.exceptions import ServiceUnavailable, TooManyRequests
    from app.core.exceptions import ProviderCooldownError, ProviderRateLimitError

    clock = 100.0
    monkeypatch.setattr(gemini_provider, "time", SimpleNamespace(monotonic=lambda: clock, time=lambda: clock))
    unavailable = TooManyRequests if status == 429 else ServiceUnavailable
    expected = ProviderRateLimitError if status == 429 else ProviderCooldownError
    call = AsyncMock(side_effect=[unavailable("private"), SimpleNamespace(text="ok")])
    monkeypatch.setattr(gemini_provider, "_invoke_model_generate", call)
    with pytest.raises(expected) as first:
        await gemini.generate_text("first")
    assert first.value.retry_after == delay
    assert "private" not in str(first.value)
    clock += 1.25
    gemini_provider._check_cooldown("other-model")
    with pytest.raises(expected) as blocked:
        await GeminiProvider().generate_structured("second", {"type": "object"})
    assert blocked.value.retry_after == delay - 1
    assert call.await_count == 1
    clock += delay
    assert await gemini.generate_text("third") == "ok"
    assert call.await_count == 2
