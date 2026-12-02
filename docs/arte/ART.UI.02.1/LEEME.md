# ART.UI.02.1 · Refinamiento artístico

Propuesta para aprobación visual. La biblioteca queda en `public/ui/art-ui-02-1/` y las pantallas del juego siguen cargando sus recursos actuales.

## Evidencia

| Biblioteca | Comparativa | Galería nueva |
| --- | --- | --- |
| A · Estructuras | [Antes y después](../../evidencia/ART.UI.02.1/comparativa-galeria-a.png) | [12 piezas](../../evidencia/ART.UI.02.1/galeria-a.png) |
| B · Interacción | [Antes y después](../../evidencia/ART.UI.02.1/comparativa-galeria-b.png) | [25 botones y 6 símbolos](../../evidencia/ART.UI.02.1/galeria-b.png) |
| C · Cartas | [Antes y después](../../evidencia/ART.UI.02.1/comparativa-galeria-c.png) | [11 piezas](../../evidencia/ART.UI.02.1/galeria-c.png) |
| Cartas ensambladas | [Antes y después](../../evidencia/ART.UI.02.1/comparativa-montaje-cartas.png) | [Rarezas y formatos](../../evidencia/ART.UI.02.1/montaje-cartas.png) |

| Composición | 1280 × 720 | 1920 × 1080 |
| --- | --- | --- |
| Menú | [Nuevo](../../evidencia/ART.UI.02.1/menu-1280.png) · [Comparativa](../../evidencia/ART.UI.02.1/comparativa-menu-1280.png) | [Nuevo](../../evidencia/ART.UI.02.1/menu-1920.png) · [Comparativa](../../evidencia/ART.UI.02.1/comparativa-menu-1920.png) |
| Menú con partida | [Nuevo](../../evidencia/ART.UI.02.1/menu-partida-1280.png) | [Nuevo](../../evidencia/ART.UI.02.1/menu-partida-1920.png) |
| Runas | [Nuevo](../../evidencia/ART.UI.02.1/tienda-1280.png) · [Comparativa](../../evidencia/ART.UI.02.1/comparativa-tienda-1280.png) | [Nuevo](../../evidencia/ART.UI.02.1/tienda-1920.png) · [Comparativa](../../evidencia/ART.UI.02.1/comparativa-tienda-1920.png) |
| Provisiones | [Nuevo](../../evidencia/ART.UI.02.1/tienda-provisiones-1280.png) | [Nuevo](../../evidencia/ART.UI.02.1/tienda-provisiones-1920.png) |
| Servicios | [Nuevo](../../evidencia/ART.UI.02.1/tienda-servicios-1280.png) | [Nuevo](../../evidencia/ART.UI.02.1/tienda-servicios-1920.png) |

Las comparativas usan como punto de partida los montajes de ART.UI.02. Los nuevos son composiciones estáticas con una retícula interna de 640 × 360 o 960 × 540, exportada a ×2 por vecino más cercano. La comprobación de foco, navegación por teclado y acciones del rediseño corresponde a la integración tras la aprobación.

El menú muestra los controles de la portada actual, incluidos perfil y volumen. La variante con partida se obtuvo con una sesión desechable del navegador. La tienda usa el inventario generado por `openMerchant` para un arquero con semilla 4 y 200 de oro asignados al héroe de la muestra. Los textos, precios, existencias y estados de compra salen de `merchantWindow`. Las tres categorías conservan el contenido que presenta el juego. El sello de vendido del montaje de cartas es una muestra de biblioteca.

## Material y montaje

- Los botones conservan el corte nativo de seis píxeles de las familias extensibles. Los biseles y grabados en los remates dan volumen. El borde inferior iluminado y los testigos laterales identifican la selección, incluso en la pestaña activa.
- Los marcos conservan el corte de la versión anterior. La carta común usa un remate cuadrado sobrio, la rara un escalón recortado y la legendaria engastes facetados. La obsidiana reduce el contraste de las vetas y se repite sin juntas de ladrillo.
- Se conservan marcos de retrato, separadores, flechas, casillas, pergamino, sellos y la biblioteca de ilustraciones existente. El pedestal acompaña al arte original de cada runa. El lettering del lote G se dibujó píxel a píxel como recurso independiente y transparente.
- Pixelify Sans se incluye localmente con pesos 600 y 700 para textos y controles. Las muestras incluyen acentos, eñe, signos y cifras. La distribución acompaña el archivo de licencia SIL Open Font License 1.1. [Fuente original](https://github.com/google/fonts/tree/main/ofl/pixelifysans)

## Fuentes y comprobación

La ampliación [ART.UI.06.1 · Iconografía del mapa](../ART.UI.06.1/LEEME.md) incorpora trece símbolos reutilizables con sus proyectos PXO y PNG de producción.

El [manifiesto](manifiesto.json) registra 55 piezas con PNG, PXO, dimensiones, cortes, estados, procedencia y recetas de montaje. Se adaptaron 36 fuentes de la biblioteca anterior y se crearon dos para el logotipo y el pedestal. Los otros 17 recursos se reutilizan por referencia. Las adaptaciones conservan la estructura editable de Pixelorama v8 y las capas Material, Relieve y Detalle. Los PNG se exportaron con Pixelorama 1.2.4 y se cotejaron píxel a píxel con el fotograma compuesto de los PXO.

Desde la raíz, con Python y Pillow disponibles, se puede reexportar y comprobar la biblioteca con Pixelorama 1.2.4. Las reexportaciones van a un directorio temporal.

```powershell
python docs/arte/ART.UI.02.1/verificar.py --pixelorama "C:/ruta/Pixelorama.exe"
```

Sin el argumento `--pixelorama`, el verificador comprueba la concordancia entre el fotograma almacenado y los PNG versionados, las dimensiones y la presencia de las capas.
