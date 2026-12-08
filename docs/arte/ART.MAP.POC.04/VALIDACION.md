# ART.MAP.POC.04 — Validación

## Entorno y herramientas

- Navegador: Chrome sin cabeza con renderizado por software (llvmpipe), servidor de desarrollo de Vite. Son las mismas
  condiciones que en POC.02, POC.03 y ART.UI.09.
- Partidas: locales. Laboratorio o expediciones reales en una sala local; nada se envía a Supabase, que además no es
  alcanzable desde este entorno.
- Validador: `tools/arte/validar-art-map-poc-04.cjs`, con siete partes: `salas`, `heroes`, `modos`, `guardado`,
  `combate`, `expedicion` y `coop`.
- Resultados en bruto: `resultados/navegador-*.json`. Capturas: `capturas/`.
- Pruebas automáticas: `tests/escenarios.test.ts`, `tests/zona1_escenarios.test.ts`, `tests/iso.test.ts` y la suite
  completa.

## 1. Superficie táctica (cinco salas × tres resoluciones)

Método:

- se recorre el centro de **cada** casilla pisable de cada sala con el grupo de 4 (Bárbaro, Arquero, Acechador y
  Pistolero);
- en cada casilla, `elementFromPoint` debe devolver el lienzo, no un componente del HUD;
- el ratón sobre ese punto debe señalar esa misma casilla;
- además se comprueba que el lienzo cubre la ventana.

| Sala | Referencia (ART.UI.09) | Ahora | Libres de obstáculo | Bajo el HUD (1920 / 1600 / 1280) | Ratón ↔ casilla |
| --- | --- | --- | --- | --- | --- |
| El Osario | 123 | **124** | 113 | 0 / 0 / 0 | 124 de 124 en las tres |
| Capilla Profanada | 90 | **90** | 85 | 0 / 0 / 0 | 90 de 90 |
| Cripta Inundada | 64 | **65** | 64 | 0 / 0 / 0 | 65 de 65 |
| Mazmorras del Olvido | 110 | **111** | 104 | 0 / 0 / 0 | 111 de 111 |
| Santuario Abisal | 99 | **101** | 100 | 0 / 0 / 0 | 101 de 101 |

**Diferencia: +5 casillas.** ART.UI.09 había excluido 7 casillas porque el recurso de clase, encima del «Fin de turno»,
las tapaba a 1280 × 720. Ahora el recurso es compacto a 1600 × 900 y 1280 × 720 (ver §2), y 5 de esas 7 vuelven a ser
pisables. Las otras 2 siguen excluidas: la `6,-3` de las Mazmorras y la `6,-3` del Santuario. A 1920 × 1080 se conserva
la composición aprobada, y el recurso de clase, en su altura máxima, cae sobre ellas. Primero se calculó y después se
midió: sin esa exclusión, quedaban 1 + 1 casillas bajo el HUD a 1920.

Las capturas de las cinco salas en las tres resoluciones están en `capturas/escenarios/<sala>-<resolución>.webp`.

## 2. HUD en las tres resoluciones (ocho héroes)

Capturas: `capturas/hud/<héroe>-<resolución>.webp` y, a 1280, `-recurso-desplegado.webp`.

**1920 × 1080:** composición aprobada de ART.UI.09, sin cambios. El recurso de clase va encima del «Fin de turno».

**1600 × 900 y 1280 × 720:** el recurso de clase pasa a la izquierda del «Fin de turno», alineado abajo con el resto de
la franja:

- su alto máximo es `max(100 px, 150 × --u)`, igual que el del retrato;
- si el contenido no cabe, se desplaza por dentro, con una barra fina visible;
- al pasar el ratón o al recibir el foco, se despliega entero hacia arriba.

Alto de la franja inferior medido desde el borde de la pantalla:

| | 1920 × 1080 | 1600 × 900 | 1280 × 720 |
| --- | --- | --- | --- |
| Retrato y vida | 156 px | 130 px | 104 px |
| Recurso de clase, antes (ART.UI.09) | 196–257 px | (encima del fin de turno) | 179 px |
| Recurso de clase, ahora | 196–257 px (aprobado, sin cambios) | 114–133 px | 106–107 px |

