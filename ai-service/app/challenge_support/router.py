"""
EduBranch AI — AI Reasoning / Challenge Support Router.

Endpoint:
  POST /internal/v1/challenge-support/generate

Requires X-Internal-API-Key header (enforced by dependency injection).
Called exclusively by the NestJS Backend Gateway — never exposed directly.
"""

from fastapi import APIRouter, Depends, HTTPException, status

from app.challenge_support.assistant.service import (
    ChallengeInfrastructureError,
    ChallengeOutputRejectedError,
    generate_challenge_question,
)
from app.challenge_support.schemas.requests import ChallengeRequest, ChallengeResponse
from app.core.exceptions import ProviderCooldownError
from app.core.logging import logger
from app.core.security import verify_internal_api_key

router = APIRouter(dependencies=[Depends(verify_internal_api_key)])


@router.post(
    "/generate",
    response_model=ChallengeResponse,
    summary="Generate AI Reasoning / Challenge Support counter-question",
    description=(
        "Generates ONE targeted counter-question based on the student's reasoning. "
        "Max 2 rounds per session. "
        "Does NOT grade, score, or determine pass/fail. "
        "For internal use by the NestJS Backend Gateway only."
    ),
)
async def generate_challenge(req: ChallengeRequest) -> ChallengeResponse:
    """
    POST /internal/v1/challenge-support/generate

    Generate a challenge counter-question for student reasoning.
    Supports both Branching Study (reasoning_id) and Review Study (review_submission_id).
    """
    logger.info(
        "challenge_support_request",
        session_id=str(req.session_id),
        round_number=req.round_number,
    )

    try:
        return await generate_challenge_question(req)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )
    except ChallengeOutputRejectedError as exc:
        logger.warning("challenge_support_policy_rejected", session_id=str(req.session_id), reason=str(exc))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "CHALLENGE_OUTPUT_REJECTED",
                "message": "Challenge output did not satisfy pedagogical policy",
            },
        )
    except ChallengeInfrastructureError as exc:
        cause = exc.__cause__
        headers = None
        if isinstance(cause, ProviderCooldownError):
            headers = {"Retry-After": str(cause.retry_after)}
            logger.warning("challenge_provider_cooldown", retry_after=cause.retry_after)
        elif isinstance(cause, TimeoutError):
            # A second generation cannot reuse the spent request budget. The
            # Gateway respects Retry-After and leaves the next try to the user.
            headers = {"Retry-After": "1"}
            logger.warning("challenge_budget_exhausted", session_id=str(req.session_id), round_number=req.round_number)
        else:
            logger.error("challenge_support_infrastructure_error", session_id=str(req.session_id), error=str(exc))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            headers=headers,
            detail={
                "code": "CHALLENGE_SERVICE_UNAVAILABLE",
                "message": "AI challenge support service is temporarily unavailable",
            },
        )
    except Exception as exc:
        logger.error("challenge_support_unexpected_error", session_id=str(req.session_id), error=str(exc))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "CHALLENGE_SERVICE_UNAVAILABLE",
                "message": "AI challenge support service is temporarily unavailable",
            },
        )
