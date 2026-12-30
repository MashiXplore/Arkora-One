# Plan Estratégico de IA y Machine Learning 100% Local para Arkora-One

> **Objetivo de este documento:** Evaluar la viabilidad real de integrar Inteligencia Artificial y Machine Learning en **Arkora-One** **sin depender de APIs externas** (sin OpenAI, sin Gemini, sin costos por token y sin enviar datos internos fuera de la institución), identificar **en qué módulos concretos** aporta mayor valor y mostrar **hasta dónde se puede llegar** con ejemplos prácticos para tu retroalimentación.

---

## 1. ¿Es viable usar IA / Machine Learning 100% local en Arkora-One?

**Sí, es totalmente viable y además es la mejor arquitectura para un sistema como Arkora-One.**

Arkora-One ya tiene exactamente lo que un proyecto de ML necesita y que la mayoría de sistemas no tienen: **datos estructurados, históricos y relacionados en MySQL** (`equipos`, `equipos_telemetria`, `ordenes`, `informes`, `incidencias`, `bitacora_eventos`, `visitas_agencia`, `funcionarios`), sumado a un **agente de telemetría en Go** (`arkora-agent.exe`) y una **app móvil Android (Expo)**.

### Niveles de "IA local" (de lo más simple a lo más avanzado)

No todo requiere redes neuronales pesadas ni GPU. En ingeniería de ML aplicada a sistemas empresariales conviene escalar en **3 niveles**:

| Nivel | Tecnología local | Requisitos de hardware | Datos mínimos | Qué resuelve mejor |
| :--- | :--- | :--- | :--- | :--- |
| **Nivel 1: Analítica y Reglas Inteligentes** | TypeScript / SQL (estadística, z-score, percentiles, scoring ponderado) | CPU normal (el mismo servidor Next.js) | Desde **10–50 registros** | Alertas tempranas, ranking de equipos/agencias críticas, detección de tendencias de disco o retrasos. |
| **Nivel 2: Machine Learning Clásico Local** | Python (`scikit-learn`, `LightGBM`, `IsolationForest`, `TF-IDF`) exportado a **ONNX** (`onnxruntime-node`) | CPU normal (< 200 MB RAM, inferencia en < 10 ms) | **200–500+ registros históricos** | Clasificar incidencias/órdenes, predecir tiempos de entrega, detectar anomalías en telemetría, recomendar soluciones históricas. |
| **Nivel 3: Deep Learning / Visión / NLP Local** | `Transformers.js` (embeddings locales), **PaddleOCR / ML Kit** (visión on-device), **YOLOv8n** (ONNX) o LLM pequeño local (Ollama) | CPU moderna (8–16 GB RAM); GPU opcional solo para LLM/visión pesada | Modelos preentrenados (funcionan desde el **día 1**) | Leer etiquetas/series desde fotos en la app móvil, búsqueda semántica inteligente en informes, reconocimiento visual de daños/componentes. |

> **Conclusión clave:** Entre el **Nivel 1** y el **Nivel 2** cubres el **85% del valor real de negocio** de Arkora-One con consumo mínimo de recursos, 0 dependencias externas y total privacidad. El **Nivel 3** se usa de forma quirúrgica (por ejemplo, OCR de etiquetas en fotos o búsqueda semántica).

---

## 2. Mapa de Integración: ¿Dónde y hasta dónde puedes llegar en Arkora-One?

A continuación se detalla cada módulo real de tu esquema Prisma (`prisma/schema.prisma`) y qué capacidades de IA local se pueden habilitar.

### A. Equipos + Telemetría del Agente Go (`Equipo`, `EquipoTelemetria`, `Marca`, `Modelo`)
**Tipo de IA:** Detección de anomalías + Mantenimiento predictivo (Nivel 1 → Nivel 2).

1. **Índice de Riesgo de Falla por Equipo (0 a 100):**
   - **Variables reales usadas:** antigüedad (`fecha_ingreso`), cantidad de `incidencias` y `ordenes` en los últimos 6 meses, eventos de `laboratorio`/`cambio_repuesto` en `BitacoraEvento`, espacio libre en `discos_json`, RAM (`ram_total_gb`) y tasa de fallas de su `Marca`/`Modelo`.
   - **Resultado:** El sistema identifica automáticamente qué equipos tienen alta probabilidad de fallar en los próximos 30–60 días antes de que se malogren en producción.
