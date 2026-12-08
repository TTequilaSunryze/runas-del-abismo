# ART.MAP.POC.04 — Asignación de escenarios

Todos los combates del juego se juegan en uno de los cinco escenarios ilustrados de la Zona 1. Esto vale para todas
las zonas: las que aún no tienen salas propias usan estas cinco.

El código está en `src/game/stageAssign.ts` (decisión) y `src/game/run.ts` (`stagesForFight`, `buildFight`,
`customFight`, laboratorio, arena y migración).

## 1. Reglas

| Encuentro | Salas preferidas | Notas |
| --- | --- | --- |
| Combate normal, emboscada, acontecimiento con combate de tipo normal | Osario, Capilla Profanada, Cripta Inundada, Mazmorras del Olvido | La Cripta (capacidad 12) sólo entra en encuentros pequeños, por capacidad. |
| Élite (también acontecimientos con combate de élite) | Mazmorras, Osario, Capilla | Sin la Cripta. |
| Jefe de la Zona 1 | Santuario Abisal | Siempre, si el reparto cabe (cabe en todas las pruebas). |
| Jefe de las demás zonas | Mazmorras, Osario, Santuario | Las salas más amplias; el Santuario queda para la Zona 1 «preferentemente». |
| Sala creada | Las del tipo de la sala | La sala se traslada al escenario (ver §3). |
| Reto diario | Las del tipo del encuentro | Misma semilla → misma sala para todos los jugadores del día. |
| Arena (duelo 3 contra 3) | Las de combate normal | Un bando en las casillas de inicio, el otro en las más alejadas. |
| Laboratorio | Muñeco: Osario. Sala ilustrada: la elegida. Encuentro real: como en la expedición. | |

**Capacidad.** Una sala admite como máximo un 20 % de sus casillas libres ocupadas
(`STAGE_DENSITY`), contando héroes, aliados y enemigos (más 4 de margen en los jefes, por las oleadas y objetivos).

**Orden de preferencia (`stageCandidates`).** Se ordenan las cinco salas así:

1. las preferidas del tipo con capacidad suficiente, empezando por la que marca el hash;
2. el resto con capacidad, de más a menos amplia;
3. las demás, de más a menos amplia.

Si el reparto de enemigos no cabe en una sala tras 12 intentos, se prueba la siguiente. Nunca se vuelve a un tablero
generado.

**Determinismo.** La sala sale de un hash de `semilla:zona:paso:combate:tipo`. El hash es FNV-1a con la mezcla final de
MurmurHash3. No consume el generador de la expedición, así que:

- la misma partida da siempre la misma sala;
- el mapa, los encuentros, las recompensas y los eventos no cambian por la asignación;
- en cooperativo sólo calcula el anfitrión, que valida y reenvía el `RunState` completo con `combat.stage`. Los clientes
  no deciden nada.

La mezcla final corrige un fallo de POC.03. Los bits bajos de FNV-1a sólo dependen de los bits bajos de la entrada, y con
`% 4` los dos primeros combates de cada expedición caían siempre en la misma sala.

**Azar de la expedición.** La elección no gasta tiradas. El reparto de enemigos sobre la sala sí usa el generador de
la expedición, como antes en el tablero generado. Se conserva la tirada del antiguo «pasillo estrecho» para que el
orden de tiradas no cambie. El generador de biomas ya no tira, porque no existe. Por tanto, una misma semilla da los
mismos encuentros pero no las mismas posiciones que con el tablero clásico. Ninguna partida guardada depende de eso:
sólo importan las posiciones del combate en curso, y se conservan al migrarlo.

## 2. Reparto medido

`buildFight` se ejecutó (`resultados/reparto-escenarios.json`) con 50 semillas × 4 tamaños de grupo para cada zona y tipo (3200 combates). Recuento:

