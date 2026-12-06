"""
EduBranch AI — Document Chunks Persistence & HNSW Vector Store [OPS-003 / Spec 020].

Implements persistence and indexing for document text chunks and vector embeddings:
  - Batch insertion into PostgreSQL `document_chunks` with `token_count` and `embedding_model`
  - HNSW index support using `vector_cosine_ops` with `embedding_model` space isolation
  - Foreign key validation and CASCADE deletion semantics upon material cleanup
"""

import uuid
from dataclasses import dataclass
from datetime import datetime, timezone

import asyncpg
import numpy as np
from pgvector.asyncpg import register_vector

from app.core.config import settings
from app.core.db import PooledConnectionProxy
from app.core.exceptions import DatabaseException, RetrievalException
from app.core.logging import logger
from app.ingestion.token_counter import count_tokens


@dataclass
class ChunkRecord:
    """Represents a persisted text chunk with metadata."""

    id: str
    material_id: str
    course_id: str
    chunk_index: int
    chunk_text: str
    page_number: int | None = None
    token_count: int | None = None
    embedding_model: str | None = None
    similarity: float | None = None


class VectorStore:
    """
    Manages vector embeddings and chunk persistence in PostgreSQL using pgvector.
    Leverages HNSW index with vector_cosine_ops and strict embedding_model isolation.
    """

    def __init__(self, expected_dim: int = 768):
        self.expected_dim = expected_dim

    async def register_pgvector(self, conn: asyncpg.Connection) -> None:
        """Register pgvector type codecs on the active asyncpg connection."""
        target = conn.raw_connection if isinstance(conn, PooledConnectionProxy) else conn
        await register_vector(target)

    async def insert_chunks(
        self,
        conn: asyncpg.Connection,
        material_id: str,
        course_id: str,
        chunk_texts: list[str],
        embeddings: list[list[float]],
        page_numbers: list[int | None] | None = None,
        token_counts: list[int | None] | None = None,
        embedding_model: str | None = None,
    ) -> int:
        """
        Batch-insert chunk records, vector embeddings, token_count, and embedding_model
        into document_chunks.
        """
        if not chunk_texts or not embeddings:
            logger.info("vector_store_insert_empty", material_id=material_id)
            return 0

        if len(chunk_texts) != len(embeddings):
            raise DatabaseException(
                f"Mismatch between chunk texts count ({len(chunk_texts)}) and embeddings count ({len(embeddings)})"
            )

        await self.register_pgvector(conn)

        mat_uuid = uuid.UUID(material_id)
        crs_uuid = uuid.UUID(course_id)
        now = datetime.now(timezone.utc)
        active_model = (embedding_model or settings.effective_embedding_model_name).strip().removeprefix("models/")

        rows = []
        for idx, (text, emb) in enumerate(zip(chunk_texts, embeddings)):
            if len(emb) != self.expected_dim:
                logger.warning(
                    "vector_dimension_warning",
                    expected=self.expected_dim,
                    received=len(emb),
                    chunk_index=idx,
                )

            page = page_numbers[idx] if page_numbers and idx < len(page_numbers) else None
            raw_tok = token_counts[idx] if token_counts and idx < len(token_counts) else None
            tok_count = int(raw_tok) if raw_tok is not None and int(raw_tok) >= 1 else max(1, count_tokens(text, active_model))
            vec_data = np.array(emb, dtype=np.float32)

            rows.append(
                (
                    uuid.uuid4(),
                    mat_uuid,
                    crs_uuid,
                    idx,
                    text,
                    vec_data,
                    page,
                    now,
                    tok_count,
                    active_model,
                )
            )

        await conn.executemany(
            """
            INSERT INTO document_chunks (
                id, material_id, course_id, chunk_index, chunk_text, embedding,
                page_number, created_at, token_count, embedding_model
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            """,
            rows,
        )

        logger.info(
            "vector_store_chunks_inserted",
            material_id=material_id,
            count=len(rows),
            embedding_model=active_model,
        )
        return len(rows)

    async def search_similar(
        self,
        conn: asyncpg.Connection,
        course_id: str,
        query_embedding: list[float],
        top_k: int = 5,
        material_ids: list[str] | None = None,
        embedding_model: str | None = None,
    ) -> list[ChunkRecord]:
        """
        Search similar chunks using HNSW index and vector_cosine_ops (<=> operator),
        enforcing course-level tenant isolation and optional embedding_model isolation.
        """
        if not query_embedding:
            raise RetrievalException("Query embedding cannot be empty")

        await self.register_pgvector(conn)
        query_vec = np.array(query_embedding, dtype=np.float32)
        crs_uuid = uuid.UUID(course_id)
        model_filter = embedding_model.strip().removeprefix("models/") if embedding_model else None

        if material_ids and model_filter:
            mat_uuids = [uuid.UUID(m) for m in material_ids]
            rows = await conn.fetch(
                """
                SELECT
                    id::text          AS chunk_id,
                    chunk_text        AS text,
                    material_id::text AS material_id,
                    course_id::text   AS course_id,
                    chunk_index,
                    page_number,
                    token_count,
                    embedding_model,
                    1 - (embedding <=> $1::vector) AS similarity
                FROM document_chunks
                WHERE course_id = $2
                  AND material_id = ANY($3::uuid[])
                  AND embedding_model = $4
                ORDER BY embedding <=> $1::vector
                LIMIT $5
                """,
                query_vec,
                crs_uuid,
                mat_uuids,
                model_filter,
                top_k,
            )
        elif material_ids:
            mat_uuids = [uuid.UUID(m) for m in material_ids]
            rows = await conn.fetch(
                """
                SELECT
                    id::text          AS chunk_id,
                    chunk_text        AS text,
                    material_id::text AS material_id,
                    course_id::text   AS course_id,
                    chunk_index,
                    page_number,
                    1 - (embedding <=> $1::vector) AS similarity
                FROM document_chunks
                WHERE course_id = $2
                  AND material_id = ANY($3::uuid[])
                ORDER BY embedding <=> $1::vector
                LIMIT $4
                """,
                query_vec,
                crs_uuid,
                mat_uuids,
                top_k,
            )
        elif model_filter:
            rows = await conn.fetch(
                """
                SELECT
                    id::text          AS chunk_id,
                    chunk_text        AS text,
                    material_id::text AS material_id,
                    course_id::text   AS course_id,
                    chunk_index,
                    page_number,
                    token_count,
                    embedding_model,
                    1 - (embedding <=> $1::vector) AS similarity
                FROM document_chunks
                WHERE course_id = $2
                  AND embedding_model = $3
                ORDER BY embedding <=> $1::vector
                LIMIT $4
                """,
                query_vec,
                crs_uuid,
                model_filter,
                top_k,
            )
        else:
            rows = await conn.fetch(
                """
                SELECT
                    id::text          AS chunk_id,
                    chunk_text        AS text,
                    material_id::text AS material_id,
                    course_id::text   AS course_id,
                    chunk_index,
                    page_number,
                    1 - (embedding <=> $1::vector) AS similarity
                FROM document_chunks
                WHERE course_id = $2
                ORDER BY embedding <=> $1::vector
                LIMIT $3
                """,
                query_vec,
                crs_uuid,
                top_k,
            )

        return [
            ChunkRecord(
                id=r["chunk_id"],
                material_id=r["material_id"],
                course_id=r["course_id"],
                chunk_index=r["chunk_index"],
                chunk_text=r["text"],
                page_number=r.get("page_number"),
                token_count=r.get("token_count"),
                embedding_model=r.get("embedding_model"),
                similarity=float(r["similarity"]),
            )
            for r in rows
        ]

    async def delete_chunks_by_material(
        self,
        conn: asyncpg.Connection,
        material_id: str,
    ) -> int:
        result = await conn.execute(
            "DELETE FROM document_chunks WHERE material_id = $1",
            uuid.UUID(material_id),
        )
        parts = result.split()
        count = int(parts[1]) if len(parts) > 1 and parts[1].isdigit() else 0
        logger.info("vector_store_chunks_deleted", material_id=material_id, count=count)
        return count

    async def check_cascade_foreign_key(self, conn: asyncpg.Connection) -> bool:
        row = await conn.fetchrow(
            """
            SELECT rc.delete_rule
            FROM information_schema.referential_constraints rc
            JOIN information_schema.table_constraints tc
              ON rc.constraint_name = tc.constraint_name
             AND rc.constraint_schema = tc.constraint_schema
            WHERE tc.table_name = 'document_chunks'
              AND tc.constraint_type = 'FOREIGN KEY'
              AND rc.delete_rule = 'CASCADE';
            """
        )
        return row is not None
