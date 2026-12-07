# ART.MAP.POC.01 · Combate isométrico a pantalla completa (prototipo)

Estado: **prototipo jugable, sin integrar ni publicar.** Está en la rama `feature/art-map-poc-01`, no en `main`, a la
espera de la aprobación del director. ART.MAP.03.4 queda en suspenso; no se ha tocado ni eliminado ningún recurso,
documento ni sistema anterior (biblioteca modular incluida).

## Cómo entrar

Con el juego en marcha (`npm run dev`), abrir la dirección con `?escenario=osario`, por ejemplo
`http://localhost:5173/?escenario=osario`. Entra directamente en el combate: el Bárbaro y el Arquero (controlados por el
mismo jugador) contra un Esqueleto guardián, un Acólito y un Necrófago de las Catacumbas. Es una partida de
**laboratorio local**: nada cuenta para el progreso, la metaprogresión ni la nube. Al terminar aparece «Victoria» o
«Derrota» con «Repetir combate» y «Salir al menú». El acceso no aparece en ningún menú.

## Qué se ha reutilizado y qué se ha reconstruido

| Sistema | Decisión |
| --- | --- |
| Motor, reglas, hechizos, runas, pasivas, turnos, IA, recursos | **Sin cambios.** El escenario se traduce a una sala normal del motor (`RoomDef`): vacíos fuera del pavimento y muros en los obstáculos. |
| Renderizador del combate (`board.ts`) | Reutilizado. La proyección isométrica ya pasaba por `isoPoint`/`isoCell` y una transformación afín: ahora admite una **proyección calibrada por escenario**, que siguen automáticamente resaltados, trayectorias, áreas, efectos, flechas, barras y clics. |
| Suelo, muros y decoración procedurales | Sustituidos en el escenario por la ilustración completa; la cuadrícula no se dibuja. |
| Profundidad | Reutilizado el orden por diagonal (`x + y`) del tablero: las capas de oclusión entran en esa misma pasada en lugar de los muros dibujados. |
| HUD | Reutilizado tal cual, superpuesto: el lienzo pasa a ocupar toda la ventana y los paneles conservan su sitio. |
| Laboratorio | Reutilizado como anfitrión del prototipo (nuevo tipo de escena `stage`). |

## Cambios técnicos

- **Configuración por escenario** (`src/game/stages.ts`): imagen y tamaño, resolución de referencia, calibración de la
  rejilla, polígono del pavimento y corte inferior, obstáculos (con `sight` para movimiento frente a visión), decoración
  pisable, posiciones de héroes y enemigos, capas de oclusión (polígonos de la imagen con su casilla de profundidad o
  «primer plano») y luces. `stageRoom()` genera la sala del motor. Añadir una sala nueva es añadir una entrada.
- **Calibración del Osario.** Las juntas del pavimento siguen rombos de **130 × 59 px** en la imagen de 1672 × 941
  (proporción 2,2:1, más plana que el 2:1 del tablero clásico): vectores `u = (65, 29,5)` y `v = (−65, 29,5)`, vértice de
  referencia `(787, 537,5)`, desplazado media casilla para que la columna y el brasero queden centrados en la suya. La
  rejilla resultante es de 13 × 13 con **107 casillas pisables**. Imagen de comprobación en
  `calibracion/rejilla-transitables-oclusion.png` (verde: pisable; rojo: obstáculo; magenta: pavimento; cian: capas de oclusión).
- **Proyección** (`board.ts`): `isoPoint`, `isoCell` (inversa exacta de la afín) e `isoSize` usan la del escenario
  activo; `ground()` se generaliza a cualquier base afín. El tablero clásico produce exactamente la misma transformación
  que antes (comprobado en captura).
- **Escala de figuras** (`figureScale = 1,45`): la ilustración dibuja la arquitectura más grande que el tablero (una
  puerta mide unos 200 px y una casilla 130). Sólo escala personajes y sus láminas; barras y textos conservan su tamaño.
- **Capas de oclusión** (`src/render/stageArt.ts`): cada silueta se recorta en tiempo de ejecución de la ilustración
  original (mismos píxeles, sin costuras, sin archivos nuevos) y se dibuja en la pasada por profundidad. Columna,
  brasero, sarcófago y arca ocultan a quien está detrás y quedan detrás de quien está delante; el pilar de la derecha y el
  pedestal de velas son primer plano. Si una capa tapa a la unidad que juega, a la señalada o a la que está bajo el
  ratón, se vuelve translúcida (45 %).
- **Pantalla completa** (`src/ui/stageCombat.css`, clase `stagemode`): el lienzo cubre la ventana conservando la
  proporción (como `object-fit: cover`), con `image-rendering: pixelated`; cámara fija (sin zoom ni arrastre); panel del
  laboratorio oculto; el registro empieza cerrado y su botón se aparta del pavimento.
- **Ambiente** (secundario): resplandor de 10 llamas que late, motas que suben junto al fuego y niebla baja muy tenue.
  Con movimiento reducido, la luz queda fija y sin motas. Los degradados se preparan una sola vez.
- **Final del combate**: ventana «Victoria»/«Derrota» con componentes C01/C02/C05.

## Archivos

