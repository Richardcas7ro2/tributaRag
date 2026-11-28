/**
 * Vista de Observabilidad (`TracesPage`): Panel "Rayos X" estilo Logfire / LangSmith.
 *
 * Permite auditar el recorrido exacto de cada consulta en TributaRAG:
 * - Línea de tiempo tipo Waterfall con duración proporcional por span (en ms).
 * - Inspector interactivo por etapa: vector de embedding generado (dimensiones,
 *   norma L2 y primeros 8 valores), consultas a ChromaDB y respuesta cruda,
 *   fusión RRF, prompts completos enviados al LLM y JSON validado por Pydantic.
 */

import { motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  Clock,
  Cpu,
  Database,
  FileCheck2,
  GitMerge,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";

import { useTraces } from "../../application/hooks/useTraces";
import type { TraceSpan } from "../../domain/types/rag";
import { PhaseGuideCard } from "../components/PhaseGuideCard";

interface TracesPageProps {
  focusedTraceId: string | null;
}

const SPAN_STYLES: Record<
  string,
  { badge: string; bar: string; label: string; Icon: typeof Activity }
> = {
  validation: {
    badge: "bg-slate-700/60 text-slate-200 border-slate-600/60",
    bar: "bg-slate-400",
    label: "Validación",
    Icon: FileCheck2,
  },
  multi_query: {
    badge: "bg-violet-500/15 text-violet-300 border-violet-500/35",
    bar: "bg-violet-400",
    label: "Multi-Query",
    Icon: Search,
  },
  embedding: {
    badge: "bg-amber-400/15 text-amber-300 border-amber-400/35",
    bar: "bg-amber-400",
    label: "Embedding",
    Icon: Cpu,
  },
  retrieval: {
    badge: "bg-sky-500/15 text-sky-300 border-sky-500/35",
    bar: "bg-sky-400",
    label: "ChromaDB",
    Icon: Database,
  },
  fusion: {
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
    bar: "bg-emerald-400",
    label: "Fusión RRF",
    Icon: GitMerge,
  },
  llm_generation: {
    badge: "bg-amber-500/20 text-amber-200 border-amber-400/45",
    bar: "bg-gradient-to-r from-amber-400 to-amber-500",
    label: "LLM Gen",
    Icon: Sparkles,
  },
  evaluation: {
    badge: "bg-teal-500/15 text-teal-300 border-teal-500/35",
    bar: "bg-teal-400",
    label: "Grounding",
    Icon: FileCheck2,
  },
  llm_direct: {
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/35",
    bar: "bg-rose-400",
    label: "Sin RAG",
    Icon: Sparkles,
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
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-panel space-y-4 rounded-2xl p-5"
    >
      {/* Cabecera del span seleccionado */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`font-mono-tech rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${style.badge}`}
          >
            {style.label}
          </span>
          <h4 className="text-sm font-semibold text-slate-100">{span.name}</h4>
        </div>

        <div className="font-mono-tech flex items-center gap-3 text-[11px] text-slate-400">
          <span>Inicio: +{formatDuration(span.start_offset_ms)}</span>
          <span className="text-amber-300">Duración: {formatDuration(span.duration_ms)}</span>
        </div>
      </div>

      {/* Metadatos clave (modelo, esquema Pydantic, colección, etc.) */}
      {Object.keys(span.metadata).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(span.metadata).map(([key, value]) => (
            <span
              key={key}
              className="font-mono-tech rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300"
            >
              <span className="text-slate-500">{key}:</span> {String(value)}
            </span>
          ))}
        </div>
      )}

      {/* Visualización dedicada para vectores de embedding */}
      {vectorPreview && (
        <div className="rounded-xl border border-amber-400/25 bg-amber-400/5 p-3.5">
          <p className="font-mono-tech mb-2 text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
            Vector Embedding Generado · {String(span.outputs.dimensions)} dimensiones · Norma L2{" "}
            {String(span.outputs.l2_norm)}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {vectorPreview.map((val, idx) => (
              <span
                key={idx}
                className="font-mono-tech rounded bg-slate-950/90 px-2 py-1 text-[11px] text-amber-200"
              >
                [{idx}] {val}
              </span>
            ))}
            <span className="font-mono-tech self-center px-1 text-[11px] text-slate-500">
              ... ({Number(span.outputs.dimensions) - vectorPreview.length} valores más)
            </span>
          </div>
        </div>
      )}

      {/* Comparativa Entrada vs Salida del paso */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <p className="font-mono-tech mb-1.5 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
            Input (Qué entró / Prompt enviado)
          </p>
          <pre className="font-mono-tech max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-800/90 bg-slate-950/80 p-3 text-[11px] leading-relaxed text-slate-300">
            {JSON.stringify(span.inputs, null, 2)}
          </pre>
        </div>

        <div>
          <p className="font-mono-tech mb-1.5 text-[10px] font-semibold tracking-widest text-emerald-300/90 uppercase">
            Output (Qué respondió la base / LLM)
          </p>
          <pre className="font-mono-tech max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-800/90 bg-slate-950/80 p-3 text-[11px] leading-relaxed text-emerald-200/90">
            {JSON.stringify(span.outputs, null, 2)}
          </pre>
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
    <div className="space-y-6">
      {/* Cabecera del panel Rayos X */}
      <section className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div>
          <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-[11px] font-medium text-violet-300">
            <Activity className="h-3.5 w-3.5" />
            Observabilidad Waterfall · Estilo Logfire / LangSmith
          </span>
          <h2 className="font-display mt-3 text-2xl font-semibold text-slate-50">
            Rayos X de Consultas RAG
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Inspecciona el recorrido completo de cada petición: embeddings generados,
            búsquedas MMR/Similarity en ChromaDB, fusión RRF, prompts enviados al LLM y
            JSON validado por Pydantic.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-500"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Actualizar</span>
          </button>

          {traces.length > 0 && (
            <button
              type="button"
              onClick={() => void clearAll()}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpiar Trazas</span>
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>{error}</p>
        </div>
      )}

      {traces.length === 0 && !isLoading ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-3xl p-12 text-center">
          <Activity className="h-10 w-10 text-amber-300/70" />
          <h3 className="font-display mt-4 text-xl font-semibold text-slate-100">
            Aún no hay trazas registradas
          </h3>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            Ejecuta una pregunta en <strong>Asistente RAG</strong> o en{" "}
            <strong>Sin RAG vs. Con RAG</strong> y regresa aquí para inspeccionar el
            waterfall completo paso a paso.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Columna izquierda fija: historial compacto + Guía Didáctica de la fase activa */}
          <aside className="lg:col-span-4">
            <div className="space-y-4 lg:sticky lg:top-24">
              {/* Narrativa pedagógica sincronizada con el span seleccionado */}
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

              {/* Selector compacto de ejecuciones recientes */}
              <div className="space-y-2">
                <p className="font-mono-tech px-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Ejecuciones Recientes ({traces.length})
                </p>
                <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                  {traces.map((trace) => {
                    const selected = activeTrace?.trace_id === trace.trace_id;
                    return (
                      <button
                        key={trace.trace_id}
                        type="button"
                        onClick={() => setSelectedTraceId(trace.trace_id)}
                        className={`w-full rounded-xl border p-3 text-left transition-all ${
                          selected
                            ? "border-amber-400/55 bg-amber-400/10 shadow-[0_0_24px_rgba(212,175,55,0.1)]"
                            : "glass-panel hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tech text-[10px] font-semibold text-amber-300">
                            #{trace.trace_id}
                          </span>
                          <span className="font-mono-tech inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <Clock className="h-3 w-3" />
                            {formatDuration(trace.total_duration_ms)}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-100">
                          {trace.question}
                        </p>
                        <div className="font-mono-tech mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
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
            </div>
          </aside>

          {/* Columna derecha: Waterfall + Inspector del span seleccionado */}
          {activeTrace && (
            <section className="space-y-5 lg:col-span-8">
              {/* Gráfico Waterfall proporcional */}
              <div className="glass-panel rounded-2xl p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div>
                    <p className="font-mono-tech text-[10px] font-semibold tracking-widest text-amber-300 uppercase">
                      Waterfall de Ejecución · Traza #{activeTrace.trace_id}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-100">
                      {activeTrace.question}
                    </p>
                  </div>
                  <span className="font-mono-tech rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                    Total: {formatDuration(activeTrace.total_duration_ms)}
                  </span>
                </div>

                <div className="space-y-2">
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
                        className={`grid w-full grid-cols-12 items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                          isSelected
                            ? "border-amber-400/55 bg-amber-400/10"
                            : "border-slate-800/70 bg-slate-900/45 hover:border-slate-700"
                        }`}
                      >
                        <div className="col-span-5 flex items-center gap-2 overflow-hidden">
                          <span
                            className={`font-mono-tech shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase ${style.badge}`}
                          >
                            {style.label}
                          </span>
                          <span className="truncate text-xs font-medium text-slate-200">
                            {span.name}
                          </span>
                        </div>

                        {/* Barra temporal proporcional */}
                        <div className="col-span-5 h-3 rounded-full bg-slate-950/90 p-0.5">
                          <div
                            className={`h-full rounded-full ${style.bar}`}
                            style={{
                              marginLeft: `${leftPct}%`,
                              width: `${Math.min(100 - leftPct, widthPct)}%`,
                            }}
                          />
                        </div>

                        <div className="font-mono-tech col-span-2 text-right text-[11px] text-slate-300">
                          {formatDuration(span.duration_ms)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Inspector detallado del span seleccionado */}
              {activeSpan && <SpanDetailInspector span={activeSpan} />}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
