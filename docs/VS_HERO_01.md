# VS.HERO.01 · Rework y balance del Bárbaro Desatado

Cambios aprobados por dirección de diseño tras las pruebas individuales y cooperativas: más recuperación de vida,
sacrificios rentables, menos turnos de preparación, movilidad en mapas grandes y un Avatar del Abismo comprensible.
Afecta solo al Bárbaro 2.0 (`trait: 'metamorfosis'`); el Bárbaro clásico de las expediciones antiguas no cambia.

## Reglas

**Sacrificios** (`b2_sacrificio`, `core/combat/metamorphosis.ts`)
- 1 PA y 6 PV por parte (Brazos, Piernas, Torso y Corazón). Sin límite por turno: se pueden sacrificar las cuatro en
  el mismo turno, también en el primero. El sacrificio no acaba el turno.
- Cada parte se sacrifica una sola vez por combate. Su fractura y sus beneficios se aplican al instante y duran hasta
  el final del combate.
- Las cuatro partes en un mismo turno devuelven 2 PA, una vez.
- Corazón sigue necesitando dos partes sacrificadas antes (no impide hacer las cuatro en un turno).

**Pasiva · Instinto de supervivencia**
- 4 PV por cada golpe del Bárbaro que alcanza a un enemigo, desde el inicio del combate y sin fracturas. Nunca supera
  la vida máxima. No cuenta aliados, al propio Bárbaro ni objetivos estructurales (`ai: 'pillar'` y señuelos).
- Se aplica en `MutationContext.hit`, por donde pasan todos sus golpes: una curación por golpe que llega a impactar.
  Curar no golpea, así que no hay activaciones recursivas. Los estados de daño progresivo no cuentan como golpe.
- Sustituye a la curación de 2 PV del primer impacto cuerpo a cuerpo del turno. Se conserva la de rematar (2 PV por
  parte sacrificada).

**Brazos · Garras abisales**: +4 de daño plano en todos sus golpes a enemigos. Desgarrar y Mandíbula voraz alcanzan
además la casilla detrás del objetivo y sus dos costados, calculados con la dirección del ataque (`mutationCells`, la
misma geometría para la previsualización y el motor).

**Piernas · Tendones depredadores**: +2 PM máximos, disponibles en el mismo turno y en todos los siguientes del
combate. Sustituye al +1 PM al empezar cada turno. Embestida sigue atravesando enemigos.

**Torso** sin cambios.

**Avatar del Abismo**
- Se despierta al tener las cuatro partes sacrificadas, en uno o en varios turnos, una sola vez por combate.
- +2 PA máximos hasta el final del combate.
- +5 % de daño por cada 10 % completo de vida máxima que falta (`avatarDamagePct`), con la vida del momento: sube al
  perder vida y baja al recuperarla. Se aplica después del +4 de Brazos.
- Conserva los beneficios de las cuatro fracturas. Sin inmortalidad ni supervivencia ante daño letal.
- Retirados los extras anteriores de Avatar que no figuran en la redefinición: daño a los enemigos atravesados por
  Embestida, escudo de la primera represalia y la ampliación de Garras exclusiva de Avatar (ahora es de Brazos).

Todo vive en el estado de la unidad de combate (`Unit.metamorphosis`, `maxAp`, `maxMp`): cada combate crea la unidad
con `heroSpec`, así que fracturas y bonificaciones se reinician al terminar. El anfitrión valida y aplica las acciones.

Runas sin cambios: Sangre adaptativa reduce el coste en 2 PV; Evolución aberrante mantiene su segundo nivel por parte
(no repite el Avatar, los PM de Piernas ni la devolución de PA); Regeneración corrupta, igual.

## Interfaz

- Selector de Sacrificio: coste completo (PA y PV) y resumen por parte; al elegir una parte, su beneficio exacto
  bajo las tarjetas, y en el tooltip, también la devolución de 2 PA si sería la cuarta del turno.
- Panel de Metamorfosis: partes intactas, con fractura o bloqueadas; partes sacrificadas este turno; en Avatar, el
  porcentaje de daño actual, con la descripción completa en el tooltip.
- Tooltips de los hechizos: +4 de Brazos, golpes en cruz y el % de Avatar actual. Registro: cada sacrificio, el
  sacrificio total y el despertar de Avatar como notas; las curaciones por golpe como curaciones.
- Textos: pasiva (`redesign.ts`) y Sacrificio (`spells.ts`).

## Validación

- `tests/vs_hero_01.test.ts`: los puntos 1–15 del encargo (una, dos, tres y cuatro partes; 24 PV y +2 PA; turnos
  distintos sin devolución; Avatar en ambos casos; PA y PM máximos; +4; las cuatro orientaciones; 4 PV por golpe;
  tabla de daño de Avatar; sin duplicados; cooperativo; reinicio al terminar el combate).
- `tests/barbaro2.test.ts` actualizado a las reglas nuevas.
- Capturas a 1280×720 y 1920×1080 en `docs/evidencia/VS.HERO.01`.
