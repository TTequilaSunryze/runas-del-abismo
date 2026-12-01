# VS.03.4 · Acechador de Sombras

## Láminas y disparadores

| PNG | Confirmación del motor | Presentación |
| --- | --- | --- |
| `acechador_shadow_summon.png` | `markAdd echo-shadow` con ID, por Presencia o Ejército de nadie | `RuneTimeline.birthPose` sincroniza el nacimiento. `Board.drawEchoBody` reproduce seis fotogramas de 60 ms. |
| `acechador_shadow_idle.png` | Sombra presente en `Unit.shadowEchoes` | `Board.drawEchoBody` dibuja el reposo a 250 ms por fotograma y comparte profundidad con unidades y obstáculos. |
| `acechador_spectral_slash.png` | Daño o absorción confirmado de Incisión, Corte, Lluvia o Sentencia, desde el héroe o desde la sombra que ejecuta la acción | `RuneTimeline.drawContact` usa el origen confirmado para orientar la lámina de 180 ms. |
| `acechador_double_slash.png` | Doble incisión y al menos dos unidades alcanzadas en la misma acción | `RuneTimeline.drawContact` dibuja la lámina de 240 ms una vez. Cada receptor conserva su reacción y número. |
| `acechador_teleport_depart.png` | `blink` del héroe o `markMove` de la sombra | `RuneTimeline.draw` usa el origen previo y reproduce la lámina de 240 ms. |
| `acechador_teleport_arrive.png` | Destino de `blink` o `markMove` | `RuneTimeline.draw` reproduce 240 ms desde el cambio discreto de posición. Intercambiar conserva los dos participantes. |
| `acechador_shadow_burst.png` | `echo-overlap` de Hora del ocaso, en el objetivo de la bonificación de emboscada | `RuneTimeline.drawContact` dibuja 400 ms anclados al suelo. |
| `acechador_walk.png` | `move` con el camino confirmado | `Board.drawGridUnit` recorre cuatro fotogramas de 95 ms mientras avanza el motor. |
| `acechador_death.png` | `death` y estado de cadáver | El dibujo de caídas y `Board.drawCorpse` comparten la lámina y los tiempos 120, 160, 200 y 420 ms. |

Las tiras corporales usan celdas de 352 × 208 con pivote (176, 197,6). Los cortes y saltos usan celdas de 128 × 128. La explosión usa celdas de 192 × 192. La exportación usa transparencia y reescalado por vecino más cercano. Dos poses materializadas de la invocación se solapaban en el JPG y se recuperaron de las poses equivalentes completas en la lámina adjunta de reposo. El borde compartido de la transición anterior se atenúa.

## Grimorio y estado

- Incisión (`s2_incision`), Corte (`s2_corte`) y Lluvia (`s2_lluvia`) pueden programar una sombra. Su casilla, objetivo relativo e icono se leen del estado. Cada ejecución toma la posición registrada de su propia sombra y usa una pose del ataque original con tratamiento espectral.
- Presencia (`s2_presencia`) crea la sombra con su ID real. Falso reflejo (`s2_reflejo`) muestra un indicador de señuelo mientras el estado lo conserva. Hora del ocaso (`s2_ocaso`) presenta los ataques y consumos confirmados en orden.
- Paso entre tinieblas (`s2_paso`) teletransporta al héroe. Sombra errante (`s2_errante`) cambia el anclaje de la sombra y su zona preparada. Intercambiar (`s_cambio`) conserva el comportamiento de partidas clásicas y presenta ambos orígenes y destinos.
- Sentencia (`s2_sentencia`) muestra una marca mientras el objetivo la conserva. Ecos de oscuridad presenta el PM otorgado por la primera emboscada mediante el evento de recursos existente.

| Runa o evolución | Consecuencia visible |
| --- | --- |
| Filo oscuro, `r2_s_filo` | El alcance de la previsualización lee la habilidad resuelta. |
| Herida espectral, `r2_s_herida` | El estado Sangrado acompaña al impacto que lo aplica. |
| Doble incisión, `r2_s_doble` | La previsualización incluye la casilla posterior y el corte doble requiere dos receptores confirmados. |
| Persistencia, `r2_s_persistencia` | El contador de sombra refleja el turno adicional. |
| Espejismo, `r2_s_espejismo` | La primera sombra señala su estado de señuelo. |
| Legión, `r2_s_legion` | La cuarta ranura y la cuarta sombra se leen del estado. |
| Ocaso veloz, `r2_s_veloz` | El PM aparece con la confirmación de los ataques almacenados. |
| Eco residual, `r2_s_residual` | La sombra conservada vuelve a reposo y su indicador pierde la acción ejecutada. |
| Noche eterna, `r2_s_noche` | Una sombra que falla conserva su ranura y la acción preparada. |
| La muerte anticipada, `s2_muerte` | El primer remate confirmado de emboscada presenta los PA devueltos. |
| Ejército de nadie, `s2_ejercito` | La sombra creada al inicio de turno usa invocación y reposo. |
| Eclipse perpetuo, `s2_eclipse` | La ejecución al caducar usa el mismo origen, pose e impacto que las otras acciones almacenadas. |

El anfitrión sigue resolviendo el combate. Los eventos incorporan posiciones e IDs de presentación y el tablero descarta las animaciones transitorias al recuperar un snapshot. El modo de movimiento reducido usa poses fijas y presenta el destino sin tránsito. Los contactos, los saltos y las disoluciones usan los límites de la presentación de combate.

## Comprobaciones

Chromium reprodujo los nueve PNG en `#cv` mediante el flujo Continuar, el HUD y las casillas del tablero. Los registros de `drawImage` comprobaron dimensiones de origen y destino, dos posiciones de salida y llegada en un intercambio, dos orígenes distintos en Hora del ocaso, cuatro fotogramas de marcha y caída, y el último fotograma del cadáver. En recuperación se dibujaron exactamente tres sombras desde un snapshot, ambas poses de movimiento reducido quedaron fijas y la primera invocación se reprodujo con 1450 ms de latencia artificial.

`npx vitest run tests/acechador2.test.ts` comprobó las nueve runas, las tres evoluciones, la autoridad del anfitrión y la recuperación mediante transporte en memoria. `npm run build` terminó correctamente. Las mediciones de intervalo entre cuadros son orientativas porque se tomaron en Chromium instrumentado.
