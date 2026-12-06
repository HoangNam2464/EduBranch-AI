"""
EduBranch AI — Qualitative Lecturer Feedback Assist Router (Spec 024 / C8).

Endpoint:
  POST /internal/v1/feedback-assist/suggest

Protected by X-Internal-API-Key. Called exclusively by NestJS Backend Gateway.
Never persists feedback directly; returns a qualitative draft for Lecturer editing.
"""

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.logging import logger
from app.core.security import verify_internal_api_key
from app.feedback_assist.schemas import FeedbackSuggestRequest, FeedbackSuggestResponse
from app.feedback_assist.service import (
    FeedbackInfrastructureError,
    FeedbackOutputRejectedError,
    FeedbackTimeoutError,
    generate_feedback_suggestion,
)

router = APIRouter(dependencies=[Depends(verify_internal_api_key)])


@router.post(
    "/suggest",
    response_model=FeedbackSuggestResponse,
    summary="Generate qualitative Lecturer feedback draft (Zero AI Grading)",
    description=(
        "Generates a non-grading qualitative academic feedback draft for a Lecturer "
        "to review, edit, and explicitly send. Rejects scores, percentages, letter grades, "
        "and pass/fail verdicts. Internal use by NestJS Backend Gateway only."
    ),
)
async def suggest_feedback(req: FeedbackSuggestRequest) -> FeedbackSuggestResponse:
    logger.info(
        "feedback_assist_suggest_request",
        learning_mode=req.learning_mode,
        locale=req.locale,
    )
    try:
        return await generate_feedback_suggestion(req)
    except FeedbackTimeoutError as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail={
                "code": "FEEDBACK_SUGGEST_TIMEOUT",
                "message": "AI feedback suggestion timed out",
            },
        ) from exc
    except FeedbackOutputRejectedError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "code": "FEEDBACK_ZERO_GRADING_REJECTED",
                "message": "Generated draft did not satisfy Zero-Grading pedagogical policy",
            },
        ) from exc
    except FeedbackInfrastructureError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "FEEDBACK_SERVICE_UNAVAILABLE",
                "message": "AI feedback suggestion service is temporarily unavailable",
            },
        ) from exc
    except Exception as exc:
        logger.error("feedback_assist_unexpected_error", error=str(exc))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "FEEDBACK_SERVICE_UNAVAILABLE",
                "message": "AI feedback suggestion service is temporarily unavailable",
            },
        ) from exc
