# ART.UI.08.2 · Cartas e iconos de hechizos

**Cierre 03/12/2026:** inventario y adaptador aprobados junto al refinamiento definitivo de [ART.UI.08.2.1](ART_UI_08_2_1_REFINAMIENTO_HECHIZOS.md). Las condiciones de propuesta que siguen describen la revisión histórica, no el estado de cierre.

**Estado:** propuesta funcional para la aprobación visual del director. Base: diseño maestro de ART.UI.08.1 aprobado y registrado en `a543817`. Rama `feature/art-ui-08-2`; no se han reemplazado pantallas productivas ni iniciado ART.UI.08.3.

## Alcance e inventario

Se reutilizan los maestros ART.UI.02.1 y la carta de hechizo aprobada en [ART.UI.08.1](ART_UI_08_1_CARTAS_MAESTRAS.md), junto con los iconos que sugiere el inventario ART.UI.01. Se revisó ART.001 y las referencias de producción artística; la revisión no requiere crear, retocar ni convertir originales en Pixelorama.

La fuente de habilidades es `REDESIGNS` (claseV2) y la definición de cada habilidad se obtiene por ID de `SPELLS`. El resolutor compartido `spellIconAsset` utiliza la misma correspondencia de `spellIconUrl`; solo separa explícitamente la ilustración publicada de su glifo histórico de reserva. No existe un segundo catálogo de hechizos ni un segundo mapa de iconos.

| Clase | Básicos | Avanzados | Directorio de ilustraciones |
|---|---:|---:|---|
| Arquitecto Rúnico | 3 | 6 | `public/icons/arquitecto2` |
| Tejedora de Esferas | 3 | 6 | `public/icons/tejedora2` |
| Carcelero de Almas | 3 | 6 | `public/icons/carcelero2` |
| Arquero | 3 | 6 | `public/icons/arquero2` |
| Hechicera Zorro | 3 | 6 | `public/icons/zorro2` |
| Bárbaro Desatado | 3 | 6 | `public/icons/barbaro2` |
| Acechador de Sombras | 3 | 6 | `public/icons/acechador2` |
| Pistolero Arcano | 3 | 6 | `public/icons/pistolero2` |
| **Total** | **24** | **48** | **72 ilustraciones originales existentes** |

El [inventario verificable de los 72 IDs, nombres, categorías y PNG](../evidencia/ART.UI.08.2/inventario.json) se extrae de los recursos realmente decodificados en Chromium. Cada ruta es única, nativa de 48×48; se muestra a 48×48 en el atlas y a 96×96 en las cartas. El navegador comprobó ambas escalas y la existencia de cada PNG. No se fabricaron recursos gráficos o PXO ni se alteraron los originales. El verificador de ART.UI.02.1 volvió a comprobar 55 piezas y 38 fuentes PXO. Los archivos fuente editables individuales de todos los iconos de clase no están certificados por este procedimiento.

Las acciones auxiliares (`k2_inicial`, `p2_inicial`), temporales y kits históricos no pertenecen a los nueve hechizos equipables de cada clase; su presentación actual no se cambia. No se replantea el HUD aprobado en ART.UI.07.

## Componente

- `src/ui/spellMasterCard.ts` adapta datos del motor al componente `masterCard` de 08.1. Recibe una definición efectiva, clase y rol reales, mejoras, ranuras y notas de la resolución. No calcula poder, no elige recompensas ni modifica una partida.
- PA en el encabezado una sola vez; filas de daño, curación, escudo, alcance y zona cuando resultan pertinentes, texto íntegro del catálogo, condiciones de recarga y usos y progreso de mejoras. Sin rarezas añadidas.
- Las habilidades especiales cuya magnitud no cabe en la clasificación genérica se identifican como «Efecto especial» y mantienen su descripción real. No se presenta la cifra fija de daño de Disparo arcano como si fuera aplicable a todo tipo de munición, ni se afirma que un desplazamiento especial sea una trampa por usar el objetivo `cell`.
- `tuned` y `resolveSkillTrace` proporcionan las estadísticas después de mejoras y engarces. Si el relato conserva las magnitudes base, aparece «Descripción base» para distinguirlo del valor efectivo y se muestran los cambios de la resolución. Las ranuras enseñan los nombres e imágenes reales de las runas aplicadas.
- Se conserva la anatomía aprobada: nombre, coste, ilustración, separador, estadísticas, descripción, condiciones, engarces y botón. El formato compacto opcional mantiene esquinas a 2×, arte a 96 px, tipografía local Pixelify Sans y botones maestros; sirve para contextos estrechos sin sustituir el formato grande del estándar. Se distinguen selección, bloqueo, adquirida y no disponible con texto y foco, además de las placas y el sello de bloqueo.

## Galería

Abrir `http://127.0.0.1:5181/art-ui-08-2.html` con Vite local:

```powershell
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5181 --strictPort
```

Vista Atlas con las ocho clases y los 72 iconos a tamaño nativo; seleccionar un icono abre su carta, con foco de teclado. Cada clase separa sus habilidades iniciales y avanzadas. La vista «Mejoras y estados» incluye Lanza conductora base, Potenciado y resultado de dos runas compatibles (Sacrificio y Resonancia); cambia de 18 a 21 de daño y de 2 a 1 PA según la resolución central. Incluye ejemplos de aprendizaje y bloqueo, no un guardado ni una oferta real.

