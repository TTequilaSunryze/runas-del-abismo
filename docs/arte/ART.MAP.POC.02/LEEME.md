# ART.MAP.POC.02 — Consolidación técnica del sistema de escenarios

**Estado:** terminada y validada en la rama `feature/art-map-poc-01`. **Pendiente de aprobación del director.**
No se ha tocado `main` ni producción. ART.MAP.03.4 sigue suspendida y la biblioteca modular anterior está intacta.
El prototipo sigue siendo el Osario (`?escenario=osario`, partida de laboratorio que no cuenta para el progreso).

| Cómo verlo | URL |
| --- | --- |
| Combate en el escenario | `/?escenario=osario` |
| Con el medidor de FPS | `/?escenario=osario&fps` |
| Con el modo de diagnóstico | `/?escenario=osario&diagnostico` (o **F3** durante el combate) |

## 1. Rendimiento

### Causa exacta de la caída

El lienzo del escenario heredaba una regla del tablero clásico:
`.combatmode canvas#cv { filter: drop-shadow(0 18px 30px rgba(0,0,0,.55)) }` (`src/ui/style.css`).
En el tablero clásico la sombra rodea una sala pequeña. A pantalla completa, el navegador tiene que desenfocar
**todo el lienzo (1672 × 941 escalado a 1920 × 1080) en cada fotograma** para calcular una sombra que ni siquiera se ve.

Para aislarla, se paró el dibujo del lienzo por completo. Con la sombra activa, la página siguió a 12 FPS sin dibujar nada.
Al quitar solo la sombra, subió a 58–60 FPS. El dibujo en JavaScript cuesta entre 1,1 y 2,7 ms por fotograma. Fondo,
capas, resplandores, motas y niebla apenas cuentan: desactivarlos uno a uno solo llevó la página de 13 a 15 FPS.

| Prueba a 1920 × 1080 (POC.01) | FPS |
| --- | --- |
| Dibujo del lienzo detenido | 12 |
| + lienzo oculto | 58 |
| + sin `drop-shadow` en el lienzo | 58 |
| Sin `drop-shadow` y dibujando cada fotograma | 60 |
| Con la sombra, desactivando fondo, capas, resplandores, motas y niebla | 13 → 15 |

### Cambios

- `stageCombat.css`: el lienzo del escenario lleva `filter: none` y no tiene transición. El tablero clásico **no cambia**:
  conserva su sombra, como se comprueba en la validación.
- La viñeta radial a pantalla completa ya no se dibuja en los escenarios. Era un relleno del tamaño del lienzo en
  cada fotograma y oscurecía la ilustración, que ya trae su propia luz.
- Medidor de FPS y tiempo de fotograma (`src/render/stageDiag.ts`). Muestra FPS, tiempo medio, percentil 95, máximo,
  coste del dibujo en JavaScript, tamaño interno y en pantalla del lienzo, y el adaptador gráfico, que indica si
  el navegador usa la GPU o dibuja por software. Solo mide cuando está visible.
- Interruptores `stageFx` (fondo, capas, resplandor, motas, niebla) para repetir la medición desde la consola. No
  afectan al combate y no se guardan.

### Comparativa (`rendimiento.json`)

Entorno de medición: Chrome sin GPU física (ANGLE sobre llvmpipe, rasterizado por software). Es el peor caso posible.
Cada escenario se mide 5 s con `requestAnimationFrame`.

| Versión | Resolución | Reposo | Alcance de movimiento visible | Apuntando un hechizo |
| --- | --- | --- | --- | --- |
| Antes (POC.01) | 1920 × 1080 | 13 FPS (p95 100 ms) | 12 FPS (p95 100 ms) | 13,4 FPS (p95 100 ms) |
| Antes (POC.01) | 1280 × 720 | 30,5 FPS (p95 50 ms) | 32,6 FPS | 30 FPS |
| **Después (POC.02)** | **1920 × 1080** | **60 FPS (p95 16,8 ms)** | **60 FPS** | **60 FPS** |
| **Después (POC.02)** | **1280 × 720** | **60 FPS (p95 16,7 ms)** | **60 FPS** | **60 FPS** |

Combate completo a 1920 × 1080 hasta la victoria, sin grabar vídeo: **58,4 FPS de media**, p95 de 16,8 ms y
p99 de 33,4 ms. Solo 26 de 2276 fotogramas pasan de 33 ms. Coinciden con las capturas de pantalla que toma la propia
validación y con los efectos más cargados.

### Capas estáticas y dinámicas: evaluación

