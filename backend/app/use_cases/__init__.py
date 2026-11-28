"""Capa 2 — Casos de Uso (Application Business Rules).

Orquestan las entidades del dominio mediante puertos abstractos (ABC).
Nunca importan frameworks externos ni adaptadores concretos.
"""

from app.use_cases.ask_tax_question import AskTaxQuestionUseCase
from app.use_cases.compare_rag_modes import CompareRagModesUseCase
from app.use_cases.get_system_status import GetSystemStatusUseCase, SystemHealth
from app.use_cases.ingest_knowledge_base import IngestKnowledgeBaseUseCase

__all__ = [
    "AskTaxQuestionUseCase",
    "CompareRagModesUseCase",
    "GetSystemStatusUseCase",
    "IngestKnowledgeBaseUseCase",
    "SystemHealth",
]
