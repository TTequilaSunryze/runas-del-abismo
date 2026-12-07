# ART.MAP.POC.03 — Los cinco escenarios de combate de la Zona 1

**Estado:** implementada y validada en `feature/art-map-poc-01`. **Pendiente de aprobación del director.** No hay
cambios en `main` ni en producción.

Las cuatro ilustraciones nuevas se usan tal cual se entregaron. Están copiadas sin tocar los bytes en
`public/stages/<id>/<id>.jpg`, a 1376 × 768.

| Escenario | Prueba | Papel en la Zona 1 |
| --- | --- | --- |
| El Osario | `/?escenario=osario` | combate normal y élite |
| La Capilla Profanada | `/?escenario=capilla` | combate normal y élite |
| La Cripta Inundada | `/?escenario=cripta` | combate normal |
| Las Mazmorras del Olvido | `/?escenario=mazmorras` | combate normal y élite |
| El Santuario Abisal | `/?escenario=santuario` | jefe |

Cada escenario admite estos parámetros añadidos a su URL:

- `&diagnostico`, o la tecla F3: muestra la rejilla de calibración;
- `&fps`: muestra solo el medidor;
- `&grupo=barbaro,arquero,acechador,pistolero`: juega con un grupo de 4.

`?escenarios` crea una expedición real cuyos combates de la Zona 1 se juegan en estas salas (ver
`INTEGRACION_ZONA1.md`).

## 1. Adaptación individual

Todo usa el sistema reutilizable de POC.02. Cada sala es un `StageDef` en `src/game/stages.ts` y no hay ninguna
excepción por sala en el renderizador. La configuración completa de cada una, con su resumen, está en
`configuracion/<id>.json`. Las rejillas de calibración están en `diagnostico/<id>-1920.png` y `-1280.png`.

| Sala | Rejilla (ancho de casilla) | Casillas pisables / libres | Capacidad (unidades) | Escala de figura |
| --- | --- | --- | --- | --- |
| Osario | 127 px (imagen 1672 px) | 104 / 93 | 18 | 1,45 |
| Capilla | 107 px | 80 / 75 | 15 | 1,22 |
| Cripta | 115 px | 49 / 48 | 9 | 1,31 |
| Mazmorras | 115 px | 97 / 90 | 18 | 1,31 |
| Santuario | 113 px | 66 / 65 | 13 | 1,29 |

- **Proyección:** cada rejilla está ajustada a las juntas del pavimento con `tools/arte/ajustar-rejilla.py`.
  - Se probaron una zona central y otra amplia, y se quedó la que encaja mejor en más zonas.
  - El encaje por zonas está en `perspectiva.json`.
- **Escala coherente:** la misma figura por casilla en todas las salas (`figureScale = 1,45 × ancho de casilla / 127`).
  En pantalla, una casilla mide entre 146 y 160 px a 1920 × 1080, y los personajes guardan esa proporción.
- **Casillas transitables:** son las que tienen el centro dentro del contorno del pavimento.
  - Se excluyen escalinatas y tarimas, porque no hay desniveles.
  - También se excluye el agua de la Cripta.
  - En las imágenes nuevas, el centro debe quedar por encima de y = 560. A 1280 × 720, el HUD inferior empieza en
    y ≈ 569 de la imagen.
- **Posiciones iniciales:** 6 de héroes por sala (4 jugadores + 2 de margen para elegir al colocarse) y 3 de enemigos
  para el laboratorio. En una expedición, los enemigos se colocan con la regla de siempre.
- **Márgenes seguros:** `uiSafe` de 1920 × 1080: arriba 60, derecha 70, abajo 178, izquierda 120. Son los mismos en
  todas las salas. El diagnóstico los dibuja junto a las cajas reales del HUD.
- **Profundidad y transparencia:** las siluetas se recortan de la propia ilustración, con su casilla de profundidad.
  Los primeros planos van con `anchor: null`. Las capas se vuelven translúcidas (0,4 / 0,72) con transición, como en
  POC.02.

### Particularidades

