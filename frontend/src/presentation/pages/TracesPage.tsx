/**
 * Vista de Observabilidad (`TracesPage`): Rayos X estilo Linear con titular metálico,
 * SpotlightCard en paneles y Guía Didáctica fija paso a paso.
 */

import { motion } from "framer-motion";
import { Activity, AlertCircle, Clock, RefreshCw, Trash2 } from "lucide-react";

import { useTraces } from "../../application/hooks/useTraces";
import type { TraceSpan } from "../../domain/types/rag";
import { PhaseGuideCard } from "../components/PhaseGuideCard";
import { SpotlightCard } from "../components/SpotlightCard";

interface TracesPageProps {
  focusedTraceId: string | null;
}

const SPAN_STYLES: Record<string, { badge: string; bar: string; label: string }> = {
  validation: {
    badge: "text-[#A8AEB8] border-white/[0.1] bg-white/[0.04]",
    bar: "bg-[#6E7480]",
    label: "Validación",
  },
  multi_query: {
    badge: "text-[#A5B4FC] border-[#5E6AD2]/35 bg-[#5E6AD2]/15",
    bar: "bg-[#5E6AD2]",
    label: "Multi-Query",
  },
  embedding: {
    badge: "text-amber-300 border-amber-500/30 bg-amber-500/10",
    bar: "bg-amber-400",
    label: "Embedding",
  },
  retrieval: {
    badge: "text-sky-300 border-sky-500/30 bg-sky-500/10",
    bar: "bg-sky-400",
    label: "ChromaDB",
  },
  fusion: {
    badge: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
    bar: "bg-emerald-400",
    label: "Fusión RRF",
  },
  llm_generation: {
    badge: "text-indigo-200 border-indigo-400/35 bg-indigo-500/15",
    bar: "bg-[#818CF8]",
    label: "LLM Gen",
  },
  evaluation: {
    badge: "text-teal-300 border-teal-500/30 bg-teal-500/10",
    bar: "bg-teal-400",
    label: "Grounding",
  },
  llm_direct: {
    badge: "text-rose-300 border-rose-500/30 bg-rose-500/10",
    bar: "bg-rose-400",
    label: "Sin RAG",
  },
};

