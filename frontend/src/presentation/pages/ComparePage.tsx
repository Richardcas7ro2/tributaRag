/**
 * Vista comparativa (`ComparePage`): contraste "Sin RAG vs. Con RAG" estilo Linear
 * con titular metálico de impacto, SpotlightCards y vista previa de carriles listos.
 */

import { type FormEvent, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Bot,
  Clock,
  FileText,
  GitCompareArrows,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { useCompareModes } from "../../application/hooks/useCompareModes";
import { SUGGESTED_DIAN_QUESTIONS } from "../../domain/types/rag";
import { AnswerCard } from "../components/AnswerCard";
import { SpotlightCard } from "../components/SpotlightCard";

interface ComparePageProps {
  onInspectTrace: (traceId: string) => void;
}

export function ComparePage({ onInspectTrace }: ComparePageProps) {
  const [question, setQuestion] = useState(SUGGESTED_DIAN_QUESTIONS[0].question);
  const { comparison, isComparing, error, runComparison } = useCompareModes();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runComparison(question);
  };

  return (
    <div className="mx-auto max-w-[1220px] space-y-7 px-6 py-9">
      {/* Cabecera con titular escultórico Linear */}
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-5 border-b border-white/[0.07] pb-7"
      >
        <div>
          <h2 className="linear-heading text-3xl font-semibold leading-tight sm:text-[34px]">
            Sin RAG vs. Con RAG (DIAN)
          </h2>
          <p className="mt-2.5 max-w-[66ch] text-[15px] leading-relaxed text-[#8B92A0]">
            Ejecuta la misma pregunta tributaria contra el modelo de lenguaje directo y
            contra nuestro pipeline RAG fundamentado en los 5 PDFs oficiales de la DIAN.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
          <div className="matte-surface flex flex-1 items-center rounded-xl px-1 transition-colors focus-within:border-[#5E6AD2]/60">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Escribe una pregunta tributaria para comparar ambos modos..."
              disabled={isComparing}
              className="w-full bg-transparent px-3 py-3 text-sm text-[#F3F4F6] placeholder-[#6C727F] focus:outline-none disabled:opacity-50"
            />
          </div>
          <button
            type="submit"
            disabled={isComparing || question.trim().length < 3}
            className="linear-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-35"
          >
            {isComparing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Comparando...</span>
              </>
            ) : (
              <>
                <GitCompareArrows className="h-4 w-4" />
                <span>Ejecutar comparativa</span>
              </>
            )}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#6C727F]">Ejemplos listos:</span>
          {SUGGESTED_DIAN_QUESTIONS.slice(0, 3).map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setQuestion(item.question)}
              className="linear-btn-secondary rounded-lg px-3 py-1.5 text-xs text-[#B4BAC6] hover:text-white"
            >
              {item.label}
            </button>
          ))}
        </div>
      </motion.section>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>{error}</p>
        </div>
      )}

      {/* Estado previo compuesto (evita el vacío plano antes de ejecutar) */}
      {!comparison && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SpotlightCard className="rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-[#9CA3AF]">
                  <Bot className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#F3F4F6]">
                    LLM Directo (Sin RAG)
                  </h3>
                  <p className="text-xs text-[#6C727F]">Línea base sin documentos</p>
                </div>
              </div>
              <span className="font-mono-tech rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] text-[#8B92A0]">
                0 PDFs
              </span>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#8B92A0]">
              Responde únicamente desde los pesos de entrenamiento del modelo. Ante fechas
              del Calendario Tributario 2026 tiende a rechazar la consulta por corte de
              conocimiento o mezclar vigencias anteriores.
            </p>
          </SpotlightCard>

          <SpotlightCard className="rounded-xl border-[#5E6AD2]/30 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5E6AD2]/15 text-[#8B95F2] ring-1 ring-[#5E6AD2]/35">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#F3F4F6]">
                    TributaRAG (Con RAG DIAN)
                  </h3>
                  <p className="text-xs text-[#8B92A0]">
                    Multi-Query · Híbrido RRF · Pydantic v2 · Grounding
                  </p>
                </div>
              </div>
              <span className="font-mono-tech inline-flex items-center gap-1 rounded border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
                <FileText className="h-3 w-3" />5 PDFs DIAN
              </span>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#A1A8B5]">
              Recupera el fragmento exacto en ChromaDB, devuelve fechas verificables con
              archivo y página exactos, valida el contrato con Pydantic y calcula un
              puntaje objetivo de fidelidad.
            </p>
          </SpotlightCard>
        </div>
      )}

      {/* Resultados lado a lado */}
      {comparison && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="grid grid-cols-1 gap-8 lg:grid-cols-2"
        >
          <SpotlightCard className="flex flex-col rounded-xl">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-[#8B92A0]" />
                <span className="text-xs font-semibold text-[#E5E7EB]">
                  LLM Directo (Sin RAG)
                </span>
              </div>
              <span className="font-mono-tech inline-flex items-center gap-1 text-[11px] text-[#7A808B]">
                <Clock className="h-3 w-3" />
                {(comparison.latency_without_rag_ms / 1000).toFixed(2)}s
              </span>
            </div>

            <div className="flex-1 whitespace-pre-line px-5 py-4 text-sm leading-relaxed text-[#B4BAC6]">
              {comparison.without_rag}
            </div>

            <div className="border-t border-white/[0.06] bg-white/[0.02] px-5 py-3 text-xs leading-relaxed text-[#8B92A0]">
              <strong className="font-medium text-[#D1D5DB]">Limitación:</strong> sin
              acceso a PDFs vigentes ni citas verificables de la DIAN.
            </div>
          </SpotlightCard>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>TributaRAG (Con RAG DIAN + Pydantic + Grounding)</span>
            </div>
            <AnswerCard
              response={comparison.with_rag}
              isSelected
              onInspectTrace={onInspectTrace}
            />
          </div>
        </motion.div>
      )}
    </div>
  );
}
