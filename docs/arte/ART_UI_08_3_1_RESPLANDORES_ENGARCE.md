# ART.UI.08.3.1 · Resplandores y simplificación del engarce

**Estado:** aprobado explícitamente por el director el 03/12/2026 («esta aprobado lo puedes implementar») sobre el commit `3a10f78` y las evidencias de ambas resoluciones. Se autoriza la integración y publicación en main. Se conserva el commit `4cd44ce` y la composición de ART.UI.08.3 aprobada por el director; se descarta la imagen de ejemplo posterior conforme a su instrucción. No se inicia ART.UI.08.4 ni se crea rama nueva.

## A · Iluminación

Se conserva el marco y el número de partículas de cada rareza. La iluminación se dibuja mediante tres bandas escalonadas de color bajo el PNG original, con pulsación de opacidad gradual; no se añade ninguna ilustración, PNG o PXO ni se aplica suavizado, desenfoque o gradiente. Los destellos de los ornamentos y la revelación previa permanecen.

| Rareza | Iluminación ambiental | Ciclo | Partículas |
|---|---|---:|---:|
| Común | Sin cambios | — | 0 |
| Rara | Violeta detrás de la ilustración, marco turquesa | 3,4 s | 9 |
| Legendaria | Ámbar y oro intenso en gran parte del fondo | 2,8 s | 18 |

El mismo observador pausa las bandas y partículas fuera de pantalla o en pestaña oculta; no se añade reloj de JavaScript. Movimiento reducido conserva luz estática, sin pulsación ni revelación.

## B · Flujo real

Se eliminó la comparación de hechizos grandes. La composición de las cartas sigue utilizando los gráficos, cifras, nombres, ranuras y botones maestros aprobados. Se distingue cada destino mediante los mismos identificadores del catálogo y compatibilidad real.

| Estado | Botón de carta | Resultado |
|---|---|---|
| Un destino válido con ranura libre | Engarzar runa | Envía directamente `rune/apply` con `replace:false`, sin menú |
| Un destino válido con ranura ocupada | Sustituir runa | Confirma únicamente runa anterior, nueva, efecto y pérdida |
| Varios destinos válidos | Elegir hechizo | Selector compacto con iconos y estado, engarce libre inmediato; confirma sólo sustitución |
| Ningún destino válido | Bloqueada | Sin acción de engarce, mantiene descarte cuando está permitido |

La carta de destino único identifica el hechizo, ranura y, si está ocupada, la runa existente. Cancelar devuelve el foco a su carta y no consume nada, ni repite la entrada. No se ofrece rechazo de runa inicial, igual que antes. Se usan `runeProblem`, `placeProblem` y la clave `offerKey2` actuales; cada clic se revalida contra el estado de la expedición y, en una sustitución, contra el ID de la runa que se vio en la confirmación. El anfitrión mantiene en exclusiva la aplicación de efectos y la sincronización. No se modifican el catálogo, motor, estadísticas, pesos, guardados, progresión, precios ni cooperativo.

## C · Recursos y archivos

Se verificaron los maestros de ART.UI.02.1 (55 piezas y 38 PXO); se usaron las capturas aprobadas de ART.UI.08.3 como referencia, sin modificar imágenes. Cambios circunscritos a:

- `src/ui/rarityFx.ts` y `rarityFx.css`: luz ambiental.
- `src/ui/runeMasterCard.ts` y `runeMasterCard.css`: destino, ocupación y acción contextual.
- `src/ui/runes2.ts`, `runeRewardArt.css` y `app.ts`: selector/confirmación compactos y envío de la acción existente.
- `tools/arte/captura-art-ui-08-3-1.cjs`: comprobación y evidencia aisladas; no modifica el historial de capturas ni scripts de 08.3.

## D · Evidencias reales

La galería interactiva anterior usa ahora los resplandores revisados: `http://127.0.0.1:5183/art-ui-08-3.html`. La oferta real de comparación se genera con `makeOffer2` en la sesión desechable y no fuerza rarezas en la partida publicada. El escenario bloqueado reproduce una oferta obsoleta por ranura ya engarzada mediante el resolvedor existente.

| Vista | 1280×720 | 1920×1080 |
|---|---|---|
| Resplandores y botones directos | [PNG](../evidencia/ART.UI.08.3.1/juego-resplandores-1280.png) | [PNG](../evidencia/ART.UI.08.3.1/juego-resplandores-1920.png) |
| Primera runa (sin rechazo) | [PNG](../evidencia/ART.UI.08.3.1/juego-inicial-directo-1280.png) | [PNG](../evidencia/ART.UI.08.3.1/juego-inicial-directo-1920.png) |
| Confirmación compacta | [PNG](../evidencia/ART.UI.08.3.1/juego-sustitucion-1280.png) | [PNG](../evidencia/ART.UI.08.3.1/juego-sustitucion-1920.png) |
| Selector de destinos | [PNG](../evidencia/ART.UI.08.3.1/juego-elegir-hechizo-1280.png) | [PNG](../evidencia/ART.UI.08.3.1/juego-elegir-hechizo-1920.png) |
| Sustitución tras elegir destino | [PNG](../evidencia/ART.UI.08.3.1/juego-sustitucion-multiple-1280.png) | [PNG](../evidencia/ART.UI.08.3.1/juego-sustitucion-multiple-1920.png) |
| Runa bloqueada | [PNG](../evidencia/ART.UI.08.3.1/juego-sin-destino-1280.png) | [PNG](../evidencia/ART.UI.08.3.1/juego-sin-destino-1920.png) |
| Movimiento reducido | [PNG](../evidencia/ART.UI.08.3.1/juego-movimiento-reducido-1280.png) | [PNG](../evidencia/ART.UI.08.3.1/juego-movimiento-reducido-1920.png) |

[Grabación de la sesión a 1280×720](../evidencia/ART.UI.08.3.1/resplandores-y-engarce.webm). Incluye los ciclos de iluminación, engarce libre, confirmación y cancelación, selector, bloqueo y descarte.

Validación: Chromium con las dos resoluciones, engarce directo sin selector, sustitución y cancelación (estado idéntico), selector múltiple con destino libre y ocupado, bloqueo y rechazo conservado, partículas/ciclos y movimiento reducido. Siete pruebas focalizadas existentes verificaron ofertas, compatibilidad, sustitución, rechazo, persistencia y cooperativo; build correcto con el aviso habitual de tamaño. No se ejecutó la suite completa.

- Cooperativo real local: dos pestañas Chromium compartiendo el transporte BroadcastChannel, invitado y anfitrión eligen cada uno su propia runa; el anfitrión valida y sincroniza ambas decisiones. Reenviar la acción obsoleta no duplica el efecto. [Captura del invitado a 1280×720](../evidencia/ART.UI.08.3.1/juego-cooperativo-invitado-1280.png).
- Medición orientativa de la galería de las tres rarezas: 122 fotogramas/2017 ms (~60 fps) en ambas resoluciones, 27 partículas totales y 39 animaciones activas (dos adicionales de luz ambiental). Con movimiento reducido, 121/2000 ms y cero animaciones. No se mide el combate ni se añade ninguna animación al tablero.
