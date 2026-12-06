# ART.GLOBAL.01 · Auditoría técnica de la interfaz del mapa

Estado de `main` en `fdc3002`. No se ha modificado ningún archivo de `src/`. Las capturas son de Chromium ejecutando el juego en local (Vite), con partidas desechables creadas por el motor (`newRun`, semilla 22, una sala completada). **No son montajes.** Zona 2 se obtuvo forzando `run.zone = 1` sobre una partida de prueba, así que su grafo y su relato son los de la zona 1; esa captura sólo sirve para ver la presentación histórica.

| Caso | 1280 × 720 | 1920 × 1080 |
| --- | --- | --- |
| Catacumbas (zona 1), un jugador | [PNG](capturas/mapa-zona1-solo-1280.png) | [PNG](capturas/mapa-zona1-solo-1920.png) |
| Catacumbas, cooperativo (dos héroes, votación) | [PNG](capturas/mapa-zona1-coop-1280.png) | [PNG](capturas/mapa-zona1-coop-1920.png) |
| Zonas 2–4 (mapa histórico) | [PNG](capturas/mapa-zona2-solo-1280.png) | [PNG](capturas/mapa-zona2-solo-1920.png) |

[Mediciones de posición y tamaño](capturas/mediciones-mapa.json). Limitación del entorno: Google Fonts no es accesible desde el entorno de auditoría. En las capturas, Inter y «Pixelify Sans» de la barra superior aparecen sustituidas por fuentes del sistema. Lora y «Pixelify Portada», servidas en local, sí son las reales.

## 1. Arquitectura de la pantalla

```
render() app.ts ─► mapScreen() screens.ts:663
   └─ frame(run, main) screens.ts:659  ── compartido por mapa, tienda, eventos, salas y final
        ├─ topBar(run)          panels.ts:60   (barra superior)
        │    ├─ code-s, .zone, oro, escofinas, hpBar, ui.notice, conexión
        │    └─ sysButtons()     panels.ts:41   (mapa, ficha, volumen, abandonar)
        ├─ section.main
        │    ├─ map-story / aliados / presagio / blessingBar / zoneclear   → «Relato y avisos»
        │    ├─ map-instruction  («Zona n/N · Elige…»)
        │    ├─ chain-journal    (Ecos de las Catacumbas)
        │    ├─ mapSvg(run,true) panels.ts:486  (grafo semántico: botones, estados, votos, leyenda)
        │    ├─ voteRow(run)     screens.ts:692 (cooperativo)
        │    └─ pendingRows(run) panels.ts:395
        ├─ sidePanel(run)       panels.ts:149  (ficha con pestañas)
        └─ sideRail(run)        panels.ts:159  (botones laterales derechos)
   └─ mountMapEnvironment(run, main)  mapEnvironment.ts:33   ── SÓLO zona 0
        ├─ composeMap()          mapComposition.ts   (posiciones deterministas por semilla)
        ├─ mountMapNavigation()  mapNavigation.ts    (estados, sello rúnico, despertar)
        ├─ MapCamera             mapCamera.ts        (zoom, arrastre, teclado, memoria)
        └─ interfaz fija         .map-fixed-ui        (título, avisos, cámara, ayuda, votos)
después del render: mountRelicBar(run) relicView.ts:50 → inserta la barra de reliquias en la barra superior
```

El mapa ambiental **no duplica reglas**. Reutiliza los botones semánticos que genera `mapSvg`, con sus `data-act="node"`, estados, votos y revelación, y los recoloca sobre los dioramas. Por eso todo cambio visual de ART.GLOBAL.02 debe seguir colgando de `mapSvg` como única fuente de acciones.

**Dos presentaciones conviven.** `mountMapEnvironment` termina sin hacer nada si `run.zone !== 0` (`mapEnvironment.ts:35`). Las zonas 2–4 siguen mostrando el tablero cuadriculado de ART.UI.06 con los iconos `mapa_*`, porque sólo las Catacumbas tienen escenario aprobado.

## 2. Elementos auditados

### Barra superior

