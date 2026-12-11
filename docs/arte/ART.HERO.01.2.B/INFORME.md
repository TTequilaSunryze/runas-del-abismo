# ART.HERO.01.2.B — Corrección de calidad gráfica y renderizado de Varkhan

Corrige la degradación de ART.HERO.01.2.A (pixelación excesiva, pérdida de detalle, contornos irregulares y líneas que
cruzaban el cuerpo). Establece el **estándar de renderizado** para los ocho héroes y los enemigos futuros.

> **Estado artístico: integrado, pendiente de la comprobación visual del director.** Todas las comparativas son
> capturas del juego real (servidor local, Chrome); las hojas de `capturas/comparativas/` son montajes de esas capturas.

## 1. Diagnóstico (medido, no supuesto)

| Punto | Antes (01.2.A) | Efecto |
| --- | --- | --- |
| Originales | 1024 × 1024 JPEG; cuerpo ≈ 920 px en los estáticos, ≈ 463 px en la lámina 2 × 2 (celdas de 512) | — |
| Tras quitar el verde | misma resolución, alfa **duro** (0/255) | bordes sin antialias |
| Reducción previa | 1 reducción por **medoide** (sin filtrado) a 192 px: ×0,18 en estáticos, ×0,36 en reposo | se pierde el 70–97 % de los píxeles; contornos rotos |
| Reducción en el lienzo | 2.ª reducción con `imageSmoothingEnabled = false` (vecino más próximo) a ≈ 0,3 | dientes, líneas que aparecen y desaparecen |
| Resolución interna del lienzo | la de la imagen del escenario (1672 × 941 en el osario, 1376 × 768 en otros), independiente de la ventana | el personaje sólo podía tener ≈ 54 px de alto en el lienzo |
| CSS | `image-rendering: pixelated` estirando el lienzo: ×1,148 a 1920 y **×0,766 a 1280** | 3.ª reescala sin filtro: columnas duplicadas (1920) o descartadas (1280) |
| devicePixelRatio | ignorado: con DPR 2 el lienzo de 1672 se ampliaba ×2,3 por CSS | más pixelación en pantallas densas |
| `imageSmoothingQuality` | `low` (sin efecto, el suavizado estaba apagado) | — |
| Contorno artificial | silueta del color del jugador dibujada 4 veces desplazada 1 px **por debajo** del sprite | **origen de las líneas**: asomaba por los dos huecos interiores reales del dibujo (entre el mango del hacha y las piernas, entre las placas del brazo) |
| Transparencias del sprite | 2 huecos interiores, los mismos que el original (no hay agujeros defectuosos) | el defecto lo creaba el contorno, no el PNG |
| Halo verde | despill leve; alfa duro | algún borde oliva |
| Máscaras y oclusión | capas del escenario recortadas de la ilustración, dibujadas tras las unidades de su diagonal | correctas; sin cambios |
| Cuadrícula e indicadores | casillas alcanzables y anillo se dibujan **antes** que las unidades | correcto: no pasan por encima del cuerpo |

En total, el arte pasaba por **tres reescalados sin filtrar** (medoide → vecino más próximo en el lienzo → CSS) más
el contorno desplazado. Evidencia: `capturas/diagnostico/lineas_contorno_x4.png` (el mismo fotograma con y sin
contorno: las líneas desaparecen).

## 2. Variantes probadas (todas desde los originales)

`tools/arte/variantes-varkhan-art-hero-01-2b.py` genera, con un único remuestreo **Lanczos con alfa premultiplicado**
(o ninguno), los fotogramas **192, 256, 384, 512** y **original sin reducción** (fotograma propio por vista: 529 px en
el reposo, ≈ 1050 px en los estáticos). Todas con el mismo tamaño visual (`tilePx` = 128/0,72 × fotograma/192), la
misma posición y el mismo apoyo `[0.5, 0.875]`. En el juego se combinó cada una con tres filtros de pantalla:
`nearest` (vecino más próximo), `bilinear` (suavizado simple del navegador) y `high` (reducción de alta calidad
cacheada, §3). 16 combinaciones × 4 orientaciones × 4 dibujos de reposo, a 1920 × 1080 y 1280 × 720, más DPR 2
(`tools/arte/comparar-varkhan-art-hero-01-2b.cjs`).

