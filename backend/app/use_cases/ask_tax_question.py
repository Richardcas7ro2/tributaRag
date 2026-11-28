"""Caso de uso principal: responder una consulta tributaria usando RAG híbrido.

Flujo de ejecución (Single-Pass Retrieval + Observabilidad por Spans):
1. Inicia una sesión de traza (`TraceRecorder`) para capturar los Rayos X completos.
2. Valida la consulta como objeto de valor `TaxQuery`.
3. Verifica que la base vectorial contenga documentos indexados.
4. Expande la pregunta en 3 variantes tributarias (Multi-Query).
5. Ejecuta búsqueda MMR (70%) sobre las variantes y Similarity (30%) sobre la original.
6. Combina los resultados mediante Reciprocal Rank Fusion (RRF) una sola vez.
7. Genera una respuesta estructurada y ejecuta opcionalmente el evaluador de fidelidad.
8. Persiste la traza completa en `TraceStorePort` para inspeccionarla en la UI.
"""

import time

from app.domain.entities.document import DocumentChunk, RetrievedChunk
from app.domain.entities.pipeline_config import RetrievalConfig
from app.domain.entities.rag_result import RagResult
from app.domain.entities.trace import SpanKind
from app.domain.exceptions import EmptyKnowledgeBaseError
from app.domain.interfaces.tax_llm_gateway_port import TaxLLMGatewayPort
from app.domain.interfaces.trace_store_port import TraceStorePort
from app.domain.interfaces.vector_store_port import VectorStorePort
from app.domain.services.rrf_fusion import fuse_ranked_chunks
from app.domain.services.trace_recorder import (
    end_trace_session,
    record_active_span,
    start_trace_session,
)
from app.domain.value_objects.tax_query import TaxQuery


class AskTaxQuestionUseCase:
    """Orquesta el pipeline RAG completo en un solo paso de recuperación con trazabilidad."""

    def __init__(
        self,
        vector_store: VectorStorePort,
        llm_gateway: TaxLLMGatewayPort,
        retrieval_config: RetrievalConfig,
        trace_store: TraceStorePort | None = None,
    ) -> None:
        """Inyecta el almacén vectorial, el gateway LLM, configuración y almacén de trazas."""
        self._vector_store = vector_store
        self._llm_gateway = llm_gateway
        self._config = retrieval_config
        self._trace_store = trace_store

    def execute(
        self,
        raw_question: str,
        top_k: int | None = None,
        include_evaluation: bool = True,
    ) -> RagResult:
        """Ejecuta una consulta tributaria y retorna respuesta, evaluación, fuentes y trace_id."""
        started_at = time.perf_counter()
        session, token = start_trace_session(question=raw_question.strip(), mode="rag")
        trace_status = "ok"

        try:
            # 1. Validamos las invariantes de la pregunta a través del Value Object.
            t_val = time.perf_counter()
            query = TaxQuery(raw_question)
            indexed_chunks = self._vector_store.count_chunks()
            record_active_span(
                name="Validación TaxQuery & Estado Índice",
                kind=SpanKind.VALIDATION,
                started_at=t_val,
                inputs={"raw_question": raw_question, "top_k": top_k or self._config.top_k},
                outputs={
                    "normalized_question": query.text,
                    "indexed_chunks_available": indexed_chunks,
                },
            )

            # 2. Comprobamos que exista conocimiento indexado antes de invocar al LLM.
            if indexed_chunks == 0:
                raise EmptyKnowledgeBaseError(
                    "La base de conocimiento está vacía. Ejecuta primero la ingesta de PDFs."
                )

            # 3. Generamos variantes de búsqueda (Multi-Query) y ejecutamos recuperación híbrida.
            effective_k = top_k if top_k and top_k > 0 else self._config.top_k
            expanded_queries = self._resolve_expanded_queries(query.text)
            chunks = self._retrieve_hybrid_chunks(query.text, expanded_queries, effective_k)

            # 4. Generamos la respuesta estructurada con los mismos fragmentos exactos recuperados.
            answer = self._llm_gateway.generate_grounded_answer(query.text, chunks)

            # 5. Evaluamos la fidelidad (grounding) de la respuesta respecto al contexto recuperado.
            evaluation = (
                self._llm_gateway.evaluate_grounding(query.text, answer, chunks)
                if include_evaluation
                else None
            )

            latency_ms = int((time.perf_counter() - started_at) * 1000)
            return RagResult(
                question=query.text,
                expanded_queries=tuple(expanded_queries),
                answer=answer,
                evaluation=evaluation,
                chunks=tuple(chunks),
                latency_ms=latency_ms,
                models_used=self._llm_gateway.get_model_names(),
                trace_id=session.trace_id,
            )
        except Exception:
            trace_status = "error"
            raise
        finally:
            # Persistimos la traza completa (incluso si falló) para diagnóstico en Rayos X.
            finished_trace = session.build_trace(status=trace_status)
            end_trace_session(token)
            if self._trace_store is not None:
                self._trace_store.save(finished_trace)

    def _resolve_expanded_queries(self, question: str) -> list[str]:
        """Obtiene sub-consultas tributarias y garantiza al menos la pregunta original."""
        generated = [q.strip() for q in self._llm_gateway.expand_query(question) if q.strip()]
        return generated if generated else [question]

    def _retrieve_hybrid_chunks(
        self,
        original_question: str,
        expanded_queries: list[str],
        top_k: int,
    ) -> list[RetrievedChunk]:
        """Combina Multi-Query + MMR (70%) con Similarity directa (30%) vía RRF."""
        ranked_lists: list[tuple[str, float, list[DocumentChunk]]] = []
        total_raw_candidates = 0

        # Distribuimos el peso MMR proporcionalmente entre las sub-consultas generadas.
        per_mmr_weight = self._config.mmr_weight / len(expanded_queries)
        for sub_query in expanded_queries:
            mmr_docs = self._vector_store.search_mmr(
                query=sub_query,
                k=top_k,
                fetch_k=self._config.mmr_fetch_k,
                lambda_mult=self._config.mmr_lambda_mult,
            )
            total_raw_candidates += len(mmr_docs)
            ranked_lists.append(("mmr", per_mmr_weight, mmr_docs))

        # Ejecutamos búsqueda por similitud directa sobre la pregunta original (30%).
        similarity_docs = self._vector_store.search_similarity(
            query=original_question,
            k=top_k,
        )
        total_raw_candidates += len(similarity_docs)
        ranked_lists.append(("similarity", self._config.similarity_weight, similarity_docs))

        # Fusionamos y deduplicamos todos los rankings en un único conjunto final.
        t_rrf = time.perf_counter()
        fused = fuse_ranked_chunks(
            ranked_lists=ranked_lists,
            top_k=top_k,
            rrf_k=self._config.rrf_k,
        )
        record_active_span(
            name="Fusión Híbrida RRF (MMR 70% + Similarity 30%)",
            kind=SpanKind.FUSION,
            started_at=t_rrf,
            inputs={
                "ranked_lists_count": len(ranked_lists),
                "total_raw_candidates": total_raw_candidates,
                "mmr_weight": self._config.mmr_weight,
                "similarity_weight": self._config.similarity_weight,
                "rrf_k": self._config.rrf_k,
                "top_k": top_k,
            },
            outputs={
                "selected_chunks_count": len(fused),
                "ranking": [
                    {
                        "fragmento": c.fragment_number,
                        "fuente": c.source,
                        "pagina": c.page,
                        "score_rrf": c.rrf_score,
                        "estrategias": list(c.strategies),
                    }
                    for c in fused
                ],
            },
        )
        return fused
