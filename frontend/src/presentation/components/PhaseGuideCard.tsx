/**
 * Componente presentacional: Guía Didáctica interactiva por fase del pipeline RAG.
 *
 * Se ubica en la columna izquierda fija (`sticky`) de la vista Rayos X para acompañar
 * la sustentación académica: explica en lenguaje claro qué hace la fase seleccionada,
 * por qué es necesaria en la arquitectura RAG y a qué capa de Clean Architecture pertenece.
 * Incluye botones Anterior/Siguiente para recorrer la traza como una narrativa guiada.
 */

import { motion } from "framer-motion";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Layers,
  Lightbulb,
} from "lucide-react";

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

/** Resuelve la narrativa didáctica exacta según el tipo de span y su estrategia. */
function resolvePhaseNarrative(span: TraceSpan): PhaseNarrative {
  const isMmr =
    span.name.toLowerCase().includes("mmr") ||
    String(span.inputs.strategy ?? span.inputs.purpose ?? "").toLowerCase() === "mmr";

  switch (span.kind) {
    case "validation":
      return {
        title: "1. Validación y Normalización de Entrada",
        architectureLayer: "Capa Domain (Value Object `TaxQuery`) + Use Case",
        whatItDoes:
          "Recibe la pregunta cruda del usuario, limpia espacios redundantes, valida la longitud mínima/máxima mediante el Value Object `TaxQuery` y verifica que ChromaDB tenga chunks indexados antes de gastar llamadas al LLM.",
        whyItMatters:
          "Protege el núcleo de negocio contra entradas vacías o basura y aplica el principio de fallar rápido (fail-fast) antes de consumir cuota de embeddings o generación.",
        keyTakeaway:
          "Ninguna consulta inválida entra al motor RAG ni dispara llamadas innecesarias a OpenRouter.",
      };

    case "multi_query":
      return {
        title: "2. Expansión Multi-Query con Pydantic",
        architectureLayer: "Capa Adapters (`OpenRouterLangChainGateway` + `ExpandedQueriesSchema`)",
        whatItDoes:
          "Un LLM especializado en tributación colombiana reformula la pregunta original en 3 variantes con sinónimos técnicos de la DIAN (UVT, RUT, Formulario 210, RST, plazos), validadas estrictamente por Pydantic.",
        whyItMatters:
          "Los usuarios preguntan en lenguaje coloquial, pero los PDFs de la DIAN usan terminología normativa. Buscar desde 3 ángulos distintos multiplica la probabilidad de recuperar el fragmento correcto (mayor recall).",
        keyTakeaway:
          "Pydantic (`with_structured_output`) garantiza recibir exactamente las variantes limpias listas para buscar.",
      };

    case "embedding":
      return isMmr
        ? {
            title: "3. Vectorización (Embedding) para Búsqueda MMR",
            architectureLayer: "Capa Adapters (`ChromaVectorStoreAdapter` + OpenRouter Embeddings)",
            whatItDoes:
              "Convierte una de las sub-consultas generadas en un vector numérico de alta dimensión (aquí puedes ver sus dimensiones reales, norma L2 y primeros 8 valores) usando `nemotron-3.5-embed-8b`.",
            whyItMatters:
              "Permite comparar significado semántico en lugar de palabras exactas. Además, calculamos el vector una sola vez y lo enviamos directo a ChromaDB (`*_by_vector`) para máxima eficiencia y observabilidad.",
            keyTakeaway:
              "El texto se transforma en coordenadas matemáticas para medir cercanía conceptual con los 292 chunks DIAN.",
          }
        : {
            title: "3B. Vectorización (Embedding) para Similitud Directa",
            architectureLayer: "Capa Adapters (`ChromaVectorStoreAdapter` + OpenRouter Embeddings)",
            whatItDoes:
              "Genera el vector numérico de la pregunta original tal como la escribió el usuario, sin reformulaciones intermedias.",
            whyItMatters:
              "Actúa como ancla de precisión: evita que las reformulaciones de Multi-Query desvíen el foco si la pregunta original ya contenía términos exactos del PDF (como un número de NIT o formulario).",
            keyTakeaway:
              "Complementa la amplitud de Multi-Query con la fidelidad literal de la pregunta original.",
          };

    case "retrieval":
      return isMmr
        ? {
            title: "4. Búsqueda Vectorial en ChromaDB (MMR)",
            architectureLayer: "Capa Adapters (`langchain-chroma` — Maximal Marginal Relevance)",
            whatItDoes:
              "Consulta los 20 candidatos más cercanos (`fetch_k=20`) en ChromaDB y selecciona los mejores balanceando relevancia y diversidad (`lambda=0.7`), evitando traer varios fragmentos repetidos de la misma página.",
            whyItMatters:
              "En documentos largos como el Formulario 210, la búsqueda simple suele devolver 4 trozos casi idénticos. MMR garantiza contexto diverso que cubre requisitos, excepciones y fechas.",
            keyTakeaway:
              "Aporta el 70% del peso en nuestra estrategia híbrida priorizando información complementaria.",
          }
        : {
            title: "4B. Búsqueda Vectorial en ChromaDB (Similarity)",
            architectureLayer: "Capa Adapters (`langchain-chroma` — Similitud Directa)",
            whatItDoes:
              "Recupera los fragmentos más cercanos por distancia vectorial pura respecto al embedding de la pregunta original.",
            whyItMatters:
              "Cuando existe una coincidencia muy directa en el PDF (por ejemplo una tabla del Calendario 2026), la similitud pura lo posiciona en primer lugar sin penalizar por diversidad.",
            keyTakeaway:
              "Aporta el 30% restante del peso híbrido como respaldo de alta precisión.",
          };

    case "fusion":
      return {
        title: "5. Fusión Híbrida Reciprocal Rank Fusion (RRF)",
        architectureLayer: "Capa Domain (`rrf_fusion.py` — Servicio Puro sin frameworks)",
        whatItDoes:
          "Combina los resultados de todas las búsquedas MMR (70%) y Similarity (30%) en un solo ranking deduplicado mediante la fórmula matemática `peso / (60 + posición)`, dejando únicamente el Top-K final.",
        whyItMatters:
          "Los fragmentos que aparecen bien posicionados en múltiples estrategias suben automáticamente al primer lugar. Al ejecutarse en una sola pasada (Single-Pass), los chunks que ve el LLM son exactamente los mismos que muestra la UI.",
        keyTakeaway:
          "Algoritmo determinístico, transparente y 100% testeable en unidad sin depender de LangChain.",
      };

    case "llm_generation":
      return {
        title: "6. Generación Estructurada (RAG + Pydantic v2)",
        architectureLayer: "Capa Adapters (`OpenRouterLangChainGateway` + `TaxAnswerSchema`)",
        whatItDoes:
          "Inyecta los fragmentos ganadores del ranking RRF dentro del prompt del sistema con regla estricta anti-alucinación y exige al LLM devolver un objeto Pydantic validado con resumen, puntos clave, citas y bandera `informacion_suficiente`.",
        whyItMatters:
          "Es el corazón del RAG: el modelo no improvisa desde su memoria de entrenamiento, sino que sintetiza evidencia verificable de los PDFs oficiales de la DIAN respetando un contrato estricto.",
        keyTakeaway:
          "Si el contexto no alcanza, el sistema lo declara explícitamente (`informacion_suficiente: false`) en lugar de inventar.",
      };

    case "evaluation":
      return {
        title: "7. Auditoría de Fidelidad (Grounding Check)",
        architectureLayer: "Capa Adapters (`GroundingEvaluationSchema` — Módulo Evaluador)",
        whatItDoes:
          "Un segundo pase de auditoría compara la respuesta generada contra los fragmentos exactos recuperados de ChromaDB y calcula un puntaje de fidelidad (`0.0` a `1.0`), nivel de confianza y justificación.",
        whyItMatters:
          "Cierra el ciclo de calidad del sistema RAG (módulo evaluador de la guía del diplomado), dando al usuario y a los evaluadores una métrica objetiva de que el LLM no alucinó fuera de las fuentes.",
        keyTakeaway:
          "Convierte una respuesta de IA en una respuesta auditable y defendible.",
      };

    default:
      return {
        title: "Respuesta Directa (Sin RAG)",
        architectureLayer: "Capa Adapters (`OpenRouterLangChainGateway`)",
        whatItDoes:
          "Consulta directamente al modelo de lenguaje sin recuperar ningún documento de la DIAN.",
        whyItMatters:
          "Sirve como línea base de comparación para demostrar las limitaciones y errores de un chat genérico frente a un sistema RAG.",
        keyTakeaway:
          "Evidencia por qué consultar una base de conocimiento propia cambia radicalmente la confiabilidad.",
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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="glass-panel space-y-4 rounded-2xl border-amber-400/25 p-5"
    >
      {/* Cabecera pedagógica + indicador de paso */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2 text-amber-300">
          <BookOpen className="h-4 w-4" />
          <span className="font-mono-tech text-[10px] font-semibold tracking-widest uppercase">
            Guía Didáctica de la Fase
          </span>
        </div>
        <span className="font-mono-tech rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[10px] text-slate-300">
          Paso {spanIndex + 1} / {totalSpans}
        </span>
      </div>

      {/* Título y capa Clean Architecture */}
      <div>
        <h3 className="font-display text-lg font-semibold leading-snug text-slate-50">
          {narrative.title}
        </h3>
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-violet-400/25 bg-violet-500/10 px-2.5 py-1 text-[11px] text-violet-200">
          <Layers className="h-3.5 w-3.5 shrink-0 text-violet-300" />
          <span>{narrative.architectureLayer}</span>
        </div>
      </div>

      {/* Bloque: Qué hace esta fase */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-amber-300 uppercase">
          <Compass className="h-3.5 w-3.5" />
          <span>¿Qué ocurre en esta fase?</span>
        </div>
        <p className="text-xs leading-relaxed text-slate-200">{narrative.whatItDoes}</p>
      </div>

      {/* Bloque: Para qué sirve */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-emerald-300 uppercase">
          <Lightbulb className="h-3.5 w-3.5" />
          <span>¿Para qué sirve en el RAG?</span>
        </div>
        <p className="text-xs leading-relaxed text-slate-300">{narrative.whyItMatters}</p>
      </div>

      {/* Punto clave para la sustentación */}
      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs leading-relaxed text-emerald-200">
        <strong className="font-semibold text-emerald-300">Idea clave: </strong>
        {narrative.keyTakeaway}
      </div>

      {/* Controles paso a paso para presentar en vivo */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
        <button
          type="button"
          onClick={onPrevious}
          disabled={spanIndex === 0}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-400/50 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Anterior</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={spanIndex >= totalSpans - 1}
          className="inline-flex items-center gap-1 rounded-lg bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/35 transition hover:bg-amber-400/25 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <span>Siguiente fase</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
