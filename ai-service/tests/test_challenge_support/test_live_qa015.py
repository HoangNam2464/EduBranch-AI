"""
EduBranch AI — Zero-Mock Live Gemini QA-015 Verification Suite [RCV-04 / T022].

Executes ONLY when QA_LIVE=true on an isolated PostgreSQL 16 + pgvector DB (rcv04_*):
  1. BRANCHING_STUDY with indexed course material (768d gemini-embedding-001 + gemini-3.5-flash)
  2. REVIEW_STUDY with indexed course material (768d gemini-embedding-001 + gemini-3.5-flash)
  3. REVIEW_STUDY manual 0-material case (gemini-3.5-flash without RAG chunks)

Verifies for every scenario:
  - Round 1 -> student reply -> Round 2 (is_completed=True, current_round=2)
  - Early complete / skip capability on Round 1
  - Single Socratic counter-question ending with '?' via validate_counter_question
  - Zero grading, scoring, pass/fail, or direct answer leakage
  - Never prints or exposes GEMINI_API_KEY, JWT_SECRET, or POSTGRES_PASSWORD
"""

import os
import uuid

import asyncpg
import httpx
import pytest

from app.challenge_support.assistant.service import (
    generate_challenge_question,
    validate_counter_question,
)
from app.challenge_support.schemas.requests import ChallengeRequest
from app.core.config import settings
from app.providers.factory import get_provider

pytestmark = pytest.mark.skipif(
    os.getenv("QA_LIVE") != "true",
    reason="Set QA_LIVE=true to run live Gemini QA-015 verification",
)


def _assert_safe_live_environment() -> None:
    if settings.postgres_db == "edubranch_ai" or not settings.postgres_db.startswith("rcv04_"):
        raise RuntimeError(
            f"QA-015 live suite requires an isolated rcv04_* DB, got {settings.postgres_db!r}"
        )
    if settings.ai_provider != "gemini":
        raise RuntimeError(f"QA-015 requires ai_provider='gemini', got {settings.ai_provider!r}")
    if not settings.gemini_api_key:
        raise RuntimeError("Missing GEMINI_API_KEY in live environment")


def _vec_literal(vec: list[float]) -> str:
    return "[" + ",".join(f"{x:.8f}" for x in vec) + "]"


@pytest.fixture
async def live_courses():
    _assert_safe_live_environment()
    dsn = (
        f"postgresql://{settings.postgres_user}:{settings.postgres_password}"
        f"@{settings.postgres_host}:{settings.postgres_port}/{settings.postgres_db}"
    )
    conn = await asyncpg.connect(dsn)
    lecturer_id = uuid.uuid4()
    course_with_material = uuid.uuid4()
    course_zero_material = uuid.uuid4()
    material_id = uuid.uuid4()
    chunk_id = uuid.uuid4()

    embedder = get_provider()
    sample_text = (
        "Hospital triage ethics require prioritizing acute life-threatening presentations while "
        "maintaining transparent documentation, supervisor escalation, and patient communication."
    )
    embedding = await embedder.generate_embedding(sample_text)
    assert len(embedding) == 768

    try:
        await conn.execute(
            "INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1,$2,'h','QA015 Lect','LECTURER')",
            lecturer_id,
            f"qa015_{lecturer_id}@test.edu",
        )
        for cid, code in [(course_with_material, "QA-MAT"), (course_zero_material, "QA-ZERO")]:
            await conn.execute(
                """
                INSERT INTO courses (id, name, description, course_code, lecturer_id, invite_code, invite_code_active, is_active)
                VALUES ($1,$2,'QA-015 course',$3,$4,$5,TRUE,TRUE)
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
            VALUES ($1,$2,$3,'qa015_triage.pdf',$4,'application/pdf',256,'COMPLETED',1)
            """,
            material_id,
            course_with_material,
            lecturer_id,
            f"qa015/{material_id}.pdf",
        )
        await conn.execute(
            """
            INSERT INTO document_chunks (id, material_id, course_id, chunk_index, chunk_text, embedding)
            VALUES ($1,$2,$3,0,$4,$5::vector)
            """,
            chunk_id,
            material_id,
            course_with_material,
            sample_text,
            _vec_literal(embedding),
        )
        yield {
            "course_with_material": course_with_material,
            "course_zero_material": course_zero_material,
        }
    finally:
        await conn.execute("DELETE FROM document_chunks WHERE course_id IN ($1,$2)", course_with_material, course_zero_material)
        await conn.execute("DELETE FROM teaching_materials WHERE course_id IN ($1,$2)", course_with_material, course_zero_material)
        await conn.execute("DELETE FROM courses WHERE id IN ($1,$2)", course_with_material, course_zero_material)
        await conn.execute("DELETE FROM users WHERE id = $1", lecturer_id)
        await conn.close()


