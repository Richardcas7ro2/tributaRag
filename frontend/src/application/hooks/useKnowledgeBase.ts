/**
 * Capa Application (Hook contenedor) — Estado de Base de Conocimiento y Pipeline.
 *
 * Consulta en paralelo `/api/health`, `/api/documents` y `/api/config`, y expone
 * la acción de ingesta/re-indexación manual hacia ChromaDB.
 */

import { useCallback, useEffect, useState } from "react";

import type {
  DocumentsListResponse,
  HealthResponse,
  IngestResponse,
  PipelineConfigResponse,
} from "../../domain/types/rag";
import { ragApiClient } from "../../infrastructure/api/ragApiClient";

export function useKnowledgeBase() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentsListResponse | null>(null);
  const [config, setConfig] = useState<PipelineConfigResponse | null>(null);
  const [lastIngest, setLastIngest] = useState<IngestResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isIngesting, setIsIngesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [healthData, docsData, configData] = await Promise.all([
        ragApiClient.getHealth(),
        ragApiClient.getDocuments(),
        ragApiClient.getConfig(),
      ]);
      setHealth(healthData);
      setDocuments(docsData);
      setConfig(configData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo conectar con el servidor FastAPI.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const triggerIngest = useCallback(
    async (forceReindex = false) => {
      setIsIngesting(true);
      setError(null);
      try {
        const report = await ragApiClient.ingestDocuments(forceReindex);
        setLastIngest(report);
        await refresh();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Error durante la ingesta de PDFs.",
        );
      } finally {
        setIsIngesting(false);
      }
    },
    [refresh],
  );

  return {
    health,
    documents,
    config,
    lastIngest,
    isLoading,
    isIngesting,
    error,
    refresh,
    triggerIngest,
  };
}
