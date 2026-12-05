# ART.UI.08.7.4.R2 — Navegación luminosa de las Catacumbas Olvidadas

## Resultado artístico

La composición deja libre el abismo: no hay puentes, losas, guías, líneas ni anillo permanente. Se reutilizan el fondo, los dioramas, la iluminación rúnica y el anillo aprobados, sin modificar sus PNG. Se mantienen los colores originales de las salas y la escala de plataforma.

| Estado | Tratamiento |
| --- | --- |
| Disponible | Runas turquesa sobre la superficie de piedra, pulso de 5,2 s y tres partículas ascendentes. |
| Completada | Luz dorada tenue y estática; nombre y arquitectura conservados. |
| Futura | Arte original sin luz adicional, salvo la consulta contextual. |
| Descartada | Luminosidad 48 %, saturación 54 %, sin efectos de navegación. |
| Disponible enfocada | Nombre iluminado, anillo discreto, dos partículas adicionales y luz secundaria sólo sobre sucesores inmediatos reales. |
| Activación | Intensificación de 360 ms, en paralelo a la transición ya existente. |

La vista previa se retira al abandonar el cursor o el foco de teclado. Los destinos posteriores indican «Posible después», no se convierten en accesos disponibles. La ayuda existente añade una consulta textual plegable de los posibles siguientes destinos; no dibuja el grafo. Con movimiento reducido se conservan los colores, nombres y estados sin animaciones ni partículas.

## Implementación

- `src/ui/mapNavigation.ts`: `navigationEntries` proyecta únicamente estados y sucesores a partir del `RunState`, `availableNodes` y los accesos del DOM original; `mountMapNavigation` monta y administra las luces, partículas, foco, consulta y activación sin modificar el motor.
- `src/ui/mapEnvironment.ts`: ya no construye geometría de aristas ni importa el render/LOD de puentes. Se conserva el montaje de la cámara, la composición determinista y todos los botones semánticos originales.
- `src/ui/mapEnvironment.css`: efectos de plataforma y estilos accesibles; se retiran los estilos de losas, guías y anillo permanente. Seis capas ambientales y una interfaz fija independiente (siete en total).
- Los archivos de recursos de puentes y los módulos históricos `mapConnections.ts` y `mapConnectionLOD.ts` se conservan, sin uso en el render ambiental R2. El ámbito de esta fase es el escenario aprobado de las Catacumbas (zona 0); no se rediseñan las pantallas restantes ni los mapas de zonas sin escenario aprobado.

## Validación reproducible

`tools/arte/captura_mapa_0874_r2.cjs` utiliza Chromium con Vite y crea partidas de prueba aisladas mediante el motor auténtico. Las semillas son 1–19, 22, 33, 42, 45 y 47281. En cada resolución 1920×1080, 1600×900 y 1280×720 se verifican inicio y bifurcación, con 144 escenarios en total (24 × 3 × 2).

- En todos los escenarios: número de salas, estados, acciones disponibles, sucesores exactos, ausencia de geometría de aristas, integridad de la instantánea del motor, encuadre del recorrido, foco de cursor y restauración de la iluminación. La posición de cada diorama se mantiene al cambiar el zoom y al desplazar la cámara.
- Semilla 22: capturas reales de inicio, bifurcación, recorrido completo, cuatro escalas solicitadas (24 %, 72 %, 100 % y 200 %; cuando el mínimo del mapa es superior se respeta el límite real), cursor y destinos secundarios; foco de teclado verificado en cada resolución.
- Movimiento reducido: partículas no visibles y estados legibles; con movimiento normal se verifica la animación de pulso y partículas y la activación inmediata del efecto durante el clic.
- Selección individual real: la acción cambia la fase a combate. Se simula únicamente la victoria para verificar el flujo de retorno, la sala completada, avance de etapa y bloqueo mientras queda pendiente la recompensa.
- Cooperativo mediante dos pestañas reales del transporte local: voto del invitado sin avance unilateral, confirmación del anfitrión, sincronización de fase y recorrido, y escritura de la instantánea guardada. No se toca el servicio remoto ni su esquema. Evidencia: `cooperativo.json`.
- `npm run build`: TypeScript y compilación Vite correctos. Aviso habitual por tamaño de algunos paquetes. No se ejecutó la suite completa, de acuerdo con la guía del repositorio.

## Medición y límites

En la vista global de la semilla 22 a 1920×1080, R1 mostraba 77 losas y 30 guías (566 losas construidas), mientras que R2 construye cero. Se conservan las 30 aristas lógicas y el encuadre exacto de R1 (`scale(0.240897)`). R2 crea 14 grupos de efectos de sala, 8 visibles en ese estado. En los 144 escenarios, el montaje de navegación mide 0,65 ms de media (0,40–2,50 ms) en esta ejecución local, con 12–16 grupos de efectos, 1–10 visibles de base. La cámara no calcula ninguna geometría de conexión ni actualiza la presentación de rutas por fotograma. Son medidas de montaje, no una afirmación de FPS o benchmark de GPU.

La revisión de legibilidad y calidad artística se apoya en capturas reales; no sustituye la aprobación del director ni predice el rendimiento de todos los equipos. La validación cooperativa se realizó con el transporte de prueba local, no en una sala de Supabase de producción.

## Evidencia

`docs/evidencia/ART.UI.08.7.4.R2/` contiene capturas PNG de las tres resoluciones, la comparativa R1/R2 con la misma semilla y encuadre, `mediciones.json` y `cooperativo.json`. La comparación combina las capturas reales, no genera arte. Para inspección a resolución nativa se conservan ambas capturas por separado (la referencia R1 está en `docs/evidencia/ART.UI.08.7.4.R1/integrado_global_1920x1080.png`).

Estado: implementación y validación técnica completadas; pendiente revisión artística. No se inicia ART.UI.08.7.5.
