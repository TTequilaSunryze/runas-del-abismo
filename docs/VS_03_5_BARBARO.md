# VS.03.5 · Bárbaro

## Láminas y disparadores

| PNG | Confirmación del motor | Presentación |
| --- | --- | --- |
| `barbaro_abyssal_impact.png` | Daño o absorción de Embestida, Desgarrar o Mandíbula sin Garras | `RuneTimeline.drawContact`, 6 × 50 ms en el receptor |
| `barbaro_mutated_claw.png` | Impacto de Desgarrar o Mandíbula con Brazos, represalia o golpe adicional compatible | `RuneTimeline.drawContact`, 6 × 40 ms con el origen del golpe cuando lo suministra el evento |
| `barbaro_shockwave.png` | Aterrizaje con Piernas, resolución de Catástrofe o Rugido con objetivos provocados | `RuneTimeline.drawContact`, 6 × 60 ms desde el centro confirmado, con perspectiva pintada en la lámina |
| `barbaro_mutation_arms.png` | Sacrificio confirmado en Brazos | `Board.drawGridUnit`, 6 × 70 ms en la línea de los brazos |
| `barbaro_mutation_legs.png` | Sacrificio confirmado en Piernas | `Board.drawGridUnit`, 6 × 70 ms desde los tobillos |
| `barbaro_mutation_torso.png` | Sacrificio confirmado en Torso | `Board.drawGridUnit`, 6 × 70 ms sobre el pecho |
| `barbaro_mutation_heart.png` | Sacrificio confirmado en Corazón | `Board.drawGridUnit`, 6 × 80 ms sobre el núcleo |
| `barbaro_metamorphosis.png` | `mutation-avatar`, emitido al completar las cuatro regiones | `RuneTimeline.drawContact`, 8 × 80 ms iniciado 100 ms después del efecto anatómico |
| `barbaro_corrupted_regeneration.png` | PV recuperados por la runa al inicio de turno | `RuneTimeline.drawContact`, 6 × 60 ms en la posición registrada con la curación |
| `barbaro_walk.png` | Camino de `move` confirmado | `Board.drawGridUnit`, 4 × 95 ms en bucle |
| `barbaro_death.png` | `death` y estado de cadáver | `Board.drawCorpse` y caída, 120/160/200/420 ms y último fotograma según el cadáver |

Los recursos se alinearon y reescalaron por vecino más cercano. Se retiraron los fondos oscuros o cuadriculados de los JPG. Marcha y caída usan celdas de 352 × 208 con pivote (176,197.6) y la orientación canónica de la espada del rig original. Los cuadros finales sin contenido en los originales se mantienen transparentes como cadencia de salida.

## Grimorio, pasiva y evoluciones

- Desgarrar y Mandíbula registran los receptores de Garras y mantienen sus recuperaciones y Sangrado donde proceda. Embestida y Salto usan el tramo confirmado por el motor. Salto con Piernas añade la onda al aterrizar y Catástrofe la ancla en el Bárbaro. La onda es un efecto de suelo y los receptores vienen del motor.
- Sacrificio cobra la vida y confirma una región. Espinas usa el escudo compartido y enseña el indicador de espinas mientras siga cargado. Rugido solo emite la onda al provocar y usa el escudo confirmado si corresponde. Hemorragia muestra el coste y el indicador mientras el siguiente ataque siga cargado.
- La pasiva recupera PV en el primer cuerpo a cuerpo compatible y al rematar según las reglas existentes. Las recuperaciones de los ataques usan el atlas compartido de curación. La runa `r2_b_corrupta` tiene su propia lámina al inicio del turno. Las represalias del Torso usan el daño confirmado.
- Hambre insaciable (`b2_hambre`) muestra la curación y los impactos adicionales reales. Cazador primigenio (`b2_cazador`) presenta los PM devueltos al atravesar. El último titán (`b2_titan`) conserva el aviso, el escudo y la provocación real si tiene Torso.

| Runa exclusiva | Consecuencia presentada |
| --- | --- |
| `r2_b_colmillo` | Daño confirmado tras ignorar la armadura correspondiente |
| `r2_b_tendones` | Alcance efectivo de Embestida en su previsualización |
| `r2_b_adaptativa` | Coste efectivo de Sacrificio y vida resultante |
| `r2_b_carniceria` | Sangrado confirmado por el golpe |
| `r2_b_arrolladora` | Empuje hacia el destino confirmado, sincronizado con el impacto |
| `r2_b_corrupta` | Lámina y sonido específicos al recuperar PV al inicio de turno |
| `r2_b_devoradora` | Segundo impacto en el receptor que el motor seleccionó |
| `r2_b_depredador` | Reembolso de PA en el remate confirmado |
| `r2_b_aberrante` | Segundo nivel visible como superíndice y capacidades efectivas en el HUD |

