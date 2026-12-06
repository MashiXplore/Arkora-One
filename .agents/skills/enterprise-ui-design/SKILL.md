---
name: enterprise-ui-design
description: >-
  Sistema de Diseño Visual Enterprise (Fluent UI v9 / Microsoft 365) para Arkora TI.
  Define la paleta de colores corporativa, capas tonales de elevación, geometría de
  bordes suaves (4px/6px), barras de progreso de 8px, tipografía compacta y controles
  de alta densidad administrativa de 32px sin alterar textos ni funcionalidad.
---

# Skill: Enterprise UI Design System en Arkora TI

Esta skill define el estándar visual obligatorio para todos los componentes atómicos (`src/frontend/components/ui/`), barras de navegación (`Sidebar`, `Navbar`, `Layout`) y módulos operativos del sistema Arkora TI, incluido `Agente Arkora`.

---

## 0. Regla de Oro (Inalterabilidad Funcional y Textual)

1. **Solo Diseño Visual:** La aplicación de este estándar modifica **exclusivamente** la capa estética (colores, bordes, radios, sombras, alturas de control y espaciado).
2. **Prohibido Agregar Textos o Títulos Extra:** Nunca añadir etiquetas como *"Fluent UI v9"*, *"Arkora Enterprise"*, subtítulos inventados en el `Navbar` ni bloques `<h1>` de título en las cabeceras de los módulos. Se conserva estrictamente el texto y estructura original de cada vista.
3. **100% Funcionalidad Intacta:** Ningún flujo, filtro, validación, modal, paginación, redimensión de columnas o acción de negocio debe eliminarse ni degradarse.

---

## 1. Paleta de Colores (Microsoft 365 / Fluent Enterprise)

### Colores de Marca y Acción
- **Primary Blue (`#0078d4`):** Acciones principales, pestañas activas, indicadores de foco, barras de progreso activas e indicador lateral del menú.
- **Primary Hover (`#005faa`):** Estado hover/active de botones primarios.
- **Primary Tint (`#eff6fc` light / `#002e5a`/40 dark):** Fondos suaves de selección y badges informativos, con borde `#c7e0f4` (`#004883` en dark).
- **Accent Purple (`#8764b8`):** Acento secundario para catálogos, metadatos y métricas comparativas.

### Colores Semánticos
- **Success Green (`#107c10`):** Estados operativos activos, completados y badges de éxito (fondo `#dff6dd`, borde `#a8e0a4`).
- **Warning Orange (`#d83b01`):** Estados en mantenimiento, pendientes o alertas medias (fondo `#fff4ce`, borde `#f2d57e`).
- **Error Red (`#ba1a1a`):** Estados de baja, errores críticos o acciones destructivas (fondo `#fde7e9`, borde `#f1bbbc`).

### Capas de Superficie y Bordes (Tonal Layers)
- **Level 0 — Canvas Principal:** `#faf9f8` (light) / `#141515` (dark). Permite que las tarjetas blancas resalten con nitidez sin requerir sombras pesadas.
- **Sidebar Surface:** `#f3f2f1` (light) / `#1a1c1c` (dark) para diferenciarse sutilmente del área de trabajo.
- **Level 1 — Cards, Tablas y Superficies:** `#ffffff` (light) / `#1f2120` (dark) con borde de `1px` en `#edebe9` (light) / `#2f3130` (dark) y sombra sutil `0 1px 3px rgba(0,0,0,0.04)`.
- **Cabeceras de Tabla y Pies de Paginación:** `#faf9f8` (light) / `#252726` (dark) con texto secundario `#605e5c` (light) / `#a19f9d` (dark).
- **Bordes de Controles (Inputs, Selects, Botones Outline):** `#c0c7d4` (light) / `#404752` (dark).

---

## 2. Geometría y Formas (Soft Shapes)

1. **Elementos Estándar (`rounded-[4px]` / `0.25rem`):**
   - Botones (`Button`), campos de texto (`Input`), selectores (`Select`), casillas (`checkbox`), etiquetas (`Badge`) e ítems de navegación en el `Sidebar`.
2. **Contenedores y Superficies Grandes (`rounded-[6px]` / `0.375rem`):**
   - Tarjetas de métricas (`Metrics`), contenedores de tablas (`Table`), tarjetas de filtros, menús desplegables y contenedores de modales (`Modal`).
3. **Elementos Circulares (`rounded-full`):**
   - Avatares de usuario, anillos KPI y barras de progreso.
4. **Barras de Progreso Gruesas (`8px` / `h-2`):**
   - Todas las barras de progreso horizontales en métricas usan `h-2 rounded-full` con pista `#f3f2f1` (`#292827` en dark) y relleno sólido (`#0078d4`, `#107c10`, `#d83b01` o `#8764b8`).

---

## 3. Estándar de Componentes y Navegación

1. **Botones (`Button`):**
   - Altura compacta de `32px` (`h-8`) para densidad administrativa.
   - Primario: Fondo sólido `#0078d4`, texto blanco, sin degradados pesados, radio de `4px`.
   - Secundario / Outline: Fondo blanco (`#1f2120` en dark), borde de `1px` `#c0c7d4`, hover `#f4f3f2`.
2. **Pestañas (`Tabs`):**
   - Subrayado inferior de `2px` en `#0078d4` para la pestaña activa, texto `#0078d4` (`Semibold`), pestañas inactivas en `#605e5c` con hover `#1a1c1c`.
3. **Tablas de Datos (`Table`):**
   - Cabeceras con texto `11px` ` uppercase font-semibold text-[#605e5c]`, fondo `#faf9f8`.
   - Filas con transición suave en hover `#f5f5f5` (`dark:hover:bg-[#252726]`).
   - Divisor de redimensión interactivo que se ilumina en `#0078d4` al pasar el cursor o arrastrar.
4. **Navegación Lateral (`Sidebar`):**
   - Ancho expandido de `240px`, fondo `#f3f2f1` (`#1a1c1c` en dark).
   - Ítem activo indicado por una **barra vertical izquierda de `3px` en `#0078d4`**, fondo `#ffffff` (`#292827` en dark) y texto `#0078d4` (`#a3c9ff` en dark) en `SemiBold`.
