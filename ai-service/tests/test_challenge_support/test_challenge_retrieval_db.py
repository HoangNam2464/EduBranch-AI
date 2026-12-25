"""
EduBranch AI — Real PostgreSQL 16 + pgvector Course Isolation Tests for AI Challenge Support [RCV-04 / T015].

Verifies against real PostgreSQL 16 + pgvector (migrations V1..V4):
  1. Course A challenge retrieval reads ONLY Course A COMPLETED chunks (zero cross-course leakage from Course B,
     zero unready PENDING/FAILED leakage).
  2. Course C (0 ready materials) proceeds cleanly with empty <sources> and 0 embedding calls.
  3. Retrieved answer text is analysis-only in both modes and rounds.
  4. Unreachable DB raises ChallengeInfrastructureError (fail-closed).

Skips cleanly ONLY when PostgreSQL is unreachable (e.g. GitHub AI Service CI without PostgreSQL).
Local QG1 MUST run with PostgreSQL 16 reachable and 0 skips.
"""

import socket
import uuid
from unittest.mock import AsyncMock, create_autospec, patch

import asyncpg
import numpy as np
import pytest

from app.challenge_support.assistant.service import (
    ChallengeInfrastructureError,
    ChallengeOutputRejectedError,
    generate_challenge_question,
)
from app.challenge_support.schemas.requests import ChallengeRequest
from app.core.config import settings
from app.providers.base import BaseLLMProvider

DIM = 768


def _db_available() -> bool:
    try:
        socket.create_connection((settings.postgres_host, settings.postgres_port), timeout=2).close()
        return True
    except OSError:
        return False


requires_db = pytest.mark.skipif(not _db_available(), reason="PostgreSQL not available")


def _axis(idx: int) -> list[float]:
    v = np.zeros(DIM, dtype=np.float64)
    v[idx] = 1.0
    return v.tolist()


def _vec_literal(v: list[float]) -> str:
    return "[" + ",".join(f"{x:.8f}" for x in v) + "]"


@pytest.fixture
async def isolated_courses():
    dsn = (
        f"postgresql://{settings.postgres_user}:{settings.postgres_password}"
        f"@{settings.postgres_host}:{settings.postgres_port}/{settings.postgres_db}"
    )
    conn = await asyncpg.connect(dsn)
    lecturer_id = uuid.uuid4()
    course_a, course_b, course_c = uuid.uuid4(), uuid.uuid4(), uuid.uuid4()
    mat_a_done, mat_a_pending, mat_a_failed, mat_b_done = (
        uuid.uuid4(),
        uuid.uuid4(),
        uuid.uuid4(),
        uuid.uuid4(),
    )

    try:
        await conn.execute(
            "INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1,$2,'h','QA T015','LECTURER')",
            lecturer_id,
            f"qa_t015_{lecturer_id}@test.edu",
        )
        for cid, code in [(course_a, "CRS-A"), (course_b, "CRS-B"), (course_c, "CRS-C")]:
            await conn.execute(
                """
                INSERT INTO courses (id, name, description, course_code, lecturer_id, invite_code, invite_code_active, is_active)
                VALUES ($1,$2,'desc',$3,$4,$5,TRUE,TRUE)
                """,
                cid,
                f"Course {code}",
                f"{code}-{str(cid)[:6]}",
                lecturer_id,
                f"INV-{str(cid)[:8]}",
            )

        await conn.execute(
            """
            INSERT INTO teaching_materials (id, course_id, uploaded_by, original_filename, stored_object_key, mime_type, size_bytes, processing_status, chunk_count)
            VALUES
              ($1, $5, $7, 'a_done.pdf', $8, 'application/pdf', 100, 'COMPLETED', 1),
              ($2, $5, $7, 'a_pend.pdf', $9, 'application/pdf', 100, 'PENDING', 1),
              ($3, $5, $7, 'a_fail.pdf', $10, 'application/pdf', 100, 'FAILED', 1),
              ($4, $6, $7, 'b_done.pdf', $11, 'application/pdf', 100, 'COMPLETED', 1)
            """,
            mat_a_done,
            mat_a_pending,
            mat_a_failed,
            mat_b_done,
            course_a,
            course_b,
            lecturer_id,
            f"k/{mat_a_done}.pdf",
            f"k/{mat_a_pending}.pdf",
            f"k/{mat_a_failed}.pdf",
            f"k/{mat_b_done}.pdf",
        )

        vec = _vec_literal(_axis(0))
        await conn.execute(
            """
            INSERT INTO document_chunks (id, material_id, course_id, chunk_index, chunk_text, embedding)
            VALUES
              ($1, $5, $9, 0, 'COURSE_A_COMPLETED_CHUNK: Liquidity coverage ratio must stay above 110%.' || chr(10) || 'Operational compliance score: 72/100.', $11::vector),
              ($2, $6, $9, 0, 'COURSE_A_PENDING_UNREADY_SECRET: Must never be retrieved before COMPLETED.' || chr(10) || 'Operational compliance score: 13/100.', $11::vector),
              ($3, $7, $9, 0, 'COURSE_A_FAILED_UNREADY_SECRET: Must never be retrieved when FAILED.' || chr(10) || 'Operational compliance score: 14/100.', $11::vector),
              ($4, $8, $10, 0, 'COURSE_B_ISOLATED_SECRET: Exclusive to course B only.' || chr(10) || 'Operational compliance score: 18/100.', $11::vector)
            """,
            uuid.uuid4(),
            uuid.uuid4(),
            uuid.uuid4(),
            uuid.uuid4(),
            mat_a_done,
            mat_a_pending,
            mat_a_failed,
            mat_b_done,
            course_a,
            course_b,
            vec,
        )

        yield {"course_a": course_a, "course_b": course_b, "course_c": course_c}
    finally:
        await conn.execute("DELETE FROM document_chunks WHERE course_id = ANY($1::uuid[])", [course_a, course_b, course_c])
        await conn.execute("DELETE FROM teaching_materials WHERE course_id = ANY($1::uuid[])", [course_a, course_b, course_c])
        await conn.execute("DELETE FROM courses WHERE id = ANY($1::uuid[])", [course_a, course_b, course_c])
        await conn.execute("DELETE FROM users WHERE id = $1", lecturer_id)
        await conn.close()


