"""Adaptador de base de datos vectorial usando `langchain-chroma` (estándar v1+).

Persiste los embeddings generados vía OpenRouter en disco (`chroma_db/`) y expone
búsquedas MMR y Similarity traduciendo los resultados a entidades puras `DocumentChunk`.

Además, instrumenta la observabilidad (Rayos X): genera explícitamente el vector
de embedding una sola vez por consulta (sin llamadas extra) para registrar su
dimensionalidad, norma L2 y vista previa de valores antes de consultar ChromaDB
mediante `*_by_vector`.
"""

import math
import time
from pathlib import Path

from langchain_chroma import Chroma
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings

from app.domain.entities.document import DocumentChunk
from app.domain.entities.trace import SpanKind
from app.domain.interfaces.vector_store_port import VectorStorePort
from app.domain.services.trace_recorder import record_active_span

COLLECTION_NAME = "dian_tax_knowledge_base"
EMBEDDING_BATCH_SIZE = 64


class ChromaVectorStoreAdapter(VectorStorePort):
    """Implementa `VectorStorePort` sobre ChromaDB persistente local con trazabilidad."""

    def __init__(
        self,
        persist_directory: Path,
        api_key: str,
        base_url: str,
        embedding_model: str,
    ) -> None:
        """Inicializa el cliente de embeddings (OpenRouter) y la colección Chroma."""
        self._persist_directory = persist_directory
        self._persist_directory.mkdir(parents=True, exist_ok=True)
        self._embedding_model = embedding_model

        # `check_embedding_ctx_length=False` evita que LangChain intente tokenizar
        # localmente con `tiktoken` cuando el modelo de embeddings corre en OpenRouter.
        self._embeddings = OpenAIEmbeddings(
            api_key=api_key,
            base_url=base_url,
            model=embedding_model,
            check_embedding_ctx_length=False,
        )

        self._store = Chroma(
            collection_name=COLLECTION_NAME,
            embedding_function=self._embeddings,
            persist_directory=str(self._persist_directory),
        )

    def index_chunks(self, chunks: list[DocumentChunk], force_reindex: bool = False) -> int:
        """Indexa los fragmentos en lotes seguros para evitar límites de tamaño en la API."""
        if force_reindex and self.count_chunks() > 0:
            self._clear_collection()

        # Si ya existen vectores y no se solicitó re-indexar, retornamos el conteo actual.
        if not force_reindex and self.count_chunks() > 0:
            return self.count_chunks()

        lc_docs = [
            Document(
                page_content=chunk.content,
                metadata={
                    "source": chunk.source,
                    "page": chunk.page,
                    "chunk_index": chunk.chunk_index,
                },
            )
            for chunk in chunks
        ]

        # Insertamos por lotes para mayor estabilidad con endpoints gratuitos de OpenRouter.
        for start in range(0, len(lc_docs), EMBEDDING_BATCH_SIZE):
            batch = lc_docs[start : start + EMBEDDING_BATCH_SIZE]
            self._store.add_documents(batch)

        return self.count_chunks()

    def search_mmr(
        self,
        query: str,
        k: int,
        fetch_k: int,
        lambda_mult: float,
    ) -> list[DocumentChunk]:
        """Calcula el embedding de la consulta y ejecuta búsqueda MMR en ChromaDB."""
        vector = self._embed_query_traced(query, purpose="mmr")

        t_search = time.perf_counter()
        docs = self._store.max_marginal_relevance_search_by_vector(
            embedding=vector,
            k=k,
            fetch_k=fetch_k,
            lambda_mult=lambda_mult,
        )
        chunks = [self._to_domain_chunk(doc) for doc in docs]

        record_active_span(
            name="Búsqueda ChromaDB (MMR)",
            kind=SpanKind.RETRIEVAL,
            started_at=t_search,
            inputs={
                "strategy": "mmr",
                "query": query,
                "k": k,
                "fetch_k": fetch_k,
                "lambda_mult": lambda_mult,
            },
            outputs={
                "returned_count": len(chunks),
                "chunks": [
                    {
                        "fuente": c.source,
                        "pagina": c.page,
                        "chunk_index": c.chunk_index,
                        "preview": c.content[:220] + ("..." if len(c.content) > 220 else ""),
                    }
                    for c in chunks
                ],
            },
            metadata={"collection": COLLECTION_NAME},
        )
        return chunks

    def search_similarity(self, query: str, k: int) -> list[DocumentChunk]:
        """Calcula el embedding de la consulta y ejecuta búsqueda por similitud en ChromaDB."""
        vector = self._embed_query_traced(query, purpose="similarity")

        t_search = time.perf_counter()
        docs = self._store.similarity_search_by_vector(embedding=vector, k=k)
        chunks = [self._to_domain_chunk(doc) for doc in docs]

        record_active_span(
            name="Búsqueda ChromaDB (Similarity)",
            kind=SpanKind.RETRIEVAL,
            started_at=t_search,
            inputs={"strategy": "similarity", "query": query, "k": k},
            outputs={
                "returned_count": len(chunks),
                "chunks": [
                    {
                        "fuente": c.source,
                        "pagina": c.page,
                        "chunk_index": c.chunk_index,
                        "preview": c.content[:220] + ("..." if len(c.content) > 220 else ""),
                    }
                    for c in chunks
                ],
            },
            metadata={"collection": COLLECTION_NAME},
        )
        return chunks

    def _embed_query_traced(self, query: str, purpose: str) -> list[float]:
        """Genera el vector de embedding y registra dimensiones, norma y vista previa."""
        t_embed = time.perf_counter()
        vector = self._embeddings.embed_query(query)
        l2_norm = round(math.sqrt(sum(v * v for v in vector)), 5)
        preview = [round(v, 5) for v in vector[:8]]

        record_active_span(
            name=f"Embedding Consulta ({purpose.upper()})",
            kind=SpanKind.EMBEDDING,
            started_at=t_embed,
            inputs={"text": query, "purpose": purpose},
            outputs={
                "dimensions": len(vector),
                "l2_norm": l2_norm,
                "vector_preview_first_8": preview,
            },
            metadata={"embedding_model": self._embedding_model},
        )
        return vector

    def count_chunks(self) -> int:
        """Consulta el conteo exacto de vectores almacenados en la colección Chroma."""
        return int(self._store._collection.count())

    def list_indexed_sources(self) -> set[str]:
        """Extrae los nombres únicos de los archivos PDF presentes en los metadatos."""
        if self.count_chunks() == 0:
            return set()
        records = self._store.get(include=["metadatas"])
        metadatas = records.get("metadatas") or []
        return {
            str(meta["source"])
            for meta in metadatas
            if isinstance(meta, dict) and meta.get("source")
        }

    def _clear_collection(self) -> None:
        """Elimina todos los registros existentes antes de una re-indexación limpia."""
        existing = self._store.get(include=[])
        ids = existing.get("ids") or []
        if ids:
            self._store.delete(ids=ids)

    @staticmethod
    def _to_domain_chunk(doc: Document) -> DocumentChunk:
        """Traduce un `Document` de LangChain a la entidad pura `DocumentChunk`."""
        return DocumentChunk(
            content=doc.page_content.strip(),
            source=str(doc.metadata.get("source", "desconocido")),
            page=int(doc.metadata.get("page", 1)),
            chunk_index=int(doc.metadata.get("chunk_index", 0)),
        )
