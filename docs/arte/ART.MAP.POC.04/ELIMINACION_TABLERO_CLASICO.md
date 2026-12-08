# ART.MAP.POC.04 — Retirada del tablero clásico

> **Nota MNT.01 (2026-12-08):** los packs externos «Stone Crypt», «Pixel Worlds» y «Forest» (`public/iso/crypt`, `public/iso/props`, `public/iso/forest`) citados en este documento histórico se han retirado del repositorio. Ver `docs/MNT_01/01_RECURSOS_EXTERNOS.md`.

El tablero clásico (rectángulo generado con losetas, muros, braseros y decoración por bioma, vista plana o isométrica)
ya no existe en el juego. Desde esta fase el único tablero de combate es el escenario ilustrado. No queda ninguna ruta
de ejecución que lo dibuje. Se conservan el motor de combate y todo lo que comparten los dos sistemas.

## 1. Qué se ha eliminado

### Rutas de ejecución y respaldos

| Antes | Ahora |
| --- | --- |
| `buildFight` sólo usaba un escenario con la marca de prueba `run.stages` (`?escenarios`); sin ella, terreno generado por bioma (`genTerrain`) y, a veces, un pasillo estrecho. | Siempre un escenario (`stagesForFight`). |
| Si el reparto no cabía en la sala tras 12 intentos, se volvía al tablero generado. | Se prueba en la siguiente sala de la lista (`stageCandidates`). Ninguna lista termina en un tablero generado. |
| Salas creadas, emboscadas, acontecimientos, arena y reto diario conservaban su tablero propio. | Todos en escenario (ver `ASIGNACION_ESCENARIOS.md`). |
| Laboratorio: muñeco en un rectángulo de 14 × 8 con tres columnas; las salas creadas, con su forma. | El muñeco, en El Osario; las salas creadas, trasladadas a un escenario. |
| Arena: rectángulo de 14 × 8 con obstáculos en espejo. | Un escenario: un bando sale de las casillas de inicio y el otro de las más alejadas. |
| `Board.useStage` dejaba el lienzo en la proyección isométrica o plana generada si el combate no tenía escenario. | Sin escenario no se dibuja nada. Los combates guardados sin escenario se migran al cargar (`run.stageMigration`). |

### Selectores y ajustes que permitían recuperarlo

- La tecla **I** y el ajuste «Vista isométrica» (`isoview`) del popover de Ajustes y de la barra antigua (`panels.ts`).
- `Board.setIso` y la preferencia `runas.iso` del navegador. La clave antigua queda en el almacenamiento local de
  quien la tuviera, sin efecto. No se borra nada del almacenamiento.
- La cámara del tablero clásico: zoom con la rueda, botones −/100 %/+ (`.czoom`) y desplazamiento con el botón central.
  El escenario tiene la cámara fija desde POC.01.
- El parámetro `?escenarios`: ya no hace falta. El campo `run.stages` se conserva sólo como marca histórica, para que
  las partidas guardadas con él carguen igual.
- La clase `stagemode` del combate ya no depende del combate: siempre está puesta.

### Código exclusivo del renderizador anterior

`src/render/board.ts` pasa de 3311 a 2737 líneas. Se ha retirado:

- la proyección isométrica generada (`ISO_SIDE`, `ISO_PAD`, `ISO_BOTTOM`) y la vista plana (`PAD`, todas las ramas
  `!this.iso`). `isoPoint`, `isoCell` e `isoSize` sólo usan la proyección calibrada del escenario.
  `setStageProjection(def)` la fija para el tablero y para las pruebas;
- las losetas y el pilar de la Zona 1 (`Z1`, `tiles/z1_*.png`);
- el pack «Stone Crypt» (`CRYPT`, `cryptReady`), los objetos por zona (`ZONE_PROPS`, `LIT_PROPS`), los biomas de bosque
  y ceniza (`FOREST`, `BIOMES`, `biomeOf`) y el tono por zona (`ZONE_TINT`);
- la sala generada por semilla (`RoomLook`, `buildRoom`, `roomFor`, `roomSeed`);
- el dibujo de suelo, muros, puertas, antorchas, bordes de bosque y obstáculos generados (`drawWall`, `drawCryptFloor`,
  `drawCryptWalls`, `drawForestFloor`, `drawForestEdge`, `drawForestObstacle`, `drawCryptObstacle`, `drawBrazier`,
  `drawIsoGround`, `drawTorchLight`, `drawFlame`, `drawEmbers`, `drawFireflies`, `maskCanvas`, `pivot`);
