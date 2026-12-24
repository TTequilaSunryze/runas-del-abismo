# 10 · Resultados de pruebas y simulaciones

RDA 1.0.01 · SHA auditado `03366be`. Todo se ejecutó en un contenedor aislado, con perfiles de navegador nuevos y sin acceso a la base de datos real.

| Comprobación | Resultado |
| --- | --- |
| `npm run build` | 🟢 Correcta, sin errores. Aviso por paquetes de más de 500 kB |
| `npm test` completa | 🔴 1.107 pruebas: 1.059 correctas, 46 fallidas y 2 omitidas; 21 de 79 archivos |
| Fallos que sean un error del juego | 🟢 Ninguno: son pruebas desfasadas |
| Expediciones reales en navegador | 🟡 2 naturales, perdidas en el jefe de la Zona 1; el final solo se alcanzó con ayuda |
| Simulaciones de expedición | 1.211 expediciones, **ninguna completa sin ayuda**; 1 cuelgue (RDA-BUG-101) y ningún otro error |
| Cooperativo entre pestañas | 🟢 15 comparaciones de estado con 2 y 4 jugadores, todas iguales |

## Partidas en navegador

Chromium, 1280×720, compilación de este SHA. La interfaz se manejó con sus propios botones; un bot eligió las acciones de combate.

| Recorrido | Héroe | Ayuda | Hasta dónde llegó | Errores de consola |
| --- | --- | --- | --- | --- |
| natural1 | Varkhan | Ninguna | Derrota ante La Plañidera, Zona 1, sala 9 | 0 |
| natural2 | Zorro | Ninguna | Derrota ante La Plañidera, Zona 1, sala 9 | 0 |
| asistida1 | Pistolero | Curación completa al bajar del 50 % | Derrota ante el Rey Calcinado, Zona 3, sala 13 | 0 |
| flujo1 | Arquitecto | 900 PV y enemigos debilitados | Zona 3, sala 11; se paró por el límite de tiempo | 0 |
| z4_arquitecto | Arquitecto | Igual, desde una partida guardada al entrar en la Zona 4 | **Zona 4 completa, victoria sobre El Eco y pantalla final** | 0 |
| z4_zorro | Zorro | Igual, desde la sala 10 de la Zona 4 | **Victoria sobre El Eco y pantalla final** | 0 |
| z4_acechador | Acechador | Igual, desde el jefe final | **Victoria y pantalla final** | 0 |
| ciclo | Carcelero | 1 PV | Derrota, «Jugar otra partida» y segunda expedición | 0 |

**No se ha completado ninguna expedición de forma natural de principio a fin.** El motivo es la dificultad, no un bloqueo: todas las salas, zonas y el desenlace funcionan. Los tramos se cubrieron por separado: zonas 1 a 3 de seguido y Zona 4 desde una partida guardada con el botón Continuar.

En parte del recorrido, tras un evento, el bot no encontró el nodo del mapa en pantalla y lo eligió por la sesión. Una prueba aparte confirmó que el nodo aparece y se puede pulsar al acabar la transición.

### Otras comprobaciones en navegador

| Prueba | Resultado |
| --- | --- |
| Recargar en pleno combate | 🟢 Restaura el estado exacto; el vídeo de zona reaparece (RDA-UX-601) |
| Continuar pasados 30 minutos | 🔴 El botón desaparece (RDA-SAVE-402) |
| Empezar otra partida con una guardada | 🔴 La sustituye sin avisar (RDA-SAVE-416) |
| Dejar pasar 60 s en solitario | 🔴 El turno acaba solo (RDA-UX-601) |
| Cuatro resoluciones | 🟡 Sin cortes en combate ni mapa; ver RDA-UX-600 y 604 |
| Arranque en producción | 🟢 Interfaz en 0,6 s en local y 1,0 s a 20 Mbps; 314 peticiones y 16,7 MB |
| Reconexión del invitado entre pestañas | ⚪ Prueba no válida: las pestañas comparten almacenamiento |

## Simulaciones de expedición

**Configuración.** Reglas de las partidas nuevas (`newRun`, Ascensión 0, sin modificadores, cuatro zonas). Kit inicial de cada héroe. Mismas semillas para todos los héroes.

