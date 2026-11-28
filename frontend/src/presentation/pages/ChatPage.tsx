/**
 * Vista principal (`ChatPage`): Workspace interactivo de consultas RAG DIAN.
 *
 * Combina:
 * - Columna izquierda (2/3): barra de controles (top_k, evaluador), historial
 *   de preguntas con `AnswerCard`, `PipelineStepper` animado y preguntas sugeridas.
 * - Columna derecha (1/3): `EvidencePanel` fijo para inspeccionar sub-consultas
 *   Multi-Query y los fragmentos exactos recuperados de los PDFs.
 */

import { type FormEvent, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  SendHorizontal,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

import { useRagWorkspace } from "../../application/hooks/useRagWorkspace";
import { SUGGESTED_DIAN_QUESTIONS } from "../../domain/types/rag";
import { AnswerCard } from "../components/AnswerCard";
import { EvidencePanel } from "../components/EvidencePanel";
import { PipelineStepper } from "../components/PipelineStepper";

interface ChatPageProps {
  onInspectTrace: (traceId: string) => void;
}

export function ChatPage({ onInspectTrace }: ChatPageProps) {
  const [inputValue, setInputValue] = useState("");
  const {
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
  } = useRagWorkspace();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!inputValue.trim() || isLoading) return;
    const question = inputValue;
    setInputValue("");
    void askQuestion(question);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Columna principal: chat tributario y tarjetas estructuradas */}
      <section className="flex flex-col gap-4 lg:col-span-8">
        {/* Barra superior de configuración rápida del pipeline */}
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-2 text-slate-300">
              <span className="font-mono-tech text-[11px] text-slate-400">TOP-K:</span>
              <select
                value={topK}
                onChange={(e) => setTopK(Number(e.target.value))}
                className="font-mono-tech rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-amber-300 focus:border-amber-400 focus:outline-none"
              >
                {[2, 3, 4, 6].map((val) => (
                  <option key={val} value={val}>
                    {val} chunks
                  </option>
                ))}
              </select>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={includeEvaluation}
                onChange={(e) => setIncludeEvaluation(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-600 accent-emerald-500"
              />
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Evaluador Grounding</span>
            </label>
          </div>

          {turns.length > 0 && (
            <button
              type="button"
              onClick={clearConversation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 px-2.5 py-1.5 text-xs text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpiar sesión</span>
            </button>
          )}
        </div>

        {/* Estado inicial: bienvenida editorial y preguntas sugeridas de demostración */}
        {turns.length === 0 && !isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel rounded-3xl p-6 sm:p-8"
          >
            <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-medium text-amber-300">
              <Sparkles className="h-3 w-3" />
              Clean Architecture · LangChain v1 · Pydantic v2
            </span>
            <h2 className="font-display mt-4 text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
              Consulta normativa tributaria de la{" "}
              <span className="text-amber-300">DIAN</span> con citas verificables.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
              Cada respuesta pasa por expansión Multi-Query, recuperación híbrida
              (MMR 70% + Similarity 30% con RRF), validación estricta con Pydantic y
              auditoría automática de fidelidad sobre los 5 PDFs oficiales indexados.
            </p>

            {/* Tarjetas de preguntas sugeridas */}
            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SUGGESTED_DIAN_QUESTIONS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => void askQuestion(item.question)}
                  className="group rounded-xl border border-slate-800/90 bg-slate-900/55 p-3.5 text-left transition-all hover:border-amber-400/45 hover:bg-amber-400/5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100 group-hover:text-amber-200">
                      {item.label}
                    </span>
                    <span className="font-mono-tech rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                      {item.tag}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {item.question}
                  </p>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Historial de turnos */}
        <div className="space-y-5">
          {turns.map((turn) => (
            <div key={turn.id} className="space-y-3">
              {/* Burbuja de pregunta del usuario */}
              <div className="flex justify-end">
                <div className="max-w-2xl rounded-2xl rounded-tr-sm border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-50">
                  <p className="leading-relaxed">{turn.question}</p>
                  <span className="font-mono-tech mt-1 block text-right text-[10px] text-amber-300/70">
                    {turn.createdAt}
                  </span>
                </div>
              </div>

              {/* Tarjeta estructurada de respuesta RAG */}
              <AnswerCard
                response={turn.response}
                isSelected={activeTurn?.id === turn.id}
                onSelectTurn={() => {
                  setSelectedTurnId(turn.id);
                  setHighlightedFragment(null);
                }}
                onCitationClick={(fragmentNumber) =>
                  selectCitation(turn.id, fragmentNumber)
                }
                onInspectTrace={onInspectTrace}
              />
            </div>
          ))}
        </div>

        {/* Animación del pipeline en ejecución */}
        <AnimatePresence>
          {isLoading && (
            <PipelineStepper
              activeStage={activeStage}
              includeEvaluation={includeEvaluation}
            />
          )}
        </AnimatePresence>

        {/* Banner de error limpio */}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <p>{error}</p>
          </div>
        )}

        {/* Caja de entrada de consulta */}
        <form
          onSubmit={handleSubmit}
          className="glass-panel sticky bottom-4 flex items-center gap-2 rounded-2xl p-2 shadow-2xl"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Pregunta sobre calendario 2026, Formulario 210, RST, factura electrónica o RUT..."
            disabled={isLoading}
            className="flex-1 bg-transparent px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isLoading || inputValue.trim().length < 3}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Consultar</span>
            <SendHorizontal className="h-3.5 w-3.5" />
          </button>
        </form>
      </section>

      {/* Columna lateral: Inspector de Evidencia (sticky en desktop) */}
      <div className="lg:col-span-4">
        <div className="lg:sticky lg:top-24 lg:h-[calc(100vh-7.5rem)]">
          <EvidencePanel
            activeTurn={activeTurn}
            highlightedFragment={highlightedFragment}
            onSelectFragment={(fragmentNumber) =>
              setHighlightedFragment(
                highlightedFragment === fragmentNumber ? null : fragmentNumber,
              )
            }
          />
        </div>
      </div>
    </div>
  );
}
