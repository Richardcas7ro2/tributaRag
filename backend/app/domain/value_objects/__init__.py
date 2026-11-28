"""Objetos de valor inmutables del dominio tributario."""

from app.domain.value_objects.fidelity_score import ConfidenceLevel, FidelityScore
from app.domain.value_objects.tax_query import TaxQuery

__all__ = ["ConfidenceLevel", "FidelityScore", "TaxQuery"]
