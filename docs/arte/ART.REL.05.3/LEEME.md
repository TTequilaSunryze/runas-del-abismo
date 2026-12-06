# ART.REL.05.3 · ART.REL.05.4 · ART.REL.05.5 — Cámara ornamental de recompensas

**Dirección artística:** A01–A12 de ART.REL.05.2 aprobados y suministrados en `Interfaz Reliquias`; autorización de adaptación, integración y publicación el 06/12/2026. La puesta en producción se somete a la revisión artística final del director. No se inicia la adaptación de runas ni se toca el balance.

**Extensión posterior:** [ART.RUN.01](../ART.RUN.01/LEEME.md) incorpora A13 al manifiesto compartido y reutiliza la cámara ornamental para runas, sin modificar la cámara de reliquias ni sus recursos A01–A12. Esta memoria conserva los resultados históricos de ART.REL.05.

## 1. Auditoría y recursos

El punto de partida es la cámara de ART.UI.08.5 y ART.REL.02.3, compartida por distintas recompensas, con `rewardStage`, `masterCard` y `mountRewardChamber`. Las 112 ilustraciones personales ya verificadas se mantienen byte por byte y se leen desde `RELIC_CATALOG`. La escena de La Fuente olvidada (ART.EVT.01.2/02.01) sirve de referencia de composición cinematográfica sin panel opaco y uso de Lora. Se conserva la semántica y jerarquía de rareza de los marcos aprobados ART.UI.02.1, sin confundir su acabado pixel con la nueva excepción ornamental de alta resolución.

El archivo de boceto completo no estaba entre los doce JPG suministrados; la conversación de aprobación «Reliquias Rework» confirma los doce y las instrucciones de composición, pero no ofrece el bitmap completo del boceto en su vista accesible. La comparación artística directa se hace con los doce originales y los criterios escritos aprobados, y la comparación antes/después con capturas reales de los mismos IDs. No se inventa una imagen de referencia ni se presenta un montaje como prueba runtime.

| ID | Función | Máster PNG | Runtime |
| --- | --- | --- | --- |
| A01 | Marco común | 768×1056 | 640×880 PNG |
| A02 | Marco raro | 768×1056 | 640×880 PNG |
| A03 | Marco legendario | 768×1056 | 640×880 PNG |
| A04 | Resplandor de selección | 768×1056 | 640×880 PNG |
| A05 | Textura interior | 896×1200 | 896×1200 WebP |
| A06 | Círculo común | 896×896 | 512×512 PNG |
| A07 | Círculo raro | 896×896 | 512×512 PNG |
| A08 | Círculo legendario | 896×896 | 512×512 PNG |
| A09 | Separador | 2828×252 | 1024×91 PNG |
| A10 | Encabezado | 2036×499 | 1024×251 PNG |
| A11 | Fondo | 1376×768 | 1376×768 WebP |
| A12 | Placa ornamental (reserva) | 2030×476 | 1024×240 PNG |

[Manifiesto técnico](manifiesto.json): nombre original, hash SHA-256, límites de recorte, dimensiones de origen/máster/runtime, transparencia, función y consumidor, editable y exportación. Los 12 originales JPEG se preservan en `originales/`, sin modificaciones; los 12 maestros PXO y PNG en `maestros/`. El conjunto de ejecución compartido está en `public/ui/rewards-ornamental/`: 3.290.593 bytes, incluida A12 (no se descarga al seleccionar una reliquia). La textura y el fondo opacos conservan su relación de aspecto y se codifican WebP de calidad 92; los ornamentos tienen PNG RGBA. No se reducen a pixel art.

### Adaptación y control de calidad

Los JPEG no contenían transparencia. Se estimó el fondo oscuro de las esquinas/filas y se hizo un desmatizado selectivo que conserva el material metálico vecino a los trazos, sombras y bordes, sin rellenar los huecos interiores de marcos/círculos. Se recorta por silueta, con margen, se normaliza proporcionalmente y se separa A05 del marco. A04 conserva la señal luminosa mediante desmatizado y alpha parcial; se compone con `screen` en la interfaz para no oscurecer lo que queda debajo. A12 conserva su placa sólida interior y queda reservada como posible rótulo de sección. Los cuatro marcos/resplandor y tres círculos comparten lienzo. Los ligeros desplazamientos horizontales residuales de los emblemas originales se compensan en su capa decorativa (2,8% los marcos; 1% y escala horizontal 1,025 A04). La geometría de lectura y del área interactiva no se transforma.

