# ART.GLOBAL.01 · Recursos faltantes para generar con IA externa

Listado exacto de originales que **Rodrigo** debe generar y aprobar antes de ART.GLOBAL.02. No se ha generado ningún recurso provisional ni se ha sustituido ninguno aprobado. Cada pieza se pidió sólo después de comprobar en el [inventario](INVENTARIO.md) que no existe un recurso R o A que cubra la función. Las que sí tienen cobertura se reutilizan (tabla final).

## Condiciones comunes a todas las piezas

- **Formato de entrega:** PNG RGBA con **transparencia real** (no fondo negro ni tablero de ajedrez simulado). Si la herramienta sólo exporta JPEG, fondo negro plano `#000000` uniforme y sin viñeta, para poder desmatizar como en A01–A16.
- **Estilo:** misma familia material que A01–A16. Metal envejecido, bronce y oro gastado, piedra y obsidiana, con iluminación arcana sólo donde se indica. Alta definición pintada (no pixel art) para marcos, placas y barras; **pixel art** para los iconos (B07).
- **Sin texto, cifras, letras ni logotipos incrustados.** El texto lo pone la interfaz.
- **Iluminación:** luz principal cálida desde arriba a la izquierda, como A01–A03 y A15.
- **Referencias de entrega:** adjuntar al prompt, si la herramienta lo admite, `public/ui/rewards-ornamental/marco-comun.png` (A01), `encabezado.png` (A10), `separador.png` (A09) y `medallon-hechizo.png` (A15).
- **Producción posterior (no autorizada todavía):** originales conservados byte a byte, PXO de Pixelorama con capas `Original adaptado` y `Retoque`, reexportación verificada y entrada en el manifiesto, como en ART.REL.05.3.
- **Nombre de archivo original:** `B<nn>-<id>-original.png` (variantes: `B<nn>-<id>-<estado>-original.png`).

Las dimensiones son las del **original solicitado**. Las de ejecución se fijarán en ART.GLOBAL.02 a partir de las medidas reales a 1280 × 720 y 1920 × 1080 (columna «Uso en juego»).

## Resumen

| Id | Recurso | Función | Original (px) | Proporción | Estados | Uso en juego (1280 / 1920) |
| --- | --- | --- | --- | --- | --- | --- |
| B01 | Banda superior ornamental | Soporte de la barra superior | 3 piezas: 512×160 + 1024×160 (repetible) + 512×160 | 3,2:1 / 6,4:1 / 3,2:1 | normal | alto 52 / 72 |
| B02 | Medallón de acción pequeño | Botones de sistema y carril lateral | 512×512 por estado | 1:1 | normal, hover, pulsado, seleccionado, deshabilitado | 44 / 60 |
| B03 | Engaste de contador | Oro, escofinas y otros recursos | 768×256 | 3:1 | normal | 108×36 / 150×50 |
| B04 | Barra de vida y escudo | Vida actual, escudo y vida perdida | marco 1536×192 + 3 rellenos 1408×96 | 8:1 / 14,7:1 | relleno vida, escudo y pérdida | 200×26 / 280×36 |
| B05 | Control de volumen | Pista y tirador del deslizador | pista 1024×128; tirador 256×256 ×3 | 8:1 / 1:1 | tirador normal, hover/arrastre, deshabilitado | pista 110×16 / 150×22 |
| B06 | Panel de consulta | Tooltip y desplegables (relato, ayuda) | 1024×1024 | 1:1 (nueve cortes) | normal | variable |
| B07 | Iconos de navegación (pixel art) | Sonido, silencio, acercar, alejar, centrar, recorrido, ayuda, runas | 64×64 cada uno, lámina 4×2 | 1:1 | uno por icono | 32–48 / 48–64 (escala entera) |
| B08 | Cartela de aviso | Notificaciones transitorias y conexión | 1536×256 | 6:1 | informativa, alerta | 420×70 / 560×94 |
| B09 | Bandeja de reliquias | Soporte de la tira de reliquias y sus flechas | bandeja 1536×192; flecha 256×256 ×3 | 8:1 / 1:1 | flecha normal, hover, deshabilitada | 380×48 / 520×64 |
| B10 | Separador vertical | Agrupar bloques de la barra superior | 128×512 | 1:4 | normal | 10×40 / 14×56 |

## Fichas

### B01 · Banda superior ornamental

