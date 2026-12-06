"""
EduBranch AI — Ingestion Service.

Orchestrates the full document ingestion pipeline:
  1. Download document bytes from MinIO
  2. Parse text from PDF/DOCX
  3. Chunk text into overlapping segments
  4. Generate embeddings via provider abstraction
  5. Store chunks + embeddings in PostgreSQL/pgvector

Flow 1 implementation: Material Ingestion & RAG.
"""

import asyncio
import uuid
from datetime import datetime, timezone

import asyncpg

from app.core.config import settings
from app.core.exceptions import DocumentParsingException, EmbeddingException
from app.core.logging import logger
from app.ingestion.chunker import DocumentChunker
from app.ingestion.embedder import DocumentEmbedder
from app.ingestion.parser import DocumentParser
from app.ingestion.vector_store import VectorStore
from app.providers.factory import get_provider

_vector_store = VectorStore()


# ---------------------------------------------------------------------------
# MinIO client helper
# ---------------------------------------------------------------------------
def _get_minio_client():
    """Return a configured MinIO client."""
    from minio import Minio
    return Minio(
        endpoint=settings.minio_endpoint,
        access_key=settings.minio_access_key,
        secret_key=settings.minio_secret_key,
        secure=settings.minio_secure,
    )


def _download_from_minio(object_key: str) -> bytes:
    """
    Download a document from MinIO and return raw bytes.

    Args:
        object_key: The stored_object_key value from teaching_materials table.

    Returns:
        Raw bytes of the document.
    """
    client = _get_minio_client()
    bucket = settings.minio_bucket_materials

    logger.info("minio_download_start", bucket=bucket, object_key=object_key)
    response = client.get_object(bucket, object_key)
    try:
        data = response.read()
    finally:
        response.close()
        response.release_conn()

    logger.info("minio_download_complete", object_key=object_key, bytes=len(data))
    return data


# ---------------------------------------------------------------------------
# DB helpers
# ---------------------------------------------------------------------------
async def _get_db_connection() -> asyncpg.Connection:
    """Return a raw asyncpg connection to PostgreSQL."""
    dsn = (
        f"postgresql://{settings.postgres_user}:{settings.postgres_password}"
        f"@{settings.postgres_host}:{settings.postgres_port}/{settings.postgres_db}"
    )
    return await asyncpg.connect(dsn)


async def _delete_existing_chunks(conn: asyncpg.Connection, material_id: str) -> None:
    """Remove any previously-ingested chunks for this material (idempotent re-ingestion)."""
    await _vector_store.delete_chunks_by_material(conn, material_id)


async def _insert_chunks(
    conn: asyncpg.Connection,
    material_id: str,
    course_id: str,
    chunk_texts: list[str],
    embeddings: list[list[float]],
) -> int:
    """
    Batch-insert chunk records with embeddings into document_chunks table.
    Delegates to VectorStore per OPS-003.
    """
    return await _vector_store.insert_chunks(
        conn=conn,
        material_id=material_id,
        course_id=course_id,
        chunk_texts=chunk_texts,
        embeddings=embeddings,
    )


async def _update_material_status(
    conn: asyncpg.Connection,
    material_id: str,
    status: str,
    chunk_count: int | None = None,
    error: str | None = None,
    allowed_statuses: tuple[str, ...] | None = None,
) -> str | None:
    """Update processing_status (and optionally chunk_count / processing_error) on teaching_materials."""
    assignments = ["processing_status = $1", "updated_at = NOW()"]
    params: list = [status]
    if chunk_count is not None:
        params.append(chunk_count)
        assignments.append(f"chunk_count = ${len(params)}")
    if error is not None:
        params.append(error)
        assignments.append(f"processing_error = ${len(params)}")
    params.append(uuid.UUID(material_id))
    where_clauses = [f"id = ${len(params)}"]
    if allowed_statuses:
        params.append(list(allowed_statuses))
        where_clauses.append(f"processing_status = ANY(${len(params)}::text[])")
    return await conn.execute(
        f"UPDATE teaching_materials SET {', '.join(assignments)} WHERE {' AND '.join(where_clauses)}",
        *params,
    )


class StaleIngestionError(Exception):
    """Raised when the material status transitioned away (e.g. caller timeout FAILED) before completion."""


