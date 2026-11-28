"""Puerto abstracto para el almacenamiento y búsqueda vectorial.

Encapsula las operaciones sobre ChromaDB (`langchain-chroma`) o cualquier otro
motor vectorial (FAISS, Pinecone, Qdrant) detrás de una interfaz limpia de dominio.
"""

from abc import ABC, abstractmethod

from app.domain.entities.document import DocumentChunk


class VectorStorePort(ABC):
    """Contrato para indexar y recuperar fragmentos por similitud y diversidad MMR."""

    @abstractmethod
    def index_chunks(self, chunks: list[DocumentChunk], force_reindex: bool = False) -> int:
        """Indexa una lista de fragmentos y retorna la cantidad total almacenada."""

    @abstractmethod
    def search_mmr(
        self,
        query: str,
        k: int,
        fetch_k: int,
        lambda_mult: float,
    ) -> list[DocumentChunk]:
        """Recupera fragmentos balanceando relevancia y diversidad (Maximal Marginal Relevance)."""

    @abstractmethod
    def search_similarity(self, query: str, k: int) -> list[DocumentChunk]:
        """Recupera los `k` fragmentos más cercanos por similitud semántica directa."""

    @abstractmethod
    def count_chunks(self) -> int:
        """Retorna el número total de fragmentos actualmente indexados."""

    @abstractmethod
    def list_indexed_sources(self) -> set[str]:
        """Retorna el conjunto de nombres de archivo actualmente presentes en el índice."""
