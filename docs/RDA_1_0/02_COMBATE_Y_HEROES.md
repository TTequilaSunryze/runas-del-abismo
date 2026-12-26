# 02 · Combate y héroes

**Actualización [RDA 1.0.05](FASE_05_RUNAS_MEJORAS_RELIQUIAS.md) · `4abb59b`.** Resueltas las trece incidencias de runas, mejoras y reliquias. El resto del documento describe la versión auditada.

**Resumen.** Los ocho héroes jugables tienen kit completo. Las 72 habilidades, las 24 evoluciones y las 72 runas exclusivas producen efecto. El fallo principal está en la capa común: en cinco héroes, siete runas genéricas y hasta cinco mejoras no hacen nada (RDA-BUG-201, RDA-BUG-202). En equilibrio, Varkhan destaca con claridad en el simulador (RDA-BAL-207).

| Apartado | Estado | Evidencia y método |
|---|---|---|
| Habilidades de los 8 héroes | 🟢 72 de 72 lanzan y tienen efecto | Ejecución por script (`spells.ts`) |
| Evoluciones | 🟡 24 de 24 actúan; 3 no sirven en solitario | Script (`evo.ts`, `evo2.ts`); RDA-BAL-206 |
| Runas y mejoras comunes en los héroes | 🔴 nulas en 5 héroes | Script (`matrix.ts`); RDA-BUG-201 y 202 |
| Equilibrio entre héroes | 🟡 Varkhan muy por encima | Simulador del coordinador; RDA-BAL-207 |
| Bendiciones de clase | ⚫ inaccesibles en partidas nuevas | Lectura de `blessingPool` |
| Arte de héroes | 🟠 desigual; Varkhan sin animación de acción | Revisión estática; RDA-ART-504 y 210 |
| Paneles de combate | 🟢 6 paneles propios y 2 contadores generales | Revisión estática |

## Motor de combate

Métodos: lectura del código, combates generados con `buildFight` y ejecutados por script, y la `Session` real con transporte simulado. **No se ha comprobado en navegador.**

### Estado

| Aspecto | Estado | Evidencia | Incidencias |
| --- | --- | --- | --- |
| Iniciativa, turnos, PA y PM | 🟢 | Fuzzer sin PA/PM negativos ni turnos de unidades muertas | — |
| Movimiento, ocupación y límites del tablero | 🟢 | Sin unidades fuera, superpuestas o sobre obstáculos | — |
| Línea de visión | 🟢 | Simétrica en 589.802 pares de casillas | — |
| Acciones ilegales | 🟢 | Más de 11.000 intentos rechazados sin cambiar el estado | — |
| Final del combate | 🔴 | Se cuelga en un caso reproducible del Acechador | RDA-BUG-100 |
| Copias de enemigos escindidos | 🔴 | Comparten estado y pueden detener el turno | RDA-BUG-101 |
| Determinismo con la misma semilla | 🟢 | Sin diferencias en 386 repeticiones | — |
| Igualdad tras guardar y cargar | 🟡 | 5 divergencias en 313 combates, todas con escindidos | RDA-BUG-101 |
| Previsualización sin efectos | 🟢 | Ninguna cambió el estado ni el azar | — |
| Previsión frente a resultado | 🟡 | Buena en general, con lagunas | RDA-UX-108 |
| Explosión al morir | 🔴 | Hasta 423 de daño a un héroe de 90 PV | RDA-BAL-102 |
| Límite de duración | 🟢 | Ningún combate del fuzzer quedó sin terminar; máximo, ronda 33 | — |

### Reglas activas que conviene conocer

- El orden alterna aliados y enemigos; las invocaciones entran al final.
- Desde la ronda 20 se acaban escudos y curas automáticos. Desde la 30 el Abismo daña a todos cada turno, cada vez más.
- Los estados descuentan al empezar el turno de quien los sufre. Lentitud de un turno sí resta PM antes de caducar.
- **No hay placaje ni huida.** Alejarse de un enemigo no cuesta PM extra, aunque AGENTS.md y el GDD lo citen (RDA-TEC-109).
- Las resistencias elementales están apagadas.

### Fuzzer

Unos 2.600 combates en las cuatro zonas, normales, élite y jefe, con las ocho clases y de 1 a 4 jugadores: más de 70.000 lanzamientos y 31.000 movimientos. Halló las dos excepciones de esta sección.

### Previsión frente a daño real (sin reliquias ni runas)