Se revisó la [comparativa de transparencia sobre dos fondos](adaptacion-comparativa.png), incluyendo bordes y huecos. Los doce ORA de intercambio se abrieron en **Pixelorama v1.2.4-stable** y se guardaron como PXO auténticos, con las capas `Original adaptado` y `Retoque`. Cada uno se reabrió/exportó con el propio programa: misma resolución, un fotograma editable, capa RGBA original exacta, alpha y píxeles opacos exactos, diferencia de compositor de hasta un nivel RGB en algunos píxeles semitransparentes. Los PNG maestros son esas exportaciones. Las optimizaciones runtime transparentes utilizan muestreo premultiplicado de alta resolución para no contaminar los bordes; los 112 iconos de reliquias mantienen `image-rendering: pixelated` y escalas enteras. No se ha dibujado un motivo nuevo ni simulado un PXO.

Autorrevisión: los A01–03 conservan la silueta, bisel, emblemas y separación de metal de origen; A04 conserva sus brillos champagne sin tintar el material inferior; A05 es una superficie oscura subordinada; A06–08 conservan las inscripciones y lectura circular, con A08 al 57% de opacidad y los otros al 73%; A09/10 mantienen detalles en el centro y extremos sin tipografía incrustada; A11 conserva la arquitectura bilateral y la profundidad central; A12 conserva su relieve y queda en reserva. La calidad del píxel se aplica únicamente a los iconos, por la excepción expresa de dirección artística en ART.001. La aceptación artística definitiva corresponde al director.

## 2. Componentes e integración

`masterCard` expone un perfil `presentation:'ornamental'` con las mismas propiedades de identidad, descripción, condiciones, detalle, categoría y estado; el perfil `ornamentalRewardCard` compone las capas independientes y la acción del consumidor. `rewardStage` puede optar por el mismo perfil cinematográfico. No se duplican datos, catálogos ni reglas. El único consumidor productivo nuevo es la oferta personal de reliquias (`rewardChamber.ts`). Las otras recompensas, las reliquias colectivas históricas, el inventario, tooltips y la barra superior mantienen su implementación. El encabezado reutiliza los roles locales Lora 400/500; la excepción ornamental está registrada en ART.001.

- Fondo A11 a pantalla completa con `cover` proporcional, sin la ventana opaca, encabezado A10, título, procedencia efectiva (inicio, élite, jefe, acontecimiento, tesoro), instrucción y estado de grupo. El fondo no depende del número de cartas.
- Las cartas reciben su rareza y los datos reales del catálogo; el círculo, textura y marco se seleccionan por rareza. La rareza es textual, cromática y ornamental. No se utiliza A12 por ahora; desaparecen `Universal`, franjas negras y los botones Obtener/Consultar. El efecto íntegro y las condiciones se leen en la carta antes de seleccionarla. El área de texto puede recibir foco y scroll local si una futura familia excepcional supera el espacio reservado.
- A 1280×720 la retícula es 388×534 y el icono 192×192 (3×64); a 1920×1080 es 502×690 e icono 256×256 (4×64). Títulos de dos líneas y descripciones/condiciones tienen regiones fijas. El tamaño no cambia por contenido, rareza, foco o selección. Con una/dos/tres opciones la fila queda centrada; fuentes explícitas superiores recurren a una tira de desplazamiento local, no global.
- Toda carta es un botón nativo transparente sobre la composición, con nombre accesible y efecto enlazado, foco visible y teclado. El brillo A04 aparece parcialmente en hover/foco y sube en confirmación. La elevación es óptica (sombra y luminosidad), sin transformar la caja de la carta conforme a CARD.001. Las alternativas se atenúan y muestran un estado textual, bloqueadas efectivamente, sin cambiar dimensiones. Aparición y fade son finitos; `prefers-reduced-motion` omite el intervalo de confirmación y las transiciones.
- La elección usa la misma acción `Session.act({a:'relic',op:'take',key,id})` y sonido existente. Un bloqueo visual transitorio por sesión/clave impide dos confirmaciones simultáneas; la clave de oferta sigue siendo validada por el motor. Un redibujado cooperativo conserva el bloqueo y no cancela una elección válida por sí mismo; si la oferta deja de ser la misma, no se envía la selección antigua. Tras una respuesta no recibida se puede reintentar la misma clave, sin duplicar la concesión. `Renovar oferta` mantiene el control y la acción anterior.

