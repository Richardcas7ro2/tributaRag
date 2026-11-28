/**
 * Capa Application (Hook contenedor) — Gestión del historial de trazas (Rayos X).
 *
 * Consulta `/api/traces`, permite enfocarse en un `trace_id` específico (por ejemplo
 * al hacer clic en "Ver Rayos X" desde una respuesta del chat) y limpiar el historial.
 */

import { useCallback, useEffect, useState } from "react";

import type { ExecutionTrace } from "../../domain/types/rag";
import { ragApiClient } from "../../infrastructure/api/ragApiClient";

export function useTraces(initialTraceId: string | null) {
  const [traces, setTraces] = useState<ExecutionTrace[]>([]);
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(initialTraceId);
  const [selectedSpanId, setSelectedSpanId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await ragApiClient.getTraces(30);
      setTraces(data.traces);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudieron cargar las trazas.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (initialTraceId) {
      setSelectedTraceId(initialTraceId);
      setSelectedSpanId(null);
    }
  }, [initialTraceId]);

  const clearAll = useCallback(async () => {
    try {
      await ragApiClient.clearTraces();
      setTraces([]);
      setSelectedTraceId(null);
      setSelectedSpanId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo limpiar el historial de trazas.",
      );
    }
  }, []);

  const activeTrace =
    traces.find((t) => t.trace_id === selectedTraceId) ?? traces[0] ?? null;

  const activeSpan =
    activeTrace?.spans.find((s) => s.span_id === selectedSpanId) ??
    activeTrace?.spans[0] ??
    null;

  return {
    traces,
    activeTrace,
    activeSpan,
    isLoading,
    error,
    setSelectedTraceId: (id: string) => {
      setSelectedTraceId(id);
      setSelectedSpanId(null);
    },
    setSelectedSpanId,
    refresh,
    clearAll,
  };
}
