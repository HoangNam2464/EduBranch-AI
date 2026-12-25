"""Read hex-encoded UTF-8 chunks on stdin. Emit a private read-only E5 index."""
import asyncio
import hashlib
import json
import sys

from app.providers.factory import get_embedding_provider


async def run():
    provider = get_embedding_provider()
    assert provider.embedding_model == "multilingual-e5-base-q8-1ec9243"
    data = {}
    for row in sys.stdin:
        content = bytes.fromhex(row.strip())
        key = hashlib.sha256(content).hexdigest()
        if key not in data:
            data[key] = await provider.generate_embedding(content.decode())
    json.dump(data, sys.stdout)


if __name__ == "__main__":
    asyncio.run(run())