- **Función:** sustituir el rectángulo CSS `#app > .bar` por una banda de metal y piedra que aloje zona, recursos, vida, reliquias y sistema (R6, R7).
- **Distribución:** tres archivos independientes. Remate izquierdo, tramo central **repetible en horizontal sin junta visible** y remate derecho. Los bordes del tramo central casan exactamente con los remates.
- **Transparencia:** alfa total fuera de la silueta y alfa parcial en el borde inferior (sombra suave hacia el escenario). Interior oscuro **opaco**, donde va el texto.
- **Referencias:** A10 (encabezado), A09 (separador), A12 (placa).
- **Justificación:** no existe ninguna banda horizontal en la familia ornamental. A10 y A12 son piezas centrales de longitud fija y no repiten. La barra es transversal (ocho pantallas), por lo que necesita un recurso propio.
- **Prompt:** `Ornamental dark fantasy game UI top bar, aged bronze and tarnished gold frame over dark obsidian stone, gothic engraved details, subtle worn metal bevels, matching an existing set of ornate card frames, warm light from top-left, horizontal composition delivered as three separate pieces: left end cap 512x160, seamless horizontally tileable center segment 1024x160 with no repeating focal ornament, right end cap 512x160 mirrored; dark flat interior band for text, soft shadow fading out at the bottom edge, transparent background, no text, no symbols, no logo, high detail painted 2D game asset, orthographic front view.`

### B02 · Medallón de acción pequeño

- **Función:** placa de los botones de icono: mapa, ficha, sonido, abandonar y los tres accesos del carril lateral. Sustituye a `.sq` en CSS y a los 24×24 pixel `cuadrado-*`.
- **Estados:** cinco archivos, misma silueta y centro exacto. **Normal**, bronce apagado; **hover**, filo dorado más vivo; **pulsado**, relieve hundido y más oscuro; **seleccionado**, anillo con brillo champán como A16; **deshabilitado**, metal desaturado gris.
- **Transparencia:** exterior transparente; **hueco central circular transparente** de unos 56 % del diámetro, donde irá el icono B07 o un icono existente.
- **Referencias:** A15/A16 (familia y transición normal → iluminado), A06–A08.
- **Justificación:** A15/A16 están diseñados para 1024 px y a 44–60 px pierden la lectura del anillo y las inscripciones. Hace falta un medallón con menos ornamento y bordes más gruesos.
- **Prompt:** `Small circular dark fantasy UI button medallion, thick aged bronze ring with simple gothic notches and four small gold studs, readable at 48 pixels, same material family as an ornate spell medallion, empty transparent circular center hole about 56% of the diameter, warm light from top-left, centered, 512x512, transparent background, no text, no icon inside. Deliver five variants with identical silhouette and alignment: normal (muted bronze), hover (brighter gold rim), pressed (sunken, darker), selected (soft champagne glow around the ring), disabled (desaturated grey metal).`

### B03 · Engaste de contador

- **Función:** soporte común para oro, escofinas y cualquier contador de la barra. A la izquierda un alvéolo circular para el icono pixel existente (`oro.png`, `escofinas.png`, 64×64 a escala entera) y a la derecha una placa para la cifra.
- **Transparencia:** exterior y alvéolo transparentes; placa de cifra opaca y oscura.
- **Referencias:** A12, B02.
- **Justificación:** hoy los recursos son `.pill` de CSS con radio.
- **Prompt:** `Dark fantasy UI resource counter plate, small round bronze socket on the left with transparent center for an icon, connected to a short horizontal dark obsidian plaque with aged gold trim on the right for a number, gothic engraved edges, compact and readable at 36 pixels high, warm top-left light, 768x256, transparent background, no text, no numbers, no icon.`

### B04 · Barra de vida y escudo

