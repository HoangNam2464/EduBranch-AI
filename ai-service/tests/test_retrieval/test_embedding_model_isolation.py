"""
Unit & PostgreSQL 16 Integration Tests for embedding_model Vector Space Isolation
(Spec 020 / US4, T024, ADR-003 §2.2).

Proves:
  1. When chunks from 'gemini-embedding-001' and 'text-embedding-3-small' coexist in the
     SAME course on PostgreSQL 16, VectorRetriever returns strictly the active model's chunks
     (0 cross-model cosine comparisons).
  2. When chunks exist for the selected material ONLY under a different embedding_model,
     VectorRetriever raises EmbeddingModelMismatchError ('EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED').
"""

import socket
import uuid
from typing import Any
from unittest.mock import AsyncMock

import asyncpg
import numpy as np
import pytest

from app.core.config import settings
from app.core.exceptions import EmbeddingModelMismatchError
from app.providers.base import BaseLLMProvider
from app.retrieval.retriever import VectorRetriever

DIM = 768


def _db_available() -> bool:
    try:
        socket.create_connection((settings.postgres_host, settings.postgres_port), timeout=2).close()
        return True
    except OSError:
        return False


requires_db = pytest.mark.skipif(not _db_available(), reason="PostgreSQL not available")


def _unit_vec(idx: int) -> list[float]:
    v = np.zeros(DIM, dtype=np.float64)
    v[idx] = 1.0
    return v.tolist()


def _vec_literal(v: list[float]) -> str:
    return "[" + ",".join(f"{x:.8f}" for x in v) + "]"


class _StubEmbeddingProvider(BaseLLMProvider):
    def __init__(self, emb_model: str, query_vec: list[float]) -> None:
        self._emb_model = emb_model
        self._query_vec = query_vec
        self.query_calls: list[str] = []

    @property
    def embedding_model(self) -> str:
        return self._emb_model

    async def generate_text(self, prompt: str, system_prompt: str | None = None, **kwargs) -> str:
        return ""

    async def generate_structured(self, prompt: str, schema: dict[str, Any], system_prompt: str | None = None, **kwargs) -> dict[str, Any]:
        return {}

    async def generate_embedding(self, text: str) -> list[float]:
        return self._query_vec

    async def generate_query_embedding(self, text: str) -> list[float]:
        self.query_calls.append(text)
        return self._query_vec

    async def generate_embeddings_batch(self, texts: list[str]) -> list[list[float]]:
        return [self._query_vec for _ in texts]


@pytest.mark.asyncio
async def test_unit_retriever_uses_generate_query_embedding_and_raises_on_model_mismatch():
    provider = _StubEmbeddingProvider("text-embedding-3-small", _unit_vec(0))
    retriever = VectorRetriever(provider=provider)

    mock_conn = AsyncMock()
    mock_conn.fetch = AsyncMock(return_value=[])
    mock_conn.fetchval = AsyncMock(return_value=4)
    mock_conn.close = AsyncMock()

    retriever.get_db_connection = AsyncMock(return_value=mock_conn)  # type: ignore[method-assign]

    with pytest.raises(EmbeddingModelMismatchError, match="EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED"):
        await retriever.retrieve(query="Supply chain risk", course_id=uuid.uuid4())

    assert provider.query_calls == ["Supply chain risk"]


@requires_db
@pytest.mark.asyncio
async def test_pg16_cross_model_chunks_never_mix_and_mismatch_raises_cleanly():
    conn = await asyncpg.connect(settings.postgres_dsn)
    lecturer_id = uuid.uuid4()
    course_id = uuid.uuid4()
    mat_gemini = uuid.uuid4()
    mat_openai = uuid.uuid4()
    chunk_gemini = uuid.uuid4()
    chunk_openai = uuid.uuid4()
    same_vec = _vec_literal(_unit_vec(0))

    try:
        await conn.execute(
            "INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1, $2, 'h', 'Iso Lect', 'LECTURER')",
            lecturer_id,
            f"iso_{lecturer_id}@test.edu",
        )
        await conn.execute(
            "INSERT INTO courses (id, name, course_code, lecturer_id) VALUES ($1, 'Vector Iso', $2, $3)",
            course_id,
            f"ISO-{str(course_id)[:6]}",
            lecturer_id,
        )
        await conn.execute(
            """
            INSERT INTO teaching_materials (id, original_filename, stored_object_key, mime_type, size_bytes, course_id, uploaded_by, processing_status, chunk_count)
            VALUES
              ($1, 'gemini_doc.pdf', $3, 'application/pdf', 128, $5, $6, 'COMPLETED', 1),
              ($2, 'openai_doc.pdf', $4, 'application/pdf', 128, $5, $6, 'COMPLETED', 1)
            """,
            mat_gemini,
            mat_openai,
            f"iso/{mat_gemini}.pdf",
            f"iso/{mat_openai}.pdf",
            course_id,
            lecturer_id,
        )
        await conn.execute(
            """
            INSERT INTO document_chunks (id, material_id, course_id, chunk_index, chunk_text, embedding, token_count, embedding_model)
            VALUES
              ($1, $3, $5, 0, 'GEMINI_SPACE_CHUNK: Liquidity stress testing framework.', $6::vector, 12, 'gemini-embedding-001'),
              ($2, $4, $5, 0, 'OPENAI_SPACE_CHUNK: Identical vector coordinates in foreign embedding space.', $6::vector, 14, 'text-embedding-3-small')
            """,
            chunk_gemini,
            chunk_openai,
            mat_gemini,
            mat_openai,
            course_id,
            same_vec,
        )

        # 1. Querying course under Gemini returns ONLY gemini-embedding-001 chunk (0 OpenAI leakage)
        gemini_retriever = VectorRetriever(provider=_StubEmbeddingProvider("gemini-embedding-001", _unit_vec(0)))
        gem_res = await gemini_retriever.retrieve("liquidity stress", course_id=course_id, top_k=10)
        assert [c.chunk_id for c in gem_res] == [str(chunk_gemini)]
        assert all("OPENAI_SPACE_CHUNK" not in c.text for c in gem_res)

        # 2. Querying course under OpenAI returns ONLY text-embedding-3-small chunk (0 Gemini leakage)
        openai_retriever = VectorRetriever(provider=_StubEmbeddingProvider("text-embedding-3-small", _unit_vec(0)))
        oa_res = await openai_retriever.retrieve("liquidity stress", course_id=course_id, top_k=10)
        assert [c.chunk_id for c in oa_res] == [str(chunk_openai)]
        assert all("GEMINI_SPACE_CHUNK" not in c.text for c in oa_res)

        # 3. Selecting ONLY mat_gemini while active model is text-embedding-3-small raises EmbeddingModelMismatchError!
        with pytest.raises(EmbeddingModelMismatchError, match="EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED"):
            await openai_retriever.retrieve(
                "liquidity stress",
                course_id=course_id,
                material_ids=[mat_gemini],
                top_k=5,
            )
    finally:
        await conn.execute("DELETE FROM document_chunks WHERE course_id = $1", course_id)
        await conn.execute("DELETE FROM teaching_materials WHERE course_id = $1", course_id)
        await conn.execute("DELETE FROM courses WHERE id = $1", course_id)
        await conn.execute("DELETE FROM users WHERE id = $1", lecturer_id)
        await conn.close()
