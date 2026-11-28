"""Servicio puro de dominio para captura de trazas mediante `contextvars`.

Permite que cualquier etapa del pipeline (casos de uso, adaptador de embeddings/Chroma
y gateway LLM) registre sus spans de forma transparente y segura por hilo/petición,
sin contaminar las firmas de los puertos del dominio ni acoplarse a frameworks.
"""

import time
import uuid
from contextvars import ContextVar
from datetime import datetime, timezone
from typing import Any

from app.domain.entities.trace import ExecutionTrace, SpanKind, TraceSpan


class ActiveTraceSession:
    """Sesión mutable temporal que acumula spans mientras se ejecuta una petición."""

    def __init__(self, question: str, mode: str = "rag") -> None:
        self.trace_id = uuid.uuid4().hex[:12]
        self.question = question
        self.mode = mode
        self.created_at = datetime.now(timezone.utc).isoformat()
        self._started_at = time.perf_counter()
        self._spans: list[TraceSpan] = []

    def add_span(
        self,
        name: str,
        kind: SpanKind,
        started_at: float,
        inputs: dict[str, Any] | None = None,
        outputs: dict[str, Any] | None = None,
        metadata: dict[str, Any] | None = None,
        status: str = "ok",
    ) -> None:
        """Registra un span con desplazamiento y duración exactos en milisegundos."""
        now = time.perf_counter()
        start_offset_ms = max(0, int((started_at - self._started_at) * 1000))
        duration_ms = max(1, int((now - started_at) * 1000))

        self._spans.append(
            TraceSpan(
                span_id=f"sp-{len(self._spans) + 1:02d}",
                name=name,
                kind=kind,
                start_offset_ms=start_offset_ms,
                duration_ms=duration_ms,
                status=status,
                inputs=inputs or {},
                outputs=outputs or {},
                metadata=metadata or {},
            )
        )

    def build_trace(self, status: str = "ok") -> ExecutionTrace:
        """Congela la sesión en una entidad inmutable `ExecutionTrace`."""
        total_ms = max(1, int((time.perf_counter() - self._started_at) * 1000))
        return ExecutionTrace(
            trace_id=self.trace_id,
            question=self.question,
            mode=self.mode,
            created_at=self.created_at,
            total_duration_ms=total_ms,
            status=status,
            spans=tuple(self._spans),
        )


# Variable de contexto aislada por petición concurrente.
_current_trace: ContextVar[ActiveTraceSession | None] = ContextVar(
    "tributa_rag_active_trace", default=None
)


def start_trace_session(question: str, mode: str = "rag") -> tuple[ActiveTraceSession, Any]:
    """Activa una nueva sesión de trazado en el contexto actual."""
    session = ActiveTraceSession(question=question, mode=mode)
    token = _current_trace.set(session)
    return session, token


def end_trace_session(token: Any) -> None:
    """Restaura el contexto previo al finalizar la petición."""
    _current_trace.reset(token)


def record_active_span(
    name: str,
    kind: SpanKind,
    started_at: float,
    inputs: dict[str, Any] | None = None,
    outputs: dict[str, Any] | None = None,
    metadata: dict[str, Any] | None = None,
    status: str = "ok",
) -> None:
    """Agrega un span a la traza activa si existe; si no hay traza activa, no hace nada."""
    session = _current_trace.get()
    if session is None:
        return
    session.add_span(
        name=name,
        kind=kind,
        started_at=started_at,
        inputs=inputs,
        outputs=outputs,
        metadata=metadata,
        status=status,
    )
