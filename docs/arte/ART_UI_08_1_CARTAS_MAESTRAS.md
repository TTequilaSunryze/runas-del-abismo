# ART.UI.08.1 A–F · Sistema visual maestro de cartas

**Norma permanente posterior:** [ART.UI.CARD.001](ART_UI_CARD_001.md) exige una retícula fija por familia y una consulta
ampliada para contenido excepcionalmente largo. El diseño visual de la biblioteca debe respetar esta estabilidad.

**Cierre 03/12/2026:** el director confirma explícitamente ART.UI.08.1, 08.2 y 08.2.1. El [refinamiento 08.2.1](ART_UI_08_2_1_REFINAMIENTO_HECHIZOS.md) es el estándar maestro vigente para las familias futuras: títulos centrados y protagonistas, arte ampliado y nítido, indicadores de estadísticas destacados, descripciones legibles, engarces gráficos y botones principales dorados. Las demás familias conservan sus propuestas aprobadas hasta su fase específica; no se inicia 08.3.

**Estado:** diseño maestro aprobado explícitamente por el director el 3 de diciembre de 2026 («excelente me encanta el diseño aprobado»), sobre la galería y las capturas del commit `f197dd3`. ART.UI.08.1.F acepta el componente maestro para su reutilización; no sustituye todavía las interfaces del juego ni inicia ART.UI.08.2. Base: `origin/main` en la integración aprobada de ART.UI.06.2 (`e65f01e`). Los cambios concurrentes del árbol principal permanecen intactos.

## Alcance e inventario

Se leyeron AGENTS.md, ART.001, las referencias de la skill rda-pixelorama-art, el manifiesto y la aprobación registrada en ART.UI.03, y el documento local de ART.PIPELINE.01 (`docs/arte/FLUJO_ADAPTACION_RASTER.md` del árbol original, aún no presente en main).

El director declaró 08.0 completada en «Auditoría del juego»; se recuperó la conversación del 3 de diciembre de 2026 y el encargo de las tareas A–F. No se halló un informe independiente 08.0 en el árbol original, las ramas/commits disponibles ni en las conversaciones recientes. Por ello no se atribuyen conclusiones a una auditoría no accesible; se contrastó directamente el catálogo con las rutas actuales de arte:

| Familia | Fuente de datos real | Fuente de arte usada |
|---|---|---|
| Hechizo | `SPELLS`, `REDESIGNS`, `spellRows`, `spellKind` | `spellIconUrl`: atlas Arquitecto, Tejedora y Pistolero en las muestras |
| Runa común, rara, legendaria | `RUNE2_LIST`, `RARITY2_NAME`, `FAMILY_NAME`, `CATEGORY_NAME`, `SLOT_NAME2`, `runeProblem` | 90 archivos `public/icons/runes2/<id>.png`, todos de 128×128, reutilizados a 1× |
| Evolución | `EVOLUTIONS`, `EVOLUTIONS_PER_RUN` | Tres ilustraciones ya disponibles en `public/ui/evoluciones` (48×48 a 2×); dos presentes en la galería |
| Reliquia | `RELICS` | Iconos actuales del juego desde `EMOJI_ICON`; muestra `reloj` de 64×64 a 1× |
| Consumible | `CONSUMABLES`, `SPELLS`, `MAX_CONSUMABLE` | `c_vida.png`, `c_fuego.png` de 16×16 a 4× |
| Narrativa | Evento `forja` de `ZONA3_EVENTS` y sus opciones | Fondo del encuentro `bg/forja_abismo.jpg` (1376×768), a 1/4 o 1/2 según viewport |

No se han creado ilustraciones, rasterizaciones ni proyectos PXO. Se inspeccionaron visualmente los maestros de cartas común, rara y legendaria y la galería C aprobada. El verificador existente `docs/arte/ART.UI.02.1/verificar.py` terminó correctamente: 55 piezas y 38 PXO comprobados (dimensiones, capas y fotograma RGBA almacenado). No se atribuye ninguna exportación nueva a Pixelorama; al no adaptar originales, no se necesitó ejecutar el flujo de adaptación.

## A · Biblioteca visual

| Formato | Marco (corte 11, remates 22 px) |
|---|---|
| Hechizo | `ui/recompensas-hechizos/marco.png`, maestro carta-estándar |
| Runa común | `ui/art-ui-02-1/carta-comun.png`, hierro |
| Runa rara | `ui/art-ui-02-1/carta-rara.png`, turquesa/violeta y esquinas recortadas |
| Runa legendaria | `ui/art-ui-02-1/carta-legendaria.png`, engastes dorados |
| Evolución | `ui/art-ui-02-1/carta-evolucion.png` |
| Reliquia | `ui/art-ui-02-1/carta-narrativa.png`, metal ceremonial, sin inferir rareza |
| Consumible | `ui/art-ui-02-1/carta-comun.png`, marco sencillo, no indica rareza |
| Narrativa | `ui/art-ui-02-1/carta-panoramica.png` |

