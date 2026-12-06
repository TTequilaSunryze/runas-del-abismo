# ART.GLOBAL.02.1 — Refinamiento artístico del mapa de expedición

**Estado: implementado, validado y publicado en `main`. Pendiente de la aprobación visual de Rodrigo**: la fase no se considera artísticamente cerrada sin ella.

Corrige los puntos de la revisión visual de ART.GLOBAL.02 (`84368b3`). Sólo presentación: sin cambios de mecánicas, rutas, conexiones, generación del mapa, condiciones de acceso, reliquias ni cámaras de recompensas. No se ha redibujado ningún original ni se ha creado ningún recurso nuevo. Los seis iconos B11 no se han generado, como se indicó.

## Cambios

| Punto | Antes (`84368b3`) | Después |
| --- | --- | --- |
| 1 · Banda: oro, escofinas, vida | Lora 15 px, sombra suave | Lora 17–22 px, blanco cálido, contorno oscuro; iconos aprobados con realce leve. Cifras de vida 14–18 px con contorno de 1 px. La banda conserva B01, su distribución y sus 52/72 px. |
| 1 · Medallones y volumen | Icono bronce sobre interior oscuro, apagado | Iconos B07 al 56 % con brillo y contraste reforzados, más un halo cálido; separación del medallón respecto al fondo mediante sombra. |
| 2 · Reliquias | Marcos cuadrados morados (`carta-*` 33×33) | Marcos ornamentales compactos con los círculos aprobados **A06/A07/A08** (común bronce, rara azul, legendaria oro), intensificados para leerse sobre el escenario, y disco oscuro de legibilidad. Iconos pixel originales a escala entera (32 px en 48; 64 px en 80 a 1920 × 1080). Sin panel, sin ranuras vacías, con desplazamiento horizontal y consulta de nombre, rareza y efecto en B06. |
| 3 · Foco y estados | Rectángulo de foco genérico de los botones | Anillo circular (`box-shadow` con radio 50 %) sin contorno rectangular. Se mantienen los estados normal, hover, pulsado y deshabilitado ([lámina de estados](capturas/despues/estados-medallon-1280.png)). |
| 4 · Cartela de zona | «Elige la siguiente sala.» partida en dos líneas por un `max-width` circular | La instrucción ocupa el ancho de la placa: una línea cuando cabe y reparto equilibrado (`text-wrap: balance`) en la votación cooperativa. Espaciado vertical de 8 px entre placa y progreso, con progreso y texto mejor contrastados. A12 sin cambios. |
| 5 · Salas futuras | `brightness(.05)`: siluetas negras | `brightness(.42) saturate(.3)`: silueta y detalle reconocibles, frías y apagadas. Disponibles a brillo completo con sello turquesa; completadas cálidas (0,85) con sello sepia. Las desconocidas siguen usando el diorama `unknown` y no revelan nada. El despertar arranca desde el nuevo nivel, sin parpadeo a negro. |
| 6 · Controles inferiores | Medallones de 48 px | Medallones de 52–64 px (superficie ≥ 52 px) en la misma ubicación, iconos con más contraste y porcentaje de zoom en 16–20 px con contorno. Mismas funciones. |
| 7 · Volumen compartido | Pista oscura casi invisible; silenciado con doble atenuación (filtro de pista y `opacity: .48` de la portada) | Pista aclarada y perfilada, y tirador mayor. El silenciado se reconoce por la desaturación y sigue visible. Se corrige en portada, ajustes, banda, asentamiento y combate (un único componente). |
| Encuadre | Con fila de reliquias y cartela, la cámara reservaba toda la franja superior (zoom del 15 % en un caso a 1280) | La cámara compara el espacio bajo la cartela y el espacio a su derecha, y usa el que da más detalle (20 % en el mismo caso). Siguen reservadas fila, avisos, votos y controles. |

## Recursos reutilizados

- B01 (banda), B02 (medallones), B04 (vida), B05 (volumen), B06 (paneles), B07 (iconos), B08 (avisos) y B10 (separador), sin cambios en sus archivos.
- A06 `circulo-comun.png`, A07 `circulo-raro.png` y A08 `circulo-legendario.png` (ART.REL.05.3), usados ahora también como marcos de la fila de reliquias.
- A12 `placa-rareza.png` (cartela), los iconos pixel 64×64 aprobados y los 112 iconos de reliquias, sin modificar.

Los realces (brillo, contraste, sombras) se aplican en CSS sobre los archivos aprobados, que no se alteran.

