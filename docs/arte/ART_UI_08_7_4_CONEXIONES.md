# ART.UI.08.7.4 — Sistema de conexiones flotantes

## Alcance e inventario

Se sustituye la representación provisional de las aristas de Las Catacumbas Olvidadas por losas independientes. Se utilizan exclusivamente los seis diseños aprobados entregados en `Puente de piedra`. Los ficheros recibidos eran JPG, no PNG; se archivan íntegros en `docs/arte/ART.UI.08.7.4/originales`, con hash SHA-256 verificado. La preparación es una extracción técnica no destructiva, sin repintar ni generar ilustraciones: clave verde, descontaminación de bordes, recorte, anclajes y reducción proporcional NN. El PNG RGBA queda en `public/map/bridges/stones/`.

| ID | Variante | PNG a 2× | Luz de referencia |
| --- | --- | --- | --- |
| 01 | Principal | 194×88 | 96 |
| 02 | Mediana | 154×94 | 76 |
| 03 | Irregular | 186×116 | 92 |
| 04 | Agrietada | 193×88 | 96 |
| 05 | Vegetación | 197×110 | 96 |
| 06 | Rúnica | 194×88 | 96 |

`floating_stone_06_light.png` es exclusivamente una máscara derivada de los píxeles existentes de la runa, no un séptimo diseño; permite aplicar su luz sin alterar la piedra. `manifest.json` registra origen, dimensiones, recorte, anclajes de la superficie, hashes y estadísticas de la extracción. Se verificó cero residuos cromáticos de clave en contornos con la prueba de alfa/despill del proceso. La revisión visual conserva la silueta, vegetación, grietas y orientación. Véase `revision.png` (lámina de procesamiento, no captura runtime).

Los tres PNG de puente viejo se retiraron únicamente de las rutas públicas de ejecución, después de cotejar su SHA-256 con la copia archivada en ART.UI.08.7.1. Sus originales procesados y el informe histórico se conservan; no se pierde arte.

## Arquitectura

| Archivo | Función |
| --- | --- |
| `src/ui/mapConnections.ts` | Plan visual puro: curvas, carriles, distribución determinista de losas, obstáculos, recuperación de huecos y estado. |
| `src/ui/mapEnvironment.ts` | Integra el plan en la capa de conexiones, con anclaje en piedra, profundidad e iluminación independientes. |
| `src/ui/mapEnvironment.css` | Intensidad/diferenciación de estados y oclusión, sin rotar ni deformar sprites. |
| `src/ui/mapStoneLayout.json` | Dimensiones y anclajes técnicos de las seis variantes. |
| `tools/arte/preparar_losas_0874.py` | Preparación reproducible a partir de los JPG aprobados. |
| `tools/arte/captura_mapa_0874.cjs` | Revisión automatizada y capturas reales en navegador. |

No se modifica `mapComposition.ts`, `mapCamera.ts`, el fondo, los dioramas, la generación lógica, `RunState`, la sesión, los guardados, el combate ni la barra superior. Se mantiene una representación por cada `run.links[col][i][j]`, con identificadores de origen y destino, y se reutilizan los botones del mapa existentes como únicas acciones de selección.

### Geometría y profundidad

- Los puntos de entrada y salida se calculan sobre la superficie de piedra. Cada extremo lógico tiene una losa de entrada/salida compartida exclusivamente con sus conexiones reales: por tanto, un cruce ajeno no se convierte en bifurcación ni destino clicable.
- Curvas cúbicas y asignación de carriles por intervalos de altura separan las rutas simultáneas. La distancia usa unidades anisótropas según la perspectiva de la losa. La escala es uniforme dentro de cada corredor (52–100 % del tamaño nominal); hay recuperación local con la variante mediana cuando el espacio libre es estrecho. Nunca se gira, deforma ni estira una imagen.
- Las envolventes conservadoras de arte y rótulos impiden que una losa invada plataformas, arquitectura o texto. La anchura se estima a partir de la tipografía real de 24 px, también para el zoom global de 1280×720. Al cambiar el nombre revelado de una incógnita se adapta su reserva de lectura; el estado por sí solo no altera el trazado.
- Se reserva por franjas de altura para evitar monopolizar un corredor. Las interrupciones grandes se recuperan primero con losas medianas, después mediante un rodeo local de espacio libre. Sólo en cruces transversales se admite una pequeña oclusión de una losa inferior: no más del 48 % de su caja. El orden de profundidad conserva la separación entre ambas rutas. No se admiten oclusiones deliberadas de dioramas o rótulos.
- La variante principal predomina. Las demás se distribuyen por mezcla determinista de semilla, índice de arista y posición. Las rúnicas marcan puntos importantes y discontinuidades; no consumen el RNG del juego.
- Consultar o enfocar un destino accesible destaca exclusivamente su ruta real y atenúa las restantes alternativas accesibles, sin modificar la acción. Es una ayuda de lectura en grafos densos, no un control adicional ni una nueva regla.

