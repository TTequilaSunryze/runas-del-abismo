# Referencias visuales y rúbrica RDA

Rutas relativas a la raíz del repositorio. Abre los archivos, no te limites a leer esta descripción. Los valores hexadecimales y tamaños indicados se han comprobado en PNG reales; las recomendaciones de dibujo son criterios derivados, no una obligación de copiar formas literalmente.

## Qué está aprobado

- `docs/arte/ART_UI_03_INTEGRACION.md`: registra la aprobación explícita por el director de los lotes A, B y C refinados en ART.UI.02.1 y el logotipo dorado. Se aprobó la biblioteca y composición de referencia, no automáticamente cada integración posterior.
- `docs/arte/ART.UI.02.1/manifiesto.json` y `docs/arte/ART.UI.02.1/LEEME.md`: inventario, dimensiones, cortes, procedencia, fuentes y montaje. Consultar también `docs/arte/ART.UI.02/manifiesto.json` y `docs/arte/ART.UI.02/LEEME.md` para antecedentes y másteres reutilizados; ART.UI.02 es el punto de partida histórico, no el acabado preferido.
- Galerías aprobadas: `docs/evidencia/ART.UI.02.1/galeria-a.png` (estructuras), `galeria-b.png` (controles), `galeria-c.png` (cartas) en ese mismo directorio. Comparativas `comparativa-galeria-a.png`, `comparativa-galeria-b.png`, `comparativa-galeria-c.png`: muestran el paso de ART.UI.02 a ART.UI.02.1. Composiciones `tienda-1280.png`, `tienda-1920.png`, `menu-1280.png`, `menu-1920.png`, `montaje-cartas.png`: montajes estáticos de referencia, no pruebas runtime.

## PNG y fuentes editables de referencia

Para cada fila, el PNG está en `public/ui/art-ui-02-1/<id>.png` y el PXO en `docs/arte/ART.UI.02.1/<id>.pxo`. Rutas y tamaños corresponden a archivos reales. La paleta enumera muestras representativas, no todos los colores.

| ID | Tamaño nativo | Qué estudiar |
| --- | --- | --- |
| `marco-gotico` | 48×48; corte 15 | Contorno exterior `#100D15`, interior `#15121C`, planos `#383040`/`#352632`; bronce `#795532`, `#967354`, `#B68651`, oro `#D4A45E`, destellos `#F0DFC0`. Cornisas escalonadas con filigrana confinada a esquinas, contraste local en engastes, centro tranquilo. |
| `principal-normal` | 21×13; corte 6 | Núcleo marrón oscuro `#21191C`, relieve `#463033`/`#69463C`, borde `#A57952`, luz `#EDC887`. Remates labrados y bandas de relieve que separan borde y superficie. |
| `principal-selected` | 21×13; corte 6 | `#26191D`, `#4B3336`, `#705045`, `#BB874B`, `#FFE1A1`. Borde inferior iluminado y testigos laterales; el estado no depende solo del tinte. |
| `carta-legendaria` | 33×33 | Engastes facetados con púrpuras `#513045`/`#4C2941`, acentos `#A4526D`, `#AD823D`, `#FFDE8A`; contorno de esquina recortado y mayor jerarquía que la común. Compárala en galería C con `carta-comun` sobria y `carta-rara` azul-violeta. |
| `obsidiana` | 32×32 | Fondo repetible con microvariaciones `#1C1923`, `#1E1A25`, `#211D28`, `#241F2B`, `#26212E`, `#292332`. Vetas discretas sin junta de ladrillo ni ruido dominante. |
| `pedestal-runa` | 54×23 | Silueta horizontal escalonada, base `#17121B`, planos `#3C303F`, `#453044`, `#76616C`, bronce `#8B6A51`, `#A47B56`, `#CC9975`, oro `#D4A45E`, destello `#FFF0CA`. El engaste central concentra el acento y la base mantiene peso visual. |

En `marco-gotico.pxo` se verificó la estructura v8 y capas Material, Relieve y Detalle. La biblioteca registra exportación mediante Pixelorama 1.2.4 y verificación con `docs/arte/ART.UI.02.1/verificar.py`; úsalo como patrón técnico, no como certificación artística. Otras escalas existentes: placas de bandera/cuadradas 24×24 según catálogo, marcos de cartas 33×33, piedra 48×32 (`public/ui/recompensas-hechizos/piedra.png`, `docs/arte/UI.01/piedra.pxo`), separador 21×5. No fuerces tamaños de marcos a iconos. Consulta la fila exacta del manifiesto para cada recurso y el uso de destino.

## Lectura artística aplicada

En la tienda aprobada, la moneda, las runas ilustradas y el Mercader aportan volumen y acentos materiales mientras las placas y la obsidiana permanecen subordinadas. Para un icono de objeto, estudia además un objeto/runas existente que el director haya aprobado, buscando su PNG real por manifiesto y anotando su ruta y aprobación; los marcos por sí solos no son una referencia de anatomía ni de objetos. Si falta un original aprobado del motivo, solicítalo al director conforme a la directiva de producción de la skill y espera su entrega antes de producir. Estas pautas de dibujo sirven al refinamiento de originales, elementos técnicos simples o creaciones expresamente autorizadas, no autorizan crear ilustraciones desde cero.

