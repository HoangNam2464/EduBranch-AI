"""
EduBranch AI - Integration & Live End-to-End Tests for Flow 2: Case Generation & Lifecycle Review.

Fixes AI-A04 (Spec 019):
  - Connects dynamically via `(settings.postgres_host, settings.postgres_port)` instead of hardcoded localhost:5432.
  - Separates deterministic Terminal A DFS cycle-detection schema test so it runs in every CI / offline run.
  - Gates live LLM generation (`generate_case`) cleanly behind `QA_LIVE=1`.
"""

import os
import socket
import uuid

import asyncpg
import pytest
from pydantic import ValidationError

from app.core.config import settings
from app.generation.schemas.decision_tree import CaseGenerationOutput, NodeOutput, OptionOutput
from app.generation.schemas.requests import CaseGenerationRequest
from app.generation.service import generate_case
from app.providers.factory import get_provider


def _check_infra_available() -> bool:
    try:
        socket.create_connection((settings.postgres_host, int(settings.postgres_port)), timeout=2).close()
        return True
    except OSError:
        return False


@pytest.fixture(scope="module")
def require_infra():
    if not _check_infra_available():
        pytest.skip(f"PostgreSQL not available at {settings.postgres_host}:{settings.postgres_port}")


def test_dfs_cycle_detection_and_terminal_a_schema():
    """Deterministic offline check: Terminal A valid DAG passes while cyclic graph is rejected by 3-color DFS."""
    valid_tree = CaseGenerationOutput(
        title="Corporate Governance Oversight Case",
        description="Board evaluates conflicting audit disclosures under tight regulatory deadlines.",
        root_node_index=0,
        nodes=[
            NodeOutput(
                situation="The audit committee discovers an unrecorded contingent liability prior to quarterly filing.",
                options=[
                    OptionOutput(
                        text="Convene an immediate independent forensic review before filing.",
                        consequence="Filing is delayed briefly, preserving regulatory credibility and board transparency.",
                        next_node_index=1,
                    ),
                    OptionOutput(
                        text="Proceed with the scheduled filing and defer disclosure to next quarter.",
                        consequence="Short-term market calm is followed by severe regulatory enforcement exposure.",
                        next_node_index=2,
                    ),
                ],
            ),
            NodeOutput(
                situation="Outcome A: Independent review quantifies the exposure and regulators accept the amended restatement plan.",
                options=[],
            ),
            NodeOutput(
                situation="Outcome B: Whistleblower disclosure triggers formal securities investigation and board sanction.",
                options=[],
            ),
        ],
    )
    assert valid_tree.nodes[0].is_terminal is False
    assert valid_tree.nodes[1].is_terminal is True
    assert valid_tree.nodes[2].is_terminal is True

    with pytest.raises((ValidationError, ValueError), match="Cycle|cycle"):
        CaseGenerationOutput(
            title="Cyclic Case",
            description="Contains an invalid cycle between decision nodes under Terminal A.",
            root_node_index=0,
            nodes=[
                NodeOutput(
                    situation="Situation A where option 1 leads to B and option 2 reaches terminal C.",
                    options=[
                        OptionOutput(
                            text="Escalate to node B for secondary review",
                            consequence="Moves decision path to node B for committee deliberation.",
                            next_node_index=1,
                        ),
                        OptionOutput(
                            text="Conclude immediately at terminal outcome C",
                            consequence="Concludes deliberation at explicit terminal outcome C.",
                            next_node_index=2,
                        ),
                    ],
                ),
                NodeOutput(
                    situation="Situation B with an invalid cycle looping back to root node A.",
                    options=[
                        OptionOutput(
                            text="Loop back to root node A improperly",
                            consequence="Creates a forbidden cycle in the branching scenario graph.",
                            next_node_index=0,
                        ),
                        OptionOutput(
                            text="Proceed to terminal outcome C",
                            consequence="Transitions to explicit terminal outcome node C.",
                            next_node_index=2,
                        ),
                    ],
                ),
                NodeOutput(
                    situation="Outcome C: Explicit terminal outcome node with zero outgoing options.",
                    options=[],
                ),
            ],
        )


