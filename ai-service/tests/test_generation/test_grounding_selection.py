from app.generation.grounding import select_sources
from app.retrieval.retriever import RetrievedChunk


def chunk(text, score):
    return RetrievedChunk(text, text, score, "doc", 0)


def test_topic_threshold_rejects_all_weak_matches():
    assert not select_sources([chunk("same three words", 0.62)], "same three words", 5, 0, 0.65)


def test_disabled_retains_cosine_order_and_minimum():
    hits = [chunk("a", 0.5), chunk("  ", 0.45), chunk("b", 0.4)]
    assert select_sources(hits, "a b", 5, 0.5, None) == hits[:1]


def test_phrase_match_can_only_replace_last_semantic_hit():
    hits = [chunk("a", 0.9), chunk("b", 0.8), chunk("dữ liệu gốc", 0.71)]
    assert select_sources(hits, "Mất DỮ LIỆU gốc?", 2, 0, 0.65) == [hits[0], hits[2]]
    assert select_sources(hits, "dữ liệu gốc", 1, 0, 0.65) == hits[:1]
    assert select_sources(hits, "dữ liệu", 2, 0, 0.65) == hits[:2]


def test_keyword_boost_cannot_bypass_minimum_or_displace_tied_hit():
    hits = [chunk("keep", 0.8), chunk("also keep", 0.67), chunk("a b c d", 0.63)]
    assert select_sources(hits, "a b c d", 2, 0, 0.65) == hits[:2]
    hits = [chunk("a b c", 0.8), chunk("keep", 0.77), chunk("b c d", 0.76)]
    assert select_sources(hits, "a b c d", 2, 0, 0.65) == hits[:2]
