"""
EduBranch AI — Google Gemini LLM Provider Implementation.

Implements BaseLLMProvider using the Google Generative AI SDK.
Used when app.core.config.settings.ai_provider == "gemini".
"""

import asyncio
import inspect
import json
import math
import re
import time
from typing import Any
from unittest.mock import AsyncMock

import google.generativeai as genai
from google.api_core.exceptions import DeadlineExceeded, ServiceUnavailable, TooManyRequests
from requests.exceptions import Timeout as TransportTimeout
import urllib3.util.connection as _urllib3_conn

from app.core.config import settings
from app.core.exceptions import ProviderConfigurationError, ProviderCooldownError, ProviderException, ProviderRateLimitError
from app.providers.base import BaseLLMProvider


# The SDK uses a single configured project per process. Embeddings have a separate quota.
_text_cooldowns: dict[str, tuple[float, type[ProviderCooldownError]]] = {}


def _check_cooldown(model: str) -> None:
    if entry := _text_cooldowns.get(model):
        until, error = entry
        remaining = math.ceil(until - time.monotonic())
        if remaining > 0:
            raise error(remaining)
        _text_cooldowns.pop(model, None)


def _retry_seconds(exc: TooManyRequests) -> int:
    for detail in exc.details or ():
        if isinstance(detail, dict):
            delay = detail.get("retryDelay", "")
        else:
            duration = getattr(detail, "retry_delay", None)
            if duration is None:
                continue
            delay = f"{duration.seconds + duration.nanos / 1e9}s"
        match = re.fullmatch(r"([0-9]{1,9}(?:[.][0-9]{1,9})?)s", str(delay))
        if match and (seconds := math.ceil(float(match[1]))) > 0:
            return seconds
    return 30


def _record_cooldown(model: str, exc: TooManyRequests | ServiceUnavailable) -> None:
    limited = isinstance(exc, TooManyRequests)
    seconds = _retry_seconds(exc) if limited else 5
    now = time.monotonic()
    # Concurrent calls can finish out of order. Preserve the longer restriction.
    previous = _text_cooldowns.get(model)
    if previous and previous[0] > now + seconds:
        until, error = previous
        raise error(math.ceil(until - now)) from exc
    error = ProviderRateLimitError if limited else ProviderCooldownError
    _text_cooldowns[model] = (now + seconds, error)
    raise error(seconds) from exc


_ORIG_EMBED_CONTENT_ASYNC = genai.embed_content_async


def _generation_options(timeout_seconds: float | None) -> dict[str, Any]:
    # Cancelling a to_thread await does not stop the underlying REST call.
    if timeout_seconds is None:
        return {}
    return {"request_options": {"timeout": float(timeout_seconds), "retry": None}}


async def _invoke_model_generate(model: Any, prompt: str, **gen_kwargs: Any) -> Any:
    """
    Execute Gemini content generation over IPv4 REST (`asyncio.to_thread(model.generate_content, ...)`)
    so Docker bridge networks without IPv6 routing never hang inside `grpc.aio`.
    Preserves `generate_content_async` fallback when unit-test doubles mock or define only async methods.
    """
    async_fn = getattr(model, "generate_content_async", None)
    sync_fn = getattr(model, "generate_content", None)
    if isinstance(async_fn, AsyncMock) or (sync_fn is None and callable(async_fn)):
        res = async_fn(prompt, **gen_kwargs)
        return await res if inspect.isawaitable(res) else res
    return await asyncio.to_thread(sync_fn, prompt, **gen_kwargs)


async def _invoke_embed_content(**embed_kwargs: Any) -> dict[str, Any]:
    """
    Execute Gemini embeddings over IPv4 REST (`asyncio.to_thread(genai.embed_content, ...)`),
    avoiding `google-generativeai 0.8.3`'s `embed_content_async` bug when `transport='rest'` is active,
    while preserving `genai.embed_content_async` monkeypatches in unit tests.
    """
    current_async = genai.embed_content_async
    if current_async is not _ORIG_EMBED_CONTENT_ASYNC:
        res = current_async(**embed_kwargs)
        return await res if inspect.isawaitable(res) else res
    return await asyncio.to_thread(genai.embed_content, **embed_kwargs)


def _model_path(name: str) -> str:
    """The Gemini SDK needs a resource name ("models/<id>"); accept a bare id from the env too."""
    name = name.strip()
    return name if name.startswith(("models/", "tunedModels/")) else f"models/{name}"


