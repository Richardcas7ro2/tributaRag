# Guía de Arquitectura (Clean Architecture) y Plan de Trabajo — Asistente Tributario DIAN (RAG)

> **Propósito de este documento:** Servir como fuente única de verdad (SSOT) técnica y funcional para el desarrollo del Proyecto Final del **Diplomado en IA Generativa (Universidad de La Sabana)**. Cualquier desarrollador o agente de IA que colabore en este repositorio debe respetar estrictamente las fronteras de **Clean Architecture**, las reglas de **Clean Code**, los estándares de **LangChain v1+** y los contratos definidos aquí.

---

## 1. Contexto y Objetivo del Proyecto

- **Nombre tentativo:** **TributaRAG** (Asistente Tributario Inteligente DIAN Colombia).
- **Dominio:** Normativa y trámites tributarios vigentes en Colombia (DIAN).
- **Problema que resuelve:** Los modelos de lenguaje genéricos alucinan o mezclan normativa tributaria desactualizada (topes en UVT, fechas de vencimiento, requisitos de formularios y regímenes). Un sistema RAG fundamentado en documentos oficiales de la DIAN entrega respuestas precisas, citables y verificables.
- **Requisitos académicos (`Proyecto Final Diplomado.pdf`):**
  1. Interfaz de entrada para consultas del usuario.
  2. Base de conocimiento propia del dominio elegido.
  3. Mecanismo de recuperación de información (retrieval).
  4. Conexión funcional con un LLM.
  5. Respuesta generada usando el contexto recuperado (demostrando la diferencia frente a un chat genérico sin RAG).
  6. Explicación clara del flujo implementado, visibilidad de los fragmentos recuperados y preparación de insumos para la sustentación (máx. 10 minutos, 14 puntos mínimos).

---

## 2. Base de Conocimiento (`data/pdfs/`)

Documentos oficiales descargados desde `www.dian.gov.co`:

| Archivo | Tamaño | Contenido principal |
| :--- | :--- | :--- |
| `data/pdfs/calendario_tributario_2026.pdf` | 1.3 MB | Plazos y fechas oficiales de vencimientos tributarios 2026. |
| `data/pdfs/formulario_210_2025.pdf` | 1.1 MB | Formulario 210 e instructivo oficial de Renta Personas Naturales. |
| `data/pdfs/guia_regimen_simple_rst.pdf` | 2.3 MB | Guía práctica del Régimen Simple de Tributación (RST). |
| `data/pdfs/abece_factura_electronica.pdf` | 910 KB | Abecé oficial del Sistema de Factura Electrónica. |
| `data/pdfs/abece_rut_inscripcion.pdf` | 209 KB | Abecé oficial de inscripción en línea del RUT. |

**Regla de higiene documental:** No incorporar documentos de vigencias obsoletas (p. ej. 2019–2020) para evitar contradicciones de UVT, topes o normativa derogada.

---

## 3. Clean Architecture y Regla de Dependencias

El backend implementa **Clean Architecture (Ports & Adapters)** estricta. Las dependencias apuntan **exclusivamente hacia adentro**:

```mermaid
flowchart TD
    subgraph INFRA["4. Frameworks & Infrastructure (Composition Root)"]
        CFG["Settings (.env)"]
        DI["DI Container (container.py)"]
        APP["FastAPI App (main.py)"]
    end

    subgraph ADAPTERS["3. Interface Adapters (Driving & Driven)"]
        API["Driving: REST Routers +\nHTTP DTOs (Pydantic v2)"]
        LLM_AD["Driven: OpenRouterLangChainGateway\n(with_structured_output + Pydantic v2)"]
        VS_AD["Driven: ChromaVectorStoreAdapter\n(langchain-chroma + MMR/Similarity)"]
        DOC_AD["Driven: PyPdfDocumentAdapter +\nRecursiveSplitterAdapter"]
    end

    subgraph UC["2. Application / Use Cases (Reglas de aplicación)"]
        UC1["AskTaxQuestionUseCase\n(Single-Pass Hybrid RRF + Gen + Eval)"]
        UC2["CompareRagModesUseCase\n(Sin RAG vs. Con RAG)"]
        UC3["IngestKnowledgeBaseUseCase"]
        UC4["GetKnowledgeBaseStatusUseCase"]
    end

    subgraph DOM["1. Domain Core (Python puro — CERO imports de frameworks)"]
        ENT["Entities & Value Objects\n(TaxQuery, DocumentChunk, Citation,\nTaxAnswer, GroundingVerdict, DocumentInfo)"]
        PORTS["Abstract Ports (ABC)\n(VectorStorePort, TaxLLMGatewayPort,\nDocumentLoaderPort, TextSplitterPort)"]
        EXC["Domain Exceptions"]
    end

    INFRA --> ADAPTERS
    INFRA --> UC
    ADAPTERS --> UC
    ADAPTERS --> DOM
    UC --> DOM
```

