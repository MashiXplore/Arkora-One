# Reglas de Arquitectura y Desarrollo para Arkora
# Sistema de Gestión de Equipos TI - Diaconía

## 🛠️ Skills Activas del Repositorio (antigravity-skills)
- **nextjs-app-router-patterns**: Usar App Router, Server Components y Route Handlers.
- **typescript-pro**: TypeScript estricto, sin `any`, tipos compartidos en `src/types/`.
- **api-design-principles**: REST unificado con versión `/api/v1/`, respuesta estándar con `success/data/error`.
- **security-auditor**: Contraseñas con bcryptjs, sesiones con jose/JWT, middleware de rutas protegidas.
- **react-modernization**: TanStack Query para datos, React Hook Form para formularios, hooks personalizados.
- **persistent-table-state**: Tablas con redimensión interactiva de columnas, paginación dinámica y persistencia en `localStorage`.
- **compact-operational-modals**: Modales operativos en 3 columnas con cero scroll, selectores minimalistas desacoplados, cero ejemplos, controles progresivos y cierre directo.
- **enterprise-ui-design**: Sistema de diseño visual corporativo (Fluent UI v9 / M365) con superficies tonales `#faf9f8`, bordes finos `#edebe9`, radios suaves de `4px`/`6px`, botones y controles de `32px`, barras de progreso de `8px` y respeto absoluto por los textos y funcionalidad original.
- **arkora-pdf-design**: Estándar visual corporativo (`#10263F`) para documentos PDF en hoja Carta vertical (`612×792 pt`, márgenes `28 pt`), bordes negros `0.8/1.1 pt`, Helvetica/Arial, iconos lineales `0.9 pt`, recuadro de antigüedad, correlativos independientes `ORD-1000+`/`INF-1000+`, firmas dinámicas desde Configuración y pie institucional sin datos fijos ni número de página.

---

## 1. Separación de Capas (OBLIGATORIO)

### Frontend (`src/frontend/`)
- Los componentes React NUNCA hacen fetch directo a la API ni importan Prisma.
- Todas las llamadas HTTP van a través de `src/frontend/services/`.
- La lógica de estado/caché se encapsula en `src/frontend/hooks/` (TanStack Query).

### Backend (`src/backend/`)
- Los Route Handlers de Next.js (`src/app/api/v1/`) llaman a `src/backend/services/`.
- Los services llaman a `src/backend/repositories/` (que usa Prisma).
- NUNCA hacer queries de Prisma directamente en Route Handlers o servicios frontend.

---

## 2. Estructura de Archivos por Módulo (OBLIGATORIO)

Cada módulo en `src/frontend/components/modules/[modulo]/` DEBE dividirse en:
```
[Modulo]Page.tsx         → Vista contenedora principal (solo ensambla)
[Modulo]Metrics.tsx      → Tarjetas de métricas del módulo
[Modulo]Table.tsx        → Tabla con datos del módulo
[Modulo]CreateModal.tsx  → Formulario de creación
[Modulo]EditModal.tsx    → Formulario de edición
[Modulo]Filters.tsx      → Barra de filtros específica del módulo (si aplica)
```
**PROHIBIDO** tener toda la lógica de un módulo en un solo archivo.

---

## 3. Respuesta Estándar de API (OBLIGATORIO)

Todos los endpoints en `/api/v1/` deben responder con:
```ts
// Éxito con lista
{ success: true, data: T[], pagination: PaginationMeta, message: string }

// Éxito con objeto
{ success: true, data: T, message: string }

// Error
{ success: false, error: { code: string, message: string } }
```

---

## 4. Validación de Datos (OBLIGATORIO)

- TODO payload entrante al backend se valida con **Zod** antes de procesarse.
- Los esquemas Zod viven en `src/backend/validators/[modulo].validator.ts`.
- Los mismos esquemas se reutilizan para validar formularios frontend con React Hook Form + `@hookform/resolvers/zod`.

---

## 5. Tipado TypeScript (OBLIGATORIO)

- No se permite `any` (solo `unknown` con narrowing si es estrictamente necesario).
- Tipos compartidos (Front + Back) se definen en `src/types/`.
- Interfaces de respuesta de API en `src/types/api.types.ts`.
- Tipos de entidades en `src/types/[entidad].types.ts`.

---

## 6. Componentes UI (OBLIGATORIO)

Solo se usan los componentes atómicos de `src/frontend/components/ui/`:
- `Button`, `Input`, `Select`, `Modal`, `Table`, `Badge`, `Toast`, `StatsCard`, `Tabs`, `Breadcrumbs`, `ConfirmDialog`

**PROHIBIDO** crear estilos o botones inline en componentes de módulos.

---

## 7. Base de Datos MySQL + Prisma (OBLIGATORIO)