def _canonical_embedding_id(name: str) -> str:
    cleaned = name.strip()
    return cleaned.removeprefix("models/")


def _sanitize_schema_for_gemini(schema: dict[str, Any]) -> dict[str, Any]:
    """
    Sanitize Pydantic model_json_schema() for Google Generative AI SDK.
    Resolves $ref from $defs and filters schema keywords to the exact subset
    supported by Google's protobuf content.Schema:
    ['type', 'format', 'description', 'nullable', 'enum', 'items', 'properties', 'required'].
    Preserves all arbitrary property names inside 'properties' mappings.
    """
    defs = schema.get("$defs", {})

    def resolve_and_filter(obj: Any) -> Any:
        if isinstance(obj, dict):
            if "$ref" in obj:
                ref_key = obj["$ref"].split("/")[-1]
                target = defs.get(ref_key, {})
                merged = {k: v for k, v in obj.items() if k != "$ref"}
                merged.update(target)
                return resolve_and_filter(merged)

            allowed = {"type", "format", "description", "nullable", "enum", "items", "properties", "required"}
            res: dict[str, Any] = {}
            for k, v in obj.items():
                if k == "properties" and isinstance(v, dict):
                    res["properties"] = {
                        prop_name: resolve_and_filter(prop_schema) for prop_name, prop_schema in v.items()
                    }
                elif k in allowed:
                    res[k] = resolve_and_filter(v)
            return res
        elif isinstance(obj, list):
            return [resolve_and_filter(item) for item in obj]
        return obj

    return resolve_and_filter(schema)