- **Función:** sustituir `.hp` (degradado CSS) por un marco con rellenos recortables por ancho: vida, escudo superpuesto y vida perdida.
- **Distribución:** cuatro archivos. Marco vacío 1536×192 con **interior transparente** y tres rellenos 1408×96 del tamaño exacto del interior. **Vida**, carmesí profundo con brillo líquido contenido. **Escudo**, azul acero translúcido rúnico. **Pérdida**, carmesí apagado casi negro. Rellenos repetibles en horizontal o sin elementos que se deformen al recortar.
- **Transparencia:** marco con interior transparente y sombra parcial; rellenos opacos (el escudo con alfa parcial).
- **Referencias:** A09 (remates), A03 (oro), sello rúnico turquesa del mapa para el escudo.
- **Justificación:** no existe barra en ninguna biblioteca. `hud_art_vida`/`hud_art_escudo` son símbolos de 16 px, no barras.
- **Prompt:** `Dark fantasy health bar UI, long horizontal aged bronze and gold frame with gothic pointed end caps and engraved runes, empty transparent interior slot, 1536x192, transparent background, no text. Separately, three horizontally tileable fill textures exactly 1408x96: deep crimson blood-like health fill with subtle inner highlight; translucent steel-blue arcane shield fill with faint runic pattern; dark desaturated crimson depleted fill. Painted 2D game asset, front view, consistent with ornate reward card frames.`

### B05 · Control de volumen

- **Función:** pista y tirador para `frontVolume()`: portada, ajustes, barra superior y combate.
- **Estados del tirador:** normal, hover/arrastre (filo iluminado) y deshabilitado (desaturado).
- **Transparencia:** total fuera de las siluetas.
- **Referencias:** A09 para la pista y B02 para el tirador.
- **Justificación:** hoy la pista y el tirador son rectángulos CSS (ART.UI.03 lo dejó así) y el silencio es un botón de texto.
- **Prompt:** `Dark fantasy UI volume slider: a thin horizontal engraved bronze groove track with small gothic end caps, 1024x128; and a separate small rune-carved gold knob, 256x256, in three variants with identical alignment: normal, hover (glowing gold edge), disabled (grey desaturated). Transparent background, no text, warm top-left light, painted 2D game asset.`

### B06 · Panel de consulta

- **Función:** panel de nueve cortes para el tooltip global `#tip`, «Relato y avisos» y «Ayuda del mapa». Sustituye al degradado CSS de `#tip` y al `context_panel` rectangular.
- **Distribución:** una pieza cuadrada, con esquinas ornamentadas en los 192 px de cada esquina y bordes **repetibles o estirables sin deformar el ornamento**. Centro liso y oscuro.
- **Transparencia:** esquinas y borde exterior con alfa; centro opaco al 92–96 % para leer sobre el escenario.
- **Referencias:** A01 (esquinas), A05 (textura interior), `context_panel.png` (función actual).
- **Justificación:** no existe un panel de nueve cortes ornamental. A01 es un marco de carta de proporción fija.
- **Prompt:** `Dark fantasy UI panel designed for nine-slice scaling, 1024x1024, ornate aged bronze and gold corner pieces confined to the four 192-pixel corners, thin plain metal edges between corners that can stretch or tile without distortion, smooth dark obsidian interior almost opaque, subtle worn texture, warm top-left light, transparent outside the frame, no text, no symbols.`

### B07 · Iconos de navegación (pixel art)

- **Función:** iconos que faltan en el atlas: **sonido**, **silencio**, **acercar**, **alejar**, **centrar en la posición**, **recorrido completo**, **ayuda** y **runas** (acceso del carril lateral, hoy `✧` de texto).
- **Distribución:** lámina de 4 columnas × 2 filas, celdas de 64×64 sin margen, en este orden: sonido, silencio, acercar, alejar / centrar, recorrido, ayuda, runas. Pixel art real a 64×64 (no reducción de una ilustración).
- **Transparencia:** fondo transparente; contorno de 1 px oscuro selectivo.
- **Referencias:** iconos 64×64 existentes de la misma familia: `mapa.png`, `grimorio.png`, `grupo.png`, `salir.png`, `ficha.png` (véase la [galería](galeria/04-iconos-interfaz.png)), y la paleta de ART.001.
- **Justificación:** no existe ningún icono para esas acciones. Los `hud_art_*` de 16×16 no tienen aprobación artística (clase A). Para **runas** existen `piedra_runica.png` y `pergamino_runa.png` sin uso; si Rodrigo los aprueba para esa función, el octavo icono no hace falta.
- **Prompt:** `Pixel art icon sprite sheet, dark fantasy gothic style, 4 columns x 2 rows, each cell exactly 64x64 pixels with no padding, transparent background, consistent with an existing set of 64x64 pixel art icons (aged bronze, gold, dark leather, parchment, arcane turquoise accents), crisp pixel clusters, no anti-aliasing, no text. Order: row 1: bronze horn or bell emitting sound waves (sound on); same horn crossed out by a dark iron bar (muted); magnifying lens with a plus rune (zoom in); magnifying lens with a minus rune (zoom out). Row 2: compass rose with a glowing center point (center on position); unrolled map with a dotted route from start to a skull (full route view); parchment with a question-mark rune (help); carved runestone with a turquoise glowing glyph (runes).`

