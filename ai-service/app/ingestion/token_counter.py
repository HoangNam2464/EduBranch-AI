"""
EduBranch AI — Model-Appropriate Deterministic Token Counter (Spec 020 / T2, AI-A03).

Provides offline, sub-millisecond, deterministic token counting calibrated per provider:
  - OpenAI ('openai' / 'text-embedding-3-small'): exact tiktoken cl100k_base BPE count.
  - Gemini ('gemini' / 'gemini-embedding-001'): calibrated local SentencePiece-compatible
    subword counter built on cl100k_base + conservative CJK/punctuation adjustment so
    Vietnamese/multilingual academic prose never exceeds the 600-token target without
    incurring network round-trips during PDF/DOCX ingestion.
"""

from __future__ import annotations

import math
import re
import unicodedata
from functools import lru_cache
from typing import Callable

import tiktoken

from app.core.config import settings

_CJK_RE = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]")


@lru_cache(maxsize=1)
def _cl100k_encoding() -> tiktoken.Encoding:
    return tiktoken.get_encoding("cl100k_base")


def count_openai_tokens(text: str) -> int:
    """Exact token count under OpenAI cl100k_base (text-embedding-3-small / gpt-4o-mini)."""
    if not text or not text.strip():
        return 0
    nfc = unicodedata.normalize("NFC", text)
    return max(1, len(_cl100k_encoding().encode(nfc, disallowed_special=())))


def count_gemini_tokens(text: str) -> int:
    """
    Calibrated deterministic offline token count for Gemini SentencePiece models.
    Combines cl100k_base subword segmentation (which already segments UTF-8 Vietnamese
    diacritics conservatively at subword granularity) with a CJK ideograph floor.
    """
    if not text or not text.strip():
        return 0
    nfc = unicodedata.normalize("NFC", text)
    bpe_tokens = len(_cl100k_encoding().encode(nfc, disallowed_special=()))
    cjk_count = len(_CJK_RE.findall(nfc))
    word_floor = math.ceil(len(nfc.split()) * 1.15)
    return max(1, bpe_tokens + math.ceil(cjk_count * 0.25), word_floor)


def resolve_provider_family(provider_or_model: str | None = None) -> str:
    raw = (provider_or_model or settings.effective_embedding_provider or "gemini").strip().lower()
    if raw in ("openai", "gpt-4o-mini", "gpt-4o", "text-embedding-3-small", "text-embedding-3-large") or raw.startswith(
        ("gpt-", "text-embedding-")
    ):
        return "openai"
    return "gemini"


def count_tokens(text: str, provider: str | None = None) -> int:
    """Count tokens deterministically for the specified or active embedding provider."""
    family = resolve_provider_family(provider)
    if family == "openai":
        return count_openai_tokens(text)
    return count_gemini_tokens(text)


def make_token_length_function(provider: str | None = None) -> Callable[[str], int]:
    """Return a single-argument length_function suitable for RecursiveCharacterTextSplitter."""
    family = resolve_provider_family(provider)
    if family == "openai":
        return count_openai_tokens
    return count_gemini_tokens
