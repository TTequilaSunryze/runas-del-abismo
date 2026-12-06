# ART.GLOBAL.02.3 — Integración de los iconos ornamentales B11

**Estado: implementado, validado y publicado en `main`. Pendiente de la aprobación visual de Rodrigo.** ART.GLOBAL.03 no se inicia hasta entonces.

La lámina B11 (aprobada por el director) sustituye a los iconos pixel 64×64 de las seis funciones de navegación dentro de los componentes ornamentales.

No se han modificado:
- las cámaras de recompensas, la fila de reliquias, la banda (salvo el icono de sus medallones), la distribución del mapa, las mecánicas, los héroes ni los escenarios;
- el HUD de combate, que conserva sus controles pixel de ART.UI.07, porque no son componentes ornamentales;
- los iconos de hechizos, runas, reliquias y combate.

Los iconos pixel antiguos (`public/icons/mapa|ficha|salir|grimorio|grupo|mochila.png`) siguen en la biblioteca y en sus demás usos.

## 1. Original

| Archivo | Detalle |
| --- | --- |
| [`originales/B11-iconos-navegacion-original.jpg`](originales/B11-iconos-navegacion-original.jpg) | Copia byte a byte de la lámina entregada (1264 × 848 JPEG, 3 columnas × 2 filas). SHA-256 en el [manifiesto](manifiesto.json). |

| Id | Función | Recorte | Proporción |
| --- | --- | --- | --- |
| B11.01 | Mapa del acto | 378 × 357 | 1,06 |
| B11.02 | Ficha del héroe | 225 × 367 | 0,61 |
| B11.03 | Abandonar expedición | 349 × 365 | 0,96 |
| B11.04 | Grimorio (hechizos) | 283 × 344 | 0,82 |
| B11.05 | Grupo | 350 × 348 | 1,01 |
| B11.06 | Mochila (equipo) | 333 × 342 | 0,97 |

## 2. Preparación técnica

Script reproducible: `python3 -I tools/arte/preparar-art-global-02-3.py <lámina>`.

- **Fondo exterior.** El negro conectado con el borde se vuelve transparente, con borde suave y color despremultiplicado. Las zonas oscuras internas (visor del yelmo, vano de la puerta, cubierta del grimorio) no tocan el borde y **se conservan opacas**: se comprueba sobre fondo claro en la [galería](galeria/comparativa-b11.png).
- **Separación.** Por componentes conexos agrupados por celda de la lámina, sin cortes fijos que pudieran amputar remates (por ejemplo, el rollo del mapa sobrepasa su tercio).
- **Normalización.** Cada icono se coloca en un lienzo cuadrado con el 88 % del lado para su dimensión mayor (margen uniforme del 6 %), centrado y **con su proporción original**: nada se estira para llenar el cuadrado.
- **Maestros.** PNG RGBA a resolución original (`maestros/B11.0N-<nombre>.png`) y PXO v8 con capas `Original adaptado` y `Retoque`, con la misma estructura de Pixelorama v1.2.4 que ART.GLOBAL.02. Ida y vuelta de los seis PXO: diferencia 0.
- **Ejecución.** `public/ui/ornamental-global/icono-{mapa,ficha,abandonar,grimorio,grupo,mochila}.png`, 160 × 160 (2× el uso máximo), optimizados.
- No se redibuja, no se retinta, no se convierte a pixel art y no se añaden marcos, fondos ni medallones a los archivos.

## 3. Integración

| Control | Antes | Después |
| --- | --- | --- |
| Banda · Mapa del acto (M) | `icons/mapa.png` (pixel) en medallón | B11.01 en medallón B02. Sigue oculto en el mapa con escenario por ART.GLOBAL.02; visible en zonas 2–4 y en las demás pantallas. |
| Banda · Ficha del personaje (S) | `icons/ficha.png` | B11.02 |
| Banda · Abandonar la expedición | `icons/salir.png` | B11.03 |
| Carril lateral · Hechizos | `icons/grimorio.png` | B11.04 |
| Carril lateral · Grupo | `icons/grupo.png` | B11.05 |
| Carril lateral · Equipo y mochila (partidas con equipamiento) | `icons/mochila.png` | B11.06 |
| Pestañas de la ficha lateral (Equipo, Hechizos, Grupo) | iconos pixel en línea | B11 en línea, a 1,5 em (Runas ya usaba B07) |

- Se reutilizan los medallones B02 y sus estados (normal, hover, pulsado y deshabilitado, más el foco circular de 02.1).
- Los `data-act`, `aria-label`, `aria-pressed`, tooltips, atajos (M, S) y el orden de teclado no cambian.
- **Legibilidad sin alterar colores.** Los B11 son ilustraciones a color, así que no reciben el realce de brillo de los iconos de bronce B07. Llevan un filo de luz cálido alrededor de la silueta y una sombra, para separar el acero gris del yelmo, la puerta y el grupo del interior oscuro del medallón. Su tamaño interior es del 68 % del medallón: 30 px en la banda y 35 px en el carril a 1280 × 720; 40 y 45 px a 1920 × 1080. Al pasar el cursor o enfocar, el filo se intensifica.

