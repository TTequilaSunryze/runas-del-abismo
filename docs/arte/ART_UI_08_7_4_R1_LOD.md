# ART.UI.08.7.4.R1 — Corrección artística de las conexiones

## Resultado y alcance

La fase aborda el rechazo visual de ART.UI.08.7.4: en la vista lejana la proliferación de escalones visibles competía con los dioramas y saturaba las bifurcaciones. Se conserva íntegro el plan geométrico de las losas, así como la distribución de salas, sus índices y conexiones reales. No se modifican los seis PNG aprobados, el fondo, la lógica procedural, la cámara, el guardado, el cooperativo ni el HUD.

`src/ui/mapConnectionLOD.ts` construye una única selección anidada de fragmentos por arista y una guía de lectura independiente a partir del plan existente. `mapEnvironment.ts` aplica el nivel visual en la actualización que ya emite la cámara; no se modifica `mapCamera.ts`. `mapEnvironment.css` controla visibilidad y opacidades.

### Niveles visuales

| Nivel | Tratamiento |
| --- | --- |
| Global (hasta ~34 %) | Puertas de entrada/salida y máximo tres fragmentos interiores por arista. Guía fina y discreta para conservar la lectura de toda la red. |
| Intermedio (72 %) | Selección anidada más densa, con separación objetivo aproximada de 150 unidades. La guía empieza a desvanecerse. |
| Cercano (100 %) | Selección de escalones más detallada, separación objetivo aproximada de 108 unidades; guía de baja opacidad. |
| Detalle (200 %) | Todas las losas originales del plan, con su escala, orientación, estados y máscaras; ninguna guía visible. |

El número exacto depende de las distancias y de los fragmentos ya existentes, no de nuevas reglas. Las puertas y conjuntos anidados mantienen posiciones estables. Las otras losas se incorporan mediante rampas smoothstep de 34–62 %, 76–104 % y 116–178 %. La opacidad se interpola durante 160 ms y se oculta la capa cuando su peso llega a cero. La guía desaparece gradualmente entre 38–122 %. Se respeta la preferencia del sistema para reducir movimiento.

### Lectura de bifurcaciones

Cada guía corresponde a un único `data-edge` real. Sus nudos nacen de los centros de piedra del plan y se simplifican suavemente; se excluyen las cajas de arquitectura y los rótulos. No se genera ningún camino nuevo ni se agrega una acción de destino. La profundidad en cruces ajenos se expresa con un pequeño corte de la guía inferior, no con un nudo transitable; únicamente los accesos con origen/llegada común comparten la puerta. Disponible, recorrido, bloqueado y descartado mantienen su estado original y la matización cromática de sus losas, con guías complementarias. Al enfocar un destino accesible su guía se lee por encima de las demás, conservando el recorte de arquitectura.

### Anillo

Se utiliza el mismo PNG aprobado. Ancho de 384 a 238,08 (−38 %), alto proporcional, opacidad 1 → 0,32 y filtro de luminosidad 0,74/saturación 0,72. Se desplaza 18 unidades hacia la parte transitable de la plataforma, con el fin de acompañar la piedra en vez de ocupar toda la arquitectura.

## Comparación medida (semilla 22)

Se capturaron ambas versiones con la misma expedición aislada, la misma bifurcación, posiciones de cámara idénticas y 30 aristas. La semilla 22 contiene una bifurcación central de cuatro accesos y los cuatro estados simultáneos. Antes: la versión publicada `2df4520`. Después: R1. Las 15 parejas de capturas a 1280×720, 1600×900 y 1920×1080 incluyen 24 %, 72 %, 100 %, 200 % y la vista global real. A 1920×1080 el mínimo del mapa de esta semilla es 24,09 %, que la interfaz muestra redondeado a 24 %; no alteramos el límite de cámara. En 1600/1280 el recorrido completo requiere respectivamente 18,9 % y 13,7 %, también capturados.

