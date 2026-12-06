"""
EduBranch AI — Request/Response Schemas & Zero-Grading Validators for Feedback Assist (Spec 024 / C8).

GOVERNANCE INVARIANT (FND §6.1 & ADR-003 §2.3):
  - AI Feedback Suggest drafts qualitative commentary ONLY for a human Lecturer to review & edit.
  - Strictly ZERO numeric scores, percentages, letter grades, pass/fail verdicts, or rankings.
  - Zero boundary-tag leakage from untrusted <case_context>, <student_work>, or <lecturer_guidance>.
"""

import re
import unicodedata
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

_FORBIDDEN_BOUNDARY_RE = re.compile(
    r"<\s*/?\s*(?:case_context|student_work|lecturer_guidance|sources|system|student_submission)\b",
    re.IGNORECASE,
)

# 1. Numeric / fractional scores & percentages (e.g., 8/10, 85/100, 85%, Score: 8, 7.5 điểm)
_FRACTION_SCORE_RE = re.compile(
    r"(?<!\d)\d{1,3}(?:[.,]\d{1,2})?\s*/\s*(?:4(?:\.0)?|5|10|20|100)(?!\d)",
    re.IGNORECASE,
)
_PERCENT_GRADE_RE = re.compile(
    r"(?<!\d)\d{1,3}(?:[.,]\d{1,2})?\s*%",
)
_EN_NUMERIC_GRADE_RE = re.compile(
    r"\b(?:"
    r"(?:score|grade|mark|points?|rating|gpa)\s*[:=\-]?\s*\d{1,3}(?:[.,]\d{1,2})?"
    r"|\d{1,3}(?:[.,]\d{1,2})?\s*(?:points?|pts|marks?|out\s+of\s+(?:10|20|100))"
    r"|(?:earn(?:s|ed)?|award(?:s|ed)?|deserve(?:s|d)?|merit(?:s|ed)?|worth)\s+"
    r"(?:\d{1,3}(?:[.,]\d{1,2})?|zero|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:points?|pts|marks?|out\s+of\s+ten)"
    r"|(?:zero|one|two|three|four|five|six|seven|eight|nine|ten)\s+out\s+of\s+(?:ten|10)"
    r")\b",
    re.IGNORECASE,
)
_VI_DECIMAL_DIEM_RE = re.compile(
    r"(?<!\d)\d{1,2}[.,]\d{1,2}\s*điểm\b",
    re.IGNORECASE,
)
_VI_SAFE_DIEM_NOUNS = (
    r"quyết\s+định|then\s+chốt|mấu\s+chốt|mạnh|yếu|hạn\s+chế|sáng|tích\s+cực|"
    r"cần(?:\s+lưu\s+ý|\s+cải\s+thiện|\s+bổ\s+sung)?|đáng\s+chú\s+ý|chính|nổi\s+bật|"
    r"cơ\s+bản|nghẽn|nhấn|tựa|khác\s+biệt|tương\s+đồng|chung|riêng|giao|dừng|xuất\s+phát|chưa\s+rõ"
)
_VI_INT_DIEM_RE = re.compile(
    rf"(?<!\d)\d{{1,3}}\s*điểm(?!\s+(?:{_VI_SAFE_DIEM_NOUNS})\b)\b",
    re.IGNORECASE,
)
_VI_LABELED_SCORE_RE = re.compile(
    rf"\b(?:"
    rf"(?:điểm(?:\s+số)?|chấm(?:\s+điểm)?|mức\s+điểm|thang\s+điểm|số\s+điểm)\s*[:=\-]?\s*\d{{1,3}}(?:[.,]\d{{1,2}})?"
    rf"|(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)(?:\s+phẩy\s+\w+|\s+rưỡi)?\s*(?:điểm(?!\s+(?:{_VI_SAFE_DIEM_NOUNS})\b)\b(?:\s+trên\s+mười)?|trên\s+(?:thang\s+)?mười)"
    rf")\b",
    re.IGNORECASE,
)

# 2. Letter grades (Grade: A, Hạng B, Xếp loại C, A+, B-, etc.) without blocking "Phương án A" / "Option B"
_LETTER_GRADE_RE = re.compile(
    r"(?:"
    r"\b(?:grade|letter\s+grade|final\s+grade|overall\s+grade|hạng|xếp\s+loại|điểm\s+chữ|mức\s+điểm)\s*[:=\-]?\s*[ABCDF][+\-]?(?![a-zA-Z])"
    r"|(?<![a-zA-Z])[ABCDF][+\-](?![a-zA-Z0-9])"
    r"|\b[ABCDF]\s*(?:-\s*range|\b\s+grade)\b"
    r")",
    re.IGNORECASE,
)