- Motor: **MySQL** con **Prisma ORM**.
- Las migraciones son **SIEMPRE incrementales** (`prisma migrate dev`).
- **PROHIBIDO** ejecutar `prisma migrate reset`, `DROP TABLE` o `TRUNCATE` sin confirmación explícita del usuario.
- El cliente Prisma se instancia una sola vez en `src/backend/db/prisma.ts`.

---

## 8. Seguridad (OBLIGATORIO)

- Contraseñas: siempre hasheadas con **bcryptjs** (rounds: 12).
- Sesiones: tokens JWT firmados con **jose**, almacenados en cookies HttpOnly.
- Rutas protegidas: el middleware en `src/middleware.ts` valida el token y el rol antes de dar acceso.
- Permisos CRUD por módulo: el Administrador asigna permisos a cada rol desde la interfaz.

---

## 9. Notificaciones y UX (OBLIGATORIO)

- Usar **Sonner** (Toast) para feedback al usuario en todas las operaciones.
- Las tablas deben tener: búsqueda en vivo, paginación, ordenamiento y columnas personalizables.
- Cada módulo muestra tarjetas de métricas (`StatsCard`) en la parte superior.

---

## 10. Módulos del Proyecto (Orden de Construcción)

1. ✅ **Infraestructura Base**: Next.js + Tailwind + MySQL/Prisma + estructura de carpetas
2. ✅ **Auth + Usuarios**: Login, roles (Admin, Técnico, Supervisor, Solicitante), RBAC, matriz de permisos
3. 🔲 **Catálogos**: Tipos de equipo, Marcas, Modelos, Ubicaciones, Estados
4. 🔲 **Inventario**: Equipos con código de activo, especificaciones, estados
5. 🔲 **Asignaciones**: Asignación de equipos a personas/áreas, historial
6. 🔲 **Incidencias**: Reporte y seguimiento de fallas
7. 🔲 **Órdenes de Servicio**: Mantenimiento preventivo y correctivo
8. 🔲 **Reportes**: Dashboard de métricas, exportación PDF/Excel

---

## 11. Estándar Global de Métricas Visuales, APIs y Control de Pantalla (OBLIGATORIO)

1. **Variedad Adaptativa según el Módulo:**
   - Todo módulo debe incluir una sección de métricas visuales profesionales en la parte superior (`[Modulo]Metrics.tsx`).
   - PROHIBIDO repetir siempre los mismos gráficos en todos los módulos. Cada módulo debe seleccionar la combinación más idónea entre las familias de métricas:
     - *Comparación y Volumen:* Columnas verticales, barras horizontales o apiladas.
     - *Composición y Proporción:* Anillos/donuts, pasteles o matrices waffle de puntos.
     - *Tendencia y Tiempo:* Líneas temporales, áreas o sparklines.
     - *Progreso y Cumplimiento:* Indicadores gauge, bullets o scorecards KPI.
     - *Distribución y Flujo:* Mapas de calor, embudos o diagramas de relación.
   - PROHIBIDO mostrar bloques de texto explicativo extensos en las métricas.

2. **Conexión Obligatoria a APIs y Datos Reales:**
   - Todas las métricas y gráficos deben alimentarse exclusivamente de consultas reales a las APIs del sistema (`/api/v1/`) y base de datos MySQL (vía Prisma).
   - PROHIBIDO utilizar cifras estáticas, inventadas o simuladas en el frontend.

3. **Botón Toggle de Métricas en Cabecera:**
   - La fila superior de navegación de cada módulo debe incluir, junto al botón de acción principal, un botón secundario para alternar entre *"Ocultar Métricas"* y *"Mostrar Métricas"*.
   - Por defecto, en la primera visita a un módulo las métricas inician ocultas para maximizar el área de trabajo. La preferencia se persiste en `localStorage` (`arkora_metrics_visible_[modulo]`).
   - Al ocultar las métricas, la tabla de datos debe subir inmediatamente para maximizar el área de trabajo en pantalla completa.

4. **Cromaticidad y Aprovechamiento Espacial:**
   - Utilizar paletas multicolores vivas y contrastantes. PROHIBIDA la monocromía o escalas de grises apagadas.
   - Los gráficos deben dimensionarse aprovechando toda la altura y ancho asignados, PROHIBIENDO dejar espacios vacíos sobrantes debajo o alrededor de las barras.

5. **Navegación sin Títulos de Cabecera:**
   - PROHIBIDO colocar bloques de título `<h1>` o subtítulos `<p>` en la parte superior de los módulos o dashboard.
   - La navegación se gestiona exclusivamente con `Breadcrumbs` en la esquina superior izquierda, alineados horizontalmente en la misma fila con los botones de acción.

6. **Espaciado Compacto:**
   - Usar `space-y-3` o `space-y-[14px]` para mantener una distancia compacta y consistente entre navegación, métricas, filtros y tablas.

---

