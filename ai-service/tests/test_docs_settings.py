import pytest

from app.core.config import Settings


@pytest.mark.parametrize(
    "environment, swagger, debug, expected",
    [
        ("development", False, False, False),
        ("development", True, False, True),
        ("development", False, True, True),
        ("staging", True, True, False),
        ("production", True, True, False),
    ],
)
def test_api_docs_visibility(environment, swagger, debug, expected):
    settings = Settings(
        _env_file=None,
        app_env=environment,
        swagger_enabled=swagger,
        debug=debug,
        ai_service_api_key="test-only-internal",
        postgres_password="test-only-database",
        minio_secret_key="test-only-storage",
    )
    assert settings.docs_enabled is expected
