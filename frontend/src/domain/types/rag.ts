/**
 * Capa Domain (Frontend) — Contratos tipados del asistente tributario.
 *
 * Reflejan exactamente los DTOs Pydantic v2 expuestos por FastAPI, manteniendo
 * desacoplados los tipos de dominio de la lógica HTTP y de los componentes React.
 */

export type ActiveTab = "chat" | "compare" | "traces" | "knowledge";

export type ConfidenceLevel = "alta" | "media" | "baja";

export interface Citation {
  fragmento: number;
  fuente: string;
  pagina: number | string;
  extracto_relevante: string;
}

export interface TaxAnswer {
  resumen_ejecutivo: string;
  respuesta_detallada: string;
  puntos_clave: string[];
  citas: Citation[];
  informacion_suficiente: boolean;
}

export interface GroundingEvaluation {
  respaldada_por_contexto: boolean;
  puntaje_fidelidad: number;
  nivel_confianza: ConfidenceLevel;
  justificacion: string;
}

export interface RetrievedChunk {
  fragmento: number;
  fuente: string;
  pagina: number | string;
  contenido: string;
  score_rrf: number;
  estrategias: string[];
}

export interface QueryResponse {
  question: string;
  expanded_queries: string[];
  answer: TaxAnswer;
  evaluation: GroundingEvaluation | null;
  chunks: RetrievedChunk[];
  latency_ms: number;
  models_used: Record<string, string>;
  trace_id?: string | null;
}

export interface TraceSpan {
  span_id: string;
  name: string;
  kind: string;
  start_offset_ms: number;
  duration_ms: number;
  status: string;
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown>;
  metadata: Record<string, unknown>;
}

export interface ExecutionTrace {
  trace_id: string;
  question: string;
  mode: string;
  created_at: string;
  total_duration_ms: number;
  status: string;
  spans: TraceSpan[];
}

export interface TracesListResponse {
  total_traces: number;
  traces: ExecutionTrace[];
}

export interface CompareResponse {
  question: string;
  without_rag: string;
  with_rag: QueryResponse;
  latency_without_rag_ms: number;
}

export interface HealthResponse {
  status: string;
  vector_store_ready: boolean;
  indexed_chunks: number;
  indexed_documents: number;
}

export interface KnowledgeDocument {
  filename: string;
  size_bytes: number;
  pages_count: number;
  indexed: boolean;
}

export interface DocumentsListResponse {
  total_documents: number;
  documents: KnowledgeDocument[];
}

export interface IngestResponse {
  documents_processed: number;
  pages_loaded: number;
  chunks_created: number;
  duration_ms: number;
}

export interface PipelineConfigResponse {
  retriever_type: string;
  vector_store: string;
  splitter: {
    strategy: string;
    chunk_size: number;
    chunk_overlap: number;
  };
  retrieval: {
    top_k: number;
    mmr_fetch_k: number;
    mmr_lambda_mult: number;
    mmr_weight: number;
    similarity_weight: number;
    rrf_k: number;
  };
  models: {
    embedding: string;
    query: string;
    generation: string;
    evaluation: string;
  };
}

export interface ChatTurn {
  id: string;
  question: string;
  response: QueryResponse;
  createdAt: string;
}

/** Preguntas sugeridas listas para la demostración en vivo del diplomado. */
export const SUGGESTED_DIAN_QUESTIONS: ReadonlyArray<{
  label: string;
  tag: string;
  question: string;
}> = [
  {
    label: "Calendario 2026 (NIT 01-02 / 07-08 / 25-26)",
    tag: "Demo RAG",
    question:
      "Según el Calendario Tributario 2026 de la DIAN, ¿en qué fecha exacta vence la declaración de renta de personas naturales para los NIT terminados en 01-02, 07-08 y 25-26?",
  },
  {
    label: "Renta Personas Jurídicas 2026",
    tag: "Plazos 2026",
    question:
      "Según el Calendario Tributario 2026 de la DIAN, ¿cuáles son las fechas exactas de pago de la primera y segunda cuota de renta para personas jurídicas cuyo último dígito del NIT es 1 y 0?",
  },
  {
    label: "Régimen Simple (RST)",
    tag: "RST",
    question:
      "¿Qué impuestos integra el Régimen Simple de Tributación (RST) y cuáles son sus principales beneficios según la guía de la DIAN?",
  },
  {
    label: "Formulario 210",
    tag: "Renta",
    question:
      "¿Qué tipo de ingresos se reportan en la cédula general del Formulario 210 de personas naturales?",
  },
  {
    label: "Factura Electrónica",
    tag: "Facturación",
    question:
      "¿Qué es el Sistema de Factura Electrónica y qué documentos o beneficios describe el Abecé oficial de la DIAN?",
  },
  {
    label: "Inscripción en el RUT",
    tag: "RUT",
    question:
      "¿Quiénes pueden realizar la inscripción en línea del RUT sin necesidad de acudir presencialmente y qué requisitos exige la DIAN?",
  },
];
