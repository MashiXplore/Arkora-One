---
name: arkora-pdf-design
description: Estándar visual y técnico de documentos PDF corporativos de Arkora TI (Diaconía FRIF - IFD). Paleta #10263F, hoja Carta vertical (612×792 pt, márgenes laterales 28 pt), bordes negros 0.8/1.1 pt, tipografía Helvetica/Arial en pt, iconos lineales 0.9 pt, recuadro de antigüedad, correlativos independientes ORD-1000+ / INF-1000+, firmas dinámicas desde Configuración y pie institucional sin datos fijos ni número de página.
---

# Arkora PDF Design — Estándar Corporativo (`#10263F`)

Aplica a los documentos oficiales generados por Arkora TI en **web** (`html2canvas-pro` + `jsPDF`) y **móvil** (`expo-print` + `expo-sharing`):
- Órdenes de Servicio (`ORD-1000+`)
- Informes Técnicos (`INF-1000+`)
- Actas de Asignación
- Informes de Bitácora Técnica (`BIT-...`)

## 1. Geometría de Página y Motor
- **Formato:** Carta vertical (`612 × 792 pt` / `816 × 1056 px` a `96 dpi`), **1 sola hoja** para fichas operativas.
- **Márgenes laterales:** `28 pt` (ancho útil `556 pt`).
- **Motor web:** `html2canvas-pro` + `jsPDF` (`src/frontend/utils/pdfGenerator.ts`).
- **Motor móvil:** `expo-print` + `expo-sharing` (`mobile/src/utils/mobilePdf.ts`).
- **Prohibido:** mostrar versión o número de página (`Página 1 de 1`) en documentos de una sola hoja.

## 2. Tipografía (`Helvetica` / `Arial`)
| Elemento | Tamaño | Peso | Color / Estilo |
| :--- | :---: | :---: | :--- |
| Título principal (barra) | `12.5 pt` | Negrita | `#FFFFFF`, centrado |
| Título de sección (barra) | `9 pt` | Negrita | `#FFFFFF`, MAYÚSCULAS |
| Título de campo (celda) | `7.2 pt` | Negrita | `#000000`, MAYÚSCULAS |
| Datos de celda | `9.5 pt` | Normal | `#3A3A3A` |
| Textos largos | `10 pt` | Normal | `#3A3A3A`, interlineado `13 pt` |
| Pie y nota legal | `7.5–8 pt` | Normal | `#3A3A3A` |

- **Auto-ajuste:** si un texto largo excede el alto fijo de su recuadro, reducir dinámicamente la fuente para mantener **1 sola hoja Carta**.

## 3. Paleta, Bordes e Iconos
- **Azul corporativo `#10263F`:** barra del título (`22 pt`), barras de sección (`17 pt`), barra y número de `ANTIGÜEDAD`.
- **Fondo:** `#FFFFFF`.
- **Bordes:** `#000000`, `0.8 pt` en celdas/cuadros/firmas y `1.1 pt` en barras de sección.
- **Logo institucional:** conserva sus colores originales (`118 pt` de ancho).
- **Iconos:** lineales, trazo fino (`0.9 pt` / `strokeWidth={1.25}`), negros en celdas/firmas/pie y blancos sobre barras `#10263F`.

## 4. Estructura Vertical Estándar
1. **Encabezado:** Logo (`118 pt`), subtítulo de área (`10.5 pt` negrita), nombre institucional (`useConfig().institucion.nombre`), y recuadro derecho `128 × 44 pt` con barra `#10263F` `ANTIGÜEDAD`, número de años grande y `X meses y Y días` (calculado desde `equipo.fecha_ingreso` hasta la fecha del documento; `—` si no existe).
2. **Barra de título (`22 pt`):** `ORDEN DE SERVICIO ORD-{número}` / `INFORME TÉCNICO INF-{número}` / etc.
3. **Fila de metadatos (`26 pt`):** 4 celdas con icono lineal.
4. **Secciones de datos:** barras de `17 pt` + grilla de celdas `26 pt`. Para `DATOS DEL EQUIPO`, columna derecha de `104 pt` para la foto del equipo.
5. **Bloques de contenido:** cuadros de borde `0.8 pt` con barra de sección `#10263F` y auto-ajuste de fuente (`PdfAutoFitBox`).
6. **Nota legal centrada** (cuando corresponda).
7. **Cuadros de firma (`82 pt` de alto):** **siempre dinámicos según `useConfig()`** (`firmasOrdenes`, `firmasInformes`, `firmasAsignaciones`). Prohibido fijar o forzar una cantidad distinta a la configurada por el usuario.
8. **Pie de página:** `{nombre} · {ciudad}`, `{sitioWeb}` y `{telefono}` tomados exclusivamente de `useConfig().institucion`.

## 5. Reglas de Datos y Correlativos
- **Cero datos fijos:** prohibido escribir teléfonos, sitios web o nombres institucionales hardcodeados en el código.
- **Correlativos independientes en BD (`@unique`):**
  - Órdenes de Servicio: `ORD-1000`, `ORD-1001`, …
  - Informes Técnicos: `INF-1000`, `INF-1001`, …
  - Reimprimir **nunca** cambia el número.
- **Hooks en modales de impresión:** todos los `useMemo` / `useEffect` van antes de cualquier `if (!isOpen) return null` (Regla 12.2 de `AGENTS.md`).
- **Componentes reutilizables:** usar `src/frontend/components/pdf/CorporatePdfShell.tsx` y `CorporatePdfPrimitives.tsx`.
