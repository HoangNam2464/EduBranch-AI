"""
EduBranch AI - AI Reasoning/Challenge Support API Request/Response Schemas.
Source of Truth: Proposal V1.2 (C1SE_65-EduBranch-AI-Proposal_V1.2.docx)

IMPORTANT: AI Reasoning/Challenge Support generates challenge/counter-questions only.
It supports both Branching Study reasoning and Review Study reasoning/solutions.
It does NOT grade students, score reasoning, determine pass/fail,
or make academic judgments. Limited to 1-2 rounds maximum.
"""

from pydantic import BaseModel, Field, field_validator, model_validator
from typing import Literal, Optional
import uuid


class ChallengeRequest(BaseModel):
    """
    Request to generate an AI challenge counter-question for student reasoning.
    Sent by the NestJS Backend Gateway after a student submits their reasoning.
    Supports both Branching Study and Review Study.
    """

    session_id: uuid.UUID = Field(..., description="Challenge support session ID.")
    reasoning_id: Optional[uuid.UUID] = Field(
        default=None,
        description="Branching Study student reasoning ID (XOR with review_submission_id).",
    )
    review_submission_id: Optional[uuid.UUID] = Field(
        default=None,
        description="Review Study submission ID (XOR with reasoning_id).",
    )
    course_id: Optional[uuid.UUID] = Field(
        default=None,
        description="Authoritative course UUID resolved by Gateway for course-isolated retrieval.",
    )
    student_reasoning: str = Field(
        ...,
        description="The student's written reasoning or proposed solution.",
        min_length=1,
    )
    case_context: str = Field(
        ...,
        description="Relevant case situation/problem context for grounding.",
        min_length=1,
    )
    round_number: int = Field(
        ...,
        description="Current challenge round (1 or 2). Max is 2.",
        ge=1,
        le=2,
    )
    retrieved_context: str = Field(
        default="",
        description="Optional legacy retrieved teaching material context (must be empty when course_id is provided).",
    )
    previous_exchange: list[dict] = Field(
        default_factory=list,
        description="Previous round messages for context in round 2.",
    )
    ui_locale: Literal["vi", "en"] | None = None
    profile_locale: Literal["vi", "en"] | None = None

    @field_validator("student_reasoning", "case_context")
    @classmethod
    def _must_not_be_blank(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Field must not be blank")
        return value

    @model_validator(mode="after")
    def _validate_xor_and_course_retrieval(self) -> "ChallengeRequest":
        has_reasoning = self.reasoning_id is not None
        has_review = self.review_submission_id is not None
        if has_reasoning == has_review:
            raise ValueError(
                "Exactly one of reasoning_id or review_submission_id must be provided (XOR)"
            )
        if self.course_id is not None and self.retrieved_context.strip():
            raise ValueError(
                "retrieved_context must be empty when course_id is provided"
            )
        return self


class ChallengeResponse(BaseModel):
    """Response containing the AI-generated challenge counter-question."""

    counter_question: str = Field(
        ...,
        description="The AI Reasoning/Challenge Support targeted counter-question.",
    )
    round_number: int = Field(
        ...,
        description="Current challenge round number (1 or 2).",
    )
    is_final_round: bool = Field(
        ...,
        description="True if this is the last challenge round (round 2). No further rounds after this.",
    )
