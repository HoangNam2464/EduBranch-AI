"""
EduBranch AI - FastAPI AI Service Entry Point.

IMPORTANT: This service is INTERNAL ONLY.
It is called exclusively by the NestJS Backend Gateway.
It must NEVER be exposed directly to the internet.

Internal business routes require X-Internal-API-Key header authentication.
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
    title="EduBranch AI — Internal AI and RAG Service",
    openapi_url="/openapi.json" if settings.docs_enabled else None,
    version=settings.app_version,
    description=(
        "EduBranch AI - Internal FastAPI AI Service. "
        "Responsible for: document ingestion, RAG retrieval, "
        "case generation, and AI reasoning/challenge support."
    ),
    docs_url="/docs" if settings.docs_enabled else None,
    redoc_url="/redoc" if settings.docs_enabled else None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080"],
    allow_credentials=False,
    allow_methods=["POST", "GET"],
    allow_headers=["X-Internal-API-Key", "Content-Type"],
)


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
        "model": settings.gemini_model if settings.ai_provider == "gemini" else settings.openai_model,
        "caseGenerationModel": case_generation_model,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }



from app.ingestion.router import router as ingestion_router
from app.retrieval.router import router as retrieval_router

app.include_router(ingestion_router, prefix="/internal/v1/ingestion", tags=["Ingestion"])
app.include_router(retrieval_router, prefix="/internal/v1/retrieval", tags=["Retrieval"])

from app.generation.router import router as generation_router
app.include_router(generation_router, prefix="/internal/v1/generation", tags=["Generation"])

from app.challenge_support.router import router as challenge_support_router
app.include_router(challenge_support_router, prefix="/internal/v1/challenge-support", tags=["Challenge Support"])

from app.feedback_assist.router import router as feedback_assist_router
app.include_router(feedback_assist_router, prefix="/internal/v1/feedback-assist", tags=["Feedback Assist"])


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("unhandled_exception", path=str(request.url), error=str(exc))
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal error occurred in the AI service"},
    )