2. **Detección de Anomalías en Telemetría (`IsolationForest` / series temporales):**
   - Analiza las capturas periódicas de `EquipoTelemetria` (`discos_json`, `software_json`, `alertas_json`).
   - Identifica comportamientos atípicos: un disco que pierde 5 GB por semana y se llenará en 18 días, instalación súbita de software fuera del estándar del cargo/agencia, o un equipo que deja de reportar latidos de forma irregular.
3. **Recomendación de Baja o Renovación Tecnológica:**
   - Identifica equipos cuyo costo/frecuencia de mantenimiento (`Orden` + `BitacoraEvento`) supera el umbral saludable frente a otros equipos del mismo `TipoEquipo`.

---

### B. Incidencias + Órdenes de Trabajo + Informes (`Incidencia`, `Orden`, `Informe`)
**Tipo de IA:** Procesamiento de Lenguaje Natural (NLP) clásico + Regresión + Similitud Semántica (Nivel 2 → Nivel 3 ligero).

1. **Autoclasificación y Triaje Inteligente (sin APIs):**
   - Cuando un usuario o técnico redacta `titulo` y `descripcion` en una `Incidencia` o `diagnostico_inicial` en una `Orden`, un modelo local (`TF-IDF + LinearSVC / LogisticRegression` entrenado con tu historial) sugiere automáticamente:
     - `categoria` (`hardware`, `software`, `red`, `periferico`, `usuario`, `otro`)
     - `severidad` / `prioridad` (`baja`, `media`, `alta`, `critica` / `urgente`)
     - `tipo_servicio` (`reparacion`, `mantenimiento_correctivo`, `diagnostico`, etc.)
2. **Asistente Local de Soluciones Históricas (Búsqueda por Similitud):**
   - Al abrir una orden o incidencia, el sistema busca en todos los `Informe` cerrados (`diagnostico_final` + `solucion_aplicada`) y en `Incidencia.solucion` los **3 casos históricos más parecidos** (usando `TF-IDF` o embeddings locales con `Transformers.js`, 100% offline).
   - *Ejemplo:* Si llega *"Equipo HP ProDesk no da video, pita 3 veces al encender"*, el sistema muestra al instante: *"En 4 casos similares (INF-2025-041, INF-2025-112...) el 75% se resolvió limpiando/reemplazando módulo de RAM."*
3. **Predicción de Tiempo de Entrega (`fecha_estimada_entrega`):**
   - Modelo de regresión (`LightGBM` / `RandomForest`) entrenado con la duración real entre `Orden.fecha` y el cierre (`Informe.fecha` / cambio a `finalizado`), considerando `tipo_servicio`, `prioridad`, `TipoEquipo` y la carga actual del técnico asignado.
4. **Sugerencia de Asignación de Técnico:**
   - Recomienda al técnico más adecuado combinando: historial de resolución exitosa en esa `categoria`/`TipoEquipo` + cantidad de órdenes activas en estado `en_proceso`.

---

### C. Visitas a Agencias + App Móvil Expo (`VisitaAgencia`, `VisitaEquipo`, `VisitaAnexoFoto`)
**Tipo de IA:** Visión por Computadora / OCR local + Priorización inteligente (Nivel 1 → Nivel 3).

1. **Lectura Automática de Etiquetas y Números de Serie (OCR Local):**
   - En la app móvil (Expo) o al subir fotos en `VisitaAnexoFoto` / `Equipo.imagen`, un modelo OCR local (p. ej. **ML Kit Text Recognition on-device** en Android o **PaddleOCR / Tesseract** en servidor) lee automáticamente `numero_etiqueta` y `numero_serie` de la pegatina del equipo y busca el activo en la base de datos sin escribir a mano.
2. **Identificación Visual Básica de Equipos / Estado (Visión ligera):**
   - A futuro, un modelo ligero entrenado (MobileNet / YOLOv8n en ONNX) puede clasificar automáticamente fotos de anexos (CPU, monitor, cableado/rack, daño físico, pantalla azul/error) para autocompletar el título del anexo (`VisitaAnexo.titulo`) y etiquetar evidencias.
