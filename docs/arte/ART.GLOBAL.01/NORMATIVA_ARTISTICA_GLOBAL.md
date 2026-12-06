# ART.GLOBAL.01 · Normativa artística global (dirección híbrida)

> **Superada por [ART.GLOBAL.02](../ART.GLOBAL.02/NORMATIVA_ARTISTICA_GLOBAL.md)** (06/12/2026): el director resolvió D1–D5 y la dirección híbrida se incorporó a ART.001. Este documento se conserva como antecedente.

**Estado: propuesta documental pendiente de aprobación de Rodrigo.** Esta normativa no modifica [ART.001](../DIRECTIVA_ARTISTICA.md), [ART.UI.CARD.001](../ART_UI_CARD_001.md) ni la skill `rda-pixelorama-art`. Hoy ART.001 exige que todo lo visible sea pixel art y admite la estética ornamental sólo como excepción, perfil por perfil (ART.REL.05.3–05.5, ART.RUN.01, ART.RUN.02 / ART.SPELL.01–02 / ART.REW.01–02). Mientras Rodrigo no apruebe incorporar esta normativa a ART.001, cada nueva interfaz ornamental necesita su propia autorización, como hasta ahora.

Referencia visual aprobada: las cámaras de reliquias (A11), runas (A13) y hechizos (A14), con la biblioteca A01–A16 ([galería](galeria/01-ornamental.png)).

## 1. Reglas

### R1 · Conservar el pixel art aprobado

Sprites, personajes, NPC, ilustraciones de escenas, dioramas e iconos pixel art aprobados (112 reliquias, 90 runas, iconos de hechizos, `mapa_*` v2, estados, objetos) **no se redibujan, reinterpretan ni sustituyen**.

- Se muestran a escala entera con vecino más cercano (`image-rendering: pixelated`), también dentro de marcos ornamentales: 64 px a 128/192/256 px, no a 150 px.
- El marco ornamental de alta resolución se escala proporcionalmente. El icono pixel que contiene, no. Es la regla de convivencia que ya aplican A06–A08 con las reliquias.
- Validación: comparar el PNG publicado con su SHA-256 del inventario; ninguna fase de interfaz cambia esos hashes.

### R2 · Lora como tipografía principal de las interfaces ornamentales

Perfil aprobado en las cámaras: **Lora Medium (500)** para títulos, nombres, encabezados, rareza, botones e interacción, y **Lora Regular (400)** para descripciones, instrucciones y texto de lectura.

- Se usan los archivos locales `public/ui/fonts/lora-*.woff2` y los roles centralizados (`--font-story`, `--type-*` en `style.css`; `readFont`/`labelFont` en `src/render/fonts.ts`). No se declaran alias nuevos (como `MapLora`).
- Tamaños mínimos propuestos a 1280 × 720: cuerpo 15 px, etiquetas 14 px, títulos de sección 20 px o más. A 1920 × 1080, factor 1,25–1,5. Si un texto no cabe se le da espacio o una segunda línea antes de reducirlo (ART.001.T1).
- Las cifras de combate y los números grandes de impacto siguen el rol de ART.001.T1 mientras Rodrigo no decida otra cosa.
- **Decisión pendiente D1:** fuera de los perfiles autorizados, ART.001.T1 asigna Inter al texto funcional y Pixelify Sans a los títulos. Hay que decidir si «Lora principal» sustituye a Inter y Pixelify en **todas** las interfaces ornamentales nuevas y qué queda en Pixelify (pantallas pixel vigentes, HUD de combate).

### R3 · Logotipo original

`public/ui/art-ui-02-1/logotipo.png` (184 × 89, mostrado a 368 × 178) y su máster `ART.UI.02.1/logotipo.pxo` no cambian de forma, color ni proporción. Escala entera.

### R4 · Materiales prioritarios

Metal envejecido, bronce, oro, piedra y obsidiana.

| Material | Rampa de referencia (muestras reales) | Fuente |
| --- | --- | --- |
| Base oscura | `#15121C`, `#25202B`, `#100D15` | ART.001, `marco-gotico` |
| Bronce | `#795532`, `#967354`, `#B68651` | `marco-gotico` |
| Oro envejecido | `#D4A45E`, `#EDC887`; destellos puntuales `#F0DFC0`/`#FFF0CA` | ART.001, `principal-normal`, `pedestal-runa` |
| Piedra | `#3C303F`, `#453044`, `#76616C` | `pedestal-runa` |
| Obsidiana | `#1C1923` → `#292332` | `obsidiana` |
| Metal ornamental de alta resolución | se toma del original aprobado, sin retintar | A01–A03, A09, A10, A15 |

La rareza se comunica con texto, color y ornamento a la vez, nunca sólo con color: común en plata o bronce sobrio, rara en azul-violeta (A02/A07), legendaria en oro facetado (A03/A08).

### R5 · Iluminación arcana controlada

- Paletas arcanas existentes: turquesa del sello rúnico (`#86E9DB`, `#B7EADF`), amatista (`#A4526D`, `#513045`) y champán de A04/A16.
- **Un único foco luminoso por componente**, reservado al estado: disponible, enfocado, seleccionado o despertar. La luz no decora superficies en reposo.
- Animaciones finitas o de respiración lenta (de 5 s en adelante) y nunca sobre la caja estructural (CARD.001). Con `prefers-reduced-motion` desaparecen y se conserva el estado final.
- Mezcla `screen` sólo para capas de luz con alfa parcial (como A04); nunca para oscurecer o tintar el material inferior.