| Habilidad | Casos | Igual (±1) | Motivo principal de la diferencia |
| --- | --- | --- | --- |
| Lanza (Arquitecto) | 526 | 95 % | Críticos |
| Fusión (Pistolero) | 918 | 98 % | Protección de jefe |
| Pulso astral (Tejedora) | 92 | 95 % | Críticos |
| Disparo (Pistolero) | 1299 | 87 % | Críticos |
| Colapso (Tejedora) | 608 | 78 % | Predice golpes que no llegan |
| Flecha perforante (Arquero) | 408 | 57 % | Críticos y armadura no descontada |

La cifra del tablero es la que se desvía. El globo de ayuda ejecuta el lanzamiento real sobre una copia, con el azar verdadero.

### Cobertura y límites

- El fuzzer juega al azar: encuentra roturas, no valora si el combate es divertido o justo.
- Los eventos de combate, el duelo y las salas creadas no se han pasado por el fuzzer.
- La causa exacta del desvío de Colapso y de la Flecha perforante no se ha aislado.

## Plantel

Hay **ocho héroes jugables** y cuatro clases heredadas ocultas (`guerrero`, `mago`, `picaro`, `clerigo`, con `hidden: true`), que solo existen para partidas antiguas. Todos los héroes empiezan con 3 habilidades y aprenden hasta 3 más de un grupo de 6.

### Rendimiento medido

Daño medio por turno, con el kit inicial de tres habilidades, en tres turnos contra objetivos inmóviles con 2 de armadura. Es una **cota inferior**: se queda con la mejor de 90 secuencias aleatorias por turno y con el mejor de tres repartos de 8 runas elegidos al azar. Sirve para ver magnitudes, no para ordenar héroes con diferencias pequeñas. Ocho runas es lo que se reúne en una expedición completa.

| Héroe | Un objetivo, sin runas | Un objetivo, 8 runas | Aumento | Tres objetivos, sin runas | Supera al jefe de la Zona 1 (bot, solitario) |
|---|---|---|---|---|---|
| Hechicera Zorro | 49 | 105 | ×2.1 | 50 | 2/30 |
| Tejedora de Esferas | 43 | 67 | ×1.6 | 90 | 4/30 |
| Acechador de Sombras | 48 | 72 | ×1.5 | 48 | 3/30 |
| Carcelero de Almas | 43 | 57 | ×1.3 | 43 | 1/30 |
| Varkhan | 52 | 101 | ×1.9 | 190 | 17/30 |
| Arquitecto Rúnico | 37 | 103 | ×2.8 | 48 | 6/30 |
| Pistolero Arcano | 49 | 114 | ×2.3 | 85 | 0/30 |
| Arquero | 48 | 48 | ×1.0 | 74 | 11/30 |

La última columna procede del simulador de expediciones del coordinador (modo `greedy`, 30 semillas). El bot no maneja igual de bien a todas las clases: las de preparación pueden salir perjudicadas. La supervivencia no se midió por separado.

## Fichas de héroe

### Hechicera Zorro (`zorro`) · 🟡

| Aspecto | Detalle |
|---|---|
| Rol | Alquimista de estados: los aplica y los convierte en efectos inmediatos |
| Atributos | 60 PV · armadura 0 · crítico 8 · 6 PA · 3 PM · iniciativa 15 |
| Mecánica exclusiva | Transmutación: consume Quemadura (daño), Ralentización (inmoviliza), Veneno (contagia) o Vulnerabilidad (16 de daño) |
| Recurso | Contador de Resonancia 0-3 |
| Pasiva | Resonancia espiritual: la primera transmutación del turno devuelve 1 PA; cada tercera potencia el siguiente ataque directo (+8) |
| Habilidades iniciales | `z2_llama`, `z2_transmutacion`, `z2_paso` |
| Habilidades aprendibles | `z2_espejo`, `z2_maldicion`, `z2_fuego`, `z2_fractura`, `z2_danza`, `z2_eclipse` |
| Evoluciones | Pulso resonante, Contagio del umbral, Eco del eclipse |
| Facilidad de uso | Media |
| Profundidad | Alta |
| Fortalezas | Alcance 5, control y reembolso de PA |
| Debilidades | Depende de tener un estado que gastar; el golpe directo es bajo |
| Papel en cooperativo | Estados que aplica al resto del grupo; Espejo purifica aliados |
| Errores y runas | Ignora 7 runas genéricas; Certero y elementales nulos (5 de 9 mejoras básicas) |
| Arte y efectos | Hoja propia (celdas de 128 px) con 12 animaciones; VFX `foxFx.ts`. Escala distinta a los héroes de rejilla |
| Panel de combate | Panel «Alquimia espiritual», con efecto previsto por estado |
| Escalado con 8 runas (un objetivo) | ×2.1 sobre el mismo kit sin runas (cota inferior) |
| Pendiente para 1.0 | RDA-BUG-201, 202 y 203; unificar escala del arte (210) |