- la luz de esquinas y la viñeta del tablero generado.

Otros cambios:

- `src/game/terrain.ts` (generador de biomas y pasillos) se ha eliminado. Su tirada de pasillo se conserva en
  `buildFight` para no cambiar el orden de las tiradas de la expedición.
- Se han retirado `startCells` (casillas de inicio al azar del tablero generado) y la constante `TW × TH` del laboratorio.
- Se han eliminado las reglas CSS del tablero clásico: sombra `drop-shadow` del lienzo, tamaño entre franjas, `.czoom` y
  `.panning`.

### Dependencias obsoletas

No había paquetes npm exclusivos del tablero clásico: `package.json` no cambia. Las dependencias internas
retiradas son los imports de `terrain.ts`, `ZONES` en el tablero y `Board` en el editor de salas.

## 2. Qué se conserva

- **Motor de combate** (`engine.ts`, `grid.ts`, `ai.ts`…): sin cambios. Braseros, abismos, raíces, fuego, charcos y
  trampas siguen existiendo como reglas.
- **Dibujo compartido** en el escenario: el fuego y las raíces que crean los encuentros y los hechizos, charcos, púas,
  cepos, marcas (glifos, nodos, sombras, esferas…), unidades, efectos, barras y textos.
- La **valla del Arquitecto** («Cercado de púas») es el único obstáculo que se crea en combate. En el escenario no se
  dibujaba (fallo de POC.01 a POC.03). Ahora se dibuja de pie, ordenada por profundidad con las capas de oclusión.
- **Biblioteca artística**: no se ha borrado ningún recurso. `public/tiles/`, `public/iso/crypt`, `iso/forest`,
  `iso/ash` e `iso/props`, y los proyectos `.pxo` de Pixelorama siguen en el repositorio, aunque el juego ya no los
  carga.

## 3. Editor de salas

El editor no es un combate, pero dibujaba la sala con el tablero clásico. Ahora usa un **plano esquemático** propio
(`src/ui/roomPlan.ts`): casillas, terreno con su icono, inicios numerados, enemigos con su miniatura y marcas de
oleada, objetivo y jugadores mínimos.

El plano lleva un aviso: al probar la sala y en las expediciones, se juega sobre un escenario ilustrado. La forma, los
muros y los calderos son los del escenario. Enemigos, oleadas, trampas, charcos y raíces se trasladan en proporción
(`stagedRoom`).

Se ha quitado el botón «🔷 Vista». **Decisión pendiente de dirección:** si las salas creadas deben poder elegir sala
ilustrada o conservar su forma (ver `INFORME.md`).

## 4. Comprobación de que no queda ninguna ruta

1. **Código.** No queda en `src/` ninguna referencia a los recursos ni a las funciones retiradas. `tsc` compila sin
   ellas.
2. **Todos los `createCombat` que crean el combate de una partida** pasan un `stage`:
   - `buildFight` (normales, élites, jefes, emboscadas, acontecimientos, salas creadas y reto diario);
   - laboratorio (muñeco, sala creada, sala ilustrada y combate real);
   - arena.

   Los demás `createCombat` son sondas de alcance internas o el plano del editor, que ya no crea combates.
3. **Partidas guardadas.** `migrateRun` (al cargar y en `Session.resume`) aplica `stageMigration`, que pasa a un
   escenario cualquier combate sin él.
4. **Renderizador.** Sin escenario, `Board.draw` no dibuja nada y `Board.cell` no devuelve casillas. No hay rama
   alternativa.
5. **Pruebas.**
   - `tests/escenarios.test.ts` recorre 256 combates de las cuatro zonas: grupos de 1 a 4, normal, élite, jefe y
     emboscada. También prueba el reto diario, la arena, todas las salas creadas del juego y la migración.
   - `tests/zona1_escenarios.test.ts` recorre expediciones enteras.

   En todos ellos el combate tiene escenario.
6. **Navegador.** Todos los modos validados muestran `#app.stagemode` y una de las cinco salas (`VALIDACION.md`).
