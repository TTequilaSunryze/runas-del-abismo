# ART.UI.06 · Mapa de expedición

## Recuperación y alcance

El 2 de diciembre de 2026 se inspeccionaron `git status`, ramas locales y remotas, `git worktree list`, historial, documentos y recursos. El árbol estaba limpio; `main` y `origin/main` coincidían en `15408bd`, ART.UI.05 aprobada. No existían `feature/art-ui-06`, documentos ni capturas de la fase. Había un servidor Vite previo en el puerto 5173, que se dejó intacto. Se creó `feature/art-ui-06` desde `main` actualizado, sin descartar ni sobrescribir trabajo anterior.

Se rediseñaron el mapa de selección y el mapa de consulta común. La interfaz dibuja todos los nodos y conexiones desde el inicio, directamente de `RunState.map` y `RunState.links`. `availableNodes`, `trail`, `phase`, `mapVotes` y `secretOpen` siguen siendo las fuentes de verdad de acceso, recorrido, sala actual, voto y sello. Se conserva el manejador `node` que delega en la sesión. Las habitaciones no alcanzables se pueden consultar, no elegir. Se muestran las elecciones pendientes y los votos existentes sin duplicar decisiones del motor.

No se han modificado generación, RNG, orden de salas, progresión, votos, sincronización, validación de anfitrión, guardados, metaprogresión ni servicios. El contenido concreto de «Evento desconocido» solo se consulta cuando ya se ha resuelto y el estado contiene el evento actual. Los eventos anteriores siguen mostrando su tipo: el guardado no contiene un vínculo histórico preciso entre evento individual y nodo, por lo que no se inventa ni se añade ninguna estructura persistente.

## Arte y recursos

- **Reutilizados:** biblioteca ART.UI.02.1 aprobada (marco gótico y secundario, obsidiana, placas cuadradas con sus distintos estados, tipografía local Pixelify Sans). Iconos de los 13 tipos de sala de `NODE_ART`, ya existentes, incluidos los históricos.
- **Adaptados:** mapa de izquierda a derecha por capas numeradas, tarjetas de hierro con texto de estado, voto personal con placa seleccionada y ficha por jugador, conexiones trazadas sin brillo ni desenfoque. Las texturas y decoraciones de cada zona proceden de los escenarios existentes: losas, huesos y ruinas de Catacumbas, suelo y árboles del Bosque, ceniza y herrería de Ruinas de Ceniza, obsidiana y símbolos del Abismo. Sin cambiar las escenas de las demás pantallas.
- **Nuevos:** cero PNG ni PXO de producción. No se hallaron carencias de arte que justificaran piezas nuevas. Los másteres reutilizados mantienen sus fuentes editables de Pixelorama en la biblioteca aprobada. [Manifiesto de integración](ART.UI.06/manifiesto.json) · [Biblioteca aprobada](ART.UI.02.1/manifiesto.json).

Los estados visibles son **Acceso**, **Visitado**, **Sin paso**, **Votado**, **Actual** y **Sellado**. El camino recorrido es verde continuo, el acceso inmediato dorado discontinuo, el futuro neutro continuo y el pasaje sellado discontinuo. Los textos y las placas diferencian estados sin depender únicamente del color. Los nodos son controles de teclado con un nombre accesible y tooltip de consulta; solo los disponibles para elegir tienen la acción de la sesión.

## Capturas reales de Chromium

| Estado | 1280 × 720 | 1920 × 1080 |
| --- | --- | --- |
| Inicio de expedición | [PNG](../evidencia/ART.UI.06/inicio-1280.png) | [PNG](../evidencia/ART.UI.06/inicio-1920.png) |
| Sala intermedia | [PNG](../evidencia/ART.UI.06/intermedio-1280.png) | [PNG](../evidencia/ART.UI.06/intermedio-1920.png) |
| Bifurcación y voto seleccionado | [PNG](../evidencia/ART.UI.06/ramas-1280.png) | [PNG](../evidencia/ART.UI.06/ramas-1920.png) |
| Acceso al jefe | [PNG](../evidencia/ART.UI.06/jefe-1280.png) | [PNG](../evidencia/ART.UI.06/jefe-1920.png) |
| Consulta durante evento, sala actual | [PNG](../evidencia/ART.UI.06/evento-1280.png) | [PNG](../evidencia/ART.UI.06/evento-1920.png) |
| Bosque Corrompido | [PNG](../evidencia/ART.UI.06/zona2-1280.png) | [PNG](../evidencia/ART.UI.06/zona2-1920.png) |
| Ruinas de Ceniza | [PNG](../evidencia/ART.UI.06/zona3-1280.png) | [PNG](../evidencia/ART.UI.06/zona3-1920.png) |
| El Abismo | [PNG](../evidencia/ART.UI.06/zona4-1280.png) | [PNG](../evidencia/ART.UI.06/zona4-1920.png) |
| Compatibilidad visual, 15 salas y todos los tipos de sala | [PNG](../evidencia/ART.UI.06/historico-1280.png) | [PNG](../evidencia/ART.UI.06/historico-1920.png) |

## Validación y límites

- 18 capturas de la aplicación real con Playwright/Chromium a escala 1, usando perfiles locales desechables. El estado inicial se genera mediante `newRun` y la selección inicial de runas mediante `metaAction`. Los estados intermedios se preparan sobre caminos reales del grafo generado, sin recorrer todos los combates; el evento actual se abre con `chooseNode` y el voto mostrado con `metaAction`. Se generan los nuevos mapas de las zonas con `advanceZone` y se dejan fuera del montaje las recompensas de transición. El ejemplo histórico es un perfil de 15 salas generado con `makeActMap` y `addRoutes`, adaptado como fixture de solo visualización para incluir los seis tipos históricos; no representa un guardado de un usuario ni una expedición nueva.
- A ambas resoluciones: se contaron los nodos, conexiones, tipos de leyenda y acciones disponibles contra el estado real, se comprobó la decodificación de todos los iconos y que el mapa completo cabe dentro de la pantalla sin solapamientos, incluyendo el ejemplo de 15 salas. Se comprobó que la sala actual en el evento contiene su nombre revelado y que el voto queda seleccionado. Con teclado se verificó que un nodo sin acceso no modifica el estado y que Enter en un nodo disponible entra en combate mediante la sesión local. [Guion reproducible](../../tools/arte/captura-art-ui-06.cjs).
- `npm run build`: correcto (aviso habitual de tamaño de Vite). `tests/map.test.ts`: 6/6. `tests/runas2.test.ts`: 21/21, incluidas las pruebas cooperativas sobre transporte en memoria. No se ejecutó la suite completa.
- La composición de pantallas de evento, combate, recompensas o panel lateral fuera del mapa no forma parte de esta fase. No se validó Realtime remoto en esta fase: el flujo de sesión y el motor permanecen intactos. Móvil fuera de alcance. La aprobación visual corresponde al usuario; ART.UI.07 no se inicia hasta recibirla.
