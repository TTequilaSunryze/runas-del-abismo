# ART.GLOBAL.01 · Inventario gráfico y clasificación

Inventario completo de los recursos gráficos publicados (`public/`) y de los proyectos maestros de Pixelorama (`docs/arte/**/*.pxo`) en `main` (`fdc3002`). El detalle por archivo está en [inventario.csv](inventario.csv) / [inventario.json](inventario.json): ruta, biblioteca, categoría, dimensiones, modo, transparencia, bytes, SHA-256, consumo en el código, clasificación y justificación. Los recursos de interfaz tienen además su ficha en el [manifiesto](manifiesto.json).

Se regenera con `python3 -I docs/arte/ART.GLOBAL.01/inventariar.py`. El script sólo lee; no mueve, reescribe ni elimina recursos.

## Cifras

| Conjunto | Archivos | Peso | R | A | O |
| --- | ---: | ---: | ---: | ---: | ---: |
| Recursos publicados (imágenes y fuentes) | 1.226 | 72,3 MiB | 1.110 | 65 | 51 |
| Proyectos maestros PXO (todos PXO v8 legibles) | 275 | — | 275 | — | — |
| **Total** | **1.501** | | | | |

Las 275 fuentes PXO se abrieron como contenedor y declaran versión 8, tamaño y capas; ninguna está dañada. Que un PXO sea legible prueba su validez técnica, no su aprobación artística.

## Clasificación

| Código | Criterio aplicado |
| --- | --- |
| **R** | Reutilizable directamente: sprites, personajes, ilustraciones e iconos pixel art aprobados o vigentes, la biblioteca ornamental A01–A16, el escenario del mapa, Lora y el logotipo. |
| **A** | Requiere adaptación: pieza vigente pero pensada para la dirección pixel anterior (ART.UI.02.1 y pilotos), o un recurso sin aprobación artística registrada (símbolos `hud_art_*`). |
| **C** | Requiere creación: función sin recurso gráfico (se resuelve hoy con CSS, texto o emojis). No hay archivos C; se enumeran abajo y en [RECURSOS_FALTANTES.md](RECURSOS_FALTANTES.md). |
| **O** | Obsoleto o de la dirección anterior: sustituido por una fase posterior o sin consumidor. **Se conserva**: ninguno se elimina en esta fase. |

«A» no significa que la pieza deje de valer. Las pantallas pixel vigentes (tienda, grimorio, menú, combate) siguen consumiendo ART.UI.02.1 tal cual. La «A» indica que, si esa función pasa a una interfaz ornamental, hace falta un equivalente de la nueva familia. Decidir qué pantallas migran corresponde a Rodrigo.

## Por categoría de la auditoría

| Categoría | R | A | O | C (sin recurso) | Notas |
| --- | ---: | ---: | ---: | --- | --- |
| Marcos maestros | — | 10 | 7 | — | 02.1 vigente (A); 02 histórico (O). Ornamental: A01–A03 cubren las cartas. |
| Marcos de rareza | 3 | 3 | 3 | — | A01–A03 (R); `carta-comun/rara/legendaria` 33×33 (A). |
| Cabeceras ornamentales | 2 | — | 2 | — | A10 encabezado y A12 placa en reserva (R). Cabeceras ART.UI.02 sin uso (O). |
| Separadores | 1 | 1 | 2 | Vertical ornamental | A09 (R). No hay separador vertical en la familia ornamental. |
| Texturas | 1 | 2 | 2 | — | A05 (R); obsidiana y piedra pixel (A). |
| Botones | — | 29 | 21 | Botón medallón ornamental | Toda la familia de botones es pixel. No hay botón de la dirección híbrida. |
| Medallones | 4 | 1 | — | Medallón pequeño de HUD | A06–A08, A15 (R); `pedestal-runa` (A). A15/A16 miden 1024 px y pierden lectura por debajo de unos 96 px. |
| Iconos de navegación | 35 | 7 | 4 | Sonido, zoom, centrar, recorrido, ayuda | 64×64 R (incluidos los 13 `mapa_*` v2 aprobados). `hud_art_*` 16×16 (A). |
| Indicadores de recursos | 5 | 5 | 1 | Engaste de contador | `oro`, `ecos`, `escofinas`, `vida`, `curacion` 64×64 (R). |
| Barras de vida y escudo | 3 | 2 | — | **Barra completa** | La barra es CSS (`linear-gradient`, `border-radius`). |
| Controles de volumen | — | — | — | **Pista y tirador** | CSS puro (`frontArt.css`). Botón de texto «Sonido/Silencio». |
| Tooltips | — | 1 | — | **Panel de tooltip** | `#tip` en CSS con degradado y radio. `context_panel` (A) sólo en controles del mapa. |
| Notificaciones | — | — | — | **Cartela de aviso** | `ui.notice` es un `<span class="bad">` en la barra; `.toast` es CSS. |
| Estados (selección/hover/deshabilitado) | 3 | 4 | 2 | — | A04, A16, `runic_seal` (R); `casilla`/`sello` 02 (A); anillos retirados (O). |
| Tipografías | 5 | — | — | — | Lora 400/500 local, Pixelify Sans local (R). Inter y Pixelify también llegan de Google Fonts (ver incidencias). |
| Proyectos maestros PXO | 275 | — | — | — | 12 bibliotecas. Los recursos del mapa no tienen PXO (máster PNG en ART.UI.08.7.1). |
| PNG publicados | 1.110 | 65 | 51 | — | Incluye todo lo anterior y los catálogos de juego. |