### Reglas inviolables de fronteras

1. **Regla de dependencia (Dependency Rule):**
   - `domain/` NO importa absolutamente nada de `use_cases/`, `adapters/`, `infrastructure/`, `fastapi`, `pydantic`, `langchain` ni `chromadb`. Solo biblioteca estándar de Python (`dataclasses`, `abc`, `typing`, `enum`).
   - `use_cases/` SOLO importa de `domain/`. Nunca importa adaptadores concretos ni frameworks.
   - `adapters/` implementa los puertos de `domain/interfaces/` y traduce modelos externos (Pydantic DTOs, LangChain `Document`, esquemas LLM) hacia/desde entidades puras de `domain/entities/`.
   - `infrastructure/` es el único punto (Composition Root) que ensambla implementaciones concretas e inyecta dependencias a los casos de uso.
2. **Dónde vive Pydantic v2 en Clean Architecture:**
   - **Frontera HTTP (`adapters/api/dtos.py`):** Valida requests y responses de FastAPI.
   - **Frontera LLM (`adapters/llm/schemas.py`):** Define los esquemas usados con `model.with_structured_output(...)` para garantizar que el LLM devuelva los campos exactos requeridos antes de mapearlos a entidades puras del dominio.
   - De este modo obtenemos **doble blindaje Pydantic** sin contaminar el núcleo de dominio.
3. **Retrieval en un solo paso (Single-Pass Retrieval):** `AskTaxQuestionUseCase` coordina Multi-Query + búsqueda MMR (70%) + Similarity (30%) + fusión RRF (algoritmo puro en dominio/caso de uso) **una única vez**, reutilizando esos mismos chunks en generación, evaluación y respuesta.
4. **Testabilidad sin infraestructura:** Todo caso de uso debe tener pruebas unitarias ejecutables en milisegundos usando **adaptadores en memoria** (`InMemoryVectorStore`, `FakeTaxLLMGateway`, `InMemoryDocumentLoader`), sin necesidad de red, OpenRouter ni ChromaDB.

---

## 4. Principios de Clean Code Aplicados

- **Nombres reveladores de intención:** clases como sustantivos (`AskTaxQuestionUseCase`, `ChromaVectorStoreAdapter`), métodos como verbos (`execute`, `search_mmr`, `evaluate_grounding`).
- **Funciones pequeñas y responsabilidad única (SRP):** cada función hace una sola cosa y mantiene un único nivel de abstracción (objetivo: <= 20–25 líneas).
- **Objetos de valor inmutables (`@dataclass(frozen=True)`):** validan invariantes en `__post_init__` (ej. `TaxQuery` no vacío, `FidelityScore` en `[0.0, 1.0]`).
- **Excepciones de dominio explícitas:** sin códigos de error mágicos ni retornos `None` ambiguos.
- **Pruebas F.I.R.S.T.:** rápidas, independientes, repetibles, autovalidables y oportunas.
- **Documentación pedagógica en código (obligatoria por requerimiento académico):** cada módulo, clase y bloque lógico relevante (en backend Python y frontend TypeScript/React) debe incluir docstrings y comentarios claros en español neutro profesional explicando *qué se hizo*, *por qué* y *qué hace cada bloque*, de forma que cualquier lector o evaluador entienda el flujo completo al leer el archivo.

