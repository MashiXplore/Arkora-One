---
name: persistent-table-state
description: >-
  Estándar de interfaz de usuario de Arkora TI para tablas con redimensión interactiva
  de columnas (drag-to-resize), persistencia de visibilidad y anchos en localStorage
  por módulo (tableId), y persistencia del estado de visualización de métricas.
---

# Skill: Persistent Table State & Column Resizing en Arkora TI

Esta skill define el estándar obligatorio para todas las tablas de datos del sistema Arkora TI, garantizando que el usuario conserve sus preferencias de visualización entre cambios de página y nuevas sesiones de usuario.

---

## 1. Principios del Estándar

1. **Redimensión Interactiva y Adaptabilidad:**
   - Encabezados con divisor vertical arrastrable (`col-resize`) para ajustar el ancho; doble clic restablece el valor por defecto.
   - Las celdas y cabeceras deben acomodar su texto fluidamente (`break-words`, `leading-snug`), PROHIBIENDO truncamientos rígidos con puntos suspensivos que corten la información.

2. **Cero Textos de Ayuda o Ejemplos:**
   - PROHIBIDO incluir textos instructivos sobre el uso de la tabla (ej: *"Arrastra para redimensionar"*), subtítulos explicativos de catálogo con marcas/modelos o listas de ejemplo en placeholders de búsqueda. La interfaz debe ser limpia y autoexplicativa.

3. **Paginación en Servidor Dinámica:**
   - Barra fija al pie de la tabla con selector de filas (**10, 20, 50, 100**) y navegación (*Anterior / Siguiente* con indicador *Pág. X de Y*).
   - La cantidad de filas seleccionada se guarda en `localStorage` (`arkora_page_size_[tableId]`) para no saturar la memoria con grandes volúmenes de datos.

4. **Persistencia Automática en `localStorage`:**
   - Anchos de columna: `arkora_table_widths_[tableId]`.
   - Visibilidad de columnas: `arkora_table_cols_[tableId]`.
   - Toggle de métricas: `arkora_metrics_visible_[modulo]` (inicia oculto por defecto en la primera visita).
   - Tamaño de página: `arkora_page_size_[tableId]`.
   - Al navegar entre páginas o iniciar nueva sesión, todas las configuraciones deben restaurarse intactas.
   - El menú "Columnas" debe incluir el botón *"Restablecer Fábrica"* para restaurar valores originales con un clic.

5. **Densidad Compacta y Cabecera Unificada:**
   - Espaciado compacto (`space-y-1.5` o `space-y-2`) y relleno reducido en celdas (`px-3 py-2`).
   - El botón de acción principal de cada pestaña debe ubicarse siempre en la fila superior junto al botón de métricas, alineado horizontalmente con los `Breadcrumbs`.