Los catálogos de juego quedan en R: 303 sprites y personajes, 275 escenarios e ilustraciones, 112 reliquias, 105 runas, 131 iconos de hechizos, 87 iconos de objetos, 16 de estados y 3 emblemas de evolución.

## Por biblioteca

| Biblioteca | Archivos | R | A | O | MiB | Estado documentado |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `ui/rewards-ornamental` | 16 | 16 | — | — | 5,52 | A01–A16 aprobados; composición pendiente de revisión final. |
| `ui/art-ui-02-1` | 39 | 2 | 37 | — | 0,10 | Aprobada (ART.UI.03). Logotipo y Pixelify en R. |
| `ui/art-ui-02` | 46 | — | 7 | 39 | 0,02 | Borrador histórico. Siguen en uso retrato, casilla, sello y flecha izquierda. |
| `ui/recompensas-hechizos` (UI.01) | 9 | — | 9 | — | <0,01 | Piloto, aún referenciado en estilos. |
| `ui/evoluciones` (UI.02) | 3 | 3 | — | — | <0,01 | Emblemas del Arquero. |
| `ui/fonts` | 4 | 4 | — | — | 0,09 | Lora OFL. |
| `map/*` | 24 | 13 | 1 | 10 | 5,28 | Escenario y dioramas aprobados; puentes y anillos retirados. |
| `icons` (raíz) | 165 | 152 | 11 | 2 | 1,09 | Atlas originales; `mapa_*` v2 aprobados; `hud_art_*` sin aprobación. |
| `icons/<héroe>` y `icons/runes2` | 222 | 222 | — | — | 2,47 | Hechizos y 90 runas. |
| `relics` | 112 | 112 | — | — | 0,65 | 112 reliquias aprobadas (ART.REL.02.3). |
| `iso`, `tiles` | 448 | 448 | — | — | 19,88 | Tablero isométrico. |
| `eventos`, `bg`, `heroes`, `npc`, `items` | 138 | 138 | — | — | 37,20 | Escenas, retratos y NPC. |

## Recursos sin consumidor detectado

El análisis estático no encuentra uso para 41 archivos clasificados R. Se conservan. Algunos sirven de reserva para ART.GLOBAL.02:

- `rewards-ornamental/placa-rareza.png` (A12): reservada; candidata para la cartela del nombre de zona.
- `icons/piedra_runica.png`, `icons/pergamino_runa.png`: candidatos al acceso de **Runas** del carril lateral, hoy un glifo `✧` de texto.
- `icons/ajustes.png`, `icons/mapa_ruta.png`, `icons/mapa_rollo.png`: candidatos a ayuda o recorrido completo.
- `icons/nodo_*` (7): primera iconografía de nodos, sustituida por `mapa_*`. Se mantienen en R porque son pixel art de atlas, no un borrador rechazado.
- Resto: objetos y runas sueltas del atlas original (`baculo`, `cota`, `runa_roja`…).

El análisis no ve rutas construidas con datos que no estén en el código (por ejemplo, ids de catálogos remotos). Antes de retirar cualquier archivo habrá que comprobarlo en ejecución.

## Incidencias del inventario

1. **Recursos de mapa sin PXO.** Los 24 PNG de `public/map/` tienen máster PNG en `ART.UI.08.7.1/native` o `/map`, pero no proyecto Pixelorama. Son ilustraciones de alta resolución y ART.001 exige PXO «por cada recurso nuevo de interfaz». Se registra; no se crean PXO en esta fase.
2. **Iconos de atlas sin PXO.** Los iconos 64×64 de `public/icons/` son recortes de los atlas originales y no tienen fuente editable.
3. **Referencia desactualizada en la skill.** `references/referencias.md` de `rda-pixelorama-art` describe `mapa_*` como el contraejemplo ART.UI.06.1. Desde el 03/12/2026 los PNG publicados son la revisión v2 aprobada (ART.UI.06.2). Los PXO de 06.1 siguen como histórico. Conviene corregir la skill en una fase autorizada; aquí no se toca.
4. **Duplicados de nombre** entre `art-ui-02` y `art-ui-02-1`. El inventario sólo cuenta como consumo la ruta exacta, para no atribuir al borrador el uso del refinamiento.