---

## 5. Decisiones Técnicas Verificadas con LangChain v1+

Verificadas mediante los MCP oficiales (`docs-langchain` y `reference-langchain`):

| Capa | Tecnología / Paquete | Rol y alineación con LangChain v1+ |
| :--- | :--- | :--- |
| **Carga de PDFs** | `PyPDFDirectoryLoader` (`langchain-community`, `pypdf`) | Encapsulado en `PyPdfDocumentAdapter` implementando `DocumentLoaderPort`. |
| **Chunking** | `RecursiveCharacterTextSplitter` (`langchain-text-splitters`) | Estándar oficial recomendado (`chunk_size=1000`, `chunk_overlap=200`), encapsulado en `RecursiveSplitterAdapter`. |
| **Vector Store** | `Chroma` (`langchain-chroma`) | Paquete oficial v1+ (reemplaza al legacy `langchain_community.vectorstores.Chroma`), encapsulado en `ChromaVectorStoreAdapter`. |
| **Embeddings** | `OpenAIEmbeddings` (`langchain-openai`) vía OpenRouter | Modelo `nvidia/nemotron-3.5-embed-8b:free` con `check_embedding_ctx_length=False`. |
| **LLM & Structured Output** | `ChatOpenAI` + `.with_structured_output(PydanticSchema)` | Estándar oficial v1+, encapsulado en `OpenRouterLangChainGateway`. Fallback automático a `method="json_mode"` + validación Pydantic si el modelo free de OpenRouter no soporta tool-calling estricto. |
| **Retrieval Híbrido** | Multi-Query (Pydantic) + MMR (70%) + Similarity (30%) + RRF | Evita depender del paquete legacy `langchain-classic`. La lógica de fusión RRF es pura, determinística y 100% testeable en unidad. |
| **API REST** | FastAPI + Uvicorn + Pydantic v2 | Capa delgada (`adapters/api/`): parsea DTO, invoca Use Case inyectado, mapea respuesta HTTP. |
| **Frontend** | React 19 + Vite + TypeScript + Tailwind CSS + Framer Motion + Lucide | Separado por capas (`domain/`, `application/`, `infrastructure/`, `presentation/`) con patrón Container–Presentational. |

---

## 6. Contratos Pydantic v2 (Fronteras LLM y HTTP)

### 6.1 Frontera LLM (`backend/app/adapters/llm/schemas.py`)

Estos modelos se pasan a `llm.with_structured_output(...)` y luego se mapean a entidades puras de `domain/entities/`:

```python
from typing import Literal
from pydantic import BaseModel, Field

class ExpandedQueriesSchema(BaseModel):
    """Variantes de búsqueda generadas para Multi-Query Retrieval."""
    queries: list[str] = Field(
        min_length=3,
        max_length=3,
        description="Exactamente 3 reformulaciones tributarias de la consulta original."
    )

class CitationSchema(BaseModel):
    """Referencia verificable a un fragmento recuperado."""
    fragmento: int = Field(ge=1, description="Número de fragmento en el contexto (1..N).")
    fuente: str = Field(description="Nombre del archivo PDF oficial de la DIAN.")
    pagina: int | str = Field(description="Número de página del PDF (base 1).")
    extracto_relevante: str = Field(description="Cita breve o dato exacto tomado del fragmento.")

class TaxAnswerSchema(BaseModel):
    """Respuesta estructurada principal del Módulo Generador RAG."""
    resumen_ejecutivo: str = Field(description="Respuesta directa y clara en 1 o 2 oraciones.")
    respuesta_detallada: str = Field(description="Explicación estructurada basada únicamente en el contexto.")
    puntos_clave: list[str] = Field(
        default_factory=list,
        description="Lista de puntos accionables: fechas, topes UVT, formularios o requisitos."
    )
    citas: list[CitationSchema] = Field(
        default_factory=list,
        description="Citas exactas que respaldan la respuesta."
    )
    informacion_suficiente: bool = Field(
        description="True si los documentos recuperados contienen datos suficientes; False en caso contrario."
    )

class GroundingEvaluationSchema(BaseModel):
    """Veredicto del Módulo Evaluador de fidelidad respecto al contexto recuperado."""
    respaldada_por_contexto: bool = Field(description="Indica si la respuesta se sostiene en los fragmentos.")
    puntaje_fidelidad: float = Field(ge=0.0, le=1.0, description="Nivel de adherencia al contexto entre 0 y 1.")
    nivel_confianza: Literal["alta", "media", "baja"] = Field(description="Clasificación legible de confianza.")
    justificacion: str = Field(description="Explicación breve de por qué la respuesta es o no fiel a las fuentes.")
```