function formatDuration(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`;
  return `${ms}ms`;
}

function SpanDetailInspector({ span }: { span: TraceSpan }) {
  const style = SPAN_STYLES[span.kind] ?? SPAN_STYLES.validation;
  const vectorPreview = Array.isArray(span.outputs.vector_preview_first_8)
    ? (span.outputs.vector_preview_first_8 as number[])
    : null;

  return (
    <motion.div
      key={span.span_id}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="matte-surface overflow-hidden rounded-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-white/[0.02] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span
            className={`rounded border px-2 py-0.5 text-[10px] font-medium ${style.badge}`}
          >
            {style.label}
          </span>
          <h4 className="text-xs font-semibold text-white">{span.name}</h4>
        </div>

        <div className="font-mono-tech flex items-center gap-3 text-[11px] text-[#7A808B]">
          <span>+{formatDuration(span.start_offset_ms)}</span>
          <span className="text-[#F3F4F6]">{formatDuration(span.duration_ms)}</span>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {Object.keys(span.metadata).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(span.metadata).map(([key, value]) => (
              <span
                key={key}
                className="font-mono-tech rounded-md border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 text-[11px] text-[#C9CDD4]"
              >
                <span className="text-[#6C727F]">{key}:</span> {String(value)}
              </span>
            ))}
          </div>
        )}

        {vectorPreview && (
          <div className="rounded-lg border border-amber-500/25 bg-amber-500/[0.06] p-3.5">
            <p className="font-mono-tech mb-2 text-[11px] text-amber-300">
              Vector embedding · {String(span.outputs.dimensions)} dims · Norma L2{" "}
              {String(span.outputs.l2_norm)}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {vectorPreview.map((val, idx) => (
                <span
                  key={idx}
                  className="font-mono-tech rounded border border-white/[0.08] bg-[#0A0B0E] px-2 py-0.5 text-[11px] text-amber-200"
                >
                  [{idx}] {val}
                </span>
              ))}
              <span className="font-mono-tech self-center px-1 text-[11px] text-[#7A808B]">
                ... (+{Number(span.outputs.dimensions) - vectorPreview.length})
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-[#8B92A0]">
              Input (Qué entró / Prompt enviado)
            </p>
            <pre className="font-mono-tech max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-[#08090C] p-3.5 text-[11px] leading-relaxed text-[#D1D5DB]">
              {JSON.stringify(span.inputs, null, 2)}
            </pre>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-medium text-emerald-300/90">
              Output (Qué respondió la base / LLM)
            </p>
            <pre className="font-mono-tech max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-[#08090C] p-3.5 text-[11px] leading-relaxed text-emerald-200/90">
              {JSON.stringify(span.outputs, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function TracesPage({ focusedTraceId }: TracesPageProps) {
  const {
    traces,
    activeTrace,
    activeSpan,
    isLoading,
    error,
    setSelectedTraceId,
    setSelectedSpanId,
    refresh,
    clearAll,
  } = useTraces(focusedTraceId);

  return (
    <div className="mx-auto max-w-[1320px] space-y-7 px-6 py-9">
      {/* Encabezado con titular metálico */}
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-6"
      >
        <div>
          <h2 className="linear-heading text-3xl font-semibold leading-tight sm:text-[34px]">
            Rayos X de consultas RAG
          </h2>
          <p className="mt-2 max-w-[66ch] text-[15px] leading-relaxed text-[#8B92A0]">
            Inspecciona el recorrido completo de cada petición: embeddings, búsquedas en
            ChromaDB, fusión RRF, prompts enviados al LLM y JSON validado por Pydantic.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isLoading}
            className="linear-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium text-[#D1D5DB] hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Actualizar</span>
          </button>

          {traces.length > 0 && (
            <button
              type="button"
              onClick={() => void clearAll()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/[0.08] px-3.5 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/15"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpiar trazas</span>
            </button>
          )}
        </div>
      </motion.section>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>{error}</p>
        </div>
      )}

      {traces.length === 0 && !isLoading ? (
        <SpotlightCard className="flex flex-col items-center justify-center rounded-xl p-14 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#8B95F2]">
            <Activity className="h-5 w-5" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-[#F3F4F6]">
            Aún no hay trazas registradas
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#8B92A0]">
            Ejecuta una pregunta en <strong>Asistente RAG</strong> o en{" "}
            <strong>Sin RAG vs. Con RAG</strong> y regresa aquí para inspeccionar el
            waterfall completo paso a paso.
          </p>
        </SpotlightCard>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Columna izquierda fija: Ejecuciones recientes arriba + Guía Didáctica abajo */}
          <aside className="lg:col-span-4">
            <div className="space-y-4 lg:sticky lg:top-6">
              <div className="matte-surface overflow-hidden rounded-xl">
                <div className="border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
                  <p className="text-xs font-medium text-[#A1A8B5]">
                    Ejecuciones recientes ({traces.length})
                  </p>
                </div>
                <div className="max-h-56 divide-y divide-white/[0.05] overflow-y-auto">
                  {traces.map((trace) => {
                    const selected = activeTrace?.trace_id === trace.trace_id;
                    return (
                      <button
                        key={trace.trace_id}
                        type="button"
                        onClick={() => setSelectedTraceId(trace.trace_id)}
                        className={`w-full px-4 py-2.5 text-left transition-colors ${
                          selected ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tech text-[10px] text-[#8B95F2]">
                            #{trace.trace_id}
                          </span>
                          <span className="font-mono-tech inline-flex items-center gap-1 text-[10px] text-[#7A808B]">
                            <Clock className="h-3 w-3" />
                            {formatDuration(trace.total_duration_ms)}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-[#E5E7EB]">
                          {trace.question}
                        </p>
                        <div className="font-mono-tech mt-1 flex items-center justify-between text-[10px] text-[#6C727F]">
                          <span>{trace.spans.length} spans</span>
                          <span
                            className={
                              trace.status === "ok" ? "text-emerald-400" : "text-rose-400"
                            }
                          >
                            {trace.status.toUpperCase()}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeTrace && activeSpan && (
                <PhaseGuideCard
                  span={activeSpan}
                  spanIndex={Math.max(
                    0,
                    activeTrace.spans.findIndex((s) => s.span_id === activeSpan.span_id),
                  )}
                  totalSpans={activeTrace.spans.length}
                  onPrevious={() => {
                    const idx = activeTrace.spans.findIndex(
                      (s) => s.span_id === activeSpan.span_id,
                    );
                    if (idx > 0) {
                      setSelectedSpanId(activeTrace.spans[idx - 1].span_id);
                    }
                  }}
                  onNext={() => {
                    const idx = activeTrace.spans.findIndex(
                      (s) => s.span_id === activeSpan.span_id,
                    );
                    if (idx >= 0 && idx < activeTrace.spans.length - 1) {
                      setSelectedSpanId(activeTrace.spans[idx + 1].span_id);
                    }
                  }}
                />
              )}
            </div>
          </aside>

          {/* Columna derecha */}
          {activeTrace && (
            <section className="space-y-5 lg:col-span-8">
              <div className="matte-surface overflow-hidden rounded-xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-white/[0.02] px-5 py-3.5">
                  <div>
                    <p className="font-mono-tech text-[10px] text-[#7A808B]">
                      Traza #{activeTrace.trace_id}
                    </p>
                    <h3 className="mt-0.5 text-xs font-semibold text-white">
                      {activeTrace.question}
                    </h3>
                  </div>
                  <span className="font-mono-tech rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                    Total: {formatDuration(activeTrace.total_duration_ms)}
                  </span>
                </div>

                <div className="divide-y divide-white/[0.05]">
                  {activeTrace.spans.map((span) => {
                    const style = SPAN_STYLES[span.kind] ?? SPAN_STYLES.validation;
                    const total = Math.max(1, activeTrace.total_duration_ms);
                    const leftPct = Math.min(96, (span.start_offset_ms / total) * 100);
                    const widthPct = Math.max(2, (span.duration_ms / total) * 100);
                    const isSelected = activeSpan?.span_id === span.span_id;

                    return (
                      <button
                        key={span.span_id}
                        type="button"
                        onClick={() => setSelectedSpanId(span.span_id)}
                        className={`grid w-full grid-cols-12 items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                          isSelected ? "bg-white/[0.06]" : "hover:bg-white/[0.025]"
                        }`}
                      >
                        <div className="col-span-5 flex items-center gap-2 overflow-hidden">
                          <span
                            className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium ${style.badge}`}
                          >
                            {style.label}
                          </span>
                          <span
                            className={`truncate text-xs ${
                              isSelected ? "font-semibold text-white" : "text-[#C9CDD4]"
                            }`}
                          >
                            {span.name}
                          </span>
                        </div>

                        <div className="col-span-5 h-2 rounded-full bg-white/[0.06] p-0.5">
                          <div
                            className={`h-full rounded-full ${style.bar}`}
                            style={{
                              marginLeft: `${leftPct}%`,
                              width: `${Math.min(100 - leftPct, widthPct)}%`,
                            }}
                          />
                        </div>

                        <div className="font-mono-tech col-span-2 text-right text-[11px] text-[#A1A8B5]">
                          {formatDuration(span.duration_ms)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeSpan && <SpanDetailInspector span={activeSpan} />}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
