"""Adaptador LLM con LangChain v1 + OpenRouter + salidas estructuradas Pydantic v2.

Implementa `TaxLLMGatewayPort` encapsulando:
- Clientes `ChatOpenAI` apuntando a OpenRouter.
- Salidas estructuradas mediante `llm.with_structured_output(PydanticSchema)` con
  respaldo automático a `json_mode` + validación Pydantic.
- Instrumentación completa de observabilidad (Rayos X): registra el prompt exacto
  enviado (`system_prompt`, `human_prompt`), el método de extracción y el JSON
  validado devuelto en cada etapa (Multi-Query, Generación, Evaluación y Directo).
"""

import json
import re
import time
from typing import TypeVar

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI
from pydantic import BaseModel

from app.adapters.llm.prompts import (
    DIRECT_NO_RAG_SYSTEM_PROMPT,
    GROUNDING_HUMAN_PROMPT,
    GROUNDING_SYSTEM_PROMPT,
    MULTI_QUERY_HUMAN_PROMPT,
    MULTI_QUERY_SYSTEM_PROMPT,
    RAG_HUMAN_PROMPT,
    RAG_SYSTEM_PROMPT,
)
from app.adapters.llm.schemas import (
    ExpandedQueriesSchema,
    GroundingEvaluationSchema,
    TaxAnswerSchema,
)
from app.domain.entities.document import RetrievedChunk
from app.domain.entities.rag_result import Citation, GroundingVerdict, TaxAnswer
from app.domain.entities.trace import SpanKind
from app.domain.exceptions import LLMGatewayError
from app.domain.interfaces.tax_llm_gateway_port import TaxLLMGatewayPort
from app.domain.services.trace_recorder import record_active_span
from app.domain.value_objects.fidelity_score import ConfidenceLevel, FidelityScore

SchemaT = TypeVar("SchemaT", bound=BaseModel)