| Sala | Qué se ha hecho |
| --- | --- |
| **Capilla** (movilidad y distancia) | Centro despejado. Solo hay obstáculos en los bordes: el brasero, un muro bajo derruido de 3 casillas y una lápida. El altar y su escalinata quedan fuera. Héroes delante y enemigos al fondo, a 5–6 casillas: hay espacio para disparar |
| **Cripta** (agua) | El agua no es transitable: queda fuera del pavimento, sin mecánica nueva ni desniveles. El pedestal de la columna rota, la escalinata hacia el agua y la del altar también quedan fuera. El pilar derecho bloquea. Es la sala más pequeña (48 casillas libres) |
| **Mazmorras** (rutas y control) | El pilar central (2 casillas) y el potro de tortura (2 × 2) parten la sala en tres pasos: por la izquierda, entre ambos y por la derecha. Además hay una barricada al fondo. Rodeos medidos: pilar, 4 pasos donde en línea recta serían 2; potro, 6 donde serían 4 |
| **Santuario** (jefe) | Explanada abierta en torno al círculo rúnico, que es decorativo y se pisa. Solo bloquea el brasero derecho. Trono, escalinata y portal quedan fuera |

## 2. Validación (`validacion.json`)

Se jugó un combate completo en cada sala con `tools/arte/validar-art-map-poc-03.cjs`:

- a 1920 × 1080 hasta la victoria, grabado en vídeo;
- a 1280 × 720 con derrota forzada;
- después, «Repetir combate» y cambio de resolución en caliente;
- la Cripta y el Santuario se jugaron con un grupo de 4.

| Comprobación | Osario | Capilla | Cripta | Mazmorras | Santuario |
| --- | --- | --- | --- | --- | --- |
| Ratón ↔ casilla, 1920 y 1280 | 104/104 | 80/80 | 49/49 | 97/97 | 67/67 · 66/67 ¹ |
| Movimiento con clic (gasta PM) | 3 → 1 | 3 → 1 | 4 → 2 | 3 → 1 | 4 → 2 |
| Hechizo con clic (gasta PA y hace daño) | 6 → 2 ² | 6 → 2, 18 → 0 PV | 6 → 4, 48 → 35 | 6 → 2, 25 → 0 | 6 → 4, 32 → 19 |
| Área de hechizo visible | ✔ | ✔ | ✔ | ✔ | ✔ |
| Obstáculos en el motor | ✔ 4/4 | ✔ 3/3 | ✔ 1/1 | ✔ 3/3 | ✔ 1/1 |
| Línea de visión tapada por obstáculos / libre en abierto | ✔ / ✔ | ✔ / ✔ | — ³ / ✔ | ✔ / ✔ | — ³ / ✔ |
| Oclusión (capturas `06` y `07`) | ✔ | ✔ | ✔ | ✔ | ✔ |
| Turnos enemigos (IA) | ✔ | ✔ | ✔ | ✔ | ✔ |
| Victoria (1920) | ronda 3 | ronda 2 | ronda 1 | ronda 2 | ronda 4 (jefe) |
| Derrota (1280) | ✔ | ✔ | ✔ | ✔ | ✔ |
| Repetir combate | ✔ | ✔ | ✔ | ✔ | ✔ |
| Cambio de resolución (1920, 1600, 1280) | ✔ | ✔ | ✔ | ✔ | ✔ |
| Errores de consola | 0 | 0 | 0 | 0 | 0 |

¹ Una casilla del borde izquierdo quedaba bajo el carril de iniciativa a 1280 × 720. Se recortó el contorno y ya no
queda ninguna casilla tapada a ninguna resolución (comprobación posterior: 66/66).

² En el Osario, «Horizonte partido» se detiene en el primer obstáculo. Es el mismo caso que en POC.02.

³ El único obstáculo está en el borde, así que no hay dos casillas a ambos lados.

**Regresiones:**

- el tablero clásico sigue sin modo escenario y con su sombra (`capturas/tablero-clasico-sin-cambios-1920.png`);
- `npm run build` compila limpio;
- `tests/escenarios.test.ts` pasa sus 4 pruebas: configuración, expedición sin marca, asignación en 72 combates con
  los mismos enemigos, y combate completo en cada sala.

`capturas/expedicion-zona1-jefe-santuario-1920.png` muestra un encuentro de jefe real de la Zona 1, en fase de
colocación, sobre el Santuario.

## 3. Rendimiento (`rendimiento.json`)

Entorno de medición: Chrome sin GPU física, el peor caso.