## Archivos modificados

| Archivo | Cambio |
| --- | --- |
| `src/ui/ornamental.css` | Contraste de banda, iconos y medallones; foco circular; volumen visible; marcos A06–A08 de la fila de reliquias. |
| `src/ui/mapEnvironment.css` | Cartela (instrucción en una línea y espaciado), salas futuras, inicio del despertar, controles inferiores y porcentaje de zoom. |
| `src/ui/mapCamera.ts` | Elección del espacio libre con más detalle (bajo la cartela o a su derecha). |
| `tools/arte/validar-art-global-02-1.cjs`, `tools/arte/pantallas-art-global-02-1.cjs` | Validación runtime de esta fase (requieren `playwright-core` y Chromium aparte). |
| `docs/arte/ART.GLOBAL.02.1/` | Este informe, capturas y mediciones. |

## Validación

Capturas reales en Chromium a **1280 × 720 y 1920 × 1080** ([después](capturas/despues/), [comparativas antes/después](capturas/comparativas/)). Partidas locales desechables creadas por el motor; sin guardados reales ni Supabase.

- **Individual:** 0, 1, 5, 15 y 30 reliquias, mapa inicial y avanzado, vida al 55 % y al 30 %.
- **Cooperativo:** 2 jugadores con votos y 5 reliquias; 4 jugadores con votos y 15 reliquias; 2 jugadores desconectados con 30 reliquias; 4 jugadores con anfitrión ausente y aviso transitorio sin reliquias.
- **Interacción:** tooltips de reliquia y medallón (B06), ayuda y relato abiertos, estados de medallón, foco, 34 tabulaciones de teclado y movimiento reducido.
- **Pantallas compartidas:** portada con sonido y silenciado, ajustes, selección de expedición, ficha de grupo, combate y cámara de reliquias.

Mediciones automáticas ([después](capturas/mediciones-despues.json), [antes](capturas/mediciones-antes.json)):

| Criterio | Resultado (18 casos) |
| --- | --- |
| Solapamientos con salas accesibles, votos o entre piezas fijas | **0** |
| Rótulos de cualquier sala bajo la interfaz fija (informativo) | **0** (antes había 1 en cooperativo de 4) |
| Desbordamientos o textos recortados | **0** |
| Nombre de zona | 1 aparición |
| Reliquias visibles = obtenidas; flechas sólo con 30 | 0 / 1 / 5 / 15 / 30 ✓ |
| Foco de medallón | `outline: none`, anillo circular, radio 50 % |
| Animaciones activas con movimiento reducido | 0 |
| Cámara de reliquias | idéntica antes y después ([comparativa](capturas/comparativas/pantalla-camara-reliquias-1280.jpg)) |

### Pruebas
- `npm run build`: limpio (sólo el aviso histórico de chunks mayores de 500 kB).
- Suite completa en `84368b3` y en esta fase: **1.041 superadas, 47 fallidas y 2 omitidas en ambos estados, con una lista de fallos idéntica.** Los 47 fallos son preexistentes (los mismos que en ART.GLOBAL.02 y en `97ca680`) y ajenos a la interfaz. **Ninguna regresión nueva.**

## Incidencias
- En las capturas, Inter y Pixelify Sans (Google Fonts) aparecen sustituidas porque el entorno de validación no tiene acceso a ese dominio. Lora, servida en local, es la real.
- Errores `BroadcastChannel is closed` en el script de pantallas: proceden de cambiar de sesión de prueba dentro de la misma página. Ocurren igual antes y después.
- El estado deshabilitado del medallón se comprueba deshabilitando temporalmente los controles en el DOM de prueba. En el juego normal esos botones no se deshabilitan.
- El aviso «Partida abandonada.» de la portada (primera captura de la revisión) pertenece al menú pixel y no se ha modificado.

## Commit y despliegue
- Commit de la fase: `a12431b` en `main` (sobre `84368b3`, sin trabajo ajeno pendiente de integrar).
- Despliegue: ejecución `47678602782` de «Compilación y despliegue a GitHub Pages». Trabajos `build` (1 min 13 s) y `deploy` (11 s) correctos el 06/12/2026. Única anotación: el aviso genérico de GitHub sobre la retirada de Node 20 en las acciones.
- No se ha podido abrir la web publicada desde el entorno de trabajo, que no tiene acceso a ese dominio. La verificación es el resultado del flujo de despliegue.
