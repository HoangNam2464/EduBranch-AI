"""
EduBranch AI — LLM Provider Abstraction Base.

RULE: Route handlers and orchestration code MUST use this abstraction.
Never import openai or google.generativeai SDKs directly in route handlers.
Vendor-specific logic stays inside provider implementations.
"""

from abc import ABC, abstractmethod
from typing import Any


class BaseLLMProvider(ABC):
    """Abstract base class for all LLM providers."""

    @property
    def model_name(self) -> str:
        """Return the active generation model identifier."""
        return ""

    @property
    def embedding_model(self) -> str:
        """Return the canonical active embedding model identifier (e.g. 'gemini-embedding-001')."""
        return ""

    @property
    def embedding_model_name(self) -> str:
        """Alias returning the canonical active embedding model identifier."""
        return self.embedding_model

    @abstractmethod
    async def generate_text(self, prompt: str, system_prompt: str | None = None, **kwargs) -> str:
        """
        Generate text from the LLM.

        Args:
            prompt: The user/task prompt
            system_prompt: Optional system-level instructions
            **kwargs: Provider-specific options (temperature, max_tokens, json_mode, timeout_seconds, etc.)

        Returns:
            Generated text string
        """

    @abstractmethod
    async def generate_structured(
        self,
        prompt: str,
        schema: dict[str, Any],
        system_prompt: str | None = None,
        **kwargs,
    ) -> dict[str, Any]:
        """
        Generate structured JSON output validated against a schema.

        Args:
            prompt: The generation prompt
            schema: JSON Schema dict for structured output validation
            system_prompt: Optional system instructions

        Returns:
            Validated dict conforming to schema
        """

    @property
    def embedding_dimension(self) -> int:
        """
        Return the vector embedding dimension for this provider.

        Default is 768 (document_chunks.embedding is vector(768)).
        """
        return 768

    @abstractmethod
    async def generate_embedding(self, text: str) -> list[float]:
        """
        Generate a document vector embedding for the given text.
        """

    async def generate_query_embedding(self, text: str) -> list[float]:
        """
        Generate a search-query vector embedding for the given query text.
        Subclasses (e.g. GeminiProvider) override task_type to 'retrieval_query'.
        """
        return await self.generate_embedding(text)

    @abstractmethod
    async def generate_embeddings_batch(self, texts: list[str]) -> list[list[float]]:
        """
        Generate document embeddings for a batch of texts.
        """