3. **Priorización Inteligente de Visitas a Agencias:**
   - Genera un **Mapa de Calor / Ranking de Agencias Prioritarias** cruzando: días desde la última `VisitaAgencia`, cantidad de `Incidencia` abiertas en esa agencia, equipos con alertas en `EquipoTelemetria` y número de `cambio_detectado` sin resolver.

---

### D. Funcionarios y Bitácora (`Funcionario`, `BitacoraEvento`, `/api/v1/funcionarios/metrics`)
**Tipo de IA:** Detección de patrones operativos y anomalías (Nivel 1 → Nivel 2).

1. **Detección de Patrones de Falla por Área / Cargo / Agencia:**
   - Identifica si una agencia o `departamento_area` concentra incidencias repetitivas de tipo `usuario` o `red` (por ejemplo, señalando necesidad de capacitación o revisión de infraestructura de red en esa agencia).
2. **Alerta Predictiva de Retrasos en Préstamos y Laboratorio:**
   - Analiza `BitacoraEvento` (`prestamo`, `laboratorio`, `trasvase_pieza`) para identificar qué préstamos o ingresos a laboratorio tienen alto riesgo de exceder `fecha_retorno_estimada`.

---

## 3. Arquitectura Técnica Recomendada (Sin APIs Externas)

Para no complicar el despliegue de Arkora-One (Next.js 16 + Prisma + MySQL + Go + Expo), existen **dos arquitecturas 100% locales**:

```mermaid
flowchart LR
    DB[(MySQL - Prisma)] --> TRAIN["Script Python Local\n(Entrenamiento periódico\nscikit-learn / LightGBM)"]
    TRAIN --> ONNX["Modelos exportados\nmodels/*.onnx"]
    ONNX --> NEXT["Backend Next.js\n(/api/v1/ia/*)\nonnxruntime-node"]
    DB --> NEXT
    NEXT --> WEB["Frontend Web\n(Ordenes / Equipos / Dashboard)"]
    NEXT --> MOB["App Móvil Expo\n(OCR on-device + Alertas)"]
```

### Opción A (Recomendada para producción): Entrenar en Python + Inferir en Next.js con ONNX
- **Entrenamiento:** Un script Python local se ejecuta semanalmente (o manualmente) leyendo MySQL, entrena los modelos (`scikit-learn` / `LightGBM`) y guarda archivos livianos `.onnx` (de 100 KB a 5 MB) en `storage/ml-models/`.
- **Ejecución (Inferencia):** Next.js carga esos archivos `.onnx` directamente usando `onnxruntime-node` dentro de nuevas rutas `/api/v1/ia/...`.
- **Ventajas:** No necesitas mantener otro servidor encendido en producción, latencia de milisegundos, consumo mínimo de RAM y 100% offline.

### Opción B (Ideal para laboratorio / modelos de visión o NLP pesado): Microservicio Python Local (FastAPI)
- Un servicio interno `http://127.0.0.1:8001` en el mismo servidor que ejecuta `scikit-learn`, `PyTorch` o `PaddleOCR`.
- Next.js le consulta internamente por red local (nunca expuesto a internet).
- **Ventaja:** Más rápido para prototipar y permite usar cualquier librería de Python (OCR, PyTorch, etc.) sin limitaciones de Node.js.

---

## 4. Ejemplos Concretos de Cómo Se Vería en Arkora-One

### Ejemplo 1: Al crear una Orden o Incidencia (Asistente Local)
El recepcionista escribe:
> *"La PC del cajero en Agencia Norte se reinicia sola cada 10 minutos y hace ruido fuerte en el ventilador."*

El endpoint local `POST /api/v1/ia/analizar-incidencia` responde en **~8 ms** (sin internet):

```json
{
  "clasificacion_sugerida": {
    "categoria": "hardware",
    "confianza_categoria": 0.94,
    "severidad": "alta",
    "tipo_servicio": "mantenimiento_correctivo",
    "tiempo_estimado_horas": 3.5
  },
  "tecnico_recomendado": {
    "user_id": 4,
    "nombre": "Carlos Mendoza",
    "motivo": "92% tasa de resolución en fallas térmicas/hardware y carga baja (2 órdenes activas)"
  },
  "casos_historicos_similares": [
    {
      "informe": "INF-2026-089",
      "similitud": 0.88,
      "diagnostico_final": "Sobrecalentamiento de CPU por pasta térmica seca y cooler obstruido",
      "solucion_aplicada": "Limpieza de disipador, cambio de pasta térmica y reemplazo de ventilador"
    }
  ]
}
```

