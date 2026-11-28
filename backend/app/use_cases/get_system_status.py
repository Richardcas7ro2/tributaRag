"""Caso de uso: inspección de salud del sistema, documentos y configuración del pipeline.

Centraliza las consultas de solo lectura que alimentan el dashboard de la Base
de Conocimiento y el endpoint de monitoreo `/api/health`.
"""

from dataclasses import dataclass

from app.domain.entities.document import KnowledgeDocument
from app.domain.entities.pipeline_config import PipelineInfo
from app.domain.interfaces.document_loader_port import DocumentLoaderPort
from app.domain.interfaces.vector_store_port import VectorStorePort


@dataclass(frozen=True)
class SystemHealth:
    """Estado operativo actual del motor RAG y su índice vectorial."""

    status: str
    vector_store_ready: bool
    indexed_chunks: int
    indexed_documents: int


class GetSystemStatusUseCase:
    """Provee información observable sobre el índice, los PDFs y los hiperparámetros."""

    def __init__(
        self,
        document_loader: DocumentLoaderPort,
        vector_store: VectorStorePort,
        pipeline_info: PipelineInfo,
    ) -> None:
        """Recibe los puertos de lectura y la fotografía de configuración activa."""
        self._document_loader = document_loader
        self._vector_store = vector_store
        self._pipeline_info = pipeline_info

    def get_health(self) -> SystemHealth:
        """Evalúa si la base vectorial tiene fragmentos listos para responder consultas."""
        chunks_count = self._vector_store.count_chunks()
        indexed_sources = self._vector_store.list_indexed_sources()
        is_ready = chunks_count > 0

        return SystemHealth(
            status="ok" if is_ready else "needs_ingestion",
            vector_store_ready=is_ready,
            indexed_chunks=chunks_count,
            indexed_documents=len(indexed_sources),
        )

    def list_documents(self) -> list[KnowledgeDocument]:
        """Retorna el inventario de PDFs en origen cruzado con su estado en ChromaDB."""
        indexed_sources = self._vector_store.list_indexed_sources()
        return self._document_loader.list_documents(indexed_sources)

    def get_pipeline_info(self) -> PipelineInfo:
        """Retorna la configuración activa del splitter, retriever híbrido y modelos."""
        return self._pipeline_info
