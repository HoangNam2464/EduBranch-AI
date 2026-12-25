"""
EduBranch AI — OpenAI LLM Provider Implementation.

Implements BaseLLMProvider using the OpenAI SDK as a controlled fallback:
  - Enforces 768-dimensional embeddings (dimensions=768 on text-embedding-3-small)
    matching document_chunks.embedding vector(768).
  - Translates json_mode=True into response_format={"type": "json_object"}
    without passing unknown kwargs to chat.completions.create.
  - Enforces bounded per-call timeouts.
"""

import asyncio
import json
import time
from typing import Any

from openai import AsyncOpenAI, RateLimitError

from app.core.config import settings
from app.core.exceptions import ProviderConfigurationError, ProviderException, ProviderRateLimitError
from app.providers.base import BaseLLMProvider


class OpenAIProvider(BaseLLMProvider):
    """OpenAI provider using GPT-4o-mini and 768d text-embedding-3-small."""

    EMBEDDING_DIMENSION = 768

    def __init__(
        self,
        model_name: str | None = None,
        embedding_model: str | None = None,
    ) -> None:
        if not settings.openai_api_key:
            raise ProviderConfigurationError("OPENAI_API_KEY is not configured")
        self._structured_retry_at = 0.0
        self._client = AsyncOpenAI(api_key=settings.openai_api_key, max_retries=0)
        self._model = (model_name or settings.openai_model).strip()
        self._embedding_model = (embedding_model or settings.openai_embedding_model).strip()

    @property
    def model_name(self) -> str:
        return self._model

    @property
    def embedding_model(self) -> str:
        return self._embedding_model

    @property
    def embedding_dimension(self) -> int:
        """Pinned to 768 dimensions to match document_chunks.embedding vector(768) (T3 / AI-A01)."""
        return self.EMBEDDING_DIMENSION

    def _resolve_timeout(self, kwargs: dict[str, Any], default_timeout: float) -> float:
        explicit = kwargs.pop("timeout_seconds", None)
        if explicit is not None:
            return float(explicit)
        if "timeout" in kwargs and kwargs["timeout"] is not None:
            return float(kwargs.pop("timeout"))
        return float(default_timeout)

    async def generate_text(
        self,
        prompt: str,
        system_prompt: str | None = None,
        **kwargs,
    ) -> str:
        json_mode = bool(kwargs.pop("json_mode", False))
        timeout_sec = self._resolve_timeout(kwargs, settings.ai_case_gen_attempt_timeout_seconds)

        messages: list[dict[str, str]] = []
        effective_system = system_prompt
        if json_mode and "json" not in prompt.lower() and "json" not in (effective_system or "").lower():
            effective_system = (
                f"{effective_system}\nRespond strictly with a valid JSON object."
                if effective_system
                else "Respond strictly with a valid JSON object."
            )
        if effective_system:
            messages.append({"role": "system", "content": effective_system})
        messages.append({"role": "user", "content": prompt})

        request_kwargs: dict[str, Any] = dict(kwargs)
        if json_mode:
            request_kwargs["response_format"] = {"type": "json_object"}

        try:
            response = await self._client.chat.completions.create(
                model=self._model,
                messages=messages,
                timeout=timeout_sec,
                **request_kwargs,
            )
            return response.choices[0].message.content or ""
        except asyncio.TimeoutError:
            raise
        except Exception as e:
            raise ProviderException(f"OpenAI text generation failed: {e}") from e

    async def generate_structured(
        self,
        prompt: str,
        schema: dict[str, Any],
        system_prompt: str | None = None,
        **kwargs,
    ) -> dict[str, Any]:
        kwargs.pop("json_mode", None)
        timeout_sec = self._resolve_timeout(kwargs, settings.ai_case_gen_attempt_timeout_seconds)

        remaining = self._structured_retry_at - time.monotonic()
        if remaining > 0:
            raise ProviderRateLimitError(int(remaining) + 1)

        schema_instruction = (
            "Respond strictly with a single valid JSON object conforming to this JSON Schema:\n"
            + json.dumps(schema, ensure_ascii=False)
        )
        combined_system = (
            f"{system_prompt}\n\n{schema_instruction}" if system_prompt else schema_instruction
        )
        messages = [
            {"role": "system", "content": combined_system},
            {"role": "user", "content": prompt},
        ]

        try:
            response = await self._client.chat.completions.create(
                model=self._model,
                messages=messages,
                response_format={"type": "json_object"},
                timeout=timeout_sec,
                **kwargs,
            )
            raw = response.choices[0].message.content or "{}"
            return json.loads(raw)
        except asyncio.TimeoutError:
            raise
        except RateLimitError as e:
            delay = 300 if e.code in ("credit_balance_exhausted", "insufficient_quota") else 30
            self._structured_retry_at = time.monotonic() + delay
            raise ProviderRateLimitError(delay) from e
        except Exception as e:
            raise ProviderException("OpenAI structured generation failed") from e

    async def generate_embedding(self, text: str) -> list[float]:
        try:
            response = await self._client.embeddings.create(
                model=self._embedding_model,
                input=text,
                dimensions=self.embedding_dimension,
                timeout=float(settings.ai_ingestion_internal_timeout_seconds),
            )
            return response.data[0].embedding
        except Exception as e:
            raise ProviderException(f"OpenAI embedding failed: {e}") from e

    async def generate_query_embedding(self, text: str) -> list[float]:
        return await self.generate_embedding(text)

    async def generate_embeddings_batch(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        try:
            results: list[list[float]] = []
            batch_size = 50
            for i in range(0, len(texts), batch_size):
                batch = texts[i : i + batch_size]
                response = await self._client.embeddings.create(
                    model=self._embedding_model,
                    input=batch,
                    dimensions=self.embedding_dimension,
                    timeout=float(settings.ai_ingestion_internal_timeout_seconds),
                )
                batch_embeddings = [
                    item.embedding for item in sorted(response.data, key=lambda x: x.index)
                ]
                results.extend(batch_embeddings)
            return results
        except Exception as e:
            raise ProviderException(f"OpenAI batch embedding failed: {e}") from e
