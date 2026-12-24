# 07 · Cooperativo

RDA 1.0.01 · SHA auditado `03366be`. **Todas las pruebas de este informe son en memoria**: varias `Session` reales unidas por un transporte simulado, con reloj controlado. No se ha usado Supabase ni dispositivos reales.

## Cuadro resumen

| Aspecto | Estado | Conclusión | Incidencias |
| --- | --- | --- | --- |
| Crear, unirse y empezar | 🟢 | De 1 a 4 jugadores | RDA-COOP-414 |
| Sincronía entre anfitrión y clientes | 🟢 | Sin diferencias en partidas de 2, 3 y 4 | — |
| Autoridad del anfitrión | 🟢 | Un cliente no actúa en turno ajeno | — |
| Doble envío y mensajes desordenados | 🟢 | Se rechazan o descartan; «Listo» es la excepción | RDA-COOP-414 |
| Pérdida de mensajes | 🟢 | Se recupera sola | — |
| Reconexión del invitado | 🟡 | Recupera su héroe, pero debe teclear el código | RDA-COOP-408 |
| **Jugador que se va** | 🔴 | Bloquea la expedición de todos | **RDA-COOP-400** |
| **Jugador inactivo conectado** | 🔴 | Bloquea y no se puede saltar | **RDA-COOP-401** |
| Caída del anfitrión | 🟡 | Pausa; se reanuda si vuelve. No hay relevo | RDA-COOP-409 |
| Seguridad del canal | 🟠 | Identidad declarada por el emisor | RDA-COOP-410 |
| Duelo 3 contra 3 en vivo | 🟡 | Termina y se sincroniza, con héroes vacíos | RDA-BUG-405 |
| Red y dispositivos reales | ⚪ | Sin verificar | — |

## Partidas simuladas

Mezclan combates jugados con acciones aleatorias válidas y combates forzados a victoria.

| Jugadores | Final | Pasos | Diferencias | Rechazos |
| --- | --- | --- | --- | --- |
| 3 | Derrota en zona 4 | 362 | 0 | 0 |
| 4 | Derrota en zona 3 | 302 | 0 | 0 |
| 3, 20 % de mensajes perdidos | Derrota en zona 2 | 309 | 0 al recuperar | Esperables |
| 3, 20 % duplicados | Derrota en zona 4 | 625 | 0 al recuperar | Esperables |
| 4, 15 % perdidos y 15 % duplicados | Victoria | 849 | 0 al recuperar | Esperables |

La semilla es aleatoria, así que los finales y los pasos cambian en cada ejecución; una repetición con 1, 2, 3 y 4 jugadores tampoco mostró diferencias. En la medición del jefe de la zona 4 hubo una, causada por el propio script al cambiar la vida solo en el anfitrión.

## Bloqueos reproducidos

| Situación | Uno desconectado | Uno conectado e inactivo |
| --- | --- | --- |
| Evento narrativo individual | 🔴 Bloqueo permanente | 🔴 Bloqueo permanente |
| Evento narrativo de grupo o mixto, al leer el resultado | 🔴 Bloqueo permanente | 🔴 Bloqueo permanente |
| Reliquia o runa inicial sin elegir | 🔴 Bloqueo permanente | 🔴 Bloqueo (lectura) |
| Recompensa pendiente en la sala 2 de la zona 1 | 🔴 Bloqueo permanente, sin mensaje | 🔴 Bloqueo permanente |
| Otras recompensas en el mapa | 🟢 Se le espera al volver (lectura) | 🔴 Bloqueo (lectura) |
| Despliegue | 🟢 Empieza al agotar el tiempo | 🟢 Igual |
| Turno de combate | 🟢 Se pasa a los 60 s, o antes con «Pasar su turno» | 🟢 Igual |

«Permanente» significa que se probaron `resolve`, `leaveNode` y `forceReady` y se dejaron pasar 10 minutos simulados. La única salida observada es que vuelva el mismo jugador y decida. El evento narrativo tampoco ofrece ningún control de cierre al anfitrión.

La zona 1 usa siempre eventos narrativos, así que el bloqueo está al alcance de cualquier grupo desde las primeras salas.

## Autoridad e idempotencia

| Prueba | Resultado |
| --- | --- |
| Un cliente termina el turno de otro | Ignorado |
| La misma elección de reliquia dos veces | La segunda se rechaza |
| Estado antiguo que llega tarde | Descartado |
| Acción «listo» duplicada | Se deshace: es una alternancia |
| Emisor que se declara anfitrión | **Aceptado** |
| Estado falso enviado por un tercero | **Aceptado**, y persiste frente a los legítimos |

## Tamaño y tráfico

| Medida (4 jugadores, jefe de la zona 4) | Valor |
| --- | --- |
| Estado completo máximo | 30.157 bytes |
| Mensaje de sincronización máximo | 31.378 bytes |
| Frecuencia media | 2,7 mensajes por segundo |
| Volumen por receptor | unos 4,2 MB por minuto |

El estado queda muy por debajo del límite de 300.000 bytes de `save_run`. El volumen es alto porque se reenvía todo en cada cambio y cada 3 segundos. La simulación pasa los turnos sin pensar, por lo que una partida real enviará menos. Falta contrastarlo con las cuotas del plan contratado.

## Cobertura y límites

- Probado en memoria: 1 a 5 participantes, pérdida, duplicación, desorden, desconexión, reconexión, recarga del invitado, caída y vuelta del anfitrión, segundo anfitrión y duelo.
- ⚪ Sin verificar: latencia real, cuotas de Supabase Realtime, pestañas en segundo plano, móviles, dos redes distintas, invitaciones entre amigos y el guardado en la nube del anfitrión.
- El jugador que falta en la pantalla final no cobra hasta reconectar con el anfitrión todavía en la sala: es lectura de código, no prueba.
