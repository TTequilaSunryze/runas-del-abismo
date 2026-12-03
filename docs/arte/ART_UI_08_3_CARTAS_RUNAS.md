# ART.UI.08.3 · Cartas de runas y efectos de rareza

**Cierre 03/12/2026:** el director aprueba explícitamente la composición de las 90 cartas y el refinamiento definitivo en [ART.UI.08.3.1](ART_UI_08_3_1_RESPLANDORES_ENGARCE.md), y autoriza su integración y publicación. La propuesta histórica descrita a continuación se conserva como evidencia; el flujo definitivo usa engarce directo cuando no hay sustitución destructiva. ART.UI.08.4 permanece fuera del alcance.

**Estado:** propuesta funcional completa para revisión del director. Base publicada: `bc4f848` (ART.UI.08.1, 08.2 y 08.2.1). Se mantiene la rama local existente `feature/art-ui-08-2-1`, sin crear rama ni publicar cambios. El encargo y la composición conceptual del director autorizan la implementación aislada, no el cierre artístico ni ART.UI.08.4.

## A–B · Composición y rarezas

La referencia conceptual define el orden: rareza y nombre centrados, ilustración protagonista, ranura, efecto, destino/compatibilidad y botón dorado. El acabado toma como referencias reales la galería C aprobada de ART.UI.02.1 y el modal de ART.UI.08.2.1. Se reutilizan las ilustraciones de 128×128 a escala entera 2× (256×256) sin suavizado; nombres de 25–27 px y descripciones de 16–17 px con los valores numéricos resaltados, conservando el texto exacto del catálogo. Las descripciones cortas se centran y las largas se alinean a la izquierda. Los botones son dorados y se mantienen al mismo nivel. A 1280×720 el modal tiene altura acotada; si un texto excepcional requiere más espacio, sólo su región descriptiva se desplaza, con teclado, sin perder el contenido ni ocultar la acción.

| Rareza | Material | Movimiento ambiental | Revelación |
|---|---|---|---|
| Común | Hierro gris envejecido, maestro carta-común | Ninguna partícula permanente, iluminación estática | 200 ms |
| Rara | Metal arcano, marco turquesa/violeta y escritura cian | 9 motas de 2/4 px, flotación ascendente, brillo por capas, 4 destellos en ornamentos | 500 ms |
| Legendaria | Engastes dorados, ámbar y oro brillante | 18 motas de 2/4/6 px, aura doble de mayor intensidad, destellos dorados y pulso más marcado | 900 ms, expansión escalonada de energía |

Las capas están detrás de la ilustración o confinadas a los ornamentos, no cubren la información. Hover/selección intensifican las capas de luz. La diferencia se comunica también mediante el texto y las formas reales de los marcos.

## C–D · Efectos reutilizables

`rarityFx.ts` y `rarityFx.css` son módulos de presentación independientes del catálogo y del azar del motor. No usan temporizadores ni bucles JavaScript por carta. Un observador de intersección compartido pausa animaciones fuera de pantalla; se limpian nodos desconectados al repintar. El evento de visibilidad pausa las animaciones de la pestaña oculta. La preferencia de movimiento reducido desactiva desplazamiento y revelación, conservando la identidad estática. La interfaz no bloquea la elección en ningún fotograma.

El identificador de oferta se compone de expedición, propietario y la clave `offerKey2` ya existente. La entrada se ejecuta una sola vez cuando se muestra una nueva oferta, no al elegir destino, volver a las cartas ni al actualizar la misma oferta.

## E · Inventario y compatibilidad real

El inventario Chromium verifica 90 IDs e imágenes originales únicas, de los que 33 son comunes, 30 raras y 27 legendarias. Estas últimas son todas de Transformación, 24 exclusivas de un solo hechizo (tres por héroe) y tres especializadas: Metralla (`r2_metralla`), Supernova (`r2_supernova`) y Eco (`r2_eco`). Supernova exclusiva de la Tejedora (`r2_t_supernova`) se distingue por ID de la especializada. No se modifican las definiciones.

