"""
EduBranch AI - FastAPI Core Configuration

All configuration is loaded from environment variables.
Never hardcode secrets or API keys here.
"""

from typing import Literal
from pydantic import AliasChoices, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables / .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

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
    db_pool_min_size: int = 1
    db_pool_max_size: int = 10

    @property
    def database_url(self) -> str:
        return (
            f"postgresql+asyncpg://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    @property
    def postgres_dsn(self) -> str:
        return (
            f"postgresql://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    # =========================================================================
    # LLM & Embedding Providers
    # =========================================================================
    ai_provider: Literal["openai", "gemini"] = Field(
        default="gemini",
        validation_alias=AliasChoices("LLM_PROVIDER", "AI_PROVIDER", "llm_provider", "ai_provider"),
    )
    embedding_provider: Literal["", "openai", "gemini"] = Field(
        default="",
        validation_alias=AliasChoices("EMBEDDING_PROVIDER", "embedding_provider"),
    )

    # OpenAI (controlled fallback — 768d text-embedding-3-small + gpt-4o-mini)
    openai_api_key: str = ""
    # Exact reviewed excerpts and lecturer topic hashes. Empty means no third-party transfer.
    openai_approved_chunk_sha256: str = ""
    openai_approved_topic_sha256: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_embedding_model: str = "text-embedding-3-small"

    # Google Gemini (primary — pinned gemini-3.5-flash & 768d gemini-embedding-001)
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"
    gemini_embedding_model: str = "gemini-embedding-001"

    # Task-scoped LLM model overrides
    ai_case_gen_model: str = ""
    ai_challenge_model: str = ""
    ai_feedback_suggest_model: str = ""

    @property
    def llm_provider(self) -> Literal["openai", "gemini"]:
        return self.ai_provider

    @llm_provider.setter
    def llm_provider(self, value: Literal["openai", "gemini"]) -> None:
        self.ai_provider = value

    @property
    def effective_embedding_provider(self) -> Literal["openai", "gemini"]:
        override = (self.embedding_provider or "").strip().lower()
        if override in ("openai", "gemini"):
            return override  # type: ignore[return-value]
        return self.ai_provider

    @property
    def effective_embedding_model_name(self) -> str:
        if self.effective_embedding_provider == "openai":
            return self.openai_embedding_model.strip()
        raw = self.gemini_embedding_model.strip()
        return raw.removeprefix("models/")

    def resolve_task_model(
        self,
        task: Literal["default", "case_gen", "challenge", "feedback_suggest"] = "default",
        provider_override: Literal["openai", "gemini"] | None = None,
    ) -> str:
        active = provider_override or self.ai_provider
        default_model = self.gemini_model if active == "gemini" else self.openai_model
        candidate = ""
        if task == "case_gen":
            candidate = (self.ai_case_gen_model or "").strip()
        elif task == "challenge":
            candidate = (self.ai_challenge_model or "").strip()
        elif task == "feedback_suggest":
            candidate = (self.ai_feedback_suggest_model or "").strip()

        if not candidate:
            return default_model
        if active == "openai" and candidate.lower().startswith("gemini"):
            return self.openai_model
        if active == "gemini" and candidate.lower().startswith(("gpt-", "o1-", "o3-", "text-")):
            return self.gemini_model
        return candidate

    # =========================================================================
    # MinIO — Object Storage
    # =========================================================================
    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "changeme_minio_password"
    minio_bucket_materials: str = "edubranch-materials"
    minio_secure: bool = False  # True in production (HTTPS)

    # =========================================================================
    # RAG Configuration
    # =========================================================================
    rag_chunk_size: int = 600
    rag_chunk_overlap: int = 100
    rag_top_k: int = 5
    rag_min_similarity: float = 0.0
    # Optional calibration for explicit case topics on gemini-embedding-001 only.
    case_topic_min_similarity: float | None = Field(default=None, ge=0, le=1)

    # =========================================================================
    # End-to-End Timeout Ladder & Retry Limits
    # =========================================================================
    ai_case_gen_total_timeout_seconds: float = 45.0
    ai_case_gen_attempt_timeout_seconds: float = 38.0
    ai_ingestion_internal_timeout_seconds: float = 50.0
    ai_challenge_llm_timeout_seconds: float = 42.0
    ai_challenge_total_timeout_seconds: float | None = Field(default=None, gt=0, allow_inf_nan=False)
    ai_feedback_suggest_timeout_seconds: float = 42.0

    generation_timeout_seconds: float = 45.0
    generation_max_attempts: int = 3
    generation_retry_base_delay: float = 0.5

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