async def _mark_failed(conn: asyncpg.Connection, material_id: str, error: str) -> None:
    """
    QA-005 (PO Direction Option 1, 2026-11-28): teaching_materials.chunk_count tracks current rows
    in document_chunks. Remove any chunks from an earlier ingest, reset chunk_count = 0, and record
    the FAILED status + error in one transaction so a failed re-ingest never leaves stale chunks or
    a non-zero chunk_count.
    """
    async with conn.transaction():
        await _delete_existing_chunks(conn, material_id)
        await _update_material_status(conn, material_id, "FAILED", chunk_count=0, error=error)


# ---------------------------------------------------------------------------
# Main ingestion orchestrator
# ---------------------------------------------------------------------------
async def ingest_document(
    material_id: str,
    s3_object_key: str,
    course_id: str,
    mime_type: str,
) -> dict:
    """
    Full ingestion pipeline:
      MinIO → Parse → Chunk → Embed → pgvector

    Args:
        material_id: UUID of the teaching_material record
        s3_object_key: Object key in MinIO (stored_object_key)
        course_id: UUID of the course (for tenant isolation)
        mime_type: MIME type of the document (PDF or DOCX)

    Returns:
        dict with status and chunk_count
    """
    conn: asyncpg.Connection | None = None
    try:
        conn = await _get_db_connection()

        # Mark as PROCESSING unless caller already marked FAILED (e.g. Gateway ingestion timeout race, F-07)
        start_result = await _update_material_status(
            conn,
            material_id,
            "PROCESSING",
            allowed_statuses=("PENDING", "PROCESSING", "COMPLETED"),
        )
        if isinstance(start_result, str) and start_result.strip().upper() == "UPDATE 0":
            raise StaleIngestionError(
                "Material ingestion aborted because status was already marked FAILED before processing started."
            )

        # Step 1: Download from MinIO
        logger.info("ingestion_start", material_id=material_id, s3_key=s3_object_key)
        raw_bytes = await asyncio.get_event_loop().run_in_executor(
            None, _download_from_minio, s3_object_key
        )

        # Step 2: Parse document text
        parser = DocumentParser()
        text = parser.parse_bytes(raw_bytes, mime_type)

        # Step 3: Chunk text
        chunker = DocumentChunker()
        chunks = chunker.chunk(text=text, document_id=material_id)

        if not chunks:
            raise DocumentParsingException("Document produced zero chunks after parsing")

        chunk_texts = [c.text for c in chunks]

        # Step 4: Generate embeddings via DocumentEmbedder [BE-010]
        embedder = DocumentEmbedder(provider=get_provider())
        embeddings = await embedder.embed_chunks(chunk_texts)

        # Step 5: replace old chunks and mark COMPLETED atomically (a failure rolls back to the old chunks,
        # which the error handler below then removes together with the FAILED status).
        async with conn.transaction():
            await _delete_existing_chunks(conn, material_id)
            inserted = await _insert_chunks(conn, material_id, course_id, chunk_texts, embeddings)
            completed_result = await _update_material_status(
                conn,
                material_id,
                "COMPLETED",
                chunk_count=inserted,
                allowed_statuses=("PENDING", "PROCESSING"),
            )
            if isinstance(completed_result, str) and completed_result.strip().upper() == "UPDATE 0":
                raise StaleIngestionError(
                    "Material ingestion aborted because status transitioned before completion (e.g. caller timeout)."
                )

        logger.info(
            "ingestion_complete",
            material_id=material_id,
            chunk_count=inserted,
        )
        return {"status": "COMPLETED", "chunk_count": inserted}

    except StaleIngestionError as e:
        error_msg = str(e)
        logger.warning("ingestion_stale_aborted", material_id=material_id, reason=error_msg)
        if conn:
            async with conn.transaction():
                await _delete_existing_chunks(conn, material_id)
                await conn.execute(
                    "UPDATE teaching_materials SET chunk_count = 0, updated_at = NOW() "
                    "WHERE id = $1 AND processing_status = 'FAILED'",
                    uuid.UUID(material_id),
                )
        raise

    except DocumentParsingException as e:
        error_msg = str(e)
        logger.error("ingestion_parse_error", material_id=material_id, error=error_msg)
        if conn:
            await _mark_failed(conn, material_id, error_msg)
        raise

    except EmbeddingException as e:
        error_msg = str(e)
        logger.error("ingestion_embedding_error", material_id=material_id, error=error_msg)
        if conn:
            await _mark_failed(conn, material_id, error_msg)
        raise

    except Exception as e:
        error_msg = f"Ingestion pipeline error: {e}"
        logger.error("ingestion_error", material_id=material_id, error=error_msg)
        if conn:
            await _mark_failed(conn, material_id, error_msg)
        raise

    finally:
        if conn:
            await conn.close()
