# ART.EVT.01.2 — Elección directa sin confirmación

Base: VS.MAP.02.03 + ART.EVT.01 (`22a6754`). En la base publicada todavía existían una elección provisional, el botón de confirmación y un panel rectangular. Esta fase aplica al componente maestro la distribución sin recuadro de ART.EVT.01.1 según el boceto entregado por dirección, no una modificación de la ilustración.

## Comportamiento

La opción habilitada envía directamente `event2 / choose` con ID de instancia y opción. Se comprueba de nuevo que corresponde al acontecimiento activo, que está disponible y que el anfitrión está conectado. Antes del envío se bloquean todas las decisiones en el cliente. No existe ningún control de confirmación intermedio.

| Estado | Presentación y comportamiento |
|---|---|
| presenting | Título, narrativa, estado personal y opciones; sin datos mecánicos ni motivos de bloqueo. |
| submitting | Opciones deshabilitadas inmediatamente; texto discreto de espera. No se aplica nada en el cliente. |
| resolved | Continuación y consecuencias reales del recibo autoritativo; las opciones desaparecen y únicamente se ofrece Continuar. |
| completed | El héroe ya leyó el resultado y espera al resto, o se abandona la sala cuando todos han continuado. |

Si en seis segundos no llega respuesta, se solicita sincronización y se habilita exclusivamente la misma elección para reenvío. No se vuelve a permitir elegir otra mientras el resultado de la primera es incierto. Una sincronización con recibo elimina el bloqueo de envío y muestra el resultado persistido sin aplicar efectos. Al cambiar de instancia se cancela la espera anterior. El motor anfitrión y sus identificadores de instancia/recibo, validaciones y persistencia de VS.MAP.02.03 no cambian.

Se bloquea la repetición de teclas Enter/Espacio y el segundo clic de un clic doble sobre Continuar, evitando que el cambio de posición del control salte accidentalmente la lectura del desenlace. El foco tras la resolución pasa al título, no al botón Continuar. Las reglas colectivas existentes no se modifican; sus botones Event2 ya registran participación directamente.

## Arte

- Título pixel art Pixelify. Narrativa Lora Regular (400), opciones Lora Medium (500), HUD discreto.
- Columna derecha transparente, sin recuadro, marco, panel opaco ni apariencia de botones web. Indicador lateral pequeño y resaltado dorado tenue, foco de teclado visible y transición sólo de color.
- Lora está alojada localmente, sin dependencia de una petición de fuentes externa en juego. Se incluyen las fuentes WOFF2 latinas de Google Fonts Lora v37 para 400; se reutilizan las fuentes 500 y licencia OFL integradas en paralelo en `1c4d745`. Se mantienen los roles centrales y el HUD/avisos/consecuencias en Inter; ART.EVT.01.2 es la excepción específica para introducción, continuación, decisiones y Continuar, documentada en ART.001.T1.
- Fondo de 640×360 y todos los niveles de animación originales intactos; se reutiliza el canvas de la escena. No se tocaron los PNG, PXO ni el manifiesto.

## Validación real

Prueba local en navegador con el motor, Session y la interfaz real del juego:

- Un clic en Beber: 36/60 → 45/60, +9 vida; sin selección intermedia ni repetición.
- Activación de Extraer minerales mediante Enter y clic de ratón: +2 escofinas; Enter repetido no cambia el recibo ni salta el resultado.
- Abandonar mediante clic único y doble clic: sin cambios; el resultado permanece hasta Continuar.
- Recarga mediante el menú de continuación real del juego: se reconstruyó el recibo de una elección ya guardada, sin volver a ofrecer las opciones.
- Transporte local de prueba host/cliente con pérdida del primer mensaje de decisión: una solicitud inicial, estado submitting y todas las opciones bloqueadas; al vencer la espera sólo la elección original volvió a habilitarse. El reenvío produjo un único +2.
- Transporte local de prueba con desconexión después de enviar y antes de recibir: doble clic resultó en un solo envío; al reconectar se recibió el recibo ya aplicado, +2 escofinas, sin nuevo envío.
- Cinco opciones de prueba (dos etiquetas adicionales únicamente en el escenario temporal), una deshabilitada sin tooltip ni motivo; comprobado sin recorte y sin barras de desplazamiento a 1280×720 y 1920×1080.
- Fuente Lora cargada localmente y pesos comprobados; transparencia del área narrativa comprobada. Se mantuvo el mismo canvas nativo de 640×360 antes y después del recibo y se retiró al regresar al mapa.

Las capturas de entrada, desenlaces y cinco opciones se repitieron después de integrar `1c4d745`. Las tres capturas de envío/reintento/reconexión registran la comprobación funcional anterior a esa integración; sólo difiere la tipografía funcional del HUD y aviso, no el protocolo.

| Estado | Evidencia |
|---|---|
| Entrada sin confirmación | [1280×720](evidencia/ART_EVT_01_2/entrada-1280.jpg), [1920×1080](evidencia/ART_EVT_01_2/entrada-1920.jpg) |
| Consecuencias | [Beber](evidencia/ART_EVT_01_2/beber-1280.jpg), [Minerales](evidencia/ART_EVT_01_2/minerales-1920.jpg), [Abandonar](evidencia/ART_EVT_01_2/abandonar-1280.jpg) |
| Envío/reintento | [Enviando](evidencia/ART_EVT_01_2/enviando-1280.jpg), [Reintento](evidencia/ART_EVT_01_2/reintento-1280.jpg), [Reconexión](evidencia/ART_EVT_01_2/reconexion-1280.jpg) |
| Cinco opciones (sólo prueba) | [1280×720](evidencia/ART_EVT_01_2/cinco-1280.jpg), [1920×1080 y foco](evidencia/ART_EVT_01_2/cinco-1920.jpg) |

## Pruebas y alcance

- 3 pruebas nuevas de bloqueo de envío, reintento y reconciliación. Se mantienen las 15 pruebas específicas de narrativa, escena y cooperativo de VS.MAP.02.03. No había pruebas automatizadas de interfaz que dependieran del botón anterior.
- Batería focalizada ampliada de 21 archivos: 391/401 superadas, repetida tras integrar `1c4d745`. Los mismos diez fallos históricos documentados en [VS.MAP.02.03](VS_MAP_02_03_ART_EVT_01.md), sin nuevas regresiones en la muestra.
- Compilación TypeScript y Vite correcta. Advertencia habitual de tamaño de paquete.
- Archivos: `src/ui/narrativeEvent.ts`, `src/ui/narrativeEvent.css`, `src/ui/narrativeSubmission.ts`, `src/ui/app.ts`, `tests/narrativeSubmission.test.ts`, fuentes locales y evidencias.
- No se modifican los efectos de las tres decisiones, catálogo, salas, expedición, recompensas, economía, transportes ni reglas de voto. El cooperativo se verificó con Session y transporte de prueba local, no una sala de producción de Supabase.

No se continúa a ninguna otra fase. Se entrega para revisión visual del director.
