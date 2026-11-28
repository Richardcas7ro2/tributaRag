"""Objeto de valor FidelityScore: representa el grado de respaldo documental (0.0 a 1.0).

Encapsula la regla de negocio que clasifica un puntaje numérico de fidelidad
en un nivel de confianza legible para el usuario final (alta, media o baja).
"""

from dataclasses import dataclass
from enum import Enum

from app.domain.exceptions import InvalidFidelityScoreError


class ConfidenceLevel(str, Enum):
    """Clasificación semántica del nivel de confianza de una respuesta RAG."""

    HIGH = "alta"
    MEDIUM = "media"
    LOW = "baja"


@dataclass(frozen=True)
class FidelityScore:
    """Puntaje inmutable de adherencia al contexto recuperado entre 0.0 y 1.0."""

    value: float

    def __post_init__(self) -> None:
        """Garantiza que el puntaje esté estrictamente acotado en el intervalo [0.0, 1.0]."""
        if not 0.0 <= self.value <= 1.0:
            raise InvalidFidelityScoreError(
                f"El puntaje de fidelidad debe estar entre 0.0 y 1.0 (recibido: {self.value})."
            )
        # Redondeamos a 2 decimales para consistencia en reportes y UI.
        object.__setattr__(self, "value", round(float(self.value), 2))

    @property
    def confidence_level(self) -> ConfidenceLevel:
        """Deriva el nivel de confianza estándar según umbrales de negocio."""
        if self.value >= 0.8:
            return ConfidenceLevel.HIGH
        if self.value >= 0.5:
            return ConfidenceLevel.MEDIUM
        return ConfidenceLevel.LOW
