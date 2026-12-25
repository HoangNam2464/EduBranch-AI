import pytest

from app.core.exceptions import DocumentParsingException, GenerationValidationError
from app.ingestion.text_quality import clean_lecture_text, clean_pages, ensure_readable
from app.generation.case_generator import _validate_case_text


def test_unicode_cleanup_keeps_math_sql_and_language():
    text = "◼  Nguyên lý\u200b\nSELECT * FROM a WHERE x >= 2;\nﬂow 𝑥² ≤ π ≠ x_1\nH₂O → H⁺ + OH⁻\nภาษาไทย 中文"
    clean = clean_lecture_text(text)
    assert clean == "• Nguyên lý\nSELECT * FROM a WHERE x >= 2;\nflow 𝑥² ≤ π ≠ x_1\nH₂O → H⁺ + OH⁻\nภาษาไทย 中文"
    assert clean_lecture_text(clean) == clean
    ensure_readable(clean)


def test_headers_do_not_change_original_page_references():
    data = [(n, f"University Name\nTopic {n}\nUniversity Name\nPage {n}") for n in (2, 4, 5)]
    assert clean_pages(data) == [(n, f"Topic {n}\nUniversity Name") for n in (2, 4, 5)]


@pytest.mark.parametrize("value", ["A (cid:47) B", "x\ufffdy", "x\ue029y"])
def test_corrupt_symbols_block_sources_and_generated_choices(value):
    with pytest.raises(DocumentParsingException):
        ensure_readable(value)
    with pytest.raises(GenerationValidationError):
        _validate_case_text({"nodes": [{"options": [{"consequence": value}]}]})