### 6.2 Frontera HTTP (`backend/app/adapters/api/dtos.py`)

| Método | Ruta | Request DTO | Response DTO |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | `HealthResponseDTO` (estado, chunks indexados, vectorstore listo) |
| `GET` | `/api/documents` | — | `DocumentsListResponseDTO` (lista de PDFs en `data/pdfs/`, tamaño, páginas) |
| `GET` | `/api/config` | — | `PipelineConfigResponseDTO` (retriever, parámetros MMR/RRF, modelos, splitter) |
| `POST` | `/api/ingest` | `IngestRequestDTO` (`force_reindex: bool`) | `IngestResponseDTO` (documentos procesados, chunks creados, duración) |
| `POST` | `/api/query` | `QueryRequestDTO` (`question`, `top_k`, `include_evaluation`) | `QueryResponseDTO` (sub-queries, respuesta estructurada, evaluación, chunks, latencia) |
| `POST` | `/api/compare` | `CompareRequestDTO` (`question`, `top_k`) | `CompareResponseDTO` (`without_rag`, `with_rag`, latencias) |

---

## 7. Diseño del Frontend Moderno (Clean Architecture + Container/Presentational)

- **Estética:** Editorial Fintech / Legal-Tech en modo oscuro refinado, tipografía nítida, profundidad sutil, acentos esmeralda/dorado y micro-interacciones fluidas con **Framer Motion**.
- **Vistas clave:**
  1. **Workspace de Consulta RAG:** Preguntas sugeridas para demo, animación de pipeline paso a paso (*Multi-Query → Búsqueda Híbrida RRF → Generación Pydantic → Grounding Check*), tarjeta de respuesta estructurada (resumen, puntos clave, citas clickeables, indicador de confianza).
  2. **Inspector de Evidencia lateral:** Muestra las 3 sub-consultas generadas y los fragmentos exactos recuperados (PDF, página, estrategia MMR/Similarity, score RRF) con resaltado interactivo al pulsar una cita.
  3. **Comparador "Sin RAG vs. Con RAG":** Vista dividida (*split-screen*) en vivo que evidencia el valor real del RAG frente a un LLM genérico.
  4. **Explorador de Base de Conocimiento:** Tarjetas de los 5 PDFs de la DIAN, parámetros activos del pipeline y control de re-indexación.

---

## 8. Estructura de Directorios (Clean Architecture)

