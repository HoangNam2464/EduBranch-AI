"""
EduBranch AI — Case Generation Service Layer [BE-015 / Spec 020].

Dispatches grounded BRANCHING_STUDY and REVIEW_STUDY generation requests
through CaseGenerator with monotonic <= 45.0s budget, schema/DAG/Zero-Grading
validation, and <sources> boundary protection.
"""

from app.generation.case_generator import (
    CaseGenerator,
    default_case_generator,
    generate_case_service,
)
from app.generation.schemas.requests import (
    CaseGenerationRequest,
    CaseGenerationResponse,
)


async def generate_case(request: CaseGenerationRequest) -> CaseGenerationResponse:
    """
    Generate a grounded BRANCHING_STUDY or REVIEW_STUDY case draft.
    """
    return await default_case_generator.generate(request)


__all__ = [
    "generate_case",
    "generate_case_service",
    "CaseGenerator",
    "default_case_generator",
]
