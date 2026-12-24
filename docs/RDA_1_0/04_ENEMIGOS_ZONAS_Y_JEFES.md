# 04 · Enemigos, zonas y jefes

RDA 1.0.01 · SHA auditado `03366be`. Datos leídos del catálogo activo y de combates generados con `buildFight`. **Nada de este informe se ha comprobado en navegador ni con jugadores humanos.**

## Cuadro resumen

| Aspecto | Estado | Conclusión | Incidencias |
| --- | --- | --- | --- |
| Acceso a las cuatro zonas | 🟢 | Todas forman parte de la expedición | — |
| Enemigos definidos e inaccesibles | 🟢 | Ninguno entre comunes, élites y jefes | — |
| Comportamiento de la IA | 🟡 | Funciona; tres enemigos de Z3 amenazan poco | RDA-BAL-106 |
| Afijos | 🔴 | Explosivo mata de un golpe; Escindido puede colgar | RDA-BAL-102, RDA-BUG-101 |
| Escalado entre zonas | 🟠 | La vida se dispara en Z3 y Z4 | RDA-BAL-103 |
| Variedad | 🟡 | Menor en el Abismo | RDA-CONT-110 |
| Mecánicas de jefe | 🟡 | Los ocho tienen reglas propias; sin validar en juego | RDA-BAL-105, RDA-CONT-107 |
| Desenlace | 🟡 | Una frase genérica | RDA-CONT-104 |
| Arte de Z1 y Z2 | 🟢 | Hojas animadas propias | — |
| Arte de Z3 y Z4 | 🔴 | Casi todo son siluetas por código | RDA-ART-500, RDA-ART-501 |

## Zonas

| Zona | Salas | Combates por ruta | Élites por ruta | Comunes | Élites y jefes |
| --- | --- | --- | --- | --- | --- |
| 1 · Las Catacumbas Olvidadas | 9 | 3-4 | 0-1 | 11 | 2 y 2 |
| 2 · El Bosque Corrompido | 11 | 3-5 | 0-2 | 9 | 2 y 2 |
| 3 · Las Ruinas de Ceniza | 13 | 4-6 | 0-3 | 8 | 2 y 2 |
| 4 · El Abismo | 11 | 4-6 | 0-2 | 6 | 2 y 2 |

La penúltima sala es siempre descanso y la última, el jefe. Las reglas de zona se aplican en combates normales y élite, **no en los de jefe** (RDA-CONT-107).

- **Catacumbas:** charcos, fosos y anuncios. Es la zona más variada.
- **Bosque:** espinas, telarañas y raíces.
- **Ruinas:** fuego en el suelo, braseros y núcleos. Aquí aparece el fallo de la Salamandra.
- **Abismo:** fracturas, portales y singularidades; el Mímico imita según la clase.

## Catálogo

PV base, antes de escalar. PA/PM y armadura son los del catálogo. Todos los comunes y élites de la tabla aparecieron en los combates generados.

### Zona 1

| Enemigo | PV | PA/PM | Arm. | Rol y rasgos |
| --- | --- | --- | --- | --- |
| Limo de osario | 20 | 3/2 | 0 | Cuerpo a cuerpo · deja charco |
| Murciélago de cripta | 13 | 3/5 | 0 | Cuerpo a cuerpo móvil |
| Esqueleto guardián | 24 | 3/3 | 1 | Cuerpo a cuerpo · escudo |
| Acólito hereje | 19 | 5/2 | 0 | Distancia · alza cadáveres |
| Arquero óseo | 17 | 3/2 | 0 | Distancia |
| Necrófago | 30 | 3/3 | 1 | Cuerpo a cuerpo · devora |
| Espectro | 22 | 3/4 | 0 | Cuerpo a cuerpo · atraviesa y caza |
| Momia del osario | 36 | 3/2 | 1 | Cuerpo a cuerpo · regenera |
| Calavera ígnea | 14 | 3/5 | 0 | Cuerpo a cuerpo · explota |
| Sepulturero | 26 | 4/3 | 1 | Distancia · cepos |
| Gárgola | 34 | 3/3 | 3 | Cuerpo a cuerpo · espinas |
| **Caballero sepulcral** (élite) | 70 | 6/3 | 2 | Cuerpo a cuerpo |
| **Abominación de huesos** (élite) | 80 | 6/3 | 1 | Devora y se divide |

