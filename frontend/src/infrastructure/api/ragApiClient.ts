/**
 * Capa Infrastructure (Frontend) — Adaptador HTTP hacia el backend FastAPI.
 *
 * Centraliza todas las llamadas REST, el manejo tipado de errores HTTP y la URL
 * base configurable mediante `VITE_API_BASE_URL` (por defecto usa el proxy `/api`).
 */

import type {
  CompareResponse,
  DocumentsListResponse,
  ExecutionTrace,
  HealthResponse,
  IngestResponse,
  PipelineConfigResponse,
  QueryResponse,
  TracesListResponse,
} from "../../domain/types/rag";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

/** Ejecuta una petición fetch y convierte errores HTTP en mensajes claros de negocio. */
async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let detail = `Error HTTP ${response.status}`;
    try {
      const errorBody = (await response.json()) as { detail?: string };
      if (errorBody.detail) {
        detail = errorBody.detail;
      }
    } catch {
      // Si el servidor no devolvió JSON, conservamos el mensaje de estado HTTP.
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

/** Cliente REST tipado que implementa el acceso a los 6 endpoints del backend. */
export const ragApiClient = {
  getHealth(): Promise<HealthResponse> {
    return requestJson<HealthResponse>("/api/health");
  },

  getDocuments(): Promise<DocumentsListResponse> {
    return requestJson<DocumentsListResponse>("/api/documents");
  },

  getConfig(): Promise<PipelineConfigResponse> {
    return requestJson<PipelineConfigResponse>("/api/config");
  },

  ingestDocuments(forceReindex = false): Promise<IngestResponse> {
    return requestJson<IngestResponse>("/api/ingest", {
      method: "POST",
      body: JSON.stringify({ force_reindex: forceReindex }),
    });
  },

  queryRag(
    question: string,
    topK = 4,
    includeEvaluation = true,
  ): Promise<QueryResponse> {
    return requestJson<QueryResponse>("/api/query", {
      method: "POST",
      body: JSON.stringify({
        question,
        top_k: topK,
        include_evaluation: includeEvaluation,
      }),
    });
  },

  compareModes(question: string, topK = 4): Promise<CompareResponse> {
    return requestJson<CompareResponse>("/api/compare", {
      method: "POST",
      body: JSON.stringify({ question, top_k: topK }),
    });
  },

  getTraces(limit = 30): Promise<TracesListResponse> {
    return requestJson<TracesListResponse>(`/api/traces?limit=${limit}`);
  },

  getTraceDetail(traceId: string): Promise<ExecutionTrace> {
    return requestJson<ExecutionTrace>(`/api/traces/${traceId}`);
  },

  clearTraces(): Promise<{ status: string }> {
    return requestJson<{ status: string }>("/api/traces", {
      method: "DELETE",
    });
  },
};
