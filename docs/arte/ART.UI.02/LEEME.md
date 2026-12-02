# ART.UI.02 · Biblioteca maestra de Pixelorama

Lotes A, B y C para aprobación visual de escritorio. Los PNG nuevos están en `public/ui/art-ui-02/`. Cada entrada de [manifiesto.json](manifiesto.json) apunta a su PNG y su fuente PXO, con dimensiones nativas, escala, anclaje, corte, estado, repetición y procedencia. Las medidas siguen el [catálogo de ART.UI.01](../ART_UI_01_CATALOGO.md). La cabecera menor mide 96 × 32 y el separador vertical usa el giro de 5 × 21 del original.

| Lote | Reutilizados directos | Adaptados | Nuevos |
| --- | --- | --- | --- |
| A · Estructuras | Piedra 48 × 32 y separador 21 × 5 de UI.01 | Cinco marcos derivados del máster de 33 × 33 y separador vertical | Obsidiana, pergamino y dos cabeceras |
| B · Interacción | Cuatro estados del botón principal de UI.01 | Selección del principal, cuatro familias de cinco estados desde los mismos botones de UI.01 | Flecha con cuatro orientaciones y casilla con dos estados |
| C · Cartas | Marco estándar de UI.01 | Siete variantes de marco desde el mismo máster | Sello vendido y sello bloqueado |

El inventario previo incluyó las bases del HUD VS.02.2, los badges de UI.01 y los emblemas de UI.02. Los botones del HUD de 20 × 20 y los marcos de 28 × 28 se conservan en su familia original. El botón cuadrado de este lote adapta el mismo máster que el resto de la familia a los 24 × 24 del catálogo. Se conservaron los fondos de portada y tienda, el Mercader, las ilustraciones de héroe, las runas, los iconos y los emblemas de evolución. Los montajes enlazan estos recursos por sus rutas originales durante la composición.

## Ensamblaje

- Los cortes del manifiesto se miden desde cada borde en píxeles nativos. Mantén las esquinas a tamaño fijo y repite los bordes de los marcos cuadrados sobre la retícula. Para botones y pestañas, extiende los tramos centrales con vecino más cercano. Los retratos y el botón cuadrado se pueden usar a su tamaño nativo por dos.
- Para un panel con superficie, pinta el azulejo dentro del panel y compón los ocho segmentos exteriores del marco encima. Omite la celda central del marco, que puede contener el paño opaco de UI.01.
- Las cartas se montan con su marco de 33 × 33, fondo repetible, ventana de arte y contenido aparte. El manifiesto registra los tamaños de las recetas como pares ancho y alto. Los sellos se superponen al marco. Los textos de carta y botón quedan disponibles para composición dinámica.
- La selección incluye marcas de forma además del color. La validación interactiva de foco, teclado y etiquetas corresponde a la integración de las pantallas.

## Fuentes y exportación

La geometría, los grupos de píxeles y las adaptaciones se prepararon mediante dibujo raster sobre cuadrícula y se conservaron como proyectos PXO v8 de un fotograma, con capas editables Material, Relieve y Detalle. Pixelorama 1.2.4 abrió y exportó las 46 fuentes nuevas o adaptadas en PNG RGBA. Se compararon las exportaciones píxel a píxel con sus imágenes combinadas y se verificó la exportación de las tres capas del marco principal por separado. Pixelorama emitió avisos de shaders y señales de Godot durante el arranque.

Ejemplo de exportación desde la raíz con Pixelorama en PATH

```powershell
Pixelorama.exe --headless --quit -- --size --framecount --export -o "$PWD/public/ui/art-ui-02/marco-gotico.png" "$PWD/docs/arte/ART.UI.02/marco-gotico.pxo"
```

Los recursos proceden del arte propio de Runas del Abismo. Las muestras raster usan Pixelify Sans bajo SIL Open Font License 1.1. El archivo tipográfico se utilizó para componer las muestras y no se distribuye con este lote.

## Evidencia para aprobación

| Biblioteca | Galería |
| --- | --- |
| A · Estructuras | [PNG de las 12 piezas](../../evidencia/ART.UI.02/galeria-a.png) |
| B · Interacción | [PNG de los 31 estados y símbolos](../../evidencia/ART.UI.02/galeria-b.png) |
| C · Cartas | [PNG de los 10 recursos](../../evidencia/ART.UI.02/galeria-c.png) y [cartas ensambladas](../../evidencia/ART.UI.02/montaje-cartas.png) |

| Composición | 1280 × 720 | 1920 × 1080 |
| --- | --- | --- |
| Menú | [Ver PNG](../../evidencia/ART.UI.02/menu-1280.png) | [Ver PNG](../../evidencia/ART.UI.02/menu-1920.png) |
| Tienda | [Ver PNG](../../evidencia/ART.UI.02/tienda-1280.png) | [Ver PNG](../../evidencia/ART.UI.02/tienda-1920.png) |

Las composiciones son montajes estáticos de los PNG reales a escala entera ×2, con las escenas existentes remuestreadas por vecino más cercano. La captura interactiva del juego con esta biblioteca y la activación del rediseño quedan para después de la aprobación.