En el estado compacto se ven entero el Acechador, el Arquitecto, el Pistolero y las Esferas. El Zorro, el Carcelero, el
Bárbaro y el Arquero muestran la cabecera, el estado y la primera fila. El resto, al pasar el ratón: al desplegarse,
ninguno queda recortado.

## 3. Modos de combate

Todos muestran `#app.stagemode` y una de las cinco salas. Capturas en `capturas/modos/`.

| Modo | Sala obtenida | Notas |
| --- | --- | --- |
| Combate normal, 1 a 4 jugadores | Capilla, Osario, Capilla, Capilla | Encuentro real (`buildFight`). |
| Élite, 1 a 4 jugadores | Mazmorras, Mazmorras, Osario, Osario | |
| Jefe de la Zona 1, 1 a 4 jugadores | Santuario (las cuatro) | Con objetivos y escolta: de 4 a 9 enemigos. |
| Jefe de la Zona 3 | Santuario | Zonas sin salas propias. |
| Emboscada | Osario | |
| Acontecimiento con combate (Comandante de la legión) | Mazmorras | |
| Reto diario (08/12/2026) | Osario | |
| Arena (3 contra 3 contra la IA) | Mazmorras | |
| Sala creada (combate, 8 × 5 con muro, caldero y púas) | Cripta | Trasladada al escenario. |
| Sala creada (élite, 12 × 7, «sobrevivir 4 rondas») | Osario | |
| Laboratorio (muñeco) | Osario | |

En las pruebas automáticas, `escenarios.test.ts` comprueba además lo siguiente:

- 256 combates de las cuatro zonas, con grupos de 1 a 4, en normal, élite, jefe y emboscada;
- reto diario, arena y todas las salas creadas en las cinco salas;
- que cada unidad esté en suelo libre, sin compartir casilla y al alcance del primer héroe;
- que la asignación sea determinista.

## 4. Combate con clics reales (cinco salas)

`capturas/combate/`, `resultados/navegador-salas-modos-combate-coop1.json` (parte `combate`).

| Sala | Movimiento (clic) | Fin de turno (clic) | 1920: combate completo | 1280: derrota forzada | Repetir | Cambio de resolución en caliente |
| --- | --- | --- | --- | --- | --- | --- |
| Osario | llega, PM 3 → 1 | cambia de unidad | victoria, ronda 3 | derrota, ronda 4 | sí | 1920 → 1600 → 1280: 42 de 42 casillas correctas, 0 tapadas |
| Capilla | llega, PM 3 → 1 | cambia | victoria, ronda 3 | derrota, ronda 3 | sí | 30 de 30 |
| Cripta | llega, PM 3 → 1 | cambia | victoria, ronda 2 | derrota, ronda 3 | sí | 22 de 22 |
| Mazmorras | llega, PM 3 → 1 | cambia | victoria, ronda 3 | derrota, ronda 4 | sí | 37 de 37 |
| Santuario | llega, PM 3 → 1 | cambia | victoria, ronda 6 | derrota, ronda 1 | sí | 34 de 34 |

Durante los combates se ejercitan los PA y PM, los hechizos con área, la línea de visión y los obstáculos (el motor
valida cada lanzamiento), los turnos enemigos y el panel final. La oclusión y la línea de visión de cada obstáculo se
comprobaron una a una en POC.03 y ART.UI.09. Esta fase no toca la configuración de las salas, salvo las casillas
excluidas.

## 5. Expedición completa de la Zona 1

**En el navegador, por la interfaz:** Bárbaro, 1 jugador, semilla 9. Todas las acciones van por `Session.act` y el
anfitrión las valida. Capturas en `capturas/expedicion-zona1/`.

