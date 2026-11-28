"""Servicio puro de dominio: Reciprocal Rank Fusion (RRF).

Implementa la fusión ponderada de múltiples listas ordenadas de fragmentos
(provenientes de búsquedas MMR y Similarity sobre las sub-consultas Multi-Query).

Fórmula RRF para cada fragmento `d`:
    score(d) = sum_i( weight_i / (rrf_k + rank_i(d)) )

Al vivir en el núcleo de dominio como función pura (sin dependencias de LangChain),
es determinística, transparente para la sustentación y 100% testeable en unidad.
"""

from dataclasses import dataclass

from app.domain.entities.document import DocumentChunk, RetrievedChunk


@dataclass
class _FusionAccumulator:
    """Acumulador interno por fragmento único durante la ejecución de RRF."""

    chunk: DocumentChunk
    score: float
    strategies: set[str]


def _chunk_identity(chunk: DocumentChunk) -> tuple[str, int, str]:
    """Construye una clave determinística para deduplicar fragmentos idénticos."""
    # Usamos fuente, página y el contenido normalizado para detectar duplicados exactos.
    return (chunk.source, chunk.page, chunk.content.strip())


def fuse_ranked_chunks(
    ranked_lists: list[tuple[str, float, list[DocumentChunk]]],
    top_k: int,
    rrf_k: int = 60,
) -> list[RetrievedChunk]:
    """Combina múltiples rankings ponderados mediante Reciprocal Rank Fusion (RRF).

    Args:
        ranked_lists: Lista de tuplas `(nombre_estrategia, peso, chunks_ordenados)`.
        top_k: Cantidad máxima de fragmentos finales a retornar.
        rrf_k: Constante de suavizado RRF (valor estándar en literatura IR: 60).

    Returns:
        Lista ordenada de `RetrievedChunk` deduplicados y numerados de 1 a `top_k`.
    """
    accumulators: dict[tuple[str, int, str], _FusionAccumulator] = {}

    # 1. Recorremos cada ranking y acumulamos su contribución ponderada 1 / (k + rango).
    for strategy_name, weight, chunks in ranked_lists:
        if weight <= 0:
            continue

        for rank, chunk in enumerate(chunks, start=1):
            key = _chunk_identity(chunk)
            contribution = weight / (rrf_k + rank)

            if key not in accumulators:
                accumulators[key] = _FusionAccumulator(
                    chunk=chunk,
                    score=contribution,
                    strategies={strategy_name},
                )
            else:
                accumulators[key].score += contribution
                accumulators[key].strategies.add(strategy_name)

    # 2. Ordenamos de mayor a menor puntaje RRF (desempate determinístico por fuente/página).
    ordered = sorted(
        accumulators.values(),
        key=lambda item: (-item.score, item.chunk.source, item.chunk.page),
    )

    # 3. Convertimos los mejores `top_k` en entidades inmutables `RetrievedChunk`.
    return [
        RetrievedChunk(
            fragment_number=index,
            content=item.chunk.content,
            source=item.chunk.source,
            page=item.chunk.page,
            rrf_score=round(item.score, 6),
            strategies=tuple(sorted(item.strategies)),
        )
        for index, item in enumerate(ordered[:top_k], start=1)
    ]
