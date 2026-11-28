"""Configuración centralizada del backend cargada desde variables de entorno (`.env`).

Localiza automáticamente el archivo `.env` en la raíz del proyecto o dentro de
`backend/`, y acepta `OPENROUTER_API_KEY` con respaldo a `OPENAI_API_KEY` para
mantener compatibilidad directa con el entorno de referencia del curso.
"""

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

# Rutas absolutas ancladas a la raíz del proyecto (`proyecto/`).
BACKEND_ROOT = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_ROOT.parent


def _load_env_file() -> None:
    """Busca y carga el primer archivo `.env` disponible en el proyecto."""
    candidates = (
        PROJECT_ROOT / ".env",
        BACKEND_ROOT / ".env",
    )
    for env_path in candidates:
        if env_path.exists():
            load_dotenv(env_path)
            return


@dataclass(frozen=True)
class Settings:
    """Parámetros inmutables de ejecución del sistema TributaRAG."""

    openrouter_api_key: str
    openrouter_base_url: str
    embedding_model: str
    query_model: str
    generation_model: str
    evaluation_model: str
    pdfs_dir: Path
    chroma_db_dir: Path
    chunk_size: int
    chunk_overlap: int
    retrieval_top_k: int
    mmr_fetch_k: int
    mmr_lambda_mult: float
    mmr_weight: float
    similarity_weight: float
    frontend_origin: str


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Construye y cachea la configuración validada del entorno."""
    _load_env_file()

    # Aceptamos OPENROUTER_API_KEY como nombre principal y OPENAI_API_KEY como respaldo.
    api_key = os.getenv("OPENROUTER_API_KEY") or os.getenv("OPENAI_API_KEY") or ""
    if not api_key:
        raise ValueError(
            "No se encontró OPENROUTER_API_KEY (ni OPENAI_API_KEY) en el archivo .env."
        )

    return Settings(
        openrouter_api_key=api_key,
        openrouter_base_url=os.getenv(
            "OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1"
        ),
        embedding_model=os.getenv(
            "EMBEDDING_MODEL", "nvidia/nemotron-3.5-embed-8b:free"
        ),
        query_model=os.getenv(
            "QUERY_MODEL", "nvidia/nemotron-3-ultra-550b-a55b:free"
        ),
        generation_model=os.getenv(
            "GENERATION_MODEL", "nvidia/nemotron-3-ultra-550b-a55b:free"
        ),
        evaluation_model=os.getenv(
            "EVALUATION_MODEL", "nvidia/nemotron-3-ultra-550b-a55b:free"
        ),
        pdfs_dir=PROJECT_ROOT / "data" / "pdfs",
        chroma_db_dir=PROJECT_ROOT / "chroma_db",
        chunk_size=int(os.getenv("CHUNK_SIZE", "1000")),
        chunk_overlap=int(os.getenv("CHUNK_OVERLAP", "200")),
        retrieval_top_k=int(os.getenv("RETRIEVAL_TOP_K", "4")),
        mmr_fetch_k=int(os.getenv("MMR_FETCH_K", "20")),
        mmr_lambda_mult=float(os.getenv("MMR_LAMBDA_MULT", "0.7")),
        mmr_weight=float(os.getenv("MMR_WEIGHT", "0.7")),
        similarity_weight=float(os.getenv("SIMILARITY_WEIGHT", "0.3")),
        frontend_origin=os.getenv("FRONTEND_ORIGIN", "http://localhost:5173"),
    )
