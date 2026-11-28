/**
 * Capa Application (Hook contenedor) — Comparador "Sin RAG vs. Con RAG".
 *
 * Invoca `POST /api/compare` y expone el resultado lado a lado para demostrar
 * en vivo el valor real de fundamentar al LLM en los PDFs oficiales de la DIAN.
 */

import { useCallback, useState } from "react";

import type { CompareResponse } from "../../domain/types/rag";
import { ragApiClient } from "../../infrastructure/api/ragApiClient";

export function useCompareModes() {
  const [comparison, setComparison] = useState<CompareResponse | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runComparison = useCallback(
    async (rawQuestion: string, topK = 4) => {
      const cleaned = rawQuestion.trim();
      if (cleaned.length < 3 || isComparing) return;

      setIsComparing(true);
      setError(null);

      try {
        const result = await ragApiClient.compareModes(cleaned, topK);
        setComparison(result);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No fue posible ejecutar la comparación en este momento.",
        );
      } finally {
        setIsComparing(false);
      }
    },
    [isComparing],
  );

  return {
    comparison,
    isComparing,
    error,
    runComparison,
  };
}