Se valoró llevar el fondo a un `<img>` fijo bajo un lienzo transparente y pasar niebla y motas a CSS. Una vez quitada
la sombra, no compensa:

- el fondo es una sola copia de imagen por fotograma y no se notó al desactivarlo;
- el dibujo completo cuesta entre 1,9 y 2,7 ms de los 16,7 ms disponibles;
- separar capas complica el temblor de pantalla, el recorte de las siluetas de oclusión y el orden de capas.

Queda documentado como opción si una sala futura tiene mucho más ambiente.

**GPU:** el lienzo 2D de Chrome se acelera por GPU de forma predeterminada. El lienzo principal no usa `getImageData`
ni `willReadFrequently`, que lo devolverían al procesador. El medidor muestra qué adaptador se usa.

## 2. Proyección y rejilla

- **Rejilla ajustada a las juntas reales.** `tools/arte/ajustar-rejilla.py` busca el rombo y el origen que hacen
  coincidir los bordes de las casillas con las juntas del pavimento. Para eso mide el gradiente de la imagen
  perpendicular a cada familia de líneas. Resultado: rombo de **127 × 60,4 px**, con dos losas por casilla. El encaje
  medio pasa de 1,05 a 1,62, donde 1,0 equivale al azar.
  `calibracion/rejilla-antes-despues.png` compara las dos rejillas: antes, las líneas cruzaban las losas; ahora van
  por las juntas.
- La rejilla nueva vuelve a colocar los obstáculos en las casillas que ocupan de verdad en la ilustración:
  - columna: `-1,-2` y `-1,-1`, porque su plinto ocupa dos casillas;
  - brasero: `0,0`;
  - arca: `0,-2`;
  - sarcófago: 7 casillas, porque ahora incluye su cabecera y la esquina delantera derecha.
  - Héroes y enemigos conservan su sitio en la imagen; solo cambian sus claves.
- **Resaltados.** Sobre la ilustración, las casillas se tiñen enteras y ya no quedan juntas oscuras de 3 px entre
  ellas. El tinte baja al 60 % de opacidad, con el mismo color. El borde del alcance es más fino y tenue: 2 px al 55 %.
  La casilla bajo el ratón lleva un tinte cálido suave. El tablero clásico no cambia.
- **La rejilla no se ve** fuera del modo de diagnóstico.
- **Correspondencia ratón ↔ casilla** comprobada casilla a casilla:
  - 104 de 104 a 1920 × 1080 y a 1280 × 720;
  - sin errores al cambiar de resolución en caliente (1920, 1600 × 900 y 1280).

## 3. Profundidad y oclusión

- **Anclas de profundidad** recolocadas en la casilla más adelantada de cada objeto: columna `-1,-1`, brasero `0,0`,
  arca `0,-2` y sarcófago `2,-3`. Las siluetas recortadas de la ilustración no cambian.
- **Nadie desaparece del todo.**

  | Qué tapa la capa | Opacidad de la capa |
  | --- | --- |
  | A la unidad que juega, a la señalada o a la que está bajo el ratón | 0,4 |
  | A cualquier otra unidad viva | 0,72 (se adivina la silueta detrás) |
  | A nadie | opaca |

  El cambio de opacidad es suave, de unos 120 ms, en vez de un salto. Capturas `06-oclusion-reposo-*` y
  `07-oclusion-señalada-*`.
- **Barras de vida siempre visibles:** en los escenarios se dibujan al final, por encima de columnas, sarcófago y
  primer plano.
- **Movimiento y visión, por separado en la configuración.** Cada obstáculo declara `movement` (impide pisar) y
  `sight` (tapa la visión). El motor solo tiene obstáculos completos y no se le han añadido reglas. Por eso
  `movement: true, sight: false` (el sarcófago, que es bajo) queda registrado y se ve en naranja en el diagnóstico,
  pero se juega como muro. `movement: false` es decoración que se pisa. Ver «Pendientes».

## 4. Configuración reutilizable por sala (`src/game/stages.ts`)

Una sala nueva es **un objeto `StageDef` más en `STAGES`**. El renderizador, la interfaz y el motor no necesitan
cambios específicos para ella.

