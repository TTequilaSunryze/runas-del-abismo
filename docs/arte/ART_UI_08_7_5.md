# ART.UI.08.7.5 — Despertar rúnico e iluminación definitiva del mapa

**Base:** ART.UI.08.7.4.R2 (`c0dbd99`) sobre `main` (`64b5677`). Navegación sin caminos físicos conservada.
**Estado:** implementación y validación técnica completadas; pendiente aprobación artística. No se inicia ART.UI.08.7.6.

## Resultado artístico

Las salas que aún no se pueden alcanzar duermen a oscuras (5 %) y despiertan cuando la expedición llega a ellas. El sello rúnico anterior (franja `runic_lighting` sobre el borde frontal y anillo `selection_ring`) se retira por completo y se sustituye por el sello aprobado `map_runic_seal_v2`, que rodea la plataforma circular de piedra.

| Estado | Diorama | Sello | Efectos | Rótulo |
| --- | --- | --- | --- | --- |
| Futura | `brightness(.05) saturate(.7)` (también apaga las luces del sprite) | — | — | nombre legible, «Futura»/«Pendiente»/«Sellada» |
| Disponible | 100 %, saturación original | turquesa completo, respiración lenta de 6,4 s (opacidad 0,84–1) | luz ambiental sobre la piedra, 4 partículas sobre la pista del sello | «Disponible»/«Votado» turquesa |
| Bajo el cursor / foco | 115 % | intensificado (`brightness(1.24)`) | luz ambiental plena, 7 partículas | nombre iluminado; tooltip con «Después: …» |
| Posible después | 50 % temporal (`saturate(.85)`) | — | — | «Posible después»; vuelve al 5 % al retirar el cursor |
| Completada | 85 % | dorado tenue estático (opacidad 0,56) | luz dorada estable, sin pulso ni partículas | «Completada» dorado |
| Descartada | `brightness(.05) saturate(.12)` | — | — | nombre apagado y «Descartada» en cursiva rojiza |

Los porcentajes solicitados se aplican tal cual; no fue necesario ajustarlos para la legibilidad (rótulos fuera del filtro del diorama).

### Despertar (≈820 ms)

Cuando una sala pasa de futura a disponible (y la primera sala al comenzar la expedición): luz (0→35 %), color (→56 %), sello completo (38–60 %), pulso mágico elíptico (55–100 %, escala 0,9→1,14, sin rotación), partículas (70–100 %) y estabilización. Es sólo CSS: no retiene clics ni estados; la sala puede elegirse durante la animación. Tras un fundido de escena comienza 260 ms después, ya visible; si la pantalla se repinta a mitad de animación, continúa donde estaba. Con movimiento reducido no hay animaciones, pulso ni partículas: se muestra directamente el estado final.

## Recurso gráfico

- Original recibido conservado byte a byte: `docs/arte/ART.UI.08.7.5/original/map_runic_seal_v2_original.jpg` (SHA-256 `7153b802…a406d`). El adjunto llegó como **JPEG 1024×1024**, no como PNG; se trabajó sobre él sin redibujar.
- `tools/arte/preparar_sello_0875.py`: segmenta la banda del anillo (cierre morfológico y relleno de huecos), la deja opaca —banda oscura, inscripciones y los cuatro medallones intactos— y convierte el resto en alfa por luminancia con despremultiplicado, de modo que se conservan el resplandor y las chispas. Ruido JPEG ≤ 6 eliminado y márgenes recortados (2 px).
- Maestro RGBA: `docs/arte/ART.UI.08.7.5/map_runic_seal_v2_rgba.png` (957×627) y su geometría medida (`…_rgba.json`).
- Recurso de ejecución: `public/map/effects/runic_seal.png` (478×314, RGBA), reducción al 50 % con promediado premultiplicado para igualar la densidad de píxel de los dioramas al 100 %. El script lo reproduce idéntico.
- Los PNG del sello anterior permanecen en `public/map/effects/` sin uso, como los puentes históricos.

## Dimensiones y posicionamiento

- **Referencia: la plataforma, no el sprite.** Elipse de la superficie de piedra medida sobre `platform_master`: semiejes 198,5 × 104,9 px de arte, centro 3,7 px por encima de `surface_center` (ajuste de la silueta superior con error medio de 0,6 px). Los diez dioramas comparten esa plataforma; `SEAL_ANCHORS` admite desplazamientos y escala por tipo (sólo Descanso necesita `dy: +2`).
- **Diámetro: 110 % medido en la pista de inscripciones** (línea media de la banda). La banda ocupa del 91 % al 129 % del radio de la plataforma. Se probó primero un 110 % medido en el borde exterior: la banda (71 % de grosor relativo) quedaba entre el 78 % y el 110 %, cruzando el suelo y la arquitectura de mercader, tesoro, forja, santuario, élite o jefe, o se reducía a una franja frontal si su mitad posterior se ocultaba. Medido en la pista, el sello rodea la piedra y su mitad posterior pasa por detrás de muros y columnas sin máscaras por diorama. Si se prefiere la otra lectura, basta cambiar `SEAL_TRACK_DIAMETER`.
- **Perspectiva:** el sello conserva su proporción horizontal y se comprime en vertical para coincidir con la elipse de la piedra (relación 0,528 frente a 0,648 del recurso).
- **Secciones frontal y posterior:** el mismo PNG se recorta por el eje horizontal del sello (50,7 %). La posterior va detrás del diorama y la frontal delante; ambas se intercalan por profundidad en la capa de localizaciones (z = 3·profundidad, +1 diorama, +2 frontal), de modo que una sala cercana nunca queda tapada por el sello de una lejana.
- Tamaño en pantalla al zoom mínimo: 74 px de ancho como mínimo (1280×720), 102 px (1600×900) y 130 px (1920×1080). Ningún sello se recorta en la vista de recorrido completo de los 216 escenarios.

