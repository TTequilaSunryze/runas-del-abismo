# ART.UI.07.0 · Auditoría del HUD de combate

## Diagnóstico

Se revisaron `combat.ts`, `combatHud.css`, `classCombatHud.ts`, `inspect.ts`, las reglas históricas de `style.css` y la biblioteca ART.UI.02.1. Capturas reales de los ocho héroes en colocación: [1280 × 720 y 1920 × 1080](../evidencia/ART.UI.07.0/). El tamaño inicial del HUD de 1280 es 179 px; el tablero del encuentro de referencia ocupa 739 × 451 px. A 1920 el HUD mide 180 px y el tablero 976 × 633 px. Las imágenes de los retratos y las habilidades cargan correctamente.

| Área | Hallazgo | Corrección prevista |
| --- | --- | --- |
| UI general | Georgia, texto convencional, fondos de gradiente, sombras difusas y marcos anteriores sin fuente inventariada. | 07.1: Pixelify local y láminas aprobadas; compactar tiras sin ocultar información. |
| Retratos e iniciativa | Placas de distinta escala; selección con brillo, controles de iniciativa solo ratón. | 07.1: placas de biblioteca, foco y turno inequívoco. |
| Vida/PA/PM/escudo | Barra de colores con texto; símbolos pequeños de antiguos atlas. | 07.1: conservar las cifras y materiales discretos; nuevos símbolos de recursos si no hay fuente PXO. |
| Hechizos y consumibles | Marco propio antiguo, costes y cantidades; tres espacios vacíos y scroll horizontal cuando hay muchos hechizos. | 07.1: marco cuadrado maestro, selección y desactivación visibles, conservar acceso por teclado y bolsa desplegable. No rediseñar los hechizos (ART.UI.08). |
| Inspección y registro | Tipografías mezcladas y panel de aspecto distinto al mapa. | 07.3: marco secundario, pestañas, contraste, tooltip y controles existentes. |

## Recursos particulares

| Héroe | Información de la interfaz existente (no cambiar reglas) |
| --- | --- |
| Zorro | Alquimia, estados compatibles, esencia y elecciones tácticas. |
| Tejedora | Orbes/esferas, cupo, estados y detalles del motor. |
| Acechador | Ecos, espacios de acumulación y acciones de sombra. |
| Carcelero | Prisión, orden de almas, selección, extracción y liberación. |
| Bárbaro | Mutaciones, vida prevista, ranuras, forma Avatar y selector. |
| Arquitecto | Nodos/glifos, cupo y detalles tácticos del circuito. |
| Pistolero | Tambor, munición, recarga, fusión y cola. |
| Arquero | Balística, líneas e interceptaciones, alcance y objetivo. |

07.2 reutiliza estos componentes y sus datos; unifica materiales, los indicadores llenos/vacíos y la lectura de la información específica. No introduce estado ni catálogos. Los iconos de hechizos y sprites de clase ya pertenecen a los catálogos de combate: no se regeneran en esta fase. Los nueve símbolos genéricos usados por `combatIcon` (botas, calavera, corazón, escudo, espada rúnica, bolsa, señal, libro y runa cian) no tienen fuente PXO individual identificada; reutilizar el icono de mapa equivalente cuando corresponda y producir nuevos recursos editables para los demás que se mantengan visibles.

Las subfases se validan en escritorio en ambos tamaños, con la sesión local desechable del guion `tools/arte/captura-art-ui-07.cjs`. No se modifica la sesión del usuario, el motor, la economía, las animaciones ni la sincronización.
