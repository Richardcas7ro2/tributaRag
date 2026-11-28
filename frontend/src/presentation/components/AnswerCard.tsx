/**
 * Componente presentacional: tarjeta de respuesta estructurada Pydantic v2.
 *
 * Renderiza cada campo garantizado por `TaxAnswerSchema`:
 * - Resumen ejecutivo destacado
 * - Alerta transparente si `informacion_suficiente === false`
 * - Puntos clave accionables
 * - Respuesta detallada
 * - Chips de citación clickeables que resaltan el fragmento exacto en el Inspector
 * - Badge de fidelidad (`ConfidenceBadge`) y métricas de latencia
 */

import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BookOpenCheck,
  Check,
  Clock,
  FileText,
  Sparkles,
} from "lucide-react";

import type { QueryResponse } from "../../domain/types/rag";
import { ConfidenceBadge } from "./ConfidenceBadge";

interface AnswerCardProps {
  response: QueryResponse;
  isSelected?: boolean;
  onSelectTurn?: () => void;
  onCitationClick?: (fragmentNumber: number) => void;
  onInspectTrace?: (traceId: string) => void;
}

export function AnswerCard({
  response,
  isSelected = false,
  onSelectTurn,
  onCitationClick,
  onInspectTrace,
}: AnswerCardProps) {
  const { answer, evaluation, latency_ms: latencyMs } = response;

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      onClick={onSelectTurn}
      className={`glass-panel rounded-2xl p-5 transition-all ${
        isSelected
          ? "border-amber-400/40 shadow-[0_0_32px_rgba(212,175,55,0.08)]"
          : "hover:border-slate-700/80"
      }`}
    >
      {/* Encabezado de metadatos y estado documental */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-200 uppercase">
              Respuesta Fundamentada DIAN
            </p>
            <p className="font-mono-tech text-[11px] text-slate-400">
              {response.chunks.length} fragmentos · {response.expanded_queries.length} sub-consultas
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {response.trace_id && onInspectTrace && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onInspectTrace(response.trace_id!);
              }}
              className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-200 transition hover:border-violet-400/70 hover:bg-violet-500/20"
            >
              <Activity className="h-3 w-3 text-violet-300" />
              <span>Ver Rayos X</span>
            </button>
          )}
          <span className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-[11px] text-slate-300">
            <Clock className="h-3 w-3 text-amber-400" />
            {(latencyMs / 1000).toFixed(2)}s
          </span>
        </div>
      </div>

      {/* Aviso explícito cuando el modelo indica falta de evidencia suficiente */}
      {!answer.informacion_suficiente && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            <strong>Cobertura parcial o fuera de base documental:</strong> los PDFs
            oficiales indexados no contienen información completa para responder esta
            consulta sin especular.
          </p>
        </div>
      )}

      {/* Bloque 1: Resumen ejecutivo */}
      <div className="rounded-xl border border-amber-400/20 bg-gradient-to-br from-amber-400/10 via-slate-900/40 to-transparent p-4">
        <p className="font-mono-tech mb-1 text-[10px] font-semibold tracking-widest text-amber-300 uppercase">
          Resumen Ejecutivo
        </p>
        <p className="text-sm font-medium leading-relaxed text-slate-100">
          {answer.resumen_ejecutivo}
        </p>
      </div>

      {/* Bloque 2: Puntos clave accionables */}
      {answer.puntos_clave.length > 0 && (
        <div className="mt-4">
          <p className="font-mono-tech mb-2 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
            Puntos Clave Verificados
          </p>
          <ul className="space-y-1.5">
            {answer.puntos_clave.map((point, index) => (
              <li
                key={`${index}-${point.slice(0, 16)}`}
                className="flex items-start gap-2 text-sm text-slate-200"
              >
                <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                  <Check className="h-2.5 w-2.5" />
                </span>
                <span className="leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Bloque 3: Explicación detallada */}
      <div className="mt-4">
        <p className="font-mono-tech mb-1.5 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
          Análisis Detallado
        </p>
        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">
          {answer.respuesta_detallada}
        </p>
      </div>

      {/* Bloque 4: Citas verificables clickeables */}
      {answer.citas.length > 0 && (
        <div className="mt-4 border-t border-slate-800/80 pt-4">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            <BookOpenCheck className="h-3.5 w-3.5 text-amber-400" />
            <span>Fuentes Citadas (clic para inspeccionar el fragmento exacto)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {answer.citas.map((citation, idx) => (
              <button
                key={`${citation.fragmento}-${idx}`}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onCitationClick?.(citation.fragmento);
                }}
                className="group inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-left text-xs text-slate-200 transition hover:border-amber-400/60 hover:bg-amber-400/10"
                title={citation.extracto_relevante}
              >
                <FileText className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-mono-tech font-semibold text-amber-300">
                  #{citation.fragmento}
                </span>
                <span className="max-w-[190px] truncate">{citation.fuente}</span>
                <span className="font-mono-tech text-[11px] text-slate-400">
                  p. {citation.pagina}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bloque 5: Evaluador de Fidelidad (Grounding Check) */}
      {evaluation && (
        <div className="mt-4">
          <ConfidenceBadge evaluation={evaluation} />
        </div>
      )}
    </motion.article>
  );
}
