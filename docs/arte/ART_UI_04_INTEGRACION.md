# ART.UI.04 · Selección de expedición y héroes

Las dos modalidades de expedición usan cartas panorámicas con sus escenas originales. La selección de héroes conserva las ilustraciones a pantalla completa y reúne la ficha, los ocho retratos, la dificultad y la confirmación. La ficha muestra las estadísticas con iconos y etiquetas, el texto de la pasiva y los nombres de las habilidades. El detalle de habilidad se abre al señalarla o enfocarla con el teclado.

## Recursos

- **Reutilizados.** Tipografía Pixelify Sans local, familias de botones de ART.UI.03, marcos, cartas panorámicas, cartas de héroe y comunes, obsidiana y flecha de la biblioteca aprobada. Se mantienen los escenarios, las ilustraciones de héroe, los retratos y los iconos que carga el juego.
- **Adaptados en pantalla.** Montaje a dos columnas, ficha y panel de dificultad, y marco normal o seleccionado recortado sin relleno para que se vea el retrato. Los botones de dificultad usan los estados maestros y la ficha muestra el requisito de ascensión en texto. Se retiró el desenfoque de la selección y sus capas.
- **Nuevos.** El lote D queda vacío. Las composiciones usan los PNG existentes y sus fuentes editables de Pixelorama. [Manifiesto de integración](ART.UI.04/manifiesto.json) · [Biblioteca aprobada](ART.UI.02.1/manifiesto.json)

## Capturas reales de Chromium

| Estado | 1280 × 720 | 1920 × 1080 |
| --- | --- | --- |
| Expedición y reto del día | [PNG](../evidencia/ART.UI.04/expedicion-1280.png) | [PNG](../evidencia/ART.UI.04/expedicion-1920.png) |
| Héroe seleccionado y ascensión bloqueada | [PNG](../evidencia/ART.UI.04/heroes-bloqueo-1280.png) | [PNG](../evidencia/ART.UI.04/heroes-bloqueo-1920.png) |
| Héroe seleccionado y texto largo | [PNG](../evidencia/ART.UI.04/heroes-texto-largo-1280.png) | [PNG](../evidencia/ART.UI.04/heroes-texto-largo-1920.png) |
| Modificador activo | [PNG](../evidencia/ART.UI.04/modificadores-1280.png) | [PNG](../evidencia/ART.UI.04/modificadores-1920.png) |
| Reto del día con dificultad fija | [PNG](../evidencia/ART.UI.04/daily-1280.png) | [PNG](../evidencia/ART.UI.04/daily-1920.png) |
| Ascensión 10 y límite superior | [PNG](../evidencia/ART.UI.04/ascension-10-1280.png) | [PNG](../evidencia/ART.UI.04/ascension-10-1920.png) |

## Comprobaciones y límites

- Se recorrieron expedición normal y reto del día, selección por teclado de los ocho héroes, carga de sus retratos, foco de habilidad, selección de modificador y confirmación hacia el Asentamiento. Se probó la vuelta al menú desde el selector y se comprobó que las ocho fichas caben completas a ambas resoluciones.
- Se comprobó el bloqueo con un perfil limpio. Para recorrer el límite de ascensión se usó un perfil local desechable con ascensión 10 desbloqueada. Las ocho clases jugables están disponibles desde el inicio, por lo que la evidencia de bloqueo corresponde a la ascensión.
- Se comprobó la entrada al selector cooperativo en dos pestañas con el transporte local. La comprobación remota de Realtime queda pendiente.
- `npm run build` terminó correctamente con el aviso de tamaño de Vite. Las pruebas focalizadas registraron 17 aciertos de 19. Los dos fallos de `mods.test.ts` también se reprodujeron en `339e536`, anterior a la fase. Una comparación incluye identificadores `eventV` distintos y la otra espera unidades de un combate nulo.