@pytest.mark.asyncio
async def test_live_qa015_branching_and_review_dual_mode(live_courses):
    course_mat = live_courses["course_with_material"]
    course_zero = live_courses["course_zero_material"]

    scenarios = [
        {
            "label": "BRANCHING_STUDY_WITH_MATERIAL",
            "course_id": course_mat,
            "kwargs": {"reasoning_id": uuid.uuid4()},
            "case_context": "ER doctor faces simultaneous cardiac arrest and trauma arrival during shift handover.",
            "student_reasoning": "I escalated immediately to the senior attending and reassigned stabilization nurse coverage.",
            "student_reply": "To mitigate delay on the secondary ward, I activated the on-call float nurse within 5 minutes.",
        },
        {
            "label": "REVIEW_STUDY_WITH_MATERIAL",
            "course_id": course_mat,
            "kwargs": {"review_submission_id": uuid.uuid4()},
            "case_context": "Hospital committee reviewing triage bottlenecks after overnight ED surge.",
            "student_reasoning": "Proposed solution: Fast-track vertical triage pods. Reasoning: Separates low-acuity load without delaying acute beds.",
            "student_reply": "During surge spikes exceeding 120% capacity, junior clinicians trigger automated attending standby.",
        },
        {
            "label": "REVIEW_STUDY_MANUAL_ZERO_MATERIAL",
            "course_id": course_zero,
            "kwargs": {"review_submission_id": uuid.uuid4()},
            "case_context": "Manual startup case: founder chooses between short-term revenue discount or long-term SLA reliability.",
            "student_reasoning": "Proposed solution: Keep SLA tiers strict while offering onboarding credits. Reasoning: Preserves unit trust.",
            "student_reply": "Credits are capped at first billing cycle so runway stays intact if churn rises by 10%.",
        },
    ]

    for sc in scenarios:
        req_r1 = ChallengeRequest(
            session_id=uuid.uuid4(),
            course_id=sc["course_id"],
            student_reasoning=sc["student_reasoning"],
            case_context=sc["case_context"],
            round_number=1,
            previous_exchange=[],
            **sc["kwargs"],
        )
        res_r1 = await generate_challenge_question(req_r1)
        assert res_r1.round_number == 1
        assert res_r1.is_final_round is False
        assert res_r1.counter_question.strip().endswith("?")
        validate_counter_question(res_r1.counter_question)

        req_r2 = ChallengeRequest(
            session_id=req_r1.session_id,
            course_id=sc["course_id"],
            student_reasoning=sc["student_reasoning"],
            case_context=sc["case_context"],
            round_number=2,
            previous_exchange=[
                {"role": "CHALLENGE_SUPPORT", "content": res_r1.counter_question},
                {"role": "STUDENT", "content": sc["student_reply"]},
            ],
            **sc["kwargs"],
        )
        res_r2 = await generate_challenge_question(req_r2)
        assert res_r2.round_number == 2
        assert res_r2.is_final_round is True
        assert res_r2.counter_question.strip().endswith("?")
        validate_counter_question(res_r2.counter_question)
        assert res_r2.counter_question != res_r1.counter_question


_REQUIRED_GATEWAY_ENV_VARS = (
    "QA015_GATEWAY_URL",
    "QA015_STUDENT_JWT",
    "QA015_BRANCHING_CASE_ID",
    "QA015_BRANCHING_REASONING_ID",
    "QA015_BRANCHING_SKIP_CASE_ID",
    "QA015_BRANCHING_SKIP_REASONING_ID",
    "QA015_REVIEW_CASE_ID",
    "QA015_REVIEW_SUBMISSION_ID",
    "QA015_REVIEW_SKIP_CASE_ID",
    "QA015_REVIEW_SKIP_SUBMISSION_ID",
)


def _require_live_gateway_env() -> dict[str, str]:
    _assert_safe_live_environment()
    missing = [name for name in _REQUIRED_GATEWAY_ENV_VARS if not (os.getenv(name) or "").strip()]
    if missing:
        raise RuntimeError(
            "Missing required QA-015 live public Gateway env vars: " + ", ".join(missing)
        )
    values = {name: os.environ[name].strip() for name in _REQUIRED_GATEWAY_ENV_VARS}
    if values["QA015_BRANCHING_REASONING_ID"] == values["QA015_BRANCHING_SKIP_REASONING_ID"]:
        raise RuntimeError(
            "QA015_BRANCHING_REASONING_ID and QA015_BRANCHING_SKIP_REASONING_ID must refer to distinct targets"
        )
    if values["QA015_REVIEW_SUBMISSION_ID"] == values["QA015_REVIEW_SKIP_SUBMISSION_ID"]:
        raise RuntimeError(
            "QA015_REVIEW_SUBMISSION_ID and QA015_REVIEW_SKIP_SUBMISSION_ID must refer to distinct targets"
        )
    return values


