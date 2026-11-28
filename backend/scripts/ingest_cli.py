"""Script CLI para ejecutar la ingesta de PDFs de la DIAN desde la terminal.

Reutiliza exactamente el mismo `IngestKnowledgeBaseUseCase` ensamblado en el
Composition Root (`container.py`), manteniendo consistencia total con `/api/ingest`.

Uso:
    python scripts/ingest_cli.py
    python scripts/ingest_cli.py --force
"""

import argparse
import sys
from pathlib import Path

# Aseguramos que `backend/` esté en sys.path al invocar el script directamente.
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.infrastructure.container import get_ingest_knowledge_base_use_case  # noqa: E402


def main() -> None:
    """Parsea argumentos CLI y ejecuta la indexación vectorial de los PDFs."""
    parser = argparse.ArgumentParser(
        description="Indexa los PDFs oficiales de la DIAN en ChromaDB."
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Elimina el índice existente y vuelve a vectorizar todos los PDFs.",
    )
    args = parser.parse_args()

    print("Iniciando ingesta de documentos oficiales DIAN en ChromaDB...")
    use_case = get_ingest_knowledge_base_use_case()
    report = use_case.execute(force_reindex=args.force)

    print("Ingesta completada con éxito:")
    print(f"  - Documentos procesados : {report.documents_processed}")
    print(f"  - Páginas con texto     : {report.pages_loaded}")
    print(f"  - Chunks indexados      : {report.chunks_created}")
    print(f"  - Duración total        : {report.duration_ms} ms")


if __name__ == "__main__":
    main()