| Bot | Cómo juega | Semillas | Límites |
| --- | --- | --- | --- |
| Voraz | Elige la mejor acción siguiente | 1000-1029 (1 jugador), 2000 (2), 3000 (3), 4000 (4) | No planifica; conoce el azar inmediato |
| IA de campeón | La del propio juego para los duelos | 1000-1099 | Pensada para duelos, no para jefes |
| Fuerte | Prueba 12 turnos completos y simula la respuesta exacta de los enemigos | Desde 1000, con tope de 5 minutos por grupo | Conoce el azar futuro: en eso es mejor que una persona. Los combates normales de Z1 los juega el voraz. El tope de tiempo puede cortar las partidas más largas, así que la muestra es pequeña |

Ninguno construye bien su equipo: escogen reliquias al azar y runas por rareza. Una persona experta lo hará mejor en eso. **Las cifras señalan dónde está el problema; no son la probabilidad de ganar de un jugador.**

**Bot voraz, en solitario**

| Grupo | Expediciones | Completas | Superan Z1 | Superan Z2 | Superan Z3 | Rondas por combate normal en Z1 | Runas al final | Reliquias al final |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Acechador | 30 | 0 | 3 | 0 | 0 | 1.8 | 1.4 | 1.4 |
| Arquero | 30 | 0 | 11 | 0 | 0 | 1.3 | 2.0 | 1.7 |
| Arquitecto | 30 | 0 | 6 | 0 | 0 | 1.5 | 1.8 | 1.5 |
| Varkhan | 30 | 0 | 17 | 0 | 0 | 1.6 | 2.6 | 1.9 |
| Carcelero | 30 | 0 | 1 | 0 | 0 | 1.8 | 1.3 | 1.2 |
| Tejedora | 30 | 0 | 4 | 0 | 0 | 1.5 | 1.5 | 1.4 |
| Pistolero | 30 | 0 | 0 | 0 | 0 | 2.0 | 1.3 | 1.2 |
| Zorro | 30 | 0 | 2 | 0 | 0 | 1.5 | 1.4 | 1.3 |

**Bot voraz, en grupo**

| Grupo | Expediciones | Completas | Superan Z1 | Superan Z2 | Superan Z3 | Rondas por combate normal en Z1 | Runas al final | Reliquias al final |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Arquitecto + Arquero | 15 | 0 | 14 | 1 | 0 | 1.4 | 3.9 | 2.5 |
| Varkhan + Pistolero | 15 | 0 | 12 | 3 | 0 | 1.8 | 2.6 | 2.2 |
| Tejedora + Acechador | 15 | 0 | 7 | 1 | 0 | 1.4 | 2.3 | 2.0 |
| Zorro + Carcelero | 15 | 0 | 5 | 0 | 0 | 1.6 | 1.5 | 1.3 |
| Varkhan + Pistolero + Carcelero | 12 | 0 | 4 | 0 | 0 | 4.0 | 1.6 | 1.5 |
| Tejedora + Acechador + Varkhan | 12 | 0 | 9 | 4 | 0 | 3.2 | 3.2 | 2.5 |
| Zorro + Arquitecto + Arquero | 12 | 0 | 6 | 2 | 0 | 1.4 | 2.7 | 2.2 |
| Varkhan + Pistolero + Carcelero + Zorro | 10 | 0 | 6 | 1 | 0 | 2.7 | 2.8 | 2.4 |
| Tejedora + Acechador + Arquitecto + Arquero | 10 | 0 | 9 | 3 | 0 | 3.5 | 3.6 | 2.7 |

**IA de campeón del juego, en solitario**

| Grupo | Expediciones | Completas | Superan Z1 | Superan Z2 | Superan Z3 | Rondas por combate normal en Z1 | Runas al final | Reliquias al final |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Acechador | 100 | 0 | 0 | 0 | 0 | 1.6 | 1.2 | 1.3 |
| Arquero | 100 | 0 | 5 | 0 | 0 | 1.6 | 1.3 | 1.3 |
| Arquitecto | 100 | 0 | 2 | 0 | 0 | 1.7 | 1.2 | 1.2 |
| Varkhan | 100 | 0 | 9 | 0 | 0 | 1.8 | 1.5 | 1.4 |
| Carcelero | 100 | 0 | 0 | 0 | 0 | 1.6 | 1.1 | 1.2 |
| Tejedora | 100 | 0 | 0 | 0 | 0 | 1.8 | 1.2 | 1.3 |
| Pistolero | 100 | 0 | 4 | 0 | 0 | 1.6 | 1.4 | 1.3 |
| Zorro | 100 | 0 | 2 | 0 | 0 | 1.6 | 1.3 | 1.3 |