| Resultado (juego real) | |
| --- | --- |
| `nearest`, cualquier tamaño | dentado y parpadeo de detalle: el muestreo sólo toma 1 de cada 3–10 píxeles |
| `bilinear` | aliasing igual de visible: el filtro bilineal del navegador sólo promedia 2 × 2 y a ×0,3 se salta píxeles |
| `high` 192 | limpio pero blando, sobre todo con DPR 2 |
| `high` 256 | casi igual que 384 a 1080; algo más blando con DPR 2 |
| **`high` 384** | **indistinguible del original sin reducir** a 1280, 1920 y DPR 2 |
| `high` 512 / original | iguales que 384 a esta escala; 1,6× y 6× más memoria de textura |

Hojas: `comparativas/matriz_variantes_{1920x1080,1280x720}_x2.png`, `antes_despues_*_escala_real.png`,
`antes_despues_*_x3.png`, `dpr2_1920x1080_escala_real.png`.

## 3. Solución aplicada

1. **Lienzo a resolución de pantalla** (`src/render/resolution.ts`, `board.ts`): el lienzo toma su tamaño CSS ×
   devicePixelRatio (hasta 2) con un tope de 2560 × 1440 píxeles. Se sigue dibujando en coordenadas del escenario con
   una transformación base `canvasK()` (las 12 `setTransform` pasan a `baseTransform`/`stageTransform`), así el
   navegador ya no reescala el lienzo por CSS. El ratón y los avisos convierten con el tamaño del escenario (no del
   lienzo). Los escenarios se siguen dibujando sin suavizado al mismo factor que antes: **sin cambios visibles** (98 %
   de píxeles idénticos en zonas sin animación; la diferencia es el parpadeo de las llamas).
2. **Una sola reducción de alta calidad** (`viewFrame`/`viewCache` en `board.ts`, filtro `high`): cada dibujo se
   reduce una vez a su tamaño exacto en píxeles del lienzo (`imageSmoothingQuality = 'high'`), se cachea por tamaño
   (LRU de 160) y se pega 1:1 en coordenadas enteras. Sin reescalados intermedios en el navegador.
3. **Recursos de 384 × 384** (cuerpo 336 px): un único Lanczos premultiplicado desde los originales, croma a
   resolución nativa con erosión de 1 px del borde de mezcla y despill; sin verde en ningún píxel (comprobado: 0).
   Registro de piernas y estabilización de botas del reposo hechos a resolución nativa.
4. **Contorno eliminado** de las vistas. Se probó un contorno exterior de 1 px con los huecos rellenos (no cruza el
   cuerpo; opción `outline: 'outer'` disponible), pero añade ruido al detalle; la identificación del jugador ya la dan
   el nombre de color, la barra y el anillo bajo los pies. Hoja: `comparativas/contorno_exterior_x3.png`.
5. Oclusión intacta: Varkhan detrás del brasero y la columna del osario se dibuja igual que antes (capas translúcidas
   0,4 cuando tapan a la unidad activa). Capturas: `capturas/oclusion/`.

### Archivos

`src/render/resolution.ts` (nuevo), `src/render/board.ts`, `src/render/gridrig.ts`, `src/render/stageArt.ts`,
`src/render/stageDiag.ts`, `public/iso/units/varkhan/varkhan_{se,sw,ne,nw}.png` (384), maestros PXO v8 en
`maestros/` (ida y vuelta verificada, diferencia 0), herramientas `variantes-…py` y `comparar-…cjs`; los guiones de
validación anteriores (`validar-art-map-*.cjs`, `validar-art-ui-09.cjs`, `validar-art-hero-01-2a.cjs`) convierten ahora
casilla → pantalla con `canvasK()`. Sin cambios de estadísticas, habilidades, mecánicas, HUD, escenarios ni guardados.