### Ejemplo 2: Tarjeta de Riesgo en el Detalle del Equipo (`Equipo` + `EquipoTelemetria`)
El endpoint local `GET /api/v1/ia/equipos/142/riesgo` devuelve:

```json
{
  "equipo_id": 142,
  "numero_etiqueta": "EQ-LPZ-0142",
  "puntaje_riesgo": 82,
  "nivel": "critico",
  "factores_detectados": [
    "3 incidencias de hardware en los últimos 90 días (promedio flota: 0.4)",
    "Disco C: al 94% de capacidad; al ritmo actual se llenará en ~12 días",
    "Antigüedad de 6.2 años (modelo con tasa de falla 2.4x sobre el promedio)"
  ],
  "accion_sugerida": "Programar mantenimiento preventivo o evaluar reemplazo en próxima visita a agencia"
}
```

---

## 5. Hoja de Ruta Sugerida por Fases (Sin Romper el Sistema Actual)

| Fase | Alcance | Tecnología | Esfuerzo estimado | Dependencia de datos |
| :--- | :--- | :--- | :--- | :--- |
| **Fase 1 (Rápida — Valor inmediato)** | Score de riesgo por equipo, ranking de agencias prioritarias para visita y detección de tendencia de llenado de disco desde `EquipoTelemetria`. | TypeScript + Prisma (Nivel 1: estadística y reglas inteligentes) | 1–2 semanas | Funciona **desde hoy** con pocos datos. |
| **Fase 2 (Búsqueda de soluciones y Triaje)** | Buscador de informes históricos similares (`TF-IDF` / embeddings locales) + sugerencia automática de categoría y prioridad en `Incidencias`/`Órdenes`. | Python (`scikit-learn`) → ONNX en Next.js (Nivel 2) | 2–3 semanas | Requiere ~150–300 incidencias/informes históricos. |
| **Fase 3 (Predicción operativa)** | Predicción de `fecha_estimada_entrega`, anomalías en telemetría (`IsolationForest`) y recomendación de técnico. | `LightGBM` + `IsolationForest` → ONNX (Nivel 2) | 2–3 semanas | Requiere ~300–500 órdenes cerradas y capturas de telemetría. |
| **Fase 4 (Visión y Móvil)** | OCR local en la app Expo para escanear etiquetas/series desde la cámara + clasificación automática de fotos de anexos. | ML Kit on-device (Android) / PaddleOCR o YOLOv8n local (Nivel 3) | 3–4 semanas | Modelos preentrenados (funciona inmediato; mejora con tus fotos). |

---

## 6. Riesgos, Límites Honestos y Buenas Prácticas

1. **Regla de oro de los datos:** Un modelo de Machine Learning no hace magia si la base tiene pocos registros o textos vacíos (`diagnostico_inicial` con una sola palabra como *"revisar"*). Por eso la **Fase 1** empieza con analítica inteligente y, en paralelo, conviene estandarizar campos de diagnóstico y cierre.
2. **IA como copiloto, nunca como reemplazo ciego:** Toda sugerencia (prioridad, categoría, técnico o riesgo) debe mostrarse como **recomendación editable** por el técnico o administrador, guardando si aceptó o corrigió la sugerencia (ese feedback reentrena y mejora el modelo).
3. **Privacidad y seguridad (conexión directa con tu trabajo en DP-Impact):** Al correr 100% local, ningún dato de funcionarios, equipos, IPs ni incidentes sale de la red interna. Si en el futuro entrenaras modelos sobre métricas sensibles de funcionarios, incluso podrías aplicar técnicas de privacidad diferencial en los agregados.

---

## 7. Puntos para tu Retroalimentación

Para definir el siguiente paso exacto, dime qué opinas de este mapa:
1. **¿Qué módulo te interesa atacar primero?** (Equipos/Telemetría, Incidencias/Órdenes, Visitas/App Móvil o Métricas de Funcionarios).
2. **¿Aproximadamente cuántos registros históricos** tiene hoy Arkora-One en `equipos`, `ordenes`, `incidencias` y `equipos_telemetria`?
3. **¿Prefieres la Arquitectura Opción A** (todo dentro de Next.js con ONNX, sin servidores extra) **o la Opción B** (microservicio Python local con FastAPI)?