No se han alterado estadísticas, rarezas, efectos, adquisición, probabilidades, progreso, mecánicas, almacenamiento, héroes, hechizos, runas, acontecimientos o mapa. No se ha regenerado ni modificado ningún icono de las 112 reliquias.

## 3. Validación y evidencia

Las capturas son de Chromium ejecutando el juego, no HTML estático ni montajes. Una fixture desechable carga ofertas de IDs existentes y los actos se ejecutan por la lógica de Session. Las tres rarezas, combinadas, una recompensa de jefe, dos opciones, títulos y descripciones extremos, foco, hover, selección, alternativa bloqueada, adquisición y tooltip se capturan a 1280×720 y 1920×1080. Los 112 IDs se renderizan en ambas resoluciones: 224 cartas de catálogo, más estados y variantes; las mediciones registran regiones relativas, tamaños, desbordamiento de título y texto y dimensiones de la ventana. En el recorrido final no hay texto recortado ni errores de página o recursos ornamentales ausentes. Se prueba el clic inmediato de una segunda opción para confirmar el bloqueo, la renovación real de R39, y la adquisición con movimiento reducido.

El cooperativo local usa dos pestañas reales; un invitado elige R08 y el anfitrión C02 por teclado. Se verifica la copia local del anfitrión con ambos propietarios tras la ventana de guardado diferido, su recarga, anuncio de presencia y recuperación por sincronización. No se interviene sobre datos de usuarios ni sobre Supabase remoto.

Evidencias:

- [Capturas reales y mediciones](../../evidencia/ART.REL.05/).
- Comparativas documentales de dos capturas reales, mismos tres IDs: [1280×720](../../evidencia/ART.REL.05/comparativa-antes-despues-1280.jpg), [1920×1080](../../evidencia/ART.REL.05/comparativa-antes-despues-1920.jpg). Los montajes comparativos no sustituyen los PNG runtime independientes.
- [Mediciones geométricas y de carga](../../evidencia/ART.REL.05/mediciones.json): 50 grupos y 145 cartas medidas por resolución, incluyendo las 112 del catálogo. Las 11 piezas efectivamente usadas se cargaron sin errores; máximos individuales de Resource Timing local de 11 ms (1280) y 9 ms (1920). No se declara un FPS de hardware universal a partir de Chromium headless; las animaciones no son permanentes y la biblioteca carga sólo los recursos que usa.

### Suite general y regresiones

Se ejecuta la suite completa solicitada, incluidos los tests de reliquias, recompensas, cooperativo y persistencia. Resultado de **1063 pruebas: 1014 correctas, 47 fallidas y 2 omitidas**; `iso.test.ts` además falla al cargar por `addEventListener` inexistente. Los 137 tests de reliquias pasan. Se repite la suite sobre una copia aislada de código y pruebas de `26072be` (base anterior a esta intervención), con las mismas dependencias y recursos de referencia: idéntico resultado, exactamente las mismas 47 pruebas fallidas y el mismo fallo de carga, cero diferencias. Se conservan sin intervenir las incidencias de acontecimientos, archivos, mapas, contratos, balance y otras fases. Véase [lista y comparación por nombre exacto de prueba](pruebas-comparadas.json). `npm run build` correcto, con aviso de tamaño de chunks preexistente. No se modifica la suite para esconder fallos.

## 4. Reproducción y límites

`tools/arte/preparar-recompensas-ornamentales.py <carpeta JPG>` hace la adaptación técnica y ORA; guardar los doce por separado en Pixelorama en `intercambio/`; `verificar-recompensas-ornamentales.py` reabre, exporta y optimiza. Las rutas alternativas de la aplicación se configuran mediante `PIXELORAMA_EXE`. Los archivos temporales de intercambio se ignoran, no se duplican en Git. `tools/arte/captura-art-rel-05.cjs` ejecuta la prueba real con Playwright y Vite en puerto 5194; `comparar-reliquias-ornamentales.py` crea las comparativas documentales de capturas.

Se preserva el idioma y la tipografía aprobada. A12 no se incorpora en la tarjeta, las runas no cambian de presentación, el boceto completo separado queda como referencia pendiente de adjuntar para cotejo literal, y no se modifica el balance suspendido. La publicación está autorizada; la aceptación de la composición implementada es posterior a la revisión visual del director.
