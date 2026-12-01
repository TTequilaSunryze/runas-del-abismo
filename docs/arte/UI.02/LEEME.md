# UI.02 · Estilo pixel art compartido

Los paneles, menús, submenús, cartas y controles comparten los marcos, la piedra y los estados de botón de [UI.01](../UI.01/LEEME.md). El combate conserva su HUD de arte propio.

Las evoluciones de escritorio se muestran en una fila con botones alineados. En pantallas estrechas pasan a una columna para mantener la lectura. Los tres emblemas del Arquero se dibujaron en una cuadrícula de 48 × 48 y se muestran a 96 × 96. Los PXO de tres capas de este directorio se abrieron en Pixelorama 1.2.4 y se exportaron a `public/ui/evoluciones/` como PNG RGBA. Las demás evoluciones reutilizan iconos de sus mecánicas, identificados por el id de la evolución.

## Capturas

- Sala de recompensas del Arquero en [1280 × 720](capturas/evoluciones-1280.png), [1920 × 1080](capturas/evoluciones-1920.png) y [390 × 844](capturas/evoluciones-390.png).
- [Menú principal](capturas/menu-1280.png), [Ajustes](capturas/ajustes-1280.png), [Tienda](capturas/tienda-1280.png) y [oferta inicial de runas](capturas/runas-1280.png).

La sala, la tienda y la oferta inicial se verificaron en Chromium con las pantallas del juego y estados locales de revisión. La oferta de evoluciones se generó con `offerEvolution` y la selección por teclado se aplicó mediante `metaAction`. La navegación de portada a Ajustes se verificó desde el arranque normal.
