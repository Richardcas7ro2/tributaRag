/**
 * Vista comparativa (`ComparePage`): demostración lado a lado "Sin RAG vs. Con RAG".
 *
 * Permite ejecutar la misma pregunta tributaria contra el LLM puro (sin acceso
 * a documentos) y contra el pipeline RAG completo, dejando en evidencia el valor
 * de la recuperación documental, las citas exactas y la auditoría de fidelidad.
 */

import { type FormEvent, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Bot,
  Clock,
  GitCompareArrows,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import { useCompareModes } from "../../application/hooks/useCompareModes";
import { SUGGESTED_DIAN_QUESTIONS } from "../../domain/types/rag";
import { AnswerCard } from "../components/AnswerCard";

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
    <div className="space-y-6">
      {/* Cabecera explicativa + formulario de disparo */}
      <section className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
              <GitCompareArrows className="h-3.5 w-3.5" />
              Demostración de Impacto RAG
            </span>
            <h2 className="font-display mt-3 text-2xl font-semibold text-slate-50">
              Sin RAG <span className="text-slate-500">vs.</span>{" "}
              <span className="text-amber-300">Con RAG (DIAN)</span>
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">
              Compara en vivo la respuesta genérica del modelo de lenguaje frente a
              nuestra arquitectura fundamentada en los 5 PDFs oficiales de la DIAN.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Escribe una pregunta tributaria para comparar ambos modos..."
            disabled={isComparing}
            className="flex-1 rounded-xl border border-slate-700/80 bg-slate-900/80 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isComparing || question.trim().length < 3}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-3 text-xs font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-40"
          >
            {isComparing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Comparando...</span>
              </>
            ) : (
              <>
                <GitCompareArrows className="h-4 w-4" />
                <span>Ejecutar Comparativa</span>
              </>
            )}
          </button>
        </form>

        {/* Accesos rápidos */}
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTED_DIAN_QUESTIONS.slice(0, 3).map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setQuestion(item.question)}
              className="rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1 text-[11px] text-slate-400 transition hover:border-amber-400/40 hover:text-amber-200"
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>{error}</p>
        </div>
      )}

      {/* Resultados divididos lado a lado */}
      {comparison && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 gap-6 lg:grid-cols-2"
        >
          {/* Columna izquierda: LLM puro sin contexto */}
          <article className="glass-panel flex flex-col rounded-2xl border-slate-700/70 p-5">
            <div className="mb-4 flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-300">
                  <Bot className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
                    LLM Directo (Sin RAG)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Sin acceso a PDFs · Sin citas verificables
                  </p>
                </div>
              </div>
              <span className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-400">
                <Clock className="h-3 w-3" />
                {(comparison.latency_without_rag_ms / 1000).toFixed(2)}s
              </span>
            </div>

            <div className="flex-1 whitespace-pre-line text-sm leading-relaxed text-slate-300">
              {comparison.without_rag}
            </div>

            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
              <strong>Limitación observada:</strong> depende exclusivamente de la memoria
              de entrenamiento del modelo; no puede comprobar fechas exactas del
              Calendario 2026 ni citar páginas oficiales de la DIAN.
            </div>
          </article>

          {/* Columna derecha: Pipeline RAG completo */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-1 text-xs font-semibold tracking-wider text-emerald-300 uppercase">
              <ShieldCheck className="h-4 w-4" />
              <span>TributaRAG (Multi-Query + Híbrido RRF + Pydantic + Grounding)</span>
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