## Evidencia real de Chromium

Las capturas de atlas y clases son capturas de página completa con viewport de 1280×720 y 1920×1080. Las capturas del modal son de pantalla completa, sin composición ni redimensionamiento.

| Vista | 1280×720 | 1920×1080 |
|---|---|---|
| Atlas 72 iconos | [PNG](../evidencia/ART.UI.08.2/atlas-1280.png) | [PNG](../evidencia/ART.UI.08.2/atlas-1920.png) |
| Arquitecto | [PNG](../evidencia/ART.UI.08.2/arquitecto-1280.png) | [PNG](../evidencia/ART.UI.08.2/arquitecto-1920.png) |
| Tejedora | [PNG](../evidencia/ART.UI.08.2/esferas-1280.png) | [PNG](../evidencia/ART.UI.08.2/esferas-1920.png) |
| Carcelero | [PNG](../evidencia/ART.UI.08.2/carcelero-1280.png) | [PNG](../evidencia/ART.UI.08.2/carcelero-1920.png) |
| Arquero | [PNG](../evidencia/ART.UI.08.2/arquero-1280.png) | [PNG](../evidencia/ART.UI.08.2/arquero-1920.png) |
| Zorro | [PNG](../evidencia/ART.UI.08.2/zorro-1280.png) | [PNG](../evidencia/ART.UI.08.2/zorro-1920.png) |
| Bárbaro | [PNG](../evidencia/ART.UI.08.2/barbaro-1280.png) | [PNG](../evidencia/ART.UI.08.2/barbaro-1920.png) |
| Acechador | [PNG](../evidencia/ART.UI.08.2/acechador-1280.png) | [PNG](../evidencia/ART.UI.08.2/acechador-1920.png) |
| Pistolero | [PNG](../evidencia/ART.UI.08.2/pistolero-1280.png) | [PNG](../evidencia/ART.UI.08.2/pistolero-1920.png) |
| Mejoras y estados | [PNG](../evidencia/ART.UI.08.2/comparativa-1280.png) | [PNG](../evidencia/ART.UI.08.2/comparativa-1920.png) |
| Modal actual | [PNG](../evidencia/ART.UI.08.2/juego-actual-1280.png) | [PNG](../evidencia/ART.UI.08.2/juego-actual-1920.png) |
| Modal con propuesta | [PNG](../evidencia/ART.UI.08.2/juego-propuesta-1280.png) · [Parte inferior](../evidencia/ART.UI.08.2/juego-propuesta-pie-1280.png) | [PNG](../evidencia/ART.UI.08.2/juego-propuesta-1920.png) |

La comparación contextual abre el juego real en una sesión local desechable con un Arquero, semilla 4. Se genera la oferta mediante `skillOffer` (dos habilidades y una mejora); se prepara un estado de revisión postcombate, sin ejecutar una victoria ni otorgar botín. Se captura el modal original y se sustituyen únicamente los nodos de carta de ese navegador por la propuesta, manteniendo el mismo estado y las mismas opciones. El botón de la propuesta solo cambia su estado visual. La comparación se hace con `tuned` y `resolveSkillTrace`, incluyendo la runa equipada. El estado de expedición es idéntico antes y después; la pantalla productiva no se ha modificado.

`tools/arte/captura-art-ui-08-2.cjs` comprueba 72 ilustraciones únicas, escalas nativas y efectivas, presencia de los 72 hechizos, coste único, ausencia de desbordamiento en las cartas, teclado, engarces, coste efectivo y sin errores de galería/HTTP, sin cambios de almacenamiento de la galería. Pasó a ambas resoluciones. La regresión focalizada de ART.UI.08.1 también pasó en ambas resoluciones (90 imágenes, estados, navegación); sus evidencias originales permanecen intactas. `npm run build` correcto, con el aviso habitual de tamaño de bundle; no se ejecutó la suite completa.

## Juicio visual y límites pendientes

Se conservaron los materiales, siluetas y paletas singulares de las ocho clases: turquesa arcano, violeta astral, verdigrís sepulcral, oro y musgo, rosa espiritual, carmesí orgánico, púrpura umbrío y alquimia elemental. Los iconos son reconocibles a 1× y nítidos a 2×; algunos motivos carmesí oscuros del Bárbaro tienen contraste inferior al de los iconos más luminosos, pero conservan su identidad y no se reemplazan por iconos genéricos. La carta conserva el marco y la ornamentación aprobada. No hay recursos nuevos que requieran acreditar una adaptación o asignarles puntuaciones individuales de producción.

La galería admite navegación vertical para listas y textos largos. En el modal real a 1920×1080 las tres cartas completas caben; a 1280×720 hay un pequeño desplazamiento vertical para la carta de mejora engarzada. La captura del pie demuestra que las acciones son accesibles. Se reserva la optimización final del contenedor de recompensas para 08.5, sin comprimir ni truncar texto en esta fase.

No faltan ilustraciones obligatorias para este alcance. No se cambia el motor, reglas, catálogo, guardados, metaprogresión, HUD, mapa, cooperación ni pantallas actuales. El material queda aislado y pendiente de aprobación explícita antes de integrarlo; las siguientes fases no se inician por defecto.
