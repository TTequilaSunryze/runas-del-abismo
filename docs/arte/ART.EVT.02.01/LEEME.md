# ART.EVT.02.01 · EVC.001 La fuente olvidada

Piloto de escenario independiente de la partida. Original recibido y aprobado por dirección artística el 04-12-2026; autorización expresa para publicar este piloto tras las verificaciones. No se toca el motor de acontecimientos, el catálogo ni los 54 escenarios restantes.

## Máster y estándar de resolución

- `EVC.001-original.jpg`: copia byte a byte del adjunto, SHA-256 `e5b0a2bb38f969fde38872a2f3ca95e2da332a86b092ee8368382c09d2f2a87c`, 1376×768. Procedencia: dirección artística del proyecto. No se atribuye autoría adicional ni se presupone una licencia de terceros.
- Se recortan únicamente 5 píxeles de cada margen lateral para aproximar 16:9. Muestreo vecino más cercano de 1366×768 a 640×360. La cuadrícula del JPG no es una cuadrícula exacta de píxeles: periodicidades de 2/3 débiles y de 8 más marcadas, compatibles con los bloques JPEG. No se modifica la paleta ni se cuantiza, no se emplea suavizado. A 2× y 3× se conserva la arquitectura, la silueta, las altas luces y el área oscura narrativa; el microdetalle fino del JPG se reduce inevitablemente. No se aprecia una pérdida que exija abandonar 640×360 para este piloto. Se conserva el original para reconsiderar el estándar con futuros escenarios.
- Referencia visual: composición de tienda aprobada ART.UI.02.1 (arquitectura pétrea, acentos localizados y zona funcional tranquila). Aquí se conserva la paleta turquesa/dorada propia de EVC.001. No se copian motivos ni se generan nuevas ilustraciones.

## Pixelorama real

La herramienta `tools/arte/preparar-evt-02-01.py` produce candidatos técnicos y formatos de intercambio estándar OpenRaster/Aseprite. Se importaron gráficamente en Pixelorama 1.2.4 y guardaron mediante Ctrl+S: no se construye ni modifica la estructura de ningún PXO por script. Los ocho PXO se reabrieron para exportar mediante la CLI oficial. `verificacion.json` registra versión, tamaños, capas, fotogramas, duraciones, salida y cotejo RGBA exacto con los candidatos.

- `EVC.001-intercambio.pxo`: 640×360, diez capas editables visibles (arquitectura, estructura, superficie, chorros, ondas, antorchas, velas, runas, minerales, iluminación). El compuesto de las capas reproduce exactamente el candidato reducido.
- `EVC.001-fondo-intercambio.pxo`: las mismas diez capas, con los seis motivos animados ocultos. La reconstrucción local utiliza píxeles próximos del mismo original en las máscaras para evitar duplicar las luces animadas bajo los sprites. La separación es semántica y aproximada, no una descomposición física de una escena 3D; conserva los contornos y luz estáticos originales. `EVC.001-fondo.png` es la exportación auténtica del fondo preparado.
- `FX.*-intercambio.pxo`: proyectos animados independientes, con el número de cels y duraciones solicitados. Los PNG sin sufijo `candidato` son exportaciones genuinas del editor (todos con RGBA exacto); la copia de consumo se encuentra en `public/eventos/evc001`.

| Recurso | Celdas | FPS | Dimensión por celda | Lámina horizontal |
| --- | ---: | ---: | --- | --- |
| FX.01 Antorcha | 8 | 10 | 10×18 | 80×18 |
| FX.02 Velas | 6 | 8 | 244×21 | 1464×21 |
| FX.08 Ondas y salpicaduras | 8 | 10 | 222×38 | 1776×38 |
| FX.09 Chorros | 8 | 12 | 208×102 | 1664×102 |
| FX.10 Brillo rúnico | 8 | 6 | 213×268 | 1704×268 |
| FX.11 Minerales | 6 | 6 | 200×37 | 1200×37 |