- **Función:** contexto de la expedición y acceso a sistemas: código, zona, oro, escofinas, vida y escudo, aviso transitorio, estado de conexión, reliquias, mapa, ficha, volumen y abandonar.
- **Componentes:** `topBar()` `panels.ts:60`, `sysButtons()` `panels.ts:41`, `hpBar()` `panels.ts:52`, `escofinas()` `panels.ts:58`; la barra de reliquias se inyecta después (`relicView.ts:50`).
- **Estilos:** `style.css:28, 297–298, 1222, 1233–1234, 1267–1269, 680–681` (fondo `--panel`, borde de 2 px, `border-radius: 8px` y anulación a 0 en `#app > .bar`); `frontArt.css:14–20` (redefine `--head`/`--body` sólo cuando hay `.expedition-map`); `relicView.css:22–25`.
- **Compartido con:** tienda, mercader, eventos, salas (cofre, santuario, descanso, forja, bendiciones) y pantalla final. Los `sysButtons` y el volumen también aparecen en el HUD de combate. Cambiar la barra afecta a todas esas pantallas.
- **Observado:** franja rectangular a ancho completo, de lenguaje web (contenedor plano, separación por huecos, botón de texto «Sonido»). A 1280 el nombre de zona se recorta con elipsis («Las Catacumb…»).
- **Incidencia:** en zona 1 el nodo `.expedition-map` desaparece al montarse el escenario. El selector `#app:has(> .cols .expedition-map)` deja de cumplirse y la barra vuelve a `--head: 'Pixelify Sans'` (Google Fonts) en lugar de «Pixelify Portada» (local). La misma barra cambia de fuente entre zona 1 y zonas 2–4.

### Nombre de zona duplicado

- **Función real:** situar al jugador. Aparece **tres veces** en la misma pantalla:
  1. `.zone` de la barra superior: «Zona 1 · Las Catacumbas Olvidadas» (`panels.ts:64`).
  2. Título del escenario `.map-fixed-title h2` (zona 1, `mapEnvironment.ts:90`, copiado del `h2` de `mapSvg`) o `.map-heading h2` (zonas 2–4, `panels.ts:527`).
  3. `.map-instruction`: «Zona 1/4 · Elige la siguiente sala» (`screens.ts:681`).
- **Compartido:** el `.zone` de la barra lo usan todas las pantallas de `frame()`. El título y la instrucción son exclusivos del mapa.
- **Recomendación para 02:** en el mapa, una sola cartela de zona (nombre más «n/N») y quitar la repetición de la barra **sólo en la pantalla de mapa**, conservando `.zone` en las demás. La instrucción queda como verbo de acción («Elige la siguiente sala»).

### Identificador de expedición (`R1-22`)

- **Función real:** `run.code` es el código de sala de la sesión. En línea sirve para que otros jugadores se unan; en local no tiene uso para el jugador. Se muestra siempre, salvo en el mercader local (`panels.ts:63–64`).
- **Componentes y estilos:** `<b class="code-s">` (`style.css:30`, oculto en estrecho en `style.css:428`).
- **Compartido:** barra superior de todas las pantallas de expedición. `mountRelicBar` usa `run.code` como clave de memoria del desplazamiento, sin depender del DOM.
- **Recomendación:** mostrarlo sólo en partidas en línea y llevarlo a la pestaña Grupo o a un tooltip de la cartela. Es una decisión de UX que debe aprobar Rodrigo.

### Vida, oro y demás recursos

- **Función:** estado del héroe local. Oro (`💰`, que pasa a `oro.png`), escofinas (`🔔`, que pasa a `escofinas.png`) y vida con escudo (`hpBar`). Los demás héroes sólo se consultan en la pestaña Grupo (`groupTab`, `panels.ts:140`).
- **Dependencias:** `heroMaxHp`, `mine(run)`. Los emojis se convierten en iconos pixel en tiempo de ejecución con `installIcons` / `EMOJI_ICON` (`gameicons.ts:13`, `app.ts` al final). Si se renombra un emoji en el código, el icono se pierde sin error.
- **Estilos:** `.hp` en `style.css:89–92, 315–317, 407, 672–673`: degradado CSS y radio, prohibidos por ART.001. `.pill` también es CSS.
- **Compartido:** `hpBar` se usa en la barra, en la pestaña Grupo y en otras fichas. Rediseñarla afecta a todas.

### Barra de reliquias

- **Función:** inventario de lectura de reliquias personales con progreso en tooltip; flechas cuando no caben (`relicView.ts:50–70`).
- **Montaje:** después de cada render, `app.ts:249` la inserta en el primer contenedor disponible: `.rs-header` (cámara de recompensas), `.narrative-hud`, `.combat-notices` o la barra superior (`:scope > .bar`), antes de `.grow`.
- **Estilos:** `relicView.css`; `rewardStage.css:113` la reubica en la cámara ornamental.
- **Compartido:** barra superior de expedición, combate, acontecimientos narrativos y cámara de recompensas. Es un componente transversal: su rediseño no puede limitarse al mapa.
- **Observado:** en la barra superior compite por el ancho con la zona y la vida. Se ve un icono en marco cuadrado, sin cartela propia.

