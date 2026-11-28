/**
 * Vista de observabilidad (`KnowledgeBasePage`): inventario de los 5 PDFs DIAN,
 * configuración activa del pipeline LangChain v1 y control de re-indexación.
 */

import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  Layers,
  Loader2,
  RefreshCw,
} from "lucide-react";

import type {
  DocumentsListResponse,
  HealthResponse,
  IngestResponse,
  PipelineConfigResponse,
} from "../../domain/types/rag";

interface KnowledgeBasePageProps {
  health: HealthResponse | null;
  documents: DocumentsListResponse | null;
  config: PipelineConfigResponse | null;
  lastIngest: IngestResponse | null;
  isLoading: boolean;
  isIngesting: boolean;
  error: string | null;
  onRefresh: () => void;
  onTriggerIngest: (forceReindex: boolean) => void;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function KnowledgeBasePage({
  health,
  documents,
  config,
  lastIngest,
  isLoading,
  isIngesting,
  error,
  onRefresh,
  onTriggerIngest,
}: KnowledgeBasePageProps) {
  return (
    <div className="space-y-6">
      {/* Cabecera y acciones de ingesta */}
      <section className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div>
          <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-medium text-amber-300">
            <Database className="h-3.5 w-3.5" />
            Base Vectorial ChromaDB (`langchain-chroma`)
          </span>
          <h2 className="font-display mt-3 text-2xl font-semibold text-slate-50">
            Base de Conocimiento & Arquitectura Activa
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Documentos oficiales de la DIAN indexados y parámetros observables del
            pipeline Clean Architecture.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={() => onTriggerIngest(true)}
            disabled={isIngesting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
          >
            {isIngesting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Indexando PDFs...</span>
              </>
            ) : (
              <>
                <Database className="h-3.5 w-3.5" />
                <span>Re-indexar Base Vectorial</span>
              </>
            )}
          </button>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>{error}</p>
        </div>
      )}

      {lastIngest && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>
            Ingesta completada: <strong>{lastIngest.documents_processed}</strong> PDFs ·{" "}
            <strong>{lastIngest.pages_loaded}</strong> páginas ·{" "}
            <strong>{lastIngest.chunks_created}</strong> chunks en{" "}
            <strong>{(lastIngest.duration_ms / 1000).toFixed(2)}s</strong>.
          </span>
        </div>
      )}

      {/* Métricas globales */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-4">
          <p className="font-mono-tech text-[11px] text-slate-400 uppercase">
            Documentos PDF DIAN
          </p>
          <p className="font-display mt-2 text-3xl font-semibold text-amber-300">
            {documents?.total_documents ?? "—"}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="font-mono-tech text-[11px] text-slate-400 uppercase">
            Chunks Vectorizados
          </p>
          <p className="font-display mt-2 text-3xl font-semibold text-emerald-300">
            {health?.indexed_chunks ?? "—"}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="font-mono-tech text-[11px] text-slate-400 uppercase">
            Estado del Índice
          </p>
          <p className="font-display mt-2 text-2xl font-semibold text-slate-100">
            {health?.vector_store_ready ? "Operativo" : "Pendiente de Ingesta"}
          </p>
        </div>
      </div>

      {/* Grid de PDFs + Configuración del Pipeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Inventario de PDFs */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
            <FileText className="h-4 w-4 text-amber-400" />
            <span>Documentos Oficiales en `data/pdfs/`</span>
          </div>

          <div className="space-y-2.5">
            {documents?.documents.map((doc, idx) => (
              <motion.div
                key={doc.filename}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="glass-panel flex items-center justify-between gap-4 rounded-xl p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
                    <FileText className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-100">{doc.filename}</p>
                    <p className="font-mono-tech text-[11px] text-slate-400">
                      {doc.pages_count} páginas · {formatBytes(doc.size_bytes)}
                    </p>
                  </div>
                </div>

                <span
                  className={`font-mono-tech rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase ${
                    doc.indexed
                      ? "border border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                      : "border border-amber-500/35 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  {doc.indexed ? "Indexado" : "Sin indexar"}
                </span>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Configuración del Pipeline RAG */}
        <section className="space-y-3 lg:col-span-5">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
            <Cpu className="h-4 w-4 text-emerald-400" />
            <span>Hiperparámetros del Pipeline</span>
          </div>

          {config && (
            <div className="glass-panel space-y-4 rounded-2xl p-5 text-xs">
              <div>
                <p className="font-mono-tech text-[10px] text-amber-300 uppercase">
                  Estrategia de Recuperación
                </p>
                <p className="mt-1 font-medium text-slate-100">{config.retriever_type}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-3">
                <div>
                  <p className="text-slate-400">Chunk Size</p>
                  <p className="font-mono-tech mt-0.5 text-sm font-semibold text-slate-100">
                    {config.splitter.chunk_size} chars
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Overlap</p>
                  <p className="font-mono-tech mt-0.5 text-sm font-semibold text-slate-100">
                    {config.splitter.chunk_overlap} chars
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">MMR Lambda / Fetch-K</p>
                  <p className="font-mono-tech mt-0.5 text-sm font-semibold text-slate-100">
                    λ {config.retrieval.mmr_lambda_mult} · {config.retrieval.mmr_fetch_k}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Pesos Híbridos RRF</p>
                  <p className="font-mono-tech mt-0.5 text-sm font-semibold text-slate-100">
                    {Math.round(config.retrieval.mmr_weight * 100)}% /{" "}
                    {Math.round(config.retrieval.similarity_weight * 100)}%
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-slate-800/80 pt-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 uppercase">
                  <Layers className="h-3.5 w-3.5 text-amber-400" />
                  <span>Modelos Activos (OpenRouter)</span>
                </div>
                <p className="font-mono-tech truncate text-[11px] text-slate-300">
                  Embed: {config.models.embedding}
                </p>
                <p className="font-mono-tech truncate text-[11px] text-slate-300">
                  LLM: {config.models.generation}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
