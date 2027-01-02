# RDA 1.0.06 · Equilibrio I

Código `4881806`. Referencia anterior `08c7ebc`. **Fase en pruebas.** Tres incidencias resueltas y tres pendientes. Se puede completar la expedición en solitario con los ocho héroes al combinar los resultados de dos bots. El resultado depende mucho de cómo se juega cada clase.

## Qué probar

Iniciá una expedición nueva en solitario, Ascensión 0, sin reto diario ni pacto. Jugá una con cada héroe y anotá el jefe de Catacumbas, hasta dónde llegaste y qué te pareció injusto o demasiado fácil. Un intento perdido también cuenta. [Registro para ocho partidas](../evidencia/RDA_1_0_06/partidas.csv).

El objetivo provisional de la auditoría para personas familiarizadas con el juego es superar Catacumbas al menos el 60 % de las veces y ganar el 15–30 % de las expediciones. Las primeras ocho partidas sirven para detectar problemas. El criterio general de la 1.0 pide al menos veinte partidas humanas. Para comparar a los dos jefes hace falta haber jugado contra ambos.

## Resultados en solitario

Cada columna cuenta expediciones ganadas o que superaron la primera zona. Se usaron semillas 1000–1029 por héroe para el bot voraz y 1000–1099 para la IA de campeón, antes y después, con la política de mapa media y sin rescatar derrotas. [Resultados por clase, zona, jefe y semilla de victoria](../evidencia/RDA_1_0_06/resultados.csv).

| Héroe | Voraz Z1 antes → ahora /30 | Voraz victorias /30 | Campeón Z1 antes → ahora /100 | Campeón victorias /100 |
| --- | ---: | ---: | ---: | ---: |
| Acechador | 3 → 18 | 0 | 2 → 20 | 4 |
| Arquero | 13 → 28 | 5 | 9 → 47 | 4 |
| Arquitecto Rúnico | 6 → 14 | 1 | 2 → 28 | 0 |
| Varkhan | 17 → 28 | 5 | 11 → 41 | 3 |
| Carcelero | 2 → 15 | 1 | 0 → 4 | 0 |
| Tejedora de Esferas | 5 → 20 | 10 | 0 → 21 | 4 |
| Pistolero | 0 → 13 | 0 | 3 → 40 | 9 |
| Zorro | 2 → 20 | 3 | 2 → 28 | 3 |
| **Total** | **48 → 156** | **25/240** | **29 → 229** | **27/800** |

Ninguna victoria en las dos muestras anteriores. Con la curva nueva el voraz supera la primera zona en el 65 % de las partidas y gana el 10,4 %. La IA de campeón supera la primera zona en el 28,6 % y gana el 3,4 %. Las 2080 simulaciones en solitario de estas tablas terminaron sin errores ni ayudas.

- **BAL-103, parcial.** Con el voraz, Acechador, Arquitecto, Carcelero y Pistolero quedan por debajo de 3 victorias en 30 intentos. Las tasas de los bots no permiten estimar la dificultad para una persona.
- **BAL-105, parcial.** El voraz vence al Prior en 129 de 152 encuentros y a La Plañidera en 27 de 86, frente a 48 de 151 y 0 de 82 con la curva anterior. La IA de campeón muestra el orden inverso con la curva nueva, 83 de 369 y 146 de 405. En solitario, la segunda oleada cambia las dos calaveras y el sepulturero por enemigos sin explosiones ni trampas. En la tercera, un espectro sustituye al acólito que revivía enemigos y se reduce la vida del teniente. Se mantienen los anuncios, las rondas 1, 3 y 5 y la cantidad de enemigos. En dúo también se aligera el desgaste.
- **BAL-207, parcial.** La Tejedora llega a 10 de 30 con el voraz. Pistolero pasa de 0 de 30 con el voraz a 9 de 100 con la IA de campeón. Falta acordar la diferencia aceptable entre héroes. Se conserva la curación de Varkhan hasta contar con partidas humanas.
- **Grupos.** Con la IA de campeón se ganaron 7 de 24 dúos, 1 de 9 tríos y 0 de 6 cuartetos. Son expediciones del motor, sin transporte de red. El tercer bot, que explora doce planes por turno, no terminó su primera expedición con Carcelero ni Arquitecto en cinco minutos por proceso. Se detuvo al agotar ese plazo. No se computa como derrota ni se incluye en el CSV.

## Curva y compatibilidad

La vida base de los enemigos, la profundidad y la cantidad de enemigos ya crecen a lo largo del mapa. La nueva curva separa la vida de la potencia y limita el crecimiento adicional por zona. Los objetivos estructurales y las invocaciones también se ajustan. Los pactos y penalizaciones de vida operan sobre la nueva base. El tamaño del grupo aumenta la vida antes de aplicar el escalado propio del jefe.

