"""
EduBranch AI — Document Chunker (Spec 020 / T2, DEC-03, AI-A03).

Splits parsed document text into overlapping 600-token chunks (100-token overlap)
using LangChain RecursiveCharacterTextSplitter with a model-appropriate deterministic
token counter (tiktoken cl100k_base for OpenAI; calibrated subword counter for Gemini)
and records token_count (>= 1) on every chunk.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Iterable

from app.core.config import settings
from app.core.logging import logger
from app.ingestion.token_counter import count_tokens, make_token_length_function


@dataclass
class DocumentChunk:
    """A single text chunk from a parsed document."""

    chunk_index: int
    text: str
    document_id: str
    token_count: int = 0
    page_number: int | None = None
    source_metadata: dict = field(default_factory=dict)


class DocumentChunker:
    """
    Splits document text into overlapping chunks using LangChain RecursiveCharacterTextSplitter.

    Defaults (Spec 020 / OPT-D T2):
      - chunk_size: 600 tokens
      - chunk_overlap: 100 tokens
      - use_tokens: True (model-aware token counter)
    """

    DEFAULT_CHUNK_SIZE = 600
    DEFAULT_CHUNK_OVERLAP = 100
    SEPARATORS = ["\n\n", "\n", ". ", "; ", ", ", "? ", "! ", " ", ""]

    def __init__(
        self,
        chunk_size: int | None = None,
        chunk_overlap: int | None = None,
        use_tokens: bool = True,
        provider_name: str | None = None,
    ):
        self.chunk_size = (
            chunk_size
            if chunk_size is not None
            else getattr(settings, "rag_chunk_size", self.DEFAULT_CHUNK_SIZE)
        )
        self.chunk_overlap = (
            chunk_overlap
            if chunk_overlap is not None
            else getattr(settings, "rag_chunk_overlap", self.DEFAULT_CHUNK_OVERLAP)
        )
        if self.chunk_overlap >= self.chunk_size:
            self.chunk_overlap = max(0, self.chunk_size // 4)
        self.use_tokens = use_tokens
        self.provider_name = provider_name

    def _build_splitter(self):
        try:
            from langchain_text_splitters import RecursiveCharacterTextSplitter
        except ImportError as e:
            raise ImportError("langchain-text-splitters is not installed") from e

        length_fn = make_token_length_function(self.provider_name) if self.use_tokens else len
        return RecursiveCharacterTextSplitter(
            chunk_size=self.chunk_size,
            chunk_overlap=self.chunk_overlap,
            length_function=length_fn,
            separators=self.SEPARATORS,
        )

    def chunk(
        self,
        text: str,
        document_id: str,
        metadata: dict | None = None,
    ) -> list[DocumentChunk]:
        """
        Split text into overlapping chunks while preserving paragraph/sentence boundaries
        and populating token_count >= 1 on each chunk.
        """
        if not text or not text.strip():
            logger.warning("chunker_empty_text", document_id=document_id)
            return []

        splitter = self._build_splitter()
        raw_chunks = splitter.split_text(text)

        chunks: list[DocumentChunk] = []
        base_meta = dict(metadata or {})
        default_page = base_meta.get("page_number", base_meta.get("page"))
        page_num = int(default_page) if isinstance(default_page, int) and default_page >= 1 else None

        for raw_chunk in raw_chunks:
            stripped = raw_chunk.strip()
            if not stripped:
                continue

            idx = len(chunks)
            tok_count = max(1, count_tokens(stripped, provider=self.provider_name))
            chunk_metadata = dict(base_meta)
            chunk_metadata["chunk_index"] = idx
            chunk_metadata["document_id"] = document_id
            chunk_metadata["char_count"] = len(stripped)
            chunk_metadata["token_count"] = tok_count
            if page_num is not None:
                chunk_metadata["page_number"] = page_num

            chunks.append(
                DocumentChunk(
                    chunk_index=idx,
                    text=stripped,
                    document_id=document_id,
                    token_count=tok_count,
                    page_number=page_num,
                    source_metadata=chunk_metadata,
                )
            )

        logger.info(
            "document_chunked",
            document_id=document_id,
            chunk_count=len(chunks),
            chunk_size=self.chunk_size,
            chunk_overlap=self.chunk_overlap,
            use_tokens=self.use_tokens,
        )
        return chunks

    def chunk_pages(
        self,
        pages: Iterable[tuple[int | None, str]],
        document_id: str,
        metadata: dict | None = None,
    ) -> list[DocumentChunk]:
        """
        Split page-attributed text segments (e.g. PDF 1-based pages) into sequential chunks
        preserving exact page_number and token_count metadata.
        """
        splitter = self._build_splitter()
        base_meta = dict(metadata or {})
        chunks: list[DocumentChunk] = []

        for page_num, page_text in pages:
            if not page_text or not page_text.strip():
                continue
            raw_chunks = splitter.split_text(page_text)
            valid_page = int(page_num) if isinstance(page_num, int) and page_num >= 1 else None
            for raw_chunk in raw_chunks:
                stripped = raw_chunk.strip()
                if not stripped:
                    continue
                idx = len(chunks)
                tok_count = max(1, count_tokens(stripped, provider=self.provider_name))
                chunk_meta = dict(base_meta)
                chunk_meta["chunk_index"] = idx
                chunk_meta["document_id"] = document_id
                chunk_meta["char_count"] = len(stripped)
                chunk_meta["token_count"] = tok_count
                if valid_page is not None:
                    chunk_meta["page_number"] = valid_page

                chunks.append(
                    DocumentChunk(
                        chunk_index=idx,
                        text=stripped,
                        document_id=document_id,
                        token_count=tok_count,
                        page_number=valid_page,
                        source_metadata=chunk_meta,
                    )
                )

        logger.info(
            "document_pages_chunked",
            document_id=document_id,
            chunk_count=len(chunks),
            chunk_size=self.chunk_size,
            chunk_overlap=self.chunk_overlap,
            use_tokens=self.use_tokens,
        )
        return chunks
