"""
EduBranch AI — Retrieval Service Layer.

Coordinates semantic search and prompt-safe context formatting via VectorRetriever:
  - Cosine similarity search over PostgreSQL pgvector
  - Course-level tenant isolation enforcement
  - <sources>...</sources> untrusted boundary wrapping
"""

from typing import Sequence

from app.providers.factory import get_provider
from app.retrieval.retriever import RetrievedChunk, VectorRetriever


async def retrieve_chunks(
    query: str,
    course_id: str,
    material_ids: list[str] | None = None,
    top_k: int | None = None,
) -> list[RetrievedChunk]:
    """
    High-level retrieval helper.
    Retrieves top-K chunks for course_id with optional material_ids scoping.
    """
    provider = get_provider()
    retriever = VectorRetriever(provider=provider)
    return await retriever.retrieve(
        query=query,
        course_id=course_id,
        material_ids=material_ids,
        top_k=top_k,
    )


def build_rag_context(chunks: Sequence[RetrievedChunk]) -> str:
    """
    Formats retrieved chunks inside <sources>...</sources> tags.
    """
    return VectorRetriever.wrap_untrusted_sources(chunks)


__all__ = [
    "RetrievedChunk",
    "VectorRetriever",
    "get_provider",
    "retrieve_chunks",
    "build_rag_context",
]