Los cuadros modulan periódicamente la luminosidad de los píxeles originales; las ondas y chorros desplazan la fase luminosa por su geometría, sin redibujar el flujo ni deformar el máster. Son animaciones ambientales deliberadamente discretas: no representan una simulación física de agua, ni todas las llamas cambian de silueta. Algunas láminas agrupan motivos separados del original; el renderizador acepta recortes por instancia para reutilizarlos individualmente sin generar nuevos PNG. Las máscaras eliminan de la base los píxeles que se animan, aunque una porción de las siluetas y reflejos difusos permanece estática. Se conservan las fuentes, los candidatos y los formatos de intercambio para una futura refinación manual, en particular si se requiere ocultar elementos completos.

Avisos técnicos reales de Pixelorama/Godot: en preflight y exportación headless se registró `!actions.custom_samplers.has(function->arguments[j].tex_builtin)` y señales `keyframe_set`/`keyframe_unset` ya conectadas. No impidieron ni la apertura gráfica ni las ocho exportaciones; todos los procesos retornaron 0, tamaños y RGBA coincidieron. Se usaron perfiles temporales por proceso, sin cambiar permisos ni perfil del usuario. La versión y los mensajes completos de stderr están en `verificacion.json`.

## Composición reusable

`src/render/eventScene.ts`: Canvas 2D a resolución nativa; carga y valida fondo/sprites, ordena efectos y toma parámetros de cada instancia (x/y, escala, velocidad, opacidad, intensidad, orden, fotograma inicial, activación). Admite recorte dentro de cada celda para reutilización separada. Fotogramas circulares por tiempo; polvo y niebla discretos procedurales por semilla, fase y envolvente periódica. Ni cámara ni 3D; rectángulos de un píxel y bandas de niebla de muy baja opacidad en el área izquierda, sin suavizado. Pausa cuando pestaña oculta y respeta el movimiento reducido sin alterar el arte. `src/gallery/eventScenePilot.ts` configura exclusivamente EVC.001, usando las posiciones del `manifiesto.json`. El motor no conoce EVC.001 ni las futuras mecánicas. El piloto es una entrada independiente `art-evt-02-01.html` publicada con Vite; no altera la pantalla de los acontecimientos del juego.

## Evidencia

- `docs/evidencia/ART.EVT.02.01/`: capturas runtime compilado a 1280×720 y 1920×1080, dos fases, vídeo del bucle y mediciones. No son montajes. La reproducción se escaló a 2× y 3× exactos; Canvas interno 640×360, `imageSmoothingEnabled=false`, `image-rendering:pixelated`.
- Cambios del hash de píxeles entre fases, hash derecho idéntico desde x=350 hasta el extremo, movimiento reducido estable, cero errores de página. Ambos tamaños dieron 60 FPS en Chromium local durante 2,5 s: p95 del intervalo de cuadro 16,7–16,8 ms. Es una medición local de intervalo rAF, no una garantía de dispositivos ajenos. PNG de consumo totales: 567 571 bytes. La continuidad se mide también comparando la diferencia RGB media del último→primer cuadro con el mayor salto interno (máximo permitido 1,25×); las seis láminas pasan.
- La evaluación visual en ambas resoluciones confirma estructura original legible, foco luminoso en la fuente y área narrativa libre. El fondo sin efectos es un soporte técnico: la reconstrucción local no pretende ser una nueva ilustración autónoma. La escena completa es el criterio de revisión.
- Build de TypeScript/Vite correcto, advertencia habitual de bundle principal. No se ejecutó suite masiva; ninguna mecánica fue modificada. No se inicia producción de los 54 restantes.

Reproducción: `npm run build`, `npm run preview -- --port 5184`, abrir `http://127.0.0.1:5184/art-evt-02-01.html`; ejecutar `node tools/arte/captura-art-evt-02-01.cjs` con Playwright disponible. Para los PNG/PXO, `preparar-evt-02-01.py` genera originales de intercambio y `verificar-evt-02-01.py` exporta los PXO guardados mediante el editor. No volver a empaquetar los archivos de intercambio como si fuesen PXO.
