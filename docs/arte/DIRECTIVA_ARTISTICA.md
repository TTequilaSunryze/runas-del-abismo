# ART.001 · Directiva artística permanente

## Alcance obligatorio

Todo lo que el jugador ve en Runas del Abismo debe ser **pixel art de fantasía oscura gótica**. Esto incluye la interfaz completa, tipografía y números dinámicos, cartas, botones, pestañas, barras de desplazamiento, paneles, menús, HUD, mapas, NPC, personajes, escenarios, VFX, iluminación y transiciones. La exigencia abarca todos los estados visibles, incluidos carga, error, foco, selección y controles deshabilitados. Las ilustraciones pixel art dentro de una interfaz con estética web convencional no cumplen ART.001.

HTML, CSS, SVG y Canvas son tecnologías permitidas si el resultado visible cumple la directiva. Conserva la semántica y las capacidades de interacción de los controles. Aplica ART.001 en todo el repositorio a cambios visuales futuros y a correcciones graduales autorizadas.

## Dirección híbrida ART.GLOBAL.02 (decisión del director, 06/12/2026)

**Prevalece sobre cualquier punto anterior de esta directiva que la contradiga.** Runas del Abismo usa dos familias gráficas complementarias:

- **Interfaz ornamental de alta definición:** marcos, botones, paneles, medallones, barras, separadores, controles de navegación, cartelas, cámaras de recompensas, tooltips y desplegables. Su biblioteca común son A01–A16 (`public/ui/rewards-ornamental`), B01–B11 (`public/ui/ornamental-global`, B09 descartado) y los componentes C01–C07 (`public/ui/ornamental-global/c`, ver más abajo). Estos recursos **no se convierten a pixel art**. Se escalan de forma proporcional y suave, sin deformar remates ni esquinas: bandas y paneles con `border-image` y remates fijos, y ornamentos centrales superpuestos.
- **Pixel art:** personajes, enemigos, escenarios existentes, iconos de hechizos, runas y reliquias, objetos y consumibles, y recursos de combate aprobados. Se muestran a escala entera con vecino más cercano, también dentro de marcos y medallones ornamentales.
- **Tipografía:** Lora es la tipografía principal de las interfaces ornamentales: Medium (500) para títulos, nombres, cifras de la banda e interacción; Regular (400) para descripciones, instrucciones y tooltips. Se usa a través de `--font-story`, sin alias por pantalla. ART.001.T1 sigue rigiendo en las pantallas y HUD pixel que no se hayan migrado, como el combate de ART.UI.07. El logotipo original no cambia.
- **ART.UI.02.1** se conserva para los componentes que todavía la necesitan. Ningún recurso histórico se elimina.
- **Siguen prohibidos** la apariencia de aplicación web, los contenedores rectangulares innecesarios, los degradados CSS como sustituto de material y los emojis como iconos definitivos. La iluminación arcana se reserva a los estados. Cada pantalla se valida a 1280 × 720 y 1920 × 1080 con capturas reales.
- La normativa desarrollada está en [ART.GLOBAL.02/NORMATIVA_ARTISTICA_GLOBAL.md](ART.GLOBAL.02/NORMATIVA_ARTISTICA_GLOBAL.md). Una pantalla ajena al mapa no se rediseña estructuralmente sin una propuesta visual previa aprobada por el director.

## Componentes ornamentales C01–C07 (ART.GLOBAL.03, originales aprobados por el director)

Biblioteca común de controles y contenedores de la familia ornamental. Recursos de ejecución en
`public/ui/ornamental-global/c/`, generados por `tools/arte/preparar-art-global-03.py` desde los originales
(`docs/arte/ART.GLOBAL.03/originales`, maestros PNG + PXO y manifiesto en la misma carpeta). Reglas en
`src/ui/ornamentalComponents.css`; marcado común en `src/ui/ornamental.ts` (`ornButton`, `ornButtonClass`).

| Clase | Recurso | Uso obligatorio |
| --- | --- | --- |
| `.orn-btn.pri` | C01 botón principal | La acción principal de cada pantalla o ventana (Continuar, Jugar sin partida activa, Confirmar héroe, Entrar, Siguiente). Una por grupo de acciones. |
| `.orn-btn` | C02 botón secundario | Acciones secundarias, navegación (Volver, Cerrar), modificadores y pasos de selectores. |
| `.orn-btn.danger` | C03 botón de peligro | Acciones destructivas o irreversibles (Abandonar partida, Tirar, Quitar todos) y su estado armado de confirmación. |
| `.orn-tab` (+ `.orn-tabs`) | C04 pestaña | Navegación entre vistas de un mismo panel. Seleccionada con `.on`, `aria-selected` o `aria-pressed`. Iconos B07/B11 con `ornamentalInlineIcon`. |
| `.orn-frame` | C05 marco maestro | Inventarios, paneles de menú, cartas de expedición, ventanas emergentes. El marco nunca es el contenedor que se desplaza: el contenido largo va en `.orn-frame-body.orn-scroll`. |
| `.orn-row` | C06 marco de elemento | Filas de inventario (hechizos, runas, reliquias, integrantes), casillas de objetos, estadísticas, retratos del selector. Estados: `:hover`/`:focus-within`, `.on`/`.sel` (dorado), `.off`/`aria-disabled`. |
| `.orn-scroll` | C07 desplazamiento | Todo contenedor desplazable ornamental. No declarar `scrollbar-width` ni `scrollbar-color` en él (Chromium ignoraría la barra ornamental). |