### B08 · Cartela de aviso

- **Función:** soporte de `ui.notice` (errores de sesión, invitaciones), «Conexión perdida» y «Anfitrión desconectado». Hoy son `<span class="bad">` en la barra superior.
- **Variantes:** informativa (bronce y oro) y alerta (bronce con engaste carmesí).
- **Transparencia:** exterior transparente; centro opaco oscuro para texto de una o dos líneas.
- **Referencias:** A12 (placa), A09.
- **Justificación:** no existe componente de notificación. El aviso de conexión es crítico en cooperativo y debe verse sin depender de la barra superior.
- **Prompt:** `Dark fantasy UI notification banner, horizontal aged bronze plaque with gothic pointed ends and a small central gem socket, dark flat interior for one or two lines of text, 1536x256, transparent background, no text. Two variants with identical silhouette: informational (bronze and gold, amber gem) and alert (bronze with crimson gem and faint red rim glow). Warm top-left light, painted 2D game asset.`

### B09 · Bandeja de reliquias

- **Función:** soporte de `mountRelicBar` (barra superior, combate, acontecimientos y cámara de recompensas) y flechas de desplazamiento ‹ › hoy textuales.
- **Distribución:** bandeja de 1536×192 con alvéolos implícitos (sin dibujar casillas fijas, porque el número de reliquias varía) y flecha de 256×256 en tres estados (normal, hover, deshabilitada). La flecha izquierda se obtiene por espejo.
- **Transparencia:** exterior transparente, bandeja interior opaca.
- **Referencias:** A09, A12, B01.
- **Justificación:** la barra es un componente transversal sin soporte gráfico propio.
- **Prompt:** `Dark fantasy UI relic shelf: long horizontal dark obsidian tray framed by aged bronze rails with small gothic end ornaments, plain interior without dividers, 1536x192; plus a separate small pointed bronze arrow button facing right, 256x256, in three variants with identical alignment: normal, hover (gold edge glow), disabled (grey). Transparent background, no text, warm top-left light.`

### B10 · Separador vertical

- **Función:** separar los grupos de la banda B01 (identidad | recursos | vida | reliquias | sistema) sin cajas.
- **Transparencia:** total fuera del trazo.
- **Referencias:** A09. Girar A09 rompería la dirección de la luz, por eso se pide aparte.
- **Justificación:** sólo hay un separador vertical pixel de 5×21 (`art-ui-02/separador-vertical`, O).
- **Prompt:** `Dark fantasy UI vertical divider, thin aged bronze and gold ornament with a small central gothic diamond and tapered ends, 128x512, light coming from top-left, transparent background, no text, consistent with a horizontal ornamental separator.`

## Funciones cubiertas con recursos existentes (no se piden)

| Función | Recurso reutilizable | Clase |
| --- | --- | --- |
| Cartela del nombre de zona | A12 `placa-rareza.png` (reservada) o A10 `encabezado.png` | R |
| Estado seleccionado / despertar de salas | `map/effects/runic_seal.png` | R |
| Iconos de mapa, ficha, grupo, salir, hechizos | `mapa.png`, `ficha.png`, `grupo.png`, `salir.png`, `grimorio.png` (64×64) | R |
| Iconos de oro, escofinas, vida, curación | `oro.png`, `escofinas.png`, `vida.png`, `curacion.png` | R |
| Escenario y salas | `map/backgrounds/catacombs.png`, 11 dioramas | R |
| Separador horizontal | A09 `separador.png` | R |
| Brillo de selección de cartas | A04 / A16 | R |

**Bloqueo declarado:** la parte gráfica de ART.GLOBAL.02 que depende de B01–B10 queda bloqueada hasta que Rodrigo entregue y apruebe los originales. Las tareas técnicas independientes (deduplicar el nombre de zona, corregir el icono de Hechizos, reservar espacio de cámara) no dependen de ellos. Véase el [plan](PLAN_ART_GLOBAL_02.md).
