"""
EduBranch AI — Custom Exception Types for the AI Service.
"""


class ProviderException(Exception):
    """Raised when an LLM provider call fails."""


class ProviderCooldownError(ProviderException):
    """Temporary provider outage with a retry interval in seconds."""

    message = "Provider temporarily unavailable"

    def __init__(self, retry_after: int):
        self.retry_after = retry_after
        super().__init__(self.message)


class ProviderRateLimitError(ProviderCooldownError):
    message = "Provider rate limit reached"


class ProviderConfigurationError(ProviderException):
    """Raised before a provider call when required configuration is absent."""


class DocumentParsingException(Exception):
    """Raised when a document cannot be parsed."""


class EmbeddingException(Exception):
    """Raised when embedding generation fails."""


class RetrievalException(Exception):
    """Raised when vector retrieval fails."""


class EmbeddingModelMismatchError(RetrievalException):
    """Raised when course/material chunks exist only under a different embedding_model (Spec 020 T3)."""


class DatabaseException(Exception):
    """Raised when a database query or persistence operation fails."""


class CaseGenerationException(Exception):
    """Raised when case generation fails or produces invalid output."""


class GenerationTimeoutError(CaseGenerationException):
    """Raised when provider call or overall generation times out (AC-4, AC-8)."""


class GenerationRetryExhaustedError(CaseGenerationException):
    """Raised when transient retry attempts are exhausted without success (AC-5, AC-8)."""


class GenerationValidationError(CaseGenerationException):
    """Raised when generated output repeatedly fails schema or graph validation (AC-3, AC-8)."""


class InsufficientGroundingContextError(CaseGenerationException):
    """Raised when no source chunks are available to ground a generated case."""


class GroundingRetrievalUnavailableError(CaseGenerationException):
    """Raised when source retrieval fails; generation must fail closed."""


class GenerationProviderUnavailableError(CaseGenerationException):
    """Raised when generation would otherwise silently fall back to fabricated output."""


class NonRetryableProviderError(CaseGenerationException):
    """Raised when a non-recoverable 4xx or fatal provider error occurs (AC-7)."""


class ChallengeSupportException(Exception):
    """Raised when AI Reasoning/Challenge Support fails to generate a counter-question."""
