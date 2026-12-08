# ART.MAP.POC.03 — Integración de los escenarios con la Zona 1

**Estado:** asignación preparada, probada y desactivada por defecto.

- Solo se usa en expediciones creadas con `?escenarios` (prueba).
- Las partidas oficiales, las guardadas y el reto diario juegan exactamente igual que antes.

## 1. Auditoría de la estructura actual

La Zona 1 es `ZONES[0]`, «Las Catacumbas Olvidadas» (`src/content/zones.ts`).

| Elemento | Qué hay | Dónde |
| --- | --- | --- |
| Enemigos | Tres reservas por profundidad (limo, murciélago, esqueleto, calavera… sepulturero, gárgola); tirador: arquero | `pools`, `enemyList()` |
| Élites | caballero y abominación (con afijos) | `elites`, `enemyOpts()` |
| Jefes | El Prior (fase 2: Coloso del Osario, con pilares) y la Plañidera; uno al azar por expedición | `bosses`, `bossKit()`, `bossEncounterSetup()`, `placeObjectives()` |
| Mapa | Nodos de combate, élite, jefe, desconocida/acontecimiento, mercader, santuario y forja (sin tesoro desde MAP.SIN_TESORO) | `generateExpeditionMap()` |
| Recompensas, runas, eventos, mercaderes, santuarios, forjas | Se resuelven fuera del tablero de combate | `run.ts`, `metaAction()` |

Solo hay un sitio donde se fabrica el tablero de un combate de expedición: `buildFight(run)` (`src/game/run.ts`).

Los tipos de combate que pasan por él son:

| Tipo | Tablero actual |
| --- | --- |
| Normal (`kind: 'combat'`) | Rectángulo de `boardSize(n)`: de 12 × 7 (1 jugador) a 16 × 10 (4 jugadores), con terreno generado por el bioma (`genTerrain`). A veces sale como pasillo |
| Élite (`'elite'`) | Igual, sin pasillo |
| Jefe (`'boss'`) | Igual. Además, objetivos estructurales (pilares…) y, en formato de desgaste, oleadas que entran por `arrivalCells()` |
| Emboscada (`run.ambush`) | Igual, con su propia colocación |
| Combate de acontecimiento (`run.eventFight`: verdugo, comandante, monarca, reflejos) | Igual, con unidades añadidas por `eventFightUnits()` |
| Salas creadas (`pickCustomRoom`, incluidas las salas de evento) | Su propia forma (`customFight`) |
| Arena y reto diario | Su propio tablero |

## 2. Asignación propuesta (implementada en `src/game/stageAssign.ts`)

| Encuentro de la Zona 1 | Escenarios posibles | Motivo |
| --- | --- | --- |
| Combate normal | Osario, Capilla Profanada, Cripta Inundada, Mazmorras del Olvido | Las cuatro salas comunes |
| Élite | Mazmorras del Olvido, Osario, Capilla Profanada | Las de más superficie y con obstáculos que dan juego. La Cripta (48 casillas) queda fuera |
| Jefe (Prior o Plañidera) | Santuario Abisal | Escenario del jefe; el círculo rúnico es decorativo |
| Emboscada, combate de acontecimiento, sala creada, arena, reto diario | Tablero de siempre | Tienen colocaciones propias: ver incompatibilidades 3 a 5 |

### Cómo se elige y se monta

- **Sin gastar el azar de la expedición.** Se usa un hash de semilla + zona + paso del mapa + número de combate + tipo.
  - La misma expedición da siempre el mismo escenario, también en cooperativo: lo decide el anfitrión y viaja en el
    `RunState`.
  - Las composiciones de enemigos son idénticas con y sin escenarios. `tests/escenarios.test.ts` lo comprueba en 72
    combates (1–4 jugadores × normal, élite y jefe × 6 semillas).
- **Capacidad:** cada sala admite como mucho 0,2 unidades por casilla libre (`STAGE_DENSITY`). Si el combate no cabe,
  se descarta esa sala. Si no cabe en ninguna, se juega en el tablero de siempre.