### Tejedora de Esferas (`esferas`) · 🟢

| Aspecto | Detalle |
|---|---|
| Rol | Controladora de posición con esferas que atraviesan, atraen y chocan |
| Atributos | 60 PV · armadura 0 · crítico 5 · 6 PA · 4 PM · iniciativa 12 |
| Mecánica exclusiva | Esferas en el tablero (máx. 3, 3 turnos) que se empujan y estallan al chocar |
| Recurso | Esferas activas |
| Pasiva | Resonancia cinética: dos esferas que chocan hacen 24 en área |
| Habilidades iniciales | `o2_pulso`, `o2_impulso`, `o2_colapso` |
| Habilidades aprendibles | `o2_rebote`, `o2_singularidad`, `o2_intercambio`, `o2_fragmentacion`, `o2_orbita`, `o2_supernova` |
| Evoluciones | Colisionadora, Gravitacional, Orbital |
| Facilidad de uso | Baja |
| Profundidad | Muy alta |
| Fortalezas | Muy buena contra grupos |
| Debilidades | Arranque lento contra un solo objetivo; turnos de preparación |
| Papel en cooperativo | Atrae enemigos para el área de otros |
| Errores y runas | Los daños especiales (Impulso, Colapso, Supernova) son fijos: no crecen con Potenciado |
| Arte y efectos | Lámina de rejilla, paso y muerte propios; esferas con lámina propia |
| Panel de combate | Contador de esferas en el HUD general; sin panel propio |
| Escalado con 8 runas (un objetivo) | ×1.6 sobre el mismo kit sin runas (cota inferior) |
| Pendiente para 1.0 | Prueba humana de dificultad de uso; nada bloqueante |

### Acechador de Sombras (`acechador`) · 🟡

| Aspecto | Detalle |
|---|---|
| Rol | Asesino que programa ataques en sombras y los detona |
| Atributos | 60 PV · armadura 0 · crítico 8 · 6 PA · 3 PM · iniciativa 16 |
| Mecánica exclusiva | Sombras vacías que guardan ataques; Hora del ocaso los ejecuta |
| Recurso | Sombras (3 turnos) |
| Pasiva | Ataque desde lo imposible: dos sombras sobre el mismo enemigo, +8; la primera emboscada da 1 PM |
| Habilidades iniciales | `s2_incision`, `s2_presencia`, `s2_ocaso` |
| Habilidades aprendibles | `s2_reflejo`, `s2_paso`, `s2_corte`, `s2_lluvia`, `s2_errante`, `s2_sentencia` |
| Evoluciones | La muerte anticipada, Ejército de nadie, Eclipse perpetuo |
| Facilidad de uso | Baja |
| Profundidad | Muy alta |
| Fortalezas | Picos altos y ataque a distancia sin exponerse |
| Debilidades | Preparar cuesta PA; la explosión directa es media |
| Papel en cooperativo | Funciona solo; sin apoyo a aliados |
| Errores y runas | Ignora 6 runas genéricas; las 4 mejoras elementales son nulas (4 de 8) |
| Arte y efectos | Lámina de rejilla, paso, muerte y sombra propios |
| Panel de combate | Panel propio de sombras |
| Escalado con 8 runas (un objetivo) | ×1.5 sobre el mismo kit sin runas (cota inferior) |
| Pendiente para 1.0 | RDA-BUG-201, 202 y 203 |

### Carcelero de Almas (`carcelero`) · 🟡

| Aspecto | Detalle |
|---|---|
| Rol | Soporte y control que captura almas y las gasta |
| Atributos | 60 PV · armadura 1 · crítico 5 · 6 PA · 4 PM · iniciativa 9 |
| Mecánica exclusiva | Marcar y extraer almas vitales, atormentadas o protectoras (máx. 3) |
| Recurso | Almas |
| Pasiva | Guardián del purgatorio: un alma inicial y captura al morir un marcado |
| Habilidades iniciales | `k2_cadena`, `k2_liberacion`, `k2_siega` |
| Habilidades aprendibles | `k2_pacto`, `k2_guadana`, `k2_redencion`, `k2_destino`, `k2_prision`, `k2_juicio` |
| Evoluciones | Pacto de segunda vida, Guardián de las puertas, Rey del purgatorio |
| Facilidad de uso | Media |
| Profundidad | Alta |
| Fortalezas | Cura, protege y transfiere daño |
| Debilidades | Daño bajo y limitado por turno (Cadena 2, Siega 1) |
| Papel en cooperativo | El más dependiente del grupo: Pacto, Redención, Puertas y Segunda vida |
| Errores y runas | Ignora 7 runas genéricas; 10 de 15 mejoras básicas nulas; en solitario pierde 1 hechizo y 2 evoluciones (RDA-BAL-206) |
| Arte y efectos | Lámina de rejilla, paso y muerte propios; VFX `prisonFx.ts`; sin fila de daño recibido |
| Panel de combate | Panel «Prisión de condenados» |
| Escalado con 8 runas (un objetivo) | ×1.3 sobre el mismo kit sin runas (cota inferior) |
| Pendiente para 1.0 | RDA-BUG-201, 202 y 203; RDA-BAL-206 |

