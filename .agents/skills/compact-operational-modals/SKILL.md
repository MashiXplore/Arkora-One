---
name: compact-operational-modals
description: >-
  Estándar UI/UX de Arkora TI para modales operativos en 3 columnas con cero scroll,
  selectores minimalistas desacoplados, cero textos de ejemplo o descripciones,
  controles visuales progresivos y flujo de cierre directo.
---

# Skill: Compact Operational Modals en Arkora TI

Esta skill define el estándar obligatorio para todos los modales operativos de creación y edición del sistema Arkora TI, asegurando interfaces limpias, directas, sin scroll vertical y sin textos distractores.

---

## 1. Estructura y Cabecera Directa

1. **Título Directo Sin Descripción:**
   - La cabecera del modal muestra únicamente el icono representativo + título corto de la acción (ej. `Nueva Orden de Servicio`) y el botón `X` de cierre en la esquina superior derecha.
   - **PROHIBIDO** agregar subtítulos descriptivos (`<p>Complete la información...</p>`) bajo el título o textos explicativos al pie del modal.
2. **Política Estricta de Cero Scroll (`No-Scroll Policy`):**
   - Contenedor `max-h-[90vh]` distribuido en **1, 2 o 3 columnas equilibradas** dentro de tarjetas con cabecera de sección:
     - **Columna 1:** Vista previa visual del activo/entidad y datos del solicitante/custodio.
     - **Columna 2:** Parámetros operativos de selección, fechas y escalas.
     - **Columna 3:** Descripción principal, lista dinámica de observaciones y resolución inmediata (si aplica).
   - **PROHIBIDO** incluir banners de relleno o advertencias obvias de cambio de estado dentro de las columnas.

---

## 2. Visualización de Datos en Columna 1 (Sin Truncamiento Crítico)

1. **Agrupación Inteligente:**
   - Combinar datos breves en una misma línea (ej. `Tipo y Marca: Monitor · Dell`).
2. **Lectura Completa de Datos Clave:**
   - Campos descriptivos largos (como `Modelo` de un activo) deben ubicarse en un bloque de ancho completo con `break-words` y `leading-snug`, **PROHIBIENDO** usar `truncate` o anchos máximos rígidos que corten el nombre con puntos suspensivos (`...`).

---

## 3. Selectores Minimalistas, Desacoplados y Controles Visuales

1. **Dato Único por Selector:**
   - Cuando el detalle completo de la entidad ya se renderiza en la tarjeta lateral (Columna 1), las opciones del `<Select>` deben mostrar **únicamente el identificador principal**:
     - Funcionarios: solo `nombre`.
     - Equipos: solo `numero_etiqueta` (ej. `05-03654`).
   - **PROHIBIDO** concatenar cargo, área, serie o estado operativo dentro de las opciones del desplegable.
2. **Desacoplamiento de Entidades:**
   - Seleccionar un funcionario/solicitante **NO** debe autoseleccionar ni filtrar automáticamente el equipo (y viceversa), permitiendo registrar entregas realizadas por terceros.
3. **Selectores con Valor Predeterminado y Alta Rápida (`+`):**
   - Campos con opción predeterminada obligatoria deben usar `clearable={false}` para ocultar el botón `X` de limpieza.
   - Cuando el campo admita nuevos ítems definidos por el usuario, incluir un botón compacto `+` junto al selector para alta rápida en línea (persistido en `localStorage` o catálogo), sin abrir un segundo modal.
4. **Barras de Progreso en Lugar de Select (Escalas Ordinales):**
   - Para niveles de prioridad o criticidad (`Baja`, `Media`, `Alta`, `Urgente`), utilizar una **barra segmentada interactiva con indicador de progreso cromático** en lugar de un `<Select>`.

---

## 4. Inputs Directos, Listas Dinámicas y Cierre Rápido

1. **Cero Placeholders de Ejemplo:**
   - **PROHIBIDO** usar `"Ej: ..."`, sugerencias o instrucciones largas dentro de `input` o `textarea`. Los campos de entrada de texto deben permanecer limpios y sin placeholders de ejemplo.
2. **Listas Dinámicas (`Observaciones`):**
   - En lugar de chips predefinidos o múltiples campos fijos, usar un `<input>` vacío + botón `Agregar` que apile cada ítem en una lista compacta con botón individual de eliminación (`×`).
3. **Switch On/Off de Cierre Directo:**
   - En flujos donde una atención pueda resolverse en el acto, ubicar un switch `On/Off` (`Cerrar servicio`) en el lado izquierdo del pie del modal.
   - Al activarlo, se despliega el campo `Solución Aplicada *` dentro de la Columna 3 ajustando las alturas internas para mantener cero scroll vertical y registrando el estado directamente como `finalizado`.

---

## 5. Pie de Modal, Botones y Seguridad de Vista Previa

1. **Botones Concisos y Alineación Horizontal:**
   - Omitir el botón redundante `Cancelar` en el pie (se utiliza la `X` de la cabecera).
   - Usar textos cortos y directos (`Vista Previa`, `Crear Orden`).
   - Pasar siempre los iconos mediante la prop `leftIcon` de `<Button>` para garantizar que icono y texto se alineen horizontalmente en una sola línea (nunca apilados dentro de `children`).
2. **Orden de Hooks en Modales de Impresión (`*PrintModal`):**
   - Todos los hooks (`useMemo`, `useEffect`) en modales de vista previa/impresión deben declararse **antes** de cualquier retorno temprano (`if (!isOpen || !data) return null;`) para prevenir errores de React al abrir la vista previa.

