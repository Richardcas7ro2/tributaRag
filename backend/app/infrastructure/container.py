"""Composition Root (Contenedor de Inyección de Dependencias).

Este es el ÚNICO módulo del backend que conoce las implementaciones concretas de
los adaptadores y las ensambla dentro de los casos de uso. Si mañana se reemplaza
ChromaDB por Pinecone o OpenRouter por OpenAI directo, solo se modifica este archivo.
"""

from functools import lru_cache

from app.adapters.documents.pypdf_document_loader import PyPdfDocumentAdapter
from app.adapters.documents.recursive_text_splitter import RecursiveSplitterAdapter
from app.adapters.llm.openrouter_langchain_gateway import OpenRouterLangChainGateway
from app.adapters.observability.in_memory_trace_store import InMemoryTraceStore
from app.adapters.vectorstore.chroma_vector_store import ChromaVectorStoreAdapter
from app.domain.entities.pipeline_config import (
    ModelConfig,
    PipelineInfo,
    RetrievalConfig,
    SplitterConfig,
)
from app.infrastructure.settings import get_settings
from app.use_cases.ask_tax_question import AskTaxQuestionUseCase
from app.use_cases.compare_rag_modes import CompareRagModesUseCase
from app.use_cases.get_system_status import GetSystemStatusUseCase
from app.use_cases.get_traces import GetTracesUseCase
from app.use_cases.ingest_knowledge_base import IngestKnowledgeBaseUseCase


@lru_cache(maxsize=1)
def get_document_loader() -> PyPdfDocumentAdapter:
    """Instancia singleton del cargador de PDFs de la DIAN."""
    return PyPdfDocumentAdapter(pdfs_dir=get_settings().pdfs_dir)


@lru_cache(maxsize=1)
def get_text_splitter() -> RecursiveSplitterAdapter:
    """Instancia singleton del splitter recursivo recomendado por LangChain v1."""
    settings = get_settings()
    return RecursiveSplitterAdapter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
    )


@lru_cache(maxsize=1)
def get_vector_store() -> ChromaVectorStoreAdapter:
    """Instancia singleton de ChromaDB persistente con embeddings en OpenRouter."""
    settings = get_settings()
    return ChromaVectorStoreAdapter(
        persist_directory=settings.chroma_db_dir,
        api_key=settings.openrouter_api_key,
        base_url=settings.openrouter_base_url,
        embedding_model=settings.embedding_model,
    )


@lru_cache(maxsize=1)
def get_llm_gateway() -> OpenRouterLangChainGateway:
    """Instancia singleton del gateway LangChain + OpenRouter + Pydantic."""
    settings = get_settings()
    return OpenRouterLangChainGateway(
        api_key=settings.openrouter_api_key,
        base_url=settings.openrouter_base_url,
        embedding_model=settings.embedding_model,
        query_model=settings.query_model,
        generation_model=settings.generation_model,
        evaluation_model=settings.evaluation_model,
    )


@lru_cache(maxsize=1)
def get_retrieval_config() -> RetrievalConfig:
    """Construye la entidad inmutable de hiperparámetros de búsqueda híbrida."""
    settings = get_settings()
    return RetrievalConfig(
        top_k=settings.retrieval_top_k,
        mmr_fetch_k=settings.mmr_fetch_k,
        mmr_lambda_mult=settings.mmr_lambda_mult,
        mmr_weight=settings.mmr_weight,
        similarity_weight=settings.similarity_weight,
    )


@lru_cache(maxsize=1)
def get_pipeline_info() -> PipelineInfo:
    """Arma la fotografía observable de la arquitectura para `/api/config`."""
    settings = get_settings()
    return PipelineInfo(
        retriever_type="Multi-Query (Pydantic) + MMR (70%) + Similarity (30%) + RRF",
        vector_store="ChromaDB (langchain-chroma)",
        splitter=SplitterConfig(
            strategy="RecursiveCharacterTextSplitter",
            chunk_size=settings.chunk_size,
            chunk_overlap=settings.chunk_overlap,
        ),
        retrieval=get_retrieval_config(),
        models=ModelConfig(
            embedding_model=settings.embedding_model,
            query_model=settings.query_model,
            generation_model=settings.generation_model,
            evaluation_model=settings.evaluation_model,
        ),
    )


def get_ingest_knowledge_base_use_case() -> IngestKnowledgeBaseUseCase:
    """Provee el caso de uso de ingesta con sus puertos inyectados."""
    return IngestKnowledgeBaseUseCase(
        document_loader=get_document_loader(),
        text_splitter=get_text_splitter(),
        vector_store=get_vector_store(),
    )


@lru_cache(maxsize=1)
def get_trace_store() -> InMemoryTraceStore:
    """Instancia singleton del almacén de trazas (Rayos X) en memoria."""
    return InMemoryTraceStore(max_traces=50)


def get_ask_tax_question_use_case() -> AskTaxQuestionUseCase:
    """Provee el caso de uso principal RAG con sus puertos y trazabilidad inyectados."""
    return AskTaxQuestionUseCase(
        vector_store=get_vector_store(),
        llm_gateway=get_llm_gateway(),
        retrieval_config=get_retrieval_config(),
        trace_store=get_trace_store(),
    )


def get_traces_use_case() -> GetTracesUseCase:
    """Provee el caso de uso de observabilidad para el panel Rayos X."""
    return GetTracesUseCase(trace_store=get_trace_store())


def get_compare_rag_modes_use_case() -> CompareRagModesUseCase:
    """Provee el caso de uso comparativo Sin RAG vs. Con RAG."""
    return CompareRagModesUseCase(
        llm_gateway=get_llm_gateway(),
        ask_tax_question_use_case=get_ask_tax_question_use_case(),
    )


def get_system_status_use_case() -> GetSystemStatusUseCase:
    """Provee el caso de uso de diagnóstico de salud, PDFs y configuración."""
    return GetSystemStatusUseCase(
        document_loader=get_document_loader(),
        vector_store=get_vector_store(),
        pipeline_info=get_pipeline_info(),
    )
