"""Pruebas unitarias del núcleo de dominio (Value Objects y fusión RRF).

Verifican invariantes de negocio y el algoritmo puro Reciprocal Rank Fusion
sin depender de ningún framework ni servicio externo.
"""

import unittest

from app.domain.entities.document import DocumentChunk
from app.domain.exceptions import InvalidFidelityScoreError, InvalidTaxQueryError
from app.domain.services.rrf_fusion import fuse_ranked_chunks
from app.domain.value_objects.fidelity_score import ConfidenceLevel, FidelityScore
from app.domain.value_objects.tax_query import TaxQuery


class TestValueObjects(unittest.TestCase):
    """Verifica las reglas de validación de TaxQuery y FidelityScore."""

    def test_tax_query_normalizes_whitespace(self) -> None:
        query = TaxQuery("   ¿Cuándo   vence   la renta 2026?  ")
        self.assertEqual(query.text, "¿Cuándo vence la renta 2026?")

    def test_tax_query_rejects_too_short_input(self) -> None:
        with self.assertRaises(InvalidTaxQueryError):
            TaxQuery("  a ")

    def test_tax_query_rejects_excessive_length(self) -> None:
        with self.assertRaises(InvalidTaxQueryError):
            TaxQuery("x" * 1001)

    def test_fidelity_score_maps_confidence_levels(self) -> None:
        self.assertEqual(FidelityScore(0.95).confidence_level, ConfidenceLevel.HIGH)
        self.assertEqual(FidelityScore(0.65).confidence_level, ConfidenceLevel.MEDIUM)
        self.assertEqual(FidelityScore(0.25).confidence_level, ConfidenceLevel.LOW)

    def test_fidelity_score_rejects_out_of_bounds_values(self) -> None:
        with self.assertRaises(InvalidFidelityScoreError):
            FidelityScore(1.5)
        with self.assertRaises(InvalidFidelityScoreError):
            FidelityScore(-0.1)


class TestReciprocalRankFusion(unittest.TestCase):
    """Verifica deduplicación, ponderación y ordenamiento del servicio RRF."""

    def test_rrf_prioritizes_chunk_appearing_in_both_strategies(self) -> None:
        chunk_shared = DocumentChunk(
            content="Los plazos de renta personas naturales inician en agosto.",
            source="calendario_tributario_2026.pdf",
            page=5,
        )
        chunk_only_mmr = DocumentChunk(
            content="El Formulario 210 aplica para residentes fiscales.",
            source="formulario_210_2025.pdf",
            page=1,
        )
        chunk_only_sim = DocumentChunk(
            content="La inscripción en el RUT es gratuita en línea.",
            source="abece_rut_inscripcion.pdf",
            page=1,
        )

        # chunk_shared aparece en ambos rankings (MMR y Similarity), por lo que debe quedar #1.
        fused = fuse_ranked_chunks(
            ranked_lists=[
                ("mmr", 0.7, [chunk_only_mmr, chunk_shared]),
                ("similarity", 0.3, [chunk_shared, chunk_only_sim]),
            ],
            top_k=3,
            rrf_k=60,
        )

        self.assertEqual(len(fused), 3)
        self.assertEqual(fused[0].source, "calendario_tributario_2026.pdf")
        self.assertEqual(fused[0].fragment_number, 1)
        self.assertEqual(fused[0].strategies, ("mmr", "similarity"))
        self.assertGreater(fused[0].rrf_score, fused[1].rrf_score)


if __name__ == "__main__":
    unittest.main()