- **Qué se sustituye:** solo las dimensiones, los obstáculos, el vacío fuera del pavimento y las casillas de colocación,
  que son las 6 de la sala (`heroes`).
- **Qué se conserva:** los enemigos, su escalado, los afijos, los presagios, los pactos, los objetivos del jefe, las
  oleadas, los aliados y la regla de aparición (2–6 casillas de alguna casilla de inicio).
  - Todo sale del mismo código de `buildFight`.
  - Si tras 12 intentos el reparto no deja a todos alcanzables, el combate vuelve al tablero de siempre.
- **Qué se guarda:** `CombatState.stage` (opcional) y `RunState.stages` (opcional). Las partidas sin las marcas no
  cambian y no hace falta migración.

### Uso medido (60 semillas por caso)

| Jugadores | Normal | Élite | Jefe |
| --- | --- | --- | --- |
| 1 | las 4 salas, repartidas (12–17 cada una) | Osario, Capilla y Mazmorras | Santuario 60/60 |
| 4 | las 4 salas, repartidas (13–16 cada una) | Osario, Capilla y Mazmorras | Santuario 60/60 |

Con los encuentros actuales, ningún combate de la Zona 1 vuelve al tablero de siempre por falta de sitio. En los
de jefe con 4 jugadores hay una media de 10,3 unidades al empezar, y el Santuario admite 13.

## 3. Incompatibilidades y diferencias

1. **Superficie.**
   - Las ilustraciones dan entre 48 casillas libres (Cripta) y 93 (Osario).
   - El tablero clásico tiene de 84 casillas (1 jugador) a 160 (4 jugadores), menos el terreno.
   - Con el grupo completo, los combates son más apretados que ahora. La capacidad lo limita, pero cambia el ritmo.
   - **Decisión de dirección:** aceptar esa densidad, reservar las salas pequeñas a grupos pequeños o ampliar el
     encuadre de las ilustraciones.
2. **Terreno del bioma.**
   - En el tablero clásico, la Zona 1 genera terreno con mecánicas: braseros que prenden, charcos y raíces.
   - En los escenarios, los obstáculos son muro liso, sin mecánica: no se ha añadido ninguna regla.
   - El pasillo estrecho, que aparece en algunos combates normales, no existe en los escenarios.
   - Se sigue tirando el dado del pasillo para no desplazar el azar.
3. **Emboscadas:** mantienen su tablero. Su colocación no usa las casillas de inicio de una sala; se podrá asignar
   más adelante.
4. **Combates de acontecimiento** (verdugo, comandante, monarca, reflejos): mantienen su tablero.
   - Añaden unidades en «las últimas columnas», un concepto que no existe en una ilustración.
   - El código ya tiene una salida segura (la casilla libre más alejada de los inicios), pero no se activa sin
     revisarlo con diseño.
5. **Salas creadas y salas de evento:** tienen su propia forma y objetivos y no cambian.
6. **Obstáculos bajos:** el sarcófago del Osario, el muro derruido y la lápida de la Capilla, y el potro de las
   Mazmorras se juegan como muro. Tapan también la visión, porque el motor no tiene obstáculo bajo.
7. **Oleadas del jefe:** entran por `arrivalCells()` sobre las casillas pisables de la sala; comprobado en el Santuario.
8. **Cooperativo:** el escenario forma parte del estado que reenvía el anfitrión. Los clientes cargan la imagen del
   escenario (está en `public/stages/`).

## 4. Cómo probarlo

- Una sala suelta en el laboratorio: `/?escenario=<osario|capilla|cripta|mazmorras|santuario>`.
  - Con `&grupo=barbaro,arquero,acechador,pistolero` se prueba con 4 héroes.
  - Con `&diagnostico` (o F3) se ve la rejilla; con `&fps`, el medidor.
- Una expedición real con los escenarios: abrir el juego con `?escenarios` y empezar la expedición como anfitrión. Los
  combates de la Zona 1 salen en sus salas.
