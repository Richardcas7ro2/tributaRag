"""Excepciones explícitas del núcleo de dominio.

En Clean Architecture y Clean Code se prefieren excepciones tipadas de dominio
en lugar de retornar valores None ambiguos o códigos numéricos mágicos.
La capa de adaptadores HTTP traduce estas excepciones a códigos HTTP apropiados.
"""


class DomainError(Exception):
    """Excepción base para cualquier regla de negocio violada en el dominio."""


class InvalidTaxQueryError(DomainError):
    """Se lanza cuando la consulta del usuario no cumple las invariantes mínimas."""


class InvalidFidelityScoreError(DomainError):
    """Se lanza cuando un puntaje de fidelidad queda fuera del rango [0.0, 1.0]."""


class EmptyKnowledgeBaseError(DomainError):
    """Se lanza al consultar un índice vectorial que aún no tiene documentos indexados."""


class DocumentSourceNotFoundError(DomainError):
    """Se lanza cuando no existen PDFs disponibles en el directorio de origen."""


class LLMGatewayError(DomainError):
    """Se lanza cuando el proveedor de modelos de lenguaje falla o retorna salida inválida."""
