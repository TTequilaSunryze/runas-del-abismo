# ART.GLOBAL.02 — Unificación artística global e integración ornamental

**Estado: implementado y validado en `main`.** Fase de presentación autorizada por el director. No se ha modificado balance, héroes, hechizos, runas, reliquias, generación del mapa, progresión, recompensas, economía, IA, guardados, Supabase ni reglas del multijugador. No se ha eliminado ningún recurso histórico.

| Documento | Contenido |
| --- | --- |
| [NORMATIVA_ARTISTICA_GLOBAL.md](NORMATIVA_ARTISTICA_GLOBAL.md) | Normativa vigente (dos familias, biblioteca común, reglas). Incorporada a [ART.001](../DIRECTIVA_ARTISTICA.md). |
| [manifiesto.json](manifiesto.json) | Manifiesto de recursos nuevos: original, SHA-256, máster, PXO, ejecución, cortes de `border-image`. |
| [galeria/comparativa-recursos.png](galeria/comparativa-recursos.png) | Galería comparativa: original → máster adaptado → ejecución a tamaño real, sobre fondo oscuro y claro. |
| [capturas/](capturas/) | Capturas reales: `despues/`, comparativas antes/después en `comparativas/` y mediciones automáticas. |

## 1. Originales verificados

Rodrigo entregó 13 JPEG (`Colección sin título.zip`). Se identificaron, se conservaron byte a byte en `originales/` (SHA-256 en el manifiesto) y se asignaron así:

| Id | Original | Uso |
| --- | --- | --- |
| B01 | `…HUD_87fedfb2` (2928×352) | Banda superior |
| B02 normal / hover / seleccionado | `…c11be90e`, `…eeb9bd83`, `…6358ad1d` (2048²) | Medallones de acción |
| B04 marco / vida / escudo | `…bff7537f`, `…b57f0a69` (5856×704), `…0096edb2` | Barra de vida y escudo |
| B05 pista / tirador | `…d232645b` (fondo blanco), `…e37cef77` | Control de volumen |
| B06 | `…c9d56f96` (1264×848) | Panel de consulta |
| B07 | `…b4bf8393` (1376×768, lámina 4×2) | 8 iconos de navegación |
| B08 | `…461dfc3d` (fondo blanco) | Cartela de avisos |
| B10 | `…233ec0bf` (512×2064) | Separador vertical |
| B03 | **no entregado** | Verificada su necesidad: no hace falta. Los contadores van sin caja dentro de la banda (§6.2: «no introducir cajas individuales innecesarias»). No se solicita. |
| B09 | descartado por el director | No generado ni integrado. |

## 2. Preparación técnica de recursos

Script reproducible: `python3 -I tools/arte/preparar-art-global-02.py <carpeta de originales>`.

- **Desmatizado.** Fondo negro o blanco eliminado por inundación desde los bordes, con borde suave y color despremultiplicado. Los interiores oscuros del material nunca se vuelven transparentes. Los iconos B07 eliminan además las bolsas de negro puro encerradas por el trazo. En B06, el surco que comunicaba con el fondo por las esquinas se recuperó como material opaco con su color original.
- **Bandas** (B01, B04, B08, B05). Se trocean en remate izquierdo, tramo liso repetible, remate derecho y ornamento central. El hueco interior se iguala por filas para que no haya juntas; el metal no cambia. El ornamento central se funde lateralmente sobre el tramo. En ejecución se montan con `border-image` y `round`, así que ningún ancho estira un remate.
- **Medallones B02.** Los tres originales tenían el anillo a distinto tamaño. Se normalizaron al mismo diámetro (160 px en un lienzo de 192) y al mismo centro, para que el estado no «salte» al pasar el ratón.
- **B07.** Lámina separada en 8 iconos cuadrados con transparencia real. Conservan su acabado de alta definición (no son pixel art).
- **Maestros y PXO.** 21 PNG RGBA a resolución original y 21 PXO v8 con capas `Original adaptado` y `Retoque`. Se escriben con la estructura exacta que guarda Pixelorama v1.2.4, tomada de `ART.REL.05.3/maestros/A09.pxo`. Pixelorama no está disponible en el entorno de trabajo, y el director autorizó resolverlo de la mejor manera posible. Prueba de ida y vuelta en los 21: diferencia máxima 0.
- **Ejecución.** 23 PNG optimizados en `public/ui/ornamental-global/` (953 KB en total), a 2× del tamaño de uso a 1920 × 1080.
- **Legibilidad a tamaño real.** Comprobada en la galería y en las capturas: banda de 52/72 px, medallones de 48–64 px, vida de 26–36 px, pista de 16–22 px y avisos de 56–80 px.

