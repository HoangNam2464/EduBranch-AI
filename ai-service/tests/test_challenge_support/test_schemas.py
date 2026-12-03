"""
EduBranch AI — Unit Tests for Challenge Support Schemas and Round Constraints.
"""

import uuid
import pytest
from pydantic import ValidationError
from app.challenge_support.schemas.requests import ChallengeRequest, ChallengeResponse


def test_valid_challenge_request_branching_study():
    """Verify valid request for Branching Study student reasoning (including legacy short non-empty reasoning)."""
    req = ChallengeRequest(
        session_id=uuid.uuid4(),
        reasoning_id=uuid.uuid4(),
        student_reasoning="Short OK",
        case_context="The company detected severe labor abuses at a critical tier-1 supplier.",
        round_number=1,
    )
    assert req.round_number == 1
    assert req.review_submission_id is None
    assert req.reasoning_id is not None


def test_valid_challenge_request_review_study_with_course_id():
    """Verify valid request for Review Study student submission with course_id."""
    course_id = uuid.uuid4()
    req = ChallengeRequest(
        session_id=uuid.uuid4(),
        review_submission_id=uuid.uuid4(),
        course_id=course_id,
        student_reasoning="My proposed solution is to negotiate a 60-day corrective action plan.",
        case_context="Supplier audit revealed overtime non-compliance.",
        round_number=2,
    )
    assert req.round_number == 2
    assert req.reasoning_id is None
    assert req.review_submission_id is not None
    assert req.course_id == course_id


def test_xor_target_constraint_rejects_zero_or_both_targets():
    """Verify XOR invariant rejects 0 targets and 2 simultaneous targets."""
    with pytest.raises(ValidationError):
        ChallengeRequest(
            session_id=uuid.uuid4(),
            student_reasoning="Valid student reasoning text here.",
            case_context="Valid case context.",
            round_number=1,
        )

    with pytest.raises(ValidationError):
        ChallengeRequest(
            session_id=uuid.uuid4(),
            reasoning_id=uuid.uuid4(),
            review_submission_id=uuid.uuid4(),
            student_reasoning="Valid student reasoning text here.",
            case_context="Valid case context.",
            round_number=1,
        )

    with pytest.raises(ValidationError):
        ChallengeRequest(
            session_id=uuid.uuid4(),
            reasoning_id=None,
            review_submission_id=None,
            student_reasoning="Valid student reasoning text here.",
            case_context="Valid case context.",
            round_number=1,
        )


def test_rejects_blank_text_and_course_id_with_nonempty_retrieved_context():
    """Verify whitespace-only reasoning/context and course_id + retrieved_context conflict are rejected."""
    with pytest.raises(ValidationError):
        ChallengeRequest(
            session_id=uuid.uuid4(),
            reasoning_id=uuid.uuid4(),
            student_reasoning="   \n\t  ",
            case_context="Valid case context.",
            round_number=1,
        )

    with pytest.raises(ValidationError):
        ChallengeRequest(
            session_id=uuid.uuid4(),
            review_submission_id=uuid.uuid4(),
            course_id=uuid.uuid4(),
            student_reasoning="Valid student reasoning text here.",
            case_context="Valid case context.",
            round_number=1,
            retrieved_context="Caller should not inject sources when course_id is set",
        )


def test_round_number_bounds():
    """Verify that round_number is strictly bounded between 1 and 2."""
    with pytest.raises(ValidationError):
        ChallengeRequest(
            session_id=uuid.uuid4(),
            reasoning_id=uuid.uuid4(),
            student_reasoning="Valid student reasoning text here.",
            case_context="Valid case context.",
            round_number=0,  # Invalid: must be >= 1
        )

    with pytest.raises(ValidationError):
        ChallengeRequest(
            session_id=uuid.uuid4(),
            reasoning_id=uuid.uuid4(),
            student_reasoning="Valid student reasoning text here.",
            case_context="Valid case context.",
            round_number=3,  # Invalid: must be <= 2
        )


def test_challenge_response():
    """Verify valid challenge response schema."""
    resp = ChallengeResponse(
        counter_question="What are the immediate supply chain disruption implications of that choice?",
        round_number=1,
        is_final_round=False,
    )
    assert resp.round_number == 1
    assert not resp.is_final_round