| Requisito | Campo |
| --- | --- |
| Imagen de fondo | `image` (ruta bajo `public/`) |
| Resolución original | `size` y `reference` (resolución de pantalla de referencia) |
| Origen de la rejilla, proyección y tamaño de casilla | `grid: { origin, u, v }` (vértice superior de la casilla 0,0 y vectores de una casilla) |
| Casillas transitables | se calculan: centro dentro de `floor` (contorno del pavimento), por encima de `maxCenterY` y fuera de `exclude` |
| Obstáculos | `blocks[].cells` con `movement: true` |
| Bloqueos de visión | `blocks[].sight` |
| Máscaras de oclusión | `occluders[]`: silueta (`poly`) y casilla de profundidad (`anchor`, `null` = primer plano) |
| Posiciones iniciales | `heroes` y `enemies` |
| Escala de personajes | `figureScale` |
| Fuentes de luz | `lights[]` (posición, radio, intensidad y color) |
| Efectos ambientales | `ambience: { motes, fog }` |
| Márgenes de interfaz | `uiSafe` (px de la resolución de referencia) y `maxCenterY` |

Las claves de casilla («i,j») son las de la rejilla de la imagen. El motor recibe una sala normal mediante `stageRoom()`:
fuera del pavimento es vacío y los obstáculos son muro. Así se juega con las mismas reglas que cualquier otra sala.

## 5. Modo de calibración y diagnóstico

`?diagnostico` o **F3** activan el modo. Es solo de lectura: no cambia ni el escenario ni el combate.
`calibracion/diagnostico-1920.png` y `diagnostico-1280.png` muestran el resultado. Dibuja:

- la rejilla completa con dos claves por casilla: arriba la de la imagen, que es la que se escribe en `stages.ts`, y
  abajo la del motor;
- las casillas según su estado:
  - pisables: verde;
  - bloqueadas: rojo, con aspa si además tapan la visión;
  - con `sight: false`: naranja;
- el contorno del pavimento y la línea `maxCenterY`, en amarillo;
- las siluetas de oclusión con su nombre y su casilla de profundidad, en azul;
- los pies de cada unidad (punto rosa) y el centro de su rombo (cruz): deben coincidir;
- las posiciones iniciales: H1, H2 y cada enemigo;
- los límites de la superficie jugable:
  - `uiSafe` a la escala de la ventana, en naranja discontinuo;
  - las cajas reales del HUD en ese momento, en magenta;
- el medidor de FPS y tiempo de fotograma.

## 6. Cómo adaptar una ilustración nueva

1. Pon la ilustración original, sin retocar, en `public/stages/<id>/<id>.png`. Anota su tamaño en `size`.
2. Ejecuta `python3 -I tools/arte/ajustar-rejilla.py public/stages/<id>/<id>.png x0,y0,x1,y1`. La zona indicada debe
   ser pavimento sin objetos grandes. Copia el `grid` con mejor encaje.
3. Copia la entrada `OSARIO` con un `id` nuevo y añádela a `STAGES`. Abre `/?escenario=<id>&diagnostico`.
4. Traza `floor` siguiendo el borde del pavimento. Ajusta `maxCenterY` para que ninguna casilla verde quede bajo el
   HUD inferior a 1280 × 720. Si hace falta, quita casillas sueltas con `exclude`.
5. Declara los obstáculos en `blocks`: las casillas que ocupa su base, y `movement` y `sight` para cada uno.
6. Recorta las siluetas en `occluders`: polígono en píxeles de la imagen y `anchor` en la casilla más adelantada de su
   base. Usa `null` si siempre debe quedar delante, como los pilares del borde.
7. Coloca `heroes` y `enemies` en casillas verdes. Ajusta `figureScale` comparando la altura de una puerta con la de
   un personaje.
8. Sitúa `lights` sobre cada llama y elige el `ambience`.
9. Revisa a 1920 × 1080 y a 1280 × 720 que:
   - la cruz y el punto rosa de cada unidad coinciden;
   - ninguna casilla pisable queda bajo el HUD;
   - las siluetas azules envuelven los objetos.
10. Ejecuta `node tools/arte/validar-art-map-poc-02.cjs <url> <carpeta>`, cambiando el id del escenario en el script.

## 7. Validación (`validacion.json`)