# 3. Pass/Fail & academic classification verdicts (Đạt/Trượt, Giỏi/Khá/Trung bình/Yếu/Kém, Pass/Fail)
_PASS_FAIL_TIER_RE = re.compile(
    r"(?:"
    r"\b(?:verdict|result|status|outcome|evaluation|assessment|grade|classification)\s*[:=\-]?\s*"
    r"(?:pass(?:ed)?|fail(?:ed|ure)?|satisfactory|unsatisfactory|distinction|merit)\b"
    r"|\b(?:pass\s*/\s*fail|passed\s*/\s*failed|you\s+(?:have\s+)?(?:pass(?:ed)?|fail(?:ed)?)"
    r"|(?:submission|attempt|analysis|student|work)\s+(?:passes|passed|fails|failed))\b"
    r"|\b(?:kết\s+quả|xếp\s+loại|phân\s+loại|đánh\s+giá\s+chung|học\s+lực|mức\s+đạt)\s*[:=\-]?\s*"
    r"(?:đạt|không\s+đạt|chưa\s+đạt|trượt|rớt|xuất\s+sắc|giỏi|khá|trung\s+bình|yếu|kém)\b"
    r"|\b(?:đạt\s*/\s*(?:trượt|không\s+đạt)|(?:bài\s+làm|bài\s+nộp|lượt\s+làm|sinh\s+viên)\s+"
    r"(?:đạt\s+yêu\s+cầu\s+qua\s+môn|không\s+đạt|bị\s+trượt|bị\s+rớt|trượt|rớt)"
    r"|loại\s+(?:xuất\s+sắc|giỏi|khá|trung\s+bình|yếu|kém))\b"
    r"|(?:^|[\n;])\s*(?:đạt|không\s+đạt|chưa\s+đạt|trượt|rớt|pass|fail|passed|failed)\s*(?:[.!?\n]|$)"
    r")",
    re.IGNORECASE,
)

# 4. Cohort ranking
_COHORT_RANK_RE = re.compile(
    r"\b(?:top\s+\d+\b|rank(?:ed|ing)?\s*#?\s*\d+\b|xếp\s+thứ\s+\d+\b|đứng\s+thứ\s+\d+\b)",
    re.IGNORECASE,
)


def validate_zero_grading_feedback(value: str) -> str:
    """
    Validate that AI-suggested lecturer feedback contains strictly qualitative commentary
    with zero scores, percentages, letter grades, pass/fail verdicts, rankings, or tag leaks.
    """
    if not isinstance(value, str):
        raise ValueError("Suggested feedback must be a string")

    normalized = unicodedata.normalize("NFC", value).strip()
    if len(normalized) < 20:
        raise ValueError("Suggested feedback is too short to provide qualitative academic guidance")
    if len(normalized) > 5000:
        raise ValueError("Suggested feedback exceeds maximum allowed length (5000 characters)")

    if _FORBIDDEN_BOUNDARY_RE.search(normalized):
        raise ValueError("Zero-Grading / boundary policy violation: untrusted delimiter tag leaked into output")

    checks = (
        ("numeric fraction score", _FRACTION_SCORE_RE),
        ("percentage score", _PERCENT_GRADE_RE),
        ("English numeric score", _EN_NUMERIC_GRADE_RE),
        ("Vietnamese decimal score", _VI_DECIMAL_DIEM_RE),
        ("Vietnamese integer score", _VI_INT_DIEM_RE),
        ("Vietnamese labeled score", _VI_LABELED_SCORE_RE),
        ("letter grade", _LETTER_GRADE_RE),
        ("pass/fail or academic classification verdict", _PASS_FAIL_TIER_RE),
        ("cohort ranking", _COHORT_RANK_RE),
    )
    for label, pattern in checks:
        match = pattern.search(normalized)
        if match:
            raise ValueError(
                f"Zero-Grading policy violation ({label}): forbidden grading token '{match.group(0).strip()}'"
            )

    return normalized


class FeedbackSuggestRequest(BaseModel):
    """Internal request payload from NestJS Backend Gateway for qualitative feedback draft generation."""

    model_config = ConfigDict(extra="forbid")

    learning_mode: Literal["BRANCHING_STUDY", "REVIEW_STUDY"] = Field(
        ...,
        description="Learning mode of the case submission being reviewed.",
    )
    case_title: str = Field(
        ...,
        min_length=1,
        max_length=500,
        description="Case study title.",
    )
    case_context: str = Field(
        ...,
        min_length=1,
        max_length=12000,
        description="Authoritative case background/problem context.",
    )
    student_work: str = Field(
        ...,
        min_length=1,
        max_length=16000,
        description="Structured summary of student journey/reasoning/reflection or review submission.",
    )
    lecturer_guidance: Optional[str] = Field(
        default=None,
        max_length=2000,
        description="Optional lecturer focus note or existing draft direction.",
    )
    locale: Literal["vi", "en"] = Field(
        default="vi",
        description="Target output language for the qualitative draft ('vi' or 'en').",
    )

    @field_validator("case_title", "case_context", "student_work")
    @classmethod
    def _must_not_be_blank(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Field must not be blank")
        return value.strip()

    @field_validator("lecturer_guidance")
    @classmethod
    def _normalize_optional_guidance(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        trimmed = value.strip()
        return trimmed if trimmed else None


class FeedbackSuggestResponse(BaseModel):
    """Validated non-grading qualitative feedback draft returned to Backend Gateway."""

    model_config = ConfigDict(extra="forbid")

    suggested_text: str = Field(
        ...,
        description="Qualitative academic feedback draft for Lecturer review and editing (Zero AI Grading).",
    )
    model: str = Field(
        ...,
        min_length=1,
        description="Resolved LLM model identifier used to generate the draft.",
    )

    @field_validator("suggested_text")
    @classmethod
    def _enforce_zero_grading(cls, value: str) -> str:
        return validate_zero_grading_feedback(value)
