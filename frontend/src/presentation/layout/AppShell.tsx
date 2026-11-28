/**
 * Componente de layout principal (`AppShell`): barra institucional, navegación
 * entre las 3 vistas y estado en vivo de ChromaDB.
 */

import type { ReactNode } from "react";
import {
  Activity,
  Database,
  GitCompareArrows,
  MessageSquareText,
  Scale,
} from "lucide-react";

import type { ActiveTab, HealthResponse } from "../../domain/types/rag";

interface AppShellProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  health: HealthResponse | null;
  children: ReactNode;
}

const NAV_ITEMS: ReadonlyArray<{
  id: ActiveTab;
  label: string;
  Icon: typeof MessageSquareText;
}> = [
  { id: "chat", label: "Asistente RAG", Icon: MessageSquareText },
  { id: "compare", label: "Sin RAG vs. Con RAG", Icon: GitCompareArrows },
  { id: "traces", label: "Rayos X", Icon: Activity },
  { id: "knowledge", label: "Base de Conocimiento", Icon: Database },
];

export function AppShell({
  activeTab,
  onTabChange,
  health,
  children,
}: AppShellProps) {
  const isReady = health?.vector_store_ready ?? false;

  return (
    <div className="bg-architectural-grid min-h-screen text-slate-100">
      {/* Barra superior fija con navegación y estado operativo */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070B10]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* Identidad institucional TributaRAG */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-400/20 to-emerald-500/10 text-amber-300 shadow-[0_0_20px_rgba(212,175,55,0.15)]">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold tracking-tight text-slate-50">
                Tributa<span className="text-amber-300">RAG</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                Asistente Tributario DIAN · Universidad de La Sabana
              </p>
            </div>
          </div>

          {/* Navegación principal */}
          <nav className="flex items-center gap-1 rounded-xl border border-slate-800/90 bg-slate-900/70 p-1">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? "bg-amber-400/15 text-amber-200 shadow-[inset_0_0_0_1px_rgba(212,175,55,0.35)]"
                      : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Indicador de salud del índice vectorial */}
          <div className="flex items-center gap-2 rounded-full border border-slate-800/90 bg-slate-900/80 px-3 py-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                health === null
                  ? "bg-slate-500"
                  : isReady
                    ? "bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.8)]"
                    : "bg-amber-400 animate-pulse"
              }`}
            />
            <span className="font-mono-tech text-[11px] text-slate-300">
              {health === null
                ? "Conectando API..."
                : isReady
                  ? `${health.indexed_chunks} chunks · ${health.indexed_documents} PDFs`
                  : "Índice vacío (requiere ingesta)"}
            </span>
          </div>
        </div>
      </header>

      {/* Contenedor principal de la vista activa */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
