# ART.GLOBAL.02 · Normativa artística global (vigente)

**Estado: vigente por decisión del director (instrucción ART.GLOBAL.02, 06/12/2026).** Sustituye a la propuesta de [ART.GLOBAL.01](../ART.GLOBAL.01/NORMATIVA_ARTISTICA_GLOBAL.md), que se conserva como antecedente, y está incorporada a [ART.001](../DIRECTIVA_ARTISTICA.md#dirección-híbrida-artglobal02-decisión-del-director-06122026). Las cámaras de reliquias, runas y hechizos son la referencia artística del proyecto.

## Decisiones del director (resuelven D1–D5 de ART.GLOBAL.01)

| Id | Decisión |
| --- | --- |
| D1 | Lora es la tipografía principal de las interfaces ornamentales. ART.001.T1 sigue rigiendo en pantallas y HUD pixel no migrados. |
| D2 | La dirección híbrida se incorpora a ART.001 como norma general, no perfil por perfil. |
| D3 | ART.UI.02.1 se conserva para los componentes que todavía la necesitan; no se elimina ningún recurso histórico. |
| D4 | La banda B01 sustituye a la barra superior en todas las pantallas de expedición; el combate conserva su HUD (ART.UI.07). |
| D5 | El identificador de expedición sólo se muestra en partidas en línea, donde sirve para unirse. |
| — | B09 (bandeja de reliquias) queda descartado: las reliquias van en una fila propia, sin fondo. |

## 1. Dos familias complementarias

| Familia | Incluye | Tratamiento |
| --- | --- | --- |
| **Interfaz ornamental de alta definición** | marcos, botones, paneles, medallones, barras, separadores, controles de navegación, cartelas, cámaras de recompensas, tooltips y desplegables | Escalado proporcional y suave. Remates y esquinas nunca se deforman: `border-image` con remates fijos y tramo repetido (`round`); los ornamentos centrales se superponen. **No se convierte a pixel art.** |
| **Pixel art** | personajes, enemigos, escenarios existentes, iconos de hechizos, runas y reliquias, objetos y consumibles, recursos de combate aprobados | Escala entera con vecino más cercano (`image-rendering: pixelated`), también dentro de medallones y marcos ornamentales (64 px → 32 o 64 px). |

## 2. Biblioteca común (una sola, para todas las pantallas)

| Componente | Recurso | Implementación |
| --- | --- | --- |
| Banda superior | B01 `banda.png` + `banda-centro.png` | `#app > .bar.orn-band` (`topBar`), 52 px a 1280 × 720 y 72 px a 1920 × 1080 |
| Medallón de acción | B02 normal / hover / seleccionado | `.orn-medal` (`medal()`, `medalElement()`); pulsado y deshabilitado derivados por filtro |
| Vida y escudo | B04 marco + rellenos carmesí y azul | `hpBar()` → `.orn-hp`; el relleno se recorta por ancho dentro del hueco interior |
| Volumen | B05 pista + tirador, B07 sonido/silencio | `frontVolume()` único en portada, ajustes, banda, asentamiento y combate |
| Panel de consulta | B06 nueve cortes (75 px de esquina) | tooltip global `#tip`, `.orn-panel` (ayuda, relato, desplegables) |
| Iconos de navegación | B07 (8 iconos HD) | `ornamentalIcon()` dentro de medallones |
| Avisos | B08 + `aviso-centro.png` | `.orn-notices` / `.orn-notice` (`.alert` para conexión y anfitrión) |
| Separador | B10 | `.orn-sep` entre grupos de la banda |
| Cartela de zona | A12 (reserva de ART.REL.05.3) | `.map-zone-cartela` |
| Marcos de cartas y cámaras | A01–A16 | sin cambios (ART.REL.05 / RUN / SPELL / REW) |

No se crea una biblioteca por pantalla. Un componente nuevo se monta con estas piezas o se solicita un original al director.

## 3. Reglas

1. **Pixel art aprobado intacto.** Sus hashes no cambian en las fases de interfaz.
2. **Lora** a través de `--font-story`: Medium (500) para títulos, nombres, cifras de la banda e interacción; Regular (400) para descripciones, instrucciones y tooltips. No se declaran alias propios de pantalla (se retiró `MapLora`). Tamaños mínimos a 1280 × 720: cuerpo 14–15 px, etiquetas 14 px, cifras de la banda 15 px y títulos de cartela 19 px.
3. **Logotipo original** sin cambios.
4. **Materiales:** metal envejecido, bronce, oro, piedra y obsidiana, tal como llegan en los originales. No se retintan.
5. **Iluminación arcana controlada:** sólo para estados (hover, foco, selección, despertar). Los derivados técnicos (pulsado, deshabilitado) se obtienen por brillo o desaturación del estado normal, nunca con color nuevo.
6. **Nada de apariencia web:** ni contenedores planos con radio, ni degradados como material, ni controles nativos sin arte, ni emojis como iconos (los iconos se declaran explícitamente: `gi()`, `pixelMedalIcon()`, `ornamentalIcon()`). La semántica HTML, `aria-*`, foco y teclado se conservan.
7. **Sin contenedores innecesarios:** cifras y textos sobre la banda o el escenario sin cajas individuales. Los paneles B06 sólo aparecen bajo demanda (tooltips, desplegables abiertos).
8. **Integración con el escenario:** la interfaz fija se ancla a los bordes. La fila de reliquias flota sobre el escenario sin fondo. La cámara del mapa reserva el espacio real de banda, reliquias, cartela, avisos, votos y controles, y se vuelve a medir cuando cambian.
9. **Jerarquía:** un dato aparece una sola vez por pantalla (nombre de zona en la cartela del mapa; en las demás pantallas, en la banda).
10. **Legibilidad a 1280 × 720 y 1920 × 1080**, comprobada con capturas reales y medición automática de solapamientos y recortes.
11. **Reutilización:** primero A01–A16 / B01–B10 o un recurso pixel aprobado; después la adaptación técnica de un original; si no existe, se pide al director. Las adaptaciones técnicas están autorizadas; los cambios sustanciales de diseño requieren su aprobación.

## 4. Pantallas ajenas al mapa

Se adaptan progresivamente mediante los componentes compartidos (banda, volumen, vida, tooltips, avisos, carril). Fondos, ilustraciones, personajes y distribuciones que ya funcionan se conservan. Un rediseño estructural de una pantalla ajena al mapa (selección de héroe, mercader, combate…) requiere una propuesta visual previa aprobada por el director.