## 12. Estándar Global de Modales Compactos y Cero Scroll (OBLIGATORIO)

1. **Cabecera Directa y Estructura en Columnas (1, 2 o 3 Columnas):**
   - Cabecera únicamente con icono + título directo de la acción y botón `X` de cierre; **PROHIBIDO** agregar subtítulos descriptivos (`<p>Complete la información...</p>`) o textos aclaratorios al pie.
   - El número de columnas se adapta a la complejidad de la tarea:
     - *1 Columna:* Formularios lineales, confirmaciones o configuraciones breves.
     - *2 Columnas:* Formularios estándar con campos de entrada y resumen lateral.
     - *3 Columnas:* Operaciones con vista previa de activo/solicitante (Col 1), parámetros del servicio (Col 2) y diagnóstico/observaciones/resolución (Col 3).
   - En las tarjetas de resumen (Col 1), agrupar datos breves (`Tipo y Marca`) y mostrar campos descriptivos largos (`Modelo`) en bloque de ancho completo con `break-words` sin truncar (`...`).
   - **PROHIBIDO** incluir banners de relleno o avisos obvios de cambio de estado que ocupen espacio innecesario.

2. **Política Estricta de Cero Scroll (`No-Scroll Policy`) y Pie Depurado:**
   - **PROHIBIDO** que un modal de operación requiera scroll vertical en pantallas estándar de escritorio (`max-h-[90vh]`).
   - Omitir el botón redundante *Cancelar* en el pie (se usa la `X` superior).
   - Usar etiquetas cortas en botones (`Vista Previa`, `Crear [Entidad]`) pasando siempre el icono mediante `leftIcon` en `<Button>` para mantener alineación horizontal en una sola línea.
   - Cuando el flujo admita cierre directo en el acto, ubicar un switch `On/Off` (`Cerrar servicio`) a la izquierda del pie que despliegue el campo `Solución Aplicada *` ajustando alturas internas sin generar scroll.
   - Todo modal de impresión (`*PrintModal`) debe declarar sus hooks (`useMemo`, `useEffect`) antes del `if (!isOpen) return null`.

---

## 13. Estándar Global de Selects, Inputs y Controles Visuales (OBLIGATORIO)

1. **Dato Único y Desacoplamiento en Selectores:**
   - Todo selector de entidad con tarjeta de detalle lateral debe mostrar **exclusivamente el identificador principal** (ej. solo `nombre` en Funcionarios; solo `numero_etiqueta` en Equipos), **PROHIBIENDO** concatenar cargo, área, serie o estado en las opciones.
   - Seleccionar un solicitante/funcionario **NO** debe autoseleccionar ni filtrar automáticamente el equipo (y viceversa), permitiendo entregas por terceros.

2. **Selectores con Valor Predeterminado, Alta Rápida (`+`) y Barras de Prioridad:**
   - Selectores con opción predeterminada obligatoria deben usar `clearable={false}` (sin botón `X` interno) y, cuando admitan catálogo extensible por el usuario, incluir un botón compacto `+` junto al selector para alta rápida en línea.
   - Para escalas ordinales como `Prioridad` (`Baja`, `Media`, `Alta`, `Urgente`), usar una **barra de progreso segmentada interactiva** en lugar de un `<Select>`.

3. **Cero Ejemplos en Inputs y Listas Dinámicas de Observaciones:**
   - **PROHIBIDO** colocar placeholders con ejemplos (`"Ej: ..."`) o instrucciones largas en `input` o `textarea`.
   - Para observaciones o ítems múltiples, emplear un `<input>` vacío + botón `Agregar` que apile elementos en una lista compacta con opción de eliminar (`×`), evitando chips predefinidos.
   - El selector e inputs deben mantener estabilidad dimensional fija sin deformar el formulario.

---

## 14. Estándar Visual de Documentos y Visores PDF (`arkora-pdf-design` - OBLIGATORIO)

1. **Estructura Visual de la Hoja (`#10263F` Corporativo — 1 Sola Hoja Carta Vertical):**
   - Usar los componentes compartidos de `src/frontend/components/pdf/` (`CorporatePdfShell`, `CorporatePdfPrimitives`).
   - Hoja Carta vertical (`612 × 792 pt`), márgenes laterales de `28 pt`, fondo blanco `#FFFFFF`, bordes negros de `0.8 pt` (`1.1 pt` en barras de sección) y color corporativo `#10263F` en barra de título (`22 pt`), barras de sección (`17 pt`) y recuadro de `ANTIGÜEDAD` (`128 × 44 pt`).
   - Tipografía `Helvetica`/`Arial` (`12.5 pt` título, `9 pt` sección, `7.2 pt` campo, `9.5 pt` dato, `10 pt` texto largo con auto-reducción si no cabe, `7.5–8 pt` pie/nota legal).
   - Iconos lineales finos (`0.9 pt`), blancos sobre `#10263F` y negros en celdas/firmas/pie.
   - **Cero datos fijos:** institución, ciudad, sitio web, teléfono y logos vienen exclusivamente de `useConfig().institucion`.
   - **Firmas dinámicas:** respetan siempre la lista configurada por el usuario en Configuración (`firmasOrdenes`, `firmasInformes`, `firmasAsignaciones`), sin forzar cantidades fijas.
   - **Sin versión ni número de página** en documentos de una sola hoja.
   - **Correlativos independientes en BD (`@unique`):** `ORD-1000+` para Órdenes de Servicio e `INF-1000+` para Informes Técnicos; reimprimir nunca cambia el número.

