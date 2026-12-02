# ART.UI.07.1 · HUD general

La composición ya existente se conserva y se viste con la biblioteca ART.UI.02.1: marcos, botones, ranuras, placas, tipografía local y obsidiana. Se reutilizan las placas de retrato de ART.UI.02, los emblemas de mapa de ART.UI.06.1 y los iconos existentes de habilidades/consumibles. Se mantienen los nombres, costes, cantidades, restricciones y efectos del motor. El control de volumen aprobado en portada se comparte con el combate.

Once símbolos de 16 × 16 en tres capas editables: `hud_art_vida`, `hud_art_pa`, `hud_art_pm`, `hud_art_escudo`, `hud_art_bolsa`, `hud_art_senal`, `hud_art_libro`, `hud_art_reloj`, `hud_art_ojo`, `hud_art_salir` y `hud_art_mapa`. Cada fuente se guarda aquí; cada PNG en `public/icons/`. El script `producir.py` genera el proyecto nativo PXO v8 de Pixelorama, abre y exporta cada fuente en Pixelorama 1.2.4 y compara los píxeles. Los botones no cambian de acción.

Se recortó la altura de la barra inferior de 179 a 141 px a 1280 × 720 en la escena de auditoría. El tablero pasó de 739 × 451 a 820 × 504 px, sin cambio en reglas, cámara ni mapa. A 1920 el HUD disminuyó de 180 a 154 px, conservando el tamaño máximo del tablero. [Capturas reales de colocación y turno](../../evidencia/ART.UI.07.1/). La revisión de estados particulares de los ocho héroes prosigue en ART.UI.07.2.
