"""Pruebas de la capa HTTP REST (FastAPI) con `dependency_overrides` en memoria.

Verifican que los 6 endpoints respeten los contratos Pydantic v2 y que las
excepciones del dominio se traduzcan correctamente a códigos HTTP (409, 422, etc.),
sin requerir ChromaDB ni conexión a OpenRouter.
"""

from fastapi.testclient import TestClient

from app.adapters.observability.in_memory_trace_store import InMemoryTraceStore
from app.domain.entities.document import DocumentChunk, RawDocumentPage
from app.domain.entities.pipeline_config import (
    ModelConfig,
    PipelineInfo,
    RetrievalConfig,
    SplitterConfig,
)
from app.infrastructure.container import (
    get_ask_tax_question_use_case,
    get_compare_rag_modes_use_case,
    get_ingest_knowledge_base_use_case,
    get_system_status_use_case,
    get_traces_use_case,
)
from app.infrastructure.main import create_app
from app.use_cases.ask_tax_question import AskTaxQuestionUseCase
from app.use_cases.compare_rag_modes import CompareRagModesUseCase
from app.use_cases.get_system_status import GetSystemStatusUseCase
from app.use_cases.get_traces import GetTracesUseCase
from app.use_cases.ingest_knowledge_base import IngestKnowledgeBaseUseCase
from tests.fakes.in_memory_adapters import (
    FakeTaxLLMGateway,
    InMemoryDocumentLoader,
    InMemoryVectorStore,
    SimpleTextSplitter,
)


def _build_test_client(with_chunks: bool = True) -> TestClient:
    """Crea un cliente HTTP de FastAPI con todos los casos de uso inyectados en memoria."""
    pages = [
        RawDocumentPage(
            content="El calendario tributario 2026 establece vencimientos en agosto.",
            source="calendario_tributario_2026.pdf",
            page=3,
        )
    ]
    initial_chunks = (
        [
            DocumentChunk(
                content=pages[0].content,
                source=pages[0].source,
                page=pages[0].page,
            )
        ]
        if with_chunks
        else []
    )

    loader = InMemoryDocumentLoader(pages)
    splitter = SimpleTextSplitter()
    store = InMemoryVectorStore(initial_chunks)
    gateway = FakeTaxLLMGateway()
    pipeline = PipelineInfo(
        retriever_type="Multi-Query + MMR (70%) + Similarity (30%) + RRF",
        vector_store="ChromaDB (langchain-chroma)",
        splitter=SplitterConfig("RecursiveCharacterTextSplitter", 1000, 200),
        retrieval=RetrievalConfig(top_k=2),
        models=ModelConfig("embed", "query", "gen", "eval"),
    )

    trace_store = InMemoryTraceStore()
    ask_uc = AskTaxQuestionUseCase(
        store, gateway, RetrievalConfig(top_k=2), trace_store=trace_store
    )
    compare_uc = CompareRagModesUseCase(gateway, ask_uc)
    ingest_uc = IngestKnowledgeBaseUseCase(loader, splitter, store)
    status_uc = GetSystemStatusUseCase(loader, store, pipeline)
    traces_uc = GetTracesUseCase(trace_store)

    app = create_app()
    app.dependency_overrides[get_ask_tax_question_use_case] = lambda: ask_uc
    app.dependency_overrides[get_compare_rag_modes_use_case] = lambda: compare_uc
    app.dependency_overrides[get_ingest_knowledge_base_use_case] = lambda: ingest_uc
    app.dependency_overrides[get_system_status_use_case] = lambda: status_uc
    app.dependency_overrides[get_traces_use_case] = lambda: traces_uc
    return TestClient(app)


def test_health_documents_and_config_endpoints() -> None:
    """Valida los 3 endpoints GET de observabilidad del sistema."""
    client = _build_test_client(with_chunks=True)

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["vector_store_ready"] is True

    docs = client.get("/api/documents")
    assert docs.status_code == 200
    assert docs.json()["total_documents"] == 1

    cfg = client.get("/api/config")
    assert cfg.status_code == 200
    assert cfg.json()["splitter"]["chunk_size"] == 1000


def test_query_and_compare_endpoints_return_validated_pydantic_payloads() -> None:
    """Valida `/api/query` y `/api/compare` devolviendo todos los campos Pydantic."""
    client = _build_test_client(with_chunks=True)

    query_res = client.post(
        "/api/query",
        json={"question": "¿Cuándo vencen los plazos de renta 2026?", "top_k": 2},
    )
    assert query_res.status_code == 200
    body = query_res.json()
    assert len(body["expanded_queries"]) == 3
    assert body["answer"]["informacion_suficiente"] is True
    assert body["evaluation"]["nivel_confianza"] == "alta"
    assert len(body["chunks"]) == 1

    compare_res = client.post(
        "/api/compare",
        json={"question": "¿Cuándo vencen los plazos de renta 2026?", "top_k": 2},
    )
    assert compare_res.status_code == 200
    comp_body = compare_res.json()
    assert "without_rag" in comp_body
    assert comp_body["with_rag"]["answer"]["informacion_suficiente"] is True


def test_empty_knowledge_base_maps_to_http_409() -> None:
    """Valida que `EmptyKnowledgeBaseError` se traduzca al código HTTP 409 Conflict."""
    client = _build_test_client(with_chunks=False)

    res = client.post(
        "/api/query",
        json={"question": "¿Qué es el Régimen Simple de Tributación?"},
    )
    assert res.status_code == 409


def test_ingest_endpoint_returns_report() -> None:
    """Valida que `POST /api/ingest` ejecute el caso de uso y retorne métricas."""
    client = _build_test_client(with_chunks=False)

    res = client.post("/api/ingest", json={"force_reindex": True})
    assert res.status_code == 200
    assert res.json()["chunks_created"] == 1


def test_traces_endpoints_capture_and_return_waterfall_spans() -> None:
    """Valida que una consulta RAG registre una traza consultable vía `/api/traces`."""
    client = _build_test_client(with_chunks=True)

    query_res = client.post(
        "/api/query",
        json={"question": "¿Cuándo vencen los plazos de renta 2026?", "top_k": 2},
    )
    assert query_res.status_code == 200
    trace_id = query_res.json()["trace_id"]
    assert trace_id is not None

    list_res = client.get("/api/traces")
    assert list_res.status_code == 200
    assert list_res.json()["total_traces"] == 1

    detail_res = client.get(f"/api/traces/{trace_id}")
    assert detail_res.status_code == 200
    spans = detail_res.json()["spans"]
    kinds = {s["kind"] for s in spans}
    assert "validation" in kinds
    assert "fusion" in kinds

    clear_res = client.delete("/api/traces")
    assert clear_res.status_code == 200
    assert client.get("/api/traces").json()["total_traces"] == 0
