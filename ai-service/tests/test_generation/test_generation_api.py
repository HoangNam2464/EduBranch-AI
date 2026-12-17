"""
EduBranch AI - API Tests for Case Generation Router [BE-015 / Spec 020].

Verifies:
  - 403 Forbidden without X-Internal-API-Key
  - 200 OK for valid BRANCHING_STUDY and REVIEW_STUDY requests
  - 504 Gateway Timeout on GenerationTimeoutError
  - 503 Service Unavailable on transient retry exhaustion or provider/retrieval unavailability
  - 422 Unprocessable Entity on InsufficientGroundingContextError, EmbeddingModelMismatchError,
        and GenerationValidationError
  - 400 Bad Request on NonRetryableProviderError
"""

import uuid
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.exceptions import (
    EmbeddingModelMismatchError,
    GenerationProviderUnavailableError,
    GenerationRetryExhaustedError,
    GenerationTimeoutError,
    GenerationValidationError,
    GroundingRetrievalUnavailableError,
    InsufficientGroundingContextError,
    NonRetryableProviderError,
)
from app.main import app
from app.retrieval.retriever import RetrievedChunk

client = TestClient(app)


def test_generate_case_unauthorized():
    response = client.post(
        "/internal/v1/generation/generate-case",
        json={
            "course_id": str(uuid.uuid4()),
            "material_ids": [str(uuid.uuid4())],
            "topic_hint": "Test topic",
            "num_nodes": 4,
        },
    )
    assert response.status_code == 403


def test_generate_case_branching_authorized():
    course_id = str(uuid.uuid4())
    material_id = str(uuid.uuid4())
    chunk = RetrievedChunk(
        chunk_id=str(uuid.uuid4()),
        text="Internal course material supports this scenario and its learning objective.",
        similarity=0.91,
        material_id=material_id,
        chunk_index=0,
        course_id=course_id,
    )
    generated = {
        "source_supports_topic": True,
        "title": "Grounded Course Decision",
        "description": "A course-grounded scenario for structured decisions.",
        "root_node_index": 0,
        "nodes": [
            {
                "situation": "A course-supported dilemma requires a careful professional decision.",
                "options": [
                    {
                        "text": "Choose a documented and measured response",
                        "consequence": "This follows the evidence in the course materials and records the outcome.",
                        "next_node_index": 1,
                    },
                    {
                        "text": "Choose a staged response with consultation",
                        "consequence": "This uses the available evidence while gathering more information.",
                        "next_node_index": 2,
                    },
                    {
                        "text": "Pause implementation for an audit",
                        "consequence": "The audit postpones implementation.",
                        "next_node_index": 3,
                    },
                ],
            },
            {"situation": "The response produces a documented terminal outcome.", "options": []},
            {"situation": "Consultation identifies new constraints.", "options": []},
            {"situation": "The audit delays the next shipment.", "options": []},
        ],
    }
    provider = AsyncMock()
    provider.model_name = "gemini-3.5-flash"
    provider.generate_structured.return_value = generated
    with patch("app.generation.case_generator.retrieve_chunks", new=AsyncMock(return_value=[chunk])), patch(
        "app.generation.case_generator.get_provider", return_value=provider
    ), patch.object(settings, "ai_provider", "gemini"), patch.object(
        settings, "gemini_api_key", "test-key-not-called"
    ):
        response = client.post(
            "/internal/v1/generation/generate-case",
            headers={"X-Internal-API-Key": settings.ai_service_api_key},
            json={
                "course_id": course_id,
                "material_ids": [material_id],
                "topic_hint": "Test topic",
                "num_nodes": 4,
            },
        )
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["learning_mode"] == "BRANCHING_STUDY"
    assert len(data["nodes"]) == 4
    assert data["source_chunks"] == [chunk.chunk_id]
    assert "Internal course material" in provider.generate_structured.await_args.kwargs["prompt"]


def test_generate_case_review_study_authorized():
    course_id = str(uuid.uuid4())
    material_id = str(uuid.uuid4())
    chunk_id = str(uuid.uuid4())
    chunk = RetrievedChunk(
        chunk_id=chunk_id,
        text="Supply chain semiconductor wafer buffer inventory and marine transit risk analysis.",
        similarity=0.93,
        material_id=material_id,
        chunk_index=0,
        course_id=course_id,
    )
    generated_review = {
        "source_supports_topic": True,
        "title": "Semiconductor JIT Inventory vs Marine Transit Disruption",
        "description": "Open analytical case examining working capital efficiency versus supply resilience.",
        "context_text": (
            "East Asia Semiconductor operates a 6-day wafer buffer under Just-In-Time inventory policies "
            "while regional maritime shipping faces potential 21-day customs and port congestion delays."
        ),
        "problem_text": (
            "Analyze the operational and financial trade-offs between JIT efficiency and dual-source buffer "
            "inventory, and propose an evidence-backed mitigation strategy."
        ),
        "source_chunks": [chunk_id],
    }
    provider = AsyncMock()
    provider.model_name = "gemini-3.5-flash"
    provider.generate_structured.return_value = generated_review
    with patch("app.generation.case_generator.retrieve_chunks", new=AsyncMock(return_value=[chunk])), patch(
        "app.generation.case_generator.get_provider", return_value=provider
    ), patch.object(settings, "ai_provider", "gemini"), patch.object(
        settings, "gemini_api_key", "test-key-not-called"
    ):
        response = client.post(
            "/internal/v1/generation/generate-case",
            headers={"X-Internal-API-Key": settings.ai_service_api_key},
            json={
                "course_id": course_id,
                "material_ids": [material_id],
                "learning_mode": "REVIEW_STUDY",
                "topic": "Semiconductor JIT vs maritime disruption",
            },
        )
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["learning_mode"] == "REVIEW_STUDY"
    assert data["nodes"] == []
    assert data["root_node_index"] is None
    assert "East Asia Semiconductor" in data["context_text"]
    assert "Analyze the operational" in data["problem_text"]
    assert data["source_chunks"] == [chunk_id]


