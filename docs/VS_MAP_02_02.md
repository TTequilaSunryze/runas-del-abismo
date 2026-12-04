# VS.MAP.02.02 — Resolución de salas desconocidas

Base: VS.MAP.02.01, commit `ef997c7`. Fase limitada a resolución, revelación y persistencia de desconocidas.

## Revisión previa

Ya existían los siete pesos centralizados, la semilla y el grafo por zona, el resultado por identificador estable en `mapResolved`, el registro de recompensas `mapRewards`, la selección de sala autoritativa del anfitrión y el motor de salas y acontecimientos. Se conservan. Faltaban la revelación gráfica del resultado, los metadatos de acontecimientos, la protección de votos atrasados y el guardado inmediato de ciertas salas/recompensas antes de mostrar la confirmación. La prueba anterior comprobaba que aparecían los siete resultados, no su frecuencia.

## Cambios realizados

- Se reutiliza el azar reproducible de la expedición: la tirada de tipo se realiza exclusivamente al entrar, mediante el resultado persistente `mapResolved[zN:dN:nN]`. No hay predeterminación visible ni otra fuente de azar.
- En los acontecimientos se registra una sola rareza objetivo, junto al ID del acontecimiento existente o el indicador de combate narrativo, en `mapUnknownEvents`. La rareza es preparación del futuro catálogo, no una reclasificación de los acontecimientos actuales.
- El mapa conserva el grafo original y la interrogación pixel art existente (`desconocido.png`) hasta entrar. Al entrar y al volver al mapa se muestra el icono del contenido revelado, incluido el pergamino cuando corresponde a un acontecimiento. Las otras desconocidas permanecen ocultas. La vista no modifica ni consulta azar futuro.
- Se comprueba el identificador de nodo de los votos del cliente; una repetición retrasada no puede apuntar a la sala siguiente. El camino registrado y las recompensas completadas impiden reentradas.
- Se guarda de inmediato la selección, los cambios de servicio desconocido y la finalización de la sala en el snapshot local del anfitrión antes de comunicar ese cambio. La copia remota sigue la cola de persistencia existente, evitando su espera habitual para los cambios relevantes de desconocidas. No se modifican Supabase ni sus permisos.
- Se excluyen salas creadas que contengan jefes o unidades marcadas élite cuando el combate se obtiene involuntariamente de una desconocida. Los encuentros y decisiones narrativas existentes se conservan.
- Los servicios siguen siendo los originales, con las mismas reglas, precios, recompensas e inventarios. Las desconocidas no cambian los servicios programados ni sus garantías. Los perfiles anteriores a `mapV:1` permanecen intactos.

## Distribución real

Muestra determinista de 20.000 resoluciones, semilla 20261204, y una muestra sucesiva independiente de 10.000 tiradas de rareza en el mismo algoritmo de azar. Todos los conteos entran en la tolerancia de cinco desviaciones típicas binomiales respecto de la configuración aprobada.

| Tipo | Objetivo | Observado | Frecuencia |
|---|---:|---:|---:|
| Acontecimiento | 60 % | 11.992 | 59,96 % |
| Combate | 12 % | 2.353 | 11,765 % |
| Tesoro | 8 % | 1.624 | 8,12 % |
| Mercader | 6 % | 1.157 | 5,785 % |
| Descanso | 5 % | 1.048 | 5,24 % |
| Santuario | 5 % | 1.037 | 5,185 % |
| Forja | 4 % | 789 | 3,945 % |

| Rareza objetivo | Configurada | Observada | Frecuencia |
|---|---:|---:|---:|
| Común | 65 % | 6.421 | 64,21 % |
| Rara | 30 % | 3.065 | 30,65 % |
| Legendaria | 5 % | 514 | 5,14 % |

Las reglas heredadas de VS.MAP.02.01 siguen vigentes: Sin descanso convierte un descanso aleatorio en combate (sin afectar el descanso final); la llave puede conducir a la Cámara Rúnica como desenlace del resultado acontecimiento. No se añade una octava categoría de tirada ni se vuelve a tirar. La tabla mide las probabilidades base, sin esos modificadores.

## Verificaciones

- 14 pruebas nuevas en `unknownRooms.test.ts`: 20.000 salas, 10.000 rarezas, 56 combinaciones de tipo × héroe, identidad de resultado y RNG al restaurar, ausencia de anticipación, reentrada, cofres, bonificaciones de entrada y recompensas de combate, exclusión de salas creadas con jefes/élites, migración y perfiles históricos.
- Dos pruebas nuevas de `Session` sobre transporte en memoria: voto cliente sin resolución, guardado inmediato, restauración de anfitrión, recompensas exclusivas, voto atrasado y desconexión/reconexión de cliente con un acontecimiento y su ID/rareza inalterados.
- Se repite VS.MAP.02.01: 4.000 mapas y 431.856 recorridos válidos; sin cambios de las cuotas y servicios programados.
- Batería ampliada de 18 archivos: 373/383 pruebas superadas. Se ejecutaron los seis archivos con discrepancias sobre la base limpia `ef997c7` y se reprodujeron exactamente los diez fallos previos (54/64). Ningún fallo nuevo: `ritmo.test.ts` (1), `rooms.test.ts` (3), `sin_equipo.test.ts` (1), `events2.test.ts` (1), `g4_rutas.test.ts` (3), `specialEvents.test.ts` (1). Sus aserciones se mantienen. No se ejecutó la suite completa.
- Build de TypeScript + Vite correcto; sólo la advertencia habitual sobre tamaño del paquete.
- Validación visual real en navegador, usando el generador y el componente de mapa del juego, en un escenario focalizado de prueba: interrogación antes de entrar, descanso revelado al entrar y su icono conservado tras salir; las demás desconocidas siguen ocultas. Todas las imágenes cargan.

| Resolución | Oculta | Revelada |
|---|---|---|
| 1280 × 720 | [Captura](evidencia/VS_MAP_02_02/oculta-1280.jpg) | [Captura](evidencia/VS_MAP_02_02/revelada-1280.jpg) |
| 1920 × 1080 | [Captura](evidencia/VS_MAP_02_02/oculta-1920.jpg) | [Captura](evidencia/VS_MAP_02_02/revelada-1920.jpg) |

## Archivos propios de la fase

- `src/game/expeditionMap.ts`: tipos de resultado y rareza; tirada ponderada común.
- `src/game/run.ts`: metadatos, migración sin azar, revelación, identidad y exclusión de encuentros involuntarios con jefes/élites.
- `src/game/session.ts`: persistencia inmediata, sincronización y votos por nodo.
- `src/ui/panels.ts`: icono y texto según estado revelado, usando recursos existentes.
- `tests/unknownRooms.test.ts`, `tests/runas2.test.ts`, `tests/events2.test.ts`: pruebas.
- `docs/evidencia/VS_MAP_02_02/`: capturas.

## Pendiente exclusivamente para fases siguientes

Conectar la rareza objetivo a los 50 acontecimientos aprobados exclusivos de Catacumbas y sus reglas de selección y encadenado. No se inventan acontecimientos, no se etiqueta artificialmente la rareza de los antiguos y no se vuelve a tirar para añadir rareza a guardados anteriores. Si una sala antigua ya terminada no guardó el ID concreto de su acontecimiento, no se reconstruye por conjetura. El cooperativo se verificó con el protocolo real y transportes en memoria, no con una partida de producción de Supabase; la copia remota sigue siendo asíncrona.

No se inicia VS.MAP.02.03. La copia de trabajo principal y los cambios de Pixelorama no forman parte de esta fase.