```text
proyecto/
├── ARCHITECTURE.md
├── Proyecto Final Diplomado.pdf
├── .env.example
├── .gitignore
├── data/
│   └── pdfs/                                 # 5 PDFs oficiales de la DIAN
├── chroma_db/                                # Persistencia local ChromaDB (ignorada en git)
├── backend/
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── app/
│   │   ├── domain/                           # CAPA 1: Núcleo puro (CERO frameworks)
│   │   │   ├── entities/
│   │   │   │   ├── document.py               # RawDocument, DocumentChunk, KnowledgeDocument
│   │   │   │   ├── rag_result.py             # Citation, TaxAnswer, GroundingVerdict, RagResult, ComparisonResult
│   │   │   │   └── pipeline_config.py        # RetrievalConfig, ModelConfig, PipelineInfo
│   │   │   ├── value_objects/
│   │   │   │   ├── tax_query.py              # TaxQuery (validado en __post_init__)
│   │   │   │   └── fidelity_score.py         # FidelityScore (invariante 0..1)
│   │   │   ├── services/
│   │   │   │   └── rrf_fusion.py             # Función pura de Reciprocal Rank Fusion
│   │   │   ├── interfaces/                   # Puertos abstractos (ABC)
│   │   │   │   ├── document_loader_port.py
│   │   │   │   ├── text_splitter_port.py
│   │   │   │   ├── vector_store_port.py
│   │   │   │   └── tax_llm_gateway_port.py
│   │   │   └── exceptions.py                 # DomainError, EmptyKnowledgeBaseError, etc.
│   │   ├── use_cases/                        # CAPA 2: Casos de uso (solo importa domain/)
│   │   │   ├── ingest_knowledge_base.py
│   │   │   ├── ask_tax_question.py
│   │   │   ├── compare_rag_modes.py
│   │   │   └── get_system_status.py
│   │   ├── adapters/                         # CAPA 3: Adaptadores concretos
│   │   │   ├── documents/
│   │   │   │   ├── pypdf_document_loader.py
│   │   │   │   └── recursive_text_splitter.py
│   │   │   ├── vectorstore/
│   │   │   │   └── chroma_vector_store.py    # langchain-chroma
│   │   │   ├── llm/
│   │   │   │   ├── prompts.py                # Prompts tributarios DIAN
│   │   │   │   ├── schemas.py                # Modelos Pydantic v2 para with_structured_output
│   │   │   │   └── openrouter_langchain_gateway.py
│   │   │   └── api/
│   │   │       ├── dtos.py                   # DTOs HTTP Pydantic v2
│   │   │       ├── mappers.py                # Traducción Domain <-> HTTP DTO
│   │   │       └── routes.py                 # Routers FastAPI delgados
│   │   └── infrastructure/                   # CAPA 4: Composition Root y configuración
│   │       ├── settings.py                   # Carga tipada de .env
│   │       ├── container.py                  # Inyección de dependencias (DI)
│   │       └── main.py                       # App FastAPI, CORS y handlers de error
│   └── tests/
│       ├── fakes/                            # Adaptadores en memoria para tests unitarios
│       │   ├── in_memory_vector_store.py
│       │   ├── fake_llm_gateway.py
│       │   └── in_memory_document_loader.py
│       └── unit/
│           ├── test_value_objects.py
│           ├── test_rrf_fusion.py
│           ├── test_ingest_use_case.py
│           ├── test_ask_tax_question_use_case.py
│           └── test_compare_rag_modes_use_case.py
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.ts
    ├── index.html
    └── src/
        ├── domain/types/rag.ts               # Modelos de dominio TS
        ├── infrastructure/api/ragApiClient.ts# Adaptador HTTP hacia FastAPI
        ├── application/hooks/                # Hooks contenedores (useRagChat, useCompare, useKnowledgeBase)
        └── presentation/
            ├── layout/AppShell.tsx
            ├── components/                   # Componentes presentacionales puros
            │   ├── PipelineStepper.tsx
            │   ├── AnswerCard.tsx
            │   ├── EvidencePanel.tsx
            │   └── ConfidenceBadge.tsx
            └── pages/
                ├── ChatPage.tsx
                ├── ComparePage.tsx
                └── KnowledgeBasePage.tsx
```

---

## 9. Variables de Entorno y Convenciones

### Variables requeridas (`.env`)
```env
OPENROUTER_API_KEY=sk-or-...
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
EMBEDDING_MODEL=nvidia/nemotron-3.5-embed-8b:free
QUERY_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free
GENERATION_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free
EVALUATION_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free
```
*(Nota: `settings.py` aceptará `OPENROUTER_API_KEY` con fallback a `OPENAI_API_KEY` por compatibilidad con el entorno de referencia).*

### Convenciones
- **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`), sin attribution de IA.
- **Idioma:** UI, prompts y documentación funcional en español neutro profesional; identificadores técnicos de código en inglés claro (manteniendo los nombres de campo de los contratos Pydantic).
- **Seguridad:** Nunca versionar `.env` ni claves reales. Validar entradas en frontera HTTP y configurar CORS explícito hacia `http://localhost:5173`.

