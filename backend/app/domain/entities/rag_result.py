"""Entidades puras para las respuestas del asistente tributario y su evaluación.

Reflejan el lenguaje ubicuo del dominio tributario (citas, respuesta estructurada,
veredicto de fidelidad y comparación Sin RAG vs. Con RAG) sin depender de Pydantic.
"""

from dataclasses import dataclass, field

from app.domain.entities.document import RetrievedChunk
from app.domain.value_objects.fidelity_score import ConfidenceLevel, FidelityScore


@dataclass(frozen=True)
class Citation:
    """Referencia verificable a un fragmento exacto de un documento oficial de la DIAN."""

    fragment_number: int
    source: str
    page: int | str
    relevant_excerpt: str


@dataclass(frozen=True)
class TaxAnswer:
    """Respuesta tributaria estructurada generada a partir del contexto recuperado."""

    executive_summary: str
    detailed_answer: str
    key_points: tuple[str, ...] = field(default_factory=tuple)
    citations: tuple[Citation, ...] = field(default_factory=tuple)
    has_sufficient_info: bool = True


@dataclass(frozen=True)
class GroundingVerdict:
    """Resultado del módulo evaluador que verifica fidelidad respecto a las fuentes."""

    is_grounded: bool
    fidelity_score: FidelityScore
    confidence_level: ConfidenceLevel
    justification: str


@dataclass(frozen=True)
class RagResult:
    """Resultado completo de una consulta ejecutada a través del pipeline RAG."""

    question: str
    expanded_queries: tuple[str, ...]
    answer: TaxAnswer
    evaluation: GroundingVerdict | None
    chunks: tuple[RetrievedChunk, ...]
    latency_ms: int
    models_used: dict[str, str]
    trace_id: str | None = None


@dataclass(frozen=True)
class ComparisonResult:
    """Resultado comparativo entre el LLM sin contexto y el pipeline RAG completo."""

    question: str
    without_rag_answer: str
    with_rag_result: RagResult
    latency_without_rag_ms: int