Normas:
- Los componentes se escalan suave (no `pixelated`) y nunca se deforman: remates, rombos, crestas y ornamentos
  centrales tienen tamaño proporcional a la altura del componente; sólo se estiran tramos lisos.
- Botones y pestañas tienen altura fija (`--orn-btn-h`, `--orn-tab-h`; tamaños `.orn-sm` y `.orn-lg`): el rótulo
  va en una sola línea y el ancho crece con él. Los estados comparten geometría: no hay desplazamientos al interactuar.
- El foco visible es el halo dorado `--orn-focus` que sigue la silueta; nunca un rectángulo.
- Los estados deshabilitados de C01–C04 y C06 están derivados de su normal; el hover de C06 lleva +10 % de contraste.
- El pixel art (iconos de hechizos, runas, reliquias, objetos, retratos e ilustraciones) se coloca dentro de C05/C06
  a su escala, sin marcos pixel añadidos.
- No se escriben variantes por pantalla de estos componentes: las pantallas sólo componen (`src/ui/ornamentalScreens.css`).

## Criterios de arte e interfaz

- Usa siluetas y contornos definidos por píxeles, detalles en grupos de píxeles y rampas discretas de color para materiales, luz y efectos. La paleta base es `#15121C`, `#25202B`, `#795532`, `#D4A45E` y `#F0DFC0`. Usa colores adicionales de los recursos existentes cuando ayuden a comunicar una función y mantengan la coherencia del conjunto.
- Alinea los recursos a la cuadrícula de píxeles, conserva sus proporciones y usa escalas enteras coherentes y muestreo por vecino más cercano. Mantén nítidos los bordes, los glifos y los números en ambas resoluciones objetivo.
- Usa tipografía pixel art legible en títulos, descripciones, controles y cifras, con la única salvedad de la [excepción tipográfica ART.001.T1](#excepción-tipográfica-art001t1). Comprueba acentos, signos y números representativos, contraste, foco visible, navegación por teclado donde corresponda y señales de estado que sigan siendo comprensibles sin distinguir colores.
- Quedan prohibidos la apariencia web convencional, las fuentes convencionales visibles que rompan la estética, los emojis y los iconos vectoriales genéricos visibles, los botones nativos sin arte, los redondeos modernos, los gradientes suaves de CSS como sustituto del arte, el desenfoque y el efecto cristal, la interpolación suavizada, las escalas incoherentes y los recursos provisionales como acabado definitivo.
- Toma como referencias de dirección artística Blasphemous, Children of Morta, Dead Cells y Sea of Stars. Estudia su tratamiento del píxel, la lectura de siluetas y la composición sin copiar sus recursos ni sus diseños.

## Excepción tipográfica ART.001.T1

Decisión de dirección aprobada: el texto narrativo usa **Lora** y el texto funcional usa **Inter**; los títulos siguen en **Pixelify Sans**. Es la única excepción a la exigencia de tipografía pixel art. El resto de la directiva no cambia, tampoco la prohibición de apariencia web convencional en paneles, botones y marcos.

- **Lora Medium (500), 18 px, interlineado 1.5**: párrafos de eventos, diálogos, entradas narrativas del códice, lore y otros textos de historia. El título, las opciones seleccionables y sus efectos o consecuencias no son narración.
- **Inter Semibold (600), 14–15 px**: nombres de hechizos y consumibles, iniciativa, etiquetas, opciones seleccionables y cifras chicas (PV, PA, PM, costes).
- **Inter Regular (400), 15–16 px**: descripciones de habilidades, runas, reliquias y objetos; tooltips, fichas, registro de combate y consecuencias de las decisiones, también dentro de un evento.
- **Pixelify Sans Bold (700)**: títulos de pantallas, secciones y paneles, botones principales como «Pasar turno» y números grandes de impacto.
- El logo y el lettering dibujado de los recursos existentes no cambian.

Lora se sirve en local (peso 500 en `public/ui/fonts/lora-500-*.woff2` y 400 para ART.EVT.01.2 en `public/ui/fonts/lora-*.woff2`, licencia OFL en `public/ui/fonts/Lora-OFL.txt`). Los roles se definen una sola vez (`--font-story`, `--font-read`, `--font-title` y `--type-*` en `src/ui/style.css`; `labelFont`, `readFont` e `impactFont` en `src/render/fonts.ts` para el canvas). Ninguna pantalla ni héroe declara familias propias para el texto de lectura; la narración se marca con la clase `lore-text` o con los selectores narrativos centralizados. Si un texto no cabe, se le da espacio o se permiten dos líneas antes de reducir el cuerpo.

**Excepción específica ART.EVT.01.2:** en el componente maestro de acontecimientos narrativos sin recuadro, la introducción y la continuación se leen en Lora Regular (400), y las decisiones y Continuar en Lora Medium (500), sobre la ilustración. Se mantienen los roles globales de Inter para HUD, avisos y consecuencias, y Pixelify para títulos. El resto de ART.001.T1 queda intacto.

**Excepción específica ART.REL.05.3–05.5 (06/12/2026):** dirección artística autoriza la biblioteca ornamental de recompensas A01–A12 de alta resolución y la composición cinematográfica sobre fondo panorámico aprobado. Los marcos, círculos y ornamentos conservan su resolución y transparencia parcial; las ilustraciones de las recompensas siguen siendo pixel art y se escalan por vecino más cercano. En este perfil de carta y cámara se permite Lora Regular (400) para descripciones e instrucciones y Lora Medium (500) para nombres, encabezados, rareza e interacción. No altera los roles de las demás pantallas ni autoriza extender el perfil a runas o hechizos antes de su fase específica.

**Extensión ART.RUN.01 (06/12/2026):** se autoriza el mismo perfil ornamental y tipográfico para la cámara de runas, sobre el fondo A13 del Santuario Arcano. Las dimensiones, marcos, círculos y animaciones siguen siendo los de ART.REL.05; los iconos de runas se conservan sin cambios. No afecta al grimorio, al mercader ni a otras recompensas.

**Extensión ART.RUN.02 / ART.SPELL.01–02 / ART.REW.01–02:** la directiva maestra autoriza A14 (Biblioteca del Abismo) y los medallones A15–A16, además de Lora en los perfiles de adquisición y mejora de hechizos y en el altar de engarce. Los hechizos usan el metal neutro sin etiqueta de rareza; A16 sustituye íntegramente A15 al seleccionar. Las cámaras de reliquias y runas conservan el perfil aprobado de una a tres cartas; cuatro tienen una retícula compacta y las ofertas mayores se paginan sin perder opciones. La consulta ampliada sustituye el desplazamiento interior de las cartas. Se mantienen los iconos originales y los demás roles tipográficos.

## Producción de recursos

Reutiliza primero los recursos del juego y las bibliotecas [UI.01](UI.01/LEEME.md) y [UI.02](UI.02/LEEME.md). Pixelorama es la herramienta principal para crear y editar recursos de interfaz. Por cada recurso nuevo de interfaz, conserva el proyecto `.pxo` genuino, editable y verificable en Pixelorama, junto con su PNG exportado en la ruta que carga el juego. Si un bloqueo técnico impide cumplir la directiva, documenta qué falta y deja la parte afectada pendiente. No la sustituyas por un acabado genérico.

## Validación de cada tarea visual

Las cartas también deben superar [ART.UI.CARD.001](ART_UI_CARD_001.md): retículas fijas por familia, regiones
reservadas y consulta completa sin desplazar elementos ni cambiar dimensiones durante los estados y animaciones.

1. Diseña y valida exclusivamente para escritorio a **1280 × 720** y **1920 × 1080**. Móvil queda fuera del alcance.
2. Abre el juego y captura la pantalla real en ambas resoluciones. Recorre los estados afectados y comprueba que cargan los recursos, que la escala y la cuadrícula son coherentes, que textos y controles se leen y que ningún elemento visible tiene un acabado genérico.
3. Entrega las capturas y registra cualquier limitación pendiente. Ejecuta el build exigido por el repositorio como comprobación técnica. Un build correcto no equivale a aprobación visual, que corresponde al usuario tras revisar la evidencia.

## Deuda visual registrada

La [captura existente de Runas del Mercader Errante a 1280 × 720](../evidencia/VS_03_9_4A_1/runas-1280.png) muestra tipografía convencional en las descripciones y en «Elegir destino». Los paneles y sus bloques interiores aún conservan apariencia de interfaz web. Queda registrado para una corrección futura autorizada.

La incorporación de ART.001 es documental. Las futuras correcciones artísticas preservarán las mecánicas, el catálogo de 90 runas, los héroes, las evoluciones y la economía. La forja y cualquier nueva corrección visual requieren aprobación previa del usuario para iniciarse.
