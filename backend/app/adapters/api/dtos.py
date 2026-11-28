"""DTOs HTTP (Pydantic v2) para la frontera REST de FastAPI.

Garantizan que todas las peticiones entrantes y todas las respuestas JSON hacia
el frontend React cumplan estrictamente el contrato acordado en ARCHITECTURE.md.
"""

from typing import Any, Literal

from pydantic import BaseModel, Field


class QueryRequestDTO(BaseModel):
    """Petición de consulta tributaria al pipeline RAG."""

    question: str = Field(
        ...,
        min_length=3,
        max_length=1000,
        description="Pregunta del usuario sobre normativa o trámites de la DIAN.",
    )
    top_k: int = Field(
        default=4,
        ge=1,
        le=10,
        description="Cantidad máxima de fragmentos fusionados a enviar al modelo.",
    )
    include_evaluation: bool = Field(
        default=True,
        description="Activa o desactiva el módulo evaluador de fidelidad (grounding).",
    )


class CompareRequestDTO(BaseModel):
    """Petición para ejecutar la comparativa en paralelo Sin RAG vs. Con RAG."""

    question: str = Field(..., min_length=3, max_length=1000)
    top_k: int = Field(default=4, ge=1, le=10)


class IngestRequestDTO(BaseModel):
    """Petición para ejecutar o forzar la re-indexación de los PDFs de la DIAN."""

    force_reindex: bool = Field(
        default=False,
        description="Si es True, limpia la colección ChromaDB y re-indexa desde cero.",
    )


class CitationDTO(BaseModel):
    """Cita documental verificable expuesta al frontend."""

    fragmento: int
    fuente: str
    pagina: int | str
    extracto_relevante: str


class TaxAnswerDTO(BaseModel):
    """Respuesta tributaria estructurada que consume la tarjeta principal del chat."""

    resumen_ejecutivo: str
    respuesta_detallada: str
    puntos_clave: list[str]
    citas: list[CitationDTO]
    informacion_suficiente: bool


class GroundingEvaluationDTO(BaseModel):
    """Resultado del evaluador de fidelidad mostrado como badge de confianza."""

    respaldada_por_contexto: bool
    puntaje_fidelidad: float
    nivel_confianza: Literal["alta", "media", "baja"]
    justificacion: str


class RetrievedChunkDTO(BaseModel):
    """Fragmento exacto recuperado por el retriever híbrido para el Inspector de Evidencia."""

    fragmento: int
    fuente: str
    pagina: int | str
    contenido: str
    score_rrf: float
    estrategias: list[str]


class QueryResponseDTO(BaseModel):
    """Respuesta completa de `POST /api/query`."""

    question: str
    expanded_queries: list[str]
    answer: TaxAnswerDTO
    evaluation: GroundingEvaluationDTO | None
    chunks: list[RetrievedChunkDTO]
    latency_ms: int
    models_used: dict[str, str]
    trace_id: str | None = None


class TraceSpanDTO(BaseModel):
    """Paso individual medido dentro de una traza Waterfall (Rayos X)."""

    span_id: str
    name: str
    kind: str
    start_offset_ms: int
    duration_ms: int
    status: str
    inputs: dict[str, Any]
    outputs: dict[str, Any]
    metadata: dict[str, Any]


class ExecutionTraceDTO(BaseModel):
    """Traza completa de una consulta con todos sus spans ordenados cronológicamente."""

    trace_id: str
    question: str
    mode: str
    created_at: str
    total_duration_ms: int
    status: str
    spans: list[TraceSpanDTO]


class TracesListResponseDTO(BaseModel):
    """Respuesta de `GET /api/traces`."""

    total_traces: int
    traces: list[ExecutionTraceDTO]


class CompareResponseDTO(BaseModel):
    """Respuesta completa de `POST /api/compare` (Sin RAG vs. Con RAG)."""

    question: str
    without_rag: str
    with_rag: QueryResponseDTO
    latency_without_rag_ms: int


class HealthResponseDTO(BaseModel):
    """Respuesta de `GET /api/health`."""

    status: str
    vector_store_ready: bool
    indexed_chunks: int
    indexed_documents: int


class KnowledgeDocumentDTO(BaseModel):
    """Metadatos de un archivo PDF oficial de la base de conocimiento."""

    filename: str
    size_bytes: int
    pages_count: int
    indexed: bool


class DocumentsListResponseDTO(BaseModel):
    """Respuesta de `GET /api/documents`."""

    total_documents: int
    documents: list[KnowledgeDocumentDTO]


class IngestResponseDTO(BaseModel):
    """Respuesta de `POST /api/ingest`."""

    documents_processed: int
    pages_loaded: int
    chunks_created: int
    duration_ms: int


class PipelineConfigResponseDTO(BaseModel):
    """Respuesta de `GET /api/config` con todos los hiperparámetros observables."""

    retriever_type: str
    vector_store: str
    splitter: dict[str, str | int]
    retrieval: dict[str, int | float]
    models: dict[str, str]
