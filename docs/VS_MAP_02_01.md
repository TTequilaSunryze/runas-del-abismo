# VS.MAP.02.01 — Generador procedural de expediciones

## Implementación

Las expediciones nuevas de ritmo moderno usan el mapa versionado `mapV: 1`. El sistema reutiliza el grafo, motor, pantallas y recursos del juego. Las partidas anteriores conservan sus mapas y reglas; el laboratorio conserva su perfil previo.

| Zona | Salas (incluye descanso y jefe) | Combates | Desconocidas | Élites | Mercader / tesoro / santuario / forja |
|---|---:|---|---|---|---|
| 1 | 9 | 3–4 | 2–4 | 0–1 | 1 / 1 / 1 / 1 |
| 2 | 11 | 3–5 | 3–5 | 0–2 | 1 / 2 / 1 / 1 |
| 3 | 13 | 4–6 | 4–6 | 0–3 | 2 / 2 / 2 / 2 |
| 4 | 11 | 4–6 | 3–5 | 0–2 | 1 / 1 / 1 / 1 |

Total: 44 salas por recorrido. El generador configura filas de riesgo y de servicios, combina pares de alternativas con cuotas equivalentes y valida cada recorrido con un comprobador independiente. Reintento limitado a 256 candidatos, con error explícito si no existe solución encontrada. Las dos primeras salas de Zona 1 son combates; las otras zonas comienzan con elección.

La semilla se deriva de la semilla inicial y la zona, sin modificar el azar del combate al generar el mapa. El estado autoritativo conserva capas, enlaces, recorrido, semilla, historial de zonas, resultados de desconocidas y recompensas. Identidad estable derivada de zona, profundidad e índice (`z1:d1:n1`). No se regeneran los mapas al cargar.

## Recompensas y servicios

- Antes de combatir: reliquias personales. Tras el primer combate de Zona 1, tres hechizos nuevos compatibles sin duplicados (más bonificaciones de reliquias existentes). Tras el segundo, elección de runa común compatible. Las antiguas entregas tempranas no se superponen.
- Descanso: 30 % de vida máxima, una mejora legal de hechizo propio mediante el motor de mejoras, o dos escofinas; elección personal excluyente.
- Élites y jefes reutilizan VS.REL.02: oferta personal del élite y legendaria automática del jefe, sin duplicados dentro del inventario. Se conservan evoluciones y recuperaciones.
- Desconocidas: acontecimiento 60 %, combate 12 %, tesoro 8 %, mercader 6 %, descanso 5 %, santuario 5 %, forja 4 %. Se guarda el resultado antes de entrar.
- La maldición histórica Sin descanso excluye descansos opcionales y transforma un descanso aleatorio en combate; el descanso final obligatorio de VS.MAP permanece. Los desenlaces existentes de llaves y cámaras secretas se conservan como desenlaces de acontecimientos, no como nuevos nodos programados.

## Valores provisionales y límites

Se conservan los valores existentes de VS.REL.02: inicio 67/30/3 % y élite 35/60/5 % (común/rara/legendaria), tres opciones y una selección; sólo las probabilidades legendarias se consideran definitivas en esta fase. La oferta común inicial conserva la cantidad y reglas del sistema rúnico vigente. Las bonificaciones de reliquias no se alteran.

La rareza de acontecimientos (65/30/5 %) queda centralizada, pendiente de la fase del catálogo de 50 acontecimientos. No se crean acontecimientos nuevos ni se inventa una alternativa al agotamiento de reliquias. No se modifica la economía interna de los servicios.

## Validación real

| Zona | Semillas | Mapas distintos | Recorridos enumerados |
|---|---:|---:|---:|
| 1 | 1.000 | 996 | 16.911 |
| 2 | 1.000 | 1.000 | 90.753 |
| 3 | 1.000 | 1.000 | 263.232 |
| 4 | 1.000 | 1.000 | 60.960 |
| Total | 4.000 | 3.996 | 431.856 |

Todos los mapas superaron la validación independiente de longitudes, aperturas, cuotas por ruta, élites opcionales, consecutividad de desconocidas, servicios alcanzables sin élites, conectividad, convergencia y alternativas.

- `npm run build`: correcto, incluido TypeScript y compilación de producción; advertencia habitual por tamaño de paquete.
- 14 archivos de pruebas focalizadas: 339 correctas de 344. Las 18 de VS.MAP.02.01 y las pruebas de reliquias, runas/cooperativo, mercader, clases y grafo histórico pasan. Se adaptaron escenarios específicos que fabricaban mapas históricos para seleccionar explícitamente el perfil anterior; no se alteraron sus expectativas.
- Los cinco fallos restantes ya constaban en [VS.REL.02](VS_REL_02.md): huella histórica de ritmo (470f1889 frente a 66dfc137), tres casos de salas v14 y la antigua tienda compartida sin equipo. No se ocultan ni se cambian sus aserciones. No se detectaron nuevos fallos en la muestra focalizada.
- Pruebas de guardado y migración, resultado desconocido persistido, entrega única, ofertas de ocho clases y reconexión host/cliente con transporte en memoria.
- Capturas reales desde una expedición nueva en navegador, usando el mapa y arte del juego: [1280 × 720](evidencia/VS_MAP_02_01/mapa-1280.jpg), [1920 × 1080](evidencia/VS_MAP_02_01/mapa-1920.jpg). Sin recursos gráficos nuevos.

## Archivos propios de la fase

- `src/game/expeditionMap.ts`: configuración, construcción y validador.
- `src/game/run.ts`: integración, persistencia, navegación y recompensas.
- `src/game/rooms.ts`, `src/ui/app.ts`, `src/ui/screens.ts`: elección y validación del descanso.
- `src/content/story.ts`, `src/content/modes.ts`: información de expedición y descanso obligatorio.
- `tests/expeditionMap.test.ts`, `tests/runas2.test.ts`: cobertura nueva; `tests/arquitecto2.test.ts`, `tests/relics.test.ts`, `tests/merchant.test.ts`, `tests/ritmo.test.ts`: escenarios históricos diferenciados.
- `docs/evidencia/VS_MAP_02_01/`: evidencias visuales.

Se integró sin conflictos el cambio concurrente de legibilidad del HUD (2fc5e73) y se repitieron la compilación y los 14 archivos de pruebas sobre el resultado. No se intervino la copia de trabajo principal ni los archivos de Pixelorama. No se inicia VS.MAP.02.02.
