"""Adaptador de fragmentación usando `RecursiveCharacterTextSplitter` de LangChain.

Divide las páginas en fragmentos con solapamiento configurable (`chunk_size=1000`,
`chunk_overlap=200` por defecto), preservando la coherencia de párrafos y oraciones
tal como recomienda la documentación oficial de LangChain v1+.
"""

from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.domain.entities.document import DocumentChunk, RawDocumentPage
from app.domain.interfaces.text_splitter_port import TextSplitterPort


class RecursiveSplitterAdapter(TextSplitterPort):
    """Implementa `TextSplitterPort` delegando en `RecursiveCharacterTextSplitter`."""

    def __init__(self, chunk_size: int = 1000, chunk_overlap: int = 200) -> None:
        """Configura el tamaño máximo y el solapamiento entre chunks consecutivos."""
        self._splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            separators=["\n\n", "\n", ". ", " ", ""],
        )

    def split_pages(self, pages: list[RawDocumentPage]) -> list[DocumentChunk]:
        """Convierte páginas de dominio en fragmentos listos para vectorización."""
        # Convertimos temporalmente a Document de LangChain para usar el splitter oficial.
        lc_docs = [
            Document(
                page_content=page.content,
                metadata={"source": page.source, "page": page.page},
            )
            for page in pages
        ]

        split_docs = self._splitter.split_documents(lc_docs)

        # Traducimos de vuelta a entidades puras `DocumentChunk` con índice secuencial.
        return [
            DocumentChunk(
                content=doc.page_content.strip(),
                source=str(doc.metadata.get("source", "desconocido")),
                page=int(doc.metadata.get("page", 1)),
                chunk_index=idx,
            )
            for idx, doc in enumerate(split_docs)
            if doc.page_content and doc.page_content.strip()
        ]
