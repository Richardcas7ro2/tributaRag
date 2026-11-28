"""Contratos Pydantic v2 para salidas estructuradas del LLM (`with_structured_output`).

Estos esquemas viven en la capa de adaptadores (`adapters/llm/`) para blindar la
comunicación con OpenRouter sin acoplar el núcleo de dominio (`domain/`) a Pydantic.
Cada respuesta recibida del modelo se valida contra estos contratos y luego se
traduce a entidades puras del dominio.
"""

from typing import Literal

from pydantic import BaseModel, Field


class ExpandedQueriesSchema(BaseModel):
    """Contrato validado para las 3 sub-consultas generadas por Multi-Query."""

    queries: list[str] = Field(
        min_length=1,
        max_length=5,
        description="Lista de exactamente 3 reformulaciones tributarias de la consulta original.",
    )


class CitationSchema(BaseModel):
    """Contrato validado para cada cita documental incluida en la respuesta."""

    fragmento: int = Field(ge=1, description="Número de fragmento en el contexto (1..N).")
    fuente: str = Field(description="Nombre del archivo PDF oficial de la DIAN.")
    pagina: int | str = Field(description="Número de página del PDF (base 1).")
    extracto_relevante: str = Field(
        description="Cita breve o dato exacto extraído del fragmento."
    )


class TaxAnswerSchema(BaseModel):
    """Contrato principal que garantiza los campos obligatorios de la respuesta RAG."""

    resumen_ejecutivo: str = Field(
        description="Respuesta directa y clara en 1 o 2 oraciones."
    )
    respuesta_detallada: str = Field(
        description="Explicación estructurada basada únicamente en el contexto recuperado."
    )
    puntos_clave: list[str] = Field(
        default_factory=list,
        description="Lista de puntos accionables: fechas, topes UVT, formularios o requisitos.",
    )
    citas: list[CitationSchema] = Field(
        default_factory=list,
        description="Citas verificables que respaldan cada dato de la respuesta.",
    )
    informacion_suficiente: bool = Field(
        description="True si el contexto recuperado alcanza para responder; False si faltan datos."
    )


class GroundingEvaluationSchema(BaseModel):
    """Contrato del módulo evaluador que valida la fidelidad respecto a los chunks."""

    respaldada_por_contexto: bool = Field(
        description="Indica si la respuesta se sostiene en los fragmentos recuperados."
    )
    puntaje_fidelidad: float = Field(
        ge=0.0,
        le=1.0,
        description="Puntaje de adherencia al contexto entre 0.0 y 1.0.",
    )
    nivel_confianza: Literal["alta", "media", "baja"] = Field(
        description="Clasificación legible de confianza según el puntaje de fidelidad."
    )
    justificacion: str = Field(
        description="Explicación concisa de por qué la respuesta es o no fiel a las fuentes."
    )