### Navegación

- **En el escenario:** botones semánticos `.map-room.map-diorama` (`data-act="node"`), selección por clic o teclado. Estados y sucesores en `mapNavigation.ts`, sello rúnico `runic_seal` (despertar de unos 820 ms, `prefers-reduced-motion` respetado).
- **Mapa del acto:** el botón de mapa de `sysButtons` y la tecla M abren `mapModal` (`panels.ts:535`, `app.ts:636` y `772`). **En la propia pantalla de mapa (zona 1) el modal enseña el tablero cuadriculado histórico encima del escenario**: dos presentaciones del mismo grafo y un botón redundante en esta pantalla.
- **Cámara:** `MapCamera` (`mapCamera.ts`): rueda, arrastre con umbral de 6 px, flechas, `+`/`-`, `Inicio` para recentrar; memoria por clave de mapa entre renders.

### Controles de sonido

- **Función:** silenciar y volumen de música. `frontVolume()` (`frontArt.ts:6`): `<button class="raw" data-act="mute">` con texto «Sonido/Silencio» y un `<input type="range" data-volume>`.
- **Estilos:** `frontArt.css:229–274` (pista y tirador con rectángulos CSS), `combatHud.css:432–435`, `style.css:208–209, 1267` (el deslizador se oculta por debajo de 1250 px).
- **Compartido:** portada, ajustes, barra superior y combate. Las acciones (`app.ts:742, 753`) sincronizan todos los deslizadores. Es un único control con cuatro contextos.
- **Observado:** el botón de texto rompe la familia de botones de icono de la barra.

### Botones laterales derechos

- **Función:** abrir la ficha lateral en Hechizos, Runas o Grupo (Equipo sólo con equipamiento). `sideRail()` `panels.ts:159`, acción `sidetab` `app.ts:635`, panel `sidePanel()` `panels.ts:149`.
- **Estilos:** `style.css:1230–1232` (`.siderail .sq` de 44×44, brillo con `box-shadow`).
- **Compartido:** todas las pantallas de `frame()`. En combate existe un carril propio (`.crail`).
- **Incidencias en runtime:**
  - **Hechizos** se dibuja con `✨`, que `EMOJI_ICON` traduce a `ecos.png`: el **icono de la moneda Ecos** representa los hechizos.
  - **Runas** usa `✧`, que no está en el mapa de iconos: aparece como glifo de texto.
  - **Grupo** (`👥`) pasa a `grupo.png` correctamente.
  - En el mapa, el carril queda encima del escenario y junto a «Relato y avisos», sin cartela común.

### Relato y avisos

- **Función:** desplegable `<details class="map-notes">` que recoge lo que no es acción. `mapEnvironment.ts:88–101` reparte los hijos de `section.main`: relato de zona y nota (`map-story`), aliados, presagio y `blessingBar` van a «Relato y avisos». Los hijos con `[data-act]` o `<details>` (el diario de ecos, `pendingRows`) se colocan en `.map-fixed-notices`. Votos y `zoneclear` van abajo.
- **Avisos transitorios:** `ui.notice` (errores de sesión, invitaciones, kit) se pinta como `<span class="bad">` dentro de la barra superior (`panels.ts:66`, `app.ts:160, 422, 616`). No hay componente de notificación.
- **Estilos:** `border-image: context_panel.png` (`mapEnvironment.css:95`). Sigue siendo un rectángulo de contenido variable con `max-height: 65vh` y desplazamiento propio.
- **Compartido:** el reparto es exclusivo del mapa; `blessingBar`, `runChips` y `pendingRows` se usan también en otras pantallas.

### Controles de zoom, centrado y recorrido completo

- **Función:** `−`/`+` (×1,2), porcentaje, «Centrar» (`camera.recenter()`, accesos actuales con zoom de detalle) y «Recorrido completo» (`camera.overview()`, zoom mínimo que muestra todas las salas). `mapEnvironment.ts:104–108`.
- **Estilos:** botones con `context_panel` como `border-image` (`mapEnvironment.css:95–97`) y tipografía MapLora.
- **Exclusivo del mapa.** No se comparte.
- **Incidencia medida:** en **cooperativo a 1280 × 720**, la fila de votos empuja hacia arriba la barra de cámara y el rótulo de la sala completada («Enemigo · Completada») queda **debajo de los controles** (intersección `.map-diorama-caption` ∩ `.map-camera-bar`). Los otros casos medidos no presentan solapamientos con la interfaz fija.

### Ayuda del mapa

