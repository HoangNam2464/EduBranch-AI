# Build from ai-service/ after running bash preview-e5/fetch.sh.
FROM eb24-ai:d66f07b
USER root
RUN /opt/venv/bin/pip install --no-cache-dir --only-binary=:all: onnxruntime==1.22.1 tokenizers==0.21.4 && /opt/venv/bin/pip check
COPY --chmod=444 preview-e5/model.onnx preview-e5/tokenizer.json /opt/e5/
RUN chmod 755 /opt/e5
COPY --chmod=444 app/core/config.py /app/app/core/config.py
COPY --chmod=444 app/providers/local_e5.py app/providers/factory.py /app/app/providers/
ENV EMBEDDING_PROVIDER=local_e5 TOKENIZERS_PARALLELISM=false
USER edubranch
