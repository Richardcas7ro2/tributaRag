"""Puerto abstracto para la comunicación con el proveedor de modelos de lenguaje (LLM).

Define las cuatro operaciones de IA requeridas por el dominio tributario:
1. Expansión Multi-Query (3 variantes de búsqueda).
2. Generación de respuesta estructurada basada en contexto RAG.
3. Evaluación de fidelidad (grounding check) frente a los fragmentos recuperados.
4. Generación directa sin RAG para el modo comparativo de sustentación.
"""

from abc import ABC, abstractmethod

from app.domain.entities.document import RetrievedChunk
from app.domain.entities.rag_result import GroundingVerdict, TaxAnswer


class TaxLLMGatewayPort(ABC):
    """Contrato que implementa el adaptador de LangChain + OpenRouter + Pydantic."""

    @abstractmethod
    def expand_query(self, question: str) -> list[str]:
        """Genera 3 reformulaciones tributarias de la consulta para ampliar cobertura."""

    @abstractmethod
    def generate_grounded_answer(
        self,
        question: str,
        chunks: list[RetrievedChunk],
    ) -> TaxAnswer:
        """Construye una respuesta estructurada apoyada únicamente en los fragmentos dados."""

    @abstractmethod
    def evaluate_grounding(
        self,
        question: str,
        answer: TaxAnswer,
        chunks: list[RetrievedChunk],
    ) -> GroundingVerdict:
        """Verifica si la respuesta generada está respaldada por los fragmentos recuperados."""

    @abstractmethod
    def generate_direct_answer(self, question: str) -> str:
        """Responde la consulta usando solo el conocimiento general del LLM (sin RAG)."""

    @abstractmethod
    def get_model_names(self) -> dict[str, str]:
        """Retorna un diccionario con los nombres de modelos activos por etapa."""
