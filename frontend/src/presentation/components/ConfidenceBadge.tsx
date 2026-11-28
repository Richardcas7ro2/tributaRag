/**
 * Componente presentacional: indicador visual de fidelidad (Grounding Evaluation).
 *
 * Muestra el puntaje validado por Pydantic (`puntaje_fidelidad`), el nivel de
 * confianza (`alta`, `media`, `baja`) y la justificación del auditor RAG.
 */

import { ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";

import type { GroundingEvaluation } from "../../domain/types/rag";

interface ConfidenceBadgeProps {
  evaluation: GroundingEvaluation;
}

const STYLE_BY_LEVEL = {
  alta: {
    container: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    bar: "bg-emerald-400",
    label: "Fidelidad Alta",
    Icon: ShieldCheck,
  },
  media: {
    container: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    bar: "bg-amber-400",
    label: "Fidelidad Media",
    Icon: ShieldQuestion,
  },
  baja: {
    container: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    bar: "bg-rose-400",
    label: "Fidelidad Baja",
    Icon: ShieldAlert,
  },
} as const;

export function ConfidenceBadge({ evaluation }: ConfidenceBadgeProps) {
  const style = STYLE_BY_LEVEL[evaluation.nivel_confianza];
  const Icon = style.Icon;
  const percentage = Math.round(evaluation.puntaje_fidelidad * 100);

  return (
    <div className={`rounded-xl border px-3.5 py-2.5 ${style.container}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
          <Icon className="h-4 w-4 shrink-0" />
          <span>{style.label}</span>
        </div>
        <span className="font-mono-tech text-xs font-semibold">{percentage}%</span>
      </div>

      {/* Barra de progreso proporcional al puntaje de fidelidad */}
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/70">
        <div
          className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-300/90">
        {evaluation.justificacion}
      </p>
    </div>
  );
}