| Comprobación | 1920 × 1080 | 1280 × 720 |
| --- | --- | --- |
| Pantalla completa sin deformar (proporción de imagen y de CSS) | ✔ 1,7768 / 1,7769 | ✔ |
| Ratón ↔ casilla (todas las pisables visibles) | ✔ 104/104 | ✔ 104/104 |
| Movimiento con clic: llega a su destino y gasta PM | ✔ 3 → 1 | ✔ 3 → 1 |
| Hechizo con clic: gasta PA | ✔ 6 → 2 | ✔ 6 → 2 |
| Área de hechizo (Embestida del Bárbaro) visible y alineada | ✔ `03-area` | ✔ |
| Obstáculos en el motor (columna, brasero, arca, sarcófago) | ✔ | ✔ |
| Línea de visión: la columna la tapa; delante está libre | ✔ | ✔ |
| Rodeo de la columna (9 pasos) y del sarcófago (8 pasos) | ✔ | ✔ |
| Turnos enemigos (IA) | ✔ | ✔ |
| Final del combate | ✔ Victoria (ronda 3) | ✔ Derrota forzada (ronda 4) |
| «Repetir combate»: mismo escenario, ronda 1, vida completa | ✔ | ✔ |
| Cambio de resolución en caliente (1920, 1600 y 1280): cubre la ventana y el ratón acierta | — | ✔ 35/35 en cada una |
| Rendimiento en reposo | ✔ 60 FPS | ✔ 60 FPS |
| Errores de consola | ninguno | ninguno |
| Tablero clásico: sin modo escenario y con su sombra de siempre | ✔ `12-tablero-clasico-1920.png` | — |

En la prueba de lanzamiento, «Horizonte partido» gastó sus 4 PA pero no hizo daño. Su trayectoria termina en el
primer obstáculo, que ahí era el sarcófago, así que es el comportamiento correcto del motor. El daño se confirma en
el combate completo, que acaba en victoria.

`npm run build` compila limpio. La prueba focalizada `tests/salas_creadas.test.ts` tiene un fallo («las salas de
evento sustituyen a un evento del mapa…»), que **ya estaba en la rama sin estos cambios**. Ver «Pendientes».

## 8. Entregables

- Renderizador consolidado:
  - `src/render/board.ts`: resaltados suaves, oclusión con transición, barras al final, sin viñeta en los escenarios
    y medidor;
  - `src/render/stageArt.ts`: ambiente configurable;
  - `src/ui/stageCombat.css`: sin `drop-shadow` y estilos del medidor.
- Configuración reutilizable: `src/game/stages.ts` (`movement`, `uiSafe`, `ambience` y la rejilla ajustada).
- Modo de diagnóstico: `src/render/stageDiag.ts`.
- Herramientas:
  - `tools/arte/ajustar-rejilla.py`;
  - `tools/arte/validar-art-map-poc-02.cjs`.
- Informe comparativo de rendimiento: sección 1 y `rendimiento.json`.
- Capturas a 1920 × 1080 y 1280 × 720: `capturas/` y `calibracion/`.
- Vídeo del combate completo: `combate-completo-1920.mp4`, 1 min 54 s.
  - La grabación pesa en el navegador de pruebas, así que el vídeo va más lento que el juego. Las cifras de
    rendimiento se tomaron en una pasada sin grabar.
- Documentación para salas nuevas: secciones 4–6.

## 9. Pendientes

1. **Perspectiva no uniforme de la ilustración.**
   - Una rejilla afín única encaja muy bien delante y a la derecha (2,03), algo peor delante a la izquierda (1,47) y
     mal en el fondo izquierdo junto a las escaleras (0,91). Ahí la desviación llega a unos 0,3 casillas.
   - Para salas futuras, se propone una proyección por homografía (cuatro puntos), que haría falta autorizar.
2. **Obstáculos bajos.** El motor no distingue «impide pisar» de «tapa la visión». El sarcófago se juega como muro.
   Separarlos es un cambio de reglas de combate y necesita autorización.
3. **Casillas ocupadas.**
   - Con la rejilla nueva, el plinto de la columna ocupa 2 casillas y el sarcófago 7. Antes eran 1 y 5.
   - El brasero cae sobre un vértice de la rejilla; se asignó a `0,0`.
   - Es geometría del prototipo, no balance general, pero conviene revisarlo al diseñar salas definitivas.
4. **Tablero clásico.**
   - Mantiene la misma `drop-shadow` a pantalla parcial: 37 FPS por software en 1920 × 1080.
   - No se ha tocado porque está fuera del alcance. Quitarla o limitarla mejoraría también ese tablero.
5. **Prueba preexistente.**
   - `tests/salas_creadas.test.ts` › «las salas de evento sustituyen a un evento del mapa…» falla igual sin estos
     cambios.
   - Es probable que venga de la retirada de las salas del tesoro (MAP.SIN_TESORO). Hay que revisarla aparte.
6. **Rendimiento con GPU real.** Las cifras son del peor caso, sin GPU. Hay que confirmarlo en el equipo del director
   con `?fps`.
7. **Sin cambios de HUD, personajes ni balance**, como pedía la fase. Las etiquetas de nombre sobre los héroes y los
   paneles flotantes siguen como en POC.01.
8. ART.GLOBAL.03 sigue pendiente de la aprobación visual del director.