- **Función:** `<details class="map-help">` con instrucciones de cámara, «Tipos presentes» (copiados de la leyenda histórica `mapLegend`) y la consulta textual de los posibles destinos (`mountMapNavigation` → `consultation`). `mapEnvironment.ts:92–93`.
- **Exclusivo del mapa.**
- **Observado:** contenedor rectangular y texto de manual. Sustituye a la leyenda permanente que ART.UI.08.7.2 retiró.

### Centrado del mapa (encuadre inicial)

- `mapEnvironment.ts:78–86` centra las salas accesibles, no la columna lógica ni el jefe. En el inicio abre el encuadre hacia la expedición. `MapCamera` recuerda zoom y centro por partida y reencuadra al cambiar de paso.

## 3. Componentes compartidos con otras pantallas

| Componente | Archivo | Pantallas |
| --- | --- | --- |
| `frame()` | `screens.ts:659` | mapa, tienda y mercader, eventos, salas, final |
| `topBar()` / `.bar` | `panels.ts:60` | todas las de `frame()` y final de duelo |
| `sysButtons()` | `panels.ts:41` | barra superior y HUD de combate |
| `frontVolume()` | `frontArt.ts:6` | portada, ajustes, barra superior y combate |
| `hpBar()` | `panels.ts:52` | barra superior, pestaña Grupo, fichas |
| `mountRelicBar()` | `relicView.ts:50` | barra superior, combate, acontecimientos narrativos, cámara de recompensas |
| `sideRail()` / `sidePanel()` | `panels.ts:149, 159` | todas las de `frame()` |
| `#tip` (tooltip global) | `app.ts:798`, `style.css:129, 312` | todo el juego; variantes en `frontArt.css:288`, `combatHud.css:512` |
| `mapSvg()` / `mapLegend` | `panels.ts:486, 532` | mapa (fuente semántica), `mapModal`, zonas 2–4 |
| `blessingBar()` / `runChips()` | `panels.ts:547, 560` | mapa y otras pantallas de expedición |
| `context_panel.png` | `mapEnvironment.css:95` | sólo mapa |
| `MapCamera`, `mapNavigation`, `mapComposition` | `src/ui/map*.ts` | sólo mapa |

## 4. Tipografía en el mapa

| Zona | Familia declarada | Origen |
| --- | --- | --- |
| Escenario e interfaz fija | `MapLora` (500) | `@font-face` propio en `mapEnvironment.css:1`, mismo archivo que `--font-story` |
| Barra superior, zona 1 | `'Pixelify Sans'` / `Inter` | Google Fonts (`index.html:12`) |
| Barra superior, zonas 2–4 | `'Pixelify Portada'` / `--font-read` | local (`frontArt.css:1`) |
| Mapa histórico | `--font-read`, `'Pixelify Portada'` | local |

ART.001.T1 establece que ninguna pantalla declare familias propias para el texto. `MapLora` y `Pixelify Portada` son alias locales de fuentes que ya existen con otro nombre. ART.GLOBAL.02 debería usar los roles centralizados (`--font-story`, `--font-title`, `--type-*`) y fijar en la normativa el rol de Lora en interfaces ornamentales.

## 5. Módulos históricos conservados

`mapConnections.ts` y `mapConnectionLOD.ts` (puentes de ART.UI.08.7.3–08.7.4.R1) no se importan en el render actual. Los recursos `bridges/stones/*`, `runic_lighting`, `selection_ring` y `ornamental_divider` siguen en `public/map/` y en `mapAssetLayout.json`. Todo se conserva (clase O).

## 6. Riesgos para ART.GLOBAL.02

1. **Barra superior y carril lateral transversales:** un rediseño «del mapa» los cambia en ocho pantallas más. Hace falta un perfil por pantalla (`frame(run, main, { profile: 'map' })` o una clase en `#app`) o una fase global explícita.
2. **Cooperativo:** votos, «Ir ya a la más votada» del anfitrión, avisos de conexión y anfitrión ausente deben seguir visibles. Hoy el aviso de conexión vive en la barra superior.
3. **Doble presentación del grafo:** zonas 2–4 y `mapModal` siguen en el tablero histórico. 02 debe decidir su alcance (sólo zona 1 o también el modal).
4. **Dependencia de emojis:** iconos de oro, escofinas, hechizos y grupo dependen de la conversión por observador. Un rediseño debería usar `gi()` o recursos explícitos.
5. **Solapamiento a 1280 en cooperativo** (§2): la interfaz fija inferior necesita reserva de espacio en el encuadre de cámara (`bounds`).
