# TributaRAG — Asistente Tributario DIAN (Colombia)

Proyecto Final del **Diplomado en Inteligencia Artificial Generativa (Universidad de La Sabana)**.  
Sistema **RAG (Retrieval-Augmented Generation)** construido bajo **Clean Architecture**, **LangChain v1+**, **ChromaDB**, **Pydantic v2**, **FastAPI** y **React 19 + Tailwind CSS + Framer Motion**.

---

## Características Principales

- **Base de conocimiento oficial DIAN (`data/pdfs/`):** 5 documentos vigentes (42 páginas útiles → 292 chunks):
  - `calendario_tributario_2026.pdf`
  - `formulario_210_2025.pdf`
  - `guia_regimen_simple_rst.pdf`
  - `abece_factura_electronica.pdf`
  - `abece_rut_inscripcion.pdf`
- **Clean Architecture (4 capas):** núcleo `domain/` 100% puro sin frameworks, `use_cases/` testeables en memoria, `adapters/` (PyPDF, RecursiveCharacterTextSplitter, `langchain-chroma`, OpenRouter + Pydantic, FastAPI) e `infrastructure/` (Composition Root).
- **Retrieval Híbrido Single-Pass:** Multi-Query (3 variantes validadas con Pydantic) + MMR (70%) + Similarity (30%) combinados con **Reciprocal Rank Fusion (RRF)**.
- **Doble blindaje Pydantic v2:** validación estricta tanto en `llm.with_structured_output(...)` como en los DTOs HTTP de FastAPI.
- **Evaluador de Fidelidad (Grounding Check):** verifica si cada respuesta está respaldada por los fragmentos recuperados.
- **Modo Comparativo "Sin RAG vs. Con RAG":** demostración en vivo lado a lado frente a un LLM sin contexto documental.

---

## Puesta en Marcha Rápida

### 1. Configurar credenciales (`.env`)
Copia la plantilla y agrega tu clave de OpenRouter:
```bash
cp .env.example .env
```
Edita `.env` y asigna `OPENROUTER_API_KEY` (también se acepta `OPENAI_API_KEY`).

### 2. Indexar los PDFs y levantar el Backend (FastAPI)
```bash
cd backend
.venv/bin/python scripts/ingest_cli.py --force
.venv/bin/uvicorn app.infrastructure.main:app --reload --port 8000
```
Documentación interactiva OpenAPI disponible en `http://127.0.0.1:8000/docs`.

### 3. Levantar el Frontend (React + Vite)
En una segunda terminal:
```bash
cd frontend
npm run dev
```
Abre `http://localhost:5173`.

---

## Pruebas Unitarias (Clean Architecture Offline)

Las 17 pruebas unitarias validan Value Objects, fusión RRF, casos de uso y endpoints HTTP usando adaptadores en memoria (sin red ni ChromaDB):

```bash
cd backend
.venv/bin/pytest
```

Para ver el diseño completo, diagramas y contratos, consulta [ARCHITECTURE.md](./ARCHITECTURE.md).