No se ha redibujado ni sustituido ningún recurso aprobado. Ninguna adaptación cambia el diseño.

## 3. Implementación

### 3.A Estructura del mapa
- **Nombre de zona una sola vez.** Cartela A12 con nombre, «Zona n de N» e instrucción de navegación. La banda oculta `.zone` en la pantalla de mapa (perfil `#app[data-screen]`). Las zonas 2–4 muestran el nombre en su cabecera y el progreso en la instrucción.
- **Identificador de expedición** visible sólo en partidas en línea, con tooltip explicativo.
- **Botón de mapa y tecla M.** Con escenario no abren ni superponen el tablero histórico (ni siquiera arrastrando `mapOpen` desde otra pantalla). En las zonas 2–4 y fuera del mapa conservan su función.
- **Controles de cámara.** Medallones B02 con iconos B07 (alejar, porcentaje, acercar, centrar, recorrido completo y ayuda). Mismas funciones de `MapCamera`.
- **Encuadre.** La cámara se vuelve a medir cuando cambian la banda, la fila de reliquias, la cartela, los avisos, los votos o los controles (`ResizeObserver` y evento `rda-hud-layout`). Mientras el jugador no la mueva, vuelve a encuadrar las salas accesibles. El encuadre inicial incluye la sala de procedencia.

### 3.B Banda superior (B01 + B10)
Grupos diferenciados: sesión (código en línea y zona fuera del mapa) | recursos económicos (oro y escofinas con sus iconos aprobados, sin cajas) | vida y escudo (B04) | controles de sistema (medallones). Separadores B10 entre grupos. Altura de 52 px a 1280 × 720 y 72 px a 1920 × 1080. Sin reliquias. Se aplica en todas las pantallas de expedición; el combate conserva su HUD (ART.UI.07).

### 3.C Fila independiente de reliquias
Fila propia inmediatamente bajo la banda, a todo el ancho, sin bandeja ni fondo ni casillas vacías. Sólo muestra las reliquias del jugador local, con iconos y marcos de rareza originales y tamaño uniforme (40 px con icono de 32; 72 px con icono de 64 a 1920 × 1080). El efecto se consulta en el tooltip B06. Desplazamiento horizontal con rueda y flechas cuando no caben; sin reliquias desaparece por completo. En el mapa con escenario flota sobre él y la cámara reserva su altura; en las demás pantallas ocupa su sitio en el flujo. No se ha tocado la adquisición, activación ni el inventario de reliquias.

### 3.D Componentes compartidos
- **Vida y escudo (`hpBar`).** Marco B04 independiente. Relleno carmesí de vida y azul de escudo recortados por ancho; vida perdida sobre el fondo oscuro del marco. Mismos cálculos y cifras legibles en Lora.
- **Volumen (`frontVolume`).** Un único control en portada, ajustes, banda, asentamiento y combate: medallón con iconos B07 de sonido y silencio, más pista y tirador B05. Mismas acciones (`mute`, `data-volume`), valores y preferencias.
- **Paneles B06.** Tooltip global (también la consulta de reliquias), ayuda del mapa, relato y avisos, y el diario de ecos. Nueve cortes con esquinas de 75 px que nunca se deforman.
- **Avisos B08.** Contenedor `.orn-notices` fuera de la banda para `ui.notice`, «Conexión perdida: reconectando…» y «Anfitrión desconectado». Mismos textos, condiciones y temporizadores. Las alertas llevan un rombo carmesí; el glifo ⚠ se retiró por ser emoji.
- **Carril lateral.** Medallones B02: Hechizos con `grimorio` (antes mostraba la moneda Ecos), Runas con el icono B07, Grupo con `grupo` y Equipo con `mochila`. Las pestañas de la ficha también usan iconos explícitos en lugar de emojis.
- **Tipografía.** Lora mediante `--font-story`. Se retiró el alias `MapLora`.

## 4. Archivos modificados

