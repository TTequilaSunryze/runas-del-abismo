# VS.03.6 · Carcelero

## Recursos y confirmación

| PNG | Confirmación del motor | Presentación |
| --- | --- | --- |
| `carcelero_souls.png` | `prison2.souls` y tipo confirmado en eventos de entrada, salida, réplica o conversión | HUD `prisonHud`, iconos del tablero en `drawPrisonSoul`. Filas vital, atormentada y protectora. Cuatro cuadros de 200 ms por fila. |
| `carcelero_soul_capture.png` | Captura que añadió un alma dentro de la capacidad, por elección inicial, extracción o muerte marcada | `paintPrisonFx`, 360 ms desde la fuente. El tipo viaja a la prisión cuando la fuente está en otra casilla. |
| `carcelero_soul_release.png` | Alma gastada, lista gastada por Juicio o transmutación confirmada | `paintPrisonFx`, 300 ms. La conversión sustituye el tipo en el mismo hueco. |
| `carcelero_spectral_chain.png` | Cadena del condenado, segunda marca confirmada, Prisión eterna o vínculo mutuo de Cadenas del destino | `drawPrisonChain`, segmentos rotados y conectados entre las posiciones reales. El vínculo recuperado usa la misma lámina. |
| `carcelero_scythe_slash.png` | Daño o absorción confirmada de Siega o Guadaña | `RuneTimeline.drawContact`, 300 ms en los receptores del golpe, orientado desde el actor. |
| `carcelero_spiritual_condemnation.png` | Aplicación confirmada de marca, Prisión o vínculo del Destino | `paintPrisonFx`, 420 ms. El área debajo y los indicadores se leen luego del snapshot. |
| `carcelero_exorcism.png` | Primera Cadena de Exorcismo que extrajo realmente de un objetivo sin marca | `paintPrisonFx`, 480 ms, en el origen de la extracción. |
| `carcelero_spectral_procession.png` | Siega con Procesión que extrajo un alma y otorgó escudo | `paintPrisonFx`, un trayecto al aliado por cada escudo confirmado. |
| `carcelero_walk.png` | Camino confirmado de movimiento | `Board.drawGridUnit`, cuatro cuadros de 95 ms. |
| `carcelero_death.png` | Muerte y representación de cadáver | Caída y `Board.drawCorpse`, 120, 160, 200 y 420 ms. El cadáver usa el cuarto cuadro. |

Los diez JPG recibidos medían 1376 × 768. Los PNG exportados cumplen las dimensiones, el número de celdas y los pivotes especificados. El recorte conserva la proporción mediante vecino más cercano. Las poses originales se solapan por los mangos. Se separaron por contorno y se recuperó la punta cortada de la última marcha con la misma hoja del primer cuadro. El segmento de cadena conserva píxeles opacos en ambos extremos. Algunos VFX terminan con el cuadro transparente presente en la fuente.

## Estado y mecánicas

- `prison2.souls` contiene hasta cuatro entradas en orden de almacenamiento. Liberación y Prisión permiten elegir el tipo. Los hechizos de tipo fijo consumen la primera entrada de ese tipo y Juicio consume todas. El HUD y los pequeños indicadores de tablero proyectan el inventario confirmado. En cadáveres se ocultan los indicadores de unidad viva.
- La pasiva permite elegir el alma inicial. Un enemigo marcado puede ceder su alma al morir por un aliado. El límite, la elegibilidad y la cadencia de extracción de jefes se mantienen en el motor.
- Pacto del guardián aplica el vínculo protector al aliado elegido. Prisión eterna aplica una penalización al próximo movimiento voluntario. Las dos usan indicadores de estado. Redención muestra la curación efectiva y un destello de purificación al retirar un estado. Juicio usa el inventario real para producir las consecuencias confirmadas.
- Cadenas del destino vincula dos enemigos mediante su estado mutuo. El Carcelero moderno no arrastra ni empuja con estas cadenas. Los desplazamientos de habilidades clásicas conservan sus rutas existentes.
- `k2_segunda` muestra solo el alma vital realmente consumida y la salvación que confirma el motor. `k2_puertas` conserva la transferencia de escudo y su límite por ronda. `k2_rey` conserva el contador y muestra los receptores confirmados de su onda mediante las señales de daño.

| Runa exclusiva | Consecuencia presentada |
| --- | --- |
| Cadena extendida, `r2_k2_extendida` | Longitud del enlace hasta la casilla confirmada. |
| Esencia pura, `r2_k2_pura` | Cifra real de daño, curación o escudo del alma. |
| Guadaña extensa, `r2_k2_extensa` | Siega sobre la diagonal habilitada. |
| Condena compartida, `r2_k2_compartida` | Segundo enlace y aplicación en el objetivo elegido por el motor. |
| Transmutación, `r2_k2_transmutacion` | Sustituye el tipo en el mismo hueco y reproduce el cambio de fila. |
| Cosecha voraz, `r2_k2_voraz` | Daño confirmado contra el objetivo marcado. |
| Exorcismo, `r2_k2_exorcismo` | Explosión ligada a la primera extracción excepcional consumada. |
| Alma gemela, `r2_k2_gemela` | Una segunda aplicación compatible con un solo consumo de inventario. |
| Procesión espectral, `r2_k2_procesion` | Solo los aliados adyacentes que reciben escudo tienen un trayecto. |

## Validación

El cliente recupera inventario y estados desde el snapshot. Las secuencias de acciones se descartan al recuperarlo. Se observó una sola captura entre anfitrión e invitado con transporte en memoria, coexistencia con la onda del Bárbaro y reconexión con el mismo inventario y cero repeticiones. La recarga de una expedición en navegador recuperó el inventario y el HUD.

La validación de Canvas mide dimensiones de origen y destino, filas, columnas y anclajes. Se comprobaron prisión llena, la marca compartida, alcances corto y extendido, transmutación y Alma gemela, desaparición de los indicadores con la muerte y orientación del último fotograma. El modo de movimiento reducido usa cuadros fijos. Las cadenas comparten el presupuesto de ocho trayectorias y cada ruta usa hasta veinte piezas.