### Varkhan (`barbaro`) · 🟡

| Aspecto | Detalle |
|---|---|
| Rol | Cuerpo a cuerpo que sacrifica partes del cuerpo para mutar |
| Atributos | 60 PV · armadura 1 · crítico 5 · 6 PA · 3 PM · iniciativa 11 |
| Mecánica exclusiva | Sacrificio de Brazos, Piernas, Torso y Corazón (6 PV cada uno); con las cuatro, Avatar del Abismo |
| Recurso | Vida y mutaciones |
| Pasiva | Instinto de supervivencia: cada golpe cura 4 PV; el remate, 2 más por parte sacrificada |
| Habilidades iniciales | `b2_desgarrar`, `b2_embestida`, `b2_sacrificio` |
| Habilidades aprendibles | `b2_mandibula`, `b2_salto`, `b2_espinas`, `b2_rugido`, `b2_hemorragia`, `b2_catastrofe` |
| Evoluciones | Hambre insaciable, Cazador primigenio, El último titán |
| Facilidad de uso | Alta |
| Profundidad | Media |
| Fortalezas | El mayor daño a grupos con diferencia; se cura al golpear |
| Debilidades | Alcance corto; expuesto a control |
| Papel en cooperativo | Provoca y absorbe; atrae los golpes |
| Errores y runas | Ignora 6 runas genéricas; 10 de 13 mejoras básicas nulas |
| Arte y efectos | Arte nuevo de alta resolución, pero sin animaciones de acción y con 3 vistas estáticas (RDA-ART-504); VFX `barbarianFx.ts` |
| Panel de combate | Panel de mutaciones con selección de parte |
| Escalado con 8 runas (un objetivo) | ×1.9 sobre el mismo kit sin runas (cota inferior) |
| Pendiente para 1.0 | RDA-BUG-201, 202 y 203; RDA-BAL-207; RDA-ART-504 |

### Arquitecto Rúnico (`arquitecto`) · 🟡

| Aspecto | Detalle |
|---|---|
| Rol | Estratega de zona que conecta nodos en una red |
| Atributos | 60 PV · armadura 1 · crítico 5 · 6 PA · 3 PM · iniciativa 9 |
| Mecánica exclusiva | Nodos conectados en línea (máx. 4, 3 turnos) que se activan como red |
| Recurso | Nodos |
| Pasiva | Geometría Bélica: +4 de escudo junto a la red; primera activación del turno potenciada |
| Habilidades iniciales | `a2_inscripcion`, `a2_lanza`, `a2_bastion` |
| Habilidades aprendibles | `a2_pulso`, `a2_sobrecarga`, `a2_transposicion`, `a2_ciudadela`, `a2_sello`, `a2_prisma` |
| Evoluciones | Núcleo inestable, Fortaleza viviente, Geometría imposible |
| Facilidad de uso | Baja |
| Profundidad | Muy alta |
| Fortalezas | Área, escudos y gran crecimiento con runas |
| Debilidades | Necesita turnos de preparación y espacio |
| Papel en cooperativo | Escudos en red para el grupo |
| Errores y runas | Fortaleza viviente y la runa Protectora no sirven en solitario (RDA-BAL-206); texto de la pasiva inexacto (RDA-UX-208) |
| Arte y efectos | Lámina de rejilla, paso y muerte propios |
| Panel de combate | Contador de nodos en el HUD general; sin panel propio |
| Escalado con 8 runas (un objetivo) | ×2.8 sobre el mismo kit sin runas (cota inferior) |
| Pendiente para 1.0 | RDA-BAL-206; RDA-UX-208 |

### Pistolero Arcano (`pistolero`) · 🟢

