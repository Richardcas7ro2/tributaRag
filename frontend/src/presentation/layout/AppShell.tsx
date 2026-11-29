/**
 * Componente de layout principal (`AppShell`): estructura lateral fija estilo Linear
 * con indicador deslizante Framer Motion (`layoutId`) y lienzo con iluminación cenital.
 */

import type { ReactNode } from "react";
import { motion } from "framer-motion";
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
    <div className="linear-ambient-canvas flex min-h-screen flex-col text-[#F3F4F6] lg:flex-row">
      {/* Sidebar izquierda fija estilo Linear (desktop) */}
      <aside className="hidden w-[238px] shrink-0 flex-col justify-between border-r border-white/[0.07] bg-[#0F1014]/90 backdrop-blur-md lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div>
          {/* Identidad con emblema biselado */}
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-b from-[#6C79E6] to-[#505CC2] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_2px_10px_rgba(94,106,210,0.4)]">
                <Scale className="h-3.5 w-3.5" />
              </span>
              <span className="text-[15px] font-semibold tracking-[-0.02em] text-white">
                TributaRAG
              </span>
            </div>
            <span className="font-mono-tech rounded border border-white/[0.09] bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-[#9CA3AF]">
              DIAN
            </span>
          </div>

          {/* Navegación con píldora activa deslizante (spring) */}
          <nav aria-label="Navegación principal" className="space-y-1 p-2.5">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors duration-150 ${
                    active ? "text-white" : "text-[#8B92A0] hover:text-[#E5E7EB]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="linear-active-nav"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg border border-white/[0.09] bg-gradient-to-b from-white/[0.07] to-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId="linear-active-bar"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute top-2 bottom-2 left-0 w-[2.5px] rounded-r-full bg-[#6C79E6]"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-4 w-4 shrink-0 ${
                      active ? "text-[#8B95F2]" : "text-[#6C727F]"
                    }`}
                  />
                  <span className="relative z-10 truncate">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tarjeta de estado operativo al pie */}
        <div className="p-3">
          <div className="rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                {isReady && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    health === null
                      ? "bg-[#6C727F]"
                      : isReady
                        ? "bg-emerald-400"
                        : "bg-amber-400"
                  }`}
                />
              </span>
              <span className="font-mono-tech text-[11px] font-medium text-[#D1D5DB]">
                {health === null
                  ? "Conectando API..."
                  : isReady
                    ? `${health.indexed_chunks} chunks · ${health.indexed_documents} PDFs`
                    : "Índice vacío"}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#6C727F]">
              Universidad de La Sabana
            </p>
          </div>
        </div>
      </aside>

      {/* Barra superior compacta solo para tablet/móvil */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0F1014]/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#5E6AD2] text-white">
            <Scale className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-semibold text-white">TributaRAG</span>
        </div>

        <nav className="flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-white/[0.09] text-white"
                    : "text-[#8B92A0] hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Lienzo principal */}
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
