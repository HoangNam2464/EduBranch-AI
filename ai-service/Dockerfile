# ==============================================================================
# EduBranch-AI — FastAPI AI Service Dockerfile
# Multi-stage production build (Python 3.12-slim)
# ==============================================================================

# Stage 1: Build stage
FROM python:3.12-slim AS builder

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install python dependencies in a virtual environment
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt ./
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir --no-compile -r requirements.txt && pip check

# Both token counters and RapidOCR CPU ONNX fallback weights are cached at build time.
RUN TIKTOKEN_CACHE_DIR=/opt/tiktoken-cache python -c "import tiktoken; tiktoken.get_encoding('cl100k_base')" && \
    python -c "from PIL import Image; from rapidocr import RapidOCR, EngineType; e = RapidOCR(params={'Det.engine_type': EngineType.ONNXRUNTIME, 'Cls.engine_type': EngineType.ONNXRUNTIME, 'Rec.engine_type': EngineType.ONNXRUNTIME, 'Rec.lang_type': 'vi'}); e(Image.new('RGB', (120, 40), 'white'))"

# Stage 2: Runtime image
FROM python:3.12-slim AS runner

WORKDIR /app

# Install curl for docker healthcheck and Tesseract LSTM OCR (Vietnamese + English)
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    tesseract-ocr \
    tesseract-ocr-vie \
    tesseract-ocr-eng \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user for security
RUN groupadd -r edubranch && useradd -r -g edubranch -d /app -s /sbin/nologin edubranch

# Copy virtual environment from builder
COPY --from=builder /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

# Copy application source code
COPY app ./app

# Set proper ownership
RUN chown -R edubranch:edubranch /app

COPY --from=builder /opt/tiktoken-cache /opt/tiktoken-cache
ENV TIKTOKEN_CACHE_DIR=/opt/tiktoken-cache
USER edubranch
RUN --network=none python -c "from uvicorn.main import main; import tiktoken, minio, pypdf, pypdfium2, pytesseract, rapidocr, fastapi, langchain_text_splitters; tiktoken.get_encoding('cl100k_base')"

EXPOSE 8000

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -f http://localhost:8000/health || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
