/**
 * Capa Application (Hook contenedor) — Gestión del flujo de consultas RAG.
 *
 * Orquesta el historial de turnos, la animación progresiva de las 4 etapas del
 * pipeline RAG mientras responde el backend, y el enlace interactivo entre las
 * citas clickeables y el Inspector de Evidencia lateral.
 */

import { useCallback, useEffect, useState } from "react";

import type { ChatTurn } from "../../domain/types/rag";
import { ragApiClient } from "../../infrastructure/api/ragApiClient";

export function useRagWorkspace() {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [selectedTurnId, setSelectedTurnId] = useState<string | null>(null);
  const [highlightedFragment, setHighlightedFragment] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeStage, setActiveStage] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [includeEvaluation, setIncludeEvaluation] = useState(true);
  const [topK, setTopK] = useState(4);

  // Avanza visualmente el indicador de etapas del pipeline mientras el backend procesa.
  useEffect(() => {
    if (!isLoading) {
      setActiveStage(0);
      return;
    }

    setActiveStage(1);
    const t1 = window.setTimeout(() => setActiveStage(2), 900);
    const t2 = window.setTimeout(() => setActiveStage(3), 2100);
    const t3 = window.setTimeout(() => setActiveStage(4), 3600);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [isLoading]);

  const askQuestion = useCallback(
    async (rawQuestion: string) => {
      const cleaned = rawQuestion.trim();
      if (cleaned.length < 3 || isLoading) return;

      setIsLoading(true);
      setError(null);
      setHighlightedFragment(null);

      try {
        const response = await ragApiClient.queryRag(cleaned, topK, includeEvaluation);
        const newTurn: ChatTurn = {
          id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
          question: cleaned,
          response,
          createdAt: new Date().toLocaleTimeString("es-CO", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };

        setTurns((prev) => [...prev, newTurn]);
        setSelectedTurnId(newTurn.id);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Ocurrió un error inesperado al consultar el RAG.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [includeEvaluation, isLoading, topK],
  );

  const selectCitation = useCallback((turnId: string, fragmentNumber: number) => {
    setSelectedTurnId(turnId);
    setHighlightedFragment(fragmentNumber);
  }, []);

  const clearConversation = useCallback(() => {
    setTurns([]);
    setSelectedTurnId(null);
    setHighlightedFragment(null);
    setError(null);
  }, []);

  // Turno actualmente visible en el panel lateral Inspector de Evidencia.
  const activeTurn =
    turns.find((turn) => turn.id === selectedTurnId) ?? turns[turns.length - 1] ?? null;

  return {
    turns,
    activeTurn,
    highlightedFragment,
    isLoading,
    activeStage,
    error,
    includeEvaluation,
    topK,
    setIncludeEvaluation,
    setTopK,
    setSelectedTurnId,
    setHighlightedFragment,
    selectCitation,
    askQuestion,
    clearConversation,
  };
}
