"""Caso de uso: comparación directa 'Sin RAG vs. Con RAG'.

Cumple explícitamente con la recomendación final del diplomado: demostrar la
diferencia práctica entre preguntarle a un LLM genérico sin contexto documental
y consultar el pipeline RAG fundamentado en los PDFs oficiales de la DIAN.
"""

import time

from app.domain.entities.rag_result import ComparisonResult
from app.domain.interfaces.tax_llm_gateway_port import TaxLLMGatewayPort
from app.domain.value_objects.tax_query import TaxQuery
from app.use_cases.ask_tax_question import AskTaxQuestionUseCase


class CompareRagModesUseCase:
    """Ejecuta la misma consulta en modo directo (Sin RAG) y en modo RAG completo."""

    def __init__(
        self,
        llm_gateway: TaxLLMGatewayPort,
        ask_tax_question_use_case: AskTaxQuestionUseCase,
    ) -> None:
        """Inyecta el gateway LLM directo y el caso de uso RAG principal."""
        self._llm_gateway = llm_gateway
        self._ask_rag = ask_tax_question_use_case

    def execute(self, raw_question: str, top_k: int | None = None) -> ComparisonResult:
        """Valida la consulta y produce ambas respuestas con sus métricas de latencia."""
        # 1. Validamos la pregunta antes de ejecutar cualquiera de los dos modos.
        query = TaxQuery(raw_question)

        # 2. Ejecutamos la respuesta directa del modelo sin contexto documental.
        started_direct = time.perf_counter()
        without_rag_answer = self._llm_gateway.generate_direct_answer(query.text)
        latency_without_rag_ms = int((time.perf_counter() - started_direct) * 1000)

        # 3. Ejecutamos el flujo RAG completo (incluyendo evaluación de fidelidad).
        with_rag_result = self._ask_rag.execute(
            raw_question=query.text,
            top_k=top_k,
            include_evaluation=True,
        )

        return ComparisonResult(
            question=query.text,
            without_rag_answer=without_rag_answer,
            with_rag_result=with_rag_result,
            latency_without_rag_ms=latency_without_rag_ms,
        )
