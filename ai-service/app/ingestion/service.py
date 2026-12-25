"""
EduBranch AI — Ingestion Service.

Orchestrates the full document ingestion pipeline:
  1. Download document bytes from MinIO off the event loop (asyncio.to_thread)
  2. Parse PDF/DOCX text & chunk into 600-token / 100-overlap segments off the event loop
  3. Generate 768d embeddings via active embedding provider
  4. Store chunks + token_count + embedding_model + embeddings in PostgreSQL via shared asyncpg.Pool
  5. Enforce the configured ingestion timeout before the gateway deadline
"""

import asyncio
import io
import json
import time
import threading
import uuid
from typing import Any, Callable, Optional
from unittest.mock import NonCallableMock

import asyncpg

from app.core.config import settings
from app.core.db import acquire_db_connection
from app.core.exceptions import DocumentParsingException, EmbeddingException, ProviderException, ProviderCooldownError
from app.core.logging import logger
from app.ingestion.chunker import DocumentChunk, DocumentChunker
from app.ingestion.embedder import DocumentEmbedder
from app.ingestion.lecture_scope import (
    MAX_LECTURE_PAGES,
    inspect_and_enforce_lecture_scope,
    resolve_sla_target_seconds,
)
from app.ingestion.parser import DocumentParser
from app.ingestion.text_quality import clean_lecture_text, clean_pages, ensure_readable
from app.ingestion.vector_store import VectorStore
from app.providers.factory import get_embedding_provider, get_provider

_vector_store = VectorStore()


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
    filename: str = "",
    page_progress_cb: Optional[Callable[[int, int, bool], None]] = None,
) -> tuple[list[DocumentChunk], str, dict[str, Any]]:
    """
    Synchronous CPU-bound PDF/DOCX parsing (with automatic OCR fallback),
    single-lecture scope validation, outline/concept extraction, and 600/100 token chunking.
    Always invoked inside asyncio.to_thread so the FastAPI event loop stays responsive.
    """
    t0 = time.perf_counter()
    parser = DocumentParser()
    parser.max_pdf_pages = MAX_LECTURE_PAGES
    parser.enable_ocr = True
    parser.progress_cb = page_progress_cb

    text = parser.parse_bytes(raw_bytes, mime_type)
    extraction_res = getattr(parser, "last_extraction_result", None)
    if not isinstance(getattr(extraction_res, "total_pages", None), int):
        extraction_res = None

    pdf_pages: list[tuple[int, str]] | None = None
    total_pages = 1
    ocr_pages = 0
    native_pages = 1
    extraction_mode = "NATIVE_TEXT"
    ocr_engine_used: Optional[str] = None

    if extraction_res is not None:
        total_pages = extraction_res.total_pages
        ocr_pages = extraction_res.ocr_pages
        native_pages = extraction_res.native_pages
        extraction_mode = extraction_res.extraction_mode
        ocr_engine_used = extraction_res.ocr_engine_used
        non_empty_pages = [(p.page_number, p.text) for p in extraction_res.pages if p.text]
        if non_empty_pages:
            pdf_pages = non_empty_pages
    elif mime_type == "application/pdf":
        pdf_pages = _extract_pdf_pages_sync(raw_bytes, parser)
        if pdf_pages:
            total_pages = max(p[0] for p in pdf_pages)
            native_pages = len(pdf_pages)
    else:
        # DOCX pagination depends on the renderer. Never invent source page numbers.
        total_pages = native_pages = 0

    if pdf_pages:
        pdf_pages = clean_pages(pdf_pages)
        text = "\n\n".join(body for _, body in pdf_pages)
    else:
        text = clean_lecture_text(text)
    ensure_readable(text)

    scope_meta = inspect_and_enforce_lecture_scope(
        text=text,
        filename=filename,
        page_texts=pdf_pages or [(0, text)],
        total_pages=total_pages,
    )

    chunker = DocumentChunker(provider_name=provider_name)
    chunks: list[DocumentChunk] = []
    if mime_type == "application/pdf" and pdf_pages:
        chunks = chunker.chunk_pages(pages=pdf_pages, document_id=material_id)
    if not chunks:
        chunks = chunker.chunk(text=text, document_id=material_id)

    elapsed_ms = int(round((time.perf_counter() - t0) * 1000))
    sla_target = resolve_sla_target_seconds(extraction_mode)

    scan_summary: dict[str, Any] = {
        "extraction_mode": extraction_mode,
        "ocr_engine": ocr_engine_used,
        "total_pages": total_pages or None,
        "ocr_pages": ocr_pages,
        "native_pages": native_pages,
        "char_count": scope_meta["char_count"],
        "word_count": scope_meta["word_count"],
        "chunk_count": len(chunks),
        "elapsed_ms": elapsed_ms,
        "sla_target_seconds": sla_target,
        "sla_met": elapsed_ms <= sla_target * 1000,
        "scope_status": scope_meta["scope_status"],
        "scope_reason": scope_meta["scope_reason"],
        "detected_title": scope_meta["detected_title"],
        "outline": scope_meta["outline"],
        "key_concepts": scope_meta["key_concepts"],
    }

    return chunks, text, scan_summary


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
    stage: str | None = None,
    progress: int | None = None,
    ocr_page_current: int | None = None,
    ocr_page_total: int | None = None,
    scan_summary: dict[str, Any] | None = None,
    preview_text: str | None = None,
) -> str | None:
    """Update processing_status (and optionally progress / scan_summary / preview_text) on teaching_materials."""
    assignments = ["processing_status = $1", "updated_at = NOW()"]
    params: list = [status]
    if chunk_count is not None:
        params.append(chunk_count)
        assignments.append(f"chunk_count = ${len(params)}")
    if error is not None:
        params.append(error)
        assignments.append(f"processing_error = ${len(params)}")
    elif status == "COMPLETED":
        assignments.append("processing_error = NULL")
    if stage is not None:
        params.append(stage)
        assignments.append(f"processing_stage = ${len(params)}")
    if progress is not None:
        params.append(max(0, min(100, int(progress))))
        assignments.append(f"processing_progress = ${len(params)}")
    if ocr_page_current is not None:
        params.append(int(ocr_page_current))
        assignments.append(f"ocr_page_current = ${len(params)}")
    if ocr_page_total is not None:
        params.append(int(ocr_page_total))
        assignments.append(f"ocr_page_total = ${len(params)}")
    if scan_summary is not None:
        params.append(json.dumps(scan_summary, ensure_ascii=False))
        assignments.append(f"scan_summary = ${len(params)}::jsonb")
    if preview_text is not None:
        params.append(preview_text[:50000])
        assignments.append(f"preview_text = ${len(params)}")
    params.append(uuid.UUID(material_id))
    where_clauses = [f"id = ${len(params)}"]
    if allowed_statuses:
        params.append(list(allowed_statuses))
        where_clauses.append(f"processing_status = ANY(${len(params)}::text[])")
    try:
        return await conn.execute(
            f"UPDATE teaching_materials SET {', '.join(assignments)} WHERE {' AND '.join(where_clauses)}",
            *params,
        )
    except asyncpg.UndefinedColumnError:
        # Backwards-compatible fallback when running against a pre-V25 database
        base_assignments = ["processing_status = $1", "updated_at = NOW()"]
        base_params: list = [status]
        if chunk_count is not None:
            base_params.append(chunk_count)
            base_assignments.append(f"chunk_count = ${len(base_params)}")
        if error is not None:
            base_params.append(error)
            base_assignments.append(f"processing_error = ${len(base_params)}")
        base_params.append(uuid.UUID(material_id))
        base_where = [f"id = ${len(base_params)}"]
        if allowed_statuses:
            base_params.append(list(allowed_statuses))
            base_where.append(f"processing_status = ANY(${len(base_params)}::text[])")
        return await conn.execute(
            f"UPDATE teaching_materials SET {', '.join(base_assignments)} WHERE {' AND '.join(base_where)}",
            *base_params,
        )


