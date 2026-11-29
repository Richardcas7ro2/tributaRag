/**
 * Componente presentacional: Guía Didáctica interactiva estilo Linear (`#141519`).
 *
 * Acompaña cada fase del Waterfall con una explicación clara y sobria (qué ocurre,
 * para qué sirve en el RAG, capa Clean Architecture y navegación Anterior / Siguiente).
 */

import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Layers } from "lucide-react";

import type { TraceSpan } from "../../domain/types/rag";

interface PhaseNarrative {
  title: string;
  architectureLayer: string;
  whatItDoes: string;
  whyItMatters: string;
  keyTakeaway: string;
}

interface PhaseGuideCardProps {
  span: TraceSpan;
  spanIndex: number;
  totalSpans: number;
  onPrevious: () => void;
  onNext: () => void;
}

function resolvePhaseNarrative(span: TraceSpan): PhaseNarrative {
  const isMmr =
    span.name.toLowerCase().includes("mmr") ||
    String(span.inputs.strategy ?? span.inputs.purpose ?? "").toLowerCase() === "mmr";

  switch (span.kind) {
    case "validation":
      return {
        title: "Validación y normalización de entrada",
        architectureLayer: "Domain · Value Object TaxQuery + Use Case",
        whatItDoes:
          "Recibe la pregunta del usuario, limpia espacios redundantes, valida la longitud permitida mediante TaxQuery y verifica que ChromaDB tenga chunks indexados antes de invocar al LLM.",
        whyItMatters:
          "Protege el núcleo de negocio contra entradas vacías y aplica fail-fast antes de consumir cuota de embeddings o generación.",
        keyTakeaway:
          "Ninguna consulta inválida entra al motor RAG ni dispara llamadas innecesarias.",
      };

    case "multi_query":
      return {
        title: "Expansión Multi-Query con Pydantic",
        architectureLayer: "Adapters · OpenRouterLangChainGateway + ExpandedQueriesSchema",
        whatItDoes:
          "Un LLM especializado en tributación colombiana reformula la pregunta original en 3 variantes con sinónimos técnicos de la DIAN (UVT, RUT, Formulario 210, RST, plazos), validadas por Pydantic.",
        whyItMatters:
          "Los usuarios preguntan en lenguaje natural, pero los PDFs de la DIAN usan terminología normativa. Buscar desde 3 ángulos distintos multiplica el recall.",
        keyTakeaway:
          "with_structured_output garantiza recibir exactamente 3 variantes limpias listas para buscar.",
      };

    case "embedding":
      return isMmr
        ? {
            title: "Vectorización (Embedding) para búsqueda MMR",
            architectureLayer: "Adapters · ChromaVectorStoreAdapter + OpenRouter Embeddings",
            whatItDoes:
              "Convierte la sub-consulta en un vector numérico de alta dimensión (dimensiones, norma L2 y primeros 8 floats visibles a la derecha) usando nemotron-3.5-embed-8b.",
            whyItMatters:
              "Permite comparar significado semántico en vez de palabras exactas. Se calcula una vez y se pasa directo a ChromaDB (*_by_vector) sin llamadas repetidas.",
            keyTakeaway:
              "El texto se proyecta en coordenadas matemáticas para medirse contra los 292 chunks DIAN.",
          }
        : {
            title: "Vectorización (Embedding) para similitud directa",
            architectureLayer: "Adapters · ChromaVectorStoreAdapter + OpenRouter Embeddings",
            whatItDoes:
              "Genera el vector numérico de la pregunta original tal como la escribió el usuario, sin reformulaciones.",
            whyItMatters:
              "Funciona como ancla de precisión: si el usuario escribió un término exacto del PDF (NIT, formulario), evita que Multi-Query desvíe el foco.",
            keyTakeaway:
              "Equilibra la amplitud de Multi-Query con la precisión literal de la pregunta.",
          };

    case "retrieval":
      return isMmr
        ? {
            title: "Búsqueda vectorial en ChromaDB (MMR)",
            architectureLayer: "Adapters · langchain-chroma (Maximal Marginal Relevance)",
            whatItDoes:
              "Evalúa los 20 candidatos más cercanos (fetch_k=20) y selecciona los mejores balanceando relevancia y diversidad (lambda=0.7) para evitar fragmentos repetidos.",
            whyItMatters:
              "En documentos largos como el Formulario 210 evita traer 4 fragmentos idénticos, logrando contexto variado.",
            keyTakeaway:
              "Aporta el 70% del peso híbrido priorizando información complementaria.",
          }
        : {
            title: "Búsqueda vectorial en ChromaDB (Similarity)",
            architectureLayer: "Adapters · langchain-chroma (Similitud directa)",
            whatItDoes:
              "Recupera los fragmentos más cercanos por distancia vectorial pura respecto al embedding de la pregunta original.",
            whyItMatters:
              "Cuando hay una coincidencia directa (como una tabla del Calendario 2026), la similitud pura lo posiciona primero sin penalizar por diversidad.",
            keyTakeaway:
              "Aporta el 30% restante del peso híbrido como respaldo de alta precisión.",
          };

    case "fusion":
      return {
        title: "Fusión híbrida Reciprocal Rank Fusion (RRF)",
        architectureLayer: "Domain · rrf_fusion.py (Servicio puro sin frameworks)",
        whatItDoes:
          "Combina los resultados de MMR (70%) y Similarity (30%) en un único ranking deduplicado mediante peso / (60 + posición), entregando el Top-K final.",
        whyItMatters:
          "Los fragmentos que destacan en múltiples estrategias suben al primer puesto. Al ejecutarse en un solo paso, los chunks que lee el LLM son exactamente los mismos que ves en la UI.",
        keyTakeaway:
          "Algoritmo determinístico, transparente y 100% testeable en unidad.",
      };

    case "llm_generation":
      return {
        title: "Generación estructurada (RAG + Pydantic v2)",
        architectureLayer: "Adapters · OpenRouterLangChainGateway + TaxAnswerSchema",
        whatItDoes:
          "Inyecta los fragmentos ganadores en el prompt con regla estricta anti-alucinación y valida la salida contra TaxAnswerSchema (resumen, puntos clave, citas e informacion_suficiente).",
        whyItMatters:
          "Es el núcleo del RAG: sintetiza exclusivamente evidencia verificable de los PDFs DIAN respetando un contrato estricto.",
        keyTakeaway:
          "Si falta evidencia, el sistema lo declara explícitamente (informacion_suficiente: false).",
      };

    case "evaluation":
      return {
        title: "Auditoría de fidelidad (Grounding Check)",
        architectureLayer: "Adapters · GroundingEvaluationSchema (Módulo evaluador)",
        whatItDoes:
          "Compara la respuesta generada contra los fragmentos exactos recuperados y calcula un puntaje de fidelidad (0.0 a 1.0), nivel de confianza y justificación.",
        whyItMatters:
          "Cierra el ciclo de calidad del sistema RAG con una métrica auditable de que el LLM no inventó datos fuera de las fuentes.",
        keyTakeaway:
          "Convierte una respuesta de IA en una respuesta verificable y defendible.",
      };

    default:
      return {
        title: "Respuesta directa (Sin RAG)",
        architectureLayer: "Adapters · OpenRouterLangChainGateway",
        whatItDoes:
          "Consulta al modelo de lenguaje directamente sin recuperar documentos de la DIAN.",
        whyItMatters:
          "Sirve como línea base para evidenciar las limitaciones de un chat genérico frente al sistema RAG.",
        keyTakeaway:
          "Demuestra el valor real de fundamentar el modelo en una base documental propia.",
      };
  }
}

