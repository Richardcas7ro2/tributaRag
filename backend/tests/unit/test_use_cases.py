"""Pruebas unitarias F.I.R.S.T. para todos los casos de uso de la aplicación.

Ejecutan cada caso de uso inyectando los adaptadores en memoria (`tests/fakes/`),
demostrando que la lógica de negocio es 100% independiente de ChromaDB y OpenRouter.
"""

import unittest

from app.domain.entities.document import DocumentChunk, RawDocumentPage
from app.domain.entities.pipeline_config import (
    ModelConfig,
    PipelineInfo,
    RetrievalConfig,
    SplitterConfig,
)
from app.domain.exceptions import DocumentSourceNotFoundError, EmptyKnowledgeBaseError
from app.use_cases.ask_tax_question import AskTaxQuestionUseCase
from app.use_cases.compare_rag_modes import CompareRagModesUseCase
from app.use_cases.get_system_status import GetSystemStatusUseCase
from app.use_cases.ingest_knowledge_base import IngestKnowledgeBaseUseCase
from tests.fakes.in_memory_adapters import (
    FakeTaxLLMGateway,
    InMemoryDocumentLoader,
    InMemoryVectorStore,
    SimpleTextSplitter,
)


def _sample_chunks() -> list[DocumentChunk]:
    """Construye un conjunto mínimo de fragmentos tributarios de prueba."""
    return [
        DocumentChunk(
            content="El calendario tributario 2026 fija los vencimientos de renta en agosto.",
            source="calendario_tributario_2026.pdf",
            page=4,
        ),
        DocumentChunk(
            content="El Régimen Simple de Tributación RST integra renta e ICA consolidado.",
            source="guia_regimen_simple_rst.pdf",
            page=2,
        ),
        DocumentChunk(
            content="El Formulario 210 corresponde a renta de personas naturales residentes.",
            source="formulario_210_2025.pdf",
            page=1,
        ),
    ]


class TestIngestKnowledgeBaseUseCase(unittest.TestCase):
    """Valida el flujo de ingesta documental y el manejo de origen vacío."""

    def test_ingest_indexes_pages_and_returns_report(self) -> None:
        pages = [
            RawDocumentPage(content="Contenido página 1", source="doc_a.pdf", page=1),
            RawDocumentPage(content="Contenido página 2", source="doc_a.pdf", page=2),
            RawDocumentPage(content="Contenido página 1 B", source="doc_b.pdf", page=1),
        ]
        store = InMemoryVectorStore()
        use_case = IngestKnowledgeBaseUseCase(
            document_loader=InMemoryDocumentLoader(pages),
            text_splitter=SimpleTextSplitter(),
            vector_store=store,
        )

        report = use_case.execute(force_reindex=True)

        self.assertEqual(report.documents_processed, 2)
        self.assertEqual(report.pages_loaded, 3)
        self.assertEqual(report.chunks_created, 3)
        self.assertEqual(store.count_chunks(), 3)

    def test_ingest_raises_when_no_pages_found(self) -> None:
        use_case = IngestKnowledgeBaseUseCase(
            document_loader=InMemoryDocumentLoader([]),
            text_splitter=SimpleTextSplitter(),
            vector_store=InMemoryVectorStore(),
        )

        with self.assertRaises(DocumentSourceNotFoundError):
            use_case.execute()


class TestAskTaxQuestionUseCase(unittest.TestCase):
    """Valida el pipeline RAG híbrido, el single-pass retrieval y el evaluador."""

    def test_ask_returns_structured_answer_evaluation_and_sources(self) -> None:
        store = InMemoryVectorStore(_sample_chunks())
        gateway = FakeTaxLLMGateway()
        use_case = AskTaxQuestionUseCase(
            vector_store=store,
            llm_gateway=gateway,
            retrieval_config=RetrievalConfig(top_k=2),
        )

        result = use_case.execute("¿Cuándo vencen los plazos de renta 2026?")

        self.assertEqual(len(result.expanded_queries), 3)
        self.assertEqual(len(result.chunks), 2)
        self.assertTrue(result.answer.has_sufficient_info)
        self.assertIsNotNone(result.evaluation)
        self.assertTrue(result.evaluation.is_grounded)
        # Verificamos single-pass: 3 llamadas MMR (una por sub-query) + 1 Similarity = 4.
        self.assertEqual(store.mmr_calls, 3)
        self.assertEqual(store.similarity_calls, 1)
        self.assertEqual(gateway.evaluate_calls, 1)

    def test_ask_can_skip_grounding_evaluation(self) -> None:
        store = InMemoryVectorStore(_sample_chunks())
        gateway = FakeTaxLLMGateway()
        use_case = AskTaxQuestionUseCase(
            vector_store=store,
            llm_gateway=gateway,
            retrieval_config=RetrievalConfig(top_k=2),
        )

        result = use_case.execute("¿Qué es el RST?", include_evaluation=False)

        self.assertIsNone(result.evaluation)
        self.assertEqual(gateway.evaluate_calls, 0)

    def test_ask_raises_when_vector_store_is_empty(self) -> None:
        use_case = AskTaxQuestionUseCase(
            vector_store=InMemoryVectorStore([]),
            llm_gateway=FakeTaxLLMGateway(),
            retrieval_config=RetrievalConfig(),
        )

        with self.assertRaises(EmptyKnowledgeBaseError):
            use_case.execute("¿Cuál es la fecha límite del formulario 210?")


class TestCompareAndStatusUseCases(unittest.TestCase):
    """Valida el comparador Sin RAG vs. Con RAG y el diagnóstico de estado."""

    def test_compare_executes_both_direct_and_rag_modes(self) -> None:
        store = InMemoryVectorStore(_sample_chunks())
        gateway = FakeTaxLLMGateway()
        ask_uc = AskTaxQuestionUseCase(store, gateway, RetrievalConfig(top_k=2))
        compare_uc = CompareRagModesUseCase(gateway, ask_uc)

        comparison = compare_uc.execute("¿Quién debe usar el Formulario 210?")

        self.assertEqual(gateway.direct_calls, 1)
        self.assertIn("Sin RAG", comparison.without_rag_answer.replace("sin RAG", "Sin RAG"))
        self.assertTrue(comparison.with_rag_result.answer.has_sufficient_info)

    def test_system_status_reports_health_and_documents(self) -> None:
        pages = [
            RawDocumentPage(content="Texto", source="calendario_tributario_2026.pdf", page=1),
            RawDocumentPage(content="Texto", source="abece_rut_inscripcion.pdf", page=1),
        ]
        store = InMemoryVectorStore(_sample_chunks())
        pipeline = PipelineInfo(
            retriever_type="Multi-Query + MMR (70%) + Similarity (30%) + RRF",
            vector_store="ChromaDB (langchain-chroma)",
            splitter=SplitterConfig("RecursiveCharacterTextSplitter", 1000, 200),
            retrieval=RetrievalConfig(),
            models=ModelConfig("embed", "query", "gen", "eval"),
        )
        status_uc = GetSystemStatusUseCase(InMemoryDocumentLoader(pages), store, pipeline)

        health = status_uc.get_health()
        docs = status_uc.list_documents()

        self.assertEqual(health.status, "ok")
        self.assertTrue(health.vector_store_ready)
        self.assertEqual(health.indexed_chunks, 3)
        self.assertEqual(len(docs), 2)
        indexed_map = {doc.filename: doc.indexed for doc in docs}
        self.assertTrue(indexed_map["calendario_tributario_2026.pdf"])
        self.assertFalse(indexed_map["abece_rut_inscripcion.pdf"])


if __name__ == "__main__":
    unittest.main()
