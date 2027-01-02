# RDA 1.0.05 · Runas, mejoras y reliquias que cumplen lo que dicen

Implementación `4abb59b` sobre `15c613f`. Rama `feature/rda-1-0-05-runas-mejoras-reliquias`.

Se cierran las **13 incidencias** de la fase. Quedan 69 abiertas, entre ellas 1 P0 y 10 P1. Se cumplen 17 de los 35 criterios de publicación (49 %).

## Qué cambia al jugar

| Incidencia | Comportamiento |
| --- | --- |
| BUG-201, 202 | Las runas genéricas y las mejoras de crítico y de elemento funcionan en Zorro, Acechador, Carcelero, Bárbaro y Arquero. Antes había 140 parejas de runa y habilidad sin efecto. |
| BUG-203, BAL-205 | Sacrificio: el primer uso de cada turno cuesta 1 PA menos (mínimo 1) y 4 de vida, en los ocho héroes. |
| CONT-204 | Cinco runas que nadie podía conseguir encajan ya en alguna habilidad. |
| BUG-112 | Intercambio dimensional no deja dos unidades en una casilla. |
| BAL-206 | Tres evoluciones, dos runas y Pacto del guardián actúan sobre el propio héroe cuando juega solo. |
| BUG-301 | «Sin descanso» añade un combate por ruta en cada zona. |
| BUG-302 | Reforjar siempre cambia la runa. Sin runas, la opción sale bloqueada y dice por qué. |
| BUG-305, 306 | Las reliquias cuentan también los combates, las runas y los hechizos de los acontecimientos. |
| CONT-304 | No se ofrecen reliquias que el héroe no puede activar. |
| UX-208 | Los textos dicen la cifra real. |

## Corrección posterior a `2c13348` aprobada por el director

Se retiran de todas las ofertas nuevas Llave oxidada (C45), Glándula de víbora (C38), Colmillo de la peste (R33) y Aguja contaminada (C41). Se aplica también a las renovaciones y a las entregas de eventos, incluso con Tóxico o Herida profunda. Las reliquias adquiridas conservan sus efectos y las ofertas guardadas siguen siendo válidas.

Quedan 108 reliquias disponibles en botín nuevo y 112 identificadores compatibles. Se mantiene el criterio 15 como parcial porque su objetivo original exige las 112. Las [pruebas de guardados, renovaciones y ofertas](../../tests/rda105.test.ts) cubren la decisión. Pasaron 174 pruebas focalizadas. La validación completa de esta corrección dio 1.884 pruebas superadas y dos simulaciones opcionales omitidas. TypeScript y Vite completaron la compilación.

## Otras decisiones de la fase

La versión inicial de la fase tomó las siguientes decisiones sobre el resto de las mecánicas.

| Asunto | Decisión | Alternativa |
| --- | --- | --- |
| «Sin descanso» | Efecto real en el mapa y misma bonificación de Ecos | Retirarlo |
| Reforjar | Cambia la primera runa engarzada. Las comunes suben a raras; las demás conservan su rareza | Elegir qué runa se cambia |
| Sacrificio | Una vez por turno, sin poder matar | Otro coste, en RDA 1.0.06 |
| Repulsión | Fuera de las ofertas: ninguna habilidad vigente empuja | Reservarla para una habilidad futura |
| Pacto del guardián en solitario | El alma absorbe el 40 % del golpe | No ofrecerlo en solitario |

## Compatibilidad

- No cambian los ids, Meta ni Supabase. Los campos nuevos del combate son opcionales. Una partida guardada conserva sus runas, sus reliquias y el mapa de la zona en curso.
- Las ofertas de runas y reliquias de una misma semilla pueden diferir de las de la versión anterior, porque el conjunto ofrecible es otro.
- El reto diario que incluya «Sin descanso» tiene otro mapa desde esta versión. Un diario ya empezado conserva el suyo en la zona en curso.

## Pruebas de la entrega inicial

1. [Matrices de runa y de mejora por habilidad](../../tests/runasHabilidades.test.ts): 558 pruebas. Las 140 parejas marcadas con `it.fails` son ya pruebas normales.
2. [36 regresiones](../../tests/rda105.test.ts), al menos una por incidencia.
3. [Validación completa](../evidencia/RDA_1_0_05/validacion.txt): 1.883 pruebas superadas, compilación limpia y 368 combates aleatorios.
4. [Recorrido en Chromium](../evidencia/RDA_1_0_05/navegador.txt), sin errores de consola, con [guion](../evidencia/RDA_1_0_05/scripts/navegador.cjs.txt).

Pruebas existentes adaptadas:

- `runas2.test.ts` y `runas2SinLimite.test.ts` comprueban la regla nueva de Sacrificio.
- `zona1_escenarios.test.ts` pasa de la semilla 7 a la 18. Su jugador automático gana 4 de 30 semillas en la base y 3 de 30 ahora, y la 7 dejó de ser una de ellas al cambiar las ofertas. La 18 gana en ambas versiones. La prueba conserva todas sus comprobaciones.

| Captura 1280 × 720 | |
| --- | --- |
| Reforjar sin runas | [Ver](../evidencia/RDA_1_0_05/forja_sin_runas_1280x720.png) |
| Reforjar con una runa | [Ver](../evidencia/RDA_1_0_05/forja_con_runa_1280x720.png) |
| Resultado de Reforjar | [Ver](../evidencia/RDA_1_0_05/forja_resultado_1280x720.png) |
| Sacrificio en la ficha del hechizo | [Ver](../evidencia/RDA_1_0_05/sacrificio_tooltip_1280x720.png) |
| Pacto del guardián en solitario | [Ver](../evidencia/RDA_1_0_05/pacto_solitario_1280x720.png) |

## Límites

- **Equilibrio NO VERIFICADO.** Cinco héroes ganan poder porque sus runas y mejoras ahora funcionan. Medirlo y ajustarlo corresponde a RDA 1.0.06.
- Las escenas del navegador se prepararon dentro de una partida real; no se jugó una expedición completa a mano.
- Los textos de las opciones bloqueadas se leen con poco contraste sobre el fondo. Es el estilo existente de los acontecimientos y queda para la fase de interfaz.
- Con el tambor vacío, la runa Eco del Pistolero repite el disparo normal y no el básico: devuelve un 64 % en vez de un 50 %. Queda anotado para RDA 1.0.06.