2. **Controles del Modal:**
   - Barra superior fija con alternador de vista: `[ Vista Documento | Visor PDF Real ]` (con iframe).
   - Botones inmóviles: `Abrir PDF` (nueva pestaña con `openElementPdfPreview`), `Descargar PDF` (con `downloadElementAsPdf`) y exportaciones si aplica.
   - PROHIBIDO que los botones salten o requieran scroll para interactuar.
   - Todos los hooks (`useMemo`, `useEffect`) deben declararse antes de cualquier `if (!isOpen) return null`.

---

## 15. Estándar Global de Tablas Persistentes, Redimensionables y Paginación (OBLIGATORIO)

1. **Redimensión Interactiva y Adaptabilidad:**
   - Encabezados con divisor vertical arrastrable (`col-resize`) para ajustar el ancho; doble clic restablece el valor por defecto.
   - Las celdas y cabeceras deben acomodar su texto fluidamente (`break-words`, `leading-snug`), **PROHIBIENDO** truncamientos rígidos con puntos suspensivos que corten la información.

2. **Cero Textos de Ayuda o Ejemplos:**
   - **PROHIBIDO** incluir textos instructivos sobre el uso de la tabla (ej: *"Arrastra para redimensionar"*), subtítulos explicativos de catálogo con marcas/modelos o listas de ejemplo en placeholders de búsqueda. La interfaz debe ser limpia y autoexplicativa.

3. **Paginación en Servidor Dinámica:**
   - Barra fija al pie de la tabla con selector de filas (**10, 20, 50, 100**) y navegación (*Anterior / Siguiente* con indicador *Pág. X de Y*).
   - La cantidad de filas seleccionada se guarda en `localStorage` (`arkora_page_size_[tableId]`) para no saturar la memoria con grandes volúmenes de datos.

4. **Persistencia en `localStorage` y Restablecimiento:**
   - Se guardan automáticamente: anchos (`arkora_table_widths_[tableId]`), columnas visibles (`arkora_table_cols_[tableId]`) y estado de métricas (`arkora_metrics_visible_[modulo]`).
   - El menú "Columnas" debe incluir el botón *"Restablecer Fábrica"* para restaurar valores originales con un clic.

5. **Densidad Compacta y Cabecera Unificada:**
   - Espaciado compacto (`space-y-1.5` o `space-y-2`) y relleno reducido en celdas (`px-3 py-2`).
   - El botón de acción principal de cada pestaña debe ubicarse siempre en la fila superior junto al botón de métricas, alineado horizontalmente con los `Breadcrumbs`.

---

## 16. Sistema de Diseño Visual Enterprise (`enterprise-ui-design` - OBLIGATORIO)

1. **Inalterabilidad de Textos y Funcionalidad (Regla de Oro):**
   - El sistema aplica la estética corporativa en todos los módulos (incluido `Agente Arkora`), barras de navegación y componentes base **sin agregar títulos, subtítulos ni etiquetas inventadas** (ej. prohibido añadir *"Fluent UI v9"* o *"Arkora Enterprise"*) y manteniendo el 100% de la lógica y textos originales.
2. **Capas Tonales y Paleta:**
   - Lienzo principal (`Layout`): `#faf9f8` (`dark:bg-[#141515]`); `Sidebar`: `#f3f2f1` (`dark:bg-[#1a1c1c]`) con indicador activo vertical izquierdo de `3px` en `#0078d4`.
   - Tarjetas y contenedores Nivel 1: `#ffffff` (`dark:bg-[#1f2120]`) con borde de `1px` en `#edebe9` (`dark:border-[#2f3130]`) y radio `rounded-[6px]`.
   - Controles interactivos (`Button`, `Input`, `Select`, `Badge`): radio `rounded-[4px]`, altura administrativa de `32px` (`h-8`), color primario sólido `#0078d4` (`hover:bg-[#005faa]`), éxito `#107c10`, advertencia `#d83b01`, peligro `#ba1a1a` y acento púrpura `#8764b8`.
   - Barras de progreso de métricas: altura de `8px` (`h-2`) con extremos redondeados (`rounded-full`).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
