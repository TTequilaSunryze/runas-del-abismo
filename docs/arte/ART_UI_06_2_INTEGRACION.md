# ART.UI.06.2 — Iconografía del mapa

## Aprobación e integración

El director artístico aprobó expresamente los trece iconos de la revisión v2 el 3 de diciembre de 2026 y autorizó su publicación directa en `main`.

Se sustituyen los trece PNG `public/icons/mapa_<id>.png` con las adaptaciones de las cuatro láminas originales entregadas por el director. Las fuentes definitivas editables de Pixelorama se conservan en `ART.UI.06.2/`, junto al [manifiesto](ART.UI.06.2/manifiesto.json) con las dimensiones, anclajes, procedencia y hashes. Los originales y los recursos históricos de 06.1 permanecen intactos.

Cada recurso tiene 64 × 64 píxeles RGBA. Los motivos de élite, jaula, altar y forja recibieron retoque interactivo selectivo en una capa separada. Se mantiene la escala efectiva de la interfaz (32/64 px), el mapa, el grafo, los estados y las reglas de votación. No se modifica la metaprogresión ni la sesión cooperativa.

## Validación

- Pixelorama 1.2.4: doble exportación idéntica de los 13 PXO y comparación exacta con la composición RGBA de sus capas, incluyendo los desplazamientos de cada cel.
- [Galería comparativa aprobada](../evidencia/ART.UI.06.2/galeria-v2.png).
- Capturas reales tras sustituir los recursos: [1280 × 720](../evidencia/ART.UI.06.2/historico-1280.png) y [1920 × 1080](../evidencia/ART.UI.06.2/historico-1920.png). El mapa histórico incluye los trece tipos.
- La verificación de la interfaz comprueba nodos, conexiones, estados, decodificación, ausencia de solapamientos y navegación por teclado en sesiones locales desechables.
- `tsc --noEmit` y `vite build --configLoader runner`: correctos. La opción `runner` evita una restricción local de lectura de la configuración de Vite; no modifica el código del juego.

La fase siguiente requiere solicitud expresa del director.
