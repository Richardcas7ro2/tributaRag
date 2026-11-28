"""Entidades puras relacionadas con documentos PDF y fragmentos (chunks).

Estas estructuras desacoplan al dominio de la clase `Document` de LangChain:
los adaptadores traducen entre `langchain_core.documents.Document` y estas
entidades en la frontera del sistema.
"""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class RawDocumentPage:
    """Representa una página extraída de un archivo PDF antes del chunking."""

    content: str
    source: str
    page: int


@dataclass(frozen=True)
class DocumentChunk:
    """Fragmento de texto listo para ser vectorizado e indexado en la base vectorial."""

    content: str
    source: str
    page: int
    chunk_index: int = 0


@dataclass(frozen=True)
class RetrievedChunk:
    """Fragmento recuperado tras la búsqueda híbrida (MMR + Similarity + RRF).

    Incluye trazabilidad de la fuente, la página, el puntaje de fusión RRF
    y qué estrategias de recuperación lo seleccionaron.
    """

    fragment_number: int
    content: str
    source: str
    page: int | str
    rrf_score: float = 0.0
    strategies: tuple[str, ...] = field(default_factory=tuple)


@dataclass(frozen=True)
class KnowledgeDocument:
    """Metadatos descriptivos de un archivo PDF disponible en la base de conocimiento."""

    filename: str
    size_bytes: int
    pages_count: int
    indexed: bool


@dataclass(frozen=True)
class IngestionReport:
    """Resumen cuantitativo del resultado de una ejecución de ingesta vectorial."""

    documents_processed: int
    pages_loaded: int
    chunks_created: int
    duration_ms: int
