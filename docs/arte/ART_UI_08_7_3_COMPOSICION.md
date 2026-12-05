# ART.UI.08.7.3 — Distribución procedural y composición artística

**Alcance:** composición del escenario de Las Catacumbas Olvidadas sobre la arquitectura aprobada ART.UI.08.7.2. No se modifican el generador, el grafo, las acciones, el HUD superior, el guardado ni el cooperativo. No se generan ni retocan recursos raster.

## Implementación

| Archivo | Responsabilidad |
| --- | --- |
| `src/ui/mapComposition.ts` | Geometría visual pura: orden de etapas, posiciones, variación por semilla y análisis de cruces. |
| `src/ui/mapEnvironment.ts` | Aplica la geometría a los botones existentes; escala por superficie, anclajes y encuadre de accesos. Conserva IDs, acciones y revelación original. |
| `src/ui/mapCamera.ts` | Zoom inicial 68,7–72 % en las resoluciones objetivo; encuadre de salas accesibles, límites sobre las dimensiones reales y margen medido para los controles. |
| `src/ui/mapEnvironment.css` | Refuerzo moderado de la sombra existente y separación/legibilidad de rótulos. No altera el arte ni las otras pantallas. |
| `tools/arte/captura_mapa_0873.cjs` | Validación reproducible de geometría, accesibilidad visual y capturas reales en navegador. |

### Distribución

- La composición recibe la semilla estable (`mapSeed` o `seed0`), las anchuras de las etapas y `run.links`. No consume el RNG vivo ni muta `RunState`.
- Las permutaciones de cada etapa se optimizan mediante programación dinámica. Se minimiza primero el número de cruces entre aristas con extremos distintos y, después, la distancia relativa de sus extremos. Para capas de hasta cinco salas la búsqueda es exhaustiva; en capas históricas mayores se acota a cinco órdenes representativos. El índice lógico nunca se renumera.
- Los centros de etapa tienen variaciones de altura controladas y acotadas; cada sala añade un desplazamiento local reproducible. La separación horizontal crece con la densidad de ambas etapas contiguas. La vertical reserva la silueta más alta y el rótulo legible al zoom global: 800–856 unidades para hasta cuatro salas.
- Los centros quedan estables aunque se revele una sala desconocida. Los anclajes de piedra del manifiesto se aplican al arte real, manteniendo las conexiones y superficies coherentes.
- Todos los dioramas tienen una luz de plataforma de 384 unidades; únicamente el jefe dispone de un 18 % adicional (453,12). Cada imagen conserva su relación de aspecto y nunca se gira.
- El puente máster aprobado sigue siendo provisional. Sus copias consecutivas tienen una escala uniforme acotada al 82 % como máximo, para que las conexiones diagonales largas no se conviertan en muros anchos. Cada contenedor sigue representando exactamente una arista, sin introducir rutas, variantes, anclajes nuevos, reglas ni el sistema definitivo de puentes.

La composición conserva el fondo y las ocho capas. Las sombras existentes tienen un refuerzo moderado (opacidad 0,23), sin modificar los PNG ni aplicar filtros a los dioramas. Los rótulos mantienen aproximadamente 14 píxeles de nombre y 11 de estado al alejarse.

### Cámara

Al entrar, el objetivo es la sala accesible y la porción inicial de la expedición. En bifurcaciones el encuadre toma todas las alternativas accesibles, adaptando el zoom si necesitan más altura. Se conserva la rueda, el arrastre, el recorrido completo y el recentrado; el HUD y las acciones no se transforman. El recorte de cámara se calcula contra las dimensiones visuales y el espacio realmente ocupado por los controles existentes.

## Validación reproducible

Se generaron 48 semillas para identificar los casos densos. De ellas se comprobaron 24 semillas únicas de forma exhaustiva en el navegador (72 combinaciones de semilla y resolución): `1–19`, `22`, `33`, `42`, `45`, `47281`. Los casos prioritarios de bifurcación fueron 1, 22, 33, 42 y 45; hasta 16 salas, 30 aristas y ocho bifurcaciones. Tamaños: 1280×720, 1600×900, 1920×1080.

| Verificación | Resultado |
| --- | --- |
| Geometría determinista | Misma composición en repetición; posiciones coinciden con la geometría calculada. |
| Grafo | Mismo número e identificador de todas las salas y aristas; mismos accesos que `availableNodes`. |
| Estado | `RunState` serializado idéntico antes y después de componer y manipular la cámara. |
| Superposiciones | Cero colisiones entre rectángulos de dioramas y rótulos de salas distintas en 72 encuadres iniciales y 72 vistas globales, más seis encuadres de bifurcación. |
| Tipografía | Altura de nombre ≥12 px y estado ≥10 px en todos los encuadres comprobados. |
| Zoom | Inicial 72 % a 1920/1600; 68,72 % a 1280. Mínimo real de vista global entre 13,63 % y 26,49 % según el escenario/pantalla. |
| Recentrado | Regresa al zoom inicial; las alternativas accesibles están visibles y fuera de los controles principales. |
| Jefe | Escala uniforme +18 %, visible y sin deformaciones. |
| Cruces | 219 cruces de orden original **y** 219 después de optimizar, acumulados en 24 grafos. Nueve grafos quedan sin cruces. El generador vigente ya proporciona un orden óptimo en estos casos; los restantes son inevitables mediante mera permutación. No se eliminan por medios artificiales. |
| Compatibilidad | Prueba focalizada previa ART.UI.08.7.2: zoom/arrastre, selección auténtica, avance y recompensa, sesión cooperativa local de dos pestañas y snapshot. |
| Build | `npm run build`: correcto; aviso Vite no bloqueante de tamaño de paquete. |

La evidencia de bifurcaciones se obtiene adelantando solo el estado de una expedición aislada de prueba a una ruta real alcanzable, no jugando todos sus combates. Las capturas son de la interfaz real; no son montajes. No se ejecuta la suite completa ni se efectúan pruebas del servidor cooperativo en línea.

## Evidencia y límites

Las capturas `inicio_*`, `recorrido_*`, `bifurcacion_*` y `jefe_*` se guardan en `docs/evidencia/ART.UI.08.7.3/` (27 PNG). `validacion.json` registra todas las semillas y medidas, inclusive los casos de mayor densidad. Los PNG aprobados siguen intactos.

La vista global de los recorridos más densos exige un alejamiento considerable; la rueda permite inspeccionar cada detalle. Aún se ven cruces de puentes y uniones entre repeticiones del máster. Son limitaciones explícitas de la fase provisional y deben abordarse durante la futura arquitectura definitiva de conexiones, sin cambiar el grafo.

Para trabajar exclusivamente en `main` sin perder modificaciones previas, se utilizó el checkout limpio de la rama existente preparado en ART.UI.08.7.2, sincronizado mediante fast-forward (`290951a`). El checkout original con cambios pendientes permanece intacto y no se utiliza para publicar. No se crean ramas, no se hace reset ni force push. No se inicia ART.UI.08.7.4 sin autorización.
