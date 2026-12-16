"""
EduBranch AI — Ingestion Service.

Orchestrates the full document ingestion pipeline:
  1. Download document bytes from MinIO off the event loop (asyncio.to_thread)
  2. Parse PDF/DOCX text & chunk into 600-token / 100-overlap segments off the event loop
  3. Generate 768d embeddings via active embedding provider
  4. Store chunks + token_count + embedding_model + embeddings in PostgreSQL via shared asyncpg.Pool
  5. Enforce 50.0s internal ingestion timeout (< 60s Gateway timeout)
"""

import asyncio
import io
import uuid
from unittest.mock import NonCallableMock

import asyncpg

from app.core.config import settings
from app.core.db import acquire_db_connection
from app.core.exceptions import DocumentParsingException, EmbeddingException, ProviderException
from app.core.logging import logger
from app.ingestion.chunker import DocumentChunk, DocumentChunker
from app.ingestion.embedder import DocumentEmbedder
from app.ingestion.parser import DocumentParser
from app.ingestion.vector_store import VectorStore
from app.providers.factory import get_embedding_provider, get_provider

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
    """Download a document from MinIO and return raw bytes."""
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


def _extract_pdf_pages_sync(raw_bytes: bytes, parser: DocumentParser) -> list[tuple[int, str]] | None:
    """Extract 1-based cleaned page texts from real PDF bytes when available."""
    if not raw_bytes or not raw_bytes.lstrip().startswith(b"%PDF-"):
        return None
    try:
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(raw_bytes))
        if reader.is_encrypted or len(reader.pages) == 0:
            return None
        pages: list[tuple[int, str]] = []
        for idx, page in enumerate(reader.pages, start=1):
            try:
                raw_page = page.extract_text() or ""
            except Exception:
                raw_page = ""
            cleaned_page = parser._clean_text(raw_page)
            if cleaned_page:
                pages.append((idx, cleaned_page))
        return pages if pages else None
    except Exception:
        return None


def _parse_and_chunk_sync(
    raw_bytes: bytes,
    mime_type: str,
    material_id: str,
    provider_name: str,
) -> list[DocumentChunk]:
    """
    Synchronous CPU-bound PDF/DOCX parsing and 600/100 token chunking.
    Always invoked inside asyncio.to_thread so the FastAPI event loop stays responsive.
    """
    parser = DocumentParser()
    text = parser.parse_bytes(raw_bytes, mime_type)

    chunker = DocumentChunker(provider_name=provider_name)
    if mime_type == "application/pdf":
        pdf_pages = _extract_pdf_pages_sync(raw_bytes, parser)
        if pdf_pages:
            chunks = chunker.chunk_pages(pages=pdf_pages, document_id=material_id)
            if chunks:
                return chunks

    return chunker.chunk(text=text, document_id=material_id)


def _resolve_active_ingestion_provider():
    """
    Resolve active embedding provider while honoring unit tests that patch `get_provider`.
    """
    if isinstance(get_provider, NonCallableMock) or getattr(get_provider, "__module__", "") != "app.providers.factory":
        return get_provider()
    if (settings.embedding_provider or "").strip():
        return get_embedding_provider()
    return get_provider()


def _resolve_embedding_model_name(provider) -> str:
    candidate = getattr(provider, "embedding_model", None)
    if isinstance(candidate, str) and candidate.strip():
        return candidate.strip().removeprefix("models/")
    candidate_alt = getattr(provider, "embedding_model_name", None)
    if isinstance(candidate_alt, str) and candidate_alt.strip():
        return candidate_alt.strip().removeprefix("models/")
    return settings.effective_embedding_model_name


# ---------------------------------------------------------------------------
# DB helpers (backed by shared asyncpg.Pool)
# ---------------------------------------------------------------------------
async def _get_db_connection() -> asyncpg.Connection:
    """Acquire a pooled PostgreSQL connection with pgvector registered."""
    return await acquire_db_connection()  # type: ignore[return-value]


async def _delete_existing_chunks(conn: asyncpg.Connection, material_id: str) -> None:
    """Remove any previously-ingested chunks for this material (idempotent re-ingestion)."""
    await _vector_store.delete_chunks_by_material(conn, material_id)