## Implementación

- `src/ui/mapNavigation.ts`: `sealPlacement` (geometría pura), `RUNIC_SEAL`, `PLATFORM_ELLIPSE`, `SEAL_TRACK_DIAMETER`, `SEAL_ANCHORS`; montaje del sello en dos secciones; estados; partículas sobre la pista; pulso; memoria de presentación del despertar (nunca se guarda); tooltip con los destinos posteriores reales. `navigationEntries` no cambia.
- `src/ui/mapEnvironment.ts`: pasa la escala y el recurso de cada diorama y la capa de localizaciones. Sin cambios de composición, cámara ni acciones.
- `src/ui/mapEnvironment.css`: luminosidad por estado, sello, despertar y movimiento reducido. Sin bordes rectangulares de selección ni rotaciones.
- Sin cambios en dioramas, fondo, distribución procedural, reglas de acceso, combate, guardado, cooperativo ni Supabase.

## Validación (`tools/arte/captura_mapa_0875.cjs`)

Chromium con Vite y partidas de prueba aisladas creadas con el motor auténtico. Semillas 1–19, 22, 33, 42, 45 y 47281; resoluciones 1920×1080, 1600×900 y 1280×720; modos inicio, bifurcación y expedición avanzada: **216 escenarios**, todos correctos.

- En cada escenario: número de salas, estados, acciones y sucesores exactos; `RunState` serializado idéntico antes y después; sin caminos, puentes, losas ni sello anterior; luminosidad computada de cada estado; dos secciones de sello sólo en salas disponibles y completadas, con orden posterior < diorama < frontal y diámetro de pista del 110 %; sin partículas en salas futuras o descartadas; encuadre al zoom mínimo con todos los sellos dentro del visor; cursor sobre la sala con más destinos: vista previa sólo de los sucesores futuros reales (50 %, sin sello, no seleccionables), sala al 115 %, tooltip centrado sobre el diorama con «Después: …» y restauración completa al salir.
- Semilla 22: capturas al zoom mínimo, 72 %, 100 % y 200 % en las tres resoluciones; teclado (Tab hasta la sala, foco visible, vista previa y anuncio accesible).
- Diez dioramas a 100 %: combate, élite, forja, santuario, tesoro, mercader, descanso, acontecimiento (completada, sello dorado), jefe (+18 %) y desconocido.
- Movimiento normal: despierta la primera sala al comenzar; al avanzar, despiertan exactamente las nuevas salas accesibles; respiración y partículas activas después; selección durante el despertar sin bloqueo; activación al hacer clic; flujo auténtico de combate → victoria simulada → sala completada con sello dorado, etapa 1 y bloqueo por recompensa pendiente.
- Cooperativo con dos pestañas y transporte local: voto del invitado sin avance, decisión del anfitrión, sincronización de fase y recorrido, e instantánea guardada.
- Rendimiento (medidas de montaje, no un benchmark): 1,01 ms de media por montaje de navegación (mediana 0,80 ms; máximo 11,1 ms en el primer montaje en frío), entre 2 y 20 imágenes de sello por mapa. Durante un despertar, 16,6 ms por fotograma de media (p95 16,8 ms) en Chromium sin interfaz.
- `npm run build`: correcto (aviso habitual de tamaño de paquete). No se ejecutó la suite completa, conforme a la guía del repositorio.

La progresión del despertar en la grabación y en la prueba de varias etapas se emula avanzando el estado de la partida aislada; la transición real de combate a mapa se valida aparte. El cooperativo no se probó en una sala de Supabase de producción.

## Evidencia — `docs/evidencia/ART.UI.08.7.5/`

- `comparativa_sello_R2_0875.png`, `comparativa_sello_detalle.png`: mismo estado y encuadre, R2 frente a 08.7.5.
- `dioramas_10_tipos.png` y `diorama_*.png`: los diez dioramas con el sello integrado.
- `inicio_*`, `recorrido_completo_*`, `bifurcacion_*`, `expedicion_avanzada_*`, `hover_*`, `hover_global_*`, `zoom_minimo_*`, `zoom_72_*`, `zoom_100_*`, `zoom_200_*` en las tres resoluciones.
- `despertar_1280x720.mp4` y `despertar_640.gif`: grabación del despertar.
- `mediciones.json`: resultados por escenario, dioramas, movimiento y resumen.

## Pendiente de decisión artística

1. Diámetro del sello medido en la pista de inscripciones (recomendado) o en el borde exterior.
2. Valores de luminosidad iniciales: con el 5 % las salas futuras son siluetas negras reconocibles; si se desea intuir algo del interior, un 8–10 % lo permite sin romper el contraste.