Como pauta inicial de dibujo (adaptable al tamaño): planifica 3–5 valores distinguibles por material cuando haga falta volumen, con una masa dominante, una sombra de contacto, planos medios, borde iluminado y reflejo reducido. No se trata de contar colores para aprobar. Agrupa tonos en superficies coherentes, evita líneas de 1 px de brillo a lo largo de toda la silueta y escalones mecánicos repetidos. En materiales duros, usa cambios de valor más abruptos; para cuero y tela, sombras agrupadas en pliegues más anchos y remates discretos. En 32×32 un único motivo bien modelado tiene prioridad sobre microdecoraciones. Si la forma no se identifica a 1×, redibuja su silueta antes de añadir color.

## Contraejemplo explícito: ART.UI.06.1, iconos del mapa

> **Actualización ART.GLOBAL.01/02:** los PNG publicados `public/icons/mapa_<id>.png` son hoy la revisión v2 aprobada por el director (ART.UI.06.2, 03/12/2026). Lo que sigue describe el borrador histórico ART.UI.06.1 (sus PXO en `docs/arte/ART.UI.06.1/`), que continúa siendo el contraejemplo de calidad.

El director considera que **hay que rehacer los iconos del mapa**. No son un estándar aprobado y no se reutilizarán como referencia artística. Se conservan hasta que una tarea específica autorice sustituirlos. Inspecciona `docs/arte/ART.UI.06.1/LEEME.md`, `docs/arte/ART.UI.06.1/producir.py`, `docs/evidencia/ART.UI.06.1/historico-1280.png` y `historico-1920.png` (capturas reales según documentación). Sus 13 PNG `public/icons/mapa_<id>.png` y PXO `docs/arte/ART.UI.06.1/mapa_<id>.pxo` son 32×32. El PXO de `mapa_shop` comprobado tiene capas Silueta, Material, Luz y versión 8. El proceso de exportación correcto no evita los siguientes problemas observables:

- `mapa_shop.png`: bolsa con masa marrón plana, medallón circular amarillo, nudo y reflejo lineal; usa solo cuatro colores opacos (`#795532`, `#D4A45E`, `#15121C`, `#F0DFC0`). No se distinguen pliegues de cuero ni volumen del saco. En captura de 1920 el motivo es reconocible pero parece un pictograma plano.
- `mapa_forge.png`: yunque de gran plano gris `#52505A`, borde horizontal `#A4A0A5`, martillo simplificado en marrón y estrella. La gran superficie no comunica bien facetas, desgaste o profundidad del metal. El script confirma polígonos y líneas como construcción.
- `mapa_boss.png`: calavera clara, cuernos y borde oscuro, con cinco colores opacos (`#15121C`, `#F0DFC0`, `#795532`, `#D4A45E`, `#AE494C`); en la captura 1920 domina una máscara plana con poco modelado. No confundir reconocimiento inmediato con riqueza material.

Estas observaciones no son propuestas de reemplazo ni prescriben un estilo nuevo. No generalizar a otros recursos sin inspección. Para rehacerlos posteriormente, conservar función semántica y lectura de los 13 tipos, escoger referencias aprobadas de objetos y materiales, desarrollar una familia, mostrar galería de todos juntos y comparativa contextual antes de integrar.

## Rúbrica por pieza (autoevaluación, no aprobación del director)

Puntúa 0 = deficiente/ausente, 1 = parcial/necesita corrección, 2 = sólido y comprobado frente a referente. Registra evidencia y corrección concreta por cada 0/1; para presentar como candidato final, todos los criterios deben alcanzar 2 (o justificar por qué un criterio no aplica a esa pieza, con evidencia). No compenses un defecto con otra puntuación alta.

| Criterio | 2 puntos si… |
| --- | --- |
| Silueta y función | Se identifica el motivo a tamaño nativo sin etiqueta, distingue motivos vecinos y conserva espacio negativo y proporciones. |
| Material y volumen | Los clusters muestran caras, uniones, sombra propia/contacto y reflejos acordes al material; no parece relleno plano, salvo superficie intencional de referencia. |
| Luz y paleta | La rampa y dirección lumínica dialogan con la referencia; máximo contraste reservado a foco/estado; sin perfiles/brillos uniformes o colores discordantes. |
| Calidad del píxel | Bordes selectivos y escalones intencionales; detalle agrupado que aporta forma; ningún antialias, blur, interpolación o ruido gratuito. |
| Identidad y ornamentación | Acabado gótico coherente con la familia y jerarquía aprobadas, sin exceso decorativo, pictograma genérico ni imitaciones de otros juegos. |
| Lectura contextual | Comparativa 1× y ampliada; en ambos tamaños objetivo el icono se lee en su placa/fondo y estados, con escala y contraste adecuados sin depender del color; no se pierde frente al marco. |
| Integridad técnica | PXO genuino editable y PNG exportado cotejado; tamaño, anclaje, alpha, corte/repetición cuando apliquen, procedencia y licencia verificados. |

Si una captura de evaluación es un montaje, identificarlo; la validación real en el juego sigue pendiente hasta poder realizarla. Ninguna puntuación permite integrar sin aprobación explícita.

## Biblioteca ornamental global (ART.GLOBAL.02)

Los originales B01–B08 y B10 del director (`docs/arte/ART.GLOBAL.02/originales`) y sus recursos de ejecución en `public/ui/ornamental-global` son la referencia para banda superior, medallones, vida y escudo, volumen, paneles de consulta, avisos y separadores. Son de alta definición y no se convierten a pixel art. Su adaptación es sólo técnica: desmatizado, recorte, troceado en remates y tramo, y normalización de geometría de estados. Véanse `docs/arte/ART.GLOBAL.02/LEEME.md` y `tools/arte/preparar-art-global-02.py`.
