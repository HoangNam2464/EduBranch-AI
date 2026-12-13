"""
EduBranch AI — Case Generation Router [BE-015 / Spec 020].

Exposes internal generation endpoint:
  POST /internal/v1/generation/generate-case

Protected by X-Internal-API-Key. Maps structured exceptions to standard HTTP status codes:
  - 504 Gateway Timeout for monotonic/attempt timeouts (<= 45s budget)
  - 503 Service Unavailable for transient retry exhaustion or provider/retrieval outage
  - 422 Unprocessable Entity for insufficient source context, embedding_model mismatch,
        or structural/pedagogical validation failures after bounded retries
  - 400 Bad Request for non-retryable 4xx provider errors
"""

from fastapi import APIRouter, Depends, HTTPException, status
from app.core.exceptions import (
    EmbeddingModelMismatchError,
    GenerationProviderUnavailableError,
    GenerationRetryExhaustedError,
    GenerationTimeoutError,
    GenerationValidationError,
    GroundingRetrievalUnavailableError,
    InsufficientGroundingContextError,
    NonRetryableProviderError,
    ProviderCooldownError,
)
from app.core.logging import logger
from app.core.security import verify_internal_api_key
from app.generation.schemas.requests import (
    CaseGenerationRequest,
    CaseGenerationResponse,
)
from app.generation.service import generate_case

router = APIRouter(
    tags=["Generation"],
    dependencies=[Depends(verify_internal_api_key)],
)


@router.post("/generate-case", response_model=CaseGenerationResponse)
async def generate_case_endpoint(request: CaseGenerationRequest):
    """
    Generate a grounded BRANCHING_STUDY or REVIEW_STUDY Case Draft.
    Internal API protected exclusively by X-Internal-API-Key.
    """
    try:
        return await generate_case(request)
    except EmbeddingModelMismatchError as e:
        logger.warning(
            "generation_embedding_model_mismatch",
            course_id=str(request.course_id),
            learning_mode=request.learning_mode,
            reason=str(e),
        )
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "code": "EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED",
                "message": "Selected course materials were indexed under a different embedding model and require re-indexing.",
            },
        )
    except InsufficientGroundingContextError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "code": "INSUFFICIENT_SOURCE_CONTEXT",
                "message": "No usable course material was found for this request.",
            },
        )
    except GenerationValidationError as e:
        logger.error(
            "generation_api_validation_failed",
            error=type(e).__name__,
            course_id=str(request.course_id),
            learning_mode=request.learning_mode,
        )
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "code": "INVALID_GENERATED_STRUCTURE",
                "message": "Generated case output did not satisfy structural or pedagogical guardrails.",
            },
        )
    except GroundingRetrievalUnavailableError:
        logger.error("generation_stopped_retrieval_unavailable", course_id=str(request.course_id))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "SOURCE_RETRIEVAL_UNAVAILABLE",
                "message": "Course materials could not be retrieved. Please retry.",
            },
        )
    except GenerationProviderUnavailableError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "AI_PROVIDER_UNAVAILABLE",
                "message": "Case generation is temporarily unavailable. Please retry later.",
            },
        )
    except GenerationTimeoutError as e:
        logger.error("generation_api_timeout", error=type(e).__name__, course_id=str(request.course_id))
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail={"code": "GENERATION_TIMEOUT", "message": str(e)},
        )
    except GenerationRetryExhaustedError as e:
        logger.error("generation_api_retry_exhausted", error=type(e).__name__, course_id=str(request.course_id))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "RETRY_EXHAUSTED", "message": "Please retry generation later."},
            headers={"Retry-After": str(e.__cause__.retry_after)}
            if isinstance(e.__cause__, ProviderCooldownError) else None,
        )
    except NonRetryableProviderError as e:
        logger.error("generation_api_non_retryable_error", error=type(e).__name__, course_id=str(request.course_id))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "PROVIDER_FATAL_ERROR", "message": "Provider rejected the generation request."},
        )
    except Exception as e:
        logger.error("generation_api_unexpected_failure", error=type(e).__name__)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "INTERNAL_GENERATION_ERROR", "message": "Internal generation error."},
        )
