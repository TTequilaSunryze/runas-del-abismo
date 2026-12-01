# VS.03.7 y VS.03.8 · Cierre visual de héroes

## Trazabilidad de las láminas

Las dieciséis láminas se encuentran en `public/iso/fx`. La columna Chromium recoge llamadas reales del lienzo isométrico con el juego abierto y acciones de combate válidas. Las dimensiones son las de un fotograma y el pivote se expresa en píxeles desde su esquina superior izquierda.

| Lámina PNG | Fotogramas y pivote | Duración | Resolución confirmada | Función de render | Chromium |
|---|---|---|---|---|---|
| `arquero_arrow_projectile` | 4 × 64×64 · 32,32 | 160 ms, bucle | Flecha directa, parabólica, bifurcada, intercepción o rebote | `drawArcheryFx` | Parabólica y rebote |
| `arquero_piercing_arrow` | 4 × 128×64 · 64,32 | 160 ms, bucle | Perforante clásica y moderna, Horizonte | `drawArcheryFx` | Perforación con tres receptores |
| `arquero_ricochet` | 6 × 64×64 · 32,32 | 180 ms | Deflexión del motor | `drawArcheryFx` | Rebote y Doble rebote |
| `arquero_fragmentation` | 6 × 128×128 · 64,64 | 240 ms | Rama adicional desde deflexión real | `drawArcheryFx` | Fragmentación balística |
| `arquero_kinetic_impact` | 6 × 128×128 · 64,64 | 240 ms | Contacto con daño o absorción confirmada | `RuneTimeline.drawContact` | Perforación y rebote |
| `arquero_trap_idle` | 4 × 96×96 · 48,80 | 800 ms, bucle | Cepo clásico activo y visible para el equipo | `Board.draw` | Colocación y permanencia |
| `arquero_trap_trigger` | 6 × 96×96 · 48,80 | 300 ms | Consumo del cepo clásico | `RuneTimeline.drawContact` | Cruce con el mismo pivote |
| `arquero_arrow_rain` | 8 × 192×192 · 96,144 | 480 ms | Área de Lluvia de flechas clásica | `drawArcheryFx` | Andanada con dos receptores |
| `zorro_spirit_flame` | 6 × 64×64 · 32,32 | 240 ms, bucle | Llama, Fuego ilusorio y proyectil de Impulso clásico | `drawFoxFx` | Llama espiritual |
| `zorro_spectral_fire` | 6 × 128×128 · 64,96 | 300 ms | Contacto espiritual o Quemadura propagada | `RuneTimeline.drawContact`, `drawFoxFx` | Llama, resistencia a Quemadura |
| `zorro_spirit_fox` | 8 × 96×96 · 48,48 | 480 ms, bucle | Estado trasladado entre dos enemigos | `drawFoxFx` | Maldición errante |
| `zorro_transmutation` | 6 × 128×128 · 64,64 | 360 ms | Estado consumido o purificado | `drawFoxFx` | Quemadura, Ralentización, Veneno, Vulnerabilidad |
| `zorro_illusion_depart` | 6 × 128×128 · 64,96 | 240 ms | Origen de un salto confirmado | `drawFoxFx` | Paso kitsune con Rastro ilusorio |
| `zorro_illusion_arrive` | 6 × 128×128 · 64,96 | 240 ms | Destino de un salto confirmado | `drawFoxFx` | Paso kitsune con Rastro ilusorio |
| `zorro_spiritual_inferno` | 8 × 192×192 · 96,144 | 480 ms | Primera Quemadura válida por turno con Incendio | `drawFoxFx` | Propagación a vecino y control ignífugo |
| `zorro_nine_paths` | 8 × 192×192 · 96,144 | 640 ms | Paso gratuito habilitado por una transmutación | `drawFoxFx` | Paso kitsune → Transmutación → Nueve caminos |

Se eliminaron fondos negros, grises y dameros de los JPEG y se normalizaron las hojas en RGBA con escala uniforme por secuencia y muestreo vecino más próximo. Se conservó una variante de Nueve caminos y se dejó alfa cero en las celdas finales vacías. La activación del cepo clásico tiene cinco poses de origen y mantiene la última 100 ms. Todas las hojas tienen un uso vinculado a una resolución. Cepo cinético y Zona prohibida conservan la Línea de ejecución de Balística 2.0 y sus efectos reales sobre PM e intercepciones.

## Alquimia espiritual

El efecto muestra la familia original antes de la transformación. Combustión confirma daño de fuego, Prisión espiritual inmovilización o pérdida de PM cuando corresponda al resultado, Contagio muestra Veneno en receptores confirmados y Ruptura usa el impacto abisal. Los indicadores persistentes leen los estados vigentes del combate. Dualidad muestra el residuo de un turno y Alquimia prohibida escalona las transformaciones que sí se resolvieron.

Brasa eterna conserva la duración efectiva. Fuego espectral muestra la propagación confirmada en muerte. Esencia concentrada y Eco del eclipse usan el daño real. Velo ligero conserva su alcance ampliado. Rastro ilusorio muestra las ralentizaciones aplicadas junto al origen y al destino. Incendio se ancla a la primera aplicación válida y dibuja llamas menores en los receptores confirmados. Resonancia muestra la carga al usarla, Pulso resonante la curación efectiva y Contagio del umbral la propagación ampliada.

## Validación de cierre

- Chromium comprobó los clips corporales existentes durante marcha, lanzamiento o ataque y muerte. También se observó la reacción de daño de la Hechicera y el orden visual de los impactos del Arquero.
- En cooperativo con transporte en memoria, invitado y anfitrión recibieron el mismo daño y Quemadura. Hubo fotogramas con los dos héroes activos a la vez. La reconexión recibió el snapshot con cero eventos antiguos.
- Regresión focalizada de los seis héroes anteriores con inscripción y lanza del Arquitecto, tiro de fuego del Pistolero, colisión de la Tejedora, invocación del Acechador, Avatar del Bárbaro y guadaña del Carcelero.
- Se mantiene aplazado el arte corporal persistente de las mutaciones del Bárbaro.
- Las trazas de Chromium incluyen fotogramas, rectángulos, anclajes y RAF. La instrumentación y la captura de imágenes añaden carga. La medición sirve para describir la ejecución observada y los límites de efectos simultáneos.