### Zona 2

| Enemigo | PV | PA/PM | Arm. | Rol y rasgos |
| --- | --- | --- | --- | --- |
| Lobo corrupto | 30 | 3/5 | 0 | Cuerpo a cuerpo · manada |
| Araña de zarza | 26 | 3/4 | 0 | Cuerpo a cuerpo · charco |
| Tejedora | 24 | 3/2 | 0 | Distancia |
| Chamán de esporas | 27 | 3/2 | 0 | Distancia |
| Ent podrido | 56 | 3/2 | 2 | Cuerpo a cuerpo · escudo |
| Hongo hinchado | 34 | 3/2 | 0 | Cuerpo a cuerpo · se divide |
| Pantera sombría | 30 | 3/4 | 0 | Cuerpo a cuerpo · aparece junto a la presa |
| Zarzal andante | 44 | 3/2 | 2 | Cuerpo a cuerpo · espinas |
| Druida corrupto | 28 | 4/2 | 0 | Distancia · regenera |
| **Lobo alfa** (élite) | 100 | 6/5 | 1 | Manada y escudo |
| **Reina de la zarza** (élite) | 95 | 6/4 | 1 | Charco y cepos |

### Zona 3

| Enemigo | PV | PA/PM | Arm. | Rol y rasgos |
| --- | --- | --- | --- | --- |
| Sabueso de ceniza | 34 | 3/5 | 0 | Cuerpo a cuerpo · manada |
| Ceniciento | 46 | 3/3 | 2 | Cuerpo a cuerpo · devora, acumula ira |
| Piromante | 30 | 3/2 | 0 | Distancia · anuncia incendio |
| Gólem de escoria | 72 | 3/2 | 3 | Cuerpo a cuerpo · charco y escudo |
| Salamandra | 26 | 3/4 | 0 | Cuerpo a cuerpo · núcleo explosivo |
| Forjador caído | 52 | 3/3 | 2 | Cuerpo a cuerpo · furia y escudo |
| Tirador de ceniza | 30 | 4/3 | 0 | Distancia · cepos, anuncia disparo |
| Ascua viva | 40 | 3/3 | 0 | Cuerpo a cuerpo · se divide y regenera |
| **Verdugo de ceniza** (élite) | 130 | 6/3 | 3 | Escudo; ejecución anunciada |
| **Inquisidor de ceniza** (élite) | 115 | 6/3 | 2 | Distancia · furia y cepos |

### Zona 4

| Enemigo | PV | PA/PM | Arm. | Rol y rasgos |
| --- | --- | --- | --- | --- |
| Errante del vacío | 38 | 3/4 | 0 | Cuerpo a cuerpo · aparece, atraviesa y caza |
| Ojo del abismo | 34 | 3/2 | 0 | Distancia |
| Devorador | 62 | 3/3 | 2 | Cuerpo a cuerpo · devora y se enfurece |
| Heraldo del vacío | 40 | 4/2 | 1 | Distancia |
| Larva abisal | 30 | 3/4 | 0 | Cuerpo a cuerpo · se divide y explota |
| Guardián rúnico | 70 | 3/2 | 4 | Cuerpo a cuerpo · espinas y escudo |
| **Centinela del Vacío** (élite) | 150 | 6/3 | 3 | Escudo y regenera |
| **Mímico de runas** (élite) | 120 | 6/4 | 2 | Aparece; espinas; imita |

**Otros.** Los objetivos de jefe (sello, raíz, puesto de caza, brasero de la Pira, válvula, fragmento y alma caída) aparecen en su combate. Pilar, brote, brasero y obelisco están asignados a la segunda fase de cuatro jefes. Los aliados (mercenario, lobo leal, paladín caído y otros) dependen de eventos y no salieron en combates normales; la Jaula es inalcanzable según RDA-CONT-514.

