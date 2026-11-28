"""Punto de entrada de la aplicación FastAPI (Frameworks & Drivers).

Configura CORS explícito hacia el frontend React, registra las rutas REST y
traduce las excepciones puras del dominio a respuestas HTTP claras y consistentes.
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.adapters.api.routes import router as api_router
from app.domain.exceptions import (
    DocumentSourceNotFoundError,
    DomainError,
    EmptyKnowledgeBaseError,
    InvalidFidelityScoreError,
    InvalidTaxQueryError,
    LLMGatewayError,
)
from app.infrastructure.settings import get_settings


def create_app() -> FastAPI:
    """Construye y configura la instancia principal de FastAPI."""
    app = FastAPI(
        title="TributaRAG API — Asistente Tributario DIAN",
        description=(
            "Sistema RAG con Clean Architecture, LangChain v1+, ChromaDB y "
            "salidas estructuradas Pydantic v2 para el Diplomado en IA Generativa "
            "(Universidad de La Sabana)."
        ),
        version="1.0.0",
    )

    # Configuramos CORS explícito para permitir peticiones desde Vite en local.
    origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
    try:
        configured_origin = get_settings().frontend_origin
        if configured_origin not in origins:
            origins.append(configured_origin)
    except ValueError:
        # Permite instanciar la app en pruebas o introspección sin .env cargado aún.
        pass

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Registramos handlers centralizados para traducir errores de dominio a HTTP.
    _register_exception_handlers(app)

    # Montamos el router principal bajo `/api`.
    app.include_router(api_router)
    return app


def _register_exception_handlers(app: FastAPI) -> None:
    """Mapea excepciones de dominio a códigos HTTP semánticos."""

    @app.exception_handler(InvalidTaxQueryError)
    @app.exception_handler(InvalidFidelityScoreError)
    async def handle_validation_domain_error(
        _request: Request, exc: DomainError
    ) -> JSONResponse:
        return JSONResponse(status_code=422, content={"detail": str(exc)})

    @app.exception_handler(DocumentSourceNotFoundError)
    async def handle_not_found_error(
        _request: Request, exc: DocumentSourceNotFoundError
    ) -> JSONResponse:
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(EmptyKnowledgeBaseError)
    async def handle_empty_kb_error(
        _request: Request, exc: EmptyKnowledgeBaseError
    ) -> JSONResponse:
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(LLMGatewayError)
    async def handle_llm_gateway_error(
        _request: Request, exc: LLMGatewayError
    ) -> JSONResponse:
        return JSONResponse(status_code=502, content={"detail": str(exc)})


app = create_app()