| Archivo | Cambio |
| --- | --- |
| `src/ui/ornamental.ts`, `src/ui/ornamental.css` | **Nuevos.** Biblioteca de componentes ornamentales compartidos. |
| `src/ui/panels.ts` | Banda (`topBar`), avisos, `sysButtons` fuera de combate, `hpBar`, `escofinas`, oro, `sideRail` y pestañas de la ficha. |
| `src/ui/frontArt.ts` | `frontVolume` unificado. |
| `src/ui/relicView.ts` | Fila independiente bajo la banda y altura publicada en `--relic-row-h`. |
| `src/ui/app.ts` | Perfil `data-screen` y tablero histórico bloqueado sobre el escenario. |
| `src/ui/screens.ts` | Instrucción del mapa con progreso separado del nombre. |
| `src/ui/mapEnvironment.ts`, `.css` | Cartela, medallones de cámara, paneles B06, encuadre con sala de procedencia y retirada de `MapLora`. |
| `src/ui/mapCamera.ts` | Reserva dinámica del HUD y reencuadre mientras no se haya interactuado. |
| `src/ui/style.css`, `src/ui/combatHud.css` | Exclusión de `.orn-medal` del forro de botones pixel (una línea cada uno). |
| `public/ui/ornamental-global/` | **Nuevo.** 23 recursos de ejecución. |
| `docs/arte/DIRECTIVA_ARTISTICA.md`, `AGENTS.md` | Dirección híbrida incorporada a ART.001. |
| `.agents/skills/rda-pixelorama-art/references/referencias.md` | Corrige la referencia desactualizada a `mapa_*` y añade la biblioteca global. |
| `docs/arte/ART.GLOBAL.01/NORMATIVA_ARTISTICA_GLOBAL.md` | Marcada como superada (se conserva). |
| `tools/arte/preparar-art-global-02.py`, `galeria-art-global-02.py`, `validar-art-global-02.cjs`, `pantallas-art-global-02.cjs` | **Nuevos.** Preparación, galería y validación reproducibles. Los `.cjs` necesitan `playwright-core` y Chromium instalados aparte, como `captura_mapa_0875.cjs`; no son dependencias del proyecto. |

## 5. Validación

### Capturas reales (Chromium, 1280 × 720 y 1920 × 1080)
Partidas locales desechables creadas por el motor (`newRun`), sin tocar guardados reales ni Supabase. Casos:
- individual;
- cooperativo de 2 y de 4 con votación;
- desconexión;
- anfitrión ausente con aviso transitorio;
- zonas 1–4;
- mapa inicial y avanzado;
- 0, 1, 6, 12 y 30 reliquias;
- estados de vida y escudo, y volumen;
- tooltips de reliquia y medallón;
- ayuda y relato abiertos;
- diario de ecos;
- teclado (34 tabulaciones);
- movimiento reducido;
- portada, ajustes, selección de expedición, multijugador, fichas, combate y cámara de reliquias.

Las zonas 2–4 se obtienen fijando `run.zone` sobre una partida de prueba, por lo que su grafo es el de la zona 1.

### Mediciones automáticas ([después](capturas/mediciones-despues.json) frente a [antes](capturas/mediciones-antes.json))

| Criterio | Antes (`97ca680`) | Después |
| --- | --- | --- |
| Apariciones del nombre de zona en el mapa con escenario | 3 | **1** |
| M / botón de mapa abre el tablero histórico sobre el escenario | sí | **no** |
| Código de expedición en partida local | visible | **oculto** (visible en línea) |
| Elementos desbordados en la barra a 1280 (1–30 reliquias) | 1–27 | **0** |
| Solapamientos con salas accesibles, votos o entre piezas fijas | — | **0** en los 24 casos |
| Emojis en la banda | sí | **no** |
| Familia tipográfica de banda, cartela, rótulos y zoom | Inter / Pixelify / MapLora | **Lora** |
| Animaciones activas con `prefers-reduced-motion: reduce` | — | **0** |
| Orden de teclado | — | Salas → cámara (5 medallones) → ayuda → relato → votos → carril → ficha → volumen → abandonar → reliquias, todos con `aria-label` |

Queda un caso informativo, no crítico. En cooperativo de 4, el rótulo de una sala **futura** fuera del área libre cae bajo el HUD, y se ve al desplazar la cámara. Las salas accesibles nunca quedan tapadas.