| Sala | Reposo 1920 / 1280 | Apuntando 1920 / 1280 | Combate completo a 1920, sin grabar |
| --- | --- | --- | --- |
| Osario | 60 / 60 | 60 / 60 | 58,3 FPS, p95 16,8 ms |
| Capilla | 60 / 60 | 60 / 60 | 58,4 FPS, p95 16,8 ms |
| Cripta | 60 / 60 | 60 / 60 | 58,1 FPS, p95 16,8 ms (grupo de 4) |
| Mazmorras | 60 / 60 | 60 / 60 | 59,4 FPS, p95 16,7 ms |
| Santuario | 60 / 60 | 59,8 / 60 | 58,1 FPS, p95 16,8 ms (grupo de 4, jefe) |

Los fotogramas por encima de 33 ms en combate, entre 7 y 46, coinciden con las capturas que toma la propia
validación. Los vídeos (`videos/`) se grabaron en otra pasada: la grabación carga el navegador de pruebas y en ellos
el juego va más lento de lo real.

## 4. Archivos

- **Configuración:**
  - `src/game/stages.ts`: las cinco salas;
  - `src/game/stageAssign.ts`: asignación a encuentros;
  - `configuracion/*.json`.
- **Motor:** `CombatSetup.stage`, un campo opcional que se copia al estado y que solo lee el dibujo.
- **Expedición:**
  - `RunState.stages`, opcional;
  - `buildFight` monta el tablero de la sala cuando toca.
  - Sin la marca no cambia nada, así que no hace falta migración.
- **Interfaz:**
  - `?grupo=` en el laboratorio;
  - el panel final del laboratorio nombra la sala y solo sale en el laboratorio.
- **Herramientas:** `tools/arte/validar-art-map-poc-03.cjs`, validación genérica de cualquier sala.
- **Documentación:**
  - `INTEGRACION_ZONA1.md`;
  - `capturas/<sala>/`: inicio con personajes, área, oclusión, final y grupo de 4;
  - `diagnostico/`;
  - `videos/combate-<sala>-1920.mp4`;
  - `rendimiento.json`, `validacion.json` y `perspectiva.json`.

## 5. Incidencias pendientes

1. **Superficie con grupos grandes.**
   - Las ilustraciones dan entre 48 y 93 casillas libres; el tablero clásico, de 84 a 160.
   - La Cripta solo admite 9 unidades: con 4 jugadores, el reparto de los encuentros actuales cabe, pero va justo.
   - Es la decisión de diseño principal pendiente: aceptar la densidad, reservar salas por tamaño de grupo o pedir
     encuadres más abiertos.
2. **HUD inferior.**
   - A 1280 × 720 ocupa el 22 % inferior de la pantalla y deja fuera de juego la franja delantera del pavimento de
     todas las ilustraciones.
   - Un HUD futuro más bajo (por debajo de `uiSafe.bottom` = 178 px de referencia) devolvería una o dos filas a cada
     sala.
3. **Perspectiva no uniforme** (`perspectiva.json`).
   - El centro de cada sala encaja bien, entre 1,32 y 1,92.
   - Los laterales y el fondo derivan: Capilla izquierda 1,02, Mazmorras izquierda 1,06 y fondo 1,14.
   - Una proyección por homografía corregiría la deriva, pero necesita autorización.
4. **Obstáculos bajos:** el muro derruido y la lápida de la Capilla, el potro de las Mazmorras y el sarcófago del Osario
   tapan la visión como muros. Separarlo es un cambio de reglas.
5. **Terreno del bioma.** Braseros que prenden, charcos, raíces y el pasillo estrecho no existen en las salas
   ilustradas, que solo tienen obstáculos lisos. Es una diferencia táctica, no de números.
6. **Encuentros sin asignar:** emboscadas, combates de acontecimiento, salas creadas, arena y reto diario conservan su
   tablero. Están detallados en `INTEGRACION_ZONA1.md`.
7. **Activación:** la asignación solo se activa con `?escenarios`. Llevarla a todas las expediciones es una decisión de
   publicación aparte.
8. **Prueba preexistente:** `tests/salas_creadas.test.ts` › «las salas de evento sustituyen…» sigue fallando igual que
   antes de estos cambios (ver POC.02).
9. ART.GLOBAL.03 sigue pendiente de aprobación visual. No se ha iniciado.