**Bot fuerte**

| Grupo | Expediciones | Completas | Superan Z1 | Superan Z2 | Superan Z3 | Rondas por combate normal en Z1 | Runas al final | Reliquias al final |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Acechador | 11 | 0 | 5 | 0 | 0 | 1.5 | — | — |
| Arquero | 9 | 0 | 8 | 1 | 0 | 1.3 | — | — |
| Arquitecto | 12 | 0 | 9 | 0 | 0 | 1.4 | — | — |
| Varkhan + Pistolero + Carcelero | 1 | 0 | 0 | 0 | 0 | 2.0 | — | — |
| Varkhan + Pistolero | 2 | 0 | 1 | 0 | 0 | 1.5 | — | — |
| Varkhan | 3 | 0 | 2 | 1 | 0 | 1.7 | — | — |
| Carcelero | 6 | 0 | 3 | 0 | 0 | 1.7 | — | — |
| Tejedora | 5 | 0 | 4 | 1 | 0 | 1.6 | — | — |
| Pistolero | 2 | 0 | 1 | 0 | 0 | 1.7 | — | — |
| Zorro + Arquero | 2 | 0 | 1 | 0 | 0 | 1.3 | — | — |
| Zorro | 2 | 0 | 1 | 0 | 0 | 1.5 | — | — |

**Victorias contra cada jefe**

| Jefe | Voraz, 1 | Voraz, 2 | Voraz, 3 | Voraz, 4 | Fuerte, 1 | Fuerte, 2-4 |
| --- | --- | --- | --- | --- | --- | --- |
| La Plañidera | 0 de 82 | 6 de 12 | 10 de 27 | 7 de 11 | 5 de 17 | 0 de 3 |
| El Prior Hueco | 44 de 151 | 32 de 43 | 9 de 9 | 7 de 7 | 28 de 33 | 2 de 2 |
| La Madre Raíz | 0 de 5 | 1 de 8 | 1 de 3 | 0 de 7 | 1 de 10 | — |
| El Cazador Silvano | 0 de 2 | 4 de 8 | 5 de 5 | 3 de 3 | 2 de 3 | — |
| El Rey Calcinado | — | 0 de 3 | 0 de 1 | — | 0 de 1 | — |
| La Fundidora | — | 0 de 1 | — | 0 de 1 | — | — |
| El Devorador | — | — | — | — | — | — |
| El Eco | — | — | — | — | — | — |

**Dónde termina la expedición (bot voraz)**

| Jugadores | Normal Z1 | Élite Z1 | Jefe Z1 | Normal Z2 | Élite Z2 | Jefe Z2 | Zona 3 | Zona 4 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 6 | 189 | 18 | 19 | 7 | 0 | 0 |
| 2 | 0 | 5 | 17 | 9 | 13 | 11 | 5 | 0 |
| 3 | 0 | 0 | 17 | 7 | 4 | 2 | 6 | 0 |
| 4 | 1 | 0 | 4 | 2 | 2 | 7 | 3 | 0 |

**Expediciones asistidas** (al perder, el combate se da por ganado): 40 expediciones de cuatro zonas, 40 llegan al final, 0 errores. Media de combates que se habrían perdido: 11.9 de 20.8.

Errores y excepciones en las 1251 expediciones: 1.

La expedición con excepción es la de cuatro jugadores con semilla 4006: la Salamandra escindida detuvo el combate en la Zona 3 (RDA-BUG-101). Cuenta como llegada a la Zona 3.

### Qué se puede concluir