### Estados

| Estado visual | Fuente | Tratamiento |
| --- | --- | --- |
| Disponible | Sala seleccionable de la etapa vigente conectada desde la sala recorrida | Luz natural y máscara rúnica turquesa 0,92 |
| Recorrido | Par consecutivo de `trail` ya completado | Luz estable, máscara 0,36 |
| Bloqueado | Potencialmente alcanzable en adelante o acceso pendiente/sellado | Menor luz, sin máscara |
| Descartado | Decisión anterior o ruta no alcanzable desde la frontera actual | Menor saturación/presencia, sin máscara |

Los estados provienen de `trail`, `step`, conexiones y clases semánticas del mapa actual. La presentación no concede accesos. Una partida inicial no tiene un puente disponible anterior a la primera sala; las conexiones futuras se muestran bloqueadas hasta que corresponda.

## Validación

Se seleccionaron 24 semillas distintas (1–19, 22, 33, 42, 45, 47281) a partir de 48 candidatos. Se incluyeron las de mayor número de bifurcaciones, con hasta 30 aristas y ocho bifurcaciones. Las 72 combinaciones de semilla y resolución se ejecutaron en Chromium real a 1280×720, 1600×900 y 1920×1080.

- Conteos e IDs de aristas exactos; ninguna conexión larga sin losas internas. Cada punto compartido pertenece sólo a una salida o llegada común real. Ninguna losa cambia las reglas ni introduce acciones.
- En zoom inicial, recorrido completo, seis escenas de bifurcación y seis primeros planos al 200 %, se cotejaron las cajas efectivas de losas, dioramas y rótulos. No se detectaron invasiones de dioramas ni rótulos. El único solapamiento permitido es el cruce transversal inferior explícitamente marcado y comprobado dentro del límite de oclusión. No se detectaron solapamientos de losas consecutivas de una misma ruta.
- Misma geometría y variantes al desplazar y ampliar, y al reconstruir la misma expedición con la misma semilla. Rutas activas enfocables con teclado, estados comprobados por clase y valores de máscara; seis escenas con los cuatro estados simultáneos.
- `RunState` serializado intacto al cambiar la cámara. Se repitió ART.UI.08.7.2 con selección auténtica, bloqueo por recompensa pendiente, recorrido, voto cooperativo local entre dos pestañas y snapshot. No se comprobó el transporte cooperativo en línea. No se ejecutó la suite completa.
- Se midió tiempo del planificador, no se afirma una cifra de FPS de producción. La cámara transforma el escenario existente y no recompone las losas. Los datos se guardan en `docs/evidencia/ART.UI.08.7.4/validacion.json`.
- Compilación TypeScript/Vite correcta; aviso de tamaño de paquete no bloqueante.

### Límite artístico que permanece visible

En las 24 expediciones distintas se dibujan 140–566 losas por mapa (incluidas las puertas); se registraron cinco oclusiones inferiores controladas en total, cero aristas sin losas internas y tres reconstrucciones con resultado idéntico. Distribución total de las seis variantes: 01 = 3965, 02 = 1939, 03 = 428, 04 = 364, 05 = 305, 06 = 1217. La principal es la más frecuente en las 24 semillas (al menos el 48 % por mapa). La preparación geométrica promedió 7,2 ms en el equipo de prueba a 1920×1080; máximo 21,3 ms entre las 72 ejecuciones. Los siete PNG de ejecución (seis ilustraciones y una máscara) suman 175.930 bytes.

La composición aprobada de salas es fija y el grafo vigente permite haces completos de múltiples aristas. Por ello no es posible garantizar una separación idéntica en cada salto sin modificar ruta, densidad, ubicación de sala o superponer elementos. Los recorridos más densos conservan algunas interrupciones deliberadas más largas (máximo medido entre centros consecutivos: 356,6 unidades de mundo en semilla 22), para no invadir etiquetas ni crear falsas uniones. Se señalizan sus límites con piedra rúnica donde cabe y se puede consultar el recorrido exacto enfocando su destino. **Esto requiere revisión visual del director:** no se reclama que todos los cruces de un grafo no planar desaparezcan o que la distancia sea idéntica en los 24 casos. La evidencia global y los primeros planos permiten decidir si se requiere otra iteración de esta misma fase.

Las capturas `inicio_*`, `recorrido_*`, `bifurcacion_*`, `ruta_destacada_*`, `detalle_*` y `jefe_*` son de la interfaz real. Las bifurcaciones usan un snapshot de prueba de una ruta alcanzable en una expedición aislada, no una partida personal ni una simulación de todos los combates.

## Publicación

Se trabaja sobre el `main` limpio y actualizado usado en ART.UI.08.7.3. El directorio original con cambios pendientes permanece intacto. No se crea ninguna rama ni se fuerza la sincronización. No se inicia la fase siguiente antes de revisión artística.
