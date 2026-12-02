# ART.UI.06.1 · Iconografía del mapa

Se sustituyen los trece iconos de `NODE_ART`, sin variar el grafo, los estados de nodo, los votos ni los nombres. Cada icono se conserva en esta biblioteca como `mapa_<id>.pxo`, 32 × 32, RGBA, un fotograma y tres capas editables (Silueta, Material, Luz). El PNG de producción está en `public/icons/mapa_<id>.png`. Los anteriores se conservan para otros usos de la interfaz.

| ID de sala | Motivo |
| --- | --- |
| combat | Espadas cruzadas |
| elite | Escudo con yelmo |
| boss | Calavera coronada con cuernos |
| event | Signo de interrogación amatista |
| rest | Hoguera |
| shop | Bolsa de monedas |
| treasure | Cofre reforzado |
| shrine | Nicho gótico con gema |
| forge | Yunque y martillo |
| altar | Pira sangrienta de piedra |
| cage | Jaula con prisionero |
| sangre | Gota carmesí |
| vault | Puerta con sello cerrado |

Los dibujos originales se construyeron por grupos de píxeles con `producir.py`, en el mismo formato de proyectos PXO v8 de la biblioteca ART.UI.02.1. Pixelorama 1.2.4 abrió y exportó las trece fuentes mediante su CLI. Se cotejó cada PNG con la composición RGBA, píxel a píxel. Las fuentes permiten edición manual por capas en Pixelorama; no se modificaron las fuentes de otras bibliotecas.

## Validación

18 capturas reales de Chromium en `docs/evidencia/ART.UI.06.1`, entre ellas el [mapa histórico a 1280 × 720](../../evidencia/ART.UI.06.1/historico-1280.png) y [1920 × 1080](../../evidencia/ART.UI.06.1/historico-1920.png), con los trece tipos. El guion `tools/arte/captura-art-ui-06.cjs` comprueba la decodificación real, la composición y el acceso a los nodos. `npm run build`: correcto. Pendiente de aprobación artística por el usuario.
