# Guion de Presentación Final (10 Minutos) — TributaRAG

> **Uso sugerido:** Copia este contenido en **Gamma, Canva, PowerPoint con IA o Gemini** para generar las diapositivas de la sustentación. Cubre explícitamente los **14 puntos mínimos** exigidos en `Proyecto Final Diplomado.pdf`.

---

## Slide 1 — Portada (Puntos 1 y 2)
- **Nombre del proyecto:** **TributaRAG** — Asistente Tributario Inteligente DIAN Colombia.
- **Tema elegido:** Consultoría y orientación tributaria fundamentada en documentos oficiales de la DIAN (Calendario 2026, Formulario 210, Régimen Simple RST, Factura Electrónica y RUT).
- **Programa:** Diplomado en IA Generativa — Universidad de La Sabana.

## Slide 2 — Problema y Necesidad (Punto 3)
- La normativa tributaria en Colombia cambia con frecuencia (UVT, plazos anuales, requisitos por régimen y formularios).
- Un LLM genérico suele mezclar normas de años anteriores, responder sin trazabilidad o alucinar fechas y topes.
- Los contribuyentes y equipos necesitan respuestas claras, **auditables** y respaldadas en documentos oficiales vigentes.

## Slide 3 — Descripción General de la Solución (Punto 4)
- **TributaRAG** es un sistema RAG desacoplado bajo **Clean Architecture** que:
  1. Consulta únicamente 5 PDFs oficiales vigentes de la DIAN indexados en ChromaDB.
  2. Responde en formato estructurado (resumen ejecutivo, puntos clave, análisis y citas con archivo y página exactos).
  3. Incluye un **Evaluador de Fidelidad (Grounding Check)** y una vista comparativa **Sin RAG vs. Con RAG**.

## Slide 4 — Herramientas y Stack Tecnológico (Punto 5)
- **Motor IA (LangChain v1+):** `langchain-core`, `langchain-openai`, `langchain-chroma`, `langchain-text-splitters`, `pypdf`.
- **Modelos vía OpenRouter:** `nvidia/nemotron-3.5-embed-8b:free` (embeddings) y `nvidia/nemotron-3-ultra-550b-a55b:free` (Multi-Query, generación y evaluación).
- **Validación y API:** Pydantic v2 (`with_structured_output` + DTOs HTTP) y FastAPI.
- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS y Framer Motion.
- **Calidad:** 17 pruebas unitarias offline con `pytest` bajo Clean Architecture.

## Slide 5 — Base de Conocimiento (Punto 6)
- 5 documentos oficiales descargados de `www.dian.gov.co` (42 páginas útiles → **292 chunks**):
  1. `calendario_tributario_2026.pdf` (2 págs → 10 chunks)
  2. `formulario_210_2025.pdf` (21 págs → 249 chunks)
  3. `guia_regimen_simple_rst.pdf` (11 págs → 12 chunks)
  4. `abece_factura_electronica.pdf` (7 págs → 16 chunks)
  5. `abece_rut_inscripcion.pdf` (1 pág → 5 chunks)
- **Decisión de higiene:** se descartaron cartillas de 2019–2020 para evitar contaminación con UVT derogadas.

## Slide 6 — Flujo RAG Implementado (Punto 7)
1. **Ingesta:** extracción de texto por página (`pypdf`) → `RecursiveCharacterTextSplitter(1000, 200)` → embeddings OpenRouter → persistencia en `ChromaDB`.
2. **Módulo Recuperador (Single-Pass):**
   - **Multi-Query (Pydantic):** genera 3 reformulaciones tributarias.
   - **Búsqueda Híbrida:** MMR (70%, `lambda=0.7`, `fetch_k=20`) + Similarity (30%).
   - **Fusión RRF:** deduplica y ordena los mejores fragmentos en una sola pasada.
