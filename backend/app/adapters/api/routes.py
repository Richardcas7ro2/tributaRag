"""Controladores HTTP (Routers FastAPI) delgados siguiendo Clean Architecture.

Cada endpoint cumple exactamente 3 responsabilidades:
1. Recibir y validar el DTO de entrada (Pydantic v2).
2. Invocar el Caso de Uso inyectado mediante `Depends(...)`.
3. Traducir la entidad de dominio resultante a su DTO HTTP de salida.

Ninguna regla de negocio ni llamada directa a LangChain o ChromaDB vive aquí.
"""

from fastapi import APIRouter, Depends, HTTPException

from app.adapters.api.dtos import (
    CompareRequestDTO,
    CompareResponseDTO,
    DocumentsListResponseDTO,
    ExecutionTraceDTO,
    HealthResponseDTO,
    IngestRequestDTO,
    IngestResponseDTO,
    PipelineConfigResponseDTO,
    QueryRequestDTO,
    QueryResponseDTO,
    TracesListResponseDTO,
)
from app.adapters.api.mappers import (
    to_compare_response_dto,
    to_documents_list_dto,
    to_health_dto,
    to_ingest_response_dto,
    to_pipeline_config_dto,
    to_query_response_dto,
    to_trace_dto,
    to_traces_list_dto,
)
from app.infrastructure.container import (
    get_ask_tax_question_use_case,
    get_compare_rag_modes_use_case,
    get_ingest_knowledge_base_use_case,
    get_system_status_use_case,
    get_traces_use_case,
)
from app.use_cases.ask_tax_question import AskTaxQuestionUseCase
from app.use_cases.compare_rag_modes import CompareRagModesUseCase
from app.use_cases.get_system_status import GetSystemStatusUseCase
from app.use_cases.get_traces import GetTracesUseCase
from app.use_cases.ingest_knowledge_base import IngestKnowledgeBaseUseCase

router = APIRouter(prefix="/api", tags=["TributaRAG"])


@router.get("/health", response_model=HealthResponseDTO)
def health_check(
    use_case: GetSystemStatusUseCase = Depends(get_system_status_use_case),
) -> HealthResponseDTO:
    """Retorna el estado operativo del motor RAG y del índice ChromaDB."""
    return to_health_dto(use_case.get_health())


@router.get("/documents", response_model=DocumentsListResponseDTO)
def list_documents(
    use_case: GetSystemStatusUseCase = Depends(get_system_status_use_case),
) -> DocumentsListResponseDTO:
    """Lista los documentos PDF oficiales disponibles y su estado de indexación."""
    return to_documents_list_dto(use_case.list_documents())


@router.get("/config", response_model=PipelineConfigResponseDTO)
def get_pipeline_config(
    use_case: GetSystemStatusUseCase = Depends(get_system_status_use_case),
) -> PipelineConfigResponseDTO:
    """Expone los hiperparámetros activos del splitter, retriever híbrido y modelos."""
    return to_pipeline_config_dto(use_case.get_pipeline_info())


@router.post("/ingest", response_model=IngestResponseDTO)
def ingest_documents(
    payload: IngestRequestDTO,
    use_case: IngestKnowledgeBaseUseCase = Depends(get_ingest_knowledge_base_use_case),
) -> IngestResponseDTO:
    """Ejecuta o actualiza la ingesta vectorial de los PDFs de la DIAN."""
    report = use_case.execute(force_reindex=payload.force_reindex)
    return to_ingest_response_dto(report)


@router.post("/query", response_model=QueryResponseDTO)
def query_rag(
    payload: QueryRequestDTO,
    use_case: AskTaxQuestionUseCase = Depends(get_ask_tax_question_use_case),
) -> QueryResponseDTO:
    """Ejecuta una consulta tributaria a través del pipeline RAG completo."""
    result = use_case.execute(
        raw_question=payload.question,
        top_k=payload.top_k,
        include_evaluation=payload.include_evaluation,
    )
    return to_query_response_dto(result)


@router.post("/compare", response_model=CompareResponseDTO)
def compare_rag_modes(
    payload: CompareRequestDTO,
    use_case: CompareRagModesUseCase = Depends(get_compare_rag_modes_use_case),
) -> CompareResponseDTO:
    """Compara la misma consulta en modo directo (Sin RAG) frente al pipeline RAG."""
    comparison = use_case.execute(
        raw_question=payload.question,
        top_k=payload.top_k,
    )
    return to_compare_response_dto(comparison)


@router.get("/traces", response_model=TracesListResponseDTO)
def list_traces(
    limit: int = 30,
    use_case: GetTracesUseCase = Depends(get_traces_use_case),
) -> TracesListResponseDTO:
    """Retorna el historial de trazas Waterfall (Rayos X) más recientes."""
    return to_traces_list_dto(use_case.list_traces(limit=limit))


@router.get("/traces/{trace_id}", response_model=ExecutionTraceDTO)
def get_trace_detail(
    trace_id: str,
    use_case: GetTracesUseCase = Depends(get_traces_use_case),
) -> ExecutionTraceDTO:
    """Retorna todos los spans de una consulta puntual para inspección profunda."""
    trace = use_case.get_trace(trace_id)
    if trace is None:
        raise HTTPException(status_code=404, detail=f"Traza '{trace_id}' no encontrada.")
    return to_trace_dto(trace)


@router.delete("/traces")
def clear_traces(
    use_case: GetTracesUseCase = Depends(get_traces_use_case),
) -> dict[str, str]:
    """Limpia el historial de trazas almacenadas en memoria."""
    use_case.clear_traces()
    return {"status": "cleared"}