Reutilización adicional: obsidiana de 32×32 repetida a 2×; pedestal de runa (54×23 a 2×), separador de 21×5 a 2×, sello vendido (32×16 a 2×), sello bloqueado (24×24 a 2×), insignia PA, moneda, botones secundarios normal/hover/deshabilitado y principal seleccionado, pestañas de la galería, marco gótico, fuente local Pixelify Sans y su licencia OFL. PNG y PXO de origen no modificados.

## B–C · Componente y variantes/estados

`src/ui/masterCard.ts` y `masterCard.css` son independientes de las pantallas actuales. `masterCard(data, state, onSelect)` devuelve un artículo DOM y `setState(next, selectedOption?)`; el consumidor aporta los datos, el estado, los costes/estadísticas efectivos y resuelve las acciones. No se ejecutan transacciones ni reglas. No hay un catálogo paralelo. Única edición de código central: exportar el mapa preexistente `TAG_NAME` para reutilizar las etiquetas de compatibilidad; no hay alteración de su contenido ni de `runeProblem`.

- Encabezado: categoría real, nombre y coste principal único si existe. El coste no se repite en las filas de estadísticas.
- Ventana de arte, ilustración preservando proporción, pedestal de runa cuando corresponde y sellos de estado.
- Filas de estadísticas relevantes, descripción íntegra, condiciones, cantidad máxima o progresión cuando procede, engarces opcionales con o sin arte. No se inventan niveles para un recurso que no los tiene; los hechizos base muestran 0 de las mejoras máximas reales, sin representar un guardado. Las condiciones de runa proceden de sus campos y etiquetas reales; el recuento compatible es el catálogo de habilidades de claseV 2, no las habilidades poseídas de un héroe concreto.
- Pie de estado y acción opcional. Narrativa panorámica: misma anatomía, escena a la izquierda, relato, diálogo del NPC y opciones reales (no ejecutan sus efectos).
- Normal/hover: cambio de placa y contorno al pasar el puntero. Selección: contorno sólido, placa seleccionada, texto y `aria-pressed`. Bloqueo: sello, estado y motivo; vendido: sello textual y placa deshabilitada. Adquirida/no disponible: estado escrito y placa deshabilitada, con motivo cuando exista. No se depende exclusivamente del color.
- Botones nativos, Tab, Enter y Espacio. Foco doble visible con contorno discontinuo de carta y contorno del botón. Los estados de solo lectura conservan foco para consultar el motivo y `aria-disabled=true`; el manejador impide activación. Los datos se insertan como texto, no HTML. La decisión narrativa identifica individualmente la opción seleccionada.

## D · Galería y reproducción

`art-ui-08-1.html` es un punto de entrada local separado. No se añade al menú, HUD, mapa, tiendas, recompensas ni grimorio; Vite produce el juego habitual sin empaquetar la galería. Para revisarla:

```powershell
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5181 --strictPort
```

Abrir `http://127.0.0.1:5181/art-ui-08-1.html`. Hay cuatro vistas: Familias (las ocho variantes), Estados (comparación de la misma runa Sacrificio y casos de evolución/consumible), Runas (90) y Textos largos (los tres hechizos y tres runas de descripción más extensa del catálogo, más evolución y narrativa).

## E · Evidencia real y verificación

Estas son **capturas Chromium a viewport real de la galería aislada**, no montajes. Las capturas «completo» son capturas de página con desplazamiento, conservando el viewport indicado; no se reescalaron.

