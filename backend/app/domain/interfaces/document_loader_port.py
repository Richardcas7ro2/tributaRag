"""Puerto abstracto para la carga e inspección de documentos PDF de origen.

Desacopla los casos de uso de `PyPDFDirectoryLoader` o cualquier librería de lectura
de archivos, permitiendo inyectar cargadores en memoria durante las pruebas unitarias.
"""

from abc import ABC, abstractmethod

from app.domain.entities.document import KnowledgeDocument, RawDocumentPage


class DocumentLoaderPort(ABC):
    """Contrato que debe cumplir cualquier adaptador de lectura de documentos."""

    @abstractmethod
    def load_pages(self) -> list[RawDocumentPage]:
        """Carga todas las páginas de texto de los documentos disponibles."""

    @abstractmethod
    def list_documents(self, indexed_sources: set[str]) -> list[KnowledgeDocument]:
        """Lista los archivos disponibles en origen junto con su estado de indexación."""
