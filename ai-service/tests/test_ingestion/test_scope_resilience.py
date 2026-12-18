from unittest.mock import AsyncMock

import pytest

from app.core.exceptions import DocumentParsingException, ProviderRateLimitError, ProviderCooldownError
from app.ingestion.lecture_scope import inspect_and_enforce_lecture_scope
from app.ingestion.service import _enrich_scope
from app.ingestion.text_quality import clean_pages


def test_single_chapter_heading_with_lecture_objectives():
    text = "Chương 2. Rủi ro\nMục tiêu bài học\nĐo lường tỷ giá"
    assert inspect_and_enforce_lecture_scope(text)["scope_status"] == "VALID_SINGLE_LECTURE"
    with pytest.raises(DocumentParsingException):
        inspect_and_enforce_lecture_scope(text + "\nChương 3. Kiểm toán")


def test_layout_symbol_does_not_mask_formula_damage():
    assert clean_pages([(7, "\ue024 Kiểm soát rủi ro")]) == [(7, "• Kiểm soát rủi ro")]
    with pytest.raises(DocumentParsingException):
        clean_pages([(7, "a \ue024 b")])


@pytest.mark.asyncio
@pytest.mark.parametrize("error", [ProviderRateLimitError(20), ProviderCooldownError(5), TimeoutError()])
async def test_rules_survive_transient_failure(error):
    summary = {"key_concepts": ["Rủi ro"]}
    await _enrich_scope(summary, "Rủi ro", None, AsyncMock(side_effect=error))
    assert summary == {"key_concepts": ["Rủi ro"], "scope_check": "rules"}


@pytest.mark.asyncio
async def test_never_hide_scope_rejection():
    with pytest.raises(DocumentParsingException):
        await _enrich_scope({}, "Book", None, AsyncMock(side_effect=DocumentParsingException("SCOPE_TOO_BROAD")))
