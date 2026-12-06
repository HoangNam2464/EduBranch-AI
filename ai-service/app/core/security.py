"""
EduBranch AI — FastAPI Internal Service Security

Validates the internal API key used for Backend Gateway -> Internal AI Service communication.
This service is NOT exposed to the internet.
All requests must include the X-Internal-API-Key header.
"""

import hmac

from fastapi import HTTPException, Security, status
from fastapi.security import APIKeyHeader

from app.core.config import settings

API_KEY_HEADER = APIKeyHeader(name="X-Internal-API-Key", auto_error=False)


def verify_internal_api_key(api_key: str = Security(API_KEY_HEADER)) -> str:
    """
    Dependency: validates the internal API key using constant-time digest comparison (BE-A04).
    Raise 403 if key is missing or invalid.
    """
    expected = (settings.ai_service_api_key or "").encode("utf-8")
    provided = (api_key or "").encode("utf-8")
    if not api_key or not expected or not hmac.compare_digest(provided, expected):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid or missing internal API key",
        )
    return api_key
