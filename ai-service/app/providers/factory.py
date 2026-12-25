"""
EduBranch AI — LLM & Embedding Provider Factory.

Resolves task-scoped LLM providers (case_gen vs challenge) and independent
embedding providers (supporting EMBEDDING_PROVIDER override while testing
controlled OpenAI LLM fallback).
"""

from hashlib import sha256
from typing import Literal

from app.core.config import settings
from app.providers.base import BaseLLMProvider

TaskScope = Literal["default", "case_gen", "challenge", "feedback_suggest"]

_provider_cache: dict[tuple[str, str, str, str], BaseLLMProvider] = {}


def _instantiate_provider(
    provider_name: str,
    model_name: str,
    embedding_model: str,
) -> BaseLLMProvider:
    if provider_name == "openai":
        api_key = settings.openai_api_key
        cache_key = ("openai", model_name, embedding_model, api_key)
        if cache_key not in _provider_cache:
            from app.providers.openai_provider import OpenAIProvider

            _provider_cache[cache_key] = OpenAIProvider(
                model_name=model_name,
                embedding_model=embedding_model,
            )
        return _provider_cache[cache_key]

    if provider_name == "gemini":
        api_key = settings.gemini_api_key
        cache_key = ("gemini", model_name, embedding_model, api_key)
        if cache_key not in _provider_cache:
            from app.providers.gemini_provider import GeminiProvider

            _provider_cache[cache_key] = GeminiProvider(
                model_name=model_name,
                embedding_model=embedding_model,
            )
        return _provider_cache[cache_key]

    raise ValueError(f"Unknown AI provider: {provider_name}")


def get_provider(task: TaskScope = "default") -> BaseLLMProvider:
    """
    Return the active LLM provider for the requested task scope.
    Supports both AI_PROVIDER and LLM_PROVIDER via settings.ai_provider.
    """
    provider_name = settings.ai_provider
    model_name = settings.resolve_task_model(task=task, provider_override=provider_name)
    emb_model = (
        settings.gemini_embedding_model if provider_name == "gemini" else settings.openai_embedding_model
    )
    return _instantiate_provider(provider_name, model_name, emb_model)


def approved_case_fallback(topic: str, excerpts: list[str]) -> BaseLLMProvider | None:
    """D4: a reviewed topic and every excerpt are required, even on quota exhaustion."""
    if settings.ai_provider != "gemini" or not settings.openai_api_key.strip() or not excerpts:
        return None

    def approved(text: str, hashes: str) -> bool:
        return sha256(text.encode("utf-8")).hexdigest() in {h.strip().lower() for h in hashes.split(",")}

    if not approved(topic, settings.openai_approved_topic_sha256):
        return None
    if not all(approved(text, settings.openai_approved_chunk_sha256) for text in excerpts):
        return None
    return _instantiate_provider("openai", settings.openai_model, settings.openai_embedding_model)


def get_embedding_provider() -> BaseLLMProvider:
    """
    Return the active embedding provider (inherits LLM_PROVIDER when EMBEDDING_PROVIDER is empty).
    """
    emb_provider = settings.effective_embedding_provider
    if emb_provider == "local_e5":
        from app.providers.local_e5 import LocalE5

        key = ("local_e5", "", settings.effective_embedding_model_name, "")
        if key not in _provider_cache:
            _provider_cache[key] = LocalE5(settings.effective_embedding_model_name)
        return _provider_cache[key]
    model_name = settings.resolve_task_model(task="default", provider_override=emb_provider)
    emb_model = (
        settings.gemini_embedding_model if emb_provider == "gemini" else settings.openai_embedding_model
    )
    return _instantiate_provider(emb_provider, model_name, emb_model)


def _clear_provider_cache() -> None:
    _provider_cache.clear()


get_provider.cache_clear = _clear_provider_cache  # type: ignore[attr-defined]
get_embedding_provider.cache_clear = _clear_provider_cache  # type: ignore[attr-defined]