---

## 10. Plan de Trabajo por Fases (Clean Architecture — Pendiente de Aprobación)

### Fase 1 — Cimientos y Núcleo de Dominio (`domain/`)
- [ ] Crear estructura de carpetas Clean Architecture en `backend/`, entorno virtual Python, `requirements.txt`, `pytest.ini`, `.env.example` y `.gitignore`.
- [ ] Implementar entidades puras (`document.py`, `rag_result.py`, `pipeline_config.py`), value objects (`TaxQuery`, `FidelityScore`), excepciones de dominio y servicio puro de fusión RRF (`rrf_fusion.py`).
- [ ] Definir los 4 puertos abstractos (`DocumentLoaderPort`, `TextSplitterPort`, `VectorStorePort`, `TaxLLMGatewayPort`).
- [ ] Verificar regla de dependencia: cero imports de frameworks en `domain/`.

### Fase 2 — Casos de Uso y Pruebas Unitarias en Memoria (`use_cases/` + `tests/unit/`)
- [ ] Implementar los 4 casos de uso (`IngestKnowledgeBaseUseCase`, `AskTaxQuestionUseCase`, `CompareRagModesUseCase`, `GetSystemStatusUseCase`) inyectando exclusivamente puertos abstractos.
- [ ] Implementar adaptadores falsos en memoria (`tests/fakes/`) y suite de pruebas unitarias F.I.R.S.T. con `pytest` para value objects, fusión RRF y todos los casos de uso (100% offline y determinísticos).

### Fase 3 — Adaptadores de Infraestructura LangChain v1 + Ingesta Real (`adapters/` + `infrastructure/`)
- [ ] Implementar `PyPdfDocumentAdapter`, `RecursiveSplitterAdapter` y `ChromaVectorStoreAdapter` (`langchain-chroma`).
- [ ] Implementar `OpenRouterLangChainGateway` con esquemas Pydantic v2 (`adapters/llm/schemas.py`), prompts tributarios DIAN (`prompts.py`) y `with_structured_output` con fallback seguro a `json_mode`.
- [ ] Implementar `settings.py` y el Composition Root (`container.py`).
- [ ] Ejecutar la ingesta real de los 5 PDFs de la DIAN en `chroma_db/` y validar el motor end-to-end con 5 preguntas tributarias reales.

### Fase 4 — Capa HTTP REST con FastAPI (`adapters/api/` + `infrastructure/main.py`)
- [ ] Implementar DTOs HTTP (`dtos.py`), mappers explícitos (`mappers.py`), routers delgados (`routes.py`) y aplicación FastAPI (`main.py`) con CORS y manejo centralizado de excepciones de dominio.
- [ ] Validar los 6 endpoints y los contratos OpenAPI (`/docs`).

### Fase 5 — Frontend Moderno con Clean Architecture (`frontend/`)
- [ ] Inicializar `frontend/` con Vite + React 19 + TypeScript + Tailwind CSS + Framer Motion + Lucide.
- [ ] Organizar capas (`domain/`, `infrastructure/api/`, `application/hooks/`, `presentation/`) aplicando patrón Container–Presentational.
- [ ] Construir la UI editorial fintech: **Chat Tributario** con tarjetas estructuradas y `PipelineStepper` animado, **Inspector de Evidencia** lateral (sub-queries + chunks citados), **Comparador Sin RAG vs. Con RAG** y **Explorador de Base de Conocimiento**.

### Fase 6 — Integración E2E, Pulido y Material de Sustentación
- [ ] Probar de punta a punta frontend + backend + ChromaDB + OpenRouter (incluyendo casos fuera de dominio y verificación de fidelidad).
- [ ] Revisar checklist de Clean Code, ejecutar `pytest` y build de TypeScript/Vite sin errores.
- [ ] Crear `README.md` y documento guía con los **14 puntos mínimos** para generar la presentación final con IA.
