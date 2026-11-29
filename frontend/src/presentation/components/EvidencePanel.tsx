/**
 * Componente presentacional: Inspector derecho de evidencia estilo Linear (`#121316`).
 *
 * Separado por una única línea vertical de 1px sin tarjetas flotantes anidadas:
 * lista las 3 sub-consultas Multi-Query y los fragmentos recuperados con su
 * puntaje RRF y estrategias.
 */

import { FileSearch } from "lucide-react";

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
      <aside className="flex h-full flex-col items-center justify-center border-l border-white/[0.07] bg-[#121316] p-6 text-center">
        <FileSearch className="h-6 w-6 text-[#6E7480]" />
        <p className="mt-3 text-xs font-medium text-[#A8AEB8]">
          Evidencia documental
        </p>
        <p className="mt-1.5 max-w-[240px] text-xs leading-relaxed text-[#6E7480]">
          Al consultar verás aquí las 3 sub-consultas Multi-Query, los puntajes RRF y los
          fragmentos exactos recuperados de los PDFs DIAN.
        </p>
      </aside>
    );
  }

  const { expanded_queries: expandedQueries, chunks } = activeTurn.response;

  return (
    <aside className="flex h-full flex-col border-l border-white/[0.07] bg-[#121316]">
      {/* Encabezado limpio */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
        <span className="text-xs font-medium text-[#D5D8DE]">
          Evidencia documental
        </span>
        <span className="font-mono-tech text-[10px] text-[#7A808B]">
          Multi-Query · RRF
        </span>
      </div>

      <div className="flex-1 divide-y divide-white/[0.06] overflow-y-auto">
        {/* Bloque 1: Sub-consultas generadas */}
        <div className="p-4">
          <div className="mb-2.5 flex items-center justify-between text-[11px] text-[#7A808B]">
            <span className="font-medium text-[#A8AEB8]">Expansión Multi-Query</span>
            <span className="font-mono-tech">{expandedQueries.length} generadas</span>
          </div>
          <ol className="space-y-1.5">
            {expandedQueries.map((subQuery, idx) => (
              <li
                key={`${idx}-${subQuery.slice(0, 12)}`}
                className="rounded-md border border-white/[0.06] bg-[#16181D] px-3 py-2 text-xs leading-relaxed text-[#B4B9C2]"
              >
                <span className="font-mono-tech mr-2 text-[10px] text-[#818CF8]">
                  {idx + 1}.
                </span>
                {subQuery}
              </li>
            ))}
          </ol>
        </div>

        {/* Bloque 2: Fragmentos recuperados */}
        <div className="p-4">
          <div className="mb-3 flex items-center justify-between text-[11px] text-[#7A808B]">
            <span className="font-medium text-[#A8AEB8]">Fragmentos recuperados</span>
            <span className="font-mono-tech">Top {chunks.length}</span>
          </div>

          <div className="space-y-3">
            {chunks.map((chunk) => {
              const isHighlighted = highlightedFragment === chunk.fragmento;
              return (
                <div
                  key={`${chunk.fragmento}-${chunk.fuente}-${chunk.pagina}`}
                  onClick={() => onSelectFragment(chunk.fragmento)}
                  className={`cursor-pointer rounded-lg border p-3 transition-colors duration-150 ${
                    isHighlighted
                      ? "border-[#5E6AD2] bg-[#5E6AD2]/10"
                      : "border-white/[0.07] bg-[#16181D] hover:border-white/[0.15]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[11px] font-semibold text-[#818CF8]">
                      Fragmento #{chunk.fragmento}
                    </span>
                    <span className="font-mono-tech text-[10px] text-[#8A8F98]">
                      RRF {chunk.score_rrf.toFixed(4)}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs font-medium text-[#EDEEF0]">
                    {chunk.fuente}{" "}
                    <span className="font-mono-tech font-normal text-[#7A808B]">
                      · p. {chunk.pagina}
                    </span>
                  </p>

                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {chunk.estrategias.map((strategy) => (
                      <span
                        key={strategy}
                        className="font-mono-tech rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[10px] uppercase text-[#A8AEB8]"
                      >
                        {strategy}
                      </span>
                    ))}
                  </div>

                  <p className="mt-2.5 max-h-36 overflow-y-auto whitespace-pre-line rounded-md bg-[#0E0F12] p-2.5 text-xs leading-relaxed text-[#A8AEB8]">
                    {chunk.contenido}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
