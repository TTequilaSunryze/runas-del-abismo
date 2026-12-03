# ART.UI.08.2.1 · Refinamiento visual y jerarquía de cartas

## Cierre aprobado · 03/12/2026

El director aprueba expresamente el refinamiento de las 72 cartas de los ocho héroes y autoriza el cierre definitivo de ART.UI.08.1, 08.2 y 08.2.1. Se recuperaron los commits originales `f197dd3`, `a543817`, `7bf583d` y `0d1ec53`, sin rehacer ilustraciones ni archivos de propuesta.

Se integra el componente maestro en el modal productivo de recompensas de hechizos tras combate de las clases rediseñadas. Los datos efectivos se obtienen mediante `tuned` y `resolveSkillTrace`; los botones conservan la acción `bossreward` y el índice original, pasando por `Session.act` y la validación del anfitrión. Las opciones de oro y curación, la sustitución de habilidades, el Santuario, los formatos históricos y las demás familias conservan sus interfaces y reglas. No se toca el motor, guardados, metaprogresión, HUD, mapa, cooperación ni ilustraciones. No se inicia ART.UI.08.3.

Estándar maestro: títulos centrados y destacados, ilustraciones protagonistas (48×48 a 3×), estadísticas en placas, descripciones completas y legibles, mejoras y engarces gráficos, y botón principal dorado. Reutiliza exclusivamente los recursos aprobados.

| Evidencia de cierre | 1280×720 | 1920×1080 |
|---|---|---|
| Modal productivo, sin sustitución DOM | [PNG](../evidencia/ART.UI.08.CIERRE/juego-integrado-1280.png) | [PNG](../evidencia/ART.UI.08.CIERRE/juego-integrado-1920.png) |
| Presión de textos largos (muestras, no oferta real) | [PNG](../evidencia/ART.UI.08.CIERRE/juego-textos-largos-1280.png) | [PNG](../evidencia/ART.UI.08.CIERRE/juego-textos-largos-1920.png) |

Validación focalizada real de Chromium: 72 iconos únicos, costes y descripción originales, estados y teclado, ambas resoluciones sin scroll global del modal, botones completos y alineados. La oferta generada por el motor no cambia al renderizar; una activación por Enter concede exactamente una mejora y consume la oferta en la sesión desechable del anfitrión. La regresión de 08.1 comprobó ocho variantes, seis estados y 90 imágenes en ambas resoluciones. Build correcto; no se ejecutó la suite completa. Las capturas históricas permanecen intactas.

## Propuesta histórica

**Estado:** propuesta revisada, pendiente de aprobación artística. Se parte de ART.UI.08.2 (`7bf583d`), cuya implementación técnica fue aceptada pero cuya presentación fue rechazada por parecer una ficha informativa. No se integra ni publica la propuesta ni se inicia ART.UI.08.3.

## Decisiones de diseño

Se tomó la composición conceptual del director como referencia de jerarquía, no como una fuente gráfica del juego. Se revisaron ART.001, los maestros aprobados de ART.UI.02.1 y los recursos reutilizados en ART.UI.08.1. No se generaron ilustraciones, no se editaron PNG ni PXO y no fue necesaria una adaptación raster de ART.PIPELINE.01. Se comprobaron nuevamente los 55 recursos y 38 fuentes PXO de la biblioteca aprobada con su verificador.

El cambio reside en `masterCard.ts` y `masterCard.css` para la variante de hechizo. El adaptador compartido `spellMasterCard.ts` presenta los datos de las 72 habilidades sin modificar sus definiciones. Las demás familias conservan la composición aprobada de 08.1.

| Elemento | Antes (08.2) | Propuesta (08.2.1) |
|---|---|---|
| Nombre | 21 px (20 compacto; 24 a 1920 en galería) | 27 px (26 compacto; 30 a 1920 en galería), +25–30%, centrado |
| Categoría | Texto pequeño | Centrada, mayúsculas doradas y clara subordinación al título |
| Ilustración | 96×96, 2× | 144×144, 3× (+50%), marco secundario, vecino más cercano |
| PA, daño y alcance | Coste arriba y filas informativas | Indicadores horizontales con cifras grandes, placas y pictogramas |
| Descripción | 15–18 px según contexto | 17 px compacto y 18 px general; interlineado 1,32 / 1,45; centrada hasta 110 caracteres y alineada a la izquierda si es extensa |
| Mejora | Texto 0/3 | Contador y tres casillas gráficas a 24×24; marcada la obtenida |
| Engarces | Cuadros pequeños y texto corrido | Marcos de engarce, vacíos u ocupados, con nombre e imagen de la runa |
| Selección | Botón secundario + «Disponible» | Botón principal dorado de 19 px, sin el estado redundante cuando hay una acción |
| Altura | Cartas alineadas, oferta a 1280 con scroll exterior | Altura común y botones alineados; oferta completa a 1280 y 1920 sin scroll exterior |