### Pruebas
- `npm run build`: limpio (solo el aviso histórico de chunks mayores de 500 kB).
- Suite completa de regresión, antes y después: **1.041 superadas, 47 fallidas y 2 omitidas en ambos estados, con una lista de fallos idéntica** (comparada archivo a archivo). Los 47 fallos son previos a esta fase y ajenos a la interfaz (por ejemplo `v4`, `v5`: zona 4, jaula, «sin descanso», espera de Listo). Ninguna regresión.

## 6. Pantallas

| Pantalla | Estado |
| --- | --- |
| Mapa de expedición (zona 1 con escenario) | **Adaptada** por completo. |
| Mapa histórico (zonas 2–4) | Banda, reliquias, carril, avisos y tooltips adaptados. Tablero sin cambios (no hay escenario aprobado). |
| Tienda, mercader, eventos, salas (forja, santuario, descanso, tesoro), final | **Adaptadas** con los componentes compartidos (banda, fila de reliquias, avisos, vida, volumen, tooltips, carril). Distribución interior sin cambios. |
| Portada, ajustes, selección de expedición, multijugador | Volumen y tooltips unificados. Composición sin cambios (capturadas). |
| Reto diario, selección de héroe y de ascensión | Reciben los mismos componentes compartidos. **No se capturaron en esta validación**; su composición no se ha modificado. |
| Ficha lateral y ficha del personaje | Iconos explícitos en las pestañas, barra de vida B04 en Grupo y tooltips B06. Estructura sin cambios. |
| Combate | Distribución de ART.UI.07 intacta. Sólo se unifican el volumen y los tooltips. |
| Cámaras de reliquias, runas y hechizos | **Protegidas.** Ningún archivo de las cámaras se modificó. Captura de la cámara de reliquias idéntica antes y después ([comparativa](capturas/comparativas/pantalla-camara-reliquias-1280.jpg)). Se mantienen fondos, marcos, medallones, iconos, tipografía, engarce, comparación de mejoras y la retícula de cuatro o más ofertas. |

**Pendientes de propuesta visual** (no se rediseñan sin aprobación, §9): selección de héroe (protagonismo de las ocho ilustraciones), inventarios y consultas de la ficha (paneles pixel ART.UI.02.1), acontecimientos, mercaderes, santuarios y forjas (ventanas interiores), y el HUD de combate más allá del volumen.

## 7. Decisiones técnicas
1. **PXO generados por script** con la estructura de Pixelorama v1.2.4, al no disponer de Pixelorama. Ida y vuelta verificada. Conviene que Rodrigo abra uno en Pixelorama para confirmarlo.
2. **Bandas con `border-image` y `round`**, nunca `background-size: 100%`: los remates no se deforman a ningún ancho.
3. **Estados derivados.** Medallón pulsado (brillo 0,82 y escala 0,95), medallón deshabilitado y tirador deshabilitado (desaturación) se obtienen por filtro del estado normal.
4. **Iconos pixel dentro de medallones** (mapa, ficha, salir, grimorio, grupo, mochila, oro, escofinas) a 32 px, mitad entera de 64 px con vecino más cercano.
5. **Un único `#tip`** con triple identificador para imponerse a sus variantes por pantalla sin reescribirlas.
6. **Perfil de pantalla** `#app[data-screen]` en lugar de duplicar `topBar` por pantalla.
7. **Publicación directa en `main`**, sin rama, por instrucción expresa del director.

## 8. Incidencias
- El glifo ⚠ del aviso de conexión se sustituye por la marca de alerta. El texto no cambia.
- En las capturas, Inter y Pixelify Sans (Google Fonts) aparecen sustituidas porque el entorno de validación no tiene acceso a ese dominio. Lora, servida en local, es la real.
- Errores `BroadcastChannel is closed` en el script de pantallas: proceden de cambiar de sesión de prueba dentro de la misma página (montaje de la validación). Se reproducen igual antes y después.
- La carpeta de la fase pesa unos 105 MB por los maestros a resolución original (precedente: ART.REL.05.3, 40 MB). No afecta al despliegue: `docs/` no entra en `dist`.

## 9. Recursos pendientes (opcionales; nada bloquea)
- **Versiones ornamentales de los iconos de sistema** (mapa, ficha, abandonar, grimorio, grupo, mochila), para sustituir los pixel 64×64 dentro de los medallones. Mismo formato que B07.
- **Variantes originales** de medallón pulsado y deshabilitado, cartela B08 de alerta y tirador B05 en hover y deshabilitado, si Rodrigo prefiere originales a los derivados técnicos.
