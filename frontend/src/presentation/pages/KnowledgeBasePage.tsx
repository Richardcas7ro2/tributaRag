/**
 * Vista de Base de Conocimiento (`KnowledgeBasePage`): inventario tabular estilo Linear
 * con titular escultórico metálico, tarjetas Spotlight y botones biselados.
 */

import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  Loader2,
  RefreshCw,
} from "lucide-react";

import type {
  DocumentsListResponse,
  HealthResponse,
  IngestResponse,
  PipelineConfigResponse,
} from "../../domain/types/rag";
import { SpotlightCard } from "../components/SpotlightCard";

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
    <div className="mx-auto max-w-[1220px] space-y-7 px-6 py-9">
      {/* Encabezado escultórico + botones biselados */}
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-6"
      >
        <div>
          <h2 className="linear-heading text-3xl font-semibold leading-tight sm:text-[34px]">
            Base de conocimiento
          </h2>
          <p className="mt-2 text-[15px] text-[#8B92A0]">
            PDFs oficiales de la DIAN en{" "}
            <code className="font-mono-tech rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-xs text-[#E5E7EB]">
              data/pdfs/
            </code>{" "}
            e índice vectorial ChromaDB.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="linear-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium text-[#D1D5DB] hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={() => onTriggerIngest(true)}
            disabled={isIngesting}
            className="linear-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            {isIngesting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Indexando...</span>
              </>
            ) : (
              <>
                <Database className="h-3.5 w-3.5" />
                <span>Re-indexar base</span>
              </>
            )}
          </button>
        </div>
      </motion.section>

      {/* Franja de métricas con efecto Spotlight interactivo */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SpotlightCard className="rounded-xl px-5 py-4">
          <p className="text-xs text-[#7A808B]">Documentos PDF DIAN</p>
          <p className="font-mono-tech mt-1.5 text-2xl font-semibold text-white">
            {documents?.total_documents ?? "—"}
          </p>
        </SpotlightCard>
        <SpotlightCard className="rounded-xl px-5 py-4">
          <p className="text-xs text-[#7A808B]">Chunks vectorizados</p>
          <p className="font-mono-tech mt-1.5 text-2xl font-semibold text-[#8B95F2]">
            {health?.indexed_chunks ?? "—"}
          </p>
        </SpotlightCard>
        <SpotlightCard className="rounded-xl px-5 py-4">
          <p className="text-xs text-[#7A808B]">Estado del índice</p>
          <p className="mt-2 flex items-center gap-2 text-base font-semibold text-white">
            <span className="relative flex h-2.5 w-2.5">
              {health?.vector_store_ready && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
              )}
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                  health?.vector_store_ready ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </span>
            {health?.vector_store_ready ? "Operativo" : "Pendiente de ingesta"}
          </p>
        </SpotlightCard>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>{error}</p>
        </div>
      )}

      {lastIngest && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>
            Ingesta completada: <strong>{lastIngest.documents_processed}</strong> PDFs ·{" "}
            <strong>{lastIngest.pages_loaded}</strong> páginas ·{" "}
            <strong>{lastIngest.chunks_created}</strong> chunks en{" "}
            <strong>{(lastIngest.duration_ms / 1000).toFixed(2)}s</strong>.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Lista tabular de los 5 PDFs con Spotlight */}
        <SpotlightCard className="overflow-hidden rounded-xl lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-white/[0.06] bg-white/[0.02] px-5 py-3.5">
            <FileText className="h-4 w-4 text-[#8B95F2]" />
            <h3 className="text-xs font-semibold text-[#E5E7EB]">
              Documentos oficiales indexados
            </h3>
          </div>

          <div className="divide-y divide-white/[0.05]">
            {documents?.documents.map((doc) => (
              <div
                key={doc.filename}
                className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-white/[0.03]"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-[#9CA3AF]">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#F3F4F6]">
                      {doc.filename}
                    </p>
                    <p className="font-mono-tech text-[11px] text-[#7A808B]">
                      {doc.pages_count} páginas · {formatBytes(doc.size_bytes)}
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-md border px-2.5 py-0.5 text-[10px] font-medium ${
                    doc.indexed
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-500/25 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  {doc.indexed ? "Indexado" : "Sin indexar"}
                </span>
              </div>
            ))}
          </div>
        </SpotlightCard>

        {/* Hiperparámetros del pipeline con Spotlight */}
        <SpotlightCard className="overflow-hidden rounded-xl lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-white/[0.06] bg-white/[0.02] px-5 py-3.5">
            <Cpu className="h-4 w-4 text-emerald-400" />
            <h3 className="text-xs font-semibold text-[#E5E7EB]">
              Hiperparámetros del pipeline
            </h3>
          </div>

          {config && (
            <dl className="divide-y divide-white/[0.05] text-xs">
              <div className="px-5 py-3.5">
                <dt className="text-[#7A808B]">Estrategia de recuperación</dt>
                <dd className="mt-1 font-medium text-[#F3F4F6]">
                  {config.retriever_type}
                </dd>
              </div>

              <div className="grid grid-cols-2 divide-x divide-white/[0.05]">
                <div className="px-5 py-3.5">
                  <dt className="text-[#7A808B]">Chunk size</dt>
                  <dd className="font-mono-tech mt-0.5 text-sm font-semibold text-white">
                    {config.splitter.chunk_size} chars
                  </dd>
                </div>
                <div className="px-5 py-3.5">
                  <dt className="text-[#7A808B]">Overlap</dt>
                  <dd className="font-mono-tech mt-0.5 text-sm font-semibold text-white">
                    {config.splitter.chunk_overlap} chars
                  </dd>
                </div>
              </div>

              <div className="grid grid-cols-2 divide-x divide-white/[0.05]">
                <div className="px-5 py-3.5">
                  <dt className="text-[#7A808B]">MMR Lambda / Fetch-K</dt>
                  <dd className="font-mono-tech mt-0.5 text-sm font-semibold text-white">
                    λ {config.retrieval.mmr_lambda_mult} · {config.retrieval.mmr_fetch_k}
                  </dd>
                </div>
                <div className="px-5 py-3.5">
                  <dt className="text-[#7A808B]">Pesos híbridos RRF</dt>
                  <dd className="font-mono-tech mt-0.5 text-sm font-semibold text-white">
                    {Math.round(config.retrieval.mmr_weight * 100)}% /{" "}
                    {Math.round(config.retrieval.similarity_weight * 100)}%
                  </dd>
                </div>
              </div>

              <div className="space-y-1.5 px-5 py-3.5">
                <dt className="text-[#7A808B]">Modelos activos (OpenRouter)</dt>
                <dd className="font-mono-tech truncate text-[11px] text-[#B4BAC6]">
                  Embed: {config.models.embedding}
                </dd>
                <dd className="font-mono-tech truncate text-[11px] text-[#B4BAC6]">
                  LLM: {config.models.generation}
                </dd>
              </div>
            </dl>
          )}
        </SpotlightCard>
      </div>
    </div>
  );
}