Se reutilizan los maestros `carta-estandar`, `marco-secundario`, obsidiana, separador, casillas marcadas/vacías, cuadrados normal/seleccionado y botones principal normal/hover/selected/disabled de la biblioteca; los pictogramas de PA y alcance de UI.01 y los iconos existentes espada, escudo y curación. Se mantienen los 72 PNG de 48×48; las imágenes de runa dentro de las ranuras se muestran a 32×32. Las cifras se distinguen también por etiqueta e icono. No se introduce una biblioteca paralela de recursos.

El adaptador no pierde las condiciones de alcance, zona o daño: las magnitudes se presentan en placas; los matices y la zona se mantienen como texto junto a ellas. Los hechizos sin valor de daño fijo no reciben una cifra inventada. Se mantiene la descripción original íntegra, incluso cuando contiene ramificaciones. Si la definición efectiva conserva el relato original se etiqueta «Descripción base» y se muestran cambios reales por mejoras y runas. Los ejemplos de comparación usan `tuned` y `resolveSkillTrace`; no se modifica el estado del juego.

## Validación de legibilidad y modal

Se ensayó la misma oferta de Arquero del informe 08.2, generada por el motor a partir de semilla 4, dentro del juego real local: Salto del cazador, Horizonte partido y la mejora Potenciado para Flecha de rebote con Rebote preciso engarzado. Se insertan los nodos de carta de la propuesta solo en el DOM de un navegador desechable.

El contenedor del modal se amplía de 1120 a un máximo de 1248 px en escritorio, sin alterar las reglas de oferta. Se compactan cabecera y márgenes, se reemplazan filas por indicadores horizontales y se conserva la imagen a 144 px. El modal resultante ocupa aproximadamente 686×1248 px a 1280×720 (altura inferior al límite visible de 688 px); las tres cartas, textos, notas, mejoras, engarces y botones caben a la vez, sin desplazamiento global ni interno en esta oferta.

Se comprueba adicionalmente un caso de presión de espacio con las tres descripciones más largas de las habilidades de claseV2: Impulso cinético, Disparo arcano e Inscripción rúnica. Son muestras del catálogo, no una oferta válida de juego. A 1280×720 las cartas y los botones están completos y alineados; si una región de texto excede excepcionalmente el espacio, tiene desplazamiento propio, enfocable y controlable mediante teclado (Inicio, Fin, PageUp/Down y flechas). No hay recortes de contenido ni desplazamiento del modal; el pie permanece visible. La galería de textos largos muestra además las descripciones completas sin límites de altura.

## Comparación visual real (no montajes)

| Vista | 1280×720 | 1920×1080 |
|---|---|---|
| Antes — propuesta 08.2 | [PNG superior](../evidencia/ART.UI.08.2/juego-propuesta-1280.png) · [Pie](../evidencia/ART.UI.08.2/juego-propuesta-pie-1280.png) | [PNG](../evidencia/ART.UI.08.2/juego-propuesta-1920.png) |
| Después — propuesta 08.2.1 | [PNG](../evidencia/ART.UI.08.2.1/juego-propuesta-1280.png) | [PNG](../evidencia/ART.UI.08.2.1/juego-propuesta-1920.png) |
| Básica, mejora y dos runas | [PNG completo](../evidencia/ART.UI.08.2.1/comparativa-1280.png) | [PNG completo](../evidencia/ART.UI.08.2.1/comparativa-1920.png) |
| Textos extensos en modal | [PNG](../evidencia/ART.UI.08.2.1/juego-textos-largos-1280.png) | [PNG](../evidencia/ART.UI.08.2.1/juego-textos-largos-1920.png) |
| Textos extensos en galería, íntegros | [PNG completo](../evidencia/ART.UI.08.2.1/textos-largos-1280.png) | [PNG completo](../evidencia/ART.UI.08.2.1/textos-largos-1920.png) |

Las evidencias por clase y las vistas de atlas se conservan también en `docs/evidencia/ART.UI.08.2.1/`. La galería interactiva se abre desde `http://127.0.0.1:5181/art-ui-08-2.html` con Vite local. El atlas mantiene la inspección 1× y las cartas muestran la versión 3×.

`tools/arte/captura-art-ui-08-2.cjs` comprobó los 72 iconos únicos, exactitud de los costes y textos originales por ID, alineación de las descripciones, carga de fuentes/imágenes, estados, interacción de teclado, mejoras y engarces efectivos, botones alineados y visibles de la oferta normal y de la prueba de estrés, ausencia de desbordamiento global en ambas resoluciones y desplazamiento de texto por teclado cuando procede. Se ejecutó también la prueba focalizada de regresión de la galería 08.1 (90 runas y ocho variantes), sin cambiar sus evidencias originales. Build correcto; no se ejecutó la suite completa.

La autoevaluación de la composición es favorable: la ilustración tiene prioridad visual, la jerarquía tipográfica y cromática reduce el aspecto de tabla informativa y los botones principales recuperan protagonismo. El arte permanece intacto y no se atribuyen nuevos PXO ni retoques a Pixelorama. La aprobación de la propuesta corresponde al director.
