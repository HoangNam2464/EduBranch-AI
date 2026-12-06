"""
EduBranch AI — Case Generation API Request/Response & Review Study Output Schemas (Spec 020).
"""

from __future__ import annotations

import re
import unicodedata
import uuid
from typing import Any, Literal, Optional

from pydantic import AliasChoices, BaseModel, Field, ValidationInfo, field_validator, model_validator


LearningModeLiteral = Literal["BRANCHING_STUDY", "REVIEW_STUDY"]

# ---------------------------------------------------------------------------
# Pedagogical Guardrail Patterns (Zero AI Grading & Non-Solution — FND §6.1)
# ---------------------------------------------------------------------------
_FORBIDDEN_SOLUTION_RE = re.compile(
    r"(?:"
    r"lời\s*giải\s*mẫu|bài\s*giải\s*mẫu|đáp\s*án\s*mẫu|đáp\s*án\s*chuẩn|đáp\s*án\s*đúng|"
    r"bài\s*làm\s*mẫu|hướng\s*dẫn\s*giải\s*chi\s*tiết|giải\s*pháp\s*mẫu\s*cho\s*sinh\s*viên|"
    r"sample\s+solution|model\s+answer|sample\s+answer|reference\s+solution|"
    r"suggested\s+solution|suggested\s+answer|correct\s+answer\s*:|official\s+solution|"
    r"exemplar\s+response|student\s+solution\s*:"
    r")",
    re.IGNORECASE,
)

_FORBIDDEN_GRADING_LABEL_RE = re.compile(
    r"(?:"
    r"\b(?:score|grade|marks?|points?|điểm\s*số|thang\s*điểm|mức\s*điểm|chấm\s*điểm|xếp\s*loại)\s*[:=]\s*"
    r"(?:\d+(?:[.,]\d+)?(?:\s*/\s*(?:10|100))?|[A-DF][+-]?|pass|fail|đạt|không\s*đạt|trượt)\b|"
    r"\b(?:rubric\s*chấm|thang\s*điểm\s*chấm|tiêu\s*chí\s*chấm\s*điểm|grading\s+rubric|"
    r"marking\s+scheme|scoring\s+rubric|pass\s*/\s*fail|đạt\s*/\s*không\s*đạt)\b|"
    r"\(\s*\d+(?:[.,]\d+)?\s*(?:điểm|points?|pts|marks?)\s*\)"
    r")",
    re.IGNORECASE,
)

_DOMAIN_RATIO_NOUNS_RE = re.compile(
    r"^\s*(?:invoices?|suppliers?|clinics?|hospitals?|patients?|samples?|items?|batches?|branches?|stores?|"
    r"mẫu|hóa\s*đơn|nhà\s*cung\s*cấp|bệnh\s*viên|bệnh\s*nhân|cơ\s*sở|lô\s*hàng|chi\s*nhánh|ca)\b",
    re.IGNORECASE,
)

_SCORE_FRACTION_RE = re.compile(r"(?<![\d.,])\b(\d{1,3}(?:[.,]\d+)?)\s*/\s*(10|100)\b")


def assert_pedagogical_non_grading_and_non_solution(text: str, field_name: str) -> str:
    """
    Validate that AI-generated Review Study text contains neither pre-written
    student solutions/model answers nor grading scores/rubrics (FND §6.1, FR-002).
    """
    normalized = unicodedata.normalize("NFC", text or "").strip()
    if not normalized:
        raise ValueError(f"{field_name} must not be blank.")

    sol_match = _FORBIDDEN_SOLUTION_RE.search(normalized)
    if sol_match:
        raise ValueError(
            f"Pedagogical guardrail violation in {field_name}: pre-written solution/answer marker "
            f"'{sol_match.group(0)}' is strictly forbidden in Review Study cases."
        )

    grade_match = _FORBIDDEN_GRADING_LABEL_RE.search(normalized)
    if grade_match:
        raise ValueError(
            f"Zero-Grading guardrail violation in {field_name}: grading/scoring expression "
            f"'{grade_match.group(0)}' is strictly forbidden."
        )

    for frac_match in _SCORE_FRACTION_RE.finditer(normalized):
        num_val = float(frac_match.group(1).replace(",", "."))
        denom_val = int(frac_match.group(2))
        if num_val <= denom_val:
            trailing = normalized[frac_match.end() : frac_match.end() + 40]
            if not _DOMAIN_RATIO_NOUNS_RE.search(trailing):
                raise ValueError(
                    f"Zero-Grading guardrail violation in {field_name}: score fraction "
                    f"'{frac_match.group(0)}' is forbidden."
                )

    return normalized