class GeminiProvider(BaseLLMProvider):
    """Google Gemini provider using Gemini 3.5 Flash for generation and gemini-embedding-001 (768d)."""

    def __init__(
        self,
        model_name: str | None = None,
        embedding_model: str | None = None,
    ) -> None:
        if not settings.gemini_api_key:
            raise ProviderConfigurationError("GEMINI_API_KEY is not configured")
        _urllib3_conn.HAS_IPV6 = False
        genai.configure(api_key=settings.gemini_api_key, transport="rest")
        self._model_name = (model_name or settings.gemini_model).strip()
        raw_emb = embedding_model or settings.gemini_embedding_model
        self._embedding_model_id = _canonical_embedding_id(raw_emb)
        self._embedding_model = _model_path(raw_emb)

    @property
    def model_name(self) -> str:
        return self._model_name

    @property
    def embedding_model(self) -> str:
        return self._embedding_model_id

    @property
    def embedding_dimension(self) -> int:
        """Embeddings are requested at 768 dimensions to match document_chunks.embedding vector(768)."""
        return 768

    def _embed_kwargs(self, task_type: str = "retrieval_document") -> dict[str, Any]:
        return {
            "model": self._embedding_model,
            "task_type": task_type,
            "output_dimensionality": self.embedding_dimension,
        }

    async def generate_text(
        self,
        prompt: str,
        system_prompt: str | None = None,
        *,
        json_mode: bool = False,
        **kwargs,
    ) -> str:
        timeout_seconds = kwargs.pop("timeout_seconds", None)
        _check_cooldown(self._model_name)
        try:
            model = genai.GenerativeModel(
                model_name=self._model_name,
                system_instruction=system_prompt,
            )
            options = _generation_options(timeout_seconds)
            if json_mode:
                coro = _invoke_model_generate(
                    model,
                    prompt,
                    generation_config=genai.GenerationConfig(response_mime_type="application/json"),
                    **options,
                )
                response = (
                    await asyncio.wait_for(coro, timeout=float(timeout_seconds))
                    if timeout_seconds is not None
                    else await coro
                )
                candidates = response.candidates
                if len(candidates) != 1:
                    return ""
                parts = candidates[0].content.parts
                if any("text" not in part for part in parts):
                    return ""
                return "".join(part.text for part in parts)

            coro = _invoke_model_generate(model, prompt, **options)
            response = (
                await asyncio.wait_for(coro, timeout=float(timeout_seconds))
                if timeout_seconds is not None
                else await coro
            )
            return response.text or ""
        except (asyncio.TimeoutError, DeadlineExceeded, TransportTimeout) as e:
            if timeout_seconds is not None:
                raise asyncio.TimeoutError("Gemini text generation timed out") from e
            raise ProviderException(f"Gemini text generation failed: {e}") from e
        except (TooManyRequests, ServiceUnavailable) as e:
            _record_cooldown(self._model_name, e)
        except Exception as e:
            raise ProviderException(f"Gemini text generation failed: {e}") from e

    async def generate_structured(
        self,
        prompt: str,
        schema: dict[str, Any],
        system_prompt: str | None = None,
        **kwargs,
    ) -> dict[str, Any]:
        timeout_seconds = kwargs.pop("timeout_seconds", None)
        _check_cooldown(self._model_name)
        try:
            sanitized_schema = _sanitize_schema_for_gemini(schema)
            model = genai.GenerativeModel(
                model_name=self._model_name,
                system_instruction=system_prompt,
                generation_config=genai.GenerationConfig(
                    response_mime_type="application/json",
                    response_schema=sanitized_schema,
                ),
            )
            coro = _invoke_model_generate(model, prompt, **_generation_options(timeout_seconds))
            response = (
                await asyncio.wait_for(coro, timeout=float(timeout_seconds))
                if timeout_seconds is not None
                else await coro
            )
            return json.loads(response.text or "{}")
        except (asyncio.TimeoutError, DeadlineExceeded, TransportTimeout) as e:
            if timeout_seconds is not None:
                raise asyncio.TimeoutError("Gemini structured generation timed out") from e
            raise ProviderException(f"Gemini structured generation failed: {e}") from e
        except (TooManyRequests, ServiceUnavailable) as e:
            _record_cooldown(self._model_name, e)
        except Exception as e:
            raise ProviderException(f"Gemini structured generation failed: {e}") from e

    async def generate_embedding(self, text: str, *, timeout_seconds: float | None = None) -> list[float]:
        effective_timeout = (
            float(timeout_seconds)
            if timeout_seconds is not None
            else float(settings.ai_ingestion_internal_timeout_seconds)
        )
        try:
            result = await asyncio.wait_for(
                _invoke_embed_content(
                    content=text,
                    **self._embed_kwargs("retrieval_document"),
                ),
                timeout=effective_timeout,
            )
            return result["embedding"]
        except Exception as e:
            raise ProviderException(f"Gemini embedding failed: {e}") from e

    async def generate_query_embedding(self, text: str, *, timeout_seconds: float | None = None) -> list[float]:
        effective_timeout = (
            float(timeout_seconds)
            if timeout_seconds is not None
            else min(
                float(settings.ai_case_gen_attempt_timeout_seconds),
                float(settings.ai_challenge_llm_timeout_seconds),
            )
        )
        try:
            result = await asyncio.wait_for(
                _invoke_embed_content(
                    content=text,
                    **self._embed_kwargs("retrieval_query"),
                ),
                timeout=effective_timeout,
            )
            return result["embedding"]
        except Exception as e:
            raise ProviderException(f"Gemini query embedding failed: {e}") from e

    async def generate_embeddings_batch(
        self,
        texts: list[str],
        *,
        timeout_seconds: float | None = None,
    ) -> list[list[float]]:
        if not texts:
            return []
        total_budget = (
            float(timeout_seconds)
            if timeout_seconds is not None
            else float(settings.ai_ingestion_internal_timeout_seconds)
        )
        deadline = time.monotonic() + total_budget
        try:
            results: list[list[float]] = []
            batch_size = 50
            doc_kwargs = self._embed_kwargs("retrieval_document")
            for i in range(0, len(texts), batch_size):
                batch = texts[i : i + batch_size]
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise TimeoutError(f"Gemini batch embedding timed out after {total_budget}s")
                try:
                    res = await asyncio.wait_for(
                        _invoke_embed_content(content=batch, **doc_kwargs),
                        timeout=remaining,
                    )
                    embs = res.get("embedding", [])
                    if isinstance(embs, list) and len(embs) > 0 and isinstance(embs[0], list):
                        results.extend(embs)
                    elif isinstance(embs, list) and len(batch) == 1 and isinstance(embs[0], (int, float)):
                        results.append(embs)
                    else:
                        raise ValueError("Unexpected embedding response structure from Gemini API")
                except (asyncio.TimeoutError, TimeoutError):
                    raise
                except Exception:
                    for text in batch:
                        rem_single = deadline - time.monotonic()
                        if rem_single <= 0:
                            raise TimeoutError(f"Gemini batch embedding timed out after {total_budget}s")
                        single_res = await asyncio.wait_for(
                            _invoke_embed_content(content=text, **doc_kwargs),
                            timeout=rem_single,
                        )
                        results.append(single_res["embedding"])
            return results
        except Exception as e:
            raise ProviderException(f"Gemini batch embedding failed: {e}") from e

    embed_documents = generate_embeddings_batch
