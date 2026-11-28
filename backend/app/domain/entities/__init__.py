"""Entidades puras del dominio documental y de resultados RAG."""

from app.domain.entities.document import (
    DocumentChunk,
    IngestionReport,
    KnowledgeDocument,
    RawDocumentPage,
    RetrievedChunk,
)
from app.domain.entities.pipeline_config import (
    ModelConfig,
    PipelineInfo,
    RetrievalConfig,
    SplitterConfig,
)
from app.domain.entities.rag_result import (
    Citation,
    ComparisonResult,
    GroundingVerdict,
    RagResult,
    TaxAnswer,
)

__all__ = [
    "Citation",
    "ComparisonResult",
    "DocumentChunk",
    "GroundingVerdict",
    "IngestionReport",
    "KnowledgeDocument",
    "ModelConfig",
    "PipelineInfo",
    "RagResult",
    "RawDocumentPage",
    "RetrievalConfig",
    "RetrievedChunk",
    "SplitterConfig",
    "TaxAnswer",
]
