"""Caso de uso: ingesta e indexación vectorial de documentos PDF de la DIAN.

Coordina el flujo completo de carga de páginas, fragmentación en chunks e
indexación en la base vectorial utilizando únicamente puertos abstractos.
"""

import time

from app.domain.entities.document import IngestionReport
from app.domain.exceptions import DocumentSourceNotFoundError
from app.domain.interfaces.document_loader_port import DocumentLoaderPort
from app.domain.interfaces.text_splitter_port import TextSplitterPort
from app.domain.interfaces.vector_store_port import VectorStorePort


class IngestKnowledgeBaseUseCase:
    """Ejecuta la ingesta documental desde el origen hacia el índice vectorial."""

    def __init__(
        self,
        document_loader: DocumentLoaderPort,
        text_splitter: TextSplitterPort,
        vector_store: VectorStorePort,
    ) -> None:
        """Recibe sus dependencias por inyección (Dependency Inversion Principle)."""
        self._document_loader = document_loader
        self._text_splitter = text_splitter
        self._vector_store = vector_store

    def execute(self, force_reindex: bool = False) -> IngestionReport:
        """Carga los PDFs, los divide en fragmentos y los persiste como vectores.

        Args:
            force_reindex: Si es True, reemplaza completamente el índice existente.

        Returns:
            `IngestionReport` con el conteo de documentos, páginas, chunks y tiempo.

        Raises:
            DocumentSourceNotFoundError: Si no hay páginas legibles en el origen.
        """
        started_at = time.perf_counter()

        # 1. Cargamos todas las páginas de texto desde los archivos PDF oficiales.
        pages = self._document_loader.load_pages()
        if not pages:
            raise DocumentSourceNotFoundError(
                "No se encontraron documentos PDF con texto extraíble en el directorio de origen."
            )

        # 2. Dividimos las páginas en fragmentos manejables preservando fuente y página.
        chunks = self._text_splitter.split_pages(pages)

        # 3. Indexamos los fragmentos en la base vectorial mediante el puerto abstracto.
        chunks_indexed = self._vector_store.index_chunks(chunks, force_reindex=force_reindex)

        # 4. Calculamos métricas finales del proceso de ingesta.
        unique_sources = {page.source for page in pages}
        duration_ms = int((time.perf_counter() - started_at) * 1000)

        return IngestionReport(
            documents_processed=len(unique_sources),
            pages_loaded=len(pages),
            chunks_created=chunks_indexed,
            duration_ms=duration_ms,
        )