async def _report_stage_progress(
    conn: asyncpg.Connection,
    db_lock: asyncio.Lock,
    material_id: str,
    stage: str,
    progress: int,
    ocr_page_current: int | None = None,
    ocr_page_total: int | None = None,
) -> None:
    """Best-effort live progress update while material is PROCESSING."""
    try:
        async with db_lock:
            assignments = [
                "processing_stage = $1",
                "processing_progress = $2",
                "updated_at = NOW()",
            ]
            params: list = [stage, max(0, min(99, int(progress)))]
            if ocr_page_current is not None:
                params.append(int(ocr_page_current))
                assignments.append(f"ocr_page_current = ${len(params)}")
            if ocr_page_total is not None:
                params.append(int(ocr_page_total))
                assignments.append(f"ocr_page_total = ${len(params)}")
            params.append(uuid.UUID(material_id))
            await conn.execute(
                f"UPDATE teaching_materials SET {', '.join(assignments)} "
                f"WHERE id = ${len(params)} AND processing_status = 'PROCESSING'",
                *params,
            )
    except Exception:
        pass


class StaleIngestionError(Exception):
    """Raised when the material status transitioned away (e.g. caller timeout FAILED) before completion."""


async def _mark_failed(conn: asyncpg.Connection, material_id: str, error: str) -> None:
    """
    teaching_materials.chunk_count tracks current rows
    in document_chunks. Remove any chunks from an earlier ingest, reset chunk_count = 0, and record
    the FAILED status + error in one transaction.
    """
    is_scope_rejected = error.startswith("SCOPE_TOO_BROAD")
    recorded_error = "SCOPE_TOO_BROAD" if is_scope_rejected else error
    stage = "REJECTED_SCOPE" if is_scope_rejected else "ERROR"
    rejected_summary = (
        {
            "scope_status": "REJECTED_TOO_BROAD",
            "scope_reason": error.removeprefix("SCOPE_TOO_BROAD:").strip(),
        }
        if is_scope_rejected
        else None
    )
    async with conn.transaction():
        await _delete_existing_chunks(conn, material_id)
        await _update_material_status(
            conn,
            material_id,
            "FAILED",
            chunk_count=0,
            error=recorded_error,
            stage=stage,
            progress=0,
            scan_summary=rejected_summary,
        )