- **El primer muro es el jefe de la Zona 1.** Los combates normales de esa zona duran una o dos rondas y apenas quitan vida; después, el jefe acaba con 189 de las 240 expediciones en solitario del bot voraz.
- **La Plañidera es mucho más dura que El Prior.** El bot fuerte gana 28 de 33 contra El Prior y 5 de 17 contra La Plañidera, en solitario.
- **Jugando muy bien, la Zona 1 se supera y el muro pasa a la Zona 2.** El bot fuerte en solitario pasa la Zona 1 en 33 de 50 expediciones y la Zona 2 en 3 de 50. Contra La Madre Raíz gana 1 de 10.
- **Jugar en grupo ayuda mucho en la Zona 1**, y el muro se desplaza a la Zona 2.
- **Las zonas 3 y 4 no están medidas de verdad.** Muy pocas simulaciones llegan a la 3 y ninguna a la 4 sin ayuda.
- **No se puede deducir** el equilibrio entre héroes en cooperativo ni qué combinaciones de runas dominan al final de la partida.

## Pruebas automatizadas

### Triaje individual

**Resultado: 46 fallos, ninguno es un error del juego.** 45 son expectativas de reglas sustituidas o frágiles y 1 (el 41) señala además un defecto menor en una herramienta interna. Incidencias: RDA-TEC-505, RDA-TEC-506.

- Suite completa: 1107 pruebas; 1059 correctas, 46 fallos, 2 omitidas. 21 de 79 archivos con fallos.
- Los mismos 46 en dos repeticiones de los archivos afectados: no se detectan intermitentes.
- Los 46 fallaban ya en `5a6eeaa`, el commit más antiguo disponible.
- «Pasa» significa comprobado en una copia aislada, cambiando solo la preparación de la prueba. Donde se explica el motivo sin decir «pasa», la causa se comprobó con scripts o lectura, sin llegar a una versión verde.