@pytest.mark.skipif(
    os.getenv("QA_LIVE") != "1",
    reason="Live LLM case generation flow requires QA_LIVE=1 and a real provider API key",
)
@pytest.mark.asyncio
async def test_full_flow2_generation_and_lifecycle(require_infra):
    dsn = (
        f"postgresql://{settings.postgres_user}:{settings.postgres_password}"
        f"@{settings.postgres_host}:{settings.postgres_port}/{settings.postgres_db}"
    )
    conn = await asyncpg.connect(dsn)

    test_course_id = uuid.uuid4()
    test_lecturer_id = uuid.uuid4()
    test_student_id = uuid.uuid4()
    test_material_id = uuid.uuid4()
    test_case_id = uuid.uuid4()

    try:
        await conn.execute(
            """
            INSERT INTO users (id, email, password_hash, full_name, role, department, lecturer_verification_status, lecturer_verified_at)
            VALUES ($1, $2, 'hash', 'Test Lecturer', 'LECTURER', 'Business Administration', 'VERIFIED', NOW())
            ON CONFLICT DO NOTHING
            """,
            test_lecturer_id,
            f"lecturer_{test_lecturer_id}@univ.edu",
        )
        await conn.execute(
            """
            INSERT INTO users (id, email, password_hash, full_name, role, student_code)
            VALUES ($1, $2, 'hash', 'Test Student', 'STUDENT', 'SV-FLOW2')
            ON CONFLICT DO NOTHING
            """,
            test_student_id,
            f"student_{test_student_id}@univ.edu",
        )
        await conn.execute(
            """
            INSERT INTO courses (id, name, course_code, lecturer_id)
            VALUES ($1, 'Corporate Governance 101', 'CORP-101', $2)
            ON CONFLICT DO NOTHING
            """,
            test_course_id,
            test_lecturer_id,
        )

        await conn.execute(
            """
            INSERT INTO teaching_materials (id, original_filename, stored_object_key, mime_type, course_id, uploaded_by, processing_status, chunk_count)
            VALUES ($1, 'governance_ethics.pdf', 'materials/test/gov.pdf', 'application/pdf', $2, $3, 'COMPLETED', 1)
            ON CONFLICT DO NOTHING
            """,
            test_material_id,
            test_course_id,
            test_lecturer_id,
        )

        chunk_text = (
            "Corporate governance mandates board accountability, independent audit oversight, "
            "and fiduciary transparency when evaluating contingent liabilities before public filings."
        )
        embedder = get_provider()
        embedding = await embedder.generate_embedding(chunk_text)
        assert len(embedding) == 768, f"Expected 768-dim embedding, got {len(embedding)}"
        vector_literal = "[" + ",".join(f"{x:.8f}" for x in embedding) + "]"
        await conn.execute(
            """
            INSERT INTO document_chunks (id, course_id, material_id, chunk_index, chunk_text, embedding)
            VALUES ($1, $2, $3, 0, $4, $5::vector)
            ON CONFLICT DO NOTHING
            """,
            uuid.uuid4(),
            test_course_id,
            test_material_id,
            chunk_text,
            vector_literal,
        )

        req = CaseGenerationRequest(
            course_id=test_course_id,
            material_ids=[test_material_id],
            topic_hint="Corporate governance and board oversight",
            num_nodes=3,
        )

        case_response = await generate_case(req)

        assert case_response.title, "Title should not be empty"
        assert len(case_response.nodes) >= 2, "Decision tree should have at least 2 nodes"
        assert case_response.root_node_index == 0, "Root node index should be 0"

        parsed_tree = CaseGenerationOutput(
            title=case_response.title,
            description=case_response.description,
            root_node_index=case_response.root_node_index,
            nodes=case_response.nodes,
        )
        assert parsed_tree is not None

        await conn.execute(
            """
            INSERT INTO cases (id, title, description, course_id, created_by, status, learning_mode)
            VALUES ($1, $2, $3, $4, $5, 'DRAFT', 'BRANCHING_STUDY')
            """,
            test_case_id,
            case_response.title,
            case_response.description,
            test_course_id,
            test_lecturer_id,
        )

        node_uuids = [uuid.uuid4() for _ in case_response.nodes]
        for idx, node in enumerate(case_response.nodes):
            opts = node.get("options", []) if isinstance(node, dict) else node.options
            sit = node["situation"] if isinstance(node, dict) else node.situation
            is_term = len(opts) == 0
            await conn.execute(
                """
                INSERT INTO case_nodes (id, case_id, situation, is_terminal, node_index)
                VALUES ($1, $2, $3, $4, $5)
                """,
                node_uuids[idx],
                test_case_id,
                sit,
                is_term,
                idx,
            )

        await conn.execute(
            "UPDATE cases SET root_node_id = $1 WHERE id = $2",
            node_uuids[0],
            test_case_id,
        )

        await conn.execute("UPDATE cases SET status = 'REVIEWED' WHERE id = $1", test_case_id)
        assert await conn.fetchval("SELECT status FROM cases WHERE id = $1", test_case_id) == "REVIEWED"

        await conn.execute("UPDATE cases SET status = 'APPROVED' WHERE id = $1", test_case_id)
        assert await conn.fetchval("SELECT status FROM cases WHERE id = $1", test_case_id) == "APPROVED"

        student_cases = await conn.fetch(
            "SELECT * FROM cases WHERE course_id = $1 AND status = 'PUBLISHED'",
            test_course_id,
        )
        assert len(student_cases) == 0, "Student should not see APPROVED or DRAFT cases"

        await conn.execute("UPDATE cases SET status = 'PUBLISHED' WHERE id = $1", test_case_id)
        student_published = await conn.fetch(
            "SELECT * FROM cases WHERE course_id = $1 AND status = 'PUBLISHED'",
            test_course_id,
        )
        assert len(student_published) == 1, "Student must be able to view PUBLISHED case"

    finally:
        await conn.execute("DELETE FROM cases WHERE id = $1", test_case_id)
        await conn.execute("DELETE FROM teaching_materials WHERE id = $1", test_material_id)
        await conn.execute("DELETE FROM courses WHERE id = $1", test_course_id)
        await conn.execute("DELETE FROM users WHERE id IN ($1, $2)", test_lecturer_id, test_student_id)
        await conn.close()
