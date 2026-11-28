"""Adaptador de lectura de documentos PDF usando `pypdf` (sin dependencia legacy).

Lee todos los archivos `.pdf` oficiales dentro de `pdfs_dir` (incluyendo PDFs con
protección AES de solo lectura gracias a `cryptography`) y traduce cada página a
la entidad pura `RawDocumentPage` con numeración base 1 para lectura humana.
"""

from pathlib import Path

from pypdf import PdfReader

from app.domain.entities.document import KnowledgeDocument, RawDocumentPage
from app.domain.interfaces.document_loader_port import DocumentLoaderPort


class PyPdfDocumentAdapter(DocumentLoaderPort):
    """Carga e inspecciona los archivos PDF oficiales almacenados en `pdfs_dir`."""

    def __init__(self, pdfs_dir: Path) -> None:
        """Recibe la ruta del directorio donde residen los PDFs de la DIAN."""
        self._pdfs_dir = pdfs_dir

    def load_pages(self) -> list[RawDocumentPage]:
        """Extrae el texto página por página de todos los PDFs del directorio."""
        if not self._pdfs_dir.exists():
            return []

        pages: list[RawDocumentPage] = []
        for pdf_path in sorted(self._pdfs_dir.glob("*.pdf")):
            reader = PdfReader(str(pdf_path))
            for page_idx, page in enumerate(reader.pages, start=1):
                content = (page.extract_text() or "").strip()
                # Descartamos páginas sin texto extraíble (p. ej. portadas puramente gráficas).
                if not content:
                    continue

                pages.append(
                    RawDocumentPage(
                        content=content,
                        source=pdf_path.name,
                        page=page_idx,
                    )
                )

        return pages

    def list_documents(self, indexed_sources: set[str]) -> list[KnowledgeDocument]:
        """Inspecciona los PDFs locales y cruza su estado contra el índice vectorial."""
        if not self._pdfs_dir.exists():
            return []

        documents: list[KnowledgeDocument] = []
        for pdf_path in sorted(self._pdfs_dir.glob("*.pdf")):
            pages_count = self._count_pdf_pages(pdf_path)
            documents.append(
                KnowledgeDocument(
                    filename=pdf_path.name,
                    size_bytes=pdf_path.stat().st_size,
                    pages_count=pages_count,
                    indexed=pdf_path.name in indexed_sources,
                )
            )

        return documents

    @staticmethod
    def _count_pdf_pages(pdf_path: Path) -> int:
        """Obtiene el número total de páginas de un PDF sin cargar todo su texto."""
        try:
            reader = PdfReader(str(pdf_path))
            return len(reader.pages)
        except Exception:
            return 0
