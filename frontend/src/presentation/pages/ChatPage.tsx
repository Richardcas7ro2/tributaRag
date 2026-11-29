/**
 * Vista principal (`ChatPage`): Workspace conversacional RAG estilo Linear
 * con titular escultórico metálico, tarjetas reactivas Spotlight y panel lateral fijo.
 */

import { type FormEvent, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowUp, ArrowUpRight, Trash2 } from "lucide-react";

import { useRagWorkspace } from "../../application/hooks/useRagWorkspace";
import { SUGGESTED_DIAN_QUESTIONS } from "../../domain/types/rag";
import { AnswerCard } from "../components/AnswerCard";
import { EvidencePanel } from "../components/EvidencePanel";
import { PipelineStepper } from "../components/PipelineStepper";
import { SpotlightCard } from "../components/SpotlightCard";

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
    <div className="flex min-h-screen flex-col xl:flex-row">
      {/* Columna central */}
      <section className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior de controles */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-[#0A0B0E]/85 px-6 py-2.5 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <label className="linear-btn-secondary flex items-center gap-2 rounded-md px-2.5 py-1 text-[#A1A8B5]">
              <span className="text-[#6C727F]">Top-K:</span>
              <select
                value={topK}
                onChange={(e) => setTopK(Number(e.target.value))}
                className="font-mono-tech bg-transparent text-xs font-medium text-white focus:outline-none"
              >
                {[2, 3, 4, 6].map((val) => (
                  <option key={val} value={val} className="bg-[#14161B]">
                    {val}
                  </option>
                ))}
              </select>
            </label>

            <label className="linear-btn-secondary flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1 text-[#A1A8B5]">
              <input
                type="checkbox"
                checked={includeEvaluation}
                onChange={(e) => setIncludeEvaluation(e.target.checked)}
                className="h-3 w-3 rounded accent-[#5E6AD2]"
              />
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  includeEvaluation ? "bg-emerald-400" : "bg-[#6C727F]"
                }`}
              />
              <span>Grounding: {includeEvaluation ? "ON" : "OFF"}</span>
            </label>
          </div>

          {turns.length > 0 && (
            <button
              type="button"
              onClick={clearConversation}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs text-[#8B92A0] transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpiar conversación</span>
            </button>
          )}
        </div>

        {/* Área de lectura centrada */}
        <div className="mx-auto flex w-full max-w-[800px] flex-1 flex-col justify-between px-6 py-9">
          <div className="space-y-8 pb-8">
            {/* Estado inicial con titular metálico de presencia y SpotlightCards */}
            {turns.length === 0 && !isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: "easeOut" }}
                className="pt-4"
              >
                <h2 className="linear-heading text-3xl font-semibold leading-tight sm:text-[36px]">
                  Asistente tributario DIAN
                </h2>
                <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-[#8B92A0]">
                  Consulta normativa oficial de la DIAN con expansión Multi-Query,
                  recuperación híbrida RRF, salida estructurada Pydantic v2 y auditoría
                  de fidelidad sobre los 5 PDFs indexados.
                </p>

                <div className="mt-8">
                  <p className="mb-3 text-xs font-medium text-[#6C727F]">
                    Consultas sugeridas para demostración
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {SUGGESTED_DIAN_QUESTIONS.map((item, idx) => (
                      <motion.div
                        key={item.label}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22, delay: idx * 0.04 }}
                      >
                        <SpotlightCard
                          asButton
                          onClick={() => void askQuestion(item.question)}
                          className="group flex h-full w-full flex-col justify-between rounded-xl p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13.5px] font-semibold text-[#F3F4F6] transition-colors group-hover:text-white">
                              {item.label}
                            </span>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#6C727F] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#8B95F2]" />
                          </div>
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#8B92A0]">
                            {item.question}
                          </p>
                        </SpotlightCard>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Turnos de conversación */}
            {turns.map((turn) => (
              <div
                key={turn.id}
                className="space-y-5 border-b border-white/[0.06] pb-8 last:border-b-0"
              >
                <div className="matte-surface rounded-xl px-4 py-3.5">
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#6C727F]">
                    <span className="font-medium text-[#8B92A0]">Consulta tributaria</span>
                    <span className="font-mono-tech">{turn.createdAt}</span>
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-[#F3F4F6]">
                    {turn.question}
                  </p>
                </div>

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

            <AnimatePresence>
              {isLoading && (
                <PipelineStepper
                  activeStage={activeStage}
                  includeEvaluation={includeEvaluation}
                />
              )}
            </AnimatePresence>

            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <p>{error}</p>
              </div>
            )}
          </div>

          {/* Barra de entrada inferior estilo command bar biselada */}
          <form
            onSubmit={handleSubmit}
            className="matte-surface sticky bottom-4 flex items-center gap-2 rounded-xl p-1.5 transition-colors focus-within:border-[#5E6AD2]/60"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Haz una pregunta sobre calendario 2026, Formulario 210, RST, factura electrónica o RUT..."
              disabled={isLoading}
              className="flex-1 bg-transparent px-3 py-2 text-sm text-[#F3F4F6] placeholder-[#6C727F] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isLoading || inputValue.trim().length < 3}
              className="linear-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-35"
            >
              <span>Consultar</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </section>

      {/* Panel derecho fijo: Evidencia Documental */}
      <div className="w-full shrink-0 xl:sticky xl:top-0 xl:h-screen xl:w-[348px]">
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
  );
}