export function PhaseGuideCard({
  span,
  spanIndex,
  totalSpans,
  onPrevious,
  onNext,
}: PhaseGuideCardProps) {
  const narrative = resolvePhaseNarrative(span);

  return (
    <motion.div
      key={span.span_id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
      className="matte-surface overflow-hidden rounded-lg"
    >
      {/* Cabecera */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
        <span className="text-xs font-medium text-[#A8AEB8]">
          Guía didáctica de la fase
        </span>
        <span className="font-mono-tech text-[11px] text-[#818CF8]">
          {spanIndex + 1} / {totalSpans}
        </span>
      </div>

      {/* Cuerpo narrativo */}
      <div className="space-y-3.5 p-4">
        <div>
          <h3 className="text-[14px] font-semibold leading-snug text-[#EDEEF0]">
            {narrative.title}
          </h3>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded border border-[#5E6AD2]/30 bg-[#5E6AD2]/10 px-2 py-0.5 text-[11px] text-[#A5B4FC]">
            <Layers className="h-3 w-3 shrink-0" />
            <span>{narrative.architectureLayer}</span>
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-[11px] font-medium text-[#EDEEF0]">
            ¿Qué ocurre en esta fase?
          </p>
          <p className="text-xs leading-relaxed text-[#A8AEB8]">{narrative.whatItDoes}</p>
        </div>

        <div className="space-y-1">
          <p className="text-[11px] font-medium text-[#EDEEF0]">
            ¿Para qué sirve en el RAG?
          </p>
          <p className="text-xs leading-relaxed text-[#8A8F98]">
            {narrative.whyItMatters}
          </p>
        </div>

        <div className="rounded-md border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2 text-xs leading-relaxed text-emerald-200/90">
          <strong className="font-medium text-emerald-300">Idea clave: </strong>
          {narrative.keyTakeaway}
        </div>
      </div>

      {/* Navegación paso a paso */}
      <div className="flex items-center justify-between border-t border-white/[0.06] bg-[#121316] px-4 py-2.5">
        <button
          type="button"
          onClick={onPrevious}
          disabled={spanIndex === 0}
          className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#16181D] px-2.5 py-1 text-xs font-medium text-[#C9CDD4] transition-colors hover:border-white/[0.16] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Anterior</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={spanIndex >= totalSpans - 1}
          className="inline-flex items-center gap-1 rounded-md bg-[#5E6AD2] px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-[#6C77E0] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <span>Siguiente fase</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