El adaptador `runeMasterCard.ts` usa `runeProblem` para determinar la compatibilidad funcional y `placeProblem` con y sin sustitución para distinguir ranura libre, ocupada sustituible y runa ya engarzada. Las exclusivas muestran su único hechizo real y clase, incluso si el héroe no lo conoce. Las universales/especializadas muestran los requisitos/impedimentos declarados, iconos de las habilidades realmente compatibles del héroe y disponibilidad actual. La galería sin héroe informa el recuento compatible del catálogo, sin atribuir posesión de habilidades.

## F · Flujo real de recompensa

La fase de selección presenta las cartas en un modal; la primera runa de expedición se sigue exigiendo y no permite rechazo. Seleccionar una carta abre el engarce, conservando la comparación actual/resultante y sus condiciones, la elección de destino y la advertencia de pérdida por sustitución. «Volver a las cartas» no consume nada y devuelve el foco. Sólo `r2confirm` o `r2skip` envían las acciones originales con la clave exacta de la oferta al anfitrión; no cambian pesos, generación, cantidad, precio ni el motor. Los guardados clásicos siguen usando su interfaz anterior.

La muestra conceptual Perforante / Recarga táctica / Trifusión pertenece a la galería; no fuerza una oferta mixta. Las capturas del juego emplean una oferta natural de `makeOffer2` con semilla de revisión 8 (Catalizador / Recarga táctica / Réplica). Se prepara un estado postcombate de prueba local desechable; no se simula una victoria ni modifica un guardado real. La prueba posterior genera una oferta compatible con una ranura ocupada y confirma una sustitución real.

## G · Recursos y archivos

Se conservan los 90 PNG de `public/icons/runes2`, los 72 iconos existentes de hechizos y todos los recursos originales aprobados. Se reutilizan `carta-comun`, `carta-rara`, `carta-legendaria`, `marco-gotico`, `marco-secundario`, obsidiana, separador, Pixelify Sans y principal/secondary normal, hover, seleccionado y deshabilitado. Se han cotejado 55 piezas y 38 fuentes PXO mediante el verificador de ART.UI.02.1. ART.PIPELINE.01 se consultó en el árbol principal local; no ha sido necesaria una adaptación raster ni una sesión de Pixelorama porque no se producen nuevos PNG o PXO. Las motas, máscaras y bordes luminosos son elementos técnicos simples y dinámicos, no nuevas ilustraciones. Los recursos reutilizados permanecen idénticos.

| Archivo | Función |
|---|---|
| `src/ui/runeMasterCard.ts`, `runeMasterCard.css` | Adaptador al maestro, compatibilidad y estilo rúnico |
| `src/ui/rarityFx.ts`, `rarityFx.css` | Efectos visuales reutilizables y pausa |
| `src/ui/runes2.ts`, `runeRewardArt.css`, `app.ts` | Presentación real, montaje y navegación del ofrecimiento |
| `art-ui-08-3.html`, `src/gallery/runeCards.ts`, `runeCards.css` | Galería interactiva de revisión aislada |
| `tools/arte/captura-art-ui-08-3.cjs` | Capturas, inventario, video y comprobaciones focalizadas |

## H · Galería y evidencia

Servidor local de revisión (no publicado): `http://127.0.0.1:5183/art-ui-08-3.html`. Pestañas de las tres rarezas, 90 runas, exclusivas, universales/especializadas, textos largos y estados. «Repetir revelación» permite inspección en movimiento. Para reproducir, ejecutar desde la raíz `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5183 --strictPort` y, con Playwright en NODE_PATH, `node tools/arte/captura-art-ui-08-3.cjs`.