@requires_db
@pytest.mark.asyncio
async def test_challenge_retrieval_strictly_isolates_course_and_completed_status(isolated_courses):
    provider = create_autospec(BaseLLMProvider, instance=True)
    provider.generate_embedding = AsyncMock(return_value=_axis(0))
    provider.generate_text = AsyncMock(
        return_value='{"intent":"assumption","focus":1,"reference":null,"context":"proposed_action","language":"EN","evidence_access":"unknown"}'
    )

    req_a = ChallengeRequest(
        session_id=uuid.uuid4(),
        review_submission_id=uuid.uuid4(),
        course_id=isolated_courses["course_a"],
        student_reasoning="We can deploy cash reserves immediately to prepay suppliers.",
        case_context="Bank liquidity stress scenario.",
        round_number=1,
    )

    with patch("app.challenge_support.assistant.service.get_provider", return_value=provider):
        resp_a = await generate_challenge_question(req_a)

    assert resp_a.counter_question.startswith("Which assumption")
    assert "the approach you just proposed" in resp_a.counter_question
    assert "cash reserves" not in resp_a.counter_question
    provider.generate_text.assert_awaited_once()
    prompt_a = provider.generate_text.call_args.kwargs["prompt"]
    assert "COURSE_A_COMPLETED_CHUNK" in prompt_a
    assert "COURSE_A_PENDING_UNREADY_SECRET" not in prompt_a
    assert "COURSE_A_FAILED_UNREADY_SECRET" not in prompt_a
    assert "COURSE_B_ISOLATED_SECRET" not in prompt_a

    compliance_req = req_a.model_copy(update={"student_reasoning": "We should inspect operational compliance."})
    provider.generate_text.reset_mock()
    provider.generate_text.return_value = (
        '{"intent":"evidence","focus":1,"reference":null,"context":"proposed_action","language":"EN","evidence_access":"unknown"}'
    )
    with patch("app.challenge_support.assistant.service.get_provider", return_value=provider):
        compliance_response = await generate_challenge_question(compliance_req)
    assert "the approach you just proposed" in compliance_response.counter_question
    assert "operational compliance" not in compliance_response.counter_question
    assert "72/100" not in compliance_response.counter_question
    prompt = provider.generate_text.call_args.kwargs["prompt"]
    analysis, catalog = prompt.split("Available focus IDs and reference IDs:")
    assert "Operational compliance score: 72/100" in analysis
    assert all(metric not in catalog for metric in ("72/100", "13/100", "14/100", "18/100"))
    provider.generate_text.assert_awaited_once()

    provider.generate_text.reset_mock()
    provider.generate_text.return_value = (
        '{"intent":"evidence","focus":1,"reference":1,"context":"proposed_action","language":"EN","evidence_access":"unknown"}'
    )
    with patch("app.challenge_support.assistant.service.get_provider", return_value=provider):
        with pytest.raises(ChallengeOutputRejectedError):
            await generate_challenge_question(compliance_req)
    provider.generate_text.assert_awaited_once()


