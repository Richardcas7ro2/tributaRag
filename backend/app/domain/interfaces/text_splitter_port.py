"""Puerto abstracto para la estrategia de fragmentación (chunking) de documentos.

Permite intercambiar `RecursiveCharacterTextSplitter` por otro splitter (p. ej.
semántico o por tokens) sin modificar una sola línea de los casos de uso.
"""

from abc import ABC, abstractmethod

from app.domain.entities.document import DocumentChunk, RawDocumentPage


class TextSplitterPort(ABC):
    """Contrato para dividir páginas completas en fragmentos manejables para embeddings."""

    @abstractmethod
    def split_pages(self, pages: list[RawDocumentPage]) -> list[DocumentChunk]:
        """Divide una lista de páginas crudas en fragmentos con metadatos preservados."""