| Vista | 1280×720 | 1920×1080 |
|---|---|---|
| Ofrecimiento real | [PNG](../evidencia/ART.UI.08.3/juego-oferta-1280.png) | [PNG](../evidencia/ART.UI.08.3/juego-oferta-1920.png) |
| Apertura real | [PNG](../evidencia/ART.UI.08.3/juego-inicial-1280.png) | [PNG](../evidencia/ART.UI.08.3/juego-inicial-1920.png) |
| Engarce real | [PNG](../evidencia/ART.UI.08.3/juego-engarce-1280.png) | [PNG](../evidencia/ART.UI.08.3/juego-engarce-1920.png) |
| Compatibilidad con ranura ocupada | [PNG](../evidencia/ART.UI.08.3/juego-ocupada-1280.png) | [PNG](../evidencia/ART.UI.08.3/juego-ocupada-1920.png) |
| Sustitución real | [PNG](../evidencia/ART.UI.08.3/juego-sustitucion-1280.png) | [PNG](../evidencia/ART.UI.08.3/juego-sustitucion-1920.png) |
| Comparativa conceptual (galería, página completa) | [PNG](../evidencia/ART.UI.08.3/rareza-1280.png) | [PNG](../evidencia/ART.UI.08.3/rareza-1920.png) |
| Estados (galería, página completa) | [PNG](../evidencia/ART.UI.08.3/estados-1280.png) | [PNG](../evidencia/ART.UI.08.3/estados-1920.png) |
| Textos extensos (galería, página completa) | [PNG](../evidencia/ART.UI.08.3/textos-largos-1280.png) | [PNG](../evidencia/ART.UI.08.3/textos-largos-1920.png) |

[Grabación de la sesión real a 1280×720](../evidencia/ART.UI.08.3/animaciones-runtime.webm): apertura inicial, revelación y animación de rarezas naturales, selección, regreso y engarce. [Inventario](../evidencia/ART.UI.08.3/inventario.json) con las 90 imágenes comprobadas por Chromium.

### Comprobaciones

- Chromium en ambas resoluciones: 90 ilustraciones únicas, 128×128 nativas y 256×256 efectivas, contenido textual idéntico al catálogo, rarezas y exclusivas correctas por ID, alineación y límites del modal/pie, navegación por teclado y transferencia de foco, no repetición de revelación, estado de ranura y sustitución efectiva, pausa fuera de pantalla y movimiento reducido.
- La selección y comparación no cambian la expedición. Engarzar consume exactamente una oferta, la sustitución muestra la pérdida antes de confirmarla y aplica la nueva runa en la única ranura correspondiente.
- Comprobaciones focalizadas existentes: seis casos de `tests/runas2.test.ts` (ofertas válidas, rechazo, sustitución, previsualización, apertura y sincronización cooperativas) pasaron. No se ejecutó la suite completa.
- Regresiones focalizadas de las galerías 08.1 y 08.2.1: ocho variantes, seis estados, 90 imágenes, 72 hechizos, comparación y mejora efectiva en el modal de hechizos pasaron a ambas resoluciones. Las evidencias históricas no se sobrescribieron.
- Rendimiento orientativo en Chromium local, comparación de tres rarezas: 122 fotogramas/2017 ms a 1280×720 y 121/2000 ms a 1920×1080 (~60 fps); con movimiento reducido 121/2000 y 122/2017 ms, respectivamente; 27 partículas totales, 37 animaciones activas (incluidos los ornamentos), 0 al reducir movimiento. No es una medición de rendimiento del combate; los efectos no se añaden al tablero ni al HUD.
- `npm run build` correcto, con el aviso habitual de tamaño de bundle.

### Evaluación y límites

Se valoró la composición frente a la referencia y el modal maestro aprobado: siluetas y detalle de los originales preservados, materiales y marcos distinguibles, separación y lectura de estados, y jerarquía clara. La mayor intensidad legendaria se obtiene mediante 18 motas, doble banda de brillo y ornamentos frente a 9 motas raras. La creación gráfica no se puntúa como una pieza nueva: no hubo edición de originales. Las animaciones requieren evaluación por la dirección artística mediante reproducción, además de las capturas estáticas. No se afirma su aprobación. Quedan fuera del alcance tienda, forja, grimorio, HUD, mapa, fases móviles y ART.UI.08.4. No se despliega hasta recibir aprobación explícita.
