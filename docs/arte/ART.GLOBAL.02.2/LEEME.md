# ART.GLOBAL.02.2 — Corrección definitiva de la presentación de reliquias en el mapa

**Estado: implementado, validado y publicado en `main`. Pendiente de la aprobación visual de Rodrigo.**

Decisión del director: retirar por completo los marcos ornamentales de las reliquias de la fila del mapa. El cambio se limita a la fila independiente bajo la banda (`#app > .relic-row`). No se han modificado:
- las mecánicas ni el catálogo de 112 reliquias;
- las cámaras de recompensas;
- la banda, los medallones, la cartela ni los escenarios;
- las demás pantallas: las reliquias en combate, en los acontecimientos y en la cámara de recompensas siguen igual.

Los recursos A06, A07 y A08 permanecen en la biblioteca (`public/ui/rewards-ornamental/`) y siguen en uso en las cámaras.

## Cambios

| Aspecto | Antes (`0e14ec9`, ART.GLOBAL.02.1) | Después |
| --- | --- | --- |
| Marco | Círculos A06/A07/A08 intensificados | **Ninguno** |
| Fondo | Disco oscuro radial de legibilidad | **Ninguno** (ni de icono ni de fila) |
| Icono | 32 px en celda de 48 / 64 px en celda de 80 | **48 × 48 px a 1280 × 720 y 64 × 64 px a 1920 × 1080**, sin suavizado (`image-rendering: pixelated`) |
| Separación | 4 px entre celdas | **8 px** entre iconos |
| Alineación | Izquierda | Izquierda, desde el inicio de la fila |
| Rareza | Color del marco permanente | En el panel de consulta B06 («Reliquia común / rara / legendaria») |
| Hover y foco | Cambio del disco y del anillo | Realce transitorio del propio icono (brillo y halo dorado). Sin borde ni recuadro permanente |

Se mantienen:
- la fila inmediatamente bajo la banda, que aprovecha todo el ancho;
- la ausencia de ranuras vacías y de paneles o bandejas;
- el desplazamiento horizontal con rueda y flechas cuando no caben;
- la ocultación completa sin reliquias;
- la reserva de espacio en la cámara del mapa;
- la consulta de nombre, rareza, descripción completa y contadores con cursor y teclado.

Para separar la silueta del escenario queda solo una sombra de 1 px pegada al icono, sin marco ni fondo.

## Archivos modificados

| Archivo | Cambio |
| --- | --- |
| `src/ui/ornamental.css` | Bloque «Fila independiente de reliquias»: sin marco, disco ni fondo; tamaño de 48 / 64 px; separación de 8 px; realce transitorio en hover y foco. La variable `--relic-cell` pasa a 48 / 64 px. |
| `tools/arte/validar-art-global-02-2.cjs` | Validación runtime de esta fase. Requiere `playwright-core` y Chromium instalados aparte. |
| `docs/arte/ART.GLOBAL.02.2/` | Este informe, capturas y mediciones. |

Ningún recurso gráfico se ha creado, modificado ni eliminado.

## Validación

Capturas reales en Chromium a 1280 × 720 y 1920 × 1080:
- **Individual:** 0, 1, 5, 15 y 30 reliquias, en mapa inicial y avanzado.
- **Cooperativo:** 2 jugadores con 5 reliquias y votos; 4 jugadores con 15 reliquias y votos; 2 jugadores con 30 reliquias y desconexión; 4 jugadores sin reliquias con anfitrión ausente.
- **Interacción:** tooltip con el cursor y con el teclado, 34 tabulaciones y movimiento reducido.
- **Pantallas compartidas:** cámara de recompensas, combate y ficha de grupo.

Material: [después](capturas/despues/), [comparativas a pantalla completa y detalles de la fila a escala 1:1](capturas/comparativas/) y mediciones ([después](capturas/mediciones-despues.json), [antes](capturas/mediciones-antes.json)).

| Comprobación (18 casos) | Resultado |
| --- | --- |
| Tamaño visual del icono | 48 × 48 px a 1280 × 720 y 64 × 64 px a 1920 × 1080 en todos los casos |
| Separación entre iconos | 8 px |
| Alineación | primer icono en el borde izquierdo de la fila (desplazamiento 0) |
| Marco, fondo, borde y pseudo-elemento | ninguno (`background: none`, `border: 0`, `::before: none`; fila sin fondo) |
| Escalado | `pixelated` |
| Reliquias visibles = obtenidas | 0 (fila oculta) / 1 / 5 / 15 / 30 |
| Desplazamiento horizontal | sólo con 30 reliquias (flechas visibles); con 15 o menos todas caben |
| Consulta con el cursor | nombre, «Reliquia común», efecto completo |
| Consulta con el teclado | panel visible al enfocar: nombre, rareza, efecto y condición («Cada combate») |
| Solapamientos (críticos e informativos) | 0 |
| Desbordamientos y textos recortados | 0 |
| Cámara de reliquias, combate y ficha de grupo | sin cambios respecto a 02.1 ([comparativa de la cámara](capturas/comparativas/pantalla-camara-reliquias-1280.jpg)) |

### Pruebas
- `npm run build`: limpio (sólo el aviso histórico de chunks mayores de 500 kB).
- Suite completa: 1.041 superadas, 47 fallidas y 2 omitidas. La lista de fallos es **idéntica** a la de ART.GLOBAL.02.1, ART.GLOBAL.02 y `97ca680`: fallos preexistentes y ajenos a la interfaz. **Ninguna regresión nueva.**

## Incidencias
- **Escala de 48 px.** Los iconos de reliquia miden 64 × 64. A 1280 × 720 se muestran a 48 × 48 (factor 0,75) sin suavizado, como se pidió. Al no ser un factor entero, el vecino más cercano omite una de cada cuatro filas y columnas de píxeles. Los iconos se reconocen bien en las capturas, pero no es la escala entera que ART.001 prefiere para el pixel art. A 1920 × 1080 la escala es 1:1. Queda para tu valoración visual.
- **Primer intento.** Al sustituir el bloque de estilos se perdió la regla final `orn-armed` (confirmación de abandono en la banda). Se detectó al comparar con el commit anterior y se restauró idéntica antes de validar.
- En las capturas, Inter y Pixelify Sans (Google Fonts) aparecen sustituidas porque el entorno de validación no tiene acceso a ese dominio.

## Commit y despliegue
- Commit de la fase: `2f9bf0e` en `main`, sobre `0e14ec9`. Se integró sin trabajo ajeno pendiente y sin ramas nuevas.
- Despliegue: ejecución `47683962777` de «Compilación y despliegue a GitHub Pages», con `build` (57 s) y `deploy` (9 s) correctos el 06/12/2026.
- La web publicada no es accesible desde el entorno de trabajo. La verificación es el resultado del flujo de despliegue.
- Pendiente: aprobación visual de Rodrigo.