class OpenRouterLangChainGateway(TaxLLMGatewayPort):
    """Adaptador concreto de `TaxLLMGatewayPort` sobre LangChain v1 y OpenRouter."""

    def __init__(
        self,
        api_key: str,
        base_url: str,
        embedding_model: str,
        query_model: str,
        generation_model: str,
        evaluation_model: str,
    ) -> None:
        """Instancia los clientes `ChatOpenAI` especializados por etapa del pipeline."""
        self._model_names = {
            "embedding": embedding_model,
            "query": query_model,
            "generation": generation_model,
            "evaluation": evaluation_model,
        }

        self._llm_query = ChatOpenAI(
            api_key=api_key,
            base_url=base_url,
            model=query_model,
            temperature=0.0,
        )
        self._llm_generation = ChatOpenAI(
            api_key=api_key,
            base_url=base_url,
            model=generation_model,
            temperature=0.1,
        )
        self._llm_evaluation = ChatOpenAI(
            api_key=api_key,
            base_url=base_url,
            model=evaluation_model,
            temperature=0.0,
        )

    def expand_query(self, question: str) -> list[str]:
        """Genera 3 variantes tributarias validadas con `ExpandedQueriesSchema`."""
        t_start = time.perf_counter()
        human_content = MULTI_QUERY_HUMAN_PROMPT.format(question=question)
        messages = [
            SystemMessage(content=MULTI_QUERY_SYSTEM_PROMPT),
            HumanMessage(content=human_content),
        ]
        try:
            parsed, strategy = self._invoke_structured(
                self._llm_query, messages, ExpandedQueriesSchema
            )
            cleaned = [q.strip() for q in parsed.queries if q.strip()][:3]
            final_queries = cleaned if cleaned else [question]
            record_active_span(
                name="LLM Multi-Query Expansion (Pydantic)",
                kind=SpanKind.MULTI_QUERY,
                started_at=t_start,
                inputs={
                    "system_prompt": MULTI_QUERY_SYSTEM_PROMPT,
                    "human_prompt": human_content,
                },
                outputs={"expanded_queries": final_queries},
                metadata={
                    "model": self._model_names["query"],
                    "schema": "ExpandedQueriesSchema",
                    "structured_strategy": strategy,
                },
            )
            return final_queries
        except Exception as exc:
            record_active_span(
                name="LLM Multi-Query Expansion (Fallback)",
                kind=SpanKind.MULTI_QUERY,
                started_at=t_start,
                inputs={"question": question},
                outputs={"expanded_queries": [question], "fallback_reason": str(exc)},
                metadata={"model": self._model_names["query"]},
                status="error",
            )
            return [question]

    def generate_grounded_answer(
        self,
        question: str,
        chunks: list[RetrievedChunk],
    ) -> TaxAnswer:
        """Genera y valida la respuesta estructurada RAG con `TaxAnswerSchema`."""
        t_start = time.perf_counter()
        context = self._format_chunks_for_prompt(chunks)
        human_content = RAG_HUMAN_PROMPT.format(context=context, question=question)
        messages = [
            SystemMessage(content=RAG_SYSTEM_PROMPT),
            HumanMessage(content=human_content),
        ]
        parsed, strategy = self._invoke_structured(
            self._llm_generation, messages, TaxAnswerSchema
        )
        record_active_span(
            name="LLM Generación Estructurada (TaxAnswerSchema)",
            kind=SpanKind.LLM_GENERATION,
            started_at=t_start,
            inputs={
                "system_prompt": RAG_SYSTEM_PROMPT,
                "human_prompt": human_content,
                "context_chars": len(context),
                "chunks_injected": len(chunks),
            },
            outputs=parsed.model_dump(),
            metadata={
                "model": self._model_names["generation"],
                "schema": "TaxAnswerSchema",
                "structured_strategy": strategy,
            },
        )
        return self._to_domain_answer(parsed)

    def evaluate_grounding(
        self,
        question: str,
        answer: TaxAnswer,
        chunks: list[RetrievedChunk],
    ) -> GroundingVerdict:
        """Audita si la respuesta está respaldada por los fragmentos recuperados."""
        t_start = time.perf_counter()
        context = self._format_chunks_for_prompt(chunks)
        key_points_text = "; ".join(answer.key_points) if answer.key_points else "Ninguno"
        human_content = GROUNDING_HUMAN_PROMPT.format(
            question=question,
            context=context,
            executive_summary=answer.executive_summary,
            detailed_answer=answer.detailed_answer,
            key_points=key_points_text,
        )
        messages = [
            SystemMessage(content=GROUNDING_SYSTEM_PROMPT),
            HumanMessage(content=human_content),
        ]
        parsed, strategy = self._invoke_structured(
            self._llm_evaluation, messages, GroundingEvaluationSchema
        )
        record_active_span(
            name="LLM Evaluador Grounding (GroundingEvaluationSchema)",
            kind=SpanKind.EVALUATION,
            started_at=t_start,
            inputs={
                "system_prompt": GROUNDING_SYSTEM_PROMPT,
                "human_prompt": human_content,
            },
            outputs=parsed.model_dump(),
            metadata={
                "model": self._model_names["evaluation"],
                "schema": "GroundingEvaluationSchema",
                "structured_strategy": strategy,
            },
        )
        return self._to_domain_verdict(parsed)

    def generate_direct_answer(self, question: str) -> str:
        """Invoca el LLM sin contexto documental para el modo comparativo Sin RAG."""
        t_start = time.perf_counter()
        messages = [
            SystemMessage(content=DIRECT_NO_RAG_SYSTEM_PROMPT),
            HumanMessage(content=question),
        ]
        try:
            response = self._llm_generation.invoke(messages)
            content = str(response.content).strip()
            record_active_span(
                name="LLM Directo (Sin RAG)",
                kind=SpanKind.LLM_DIRECT,
                started_at=t_start,
                inputs={
                    "system_prompt": DIRECT_NO_RAG_SYSTEM_PROMPT,
                    "human_prompt": question,
                },
                outputs={"raw_answer": content},
                metadata={"model": self._model_names["generation"]},
            )
            return content
        except Exception as exc:
            raise LLMGatewayError(
                f"Error al generar la respuesta directa sin RAG: {exc}"
            ) from exc

    def get_model_names(self) -> dict[str, str]:
        """Retorna los nombres de los modelos configurados para trazabilidad en la UI."""
        return dict(self._model_names)

    def _invoke_structured(
        self,
        llm: ChatOpenAI,
        messages: list[SystemMessage | HumanMessage],
        schema_cls: type[SchemaT],
    ) -> tuple[SchemaT, str]:
        """Ejecuta `with_structured_output` con respaldo resiliente a JSON validado."""
        try:
            structured_llm = llm.with_structured_output(schema_cls)
            result = structured_llm.invoke(messages)
            if isinstance(result, schema_cls):
                return result, "with_structured_output"
            if isinstance(result, dict):
                return schema_cls.model_validate(result), "with_structured_output_dict"
        except Exception:
            pass

        try:
            schema_json = json.dumps(schema_cls.model_json_schema(), ensure_ascii=False)
            json_instruction = HumanMessage(
                content=(
                    "IMPORTANTE: Responde EXCLUSIVAMENTE con un objeto JSON válido "
                    "(sin texto adicional ni bloques markdown) que cumpla exactamente este "
                    f"esquema JSON:\n{schema_json}"
                )
            )
            raw_response = llm.invoke([*messages, json_instruction])
            raw_text = str(raw_response.content).strip()
            extracted = self._extract_json_object(raw_text)
            return schema_cls.model_validate(extracted), "json_schema_fallback"
        except Exception as exc:
            raise LLMGatewayError(
                f"No fue posible obtener una salida estructurada válida ({schema_cls.__name__}): {exc}"
            ) from exc

    @staticmethod
    def _extract_json_object(raw_text: str) -> dict:
        """Extrae y parsea el primer objeto JSON válido aunque venga envuelto en markdown."""
        cleaned = re.sub(r"^```(?:json)?\s*", "", raw_text.strip(), flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned)

        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
            if not match:
                raise
            return json.loads(match.group(0))

    @staticmethod
    def _format_chunks_for_prompt(chunks: list[RetrievedChunk]) -> str:
        """Formatea los fragmentos recuperados con encabezados numerados y metadatos."""
        blocks = []
        for chunk in chunks:
            header = (
                f"[Fragmento {chunk.fragment_number}] "
                f"- Fuente: {chunk.source} - Página: {chunk.page}"
            )
            blocks.append(f"{header}\n{chunk.content}")
        return "\n\n".join(blocks)

    @staticmethod
    def _to_domain_answer(schema: TaxAnswerSchema) -> TaxAnswer:
        """Traduce el contrato Pydantic `TaxAnswerSchema` a la entidad pura `TaxAnswer`."""
        citations = tuple(
            Citation(
                fragment_number=c.fragmento,
                source=c.fuente,
                page=c.pagina,
                relevant_excerpt=c.extracto_relevante,
            )
            for c in schema.citas
        )
        return TaxAnswer(
            executive_summary=schema.resumen_ejecutivo,
            detailed_answer=schema.respuesta_detallada,
            key_points=tuple(schema.puntos_clave),
            citations=citations,
            has_sufficient_info=schema.informacion_suficiente,
        )

    @staticmethod
    def _to_domain_verdict(schema: GroundingEvaluationSchema) -> GroundingVerdict:
        """Traduce `GroundingEvaluationSchema` a `GroundingVerdict` con `FidelityScore`."""
        score = FidelityScore(schema.puntaje_fidelidad)
        return GroundingVerdict(
            is_grounded=schema.respaldada_por_contexto,
            fidelity_score=score,
            confidence_level=ConfidenceLevel(schema.nivel_confianza),
            justification=schema.justificacion,
        )
