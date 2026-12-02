# ART.UI.07.3 · Inspección y pulido del HUD

El registro, la ficha de unidad, los estados y las ayudas contextuales utilizan los marcos, placas, tipografía y paleta comunes. La iniciativa abre la ficha con clic, Enter o Espacio y distingue por texto accesible el turno y la inspección actual; activar un control enfocado con Espacio no termina también el turno. Se conserva el botón de pasar turno y su atajo cuando no se está activando un control. Las pestañas y el deslizador de opacidad del registro conservan su función.

La ficha muestra PV, escudo, PA, PM, armadura, iniciativa, estados, previsiones, rasgos y habilidades provenientes del estado real. Las resistencias elementales siguen desactivadas por `FEATURES.resistances`: no se inventan cifras activas ni se cambian las reglas de combate. Se revisaron las señales visibles de colocación y movimiento del tablero; se preserva el renderizador Canvas, sus colores tácticos y su significado. No se cambia el motor.

| Estado | 1280 × 720 | 1920 × 1080 |
| --- | --- | --- |
| Ficha de enemigo | [PNG](../evidencia/ART.UI.07.3/inspeccion-1280.png) | [PNG](../evidencia/ART.UI.07.3/inspeccion-1920.png) |
| Tooltip de habilidad | [PNG](../evidencia/ART.UI.07.3/tooltip-1280.png) | [PNG](../evidencia/ART.UI.07.3/tooltip-1920.png) |
| Registro tras un turno real | [PNG](../evidencia/ART.UI.07.3/registro-1280.png) | [PNG](../evidencia/ART.UI.07.3/registro-1920.png) |

El guion local desechable seleccionó una runa inicial, abrió un encuentro real, confirmó colocación mediante el botón, abrió la inspección con Enter, la cerró con Escape, abrió la ayuda contextual y pasó el turno. Recogió las entradas del turno enemigo y sus daños desde los eventos de la sesión, y filtró el registro de combate con la pestaña correspondiente. El HUD y los paneles se verificaron en ambos tamaños. La aprobación artística final y los estados raros de variantes o evoluciones en partidas largas siguen pendientes de revisión por el usuario; no se inicia ART.UI.08.