def test_generate_case_api_embedding_model_mismatch_maps_to_422():
    with patch(
        "app.generation.router.generate_case",
        side_effect=EmbeddingModelMismatchError("EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED: internal detail"),
    ):
        response = client.post(
            "/internal/v1/generation/generate-case",
            headers={"X-Internal-API-Key": settings.ai_service_api_key},
            json={"course_id": str(uuid.uuid4()), "material_ids": [str(uuid.uuid4())]},
        )
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED"
    assert "internal detail" not in response.text


def test_generate_case_api_no_source_context_maps_to_422():
    with patch(
        "app.generation.router.generate_case",
        side_effect=InsufficientGroundingContextError("internal source details"),
    ):
        response = client.post(
            "/internal/v1/generation/generate-case",
            headers={"X-Internal-API-Key": settings.ai_service_api_key},
            json={"course_id": str(uuid.uuid4()), "material_ids": [str(uuid.uuid4())]},
        )
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "INSUFFICIENT_SOURCE_CONTEXT"
    assert "internal source details" not in response.text


def test_generate_case_api_validation_error_maps_to_422():
    with patch(
        "app.generation.router.generate_case",
        side_effect=GenerationValidationError("DAG cycle invariant violated"),
    ):
        response = client.post(
            "/internal/v1/generation/generate-case",
            headers={"X-Internal-API-Key": settings.ai_service_api_key},
            json={"course_id": str(uuid.uuid4()), "material_ids": [str(uuid.uuid4())]},
        )
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "INVALID_GENERATED_STRUCTURE"


def test_generate_case_api_retrieval_failure_maps_to_sanitized_503():
    with patch(
        "app.generation.router.generate_case",
        side_effect=GroundingRetrievalUnavailableError("postgres password must not escape"),
    ):
        response = client.post(
            "/internal/v1/generation/generate-case",
            headers={"X-Internal-API-Key": settings.ai_service_api_key},
            json={"course_id": str(uuid.uuid4()), "material_ids": [str(uuid.uuid4())]},
        )
    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "SOURCE_RETRIEVAL_UNAVAILABLE"
    assert "postgres password" not in response.text


def test_generate_case_api_missing_provider_maps_to_sanitized_503():
    with patch(
        "app.generation.router.generate_case",
        side_effect=GenerationProviderUnavailableError("provider key must not escape"),
    ):
        response = client.post(
            "/internal/v1/generation/generate-case",
            headers={"X-Internal-API-Key": settings.ai_service_api_key},
            json={"course_id": str(uuid.uuid4()), "material_ids": [str(uuid.uuid4())]},
        )
    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "AI_PROVIDER_UNAVAILABLE"
    assert "provider key" not in response.text


def test_generate_case_api_timeout_maps_to_504():
    with patch("app.generation.router.generate_case", side_effect=GenerationTimeoutError("Provider call timed out")):
        response = client.post(
            "/internal/v1/generation/generate-case",
            headers={"X-Internal-API-Key": settings.ai_service_api_key},
            json={"course_id": str(uuid.uuid4()), "material_ids": [str(uuid.uuid4())]},
        )
    assert response.status_code == 504
    assert response.json()["detail"]["code"] == "GENERATION_TIMEOUT"


def test_generate_case_api_retry_exhaustion_maps_to_503():
    with patch(
        "app.generation.router.generate_case",
        side_effect=GenerationRetryExhaustedError("Retries exhausted after 3 attempts"),
    ):
        response = client.post(
            "/internal/v1/generation/generate-case",
            headers={"X-Internal-API-Key": settings.ai_service_api_key},
            json={"course_id": str(uuid.uuid4()), "material_ids": [str(uuid.uuid4())]},
        )
    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "RETRY_EXHAUSTED"


def test_generate_case_api_non_retryable_error_maps_to_400():
    with patch(
        "app.generation.router.generate_case",
        side_effect=NonRetryableProviderError("400 Bad Request: Invalid prompt parameters"),
    ):
        response = client.post(
            "/internal/v1/generation/generate-case",
            headers={"X-Internal-API-Key": settings.ai_service_api_key},
            json={"course_id": str(uuid.uuid4()), "material_ids": [str(uuid.uuid4())]},
        )
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "PROVIDER_FATAL_ERROR"
