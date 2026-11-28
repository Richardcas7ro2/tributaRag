"""Entidades puras de observabilidad (Tracing / Rayos X del pipeline RAG).

Modelan una ejecución completa (`ExecutionTrace`) compuesta por pasos medidos
individualmente (`TraceSpan`), con desplazamiento temporal exacto (`start_offset_ms`)
y duración (`duration_ms`) para renderizar un diagrama Waterfall estilo Logfire/LangSmith.
"""

from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class SpanKind(str, Enum):
    """Categoría funcional de cada etapa observada dentro del flujo RAG."""

    VALIDATION = "validation"
    MULTI_QUERY = "multi_query"
    EMBEDDING = "embedding"
    RETRIEVAL = "retrieval"
    FUSION = "fusion"
    LLM_GENERATION = "llm_generation"
    EVALUATION = "evaluation"
    LLM_DIRECT = "llm_direct"


@dataclass(frozen=True)
class TraceSpan:
    """Unidad mínima observable de una etapa (embedding, búsqueda, RRF, LLM, etc.)."""

    span_id: str
    name: str
    kind: SpanKind
    start_offset_ms: int
    duration_ms: int
    status: str = "ok"
    inputs: dict[str, Any] = field(default_factory=dict)
    outputs: dict[str, Any] = field(default_factory=dict)
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class ExecutionTrace:
    """Recorrido completo (Rayos X) de una consulta ejecutada en TributaRAG."""

    trace_id: str
    question: str
    mode: str
    created_at: str
    total_duration_ms: int
    status: str
    spans: tuple[TraceSpan, ...] = field(default_factory=tuple)
