"""Puertos abstractos (interfaces) que definen cómo el dominio interactúa con el exterior."""

from app.domain.interfaces.document_loader_port import DocumentLoaderPort
from app.domain.interfaces.tax_llm_gateway_port import TaxLLMGatewayPort
from app.domain.interfaces.text_splitter_port import TextSplitterPort
from app.domain.interfaces.vector_store_port import VectorStorePort

__all__ = [
    "DocumentLoaderPort",
    "TaxLLMGatewayPort",
    "TextSplitterPort",
    "VectorStorePort",
]