| Paso | Encuentro | Sala | Resultado |
| --- | --- | --- | --- |
| 0 | combate | Capilla Profanada | victoria |
| 1 | combate | El Osario | victoria |
| 5 | combate | Cripta Inundada | victoria |
| 8 | **jefe: El Prior Hueco** | **Santuario Abisal** | **victoria** |

Después del jefe:

- recompensas de jefe y de evolución;
- registros del Archivo (Crónica, Secreto, Desafío especial «El Prior Hueco, sin bajas», Atlas);
- paso a la Zona 2, El Bosque Corrompido.

Entre combates, la expedición pasa por mapa, acontecimientos, reliquias, runas y recompensas.

Antes se probaron otras semillas en el navegador. Con 18, el jugador automático perdió contra el élite y, en otra
pasada, contra el jefe. La derrota cerró la expedición como siempre.

**Sin interfaz (misma lógica, `tests/zona1_escenarios.test.ts`):** 4 jugadores, semilla 7. Guarda y carga (JSON con
migración) en cada paso:

- Mazmorras, Cripta, élite en la Capilla, Mazmorras, Capilla;
- **jefe en el Santuario: victoria**, Zona 2.

Grupos de 1 a 3 jugadores, 6 semillas cada uno: todos los combates en escenario y todos los jefes en el Santuario.

## 6. Guardado, carga y migración

- **Partida guardada con un combate del tablero clásico:** 14 × 8, con braseros, abismo y púas, en la ronda 3. Se pasa
  por JSON y el anfitrión la reanuda. Resultado:
  - migra a la Capilla (11 × 12);
  - conserva la ronda (3), el azar del combate (77), el orden de turnos y la vida de todas las unidades;
  - retira braseros y abismos;
  - la partida se juega hasta el final (victoria).

  El turno pasa de 0 a 1 porque, al reanudar, la IA juega su turno, como con cualquier partida.

  Capturas: `capturas/guardado/`.
- **Guardar y cargar a mitad de combate:** el estado es idéntico y el escenario es el mismo.
- **Idempotencia:** migrar dos veces no cambia nada (prueba automática).
- La migración se aplica en `loadable` (al cargar del almacenamiento) y en `Session.resume` (anfitrión).

## 7. Cooperativo

Dos pestañas con transporte local (BroadcastChannel), anfitrión e invitado:

- **misma sala en las dos pestañas** (Capilla), y el invitado también la ve en modo escenario;
- colocación con «¡Listo!» de los dos;
- turnos de cada uno: movimiento, hechizos y fin de turno del invitado y del anfitrión;
- **sincronización:** posiciones y vida idénticas en las dos pestañas, en la ronda 2;
- **reconexión:** el invitado recarga la página y vuelve a la sala con el mismo id. Recibe la misma sala y las mismas
  posiciones.

**El cooperativo online (Supabase) no se ha podido probar desde este entorno y no se declara validado.** La asignación
de sala no añade nada que viaje por red: va en el `RunState` que el anfitrión ya reenvía entero.

## 8. Rendimiento

Ver `RENDIMIENTO.json`. Combate completo a 1920 × 1080 (con animaciones, efectos y turnos enemigos):

| Sala | Medido | Mín.–máx. de ART.UI.09 |
| --- | --- | --- |
| Osario | 58,0 FPS | 55,8–60 |
| Capilla | 58,2 FPS | 55,8–60 |
| Cripta | 58,6 FPS | 55,8–60 |
| Mazmorras | 58,5 FPS | 55,8–60 |
| Santuario | 58,0 FPS | 55,8–60 |

El rango de ART.UI.09 es el de las cinco salas, no de cada una. En reposo: 59,8–60 FPS. El p95 es 16,8 ms en todas
las salas.

No hay regresión. El renderizador hace menos trabajo por fotograma: ya no recorre las ramas del tablero generado ni
dibuja luces de esquina ni viñeta.

## 9. Pruebas automáticas

