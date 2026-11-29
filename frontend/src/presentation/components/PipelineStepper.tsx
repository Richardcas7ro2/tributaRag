/**
 * Componente presentacional: indicador horizontal silencioso de progreso del pipeline RAG.
 *
 * Muestra las 4 etapas de ejecución en una línea sobria de grafito mate sin
 * animaciones llamativas ni sombras de neón.
 */

import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";

interface PipelineStepperProps {
  activeStage: number;
  includeEvaluation: boolean;
}

const STAGES = [
  { id: 1, title: "Multi-Query", subtitle: "3 variantes" },
  { id: 2, title: "Híbrido RRF", subtitle: "MMR + Sim" },
  { id: 3, title: "Generación", subtitle: "Pydantic v2" },
  { id: 4, title: "Grounding", subtitle: "Auditoría" },
] as const;

export function PipelineStepper({ activeStage, includeEvaluation }: PipelineStepperProps) {
  const visibleStages = includeEvaluation ? STAGES : STAGES.slice(0, 3);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="matte-surface rounded-lg p-3.5"
    >
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="font-medium text-[#D5D8DE]">
          Procesando consulta en pipeline RAG
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#818CF8]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Ejecutando
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {visibleStages.map((stage) => {
          const isDone = activeStage > stage.id;
          const isCurrent = activeStage === stage.id;

          return (
            <div
              key={stage.id}
              className={`rounded-md border px-3 py-2 transition-colors duration-150 ${
                isCurrent
                  ? "border-[#5E6AD2]/50 bg-[#5E6AD2]/10"
                  : isDone
                    ? "border-emerald-500/25 bg-emerald-500/[0.06]"
                    : "border-white/[0.05] bg-white/[0.02] opacity-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] text-[#8A8F98]">
                  0{stage.id}
                </span>
                {isDone && <Check className="h-3 w-3 text-emerald-400" />}
                {isCurrent && (
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#818CF8]" />
                )}
              </div>
              <p className="mt-1 text-xs font-medium text-[#EDEEF0]">{stage.title}</p>
              <p className="text-[11px] text-[#7A808B]">{stage.subtitle}</p>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