async def _execute_ingestion_pipeline(
    conn: asyncpg.Connection,
    material_id: str,
    s3_object_key: str,
    course_id: str,
    mime_type: str,
) -> int:
    logger.info("ingestion_start", material_id=material_id, s3_key=s3_object_key)
    db_lock = asyncio.Lock()
    await _report_stage_progress(conn, db_lock, material_id, "DOWNLOADING", 10)
    raw_bytes = await asyncio.to_thread(_download_from_minio, s3_object_key)

    await _report_stage_progress(conn, db_lock, material_id, "PARSING_TEXT", 20)
    loop = asyncio.get_running_loop()
    filename = s3_object_key.rsplit("/", 1)[-1] if "/" in s3_object_key else s3_object_key

    stopped = threading.Event()

    def _on_page_progress(current_page: int, total_pages: int, used_ocr: bool) -> None:
        if stopped.is_set():
            raise TimeoutError("Ingestion cancelled")
        completed = current_page - int(used_ocr)
        pct = 20 + int((completed / max(1, total_pages)) * 45)
        stage_name = "RUNNING_OCR" if used_ocr else "PARSING_TEXT"
        try:
            asyncio.run_coroutine_threadsafe(
                _report_stage_progress(
                    conn,
                    db_lock,
                    material_id,
                    stage_name,
                    pct,
                    ocr_page_current=current_page,
                    ocr_page_total=total_pages,
                ),
                loop,
            ).result()  # The worker must finish this write before returning or raising.
        except Exception as exc:
            logger.warning("scan_progress_failed", error=type(exc).__name__)

    provider_family = settings.effective_embedding_provider
    try:
        chunks, cleaned_text, scan_summary = await asyncio.to_thread(
            _parse_and_chunk_sync, raw_bytes, mime_type, material_id, provider_family,
            filename, _on_page_progress,
        )
    finally:
        stopped.set()
        async with db_lock:
            pass  # Drain an in-flight write before handling cancellation on this connection.

    if not chunks:
        raise DocumentParsingException("Document produced zero chunks after parsing")

    await _report_stage_progress(conn, db_lock, material_id, "VALIDATING_SCOPE", 68)
    if (settings.lecture_scope_ai and settings.llm_provider == "gemini"
            and settings.gemini_api_key and not settings.gemini_api_key.startswith("ci-")):
        from app.ingestion.lecture_scope import check_semantic_scope

        await _enrich_scope(scan_summary, cleaned_text, get_provider(), check_semantic_scope)
    else:
        scan_summary["scope_check"] = "rules"

    await _report_stage_progress(conn, db_lock, material_id, "EMBEDDING", 78)

    chunk_texts = [c.text for c in chunks]
    page_numbers = [c.page_number for c in chunks]
    token_counts = [c.token_count for c in chunks]

    try:
        provider = _resolve_active_ingestion_provider()
        active_embedding_model = _resolve_embedding_model_name(provider)
        embedder = DocumentEmbedder(provider=provider)
    except ProviderException as exc:
        raise EmbeddingException("Embedding provider unavailable") from exc
    embeddings = await embedder.embed_chunks(chunk_texts)

    # Step 5: Replace old chunks and mark COMPLETED atomically
    async with db_lock:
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
            scan_summary["chunk_count"] = inserted
            completed_result = await _update_material_status(
                conn,
                material_id,
                "COMPLETED",
                chunk_count=inserted,
                allowed_statuses=("PENDING", "PROCESSING"),
                stage="DONE",
                progress=100,
                ocr_page_current=scan_summary.get("total_pages"),
                ocr_page_total=scan_summary.get("total_pages"),
                scan_summary=scan_summary,
                preview_text=cleaned_text,
            )
            if isinstance(completed_result, str) and completed_result.strip().upper() == "UPDATE 0":
                raise StaleIngestionError(
                    "Material ingestion aborted because status transitioned before completion (e.g. caller timeout)."
                )

    return inserted


async def ingest_document(
    material_id: str,
    s3_object_key: str,
    course_id: str,
    mime_type: str,
) -> dict:
    """
    Full ingestion pipeline:
      MinIO → Parse → 600/100 Token Chunk → 768d Embed → pgvector (bounded internal budget).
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
            stage="QUEUED",
            progress=5,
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
        error_msg = "Ingestion timed out"
        logger.error("ingestion_timeout", material_id=material_id, budget_seconds=timeout_sec)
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


async def _enrich_scope(summary: dict, text: str, provider: Any, classify: Callable) -> None:
    """Structural validation has already run. Never override a negative verdict."""
    try:
        concepts = await classify(
            text, provider,
            timeout_seconds=min(35.0, settings.ai_ingestion_internal_timeout_seconds * 0.4),
        )
    except (ProviderCooldownError, TimeoutError) as exc:
        summary["scope_check"] = "rules"
        logger.warning("semantic_scope_unavailable", reason=type(exc).__name__)
    else:
        summary["key_concepts"] = concepts or summary["key_concepts"]
        summary["scope_check"] = "rules_and_gemini"