| N.º | Archivo | Prueba | Causa | Comprobación | Acción |
| --- | --- | --- | --- | --- | --- |
| 1 | abyss_archive_phase_b | Fase B · Crónicas los hitos se completan al alcanzar su porcentaje de colección | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 2 | abyss_archive_phase_b | Fase B · puntos de registro entrar en una expedición registra zona, historia de zona e historia de clase, una sola vez | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 3 | abyss_archive_phase_b | Fase B · puntos de registro pactos y presagios: encuentro al verlos y compleción al ganar con ellos | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 4 | abyss_archive_phase_b | Fase B · puntos de registro secretos de combate: Relámpago y Intocables al ganar un élite rápido y sin bajas | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 5 | abyss_archive_phase_b | Fase B · puntos de registro un combate normal no da Intocables, y una baja lo impide en un élite | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 6 | abyss_archive_phase_b | Fase B · puntos de registro Al límite: héroe por debajo del 10% que sigue en pie al ganar | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 7 | abyss_archive_phase_b | Fase B · puntos de registro final de partida: victoria y derrota desbloquean su final; la historia de clase se completa al ganar | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 8 | abyss_archive_phase_b | Fase B · puntos de registro registra solo al jugador de la partida y no interrumpe con estados raros | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 9 | abyss_archive_phase_b | Fase B · persistencia, migración y conservación conserva ecos, mejoras, maestría y logros al registrar y cobrar; no hay recompensas por descubrir | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate; además espera Ecos tras una derrota sin salas superadas | Pasa con combate y tres salas superadas | Adaptar preparación |
| 10 | archivo | Archivo · registro automático un enemigo que aparece queda descubierto, una sola vez por combate | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 11 | archivo | Archivo · registro automático derrotar a un enemigo lo estudia y se cuenta una vez aunque el evento se repita | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 12 | archivo | Archivo · registro automático documentado tras varias derrotas en combates distintos; recargar no recuenta | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 13 | archivo | Archivo · registro automático registra la muerte aunque llegue en el mismo cambio en que acaba el combate | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 14 | archivo | Archivo · registro automático hechizos y bendiciones que tienes quedan descubiertos; lanzarlos los marca como utilizados | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 15 | archivo | Archivo · registro automático una reliquia encontrada queda descubierta una vez; solo registra al jugador que la tiene | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 16 | archivo | Archivo · registro automático no da ecos ni cambia el resultado de la partida | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 17 | archivo | Archivo · registro automático nunca interrumpe la partida: estado raro = sin cambios y sin excepción | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 18 | archivo | Archivo · persistencia y migración conserva ecos, mejoras, maestría y logros al jugar y cobrar una partida con el Archivo activo | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 19 | contracts | Fase C · conexión con el juego derrotar enemigos en combate avanza los contratos de caza una vez por enemigo | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 20 | contracts | Fase C · conexión con el juego lanzar hechizos con tu héroe avanza el contrato de su clase; repetir el lote no suma | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 21 | contracts | Fase C · conexión con el juego runas de la partida (antes reliquias), eventos resueltos y jefes avanzan sus contratos | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 22 | deploy | fase de colocación: zona, intercambio y arranque | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate; después exige separación de 2 casillas al inicio | Los escenarios ilustrados fijan casillas contiguas | Decidir regla (RDA-BAL-515) y adaptar |
| 23 | events2 | VS.03.9.2 anfitrión e invitado confirman un aporte, recuperan el recibo y abren la ruta encadenada | Espera que un evento encadenado mande sobre cualquier «?» | Hoy solo sale si el «?» resuelve en evento; el dado dio forja | Adaptar; corregir comentario de `resolveNode` |
| 24 | fullrun | Fase E · expedición completa hasta el jefe del Abismo (2 jugadores) recorre las 4 zonas, registra el Archivo de cada uno sin alterar la partida y conserva el progreso antiguo | No elige la reliquia inicial, hoy obligatoria antes de avanzar ni juega los eventos nuevos | Pasa jugando el flujo actual | Adaptar bucle |
| 25 | fullrun | Fase E · expedición completa hasta el jefe del Abismo (2 jugadores) una partida perdida también registra y cobra una sola vez | No elige la reliquia inicial, hoy obligatoria antes de avanzar ni juega los eventos nuevos | Pasa jugando el flujo actual | Adaptar bucle |
| 26 | g4_rutas | G4 · rutas el mapa solo muestra la leyenda; la Senda de sangre sale detrás de un «?» como mucho una vez por zona | Exige la Senda de sangre | Ya no aparece en expediciones nuevas | Retirar o decidir (RDA-CONT-514) |
| 27 | g4_rutas | G4 · rutas la Cámara Rúnica: con la llave de la zona, el siguiente «?» lleva a ella (y gasta la llave) | Exige la Cámara Rúnica en la Zona 1 | Excluida del catálogo oficial de la Zona 1 | Pasar a Zona 2 |
| 28 | g4_rutas | G4 · decisiones y acontecimientos ramificados robarle el mapa al cartógrafo: llave ahora, cazarrecompensas en la zona siguiente | No elige la reliquia inicial, hoy obligatoria antes de avanzar y reutiliza un nodo ya visitado | Pasa al elegirla | Adaptar preparación |
| 29 | mods | Fase G1 · modificadores de expedición sin modificadores la expedición es la de siempre | Compara dos partidas completas, incluido un identificador aleatorio | Pasa al igualar `eventV` | Excluir ese campo |
| 30 | mods | Fase G1 · modificadores de expedición enemigos reforzados empiezan con escudo; riesgo creciente sube con la zona | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 31 | reglas_zona | reglas de la zona el «?» es un evento la mayoría de las veces | Umbral estadístico muy justo sobre pesos heredados | 125 frente a más de 130; esperado 134 con desviación 6,6 | Probar los pesos oficiales con margen |
| 32 | ritmo | mapas el perfil oficial genera exactamente los mismos mapas que antes de la Fase 1.2 | Huella fija que incluye el estado final del azar | Mapas y enlaces idénticos en 100 semillas | Calcular la huella solo sobre el mapa |
| 33 | rooms | salas especiales v14 la Forja del Abismo sale detrás de un «?» (como mucho una por zona) y el Tesoro es cofre o santuario | Espera la Forja marcada en el mapa antiguo | El mapa oficial la resuelve de otra forma | Adaptar |
| 34 | rooms | salas especiales v14 forja: recalibrar, desguazar, templar y el calor endurece el siguiente combate | No elige la reliquia inicial, hoy obligatoria antes de avanzar | Pasa al elegirla | Adaptar preparación |
| 35 | rooms | salas especiales v14 descanso: cada uno elige descansar o meditar | No elige la reliquia inicial, hoy obligatoria antes de avanzar | Pasa al elegirla | Adaptar preparación |
| 36 | run | partida completa de 1 a 4 jugadores y por distintas rutas del mapa, siempre llega a un final | No elige la reliquia inicial, hoy obligatoria antes de avanzar ni juega los eventos nuevos | Pasa jugando el flujo actual | Adaptar bucle |
| 37 | salas_creadas | salas con historia, recompensa y evento las salas de evento sustituyen a un evento del mapa y pagan su recompensa | Espera salas de evento creadas en la Zona 1 | Excluidas del catálogo oficial de la Zona 1 | Pasar a otra zona |
| 38 | sim | partidas con las clases nuevas terminan sin atascos (3 y 4 jugadores) | No elige la reliquia inicial, hoy obligatoria antes de avanzar ni juega los eventos nuevos | Pasa jugando el flujo actual | Adaptar bucle |
| 39 | specialEvents | Fase G2 · eventos especiales a lo largo de muchas expediciones salen especiales, como mucho uno por zona | Espera eventos especiales en la Zona 1 | Salen en las zonas 2 a 4 | Pasar a Zona 2 |
| 40 | specials | Fase D · validación de desafíos desde la partida: un jefe ganado sin bajas completa su desafío; con una baja, no | La semilla de la prueba da ahora un evento en la primera fila y ella espera un combate | Pasa al forzar un combate en la primera fila | Adaptar preparación |
| 41 | telemetry | experimentos de equilibrio solo escala a los enemigos: aliados, héroes, campeones y muñecos no cambian | Espera que el experimento de vida escale a los comunes de la Zona 1 | La escala fija lo ignora: defecto menor de herramienta interna | Corregir herramienta (RDA-TEC-516) |
| 42 | v4 | salas, reliquias y presagios jaula: el aliado lucha con el grupo y no cuenta para perder | No elige la reliquia inicial, hoy obligatoria antes de avanzar | Pasa al elegirla | Adaptar preparación |
| 43 | v4 | salas, reliquias y presagios el modificador sin descanso quita las hogueras | Espera cero descansos con «sin descanso» | La regla y su texto conservan el descanso previo al jefe | Adaptar expectativa |
| 44 | v4 | zona 4 con el Abismo la partida sigue tras la zona 3 | Espera tres zonas sin el Abismo | El Abismo es obligatorio en partidas nuevas | Adaptar expectativa |
| 45 | v5 | consumibles, bendiciones y botín el anfitrión espera a que todos elijan y pulsen Listo | No elige la reliquia inicial, hoy obligatoria antes de avanzar | Pasa al elegirla | Adaptar preparación |
| 46 | v9 | pool de cada clase 6 hechizos únicos y 10 bendiciones por clase, solo suyos | Exige 10 bendiciones por clase | El Zorro tiene 9; las partidas nuevas no usan bendiciones | Retirar |

