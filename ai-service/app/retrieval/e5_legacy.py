"""Rank existing V24 text with E5 without rewriting Gemini vectors."""
import hashlib
import json
from functools import lru_cache
from pathlib import Path

import numpy as np


@lru_cache(maxsize=1)
def _vectors(path: str):
    with Path(path).open(encoding="utf-8") as source:
        return json.load(source)


async def ranked_legacy(conn, course_id, material_ids, query, path):
    # The cache contains no authorization or source metadata. Always check live
    # ownership, material selection and status before considering a vector.
    rows = await conn.fetch(
        """
        SELECT dc.id::text AS chunk_id, dc.chunk_text AS text,
               dc.material_id::text AS material_id, dc.course_id::text AS course_id,
               dc.chunk_index, dc.page_number
        FROM document_chunks dc
        JOIN teaching_materials tm ON tm.id=dc.material_id AND tm.course_id=dc.course_id
        WHERE dc.course_id=$1 AND tm.processing_status='COMPLETED'
          AND dc.embedding_model='gemini-embedding-001'
          AND ($2::uuid[] IS NULL OR dc.material_id=ANY($2::uuid[]))
        """, course_id, material_ids,
    )
    vectors = _vectors(path)
    matches = []
    for row in rows:
        key = hashlib.sha256(row["text"].encode()).hexdigest()
        if key in vectors:
            score = float(np.dot(query, vectors[key]) / np.linalg.norm(query))
            matches.append(dict(row, similarity=score))
    return matches