class ReviewCaseGenerationOutput(BaseModel):
    """
    Strict Pydantic v2 schema for AI-generated REVIEW_STUDY drafts (Spec 020 / FR-001, FR-002).
    """

    title: str = Field(..., min_length=5, max_length=500)
    description: str = Field(..., min_length=20, max_length=2000)
    context_text: str = Field(..., min_length=80, max_length=20000)
    problem_text: str = Field(..., min_length=40, max_length=20000)
    source_chunks: list[uuid.UUID] = Field(..., min_length=1)

    @field_validator("title")
    @classmethod
    def _validate_title(cls, v: str) -> str:
        cleaned = unicodedata.normalize("NFC", v).strip()
        if len(cleaned) < 5:
            raise ValueError("title must be at least 5 non-whitespace characters.")
        return assert_pedagogical_non_grading_and_non_solution(cleaned, "title")

    @field_validator("description")
    @classmethod
    def _validate_description(cls, v: str) -> str:
        cleaned = unicodedata.normalize("NFC", v).strip()
        if len(cleaned) < 20:
            raise ValueError("description must be at least 20 non-whitespace characters.")
        return assert_pedagogical_non_grading_and_non_solution(cleaned, "description")

    @field_validator("context_text")
    @classmethod
    def _validate_context(cls, v: str) -> str:
        cleaned = unicodedata.normalize("NFC", v).strip()
        if len(cleaned) < 80:
            raise ValueError("context_text must be at least 80 non-whitespace characters.")
        return assert_pedagogical_non_grading_and_non_solution(cleaned, "context_text")

    @field_validator("problem_text")
    @classmethod
    def _validate_problem(cls, v: str) -> str:
        cleaned = unicodedata.normalize("NFC", v).strip()
        if len(cleaned) < 40:
            raise ValueError("problem_text must be at least 40 non-whitespace characters.")
        return assert_pedagogical_non_grading_and_non_solution(cleaned, "problem_text")

    @model_validator(mode="after")
    def _validate_source_chunks_subset(self, info: ValidationInfo) -> "ReviewCaseGenerationOutput":
        if not self.source_chunks:
            raise ValueError("source_chunks must contain at least one retrieved chunk UUID.")
        if info.context and "allowed_chunk_ids" in info.context:
            allowed_raw = info.context["allowed_chunk_ids"]
            allowed_normalized = {str(cid).strip().lower() for cid in allowed_raw}
            invalid = [
                str(cid) for cid in self.source_chunks if str(cid).strip().lower() not in allowed_normalized
            ]
            if invalid:
                raise ValueError(
                    f"source_chunks contains UUIDs outside retrieved course material chunks: {invalid}"
                )
        return self


REVIEW_CASE_GENERATION_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "title": {
            "type": "string",
            "description": "Academic title of the university Review Study case (5-500 characters).",
        },
        "description": {
            "type": "string",
            "description": "Concise executive summary of the case scenario (20-2000 characters).",
        },
        "context_text": {
            "type": "string",
            "description": (
                "Detailed real-world background context, facts, constraints, and data strictly grounded "
                "in <sources> (at least 80 characters). NEVER include sample solutions or scores."
            ),
        },
        "problem_text": {
            "type": "string",
            "description": (
                "Open-ended analytical dilemma and questions prompting students to formulate their own "
                "proposed solution and evidence-based reasoning (at least 40 characters). "
                "NEVER include model answers, grading rubrics, or numerical scores."
            ),
        },
        "source_chunks": {
            "type": "array",
            "items": {"type": "string"},
            "description": "Non-empty list of exact chunk_id UUID strings cited from <sources>.",
        },
    },
    "required": ["title", "description", "context_text", "problem_text", "source_chunks"],
}


class CaseGenerationRequest(BaseModel):
    """Request body for POST /internal/v1/generation/generate-case."""

    material_ids: list[uuid.UUID] = Field(
        ...,
        description="IDs of teaching materials to retrieve context from.",
        min_length=1,
    )
    course_id: uuid.UUID = Field(..., description="Course context ID.")
    learning_mode: LearningModeLiteral = Field(
        default="BRANCHING_STUDY",
        description="Target learning mode: BRANCHING_STUDY (default) or REVIEW_STUDY.",
    )
    topic_hint: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("topic_hint", "topic"),
        description="Optional topic or scenario hint from the lecturer.",
    )
    num_nodes: int = Field(
        default=4,
        description="Approximate number of decision nodes for BRANCHING_STUDY (ignored for REVIEW_STUDY).",
        ge=2,
        le=10,
    )
    idempotency_key: Optional[str] = Field(
        default=None,
        description="Client/Gateway idempotency key (persisted in PostgreSQL case_generation_requests on Gateway).",
    )


class CaseGenerationResponse(BaseModel):
    """Response body for a successful case generation (supports BRANCHING_STUDY and REVIEW_STUDY)."""

    case_id: Optional[uuid.UUID] = Field(None, description="Assigned by Backend Gateway after persistence.")
    learning_mode: LearningModeLiteral = Field(default="BRANCHING_STUDY")
    title: str
    description: str
    root_node_index: Optional[int] = Field(default=0)
    nodes: list[dict] = Field(default_factory=list)
    context_text: Optional[str] = Field(default=None)
    problem_text: Optional[str] = Field(default=None)
    source_chunks: list[str] = Field(
        default_factory=list,
        description="IDs of source document chunks used during generation.",
    )
    source_chunk_ids: list[str] = Field(
        default_factory=list,
        description="Alias mirroring source_chunks per internal contract.",
    )
    provider: Optional[str] = Field(default=None)
    model: Optional[str] = Field(default=None)
    elapsed_ms: Optional[int] = Field(default=None)
