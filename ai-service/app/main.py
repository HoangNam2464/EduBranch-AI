"""
EduBranch AI - FastAPI AI Service Entry Point.

IMPORTANT: This service is INTERNAL ONLY.
It is called exclusively by the NestJS Backend Gateway.
It must NEVER be exposed directly to the internet.

All routes require X-Internal-API-Key header authentication.
"""

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import re

from app.core.config import settings
from app.core.db import close_db_pool, init_db_pool
from app.core.logging import configure_logging, logger


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown lifecycle."""
    configure_logging(debug=settings.debug)
    await init_db_pool(strict=False)
    logger.info(
        "ai_service_startup",
        service=settings.app_name,
        version=settings.app_version,
        provider=settings.ai_provider,
    )
    try:
        yield
    finally:
        await close_db_pool()
        logger.info("ai_service_shutdown")


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "EduBranch AI - Internal FastAPI AI Service. "
        "Responsible for: document ingestion, RAG retrieval, "
        "case generation, and AI reasoning/challenge support."
    ),
    # Disable docs in production — internal service should not expose Swagger publicly
    docs_url="/docs" if settings.debug else None,
    redoc_url="/redoc" if settings.debug else None,
    lifespan=lifespan,
)

# CORS: Accept only from the Backend Gateway (NestJS — internal network)
# In production, this should be restricted to the internal Docker network
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080"],  # Backend Gateway only
    allow_credentials=False,
    allow_methods=["POST", "GET"],
    allow_headers=["X-Internal-API-Key", "Content-Type"],
)


# ==============================================================================
# Health endpoint — no auth required
# ==============================================================================
@app.get("/health", tags=["Health"])
async def health():
    """
    Health check endpoint.
    GET /health → 200 OK
    No authentication required.
    """
    case_generation_model = settings.resolve_task_model("case_gen").removeprefix("models/")
    if not re.fullmatch(r"[A-Za-z0-9._-]{2,64}", case_generation_model) or case_generation_model.startswith(("sk-", "AIza")):
        case_generation_model = None
    return {
        "status": "UP",
        "service": settings.app_name,
        "version": settings.app_version,
        "provider": settings.ai_provider,
        # Model name only (no key), read by the Gateway admin screen 10.7 (spec 007 AC-A8).
        "model": settings.gemini_model if settings.ai_provider == "gemini" else settings.openai_model,
        "caseGenerationModel": case_generation_model,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# ==============================================================================
# Route registration
# ==============================================================================

# Flow 1: Material Ingestion & RAG — IMPLEMENTED
from app.ingestion.router import router as ingestion_router
from app.retrieval.router import router as retrieval_router

app.include_router(ingestion_router, prefix="/internal/v1/ingestion", tags=["Ingestion"])
app.include_router(retrieval_router, prefix="/internal/v1/retrieval", tags=["Retrieval"])

# Flow 2: Case Generation — IMPLEMENTED
from app.generation.router import router as generation_router
app.include_router(generation_router, prefix="/internal/v1/generation", tags=["Generation"])

# Flow 3: AI Reasoning / Challenge Support — IMPLEMENTED
from app.challenge_support.router import router as challenge_support_router
app.include_router(challenge_support_router, prefix="/internal/v1/challenge-support", tags=["Challenge Support"])

# Flow 4: Qualitative Lecturer Feedback Assist (Spec 024 / C8 — Zero AI Grading)
from app.feedback_assist.router import router as feedback_assist_router
app.include_router(feedback_assist_router, prefix="/internal/v1/feedback-assist", tags=["Feedback Assist"])


# ==============================================================================
# Global exception handler
# ==============================================================================
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("unhandled_exception", path=str(request.url), error=str(exc))
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal error occurred in the AI service"},
    )