#### Archivo que no se ejecuta: `tests/iso.test.ts`

Importa el tablero y este el módulo de audio, que llama a `addEventListener` al cargarse. En Node no existe y el archivo falla con 0 pruebas ejecutadas. Definiéndolo antes de importar, en la copia, **pasan 3 de 3**. La proyección funciona; lo que falla es el entorno.

#### Prueba independiente del flujo completo

Como las pruebas de expedición completa están obsoletas, se escribió un recorrido con el flujo actual (reliquias, eventos nuevos, salas y tienda): **160 expediciones de 1 a 4 jugadores, 160 llegan a la victoria en la Zona 4, 0 atascos**. Registrar el Archivo no altera la partida y cobrar dos veces no paga dos veces. Los combates se dieron por ganados, así que no mide dificultad.

#### Prioridad para sanear

1. Una función común de preparación que elija la reliquia inicial y fuerce el tipo de la primera sala resuelve unas 30.
2. Adaptar el bucle de expedición completa (24, 25, 36, 38).
3. Decidir sobre Senda de sangre, separación inicial y bendiciones (22, 26, 46).
4. Con la suite verde, exigirla antes de publicar.

#### Cobertura y límites

No se modificó ninguna prueba del repositorio. El historial recortado impide identificar el cambio que rompió cada una.


## Repetir las mediciones

Los scripts están en `docs/evidencia/RDA_1_0_01/scripts/` con extensión `.txt` para que no entren en la compilación. Usan rutas absolutas del contenedor de la auditoría. Los datos por expedición están en `docs/evidencia/RDA_1_0_01/datos/expediciones.csv`.