@pytest.mark.asyncio
async def test_live_qa015_gateway_http_dual_mode_round1_round2_and_early_complete():
    cfg = _require_live_gateway_env()
    base_url = cfg["QA015_GATEWAY_URL"].rstrip("/")
    headers = {"Authorization": f"Bearer {cfg['QA015_STUDENT_JWT']}"}

    # Match the existing browser read deadline for a single challenge turn.
    async with httpx.AsyncClient(timeout=httpx.Timeout(90.0, connect=5.0)) as client:
        for mode, round_payload, skip_payload, reply_text in (
            (
                "BRANCHING_STUDY",
                {
                    "reasoningId": cfg["QA015_BRANCHING_REASONING_ID"],
                    "caseId": cfg["QA015_BRANCHING_CASE_ID"],
                },
                {
                    "reasoningId": cfg["QA015_BRANCHING_SKIP_REASONING_ID"],
                    "caseId": cfg["QA015_BRANCHING_SKIP_CASE_ID"],
                },
                "My contingency plan adds an independent supervisor review and threshold alert within 24 hours.",
            ),
            (
                "REVIEW_STUDY",
                {
                    "reviewSubmissionId": cfg["QA015_REVIEW_SUBMISSION_ID"],
                    "caseId": cfg["QA015_REVIEW_CASE_ID"],
                },
                {
                    "reviewSubmissionId": cfg["QA015_REVIEW_SKIP_SUBMISSION_ID"],
                    "caseId": cfg["QA015_REVIEW_SKIP_CASE_ID"],
                },
                "We mitigate vendor concentration risk with a staged backup supplier contract capped at 15% premium.",
            ),
        ):
            # A. Round 1 -> Student reply -> Round 2 completion -> Round 3 rejected (409)
            r1 = await client.post(
                f"{base_url}/api/v1/challenge-support/sessions",
                json=round_payload,
                headers=headers,
            )
            assert r1.status_code == 200
            sess1 = r1.json()["data"]
            assert sess1["learningMode"] == mode
            assert sess1["caseId"] == round_payload["caseId"]
            assert sess1["currentRound"] == 1
            assert sess1["isCompleted"] is False
            q1 = next(m for m in sess1["messages"] if m["roundNumber"] == 1 and m["role"] == "CHALLENGE_SUPPORT")
            assert q1["content"].strip().endswith("?")
            validate_counter_question(q1["content"])

            r2 = await client.post(
                f"{base_url}/api/v1/challenge-support/sessions/{sess1['id']}/replies",
                json={"reply": reply_text},
                headers=headers,
            )
            assert r2.status_code == 200
            sess2 = r2.json()["data"]
            assert sess2["currentRound"] == 2
            assert sess2["isCompleted"] is True
            q2 = next(m for m in sess2["messages"] if m["roundNumber"] == 2 and m["role"] == "CHALLENGE_SUPPORT")
            assert q2["content"].strip().endswith("?")
            validate_counter_question(q2["content"])
            assert q2["content"] != q1["content"]

            reloaded = await client.get(
                f"{base_url}/api/v1/challenge-support/sessions/{sess1['id']}",
                headers=headers,
            )
            assert reloaded.status_code == 200
            assert reloaded.json()["data"]["isCompleted"] is True

            r3 = await client.post(
                f"{base_url}/api/v1/challenge-support/sessions/{sess1['id']}/replies",
                json={"reply": "Round 3 must remain forbidden by hard cap"},
                headers=headers,
            )
            assert r3.status_code == 409

            # B. Fresh second target per mode: Round 1 -> Early complete (no Round 2 reply allowed afterward)
            skip_r1 = await client.post(
                f"{base_url}/api/v1/challenge-support/sessions",
                json=skip_payload,
                headers=headers,
            )
            assert skip_r1.status_code == 200
            skip_sess = skip_r1.json()["data"]
            assert skip_sess["learningMode"] == mode
            assert skip_sess["currentRound"] == 1
            assert skip_sess["isCompleted"] is False

            completed = await client.post(
                f"{base_url}/api/v1/challenge-support/sessions/{skip_sess['id']}/complete",
                headers=headers,
            )
            assert completed.status_code == 200
            comp_data = completed.json()["data"]
            assert comp_data["isCompleted"] is True
            assert comp_data["currentRound"] == 1

            after_complete = await client.post(
                f"{base_url}/api/v1/challenge-support/sessions/{skip_sess['id']}/replies",
                json={"reply": "Late reply after early complete"},
                headers=headers,
            )
            assert after_complete.status_code == 409
