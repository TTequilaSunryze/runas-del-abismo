# UI.01 · Biblioteca para recompensas de hechizos

El piloto se aplica al modal de selección de hechizos y mejoras que aparece tras un combate. Usa las ofertas que genera la expedición y las estadísticas que calcula `tuned`. El icono de cada hechizo se reutiliza del atlas del juego.

## Fuentes y producción

Los nueve archivos de este directorio son proyectos Pixelorama PXO v8 de un fotograma y tres capas editables: Base, Relieve y Detalle. La geometría y la textura se dibujaron en una cuadrícula de píxeles mediante un script y se empaquetaron con sus capas RGBA. Pixelorama 1.2.4 para Windows abrió cada fuente desde la CLI y exportó los nueve PNG RGBA a `public/ui/recompensas-hechizos/`. También exportó por separado las tres capas del marco. La CLI mostró mensajes de Godot sobre shaders y señales duplicadas durante el arranque, con exportaciones correctas.

| Piezas | Tamaño nativo | Uso |
| --- | --- | --- |
| `marco` | 33 × 33 | Marco de nueve cortes a 11 px, esquinas de 22 px en interfaz |
| `piedra` | 48 × 32 | Textura de mampostería repetida a 96 × 64 px |
| `boton-*` | 21 × 13 | Normal, hover, pulsado y deshabilitado. Corte a 6 px |
| `separador` | 21 × 5 | Centro ornamental a 42 × 10 px |
| `badge-pa`, `badge-alcance` | 12 × 12 | Pictogramas a 24 × 24 px junto al valor dinámico |

Los iconos del Arquero se muestran a 96 × 96 px desde sus originales de 48 × 48. Los marcos conservan el tamaño de las esquinas cuando cambia el ancho de la carta. Los textos se componen en HTML. El oro apagado identifica los hechizos nuevos y el verde claro distingue la mejora y su resultado.

Para editar, abre el PXO en Pixelorama y conserva el tamaño nativo. Guarda el proyecto con la opción de incluir la imagen combinada para poder exportar en modo headless. Exporta al archivo PNG del mismo nombre en la ruta de producción. Ejemplo desde la raíz con Pixelorama en PATH:

```powershell
Pixelorama.exe --headless --quit -- --export -o "$PWD/public/ui/recompensas-hechizos/marco.png" "$PWD/docs/arte/UI.01/marco.pxo"
```

[Documentación de la CLI de Pixelorama](https://pixelorama.org/user_manual/cli/)

## Revisión visual

| Resolución | Antes | Piloto |
| --- | --- | --- |
| 1280 × 720 | [Captura](capturas/antes-1280.png) | [Captura](capturas/despues-1280.png) |
| 1920 × 1080 | [Captura](capturas/antes-1920.png) | [Captura](capturas/despues-1920.png) |

Las capturas son de Chromium con la pantalla de mapa y el modal reales. Se montó un estado de revisión postcombate y se llamó a `newRun` con semilla 4 y un Arquero inicial, seguido de `skillOffer(run, héroe, 3)`. El generador devolvió Horizonte partido, Flecha de anclaje y Tóxico para Flecha perforante. Se usó el mismo estado para ambas versiones. La comprobación de selección mediante ratón y teclado invocó `metaAction` en la sesión de revisión local.
