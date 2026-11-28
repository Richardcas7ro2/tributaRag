/**
 * Componente presentacional: Inspector lateral de Evidencia Documental.
 *
 * Cumple directamente con el criterio de evaluación "capacidad para explicar qué
 * información fue recuperada": muestra las 3 sub-consultas Multi-Query y los
 * fragmentos exactos (archivo PDF, página, estrategias MMR/Similarity y score RRF).
 */

import { motion } from "framer-motion";
import { FileSearch, Layers, Search, Sparkles } from "lucide-react";

import type { ChatTurn } from "../../domain/types/rag";

interface EvidencePanelProps {
  activeTurn: ChatTurn | null;
  highlightedFragment: number | null;
  onSelectFragment: (fragmentNumber: number) => void;
}

export function EvidencePanel({
  activeTurn,
  highlightedFragment,
  onSelectFragment,
}: EvidencePanelProps) {
  if (!activeTurn) {
    return (
      <aside className="glass-panel flex h-full flex-col items-center justify-center rounded-2xl p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-400/10 text-amber-300">
          <FileSearch className="h-6 w-6" />
        </div>
        <h3 className="font-display mt-4 text-lg font-semibold text-slate-100">
          Inspector de Evidencia RAG
        </h3>
        <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
          Realiza una consulta tributaria para inspeccionar las 3 variantes Multi-Query,
          el puntaje Reciprocal Rank Fusion (RRF) y los fragmentos exactos recuperados de
          los PDFs de la DIAN.
        </p>
      </aside>
    );
  }

  const { expanded_queries: expandedQueries, chunks } = activeTurn.response;

  return (
    <aside className="glass-panel flex h-full flex-col overflow-hidden rounded-2xl">
      {/* Cabecera del inspector */}
      <div className="border-b border-slate-800/80 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-amber-400" />
          <h3 className="text-xs font-semibold tracking-wider text-slate-100 uppercase">
            Inspector de Evidencia
          </h3>
        </div>
        <p className="mt-1 line-clamp-1 text-xs text-slate-400">{activeTurn.question}</p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Sección 1: Variantes generadas por Multi-Query */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-amber-300/90 uppercase">
            <Search className="h-3.5 w-3.5" />
            <span>Expansión Multi-Query ({expandedQueries.length})</span>
          </div>
          <ul className="space-y-1.5">
            {expandedQueries.map((subQuery, idx) => (
              <li
                key={`${idx}-${subQuery.slice(0, 12)}`}
                className="rounded-lg border border-slate-800/90 bg-slate-900/70 px-3 py-2 text-xs text-slate-300"
              >
                <span className="font-mono-tech mr-2 text-[10px] font-semibold text-amber-400">
                  Q{idx + 1}
                </span>
                {subQuery}
              </li>
            ))}
          </ul>
        </div>

        {/* Sección 2: Fragmentos exactos fusionados por RRF */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-emerald-300/90 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Fragmentos Recuperados ({chunks.length})</span>
          </div>

          <div className="space-y-3">
            {chunks.map((chunk) => {
              const isHighlighted = highlightedFragment === chunk.fragmento;
              return (
                <motion.div
                  key={`${chunk.fragmento}-${chunk.fuente}-${chunk.pagina}`}
                  layout
                  onClick={() => onSelectFragment(chunk.fragmento)}
                  className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                    isHighlighted
                      ? "border-amber-400/70 bg-amber-400/10 shadow-[0_0_24px_rgba(212,175,55,0.16)]"
                      : "border-slate-800/90 bg-slate-900/55 hover:border-slate-700"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tech rounded-md bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                      Fragmento #{chunk.fragmento}
                    </span>
                    <span className="font-mono-tech text-[10px] text-slate-400">
                      RRF {chunk.score_rrf.toFixed(4)}
                    </span>
                  </div>

                  <p className="mt-2 text-xs font-semibold text-slate-100">
                    {chunk.fuente}{" "}
                    <span className="font-mono-tech font-normal text-slate-400">
                      · Pág. {chunk.pagina}
                    </span>
                  </p>

                  {/* Etiquetas de estrategia (MMR / Similarity) */}
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {chunk.estrategias.map((strategy) => (
                      <span
                        key={strategy}
                        className={`font-mono-tech rounded px-1.5 py-0.5 text-[10px] uppercase ${
                          strategy === "mmr"
                            ? "bg-sky-500/15 text-sky-300"
                            : "bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {strategy}
                      </span>
                    ))}
                  </div>

                  <p className="mt-2.5 max-h-40 overflow-y-auto whitespace-pre-line rounded-lg bg-slate-950/60 p-2.5 text-xs leading-relaxed text-slate-300">
                    {chunk.contenido}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
