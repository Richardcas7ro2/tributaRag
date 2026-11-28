"""Puerto abstracto para persistir y consultar trazas de observabilidad.

Permite almacenar el historial de ejecuciones en memoria local (ideal para demo)
o migrar luego a SQLite, PostgreSQL o un exportador OpenTelemetry sin tocar los
casos de uso.
"""

from abc import ABC, abstractmethod

from app.domain.entities.trace import ExecutionTrace


class TraceStorePort(ABC):
    """Contrato para guardar y recuperar trazas completas del pipeline RAG."""

    @abstractmethod
    def save(self, trace: ExecutionTrace) -> None:
        """Persiste una nueva traza finalizada."""

    @abstractmethod
    def list_recent(self, limit: int = 30) -> list[ExecutionTrace]:
        """Retorna las trazas más recientes ordenadas de la más nueva a la más antigua."""

    @abstractmethod
    def get_by_id(self, trace_id: str) -> ExecutionTrace | None:
        """Busca una traza puntual por su identificador único."""

    @abstractmethod
    def clear(self) -> None:
        """Limpia el historial de trazas almacenado."""