3. **Módulo Generador:** LCEL + `with_structured_output(TaxAnswerSchema)` garantizando resumen, puntos clave, citas y bandera `informacion_suficiente`.
4. **Módulo Evaluador:** `GroundingEvaluationSchema` audita si la respuesta se sostiene en los chunks recuperados (puntaje 0–100%).

## Slide 7 — Ejemplo Real de Consulta, Evidencia y Respuesta (Puntos 8, 9 y 10)
- **Pregunta del usuario (Punto 8):** *"Según el Calendario Tributario 2026 de la DIAN, ¿en qué fecha exacta vence la declaración de renta de personas naturales para los NIT terminados en 01-02, 07-08 y 25-26?"*
- **Contraste Sin RAG:** El LLM puro falla por corte de conocimiento (febrero 2025) indicando que no conoce el calendario 2026 o entregando fechas de 2025.
- **Información recuperada (Punto 9):** Fragmento exacto de `calendario_tributario_2026.pdf` (pág. 1, score RRF y estrategias `mmr` + `similarity` visibles en el Inspector de Evidencia) junto con las 3 sub-consultas generadas por Multi-Query.
- **Respuesta generada (Punto 10):** Fechas exactas verificadas (**12 de agosto**, **18 de agosto** y **31 de agosto de 2026**), puntos clave, chips de citación clickeables y badge de fidelidad (`alta`).

## Slide 8 — Decisiones de Diseño: Qué Priorizamos y Por Qué (Punto 11)
- **Clean Architecture + Pruebas en memoria:** desacoplar el dominio de LangChain y ChromaDB permitió validar 17 pruebas unitarias en 1.3 segundos sin consumir API.
- **Retrieval en un solo paso (Single-Pass):** evita ejecutar dos búsquedas por consulta y garantiza que los chunks mostrados al usuario sean exactamente los que leyó el LLM.
- **LangChain v1 puro (sin `langchain-classic`):** implementar Multi-Query con Pydantic + RRF en dominio dio control total y visibilidad de las sub-consultas en la UI.
- **Pydantic en doble frontera:** elimina respuestas rotas o incompletas hacia el frontend React.

## Slide 9 — Principales Dificultades Encontradas y Cómo se Resolvieron (Punto 12)
1. **PDFs oficiales DIAN con cifrado AES de solo lectura:** `pypdf` falló inicialmente hasta incorporar `cryptography` y reemplazar el loader legacy de `langchain-community`.
2. **Modelos gratuitos en OpenRouter y salidas estructuradas:** se diseñó un respaldo automático (`with_structured_output` → JSON Schema + `model_validate`) para garantizar contratos Pydantic incluso cuando un endpoint gratuito limita tool-calling estricto.
3. **Contaminación temporal del corpus:** se filtraron documentos de vigencias 2019–2020 antes de vectorizar.

## Slide 10 — Posibles Mejoras Futuras (Punto 13)
- **Reranking semántico (Cross-Encoder)** sobre el top-10 RRF para mayor precisión en tablas tributarias complejas.
- **Extracción avanzada de tablas PDF** (calendarios y tarifas RST) mediante parsers especializados (`pdfplumber` / Docling).
- **Soporte multi-vigencia con filtros de metadata** por año gravable y tipo de contribuyente (persona natural vs. jurídica).
- **Streaming SSE** para mostrar el progreso real de cada nodo del pipeline en tiempo real.

## Slide 11 — Demostración en Vivo (Punto 14 — ~3 minutos)
1. Mostrar **Base de Conocimiento**: los 5 PDFs DIAN indexados y parámetros del retriever.
2. Ejecutar una pregunta en **Asistente RAG**: mostrar animación del pipeline, tarjeta estructurada, clic en una cita para resaltar el chunk exacto en el Inspector de Evidencia y el badge de fidelidad.
3. Ejecutar **Sin RAG vs. Con RAG**: evidenciar el contraste frente al LLM directo.
4. Probar una pregunta fuera de dominio (p. ej. impuestos en España) para mostrar `informacion_suficiente = false` sin alucinación.
