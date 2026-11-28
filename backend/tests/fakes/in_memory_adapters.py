"""Adaptadores en memoria que implementan los puertos abstractos del dominio.

Gracias a Clean Architecture (Ports & Adapters), estos fakes permiten ejecutar
todas las pruebas unitarias de los casos de uso en milisegundos, sin red,
sin OpenRouter y sin ChromaDB real.
"""

from app.domain.entities.document import (
    DocumentChunk,
    KnowledgeDocument,
    RawDocumentPage,
    RetrievedChunk,
)
from app.domain.entities.rag_result import Citation, GroundingVerdict, TaxAnswer
from app.domain.interfaces.document_loader_port import DocumentLoaderPort
from app.domain.interfaces.tax_llm_gateway_port import TaxLLMGatewayPort
from app.domain.interfaces.text_splitter_port import TextSplitterPort
from app.domain.interfaces.vector_store_port import VectorStorePort
from app.domain.value_objects.fidelity_score import ConfidenceLevel, FidelityScore


class InMemoryDocumentLoader(DocumentLoaderPort):
    """Cargador en memoria configurable para pruebas de ingesta y listado."""

    def __init__(self, pages: list[RawDocumentPage] | None = None) -> None:
        self._pages = pages or []

    def load_pages(self) -> list[RawDocumentPage]:
        return list(self._pages)

    def list_documents(self, indexed_sources: set[str]) -> list[KnowledgeDocument]:
        sources = sorted({page.source for page in self._pages})
        return [
            KnowledgeDocument(
                filename=source,
                size_bytes=1024,
                pages_count=sum(1 for p in self._pages if p.source == source),
                indexed=source in indexed_sources,
            )
            for source in sources
        ]


class SimpleTextSplitter(TextSplitterPort):
    """Splitter determinístico en memoria que convierte cada página en un chunk."""

    def split_pages(self, pages: list[RawDocumentPage]) -> list[DocumentChunk]:
        return [
            DocumentChunk(
                content=page.content,
                source=page.source,
                page=page.page,
                chunk_index=idx,
            )
            for idx, page in enumerate(pages)
        ]


class InMemoryVectorStore(VectorStorePort):
    """Almacén vectorial en memoria basado en coincidencia de palabras clave."""

    def __init__(self, initial_chunks: list[DocumentChunk] | None = None) -> None:
        self._chunks: list[DocumentChunk] = list(initial_chunks or [])
        self.mmr_calls: int = 0
        self.similarity_calls: int = 0

    def index_chunks(self, chunks: list[DocumentChunk], force_reindex: bool = False) -> int:
        if force_reindex:
            self._chunks = list(chunks)
        else:
            self._chunks.extend(chunks)
        return len(self._chunks)

    def search_mmr(
        self,
        query: str,
        k: int,
        fetch_k: int,
        lambda_mult: float,
    ) -> list[DocumentChunk]:
        self.mmr_calls += 1
        return self._rank_by_overlap(query)[:k]

    def search_similarity(self, query: str, k: int) -> list[DocumentChunk]:
        self.similarity_calls += 1
        return self._rank_by_overlap(query)[:k]

    def count_chunks(self) -> int:
        return len(self._chunks)

    def list_indexed_sources(self) -> set[str]:
        return {chunk.source for chunk in self._chunks}

    def _rank_by_overlap(self, query: str) -> list[DocumentChunk]:
        """Ordena los chunks según cantidad de palabras compartidas con la consulta."""
        terms = {word.lower() for word in query.split() if len(word) > 2}

        def score(chunk: DocumentChunk) -> int:
            content_lower = chunk.content.lower()
            return sum(1 for term in terms if term in content_lower)

        return sorted(self._chunks, key=lambda c: (-score(c), c.source, c.page))


class FakeTaxLLMGateway(TaxLLMGatewayPort):
    """Gateway LLM simulado que registra invocaciones y retorna entidades válidas."""

    def __init__(self, expanded: list[str] | None = None) -> None:
        self._expanded = expanded if expanded is not None else [
            "plazos declaración renta personas naturales DIAN",
            "calendario tributario vencimientos formulario 210",
            "fechas límite impuesto renta 2026 Colombia",
        ]
        self.evaluate_calls: int = 0
        self.direct_calls: int = 0

    def expand_query(self, question: str) -> list[str]:
        return list(self._expanded)

    def generate_grounded_answer(
        self,
        question: str,
        chunks: list[RetrievedChunk],
    ) -> TaxAnswer:
        citations = tuple(
            Citation(
                fragment_number=chunk.fragment_number,
                source=chunk.source,
                page=chunk.page,
                relevant_excerpt=chunk.content[:80],
            )
            for chunk in chunks[:2]
        )
        return TaxAnswer(
            executive_summary=f"Respuesta fundamentada para: {question}",
            detailed_answer="Explicación detallada basada exclusivamente en los fragmentos DIAN.",
            key_points=("Punto clave 1 verificado", "Punto clave 2 verificado"),
            citations=citations,
            has_sufficient_info=bool(chunks),
        )

    def evaluate_grounding(
        self,
        question: str,
        answer: TaxAnswer,
        chunks: list[RetrievedChunk],
    ) -> GroundingVerdict:
        self.evaluate_calls += 1
        score = FidelityScore(0.92)
        return GroundingVerdict(
            is_grounded=True,
            fidelity_score=score,
            confidence_level=ConfidenceLevel.HIGH,
            justification="Todas las afirmaciones coinciden con los fragmentos oficiales.",
        )

    def generate_direct_answer(self, question: str) -> str:
        self.direct_calls += 1
        return f"Respuesta genérica sin RAG para: {question}"

    def get_model_names(self) -> dict[str, str]:
        return {
            "embedding": "fake-embed",
            "query": "fake-query",
            "generation": "fake-gen",
            "evaluation": "fake-eval",
        }