| Aspecto | Detalle |
|---|---|
| Rol | Tirador que carga balas elementales y las fusiona |
| Atributos | 60 PV · armadura 0 · crítico 12 · 6 PA · 4 PM · iniciativa 17 |
| Mecánica exclusiva | Tambor ordenado de hasta 4 balas; seis fusiones distintas |
| Recurso | Munición |
| Pasiva | Improvisación arcana: dos balas iniciales; fusionar elementos distintos da 1 PM |
| Habilidades iniciales | `p2_disparo`, `p2_recarga`, `p2_fusion` |
| Habilidades aprendibles | `p2_camara`, `p2_giro`, `p2_paso`, `p2_ruptura`, `p2_reaccion`, `p2_ultima` |
| Evoluciones | Corazón de pólvora, Fantasma del gatillo, Tambor imposible |
| Facilidad de uso | Media |
| Profundidad | Alta |
| Fortalezas | Gran crecimiento con runas contra un objetivo; todas las genéricas le funcionan |
| Debilidades | Una fusión y una recarga por turno; frágil |
| Papel en cooperativo | Debilita y propaga estados |
| Errores y runas | Sin fallos detectados; 0/30 en el simulador, que puede deberse al bot |
| Arte y efectos | Lámina de rejilla, paso y muerte propios; VFX `drumFx.ts`; sin fila de daño recibido |
| Panel de combate | Panel de tambor |
| Escalado con 8 runas (un objetivo) | ×2.3 sobre el mismo kit sin runas (cota inferior) |
| Pendiente para 1.0 | Confirmar su rendimiento con partidas humanas |

### Arquero (`arquero`) · 🟡

| Aspecto | Detalle |
|---|---|
| Rol | Tirador de trayectorias: perfora, rebota e intercepta |
| Atributos | 60 PV · armadura 0 · crítico 10 · 6 PA · 3 PM · iniciativa 15 |
| Mecánica exclusiva | Rebote en obstáculos y línea vigilada que golpea al primero que entre |
| Recurso | Ninguno; líneas activas |
| Pasiva | Geometría letal: el primer tiro táctico del ciclo hace 6 más |
| Habilidades iniciales | `r2_perforante`, `r2_rebote`, `r2_ejecucion` |
| Habilidades aprendibles | `r2_parabolica`, `r2_anclaje`, `r2_salto`, `r2_bifurcada`, `r2_arrastre`, `r2_horizonte` |
| Evoluciones | Más allá del horizonte, Geometría trascendente, Cazador omnipresente |
| Facilidad de uso | Media |
| Profundidad | Alta |
| Fortalezas | El mayor alcance; castiga enemigos alineados; segundo en el simulador |
| Debilidades | Rebote depende del mapa; daño directo medio |
| Papel en cooperativo | Cubre pasillos para el grupo |
| Errores y runas | Ignora 7 runas genéricas; 10 de 15 mejoras básicas nulas; Línea de ejecución no muestra su daño |
| Arte y efectos | Hoja propia de 64 px, la de menor resolución; VFX `archeryFx.ts` |
| Panel de combate | Panel «Balística imposible» |
| Escalado con 8 runas (un objetivo) | ×1.0 sobre el mismo kit sin runas (cota inferior) |
| Pendiente para 1.0 | RDA-BUG-201, 202 y 203; RDA-UX-208; escala del arte (210) |

Facilidad y profundidad son valoraciones de diseño a partir de las reglas, no de pruebas con jugadores. La interacción con reliquias se trata en el documento 03.

## Evoluciones

Son 24, tres por clase, y se eligen hasta dos por expedición tras los jefes de zona. Las 24 cambiaron el resultado en su escenario. Con un solo héroe no actúan `a2_viviente`, `k2_segunda` ni `k2_puertas`: un Carcelero en solitario termina con al menos una evolución inútil (RDA-BAL-206). Solo las tres del Arquero tienen ilustración propia (RDA-ART-210).

## Bendiciones

`blessingPool` devuelve una lista vacía para los ocho héroes rediseñados. Las 76 bendiciones de clase solo aparecen en partidas antiguas, pero el Archivo las sigue exigiendo (RDA-CONT-406). Las reemplazan las habilidades aprendibles, las mejoras genéricas y las evoluciones.

## Cobertura y límites

- **Comprobado por ejecución:** las 72 habilidades, 24 evoluciones, 72 runas exclusivas, runas genéricas y mejoras, en tableros sintéticos con enemigos pasivos.
- **Solo por lectura:** arte, efectos visuales y paneles. No se vieron en navegador.
- **⚪ No verificado:** rendimiento en cooperativo, supervivencia comparada y dificultad real para personas.
- Los scripts están fuera del repositorio, en `scratchpad/scripts/B/`.