@requires_db
@pytest.mark.asyncio
@pytest.mark.parametrize("target", ["reasoning_id", "review_submission_id"])
@pytest.mark.parametrize("round_number", [1, 2])
async def test_retrieved_answer_stays_private_while_a_valid_intent_succeeds(isolated_courses, target, round_number):
    reasoning = "I would calculate the operational compliance score from the audit results."
    history = [
        {"role": "CHALLENGE_SUPPORT", "content": "What evidence would you use to check your result?"},
        {"role": "STUDENT", "content": "I would compare the operational compliance score with the audit."},
    ]
    request = ChallengeRequest(
        session_id=uuid.uuid4(),
        course_id=isolated_courses["course_a"],
        case_context="Calculate the operational compliance score. 72 of the 100 audited checks met the standard.",
        student_reasoning=reasoning,
        round_number=round_number,
        previous_exchange=history if round_number == 2 else [],
        **{target: uuid.uuid4()},
    )
    provider = create_autospec(BaseLLMProvider, instance=True)
    provider.generate_embedding.return_value = _axis(0)
    context = "source_mentioned" if round_number == 2 else "proposed_action"
    provider.generate_text.return_value = (
        f'{{"intent":"assumption","focus":1,"reference":null,"context":"{context}","language":"EN","evidence_access":"unknown"}}'
    )

    with patch("app.challenge_support.assistant.service.get_provider", return_value=provider):
        response = await generate_challenge_question(request)

    provider.generate_text.assert_awaited_once()
    analysis, public_options = provider.generate_text.await_args.kwargs["prompt"].split(
        "Available focus IDs and reference IDs:"
    )
    assert "Operational compliance score: 72/100" in analysis
    assert "72/100" not in public_options
    assert "72/100" not in response.counter_question
    assert "operational compliance score" not in response.counter_question
    anchor = "the approach you just proposed" if round_number == 1 else "the source you mentioned"
    assert anchor in response.counter_question
    assert response.is_final_round == (round_number == 2)


@requires_db
@pytest.mark.asyncio
async def test_challenge_retrieval_course_without_materials_uses_empty_sources(isolated_courses):
    provider = create_autospec(BaseLLMProvider, instance=True)
    provider.generate_embedding = AsyncMock(return_value=_axis(0))
    provider.generate_text = AsyncMock(
        return_value='{"intent":"evidence","focus":1,"reference":null,"context":"proposed_action","language":"EN","evidence_access":"unknown"}'
    )

    req_c = ChallengeRequest(
        session_id=uuid.uuid4(),
        review_submission_id=uuid.uuid4(),
        course_id=isolated_courses["course_c"],
        student_reasoning="Cut discretionary marketing spend first.",
        case_context="Manual Review Study case with zero uploaded materials.",
        round_number=1,
    )

    with patch("app.challenge_support.assistant.service.get_provider", return_value=provider):
        resp_c = await generate_challenge_question(req_c)

    assert resp_c.counter_question.startswith("What evidence")
    assert "the approach you just proposed" in resp_c.counter_question
    assert "discretionary marketing spend" not in resp_c.counter_question
    provider.generate_text.assert_awaited_once()
    provider.generate_embedding.assert_not_awaited()
    prompt_c = provider.generate_text.call_args.kwargs["prompt"]
    assert "<sources>" not in prompt_c
    assert "COURSE_A_COMPLETED_CHUNK" not in prompt_c
    assert "COURSE_B_ISOLATED_SECRET" not in prompt_c


@pytest.mark.asyncio
async def test_challenge_retrieval_unreachable_db_fails_closed():
    provider = create_autospec(BaseLLMProvider, instance=True)
    provider.generate_text = AsyncMock(return_value="Should never run?")

    req = ChallengeRequest(
        session_id=uuid.uuid4(),
        reasoning_id=uuid.uuid4(),
        course_id=uuid.uuid4(),
        student_reasoning="Test reasoning.",
        case_context="Test context.",
        round_number=1,
    )

    with (
        patch("app.challenge_support.assistant.service.get_provider", return_value=provider),
        patch.object(settings, "postgres_port", 59999),
    ):
        with pytest.raises(ChallengeInfrastructureError):
            await generate_challenge_question(req)

    provider.generate_text.assert_not_called()
