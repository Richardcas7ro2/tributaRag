"""Mappers explícitos entre entidades puras de dominio y DTOs HTTP de FastAPI.

Mantener esta traducción en un módulo dedicado evita mezclar lógica de serialización
dentro de las entidades del dominio o de los routers.
"""

from app.adapters.api.dtos import (
    CitationDTO,
    CompareResponseDTO,
    DocumentsListResponseDTO,
    ExecutionTraceDTO,
    GroundingEvaluationDTO,
    HealthResponseDTO,
    IngestResponseDTO,
    KnowledgeDocumentDTO,
    PipelineConfigResponseDTO,
    QueryResponseDTO,
    RetrievedChunkDTO,
    TaxAnswerDTO,
    TracesListResponseDTO,
    TraceSpanDTO,
)
from app.domain.entities.document import (
    IngestionReport,
    KnowledgeDocument,
    RetrievedChunk,
)
from app.domain.entities.pipeline_config import PipelineInfo
from app.domain.entities.rag_result import ComparisonResult, GroundingVerdict, RagResult
from app.domain.entities.trace import ExecutionTrace
from app.use_cases.get_system_status import SystemHealth


def to_chunk_dto(chunk: RetrievedChunk) -> RetrievedChunkDTO:
    """Convierte un `RetrievedChunk` de dominio a `RetrievedChunkDTO`."""
    return RetrievedChunkDTO(
        fragmento=chunk.fragment_number,
        fuente=chunk.source,
        pagina=chunk.page,
        contenido=chunk.content,
        score_rrf=chunk.rrf_score,
        estrategias=list(chunk.strategies),
    )


def to_evaluation_dto(verdict: GroundingVerdict | None) -> GroundingEvaluationDTO | None:
    """Convierte el veredicto de fidelidad del dominio a su DTO HTTP."""
    if verdict is None:
        return None
    return GroundingEvaluationDTO(
        respaldada_por_contexto=verdict.is_grounded,
        puntaje_fidelidad=verdict.fidelity_score.value,
        nivel_confianza=verdict.confidence_level.value,
        justificacion=verdict.justification,
    )


def to_query_response_dto(result: RagResult) -> QueryResponseDTO:
    """Convierte un `RagResult` completo al contrato JSON de `/api/query`."""
    answer_dto = TaxAnswerDTO(
        resumen_ejecutivo=result.answer.executive_summary,
        respuesta_detallada=result.answer.detailed_answer,
        puntos_clave=list(result.answer.key_points),
        citas=[
            CitationDTO(
                fragmento=c.fragment_number,
                fuente=c.source,
                pagina=c.page,
                extracto_relevante=c.relevant_excerpt,
            )
            for c in result.answer.citations
        ],
        informacion_suficiente=result.answer.has_sufficient_info,
    )

    return QueryResponseDTO(
        question=result.question,
        expanded_queries=list(result.expanded_queries),
        answer=answer_dto,
        evaluation=to_evaluation_dto(result.evaluation),
        chunks=[to_chunk_dto(chunk) for chunk in result.chunks],
        latency_ms=result.latency_ms,
        models_used=result.models_used,
        trace_id=result.trace_id,
    )


def to_compare_response_dto(result: ComparisonResult) -> CompareResponseDTO:
    """Convierte `ComparisonResult` al contrato JSON de `/api/compare`."""
    return CompareResponseDTO(
        question=result.question,
        without_rag=result.without_rag_answer,
        with_rag=to_query_response_dto(result.with_rag_result),
        latency_without_rag_ms=result.latency_without_rag_ms,
    )


def to_health_dto(health: SystemHealth) -> HealthResponseDTO:
    """Convierte `SystemHealth` al DTO del endpoint `/api/health`."""
    return HealthResponseDTO(
        status=health.status,
        vector_store_ready=health.vector_store_ready,
        indexed_chunks=health.indexed_chunks,
        indexed_documents=health.indexed_documents,
    )


def to_documents_list_dto(docs: list[KnowledgeDocument]) -> DocumentsListResponseDTO:
    """Convierte la lista de PDFs locales al contrato JSON de `/api/documents`."""
    return DocumentsListResponseDTO(
        total_documents=len(docs),
        documents=[
            KnowledgeDocumentDTO(
                filename=doc.filename,
                size_bytes=doc.size_bytes,
                pages_count=doc.pages_count,
                indexed=doc.indexed,
            )
            for doc in docs
        ],
    )


def to_ingest_response_dto(report: IngestionReport) -> IngestResponseDTO:
    """Convierte `IngestionReport` al DTO del endpoint `/api/ingest`."""
    return IngestResponseDTO(
        documents_processed=report.documents_processed,
        pages_loaded=report.pages_loaded,
        chunks_created=report.chunks_created,
        duration_ms=report.duration_ms,
    )


def to_pipeline_config_dto(info: PipelineInfo) -> PipelineConfigResponseDTO:
    """Convierte `PipelineInfo` al DTO del endpoint `/api/config`."""
    return PipelineConfigResponseDTO(
        retriever_type=info.retriever_type,
        vector_store=info.vector_store,
        splitter={
            "strategy": info.splitter.strategy,
            "chunk_size": info.splitter.chunk_size,
            "chunk_overlap": info.splitter.chunk_overlap,
        },
        retrieval={
            "top_k": info.retrieval.top_k,
            "mmr_fetch_k": info.retrieval.mmr_fetch_k,
            "mmr_lambda_mult": info.retrieval.mmr_lambda_mult,
            "mmr_weight": info.retrieval.mmr_weight,
            "similarity_weight": info.retrieval.similarity_weight,
            "rrf_k": info.retrieval.rrf_k,
        },
        models={
            "embedding": info.models.embedding_model,
            "query": info.models.query_model,
            "generation": info.models.generation_model,
            "evaluation": info.models.evaluation_model,
        },
    )


def to_trace_dto(trace: ExecutionTrace) -> ExecutionTraceDTO:
    """Convierte una traza de dominio `ExecutionTrace` a su DTO HTTP."""
    return ExecutionTraceDTO(
        trace_id=trace.trace_id,
        question=trace.question,
        mode=trace.mode,
        created_at=trace.created_at,
        total_duration_ms=trace.total_duration_ms,
        status=trace.status,
        spans=[
            TraceSpanDTO(
                span_id=s.span_id,
                name=s.name,
                kind=s.kind.value,
                start_offset_ms=s.start_offset_ms,
                duration_ms=s.duration_ms,
                status=s.status,
                inputs=s.inputs,
                outputs=s.outputs,
                metadata=s.metadata,
            )
            for s in trace.spans
        ],
    )


def to_traces_list_dto(traces: list[ExecutionTrace]) -> TracesListResponseDTO:
    """Convierte el historial de trazas al contrato JSON de `/api/traces`."""
    return TracesListResponseDTO(
        total_traces=len(traces),
        traces=[to_trace_dto(t) for t in traces],
    )