## 4. Archivos modificados

| Archivo | Cambio |
| --- | --- |
| `src/ui/ornamental.ts` | `OrnamentalIcon` incluye los seis iconos B11; `data-orn-icon` en el icono; nuevo `ornamentalInlineIcon()` para pestañas. |
| `src/ui/panels.ts` | `sysButtons` (fuera de combate), `sideRail` y pestañas de `sidePanel` usan B11. Se retira el import de `gi` sin uso. |
| `src/ui/ornamental.css` | Tamaño, filo de contraste y hover/foco de los B11 en medallones; tamaño de los iconos en pestañas. |
| `public/ui/ornamental-global/icono-*.png` | **Nuevos.** 6 recursos de ejecución. |
| `tools/arte/preparar-art-global-02-3.py`, `tools/arte/validar-art-global-02-3.cjs` | **Nuevos.** Preparación y validación reproducibles. El `.cjs` requiere `playwright-core` y Chromium instalados aparte. |
| `docs/arte/ART.GLOBAL.02.3/` | Original, maestros, PXO, manifiesto, galería, capturas e informe. |

## 5. Validación

Capturas reales en Chromium a 1280 × 720 y 1920 × 1080 ([después](capturas/despues/), [comparativas antes/después y detalles 1:1 de banda y carril](capturas/comparativas/)). Casos:
- **Individual:** zona 1 con 5 reliquias; zona histórica 2 (botón de mapa visible); partida con equipamiento (mochila).
- **Cooperativo:** 2 jugadores con votos; 4 jugadores con 15 reliquias.
- **Estados:** láminas de normal, hover, pulsado, foco y deshabilitado para la banda y el carril ([estados-banda](capturas/despues/estados-banda-1920.png), [estados-carril](capturas/despues/estados-carril-1920.png)). El deshabilitado se simula en el DOM de prueba.
- **Ficha:** pestañas abiertas.
- **Pantallas compartidas:** cámara de reliquias, combate, ficha de grupo y portada.

| Comprobación | Resultado |
| --- | --- |
| Iconos B11 presentes | 4 en zona 1 (mapa oculto por diseño), 5 en zona histórica y con equipo; pestañas con mochila, grimorio y grupo B11 |
| Iconos pixel antiguos en banda, carril o pestañas | **0** (antes: 6–7) |
| Carga, centrado y recorte | todos cargados (160 × 160), centrados (desvío < 1 px) y contenidos dentro del medallón |
| Proporciones | lienzo cuadrado sin estirar; proporción original de cada icono intacta (tabla §1) |
| Solapamientos y desbordamientos | 0 en todos los casos |
| Tooltips y teclado | tooltip B06 «Grupo» en el carril; orden de teclado sin cambios |
| Cámara de reliquias y combate | sin cambios respecto a 02.2 ([comparativas](capturas/comparativas/)) |

### Pruebas
- `npm run build`: limpio (sólo el aviso histórico de chunks mayores de 500 kB).
- Suite completa en `ef1f1ed` (02.2) y en esta fase: **1.041 superadas, 47 fallidas y 2 omitidas en ambos estados, con una lista de fallos idéntica.** Son fallos preexistentes, los mismos desde `97ca680`. **Ninguna regresión.**

## 6. Incidencias
- **Tamaño a 1280 × 720.** En la banda, los iconos miden 30 px. El yelmo y la puerta se reconocen, pero su detalle fino se pierde más que a 1920. Si se quiere más presencia, la opción sería ampliar el medallón de la banda, cuya altura está ahora contenida en 52 px.
- **Mochila.** El acceso sólo existe en partidas con equipamiento. Para la captura se activó el equipamiento en una partida de prueba desechable (`run.noGear = false`), sin efecto en el juego.
- En las capturas, Inter y Pixelify Sans aparecen sustituidas porque el entorno de validación no tiene acceso a Google Fonts. Las conexiones rechazadas a Supabase durante las capturas son del propio juego en local y no afectan a la validación.

## 7. Commit y despliegue
- Commit de la fase: `251ef17` en `main`, sobre `ef1f1ed`. Se integró sin trabajo ajeno pendiente y sin ramas nuevas.
- Despliegue: ejecución `47688123672` de «Compilación y despliegue a GitHub Pages», con `build` (1 min 8 s) y `deploy` (16 s) correctos el 06/12/2026.
- La web publicada no es accesible desde el entorno de trabajo. La verificación es el resultado del flujo de despliegue.
- Pendiente: aprobación visual de Rodrigo antes de iniciar ART.GLOBAL.03.
