# VS.MAP.02.03 + ART.EVT.01 — Motor narrativo y EVC.001

Base: VS.MAP.02.01, VS.MAP.02.02 y ART.EVT.02.01, integradas en `aefe990`. La fuente olvidada es el único acontecimiento del catálogo narrativo nuevo.

## Arquitectura

Se extiende el motor existente de `events2.ts`; no se introduce un segundo motor de acontecimientos. El catálogo `narrativeEvents.ts` usa las definiciones Event2 existentes e incorpora ID, zona, rareza, modalidad, título, texto introductorio, ID de escena, requisitos de disponibilidad y decisiones. Cada decisión conserva su continuación y efectos; permite variantes ponderadas con ID, texto, efectos y señal visual opcional. Los requisitos se vuelven a comprobar en el anfitrión.

La selección se conecta a `mapUnknownEvents`: una sala desconocida ya resuelta como acontecimiento y con rareza común en Catacumbas puede seleccionar EVC.001 si todavía no se ha visto en la expedición. Se respeta la prioridad de las continuaciones y llaves existentes. No se repite el piloto, no se fuerza el tipo de sala ni se cambia la rareza. Si no hay candidato nuevo compatible (incluidas las raras, legendarias y los comunes cuando el piloto se ha visto), se conserva el catálogo y presentación históricos. No se inventan entradas provisionales. Las probabilidades del mapa y de rareza permanecen intactas.

La modalidad individual nueva tiene el siguiente flujo: presentación → selección local sin cambios de partida → confirmación autoritativa → resultado narrativo personal y consecuencias calculadas a partir de las diferencias realmente aplicadas → confirmación de Continuar → mapa al completar todos los participantes. Un participante desconectado no se descarta para saltar su continuación. La modalidad colectiva conserva el motor y las reglas de votación previas; su interfaz narrativa se conectará cuando existan sus entradas aprobadas.

La selección de acontecimiento se guarda por nodo junto a los metadatos de VS.MAP.02.02. La instancia activa conserva decisión, continuación, resultado ponderado si lo hay, recibo con ID de instancia y propietario, consecuencias y marca de continuación. Se guarda inmediatamente antes de difundir las decisiones usando el mecanismo existente de Session. Al salir, el estado de resolución se conserva en `mapUnknownEvents[id].resolution` y la marca de recompensa en `mapRewards`. Un reenvío, doble clic o restauración no puede volver a pagar el recibo. Los guardados anteriores no se convierten ni se regeneran.

## Piloto funcional

| Decisión | Efecto tras confirmar |
|---|---|
| Beber de la fuente | 15 % de vida máxima, redondeo de curación existente, limitado por vida máxima. Se conserva el modificador de curación de las reliquias vigentes. |
| Extraer los minerales | +2 escofinas exclusivamente al héroe que lo eligió. |
| Abandonar la fuente | Sin cambios. |

Se utilizan los tres textos de continuación y la introducción proporcionados por dirección. Antes de confirmar sólo se muestran el título, la escena, el texto narrativo, las etiquetas de las opciones, el HUD personal y el control de confirmación. El estado deshabilitado no revela el requisito, el coste, la probabilidad ni la rareza; no tiene tooltip. Tras confirmar se muestra el resultado y la diferencia realmente aplicada, no una recompensa teórica (por ejemplo, +1 de vida cuando sólo falta un punto).

## Arte y presentación

La escena original de 640×360 se renderiza mediante el mismo `createEventScene` y los mismos parámetros aprobados: antorchas, velas, chorros, ondas/salpicaduras, runas, minerales, polvo y niebla. Se extrajo la configuración de la galería a un registro reutilizable compartido; no se modificaron los PNG, PXO, manifiesto ni parámetros del piloto.

Canvas a 2×/3×, sin suavizado; protagonista a la izquierda; contenido a la derecha con oscurecimiento localizado, texto y controles de las bibliotecas UI.02/UI.02.1. HUD superior discreto. No se usa un modal ni barras de desplazamiento. Se mantiene la misma instancia de Canvas durante selección, confirmación y lectura; se cancela el ciclo de renderizado y sus listeners al salir. Se conserva la pausa y preferencia de movimiento reducido del renderizador aprobado. Se ofrece un punto de conexión `event-scene-cue` por recibo para futuras animaciones puntuales, sin añadir efectos al piloto.

