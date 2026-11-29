/**
 * Componente presentacional: línea discreta de auditoría Grounding estilo Linear.
 *
 * Muestra el puntaje validado, la barra de progreso mate y la justificación sin
 * bordes pesados ni brillo decorativo.
 */

import { ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";

import type { GroundingEvaluation } from "../../domain/types/rag";

interface ConfidenceBadgeProps {
  evaluation: GroundingEvaluation;
}

const STYLE_BY_LEVEL = {
  alta: {
    container: "border-emerald-500/20 bg-emerald-500/[0.06]",
    accent: "text-emerald-300",
    bar: "bg-emerald-400",
    label: "Fidelidad alta",
    Icon: ShieldCheck,
  },
  media: {
    container: "border-amber-500/20 bg-amber-500/[0.06]",
    accent: "text-amber-300",
    bar: "bg-amber-400",
    label: "Fidelidad media",
    Icon: ShieldQuestion,
  },
  baja: {
    container: "border-rose-500/20 bg-rose-500/[0.06]",
    accent: "text-rose-300",
    bar: "bg-rose-400",
    label: "Fidelidad baja",
    Icon: ShieldAlert,
  },
} as const;

export function ConfidenceBadge({ evaluation }: ConfidenceBadgeProps) {
  const style = STYLE_BY_LEVEL[evaluation.nivel_confianza];
  const Icon = style.Icon;
  const percentage = Math.round(evaluation.puntaje_fidelidad * 100);

  return (
    <div className={`rounded-lg border px-3.5 py-2.5 ${style.container}`}>
      <div className="flex items-center justify-between gap-3">
        <div className={`flex items-center gap-2 text-xs font-medium ${style.accent}`}>
          <Icon className="h-3.5 w-3.5 shrink-0" />
          <span>Auditoría Grounding · {style.label}</span>
        </div>
        <span className={`font-mono-tech text-xs font-semibold ${style.accent}`}>
          {percentage}%
        </span>
      </div>

      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[#A8AEB8]">
        {evaluation.justificacion}
      </p>
    </div>
  );
}
