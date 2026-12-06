"""Unit tests for internal API key constant-time verification and production secret guardrails (BE-A04)."""

import hmac
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.core.config import Settings
from app.core.security import verify_internal_api_key


def test_verify_internal_api_key_uses_constant_time_compare_and_accepts_valid_key(monkeypatch):
    monkeypatch.setattr("app.core.security.settings.ai_service_api_key", "secret-internal-key-2026")
    with patch.object(hmac, "compare_digest", wraps=hmac.compare_digest) as spy_cmp:
        result = verify_internal_api_key("secret-internal-key-2026")
        assert result == "secret-internal-key-2026"
        assert spy_cmp.call_count == 1


def test_verify_internal_api_key_rejects_missing_or_wrong_key(monkeypatch):
    monkeypatch.setattr("app.core.security.settings.ai_service_api_key", "secret-internal-key-2026")
    for candidate in ("", None, "wrong-key", "secret-internal-key-2025"):
        with pytest.raises(HTTPException) as exc:
            verify_internal_api_key(candidate)  # type: ignore[arg-type]
        assert exc.value.status_code == 403


def test_settings_rejects_placeholder_secrets_in_production():
    with pytest.raises(ValueError, match="AI_SERVICE_API_KEY"):
        Settings(
            _env_file=None,
            app_env="production",
            ai_service_api_key="changeme_internal_ai_service_api_key",
            postgres_password="strong_pg_password_123",
            minio_secret_key="strong_minio_secret_123",
        )

    with pytest.raises(ValueError, match="POSTGRES_PASSWORD"):
        Settings(
            _env_file=None,
            app_env="production",
            ai_service_api_key="strong_ai_internal_secret_123",
            postgres_password="changeme_db_password",
            minio_secret_key="strong_minio_secret_123",
        )

    with pytest.raises(ValueError, match="MINIO_SECRET_KEY"):
        Settings(
            _env_file=None,
            app_env="production",
            ai_service_api_key="strong_ai_internal_secret_123",
            postgres_password="strong_pg_password_123",
            minio_secret_key="minioadmin",
        )

    valid = Settings(
        _env_file=None,
        app_env="production",
        ai_service_api_key="strong_ai_internal_secret_123",
        postgres_password="strong_pg_password_123",
        minio_secret_key="strong_minio_secret_123",
    )
    assert valid.app_env == "production"