Nuevos: `src/game/stages.ts`, `src/render/stageArt.ts`, `src/ui/stageCombat.css`, `public/stages/osario/osario.png`
(copia exacta de la imagen entregada, sin modificar), `tools/arte/validar-art-map-poc-01.cjs` y esta carpeta.
Modificados: `src/render/board.ts`, `src/core/state.ts` (campo opcional `CombatState.stage`, que sólo lee el
renderizador), `src/game/run.ts` (escena de laboratorio `stage`), `src/ui/combat.ts`, `src/ui/app.ts`.

## Validación (pruebas reales en el juego)

`tools/arte/validar-art-map-poc-01.cjs`, con clics reales del ratón. Resultados en `validacion.json`, capturas en `capturas/`.

| # | Comprobación | 1920 × 1080 | 1280 × 720 |
| --- | --- | --- | --- |
| 1 | Escenario a pantalla completa, sin márgenes ni deformación | lienzo 0–1920 × 0–1080, proporción idéntica a la imagen | 0–1280 × 0–720 |
| 2 | HUD superpuesto | sí (`01-inicio`) | sí |
| 3 | Personajes apoyados en el pavimento | sí | sí |
| 4 | Clic/ratón ↔ casilla | 115 de 115 casillas visibles | 115 de 115 |
| 5–7 | Rodeo de la columna y del sarcófago; bloqueo | rodeo en 6 y 9 pasos; columna y sarcófago bloquean | igual |
| 8 | Línea de visión | la columna la corta; al lado queda libre | igual |
| 9 | Oclusión delante/detrás | `06-oclusion`, `06-oclusion-detalle` | igual |
| 10 | Hechizo (Flecha perforante) | PA 6 → 4, Necrófago 32 → 13 PV | igual |
| — | Movimiento | PM 3 → 1, dos casillas | igual |
| 11 | Turnos enemigos (IA) | sí | sí |
| 12 | Final del combate | Victoria en la ronda 2 | igual |
| 15 | Errores de página | ninguno | ninguno |

Grabación: `capturas/combate-1920.mp4` (80 s, a media resolución): barrido de casillas, movimiento, hechizo, oclusión y
combate completo. Compilación (`npm run build`): limpia. Pruebas focalizadas del laboratorio y las salas creadas
(51): sin fallos nuevos (los 2 que fallan ya fallaban en `main`). El tablero clásico se ve igual que antes
(`capturas/regresion-tablero-clasico-1920.png`).

**Rendimiento.** En este entorno (Chrome sin GPU, todo por software) el escenario va a 11–14 fotogramas por segundo a
1920 × 1080 y a 28–31 a 1280 × 720, frente a 37 y 41 del tablero clásico. El dibujo del tablero no es el cuello de botella:
con el mismo lienzo mostrado más pequeño sube a 36 FPS. El coste es componer por software un lienzo escalado a toda la
ventana; en un navegador con GPU ese escalado lo hace la tarjeta. **Hay que medirlo en un equipo real antes de aprobarlo.**

## Problemas encontrados y limitaciones

- **Sin obstáculos «sólo de movimiento».** El motor sólo tiene obstáculos completos (movimiento y visión) y abismos
  (letales al empujar). El sarcófago es bajo y quizá no debería tapar la visión, pero no se ha añadido ninguna regla: la
  configuración lo marca con `sight: false` y se trata como obstáculo completo.
- **El brasero no se rompe.** Se configura como obstáculo fijo y no como brasero del motor, porque su imagen forma parte
  de la ilustración y no podría desaparecer.
- **Casillas bajo el HUD.** El HUD inferior ocupa el 16 % de la altura a 1920 y el 26 % a 1280; para que todas las
  casillas jugables sean visibles en ambas, el pavimento delantero (bajo el HUD) no es pisable. Un HUD más compacto en
  este modo recuperaría esas filas.
- **Calibración manual y aproximada.** La ilustración no es exactamente 2:1 ni perfectamente regular; las juntas y las
  bases de la columna, el brasero y el sarcófago encajan con un error de unos 10–20 px. Las siluetas de oclusión son
  polígonos trazados a mano: las patas del brasero se simplifican en un poste central.
- **Orden de profundidad por casilla de anclaje.** Para objetos de varias casillas (sarcófago) se usa la más adelantada;
  funciona en esta sala, pero un objeto muy largo podría necesitar dividirse.
- Partes del pavimento quedan tapadas por el pilar derecho y el pedestal izquierdo (primer plano); las unidades en esos
  bordes se ven parcialmente, como corresponde a la ilustración.
- Partida de un solo jugador que lleva a los dos héroes; no se ha probado en cooperativo.
- No se ha abierto la imagen en Pixelorama ni se ha retocado: se usa la entrega tal cual.

## Viabilidad para futuras salas

Técnicamente viable y barato de repetir: el motor y el renderizador no cambian por sala. Cada sala nueva necesita su
ilustración, una calibración de la rejilla (unos minutos con la herramienta de superposición), el polígono del
pavimento, la lista de obstáculos, las siluetas de oclusión y las luces, todo en datos. Lo que más trabajo y criterio
artístico exige es el **trazado de las siluetas de oclusión**: convendría que cada ilustración llegase con sus capas de
primer plano por separado (o con máscaras) para evitar el trazado manual. Para que las salas sean intercambiables,
también conviene pedir las ilustraciones con la misma proyección (rombo de casilla fijo, p. ej. 2:1) y un margen inferior
libre para el HUD.
