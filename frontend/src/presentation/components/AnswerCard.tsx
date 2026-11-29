/**
 * Componente presentacional: respuesta estructurada Pydantic v2 sin encierro de cajas.
 *
 * Siguiendo el patrón Linear/Perplexity, la respuesta fluye directamente sobre el
 * lienzo grafito `#0E0F12` con tipografía limpia, viñetas claras, citas compactas
 * interactivas, acción discreta "Ver Rayos X" y auditoría Grounding al cierre.
 */

import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Check,
  Clock,
  FileText,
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
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      onClick={onSelectTurn}
      className={`space-y-4 py-1 transition-opacity ${
        isSelected ? "opacity-100" : "opacity-90 hover:opacity-100"
      }`}
    >
      {/* Cabecera discreta de una sola línea */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7A808B]">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#5E6AD2]" />
          <span className="font-medium text-[#A8AEB8]">Respuesta sintetizada DIAN</span>
          <span>·</span>
          <span className="font-mono-tech text-[11px]">
            {response.chunks.length} fragmentos · {response.expanded_queries.length} sub-consultas
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-tech inline-flex items-center gap-1 text-[11px]">
            <Clock className="h-3 w-3" />
            {(latencyMs / 1000).toFixed(2)}s
          </span>
          {response.trace_id && onInspectTrace && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onInspectTrace(response.trace_id!);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#818CF8] transition-colors hover:text-[#A5B4FC]"
            >
              <Activity className="h-3.5 w-3.5" />
              <span>Ver Rayos X →</span>
            </button>
          )}
        </div>
      </div>

      {/* Aviso explícito si falta cobertura documental */}
      {!answer.informacion_suficiente && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/25 bg-amber-500/[0.07] px-3.5 py-2.5 text-xs leading-relaxed text-amber-200/90">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <p>
            <strong>Cobertura parcial:</strong> los PDFs oficiales indexados no contienen
            información completa para responder esta consulta sin especular.
          </p>
        </div>
      )}

      {/* Resumen ejecutivo fluido directo sobre el fondo */}
      <p className="max-w-[72ch] text-[15px] font-medium leading-[1.65] text-[#EDEEF0]">
        {answer.resumen_ejecutivo}
      </p>

      {/* Puntos clave verificados */}
      {answer.puntos_clave.length > 0 && (
        <ul className="space-y-2 pt-0.5">
          {answer.puntos_clave.map((point, index) => (
            <li
              key={`${index}-${point.slice(0, 16)}`}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-[#C9CDD4]"
            >
              <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="max-w-[70ch]">{point}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Análisis detallado en bloque sutil mate */}
      {answer.respuesta_detallada && (
        <div className="matte-surface rounded-lg px-4 py-3.5">
          <p className="max-w-[72ch] whitespace-pre-line text-[13.5px] leading-[1.65] text-[#A8AEB8]">
            {answer.respuesta_detallada}
          </p>
        </div>
      )}

      {/* Citas verificables en una fila compacta */}
      {answer.citas.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {answer.citas.map((citation, idx) => (
            <button
              key={`${citation.fragmento}-${idx}`}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onCitationClick?.(citation.fragmento);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#16181D] px-2.5 py-1 text-xs text-[#C9CDD4] transition-colors hover:border-[#5E6AD2]/60 hover:bg-[#5E6AD2]/10 hover:text-white"
              title={citation.extracto_relevante}
            >
              <FileText className="h-3 w-3 text-[#818CF8]" />
              <span className="font-mono-tech text-[11px] font-semibold text-[#818CF8]">
                [{citation.fragmento}]
              </span>
              <span className="max-w-[180px] truncate">{citation.fuente}</span>
              <span className="font-mono-tech text-[11px] text-[#7A808B]">
                p. {citation.pagina}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Evaluador Grounding */}
      {evaluation && <ConfidenceBadge evaluation={evaluation} />}
    </motion.article>
  );
}
