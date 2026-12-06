"""
Unit tests for 600/100 Model-Aware Token Chunking & Deterministic Offline Token Counter
(Spec 020 / T2, DEC-03, AI-A03).
"""

from app.ingestion.chunker import DocumentChunker
from app.ingestion.token_counter import (
    count_gemini_tokens,
    count_openai_tokens,
    count_tokens,
)


def test_default_chunker_uses_600_tokens_and_100_overlap():
    chunker = DocumentChunker()
    assert chunker.chunk_size == 600
    assert chunker.chunk_overlap == 100
    assert chunker.use_tokens is True


def test_token_counter_handles_vietnamese_and_english_deterministically():
    assert count_tokens("", provider="gemini") == 0
    assert count_tokens("   \n\t ", provider="openai") == 0

    vi_text = (
        "Quản trị rủi ro chuỗi cung ứng trong doanh nghiệp sản xuất bán dẫn đòi hỏi "
        "cân bằng giữa tối ưu tồn kho tức thời (JIT) và dự phòng đứt gãy nguồn cung chiến lược."
    )
    en_text = (
        "Corporate governance frameworks require independent board oversight, "
        "fiduciary accountability, and transparent audit reporting."
    )

    vi_gemini_1 = count_gemini_tokens(vi_text)
    vi_gemini_2 = count_gemini_tokens(vi_text)
    vi_openai = count_openai_tokens(vi_text)
    en_openai = count_openai_tokens(en_text)

    assert vi_gemini_1 == vi_gemini_2 >= 20
    assert vi_openai >= 20
    assert en_openai >= 15


def test_600_100_token_chunking_respects_token_budget_and_overlap_on_vietnamese_prose():
    sentences = [
        (
            f"Mục {idx}: Khi tỷ lệ dự trữ thanh khoản ngắn hạn chịu áp lực do biến động lãi suất liên ngân hàng, "
            "hội đồng quản lý tài sản nợ - có (ALCO) phải đánh giá đồng thời rủi ro kỳ hạn và rủi ro tập trung."
        )
        for idx in range(1, 36)
    ]
    full_document = " ".join(sentences)

    for provider_name in ("gemini", "openai"):
        chunker = DocumentChunker(chunk_size=600, chunk_overlap=100, use_tokens=True, provider_name=provider_name)
        chunks = chunker.chunk(text=full_document, document_id="mat-vn-001")

        assert len(chunks) >= 3
        for idx, ch in enumerate(chunks):
            assert ch.chunk_index == idx
            assert 1 <= ch.token_count <= 600
            assert ch.source_metadata["token_count"] == ch.token_count
            assert ch.source_metadata["char_count"] == len(ch.text)

        # Adjacent chunks must share overlapping content (~100 tokens)
        tail_words = set(chunks[0].text.split()[-30:])
        head_words = set(chunks[1].text.split()[:35])
        assert len(tail_words & head_words) >= 5


def test_chunk_pages_preserves_pdf_page_numbers_and_token_counts():
    pages = [
        (1, "Trang 1: Tổng quan khung pháp lý về bảo vệ dữ liệu cá nhân trong thương mại điện tử."),
        (2, "Trang 2: Nghĩa vụ đánh giá tác động xử lý dữ liệu và cơ chế thông báo vi phạm trong 72 giờ."),
    ]
    chunker = DocumentChunker(chunk_size=600, chunk_overlap=100, use_tokens=True, provider_name="gemini")
    chunks = chunker.chunk_pages(pages=pages, document_id="mat-pdf-001")

    assert len(chunks) == 2
    assert chunks[0].page_number == 1
    assert chunks[1].page_number == 2
    assert all(c.token_count >= 1 for c in chunks)