## Evidencias reales

Capturas del juego con un escenario local focalizado: se creó un RunState válido, se entró mediante Session en una desconocida con la tirada apropiada y se ejecutaron los botones reales de la interfaz. El caso restaurado se obtuvo desde el menú normal del juego, tras salir de la página de prueba con la decisión guardada.

| Estado | 1280×720 | 1920×1080 |
|---|---|---|
| Entrada | [Captura](evidencia/VS_MAP_02_03/entrada-1280.jpg) | [Captura](evidencia/VS_MAP_02_03/entrada-1920.jpg) |
| Selección sin revelar | [Captura](evidencia/VS_MAP_02_03/seleccion-1280.jpg) | — |
| Beber / minerales | [Beber](evidencia/VS_MAP_02_03/beber-1280.jpg) | [Minerales](evidencia/VS_MAP_02_03/minerales-1920.jpg) |
| Abandonar y reanudar | [Resultado](evidencia/VS_MAP_02_03/abandonar-1280.jpg), [Restaurado](evidencia/VS_MAP_02_03/restaurada-1280.jpg) | — |
| Cinco opciones (sólo prueba de capacidad, no catálogo) | [Captura](evidencia/VS_MAP_02_03/cinco-1280.jpg) | [Captura](evidencia/VS_MAP_02_03/cinco-1920.jpg) |

Se probaron también dos opciones en ambas resoluciones, la navegación con teclado (Enter selecciona y desplaza el foco a Confirmar), los estados ocultos, el botón de Continuar, la ausencia de desplazamiento de documento y panel y la retirada del canvas del DOM. El caso de cinco utiliza dos etiquetas de prueba temporales, una deshabilitada sin texto mecánico; no son acontecimientos ni decisiones de producción.

Medición local del intervalo entre frames rAF durante la escena activa: p95 11,20 ms en la revisión a 1280×720 y 16,80 ms a 1920×1080; la medida depende del navegador/dispositivo, no es una garantía de FPS en producción. La prueba de ciclo de vida verifica un único rAF en ejecución y su cancelación al disponer la escena, así como la retirada de listeners de visibilidad y movimiento reducido.

## Comprobaciones

- 15 pruebas nuevas superadas: 13 de narrativa/catalogación, una de recursos gráficos y una de Session/cooperativo. Incluye las tres decisiones para las ocho clases (24 combinaciones), curación limitada, escofinas, resultados aleatorios, requisitos ocultos, persistencia, duplicados, decisiones diferentes, participantes ausentes y reconexión host/cliente con transporte en memoria.
- Batería ampliada de 20 archivos: 388/398 superadas. Los mismos diez fallos históricos reproducidos y documentados en [VS.MAP.02.02](VS_MAP_02_02.md), sin nuevas regresiones en la muestra; no se modifican las aserciones antiguas.
- De nuevo 4.000 mapas/431.856 rutas válidas, 20.000 resoluciones de desconocidas y 10.000 tiradas de rareza con idénticos conteos a la fase anterior.
- `npm run build` correcto, incluyendo la galería ART.EVT.02.01 y el juego. Advertencia habitual de tamaño de paquete, sin errores.

## Archivos propios de la fase

- `src/content/narrativeEvents.ts`, `src/content/eventPilots.ts`: catálogo y contrato de resultados.
- `src/game/events2.ts`, `src/game/run.ts`, `src/game/session.ts`: resolución, persistencia, selección y sincronización.
- `src/render/eventScenes.ts`, `src/gallery/eventScenePilot.ts`: configuración de escenario común.
- `src/ui/narrativeEvent.ts`, `src/ui/narrativeEvent.css`, `src/ui/screens.ts`, `src/ui/app.ts`: presentación y ciclo de vida.
- `tests/narrativeEvents.test.ts`, `tests/eventScene.test.ts`, `tests/events2.test.ts`: pruebas.
- `docs/evidencia/VS_MAP_02_03/`: capturas.

No se introducen los otros 49 acontecimientos ni nuevos recursos gráficos. No se modifican reglas de votación colectiva, héroes, equipo, reliquias, economía, generador, servicios ni archivos de Pixelorama. Pendientes: integración del resto del catálogo y sus escenas, incluidas las variaciones colectivas; la validación cooperativa se realizó localmente con el protocolo de Session, no contra una sala Supabase de producción.
