# ART.UI.08.5.C — Cámara de recompensas

**Estado:** propuesta aprobada expresamente por el director el 3 de diciembre de 2026 («si apruebo»), con autorización de integración. Véase [integración y regresión](ART_UI_08_5_INTEGRACION.md). El contenido siguiente describe la propuesta histórica aislada.

## Base y alcance

La propuesta reside en `feature/art-ui-08-5`, sobre `04be5c7` (ART.UI.CARD.001 y ART.UI.08.3.1), que contiene la base oficial `f328fbe`. El árbol original y el trabajo no confirmado de ART.UI.08.4 permanecen intactos. Las evoluciones de esta galería usan el maestro ya aprobado y las tres ilustraciones existentes del Arquero, no el nuevo adaptador 08.4 aún sin integrar.

Se reutilizan los maestros aprobados de las capturas `ART.UI.CARD.001/juego-hechizos-1280.png` y `juego-runas-1280.png`, así como los recursos de ART.UI.02.1 y los adaptadores `masterCard`, `spellMasterData` y `runeMasterCard`. No se crean, retocan ni exportan imágenes/PXO. Para el voto colectivo se usan los pictogramas existentes de sus estadísticas (corazón, espada y reloj), no nuevas ilustraciones de las reliquias. Su arte propio queda pendiente de una fase autorizada si se requiere.

## Componente

`src/ui/rewardStage.ts`/`.css` recibe el contexto, resumen, nodos de carta, mensaje y acciones proporcionados por el consumidor. No accede al motor, no genera ofertas ni muta guardados. La galería `art-ui-08-5.html` usa datos del catálogo, valores ilustrativos del informe y estados locales de prueba. No se conecta a `Session` ni se enlaza desde la aplicación.

El marco se mantiene al variar la cantidad o familia de cartas. Cabecera y pie están reservados; la zona principal centra los nodos sin estirarlos. A 1280×720 se ajusta el perfil compacto de hechizos y runas a 576 px de alto para conservar ambos controles externos. A 1920×1080 usa 690 px de alto en esas familias. Las cartas de evolución y reliquia mantienen 560 px. El ancho fijo es 384 px a 720p y 420 px a 1080p. Los recursos de hechizo y runa mantienen 144 y 256 px respectivamente. La consulta del maestro conserva el texto completo incluso si la descripción compacta se presenta abreviada.

## Evidencia

Capturas de ejecución Chromium de la galería aislada (no montajes ni ofertas otorgadas por el juego):

| Escenario | 1280×720 | 1920×1080 |
|---|---|---|
| Tres hechizos | [PNG](../evidencia/ART.UI.08.5.C/hechizos-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/hechizos-1920.png) |
| Un hechizo | [PNG](../evidencia/ART.UI.08.5.C/hechizo1-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/hechizo1-1920.png) |
| Dos hechizos | [PNG](../evidencia/ART.UI.08.5.C/hechizo2-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/hechizo2-1920.png) |
| Textos largos | [PNG](../evidencia/ART.UI.08.5.C/largos-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/largos-1920.png) |
| Consulta | [PNG](../evidencia/ART.UI.08.5.C/consulta-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/consulta-1920.png) |
| Runas y rarezas | [PNG](../evidencia/ART.UI.08.5.C/runas-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/runas-1920.png) |
| Evoluciones | [PNG](../evidencia/ART.UI.08.5.C/evoluciones-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/evoluciones-1920.png) |
| Reliquia personal histórica | [PNG](../evidencia/ART.UI.08.5.C/reliquia-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/reliquia-1920.png) |
| Voto colectivo | [PNG](../evidencia/ART.UI.08.5.C/voto-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/voto-1920.png) |
| Botín automático | [PNG](../evidencia/ART.UI.08.5.C/botin-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/botin-1920.png) |
| Espera cooperativa | [PNG](../evidencia/ART.UI.08.5.C/espera-1280.png) | [PNG](../evidencia/ART.UI.08.5.C/espera-1920.png) |

El verificador focalizado `tools/arte/captura-art-ui-08-5.cjs` comprueba decodificación de imágenes y fuentes, tamaños y rectángulos relativos iguales por familia, ausencia de scroll global, cartas dentro de su zona, acciones visibles, hover, selección por teclado, consulta, animación de rareza sin cambio de geometría, ausencia de errores de página y almacenamiento intacto. Los JSON de mediciones acompañan las capturas. No se ejecutó suite masiva.

## Revisión e integración futura

Para revisar localmente: `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5185 --strictPort`, abrir `http://127.0.0.1:5185/art-ui-08-5.html`.

La validación de composición a ambas resoluciones es favorable; a 720p el espacio obliga a la consulta ampliada en textos largos. La calidad del arte no se atribuye a esta fase: los maestros son originales reutilizados. La validación del flujo real, las sustituciones y el cooperativo requiere integración posterior y pruebas en sesiones desechables del juego. En esa etapa se debe reaplicar el contenedor a la versión confirmada de ART.UI.08.4 y ART.UI.CARD.001, preservar la autoridad del anfitrión y resolver por separado la incidencia del jefe final encontrada en 08.5.A.
