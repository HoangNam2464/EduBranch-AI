"""
EduBranch AI - FastAPI Core Configuration

All configuration is loaded from environment variables.
Never hardcode secrets or API keys here.
"""

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Literal


class Settings(BaseSettings):
    """Application settings loaded from environment variables / .env file."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # =========================================================================
    # Application
    # =========================================================================
    app_name: str = "EduBranch AI - FastAPI AI Service"
    app_version: str = "0.0.1"
    app_env: str = "development"
    debug: bool = False

    # =========================================================================
    # Security — Internal API Key
    # AI Service is INTERNAL ONLY. Never expose to the internet.
    # =========================================================================
    ai_service_api_key: str = "changeme_internal_ai_service_api_key"

    # =========================================================================
    # Database — PostgreSQL + pgvector
    # =========================================================================
    postgres_host: str = "localhost"
    postgres_port: int = 5432
    postgres_db: str = "edubranch_ai"
    postgres_user: str = "edubranch"
    postgres_password: str = "changeme_db_password"

    @property
    def database_url(self) -> str:
        return (
            f"postgresql+asyncpg://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    # =========================================================================
    # LLM Provider
    # =========================================================================
    ai_provider: Literal["openai", "gemini"] = "gemini"

    # OpenAI
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_embedding_model: str = "text-embedding-3-small"

    # Google Gemini
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"  # pinned; 2.0-flash retired (PO 2026-11-17)
    gemini_embedding_model: str = "gemini-embedding-001"

    # =========================================================================
    # MinIO — Object Storage
    # =========================================================================
    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "changeme_minio_password"
    minio_bucket_materials: str = "edubranch-materials"
    minio_secure: bool = False  # True in production (HTTPS)

    # =========================================================================
    # RAG Configuration (AC-1: 500-1000 tokens/chars, overlap 100)
    # =========================================================================
    rag_chunk_size: int = 800
    rag_chunk_overlap: int = 100
    rag_top_k: int = 5
    rag_min_similarity: float = 0.0  # Calibrate > 0 via RAG_MIN_SIMILARITY after live embedding eval

    # =========================================================================
    # AI Case Generation & Provider Limits [BE-015] (AC-4, AC-5, AC-6)
    # =========================================================================
    generation_timeout_seconds: float = 45.0  # Configurable timeout, default 45s (30s-60s per AC-4)
    generation_max_attempts: int = 3  # 1 initial + max 2 retries (total 3 attempts per AC-5)
    generation_retry_base_delay: float = 0.5  # Base delay for exponential backoff
    generation_idempotency_ttl_seconds: int = 3600  # 1 hour TTL for idempotency deduplication cache

    # =========================================================================
    # AI Reasoning / Challenge Support
    # =========================================================================
    challenge_support_max_rounds: int = 2

    @model_validator(mode="after")
    def validate_production_secrets(self) -> "Settings":
        if self.app_env.strip().lower() == "production":
            errors: list[str] = []
            ai_key = (self.ai_service_api_key or "").strip()
            if not ai_key or ai_key.lower().startswith("changeme") or ai_key == "ci-test-key":
                errors.append(
                    "AI_SERVICE_API_KEY cannot be empty or use default 'changeme*' placeholder in production."
                )
            pg_pwd = (self.postgres_password or "").strip()
            if not pg_pwd or pg_pwd.lower().startswith("changeme"):
                errors.append(
                    "POSTGRES_PASSWORD cannot be empty or use default 'changeme*' placeholder in production."
                )
            minio_pwd = (self.minio_secret_key or "").strip()
            if not minio_pwd or minio_pwd.lower().startswith("changeme") or minio_pwd == "minioadmin":
                errors.append(
                    "MINIO_SECRET_KEY cannot be empty or use default 'changeme*' / 'minioadmin' placeholder in production."
                )
            if errors:
                raise ValueError("Production secret validation failed: " + " ".join(errors))
        return self


# Singleton settings instance
settings = Settings()
