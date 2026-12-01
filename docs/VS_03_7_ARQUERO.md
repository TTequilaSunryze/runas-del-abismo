# VS.03.7 · Arquero

Se conservan las hojas corporales `archer_*` y los dos kits existentes. Balística 2.0 entrega al render los tramos que calculó el motor, sus deflexiones y los receptores. El contacto usa los eventos confirmados para coordinar reacción, barra, números y sonido. El cronograma trabaja con esos eventos efímeros y se vacía al recuperar el estado.

| Lámina en `public/iso/fx` | Evento o estado confirmado | Render |
|---|---|---|
| `arquero_arrow_projectile.png` | Disparos directos, parabólica, anclaje, arrastre, bifurcada, línea al cruce y rebotes | `drawArcheryFx` |
| `arquero_piercing_arrow.png` | `r2_perforante`, `r2_horizonte`, `perforante` | `drawArcheryFx` |
| `arquero_ricochet.png` | Punto de deflexión calculado en `r2_rebote` | `drawArcheryFx` |
| `arquero_fragmentation.png` | Bifurcación confirmada por `r2_r2_fragmentacion` | `drawArcheryFx` |
| `arquero_kinetic_impact.png` | Daño o absorción de un disparo confirmado | `RuneTimeline.drawContact` |
| `arquero_trap_idle.png` | Cepo clásico activo de un equipo visible | `Board.draw` |
| `arquero_trap_trigger.png` | Consumo del cepo clásico por cruce | `RuneTimeline.drawContact` |
| `arquero_arrow_rain.png` | Resolución de `andanada` clásica centrada en su casilla de área | `drawArcheryFx` |

El JPG de activación del cepo trae cinco poses. La última se mantiene durante dos celdas para ajustar los seis fotogramas a 300 ms. La hoja de reposo trae dos filas repetidas y se usa una. El final transparente de varios efectos conserva su pausa de salida.

Aerodinámica y Rebote preciso usan el alcance de su disparo, Vigilancia el de su zona, Inercia los resultados del daño decreciente y Flecha infinita los contactos adicionales calculados. Doble rebote usa cada deflexión confirmada. Cepo cinético aplica pérdida adicional de PM al cruce de Línea de ejecución y Zona prohibida conserva las intercepciones que queden en el estado. El cepo físico pertenece al kit clásico. Geometría letal sigue el daño confirmado. Más allá del horizonte, Geometría trascendente y Cazador omnipresente mantienen sus consecuencias calculadas por el motor.

Chromium reprodujo las ocho hojas en el tablero isométrico. La traza confirmó tres receptores de una perforación, dos anclajes distintos de Doble rebote, la bifurcación desde el anclaje del rebote y el mismo pivote de reposo y activación en el cepo. También se recorrieron los ocho fotogramas de marcha y muerte del cuerpo existente. Los intervalos de RAF de las pruebas locales instrumentadas tuvieron una mediana de 33–67 ms y un p95 de 67–150 ms. El entorno de captura no aporta una base controlada para estimar la diferencia de rendimiento.
