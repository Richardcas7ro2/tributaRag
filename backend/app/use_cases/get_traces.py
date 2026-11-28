"""Caso de uso: consulta y gestión del historial de trazas (Rayos X)."""

from app.domain.entities.trace import ExecutionTrace
from app.domain.interfaces.trace_store_port import TraceStorePort


class GetTracesUseCase:
    """Expone las trazas registradas para el panel Waterfall estilo Logfire/LangSmith."""

    def __init__(self, trace_store: TraceStorePort) -> None:
        self._trace_store = trace_store

    def list_traces(self, limit: int = 30) -> list[ExecutionTrace]:
        """Retorna las ejecuciones más recientes."""
        return self._trace_store.list_recent(limit=limit)

    def get_trace(self, trace_id: str) -> ExecutionTrace | None:
        """Retorna el detalle completo de una ejecución puntual."""
        return self._trace_store.get_by_id(trace_id)

    def clear_traces(self) -> None:
        """Limpia el historial de trazas en memoria."""
        self._trace_store.clear()