### R6 · Evitar interfaces que recuerden a aplicaciones web

Prohibido como acabado (amplía ART.001):

- contenedores planos con `border-radius`, `box-shadow` de sombra difusa o degradados CSS como sustituto de material;
- controles nativos sin arte (`<input type="range">` sin pista ni tirador ilustrados, botones de texto sin placa);
- emojis o glifos tipográficos como iconos (`✧`, `⚠`, `🛡`). La conversión por `EMOJI_ICON` no cuenta como diseño: los iconos se declaran explícitamente;
- barras de herramientas a ancho completo con elementos separados por huecos y sin jerarquía.

La semántica HTML (botones nativos, `aria-*`, foco, teclado) **se conserva siempre**. Lo que se sustituye es su apariencia.

### R7 · Evitar contenedores rectangulares innecesarios

- El texto puede ir directamente sobre la ilustración con velo de legibilidad y sombra de texto, como en ART.EVT.01.2 y el título del mapa.
- Una cartela (A10, A12 u otra aprobada) sólo cuando agrupa información relacionada o marca jerarquía, no para cada dato.
- Los desplegables («Relato y avisos», «Ayuda») no se presentan como cajas permanentes. Se abren bajo demanda y se cierran al perder el foco.
- Criterio medible: en una pantalla ornamental, ningún contenedor rectangular sin ornamento ocupa más del 5 % del viewport.

### R8 · Integración visual con los escenarios

- La interfaz fija se ancla a los bordes y esquinas del escenario y respeta sus zonas de lectura (arquitectura lateral, abismo central).
- El encuadre de cámara reserva el espacio de la interfaz fija: ningún rótulo, sala o acción queda bajo un control. ART.GLOBAL.01 encontró hoy un caso; véase la [auditoría](AUDITORIA_MAPA.md).
- Las capas de atmósfera usan tintes del escenario, no negro puro ni degradados genéricos.

### R9 · Jerarquía clara de información

| Nivel | Contenido | Tratamiento |
| --- | --- | --- |
| 1 · Decisión | acción disponible ahora (sala accesible, Engarzar, elegir) | foco luminoso (R5), Lora 500, mayor tamaño |
| 2 · Contexto | zona, progreso, vida, recursos | cartela o placa discreta, siempre visible |
| 3 · Consulta | relato, ayuda, código de sala, detalle de reliquias | bajo demanda (tooltip, desplegable, ficha) |

Cada dato aparece **una vez** por pantalla. La auditoría encontró el nombre de zona tres veces.

### R10 · Legibilidad a 1280 × 720 y 1920 × 1080

- Validación obligatoria en ambas resoluciones con captura runtime (ART.001), incluidos cooperativo, textos extremos y estados.
- Contraste de texto sobre fondo de al menos 4,5:1 (3:1 para texto de 24 px o más). Medido sobre la zona real del escenario, no sobre un color plano.
- Ningún elemento interactivo por debajo de 32 × 32 px a 1280 × 720.
- Sin recorte por elipsis de información necesaria sin consulta alternativa.

### R11 · Reutilizar componentes gráficos y funcionales

- **Funcionales:** `masterCard` + `ornamentalRewardCard`, `rewardStage`, `runeAltar`, `MapCamera`, `mapNavigation`, `mapSvg` (única fuente de acciones del mapa), `frontVolume`, `mountRelicBar`, `tip()`. No se crean variantes paralelas de un componente existente: se añaden perfiles (`presentation: 'ornamental'`, como en `masterCard`).
- **Gráficos:** orden de la skill. Primero un recurso aprobado del inventario (R), después la adaptación de un original aprobado (A) en Pixelorama y, sólo si no existe, la solicitud de un original a Rodrigo ([recursos faltantes](RECURSOS_FALTANTES.md)).
- Cada recurso nuevo conserva su original byte a byte, un PXO editable de Pixelorama (capas `Original adaptado` y `Retoque` como en A01–A16) y su PNG/WebP de ejecución, con entrada en el manifiesto.

## 2. Decisiones pendientes de Rodrigo

| Id | Decisión | Opciones |
| --- | --- | --- |
| D1 | Alcance de «Lora principal» | (a) sólo interfaces ornamentales nuevas, Inter y Pixelify se quedan en pantallas pixel y HUD de combate; (b) Lora en toda la interfaz salvo cifras y logotipo. |
| D2 | Incorporar esta normativa a ART.001 | (a) como extensión global de la excepción ornamental; (b) seguir autorizando perfil por perfil. |
| D3 | Futuro de la biblioteca ART.UI.02.1 | (a) se mantiene como familia de pantallas pixel; (b) se migra progresivamente a la familia ornamental. |
| D4 | Barra superior: alcance de ART.GLOBAL.02 | (a) sólo perfil de mapa; (b) rediseño global en todas las pantallas de expedición. |
| D5 | Identificador de expedición | (a) visible sólo en partidas en línea; (b) se mantiene siempre; (c) se traslada a la pestaña Grupo. |
