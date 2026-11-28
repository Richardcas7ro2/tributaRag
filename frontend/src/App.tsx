/**
 * Componente raíz (`App`): coordina la navegación entre las 4 vistas principales
 * (Asistente RAG, Comparador, Rayos X / Trazas y Base de Conocimiento).
 */

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { useKnowledgeBase } from "./application/hooks/useKnowledgeBase";
import type { ActiveTab } from "./domain/types/rag";
import { AppShell } from "./presentation/layout/AppShell";
import { ChatPage } from "./presentation/pages/ChatPage";
import { ComparePage } from "./presentation/pages/ComparePage";
import { KnowledgeBasePage } from "./presentation/pages/KnowledgeBasePage";
import { TracesPage } from "./presentation/pages/TracesPage";

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("chat");
  const [focusedTraceId, setFocusedTraceId] = useState<string | null>(null);
  const kb = useKnowledgeBase();

  const handleInspectTrace = (traceId: string) => {
    setFocusedTraceId(traceId);
    setActiveTab("traces");
  };

  return (
    <AppShell activeTab={activeTab} onTabChange={setActiveTab} health={kb.health}>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22 }}
        >
          {activeTab === "chat" && <ChatPage onInspectTrace={handleInspectTrace} />}
          {activeTab === "compare" && (
            <ComparePage onInspectTrace={handleInspectTrace} />
          )}
          {activeTab === "traces" && <TracesPage focusedTraceId={focusedTraceId} />}
          {activeTab === "knowledge" && (
            <KnowledgeBasePage
              health={kb.health}
              documents={kb.documents}
              config={kb.config}
              lastIngest={kb.lastIngest}
              isLoading={kb.isLoading}
              isIngesting={kb.isIngesting}
              error={kb.error}
              onRefresh={() => void kb.refresh()}
              onTriggerIngest={(force) => void kb.triggerIngest(force)}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
}

export default App;
