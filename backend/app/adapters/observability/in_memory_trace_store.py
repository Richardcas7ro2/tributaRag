"""Adaptador en memoria seguro para hilos que implementa `TraceStorePort`.

Conserva las últimas `max_traces` ejecuciones ordenadas de la más reciente a la
más antigua para inspeccionarlas en vivo desde la pestaña Rayos X del frontend.
"""

from collections import deque
from threading import Lock

from app.domain.entities.trace import ExecutionTrace
from app.domain.interfaces.trace_store_port import TraceStorePort


class InMemoryTraceStore(TraceStorePort):
    """Almacén en memoria acotado (ring buffer) para trazas de observabilidad."""

    def __init__(self, max_traces: int = 50) -> None:
        self._traces: deque[ExecutionTrace] = deque(maxlen=max_traces)
        self._lock = Lock()

    def save(self, trace: ExecutionTrace) -> None:
        with self._lock:
            self._traces.appendleft(trace)

    def list_recent(self, limit: int = 30) -> list[ExecutionTrace]:
        with self._lock:
            return list(self._traces)[:limit]

    def get_by_id(self, trace_id: str) -> ExecutionTrace | None:
        with self._lock:
            return next((t for t in self._traces if t.trace_id == trace_id), None)

    def clear(self) -> None:
        with self._lock:
            self._traces.clear()
