"""Run inside the isolated preview image, with /app on PYTHONPATH."""
import asyncio

import numpy as np

from app.providers.factory import get_embedding_provider


async def check():
    provider = get_embedding_provider()
    assert provider.embedding_model == "multilingual-e5-base-q8-1ec9243"
    texts = ["Quản lý kho hàng và tối ưu lượng hàng tồn kho.", "Học cách chia động từ tiếng Anh ở thì hiện tại."]
    vectors = np.asarray(await provider.generate_embeddings_batch(texts))
    assert vectors.shape == (2, 768)
    assert np.allclose(np.linalg.norm(vectors, axis=1), 1.0)
    query = await provider.generate_query_embedding("Ngữ pháp tiếng Anh")
    assert np.argmax(vectors @ query) == 1
    prefix = "Giáo trình " * 600
    a, b = await provider.generate_embeddings_batch([prefix + t for t in texts])
    assert not np.allclose(a, b)
    print("E5 shape, normalization, Vietnamese ranking and long text passed")


asyncio.run(check())