| Vista | 1280×720 | 1920×1080 |
|---|---|---|
| Familias | [Viewport](../evidencia/ART.UI.08.1/familias-1280.png) · [Completa](../evidencia/ART.UI.08.1/familias-completo-1280.png) | [Viewport](../evidencia/ART.UI.08.1/familias-1920.png) · [Completa](../evidencia/ART.UI.08.1/familias-completo-1920.png) |
| Objetos | [PNG](../evidencia/ART.UI.08.1/objetos-1280.png) | [PNG](../evidencia/ART.UI.08.1/objetos-1920.png) |
| Narrativa | [PNG](../evidencia/ART.UI.08.1/narrativa-1280.png) | [PNG](../evidencia/ART.UI.08.1/narrativa-1920.png) |
| Estados | [Completa](../evidencia/ART.UI.08.1/estados-completo-1280.png) · [Hover](../evidencia/ART.UI.08.1/estados-hover-1280.png) · [Foco](../evidencia/ART.UI.08.1/estados-foco-1280.png) | [Completa](../evidencia/ART.UI.08.1/estados-completo-1920.png) · [Hover](../evidencia/ART.UI.08.1/estados-hover-1920.png) · [Foco](../evidencia/ART.UI.08.1/estados-foco-1920.png) |
| Catálogo runas | [PNG](../evidencia/ART.UI.08.1/runas-1280.png) | [PNG](../evidencia/ART.UI.08.1/runas-1920.png) |
| Textos largos | [Completa](../evidencia/ART.UI.08.1/textos-completo-1280.png) | [Completa](../evidencia/ART.UI.08.1/textos-completo-1920.png) |

`tools/arte/captura-art-ui-08-1.cjs` (Playwright instalado disponible en NODE_PATH; servidor local arriba) comprueba las ocho variantes y las 90 imágenes únicas decodificadas, ausencia de desbordamiento de página y cartas, foco real por teclado, selección con Enter/Espacio, cambio de opción narrativa, ausencia de activación en los cuatro estados no disponibles, errores de página/HTTP y almacenamiento local/de sesión intacto. Pasó en ambas resoluciones. Se inspeccionaron visualmente capturas de los marcos, variantes, estados y textos; se corrigió un solapamiento inicial con el marco y se repitieron capturas. No se ejecutó la suite completa.

## Autoevaluación artística y límites

No se puntúan como creación nueva los PNG aprobados, cuyos archivos son idénticos a los originales. Para las composiciones, se observó en las capturas: marcos diferenciados por forma/material y etiquetas, siluetas legibles y proporciones preservadas, fondos discretos, jerarquía clara, ornamento y controles góticos, sin interpolación suave. La evaluación de lectura contextual de las ocho variantes es favorable (2/2 como propuesta, no equivalencia de calidad entre ilustraciones); la relación tamaño/detalle de los consumibles (16×16) y el pequeño arte de reliquias es parcial (1/2), porque fueron preparados como iconos y no como ilustraciones de carta. Los maestros y las runas mantienen su integridad de origen. Se conserva el contenido largo sin truncamiento, a costa de desplazamiento vertical en la galería, principalmente a 1280×720.

No faltan archivos necesarios para la demostración. Si el director exige ilustraciones específicas de carta en lugar de iconos reutilizados, quedan candidatos para una futura autorización (no se inicia su producción ahora):

- `c_vida`, `c_fuego`, `c_humo`, `c_resu`: cuatro originales independientes RGBA de 512×512 recomendados, objetivo 128×128 por carta; no hojas de sprites. Nombres `card_c_vida.png`, `card_c_fuego.png`, `card_c_humo.png`, `card_c_resu.png`. Prompt (sustituir el motivo, respectivamente: red healing potion, alchemical fire bomb, smoke bomb, resurrection elixir): “One isolated [motif], gothic dark fantasy pixel art RPG inventory illustration, three-quarter view, warm upper-left lighting, discrete clusters of aged bronze and stained glass, deep violet shadows, readable silhouette, controlled highlights, centered in a square 512×512 transparent RGBA canvas, no frame, letters, text, gradients, antialiasing or background; designed to read at 128×128; match the approved Runas del Abismo rune and pedestal material palette.”
- `reloj`: original independiente `card_reloj.png`, 512×512 RGBA, objetivo 128×128. Prompt: “One isolated ancient funerary hourglass, the handless clock relic of a gothic dark fantasy dungeon, antique bronze, dark iron and dusty glass, three-quarter view, warm upper-left light and restrained violet shadows, deliberate pixel clusters, silhouette readable at 128×128, square transparent RGBA canvas 512×512, no frame, letters, background, smooth gradients or antialiasing; match the approved Runas del Abismo rune artwork.”

No se afirma que el resto del catálogo de reliquias, evoluciones o hechizos tenga ilustraciones de carta propias. Su revisión y producción individual corresponden a las fases posteriores autorizadas. Cualquier adaptación deberá conservar el original, seguir el pipeline, preservar PXO auténtico y exportación comprobada, y regresar a la puerta de aprobación. La galería no modifica guardados, metaprogresión, motor, economía, HUD, mapa, cooperación ni reglas. Se incorpora el estándar aprobado al repositorio, sin activar la galería en producción ni reemplazar pantallas existentes.