| Zona | Normal | Élite | Jefe |
| --- | --- | --- | --- |
| 1 | Osario 50 · Capilla 50 · Cripta 52 · Mazmorras 48 | Capilla 76 · Osario 67 · Mazmorras 57 | Santuario 200 |
| 2 | Capilla 72 · Cripta 48 · Osario 40 · Mazmorras 40 | Capilla 71 · Osario 68 · Mazmorras 61 | Santuario 80 · Mazmorras 63 · Osario 57 |
| 3 | Capilla 63 · Mazmorras 53 · Osario 42 · Cripta 42 | Osario 69 · Capilla 68 · Mazmorras 63 | Osario 79 · Santuario 67 · Mazmorras 54 |
| 4 | Capilla 62 · Osario 49 · Mazmorras 47 · Cripta 42 | Capilla 74 · Mazmorras 67 · Osario 59 | Mazmorras 69 · Osario 68 · Santuario 63 |

Las emboscadas reparten igual que los combates normales. Ningún encuentro necesitó una sala fuera de su lista ni falló
el reparto.

Máximo de unidades medido por sala:

| Sala | Máximo de unidades | Capacidad |
| --- | --- | --- |
| Osario | 13 | 22 |
| Mazmorras | 13 | 20 |
| Santuario | 13 | 20 |
| Capilla | 10 | 17 |
| Cripta | 10 | 12 |

## 3. Salas creadas en un escenario (`stagedRoom`)

Las salas del editor tienen su propia forma (hasta 16 × 10), con muros, calderos y abismos pintados. La ilustración no
puede mostrar esos obstáculos, así que la sala se juega sobre la forma del escenario:

- **Se conservan:** nombre, tipo, objetivo («acabar con todos», «sobrevivir N rondas», «acabar con los marcados»),
  historia, recompensa, enemigos con sus ajustes, afijos, jugadores mínimos, oleadas y probabilidad.
- **Posiciones:** se trasladan en proporción al tamaño del escenario, a la casilla libre más cercana. Nunca caen sobre
  un muro, un vacío o una casilla de inicio. Dos enemigos de la misma oleada no comparten casilla.
- **Terreno:** pasan las trampas, los charcos y las raíces (no bloquean y el escenario los dibuja). No pasan los muros,
  calderos y abismos pintados, ni el «fuera de la sala».
- **Inicios:** los del escenario.

Esto cambia la geometría de las salas creadas a mano, pero no sus reglas, enemigos ni recompensas. Queda anotado como
decisión de dirección en `INFORME.md`, junto con la pregunta de si cada sala creada debería poder elegir su escenario.

## 4. Encuentros que no encajaban

No se encontró ninguno que no se pudiera resolver dentro del nuevo sistema:

- **Pasillo estrecho:** era una variante del tablero generado, sin regla propia. Desaparece con él.
- **Biomas** (bosque, ceniza, abismo): su terreno generado no existe en la ilustración. Las mecánicas de zona que crean
  terreno durante el combate siguen funcionando y se dibujan sobre el escenario: fuego, raíces, grietas, portales del
  abismo y terreno de ceniza son marcas o terreno dinámico.
- **Arena:** antes tenía obstáculos en espejo. La ilustración no es simétrica. No es una regla de combate, pero el duelo
  deja de ser perfectamente simétrico (ver `INFORME.md`).

No hay bloqueos de reglas ni de balance.

## 5. Balance (comprobación indirecta)

El jugador automático de las pruebas (`tests/helpers.autoplay`) jugó 60 expediciones de la Zona 1 por grupo con las
mismas semillas, sobre el tablero clásico de `main` (`5d0164f`) y sobre los escenarios. La medición se hizo antes de
recuperar las últimas casillas bajo el HUD (sección 7 de `VALIDACION.md`): 2 a 3 casillas más por sala no cambian la
conclusión.

| Grupo | Llega al jefe (clásico → escenarios) | Gana al jefe (clásico → escenarios) |
| --- | --- | --- |
| Bárbaro | 41 → 44 | 0 → 2 |
| Arquero + Zorro | 48 → 44 | 0 → 0 |
| Acechador + Pistolero + Esferas | 38 → 34 | 0 → 1 |
| Carcelero + Arquitecto + Bárbaro + Arquero | 45 → 50 | 11 → 8 |
| **Total** | **172 → 172** | **11 → 11** |

La dificultad medida es la misma. El jugador automático es mucho peor que una persona, así que esto no sustituye una
revisión de balance.