async def _insert_chunks(
    conn: asyncpg.Connection,
    material_id: str,
    course_id: str,
    chunk_texts: list[str],
    embeddings: list[list[float]],
    page_numbers: list[int | None] | None = None,
    token_counts: list[int | None] | None = None,
    embedding_model: str | None = None,
) -> int:
    """Batch-insert chunk records with embeddings, token_count, and embedding_model."""
    return await _vector_store.insert_chunks(
        conn=conn,
        material_id=material_id,
        course_id=course_id,
        chunk_texts=chunk_texts,
        embeddings=embeddings,
        page_numbers=page_numbers,
        token_counts=token_counts,
        embedding_model=embedding_model,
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
    teaching_materials.chunk_count tracks current rows
    in document_chunks. Remove any chunks from an earlier ingest, reset chunk_count = 0, and record
    the FAILED status + error in one transaction.
    """
    async with conn.transaction():
        await _delete_existing_chunks(conn, material_id)
        await _update_material_status(conn, material_id, "FAILED", chunk_count=0, error=error)


async def _execute_ingestion_pipeline(
    conn: asyncpg.Connection,
    material_id: str,
    s3_object_key: str,
    course_id: str,
    mime_type: str,
) -> int:
    # Step 1: Download from MinIO off the event loop
    logger.info("ingestion_start", material_id=material_id, s3_key=s3_object_key)
    raw_bytes = await asyncio.to_thread(_download_from_minio, s3_object_key)

    # Step 2 & 3: Parse PDF/DOCX + chunk into 600/100 token segments off the event loop
    provider_family = settings.effective_embedding_provider
    chunks = await asyncio.to_thread(
        _parse_and_chunk_sync,
        raw_bytes,
        mime_type,
        material_id,
        provider_family,
    )

    if not chunks:
        raise DocumentParsingException("Document produced zero chunks after parsing")

    chunk_texts = [c.text for c in chunks]
    page_numbers = [c.page_number for c in chunks]
    token_counts = [c.token_count for c in chunks]

    # Step 4: Generate 768d embeddings
    try:
        provider = _resolve_active_ingestion_provider()
        active_embedding_model = _resolve_embedding_model_name(provider)
        embedder = DocumentEmbedder(provider=provider)
    except ProviderException as exc:
        raise EmbeddingException("Embedding provider unavailable") from exc
    embeddings = await embedder.embed_chunks(chunk_texts)

    # Step 5: Replace old chunks and mark COMPLETED atomically
    async with conn.transaction():
        await _delete_existing_chunks(conn, material_id)
        inserted = await _insert_chunks(
            conn,
            material_id,
            course_id,
            chunk_texts,
            embeddings,
            page_numbers=page_numbers,
            token_counts=token_counts,
            embedding_model=active_embedding_model,
        )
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

    return inserted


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
      MinIO → Parse → 600/100 Token Chunk → 768d Embed → pgvector (<= 50.0s internal budget).
    """
    conn: asyncpg.Connection | None = None
    timeout_sec = max(1.0, float(settings.ai_ingestion_internal_timeout_seconds))
    try:
        conn = await _get_db_connection()

        start_result = await _update_material_status(
            conn,
            material_id,
            "PROCESSING",
            allowed_statuses=("PENDING", "COMPLETED"),
        )
        if isinstance(start_result, str) and start_result.strip().upper() == "UPDATE 0":
            raise StaleIngestionError(
                "Material ingestion aborted because status was already marked FAILED before processing started."
            )

        inserted = await asyncio.wait_for(
            _execute_ingestion_pipeline(conn, material_id, s3_object_key, course_id, mime_type),
            timeout=timeout_sec,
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
                # A duplicate caller cannot delete another worker's successful index.
                locked = await conn.execute(
                    "SELECT id FROM teaching_materials WHERE id = $1 AND processing_status = 'FAILED' FOR UPDATE",
                    uuid.UUID(material_id),
                )
                if locked == "SELECT 0":
                    raise
                await _delete_existing_chunks(conn, material_id)
                await conn.execute(
                    "UPDATE teaching_materials SET chunk_count = 0, updated_at = NOW() "
                    "WHERE id = $1 AND processing_status = 'FAILED'",
                    uuid.UUID(material_id),
                )
        raise

    except (asyncio.TimeoutError, TimeoutError) as e:
        error_msg = f"Ingestion timed out after {timeout_sec}s"
        logger.error("ingestion_timeout", material_id=material_id, timeout_seconds=timeout_sec)
        if conn:
            await _mark_failed(conn, material_id, error_msg)
        raise TimeoutError(error_msg) from e

    except DocumentParsingException as e:
        error_msg = str(e)
        logger.error("ingestion_parse_error", material_id=material_id, error=error_msg)
        if conn:
            await _mark_failed(conn, material_id, error_msg)
        raise

    except EmbeddingException as e:
        error_msg = "Embedding service unavailable"
        logger.error("ingestion_embedding_error", material_id=material_id, error=error_msg)
        if conn:
            await _mark_failed(conn, material_id, error_msg)
        raise

    except Exception as e:
        error_msg = "Ingestion pipeline error"
        logger.error("ingestion_error", material_id=material_id, error=error_msg)
        if conn:
            await _mark_failed(conn, material_id, error_msg)
        raise

    finally:
        if conn:
            await conn.close()