| Zoom | Antes: losas visibles del plan | R1: losas visibles del plan | Reducción | Guías visibles |
| ---: | ---: | ---: | ---: | ---: |
| 24 % / global | 566 | 77 | 86,4 % | 30 |
| 72 % | 566 | 224 | 60,4 % | 30 (atenuadas) |
| 100 % | 566 | 304 | 46,3 % | 30 (casi desvanecidas) |
| 200 % | 566 | 566 | 0 % | 0 |

En el encuadre idéntico de 1920×1080 al 72 % se ven 63 losas frente a 180; al 100 %, 43 frente a 90. En la vista global, contando también las 30 guías, se pasa de 566 a 107 elementos visuales de conexión. El DOM retiene el plan íntegro para poder reanudar las capas sin reasignar geometría: no se afirma una reducción del número total de nodos DOM o de memoria, sino de elementos con pintura visible.

## Validación técnica

Se repitieron las 24 semillas de ART.UI.08.7.4 (1–19, 22, 33, 42, 45, 47281) en tres resoluciones: 72 combinaciones. Se comprobaron los cuatro niveles visuales y la vista global, los índices originales, las acciones accesibles y el mismo `RunState` serializado. Cero aristas perdidas; las guías son representaciones de las mismas aristas. Todos los fragmentos reaparecen al 200 %, sin guía, con identidad y geometría sin cambios. Al arrastrar se verificó que el contador LOD no cambia. En la semilla 22 se verificó además el foco de ruta disponible con el teclado y los cuatro estados presentes. La comprobación de transiciones con movimiento normal midió pesos parciales de 0,118 → 0,5 → 0,882 → 1, con el aumento correspondiente de detalle, no un salto de geometría.

En los 24 mapas el porcentaje de losas visibles fue 13,2–31,4 % en la vista global, 38,5–61,4 % al 72 %, 52,4–77,1 % al 100 % y 100 % al 200 %. La planificación visual adicional se produce una vez por montaje; las actualizaciones al cambiar de zoom consisten en variables CSS y no llaman al planificador de conexiones. Se registran duración de planificación y actualización, recortes en cruces y conteos por nivel en `after_mediciones.json`: promedio 3,38 ms de planificación visual, máximo 11,6 ms y 0,1 ms máximo de actualización LOD. Se cotejaron las guías con las cajas efectivas de arte y texto (cero invasiones detectadas). Los 15 encuadres antes/después coinciden exactamente en la transformación de cámara. No se extrapola una cifra de FPS de producción a partir de Chromium headless.

Se repitió la regresión funcional ART.UI.08.7.2: 3 resoluciones, cámara, arrastre sin selección accidental, clic real, avance al combate y vuelta, recompensa pendiente, voto cooperativo local entre dos pestañas y snapshot. No se ha simulado el servicio cooperativo en línea. `npm run build` correcto; permanece el aviso existente de paquete Vite superior a 500 kB. No se ejecutó la suite masiva.

## Entrega

`docs/evidencia/ART.UI.08.7.4.R1/` contiene capturas runtime antes/después, mediciones y una lámina comparativa. Los cruces topológicos del grafo no planar y discontinuidades de la geometría 08.7.4 siguen existiendo al zoom máximo: se evita ocultarlos mediante cambios de mecánicas. El LOD estratégico reduce su saturación y ofrece lectura específica de ruta. La aprobación estética corresponde al director artístico.

Se mantiene `main` sin crear ramas. El checkout original con cambios pendientes permanece intacto y se trabaja sobre el `main` limpio y actualizado usado en la publicación anterior. Durante el trabajo llegó `e3d5545` (ART.REL.02.2, piloto independiente de reliquias y barra personal); se integró mediante fast-forward sin sobrescribirlo. La comparación controlada conserva la base común `2df4520`, para que el HUD ajeno no contamine el antes/después. En la base final integrada se repitieron las 72 combinaciones y la regresión funcional, con cero guías invadiendo arte/rótulos, los mismos conteos por LOD, promedio de planificación 3,48 ms y máximo 11,2 ms; ver `integrado_mediciones.json` y capturas `integrado_global_*`. No se inicia ART.UI.08.7.5 sin revisión artística.
