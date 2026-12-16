"""Select case evidence from a previously scoped, cosine-ordered candidate list."""

import re
import unicodedata
from collections.abc import Sequence

from app.retrieval.retriever import RetrievedChunk


def _phrases(text: str) -> set[tuple[str, str]]:
    words = re.findall(r"\w+", unicodedata.normalize("NFC", text).casefold())
    return set(zip(words, words[1:]))


def select_sources(
    candidates: Sequence[RetrievedChunk],
    query: str,
    limit: int,
    min_similarity: float,
    topic_min: float | None,
) -> list[RetrievedChunk]:
    eligible = [
        c for c in candidates
        if c.text and c.text.strip() and c.similarity >= min_similarity
    ]
    if topic_min is None:
        return eligible[:limit]
    # Check the strongest evidence before re-ranking. Do not discard supporting
    # context just because it scores below the threshold for the whole topic.
    if not eligible or eligible[0].similarity < topic_min:
        return []
    selected = eligible[:limit]
    if limit < 2 or len(eligible) <= limit:
        return selected

    # Keep the strongest semantic hits. Reserve at most the last slot for a
    # close alternative that matches more distinct adjacent words in the query.
    terms = _phrases(query)
    nearby = [c for c in eligible if c.similarity >= topic_min]
    if len(terms) >= 2 and len(nearby) > limit:
        def overlap(chunk: RetrievedChunk) -> int:
            return len(terms & _phrases(chunk.text))

        best = max(nearby, key=overlap)
        if best not in selected and overlap(best) >= 2:
            selected[-1] = best
    return selected
