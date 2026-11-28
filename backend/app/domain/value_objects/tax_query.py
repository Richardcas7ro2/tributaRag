"""Objeto de valor TaxQuery: encapsula y valida una consulta tributaria del usuario.

Al validar las invariantes dentro de `__post_init__`, el sistema garantiza que
nunca circule una consulta vacía o excesivamente larga dentro de los casos de uso.
"""

from dataclasses import dataclass

from app.domain.exceptions import InvalidTaxQueryError

# Límites de negocio para consultas tributarias válidas.
MIN_QUERY_LENGTH = 3
MAX_QUERY_LENGTH = 1000


@dataclass(frozen=True)
class TaxQuery:
    """Consulta tributaria inmutable y normalizada."""

    text: str

    def __post_init__(self) -> None:
        """Normaliza espacios y valida la longitud permitida al construir el objeto."""
        # Normalizamos espacios iniciales y finales sin mutar referencias externas.
        normalized = " ".join(self.text.strip().split())
        object.__setattr__(self, "text", normalized)

        # Validamos que la consulta tenga contenido suficiente para una búsqueda semántica.
        if len(normalized) < MIN_QUERY_LENGTH:
            raise InvalidTaxQueryError(
                f"La consulta tributaria debe tener al menos {MIN_QUERY_LENGTH} caracteres."
            )

        # Evitamos entradas desproporcionadas que degraden los embeddings o el prompt.
        if len(normalized) > MAX_QUERY_LENGTH:
            raise InvalidTaxQueryError(
                f"La consulta tributaria no puede superar los {MAX_QUERY_LENGTH} caracteres."
            )