## 4. Resolución definitiva

**384 × 384 por fotograma, cuerpo 336 px, filtro `high`, sin contorno.** Es la menor que el juego real no distingue
del original sin reducir; con el lienzo al tope (2560 × 1440) Varkhan mide ≈ 100–130 píxeles de dispositivo, así que
384 conserva al menos 2,5 veces el detalle visible y deja margen. Memoria de textura de las cuatro tiras: ≈ 4,1 MB, frente a ≈ 18 MB del original sin reducir.

## 5. Validación

| Prueba | Resultado |
| --- | --- |
| 4 orientaciones, movimiento real | vista correcta en las 4 |
| Reposo SE en juego | 4 dibujos ≈ 500 ms, pies fijos (`capturas/reposo/*.gif`, escala real y ×2) |
| 1920 × 1080 / 1600 × 900 / 1280 × 720 | lienzo 1920 × 1081 / — / 1280 × 720; personaje nítido, sin escalado CSS |
| Ratón → casilla | 124/124 (osario) y 99/99 (ceniza_forja) en las tres resoluciones, 0 casillas tapadas |
| Combate, daño, derrota, guardado, cooperativo | victoria y derrota sin errores; guardar/cargar idéntico; anfitrión e invitado sincronizados |
| `npm run build` | limpio; pruebas focalizadas `laminas_grid` y `pistolero2`: 49/49 |

**Rendimiento** (Chrome sin GPU, rasterizado por software: cota pesimista). 1920 × 1080 DPR 1: 60 fps antes y
después (media 16,7 ms); combate completo 56,5 fps. DPR 2 con lienzo 4K: 22,9 fps → por eso el tope de
2560 × 1440: 52,4 fps (p95 33 ms). 1280 × 720: el lienzo baja de 1672 × 941 a 1280 × 720 (menos trabajo que antes).
En equipos con GPU el coste del lienzo mayor es menor; si hiciera falta, el tope es una constante.

## 6. Estándar de renderizado para héroes y enemigos

- Lienzo a resolución de pantalla (`canvasK`), nunca reescalado por CSS; todo el dibujo con `baseTransform`.
- Arte de alto detalle con `DirectionalViews` y `filter: 'high'`: una sola reducción de calidad hasta los píxeles
  reales, cacheada, pegada 1:1. Nada de vecino más próximo a escala fraccionaria.
- Recursos a 2× el tamaño de diseño (384 para cuerpos de 168 px de diseño), desde el original con un único Lanczos
  premultiplicado; croma con erosión y despill a resolución nativa.
- Sin contornos por silueta desplazada; si hace falta identificar, contorno exterior con huecos rellenos.
- Comparar siempre en el juego real a 1280 × 720, 1920 × 1080 y DPR 2.

## 7. Pendiente / limitaciones

- Los demás héroes y enemigos siguen con su dibujo anterior (vecino más próximo); ahora se componen a resolución de
  pantalla, pero conviene migrarlos a `filter: 'high'` cuando reciban su remake.
- En pantallas de DPR 2 más allá del tope (p. ej. 1920 CSS en Retina), el navegador amplía el lienzo ×1,5.
- La calidad artística definitiva queda pendiente de la revisión del director.

## 8. Publicación

- Commit `d523adc` directamente en `main` (sin ramas), `npm run build` limpio antes del commit.
- Flujo «Compilación y despliegue a GitHub Pages» (ejecución 48811291452): `build` ✔ y `deploy` ✔.
- Desde el entorno de esta fase no se puede descargar el sitio publicado (dominio no permitido por la red de la
  sesión): la comprobación visual en https://ttequilasunryze.github.io/runas-del-abismo/ queda para el director.
