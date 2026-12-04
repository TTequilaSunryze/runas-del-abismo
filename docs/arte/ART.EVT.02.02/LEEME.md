# ART.EVT.02.02 · Catálogo gráfico de Catacumbas

Dirección artística: incorporación de los originales proporcionados por el usuario el 4/12/2026, sin crear ilustraciones ni animaciones nuevas. El catálogo es exclusivamente gráfico; sólo EVC.001 continúa activo en el catálogo narrativo.

## Identificación y tratamiento

- [Correspondencias completas](inventario.md): original, ID oficial, título, ruta y motivo observado. Se inspeccionaron los 55 originales visualmente antes de asociarlos; las claves de procedencia conservan el nombre y la huella SHA-256, no dependen de la ordenación.
- [Manifiesto central](manifiesto.json): 50 acontecimientos, cinco continuaciones, 54 fondos estáticos y el máster animado de EVC.001. El registro del renderer utiliza exactamente este manifiesto y la configuración animada preexistente.
- 55 JPG de 1376×768; copias estáticas recortadas únicamente 8 px en cada extremo horizontal y 1/2 px vertical (1360×765, 16:9), luego 640×360 por vecino más cercano. PNG RGB sin pérdida tras el muestreo; ningún cambio de color, composición ni elemento narrativo. No se convierte ni sustituye la fuente animada.
- Originales intactos: 46.344.915 bytes; total de fondos finales 24.202.694 bytes, reducción del 47,8 %. El total compara fondos, no las láminas de animación existentes de EVC.001. No se cargan los fondos en bloque ni se precargan al iniciar expedición.
- [Preparación reproducible](preparar.ps1), requiere carpeta original proporcionada; conserva los JPG y genera sólo copias de juego y manifiesto.

## Galería

[Galería publicada](https://ttequilasunryze.github.io/runas-del-abismo/art-evt-02-02.html). Navegación anterior/siguiente, selector de ID y filtros, indicador de modalidad y escena encadenada, pantalla completa, arte sin texto y control ocultable (H para recuperarlo). El texto de prueba y sus decisiones no pertenecen a la expedición y no aplican consecuencias.

El renderer estático dibuja una vez, sin programar rAF ni listeners de animación; cada cambio libera la escena activa, descarta una carga que haya quedado obsoleta y delega la caché HTTP al navegador. No introduce una caché de imágenes decodificadas global. La interfaz maestra comparte estructura, tipografías, opciones y hoja de estilos; conserva la animación existente y la corrección concurrente de caída de los chorros de EVC.001 de `e9fed99`.

## Validación

- Verificación Chromium real de los 55 IDs y sus imágenes en 1280×720 y 1920×1080 (110 renderizados), geometría 16:9, resolución nativa 640×360, sin desplazamiento, opciones visibles, filtros por rareza (32/17/6), clic directo y modo sin interfaz. El verificador reproducible está en [verificar-galeria.mjs](verificar-galeria.mjs).
- [Prueba de recursos y ciclo de vida](../../../tests/eventScene.test.ts).
- Cinco archivos de pruebas enfocados: 31/33 superadas. Los fallos de `events2.test.ts` y `specialEvents.test.ts` son antecedentes reproducidos y documentados en [VS.MAP.02.02](../../VS_MAP_02_02.md), no se modifican sus aserciones.
- Build de TypeScript y Vite correcto; advertencia habitual del paquete principal.
- Evidencia representativa: [fuente 1280](../../evidencia/ART_EVT_02_02/EVC.001-1280.png), [funeral 1280](../../evidencia/ART_EVT_02_02/EVR.010-1280.png), [cámara 1920](../../evidencia/ART_EVT_02_02/EVL.003.B-1920.png) y [arte sin interfaz 1920](../../evidencia/ART_EVT_02_02/arte-1920.png).

## Alcance de cambios

`public/eventos/catacumbas` (54 PNG), `src/render/eventScene.ts` (ciclo de vida estático), `src/render/eventScenes.ts` (registro), `src/ui/narrativePresentation.ts`, `src/ui/narrativeEvent.ts/css` (presentación compartida), `src/gallery/eventCatalog.ts/css` y `art-evt-02-02.html` (galería), `vite.config.ts`, pruebas focalizadas y documentación/evidencias. No se altera el generador, el catálogo jugable, la economía, el estado, el multijugador, las recompensas ni los PXO.

No se inicia VS.MAP.02.04.