## Mutaciones corporales persistentes

El tablero mantiene los indicadores B, P, T y C, un superíndice para el nivel II y el marco de Avatar. Se leen de `Unit.metamorphosis.levels` en cada cuadro. El HUD de Metamorfosis nombra las regiones y muestra sus niveles. Al recuperar un snapshot vuelven los indicadores y el tablero descarta las secuencias transitorias. Las mutaciones pertenecen al combate activo y las salas nuevas usan las reglas existentes de creación de unidades.

Las láminas de activación son efectos independientes sobre el cuerpo. Sus líneas, destellos y placas aparecen y desaparecen y no contienen poses registradas sobre el rig. Recortar una de ellas y pegarla de forma permanente ocultaría la espada o haría que la piel se desplazase entre cuadros. La silueta corporal persistente y una silueta propia de Avatar quedan pendientes de arte.

| Capa que falta | Contenido solicitado |
| --- | --- |
| Brazos | Garras y refuerzos ligados a las manos y antebrazos. Exportar las piezas trasera y delantera con la oclusión de espada y empuñadura. |
| Piernas | Tendones y refuerzos alineados con ambas rodillas, botas y sus contactos con el suelo. Separar la pierna trasera cuando la delantera la oculte. |
| Torso | Placas de pecho y espalda, conservando manos, correas y espada en primer plano según cada pose. |
| Corazón | Núcleo y brillo local sobre el esternón. El pulso puede animarse por opacidad de una máscara fija a cada pose. |
| Avatar | La composición de las cuatro capas sirve para la forma actual. Si se diseña una silueta propia, requiere rig corporal completo con marcha, daño y muerte. |

Para cada región se necesita PNG RGBA de **1408 × 832**, 4 × 4 celdas de **352 × 208**, mismo registro por fotograma que `barbaro_grid.png`. La fila 0 es reposo y Sacrificio, la 1 corresponde a poses clásicas, la 2 es ataque y la 3 es herido. Conservar pivote **X176 Y197.6** y orientación canónica con la espada a la izquierda. Entregar las extensiones y oclusiones de marcha y muerte en tiras separadas de **1408 × 208**, 4 celdas, registradas con `barbaro_walk.png` y `barbaro_death.png`. El nivel II puede añadirse con un acento regional transparente que use el mismo registro. Para un Avatar con rig propio usar esas mismas dimensiones, pivotes, orden y atlas de locomoción. Cada región se compone de forma independiente.

### Integración D.03.1.A

El tablero compone las capas frontales de Brazos, Piernas y Corazón para ambas intensidades en las nueve poses de reposo, Sacrificio, ataque abisal y daño. La marcha y la caída de las mutaciones parciales conservan la lámina original. Los niveles siguen indicados en el HUD.

Con las cuatro regiones activadas, el tablero usa el Avatar demoníaco en poses de combate, marcha, caída y cadáver. Las secuencias clásicas reutilizan poses demoníacas de reposo o ataque cuando su celda carece de arte. El Torso conserva su indicador y su efecto de activación hasta completar el Avatar. Los editables y las comparativas están en [D.03.1.A](arte/D.03.1.A).

## Validación

El flujo Continuar y el HUD del juego permitieron reproducir los once PNG en Chromium. Las trazas verificaron rectángulos de origen, tamaño de destino, posición, secuencia corporal y sonidos de impacto. La comparación visual usa dos snapshots equivalentes con cero y con tres regiones activadas. Después de activar Brazos en una expedición y recargar la página, el indicador se recuperó desde el guardado. La prueba concurrente dibujó la onda y Supernova en la misma casilla, una vez por cada efecto y cuadro. Se conserva el último fotograma del cadáver y se usa un fotograma fijo para los efectos en movimiento reducido.

Las once pruebas focalizadas del Bárbaro cubren reglas y runas, anfitrión y cliente con transporte en memoria, recuperación y reinicio de la metamorfosis al crear un nuevo combate. El build pasó con el aviso de tamaño de bundle de Vite.