**Afijos (13):** Ardiente, Vampírico, Blindado, Veloz, Enorme, Venenoso, Reflejante, Regenerador, Explosivo, Fantasmal, Furioso, Escindido y Trampero. Solo se han medido Explosivo y Escindido. En el Abismo Escindido está excluido fuera de los combates de jefe.

### El problema de Explosivo

Un héroe a vida completa remata en contacto a un enemigo Explosivo:

| Zona | Mata en normales | Mata en élites | Daño máximo visto |
| --- | --- | --- | --- |
| 1 | 0 de 41 | 1 de 32 | 65 |
| 2 | 0 de 53 | 11 de 44 | 126 |
| 3 | 7 de 91 | 34 de 60 | 239 |
| 4 | 53 de 105 | 52 de 69 | 423 |

## IA: daño por turno

Medido con el bot de las pruebas, que se mueve poco. Fuera de combates de jefe.

| Enemigo | Daño por turno | Turnos sin daño |
| --- | --- | --- |
| Piromante | 2,3 | 85 % |
| Arquero óseo (Z1, referencia) | 4,0 | 41 % |
| Forjador | 4,5 | 72 % |
| Tirador | 6,5 | 58 % |
| Sabueso | 14,4 | 5 % |
| Verdugo | 24,0 | 51 % |
| Centinela | 27,6 | 9 % |

Sin placaje, mantener la distancia frente a enemigos lentos es gratis hasta la ronda 30. Es un riesgo de juego pasivo deducido del código, no medido.

## Dificultad y duración

### Vida de los jefes

| Jefe | 1 jugador | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Prior Hueco | 166 | 299 | 471 | 568 |
| Plañidera | 159 | 287 | 452 | 545 |
| Madre Raíz | 561 | 870 | 1228 | 1481 |
| Cazador Silvano | 530 | 822 | 1160 | 1399 |
| Rey Calcinado | 1128 | 1650 | 2238 | 2699 |
| Fundidora | 1081 | 1582 | 2145 | 2587 |
| Devorador de Runas | 2394 | 3402 | 4498 | 5424 |
| Eco de los Caídos | 2170 | 3083 | 4076 | 4915 |

### Rondas y victorias del bot voraz

Dos semillas por casilla (una en algunas). Se muestran rondas medias y victorias.

| Encuentro | 1 jugador | 2 jugadores | 4 jugadores |
| --- | --- | --- | --- |
| Z2 combate inicial | 1,5 · 2/2 | 1,5 · 2/2 | 2 · 2/2 |
| Z2 combate avanzado | 4,5 · 0/2 | 6 · 2/2 | 4,5 · 2/2 |
| Z3 combate inicial | 2,5 · 2/2 | 2,5 · 2/2 | 3,5 · 2/2 |
| Z3 combate avanzado | 6 · 0/2 | 8,5 · 2/2 | 8,5 · 0/2 |
| Z4 combate inicial | 2 · 1/1 | 2 · 1/1 | 4 · 1/1 |
| Z4 combate avanzado | 4 · 0/2 | 6 · 0/2 | 5 · 0/2 |
| Z1 élite | 4,5 · 1/2 | 2,5 · 2/2 | 3,5 · 2/2 |
| Z2 élite | 5 · 0/2 | 6 · 2/2 | 7 · 2/2 |
| Z3 élite | 3 · 0/2 | 7,5 · 0/2 | 8 · 0/2 |
| Prior | 4 · 0/2 | 10 · 1/2 | 12 · 2/2 |
| Plañidera | 5,5 · 0/2 | 6,5 · 0/2 | 12,5 · 0/2 |
| Madre Raíz | 2 · 0/2 | 5,5 · 0/2 | 15 · 0/2 |
| Cazador | 5 · 0/2 | 10 · 1/2 | 13 · 1/2 |
| Rey Calcinado | 3 · 0/2 | 5 · 0/2 | 7 · 0/2 |
| Fundidora | 2,5 · 0/2 | 4,5 · 0/2 | 8 · 0/2 |

