# VS.02.2 · Lotes 01–03 del HUD

Los recursos originales se dibujaron de forma procedural en píxeles enteros y se exportaron como PNG RGBA a resolución nativa. La lámina gráfica del chat no estaba accesible. Se usaron la descripción aprobada y su paleta de fondos oscuros, bronce, oro antiguo y texto marfil.

## Manifiesto

Las rutas son relativas a la raíz del repositorio. El corte se mide desde cada borde del PNG. CSS conserva las esquinas a escala 1× y estira los tramos rectos mediante `border-image`.

| Lote | Ruta | Tamaño (px) | Corte (px) | Uso |
| --- | --- | --- | --- | --- |
| 01 | `src/ui/assets/hud/panel.png` | 28 × 28 | 11 | Barra superior, iniciativa, HUD, ventanas y paneles de clase |
| 01 | `src/ui/assets/hud/inset.png` | 28 × 28 | 11 | Ficha, bandeja de habilidades y acciones |
| 02 | `src/ui/assets/hud/button.png` | 20 × 20 | 7 | Normal |
| 02 | `src/ui/assets/hud/button-hover.png` | 20 × 20 | 7 | Puntero encima |
| 02 | `src/ui/assets/hud/button-selected.png` | 20 × 20 | 7 | Seleccionado |
| 02 | `src/ui/assets/hud/button-disabled.png` | 20 × 20 | 7 | Deshabilitado |
| 02 | `src/ui/assets/hud/button-primary.png` | 20 × 20 | 7 | Acción principal |
| 03 | `src/ui/assets/hud/portrait.png` | 28 × 28 | 11 | Marco con centro transparente sobre el retrato |
| 03 | `src/ui/assets/hud/skill.png` | 28 × 28 | 11 | Habilidades, consumibles y huecos vacíos |

Los PNG llevan exclusivamente superficies y ornamentos. Los retratos, iconos, textos, atajos y valores se sirven desde los componentes existentes. El marco de habilidad usa los estados del lote 02 al interactuar con él. Las reglas se limitan al HUD de combate y mantienen su distribución y sus puntos de integración con el tablero.
