# ART.GLOBAL.01 · Plan técnico para ART.GLOBAL.02 (rediseño de la interfaz del mapa)

**Este plan no autoriza la implementación.** ART.GLOBAL.02 comienza sólo cuando Rodrigo lo ordene, tras resolver las decisiones D1–D5 de la [normativa](NORMATIVA_ARTISTICA_GLOBAL.md#2-decisiones-pendientes-de-rodrigo) y, para la parte gráfica, aprobar los originales B01–B10 de [recursos faltantes](RECURSOS_FALTANTES.md).

## Principios

1. **Sólo presentación.** No se tocan `src/core`, `src/game` (generación del mapa, `availableNodes`, votación, progresión, recompensas), guardados, Supabase ni balance.
2. **`mapSvg` sigue siendo la única fuente de acciones** (`data-act="node"`, estados, votos, revelación). El escenario sólo recoloca y viste esos botones.
3. **Perfiles en lugar de duplicados.** La barra superior y el carril lateral son transversales (ocho pantallas). Se añade un perfil de pantalla, no un segundo `topBar`.
4. **Cooperativo intacto:** votos, «Ir ya a la más votada», avisos de conexión y anfitrión ausente siempre visibles; el anfitrión sigue decidiendo.
5. Validación ART.001 y CARD.001 a 1280 × 720 y 1920 × 1080 con captura runtime, en solitario y cooperativo, más `npm run build`.

## Fase 02.A · Correcciones estructurales (sin recursos nuevos)

Se pueden hacer con recursos existentes en cuanto se autorice ART.GLOBAL.02.

| # | Cambio | Archivos | Criterio de aceptación |
| --- | --- | --- | --- |
| A1 | Perfil de pantalla para `frame()`: `frame(run, main, selling, profile?)` añade `data-screen="map"` en `#app`. Las demás pantallas no cambian. | `screens.ts:659`, `panels.ts:60` | HTML de tienda, eventos y salas idéntico antes y después. |
| A2 | Nombre de zona una sola vez en el mapa: cartela de zona (A12/A10) con nombre y «n/N». `.zone` oculto sólo con `data-screen="map"`. La instrucción conserva sólo la acción. | `screens.ts:681`, `mapEnvironment.ts:89–90`, CSS de perfil | Un solo nodo visible con el nombre de zona por captura. |
| A3 | Icono explícito en el carril lateral: Hechizos con `grimorio`, Runas con un icono aprobado (D-runas), Grupo con `grupo`, mediante `gi()` en lugar de emojis. | `panels.ts:159–163` | Ningún `✨`/`✧` en `sideRail`; ningún `ecos.png` en él. |
| A4 | Reserva de la interfaz fija en el encuadre: medir `.map-fixed-bottom` y `.map-fixed-top` y pasarlos como márgenes a `MapCamera` (`bounds`/`target`). | `mapEnvironment.ts:76–86, 114`, `mapCamera.ts` | Cero intersecciones rótulo ∩ interfaz fija en los seis casos de [mediciones](capturas/mediciones-mapa.json), incluido cooperativo a 1280. |
| A5 | Botón de mapa redundante: en la pantalla de mapa con escenario, el botón y la tecla M no abren el tablero histórico (o el modal se limita a zonas sin escenario, según D4). | `panels.ts:41–46`, `app.ts:636, 772` | En zona 1, M no superpone `mapModal` al escenario. |
| A6 | Identificador de expedición según D5 (por ejemplo, sólo con `s.t.kind === 'online'`). | `panels.ts:64` | Partida local sin `code-s`; partida en línea con código visible. |
| A7 | Tipografía: retirar el alias `MapLora` y usar los roles centralizados; la barra del mapa usa la misma familia en todas las zonas. | `mapEnvironment.css:1–5`, `frontArt.css:14–20` | Una sola declaración `@font-face` por archivo de fuente; misma familia computada en `.zone` en zona 1 y 2. |
| A8 | Avisos: `ui.notice` y los estados de conexión pasan a un contenedor propio `.notice-stack` (mismo texto y temporizadores), preparado para la cartela B08. | `panels.ts:66`, CSS | Mismo texto y duración; visible en mapa, tienda y salas. |

## Fase 02.B · Vestido gráfico (requiere B01–B10 aprobados)

Orden de producción: originales recibidos → adaptación en Pixelorama (PXO con `Original adaptado` y `Retoque`, reexportación verificada) → manifiesto en `docs/arte/ART.GLOBAL.02/` → galería comparativa → **aprobación de Rodrigo** → integración.

| # | Elemento | Recursos | Componente | Notas |
| --- | --- | --- | --- | --- |
| B1 | Banda superior | B01, B10, B03, B04 | `topBar` (perfil `map`, o global según D4) | La banda no tapa el escenario: altura máxima 52 px a 1280. |
| B2 | Botones de sistema y carril lateral | B02 + iconos 64×64 / B07 | `sysButtons`, `sideRail` | Escala entera de iconos (32/48/64). Semántica, `aria-*` y teclado sin cambios. |
| B3 | Vida y escudo | B04 | `hpBar` | Mismo cálculo (`hp`, `shield`, `max`); ancho por `clip`/`width`, sin degradados CSS. Afecta también a la pestaña Grupo. |
| B4 | Volumen | B05, B07 (sonido/silencio) | `frontVolume` | Un único control para portada, ajustes, barra y combate. |
| B5 | Relato, avisos y ayuda | B06, B08 | `mapEnvironment` (reparto existente) | Desplegables bajo demanda; contenido y reparto actuales. |
| B6 | Controles de cámara | B02 + B07 (acercar, alejar, centrar, recorrido) | `mapEnvironment.ts:104–108` | Porcentaje de zoom en Lora 500; mismas funciones de `MapCamera`. |
| B7 | Reliquias | B09 | `mountRelicBar` + CSS por contenedor | Transversal: validar también en combate, acontecimientos y cámara. |
| B8 | Tooltip global | B06 | `#tip` (`style.css:129, 312`) | Variantes de combate y portada heredan el panel. |

## Validación de ART.GLOBAL.02

- Captura runtime de: zona 1 (inicio, rama, avanzada), cooperativo de 2 y 4 jugadores con votos, anfitrión ausente, conexión perdida, aviso transitorio, reliquias extremas (más de 12), `prefers-reduced-motion`, zonas 2–4 y tienda, sala y evento (para comprobar que no cambian salvo que D4 lo autorice).
- Medición automática de solapamientos (como `capturas/mediciones-mapa.json`) y de las familias tipográficas computadas.
- `npm run build` limpio. Las pruebas focalizadas sólo si se toca lógica (no previsto).
- Comparativa antes/después con estas capturas de ART.GLOBAL.01 como «antes».

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Regresión en pantallas que comparten barra o carril | Perfil `data-screen` (A1) y capturas de control de tienda, salas y eventos. |
| Pérdida de visibilidad de estados cooperativos | Contenedor de avisos (A8) fuera de la banda y comprobación con 4 jugadores. |
| Originales que no escalan bien a 44–52 px | Pedir a Rodrigo una versión simplificada (como prevé la skill) antes de reducir calidad. |
| Dependencia de Google Fonts | D1 y A7: roles locales. |
| Doble presentación del grafo (zonas 2–4, modal) | Alcance explícito en D4; sin escenario aprobado no se rediseña. |