Contra los jefes de la Zona 4 perdió los 11 combates, en 2 a 6 rondas. El equipo simulado es aproximado y el bot no juega los objetivos: estas cifras señalan dónde calibrar, **no son tasas de victoria reales**.

## Jefes

Datos comunes: uno de los dos jefes de la zona se elige por azar; la segunda fase llega al 50 % de vida; el ataque especial se anuncia antes de golpear. La recompensa incluye reliquia, runa, oro y curación; tras el jefe final termina la partida. Los sprites se han comprobado en los archivos.

| Jefe | Formato | Objetivo exclusivo | Anuncio y contrajuego | Segunda fase | Arte |
| --- | --- | --- | --- | --- | --- |
| **Prior Hueco** (Z1) | Con escoltas | 3-4 sellos: cada uno quita 15 % del daño | Cruz sobre el grupo: separarse | Coloso del Osario: pilares que lo curan | 🟢 dos fases |
| **Plañidera** (Z1) | Oleadas; llega en ronda 5 | — | Línea: salir o cubrirse. Después, anillo: alejarse | Gime a su alrededor | 🟢 dos fases |
| **Madre Raíz** (Z2) | Con escoltas | 4 raíces: protegen y regeneran | Cuadro que inmoviliza: salir | Brotes sanadores | 🟢 dos fases |
| **Cazador Silvano** (Z2) | Con escoltas | 2-3 puestos: se oculta junto a ellos | Línea a la presa marcada: cubrirse | Salta sobre el más frágil | 🟢 dos fases |
| **Rey Calcinado** (Z3) | Oleadas; llega en ronda 5 | 2-3 braseros que avivan el fuego | Dos cruces: salir | Braseros que lo curan | 🔴 silueta |
| **Fundidora** (Z3) | Con escoltas | 2-3 válvulas que cortan la colada | Anillo: alejarse y volver, queda Expuesta | Se enfurece | 🔴 silueta |
| **Devorador de Runas** (Z4) | Con escoltas | 2-3 fragmentos que puede comerse | Cuadro que quita escudos: salir | Obeliscos que lo curan | 🔴 silueta |
| **Eco de los Caídos** (Z4) | Oleadas; llega en ronda 5 | 2-3 almas caídas | Estalla donde están los héroes: moverse | Ecos que lo curan | 🔴 silueta |

- **Escalado cooperativo:** crecen la vida del jefe, de las escoltas y de los objetivos; con cuatro jugadores hay una escolta más en los jefes con escoltas.
- **Bloqueos:** ninguno propio de un jefe. Los fallos RDA-BUG-100 y RDA-BUG-101 pueden darse también en ellos.
- **Protección:** los objetivos reducen el daño como máximo un 60 %; nunca hay inmunidad por esa vía. El Cazador sí queda inalcanzable una ronda mientras conserva puestos.

## ¿Es un clímax el final?

**En mecánicas, sí sobre el papel.** Los dos jefes finales tienen reglas propias y segunda fase. **En presentación, no:** ambos son siluetas generadas por código, y la victoria muestra la frase «La última runa se enciende. El Abismo calla… por ahora», igual para los dos. El texto escrito para cada uno no llega a la pantalla (RDA-CONT-104).

## Cobertura y límites

- **Comprobado por script:** catálogo, presencia en encuentros, vida por grupo, Explosivo, Escindido, daño por turno y duración con bots.
- **Solo revisión estática:** mecánicas y fases de jefe, recompensas, reglas de zona y pantalla final.
- **⚪ Sin verificar:** juego en navegador, legibilidad de los anuncios, dificultad con personas, combates especiales de evento (RDA-BAL-111), los otros 11 afijos y las Némesis.
- Las muestras de duración son de una o dos semillas por casilla. Se descartó una medición de daño sostenido por no ser fiable.