| Zona | Jefes en solitario, antes | Ahora | Dúo | Trío | Cuarteto |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 159–166 | 102–106 | 191–199 | 308–322 | 453–473 |
| 2 | 530–561 | 124–132 | 233–247 | 376–398 | 553–586 |
| 3 | 1081–1128 | 159–166 | 299–312 | 482–503 | 709–740 |
| 4 | 2170–2394 | 201–222 | 377–416 | 608–671 | 894–986 |

PV del jefe sin escolta ni objetivos, en la semilla 77, cinco combates de zona y Ascensión 0. Solo las expediciones nuevas del mapa actual llevan `balanceV: 1`. Las anteriores mantienen su curva y composición. Las correcciones de Explosivo, IA de Ceniza y Eco se aplican también a combates de guardados anteriores. Los ecos que ya estaban pendientes sin el daño guardado conservan su cálculo anterior.

## Cierres técnicos

- **BAL-102.** Explosivo inflige 8 más el 15 % de la vida máxima del enemigo, redondeado y limitado a 20 por explosión. El límite se aplica también tras las amplificaciones. Escudos y reducciones pueden rebajarlo. Varias explosiones seguidas siguen siendo peligrosas. Se probó un enemigo de 2782 PV frente a los ocho héroes. En Chromium local se preparó un enemigo con ese afijo en el primer combate del Carcelero y se comprobó la cifra en la ayuda y en la ficha a 1280 × 720 y 1920 × 1080.
- **BAL-106.** Piromante y Tirador espacian sus anuncios. El primero puede atacar al crear terreno y el segundo dispone de un tiro normal si nadie queda en el área. El Forjador prioriza avanzar y atacar cuando hay una víctima al alcance de su movimiento y martillo.
- **TEC-516.** Las variantes B y C de telemetría reducen también los PV de los comunes de Catacumbas un 20 % y un 30 %. Se quitó la marca de fallo esperado y se comprueban las tres variantes.
- **Pendiente técnico de 1.0.05.** Eco conserva el daño del disparo original del Pistolero. Con el tambor vacío, 14 de daño generan una réplica de 7 incluso si recarga antes de su siguiente turno.

| Enemigo | Daño por turno antes | Ahora |
| --- | ---: | ---: |
| Arquero óseo de Z1 | 6,30 | 6,30 |
| Piromante | 0,00 | 8,10 |
| Tirador de ceniza | 6,50 | 7,20 |
| Forjador caído | 12,48 | 9,60 |

Sesenta combates por enemigo, diez turnos cada uno, distancia inicial de dos a seis casillas y blanco inmóvil sin armadura. Incluye quemadura. El Forjador pega menos que antes por el ajuste de potencia de Z3 y sigue por encima del Arquero óseo. Este ensayo aislado no mide el apoyo del Forjador a otros enemigos ni las decisiones de esquiva.

## Reproducción

Se ejecutaron las 71 pruebas focalizadas y la validación de publicación con 1895 pruebas aprobadas, dos simulaciones opcionales omitidas y compilación correcta. Vite mantiene el aviso sobre paquetes grandes.

Ejecutar desde la raíz con las dependencias instaladas. Para la línea de base hay que usar el código de `08c7ebc` con los guiones de esta fase en la misma ruta. Cada ejecución escribe JSONL en el directorio temporal del sistema, bajo `rda106-<etiqueta>`. El resumen se genera desde la versión nueva, en la misma máquina.

```sh
# Antes, con RDA_EXHAUSTIVO=1 para mantener todas las variantes del guion original
node docs/evidencia/RDA_1_0_06/simular.cjs antes greedy 30
node docs/evidencia/RDA_1_0_06/simular.cjs antesIA champ 100
# Después, sin RDA_EXHAUSTIVO
node docs/evidencia/RDA_1_0_06/simular.cjs final greedy 30
node docs/evidencia/RDA_1_0_06/simular.cjs finalIA champ 100
node docs/evidencia/RDA_1_0_06/simular.cjs grupos champ 6 2000 barbaro+pistolero,zorro+carcelero,arquitecto+arquero,esferas+acechador
node docs/evidencia/RDA_1_0_06/simular.cjs trios champ 3 3000 barbaro+pistolero+carcelero,zorro+arquitecto+arquero,esferas+acechador+barbaro
node docs/evidencia/RDA_1_0_06/simular.cjs cuartetos champ 3 4000 barbaro+pistolero+carcelero+zorro,esferas+acechador+arquitecto+arquero
node docs/evidencia/RDA_1_0_06/simular.cjs fuerte fuerte 2 1000 carcelero,arquitecto
node docs/evidencia/RDA_1_0_06/resumir.cjs antes final antesIA finalIA grupos trios cuartetos
node node_modules/vite-node/vite-node.mjs docs/evidencia/RDA_1_0_06/medir.ts
```

El simulador reutiliza los guiones de 1.0.01. Para acelerar el bot voraz se omiten opciones que la habilidad no lee, como la región corporal en golpes que no ejecutan Sacrificio. La variable `RDA_EXHAUSTIVO=1` desactiva esa optimización. Las decisiones de la IA de campeón son las del motor.