- `npm run build`: limpia (tsc + vite).
- Suite completa: **1101 pruebas, 1053 correctas, 46 fallidas, 2 omitidas.**
- En `main` (`5d0164f`): 1091 pruebas, 1042 correctas, 47 fallidas.
- Las listas están en `resultados/pruebas-fallidas-main-5d0164f.txt` y `resultados/pruebas-fallidas-despues.txt`.

### Clasificación

**Regresiones introducidas por esta integración: ninguna.** Hay 0 fallidas nuevas respecto a `main`.

**Pruebas obsoletas por la retirada del tablero clásico** (actualizadas, no desactivadas):

| Prueba | Antes | Ahora |
| --- | --- | --- |
| `iso.test.ts` | Proyección isométrica generada de un mapa de 14 × 8. | Proyección de los cinco escenarios: ida y vuelta casilla ↔ imagen, y casillas dentro de la ilustración. |
| `v11.test.ts` › «cada zona usa sus biomas…» | Biomas y pasillos generados. | «todos los combates de las cuatro zonas son transitables y se juegan en un escenario». |
| `escenarios.test.ts` | «sin la marca de prueba, la expedición juega en el tablero de siempre». | Asignación en todos los modos, migración e idempotencia. |
| `salas_creadas.test.ts` › «las salas publicadas pueden salir en las expediciones» | Esperaba la forma de la sala (2 vacíos). | Espera un escenario con los enemigos de la sala. |
| `arquitecto2.test.ts` › cooperativo «sincroniza la posición…» | Tablero sintético del motor; al reanudar, la migración lo trasladaba. | Se marca con escenario para comprobar las mismas casillas. |

**Pruebas nuevas:**

- `tests/zona1_escenarios.test.ts`: Zona 1 completa y grupos de 1 a 3;
- `tests/zona1Policy.ts`: política del jugador automático, compartida con el validador del navegador.

**Fallos preexistentes: 46.** Fallan igual en `main`. Son de lógica de expedición, mapa, archivo, contratos y
telemetría, no de combate ni de tablero, y coinciden con los de ART.GLOBAL.03. Las **cinco de mapas y salas de
acontecimientos** citadas en ART.UI.09 también fallan en `61c9201`, antes de MAP.SIN_TESORO:

| Prueba | Fallo | Causa |
| --- | --- | --- |
| `rooms.test.ts` › la Forja del Abismo sale detrás de un «?» | 0 forjas (espera > 3) | Las expediciones nuevas (`mapV = 1`, ritmo compacto) resuelven el «?» con otro reparto. La prueba usa `newRun`, no `newRunClassic`. |
| `rooms.test.ts` › forja: recalibrar, desguazar, templar | fase `map` (espera `room`) | No entra en la forja por lo mismo. Además, la forja de equipo no existe sin equipamiento (Fase 2.0). |
| `rooms.test.ts` › descanso: cada uno elige descansar o meditar | sala `undefined` (espera `rest`) | La hoguera del mapa nuevo tiene otro flujo (tres opciones, mejora de hechizo). |
| `salas_creadas.test.ts` › las salas de evento sustituyen a un evento del mapa | 0 apariciones | En el mapa nuevo, el «?» lleva a acontecimientos narrativos. |
| `reglas_zona.test.ts` › el «?» es un evento la mayoría de las veces | 125 de 200 (espera > 130) | Umbral estadístico con las probabilidades actuales. |

No están relacionadas con esta fase ni con la migración, así que no se han tocado: corregirlas cambia reglas de mapa o
expectativas de diseño.

**Pasa ahora y fallaba en `main`:** `runas.test.ts` › «las ocho clases eligen runas…». La expedición del jugador
automático termina de otra forma porque los combates se juegan en otras casillas. No es una corrección intencionada.

## 10. Comprobación de que no existe ruta al tablero clásico

Ver `ELIMINACION_TABLERO_CLASICO.md` §4. En el navegador, todos los combates de las partes `salas`, `modos`, `guardado`,
`combate`, `expedicion` y `coop` se dibujaron sobre una de las cinco salas. También el combate guardado con el tablero
clásico: llegó sin escenario y se dibujó en la Capilla.
