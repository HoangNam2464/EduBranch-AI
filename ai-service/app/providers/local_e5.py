"""Offline E5 embeddings for isolated deployments. No network or generation."""
import asyncio
from threading import Lock

from app.providers.base import BaseLLMProvider


class LocalE5(BaseLLMProvider):
    def __init__(self, model: str):
        self._model = model
        self._lock = Lock()
        self._session = None

    @property
    def embedding_model(self) -> str:
        return self._model

    async def generate_text(self, *args, **kwargs):
        raise NotImplementedError("Embedding-only provider")

    async def generate_structured(self, *args, **kwargs):
        raise NotImplementedError("Embedding-only provider")

    def _encode(self, prefix: str, text: str) -> list[float]:
        import numpy as np
        import onnxruntime as ort
        from tokenizers import Tokenizer

        with self._lock:
            if self._session is None:
                opts = ort.SessionOptions()
                opts.intra_op_num_threads = 1
                opts.inter_op_num_threads = 1
                self._tokenizer = Tokenizer.from_file("/opt/e5/tokenizer.json")
                self._session = ort.InferenceSession(
                    "/opt/e5/model.onnx", opts, providers=["CPUExecutionProvider"]
                )
            tokens = self._tokenizer.encode(text, add_special_tokens=False).ids
            start = [self._tokenizer.token_to_id("<s>")] + self._tokenizer.encode(
                prefix, add_special_tokens=False
            ).ids
            end = [self._tokenizer.token_to_id("</s>")]
            window = 512 - len(start) - len(end)
            # Pool every window, including the tail of long Vietnamese chunks.
            total = np.zeros(self.embedding_dimension, dtype=np.float32)
            for i in range(0, len(tokens), window):
                ids = np.array([start + tokens[i:i + window] + end], dtype=np.int64)
                inputs = {"input_ids": ids, "attention_mask": np.ones_like(ids),
                          "token_type_ids": np.zeros_like(ids)}
                feed = {item.name: inputs[item.name] for item in self._session.get_inputs()}
                hidden = self._session.run(None, feed)[0]
                total += hidden[0].sum(axis=0)
            norm = np.linalg.norm(total)
            if not np.isfinite(norm) or norm == 0:
                raise ValueError("Invalid E5 embedding")
            return (total / norm).tolist()

    async def generate_embedding(self, text: str) -> list[float]:
        return await asyncio.to_thread(self._encode, "passage:", text)

    async def generate_query_embedding(self, text: str) -> list[float]:
        return await asyncio.to_thread(self._encode, "query:", text)

    async def generate_embeddings_batch(self, texts: list[str]) -> list[list[float]]:
        return [await self.generate_embedding(text) for text in texts]
