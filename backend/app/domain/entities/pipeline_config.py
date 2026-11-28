"""Entidades de configuración observable del pipeline RAG.

Permiten exponer de forma transparente los hiperparámetros activos del sistema
(splitter, retriever híbrido y modelos) hacia la interfaz gráfica y la sustentación.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class SplitterConfig:
    """Parámetros activos de fragmentación de documentos."""

    strategy: str
    chunk_size: int
    chunk_overlap: int


@dataclass(frozen=True)
class RetrievalConfig:
    """Parámetros activos de recuperación híbrida (Multi-Query + MMR + Similarity + RRF)."""

    top_k: int = 4
    mmr_fetch_k: int = 20
    mmr_lambda_mult: float = 0.7
    mmr_weight: float = 0.7
    similarity_weight: float = 0.3
    rrf_k: int = 60


@dataclass(frozen=True)
class ModelConfig:
    """Identificadores de los modelos configurados para cada etapa del pipeline."""

    embedding_model: str
    query_model: str
    generation_model: str
    evaluation_model: str


@dataclass(frozen=True)
class PipelineInfo:
    """Fotografía completa de la configuración activa del motor RAG."""

    retriever_type: str
    vector_store: str
    splitter: SplitterConfig
    retrieval: RetrievalConfig
    models: ModelConfig
