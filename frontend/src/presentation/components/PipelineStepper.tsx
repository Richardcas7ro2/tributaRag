/**
 * Componente presentacional: visualizador animado del flujo RAG en 4 etapas.
 *
 * Permite observar en vivo durante la demostración cómo avanza la consulta:
 * 1. Expansión Multi-Query (Pydantic)
 * 2. Búsqueda Híbrida MMR + Similarity (RRF)
 * 3. Generación Estructurada (LangChain + Pydantic)
 * 4. Auditoría de Fidelidad (Grounding Check)
 */

import { motion } from "framer-motion";
import { CheckCircle2, Database, FileCheck2, Loader2, Sparkles, Split } from "lucide-react";

interface PipelineStepperProps {
  activeStage: number;
  includeEvaluation: boolean;
}

const STAGES = [
  {
    id: 1,
    title: "Multi-Query",
    subtitle: "3 variantes tributarias",
    Icon: Split,
  },
  {
    id: 2,
    title: "Híbrido RRF",
    subtitle: "MMR 70% + Sim 30%",
    Icon: Database,
  },
  {
    id: 3,
    title: "Generación",
    subtitle: "Contrato Pydantic v2",
    Icon: Sparkles,
  },
  {
    id: 4,
    title: "Grounding",
    subtitle: "Auditoría de citas",
    Icon: FileCheck2,
  },
] as const;

export function PipelineStepper({ activeStage, includeEvaluation }: PipelineStepperProps) {
  const visibleStages = includeEvaluation ? STAGES : STAGES.slice(0, 3);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="glass-panel rounded-2xl p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="font-mono-tech text-[11px] font-medium tracking-widest text-amber-300/90 uppercase">
          Ejecutando Pipeline RAG — Single-Pass Retrieval
        </span>
        <span className="flex items-center gap-1.5 text-xs text-slate-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
          Procesando
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {visibleStages.map((stage) => {
          const isDone = activeStage > stage.id;
          const isCurrent = activeStage === stage.id;
          const Icon = stage.Icon;

          return (
            <div
              key={stage.id}
              className={`relative rounded-xl border p-3 transition-all duration-300 ${
                isCurrent
                  ? "border-amber-400/50 bg-amber-400/10 shadow-[0_0_24px_rgba(212,175,55,0.12)]"
                  : isDone
                    ? "border-emerald-500/35 bg-emerald-500/10"
                    : "border-slate-800/80 bg-slate-900/40 opacity-55"
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon
                  className={`h-4 w-4 ${
                    isCurrent
                      ? "text-amber-300"
                      : isDone
                        ? "text-emerald-400"
                        : "text-slate-500"
                  }`}
                />
                {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                {isCurrent && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                )}
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-100">{stage.title}</p>
              <p className="text-[11px] text-slate-400">{stage.subtitle}</p>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
