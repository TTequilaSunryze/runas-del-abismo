# MNT.01 · 2. Diferenciación visual de enemigos normales, élites y jefes

**Estado:** implementado y publicado. Solo cambia el dibujo: casillas, alcance, placaje, oclusión lógica,
estadísticas, IA y mecánicas son los mismos.

## 1. Regla

Sobre la escala de ART.UI.09.1 (`UNIT_SCALE = 0.5`), cada enemigo recibe un factor de rango:

| Rango | Factor de referencia | Tope del alto final (respecto al enemigo normal de referencia) |
| --- | --- | --- |
| Normal | 100 % | — |
| Élite (`rank: 'elite'`) | 130 % | 1,30 × 1,15 ≈ 1,50 |
| Jefe (`rank: 'boss'` o IA `boss`) | 170 % | 1,70 × 1,15 ≈ 1,96 |

El tope existe porque muchas élites y jefes **ya nacen más grandes** en su hoja o en su dibujo por código (Madre Raíz,
Prior en fase 2, Rey Calcinado…). Aplicar el 130/170 % a ciegas los habría llevado a 2,5–3 veces la altura de un
enemigo normal y se habrían salido del escenario. La fórmula conserva las diferencias naturales: nadie encoge, quien ya
era grande crece menos, y el jefe siempre acaba claramente por encima del élite.

```
natural = alto de la hoja (head × aumento) / 120     ó   escala propia del dibujo por código (lookScale)
factor  = clamp(tope_del_rango / natural, 1, factor_del_rango)
```

La referencia (120 px de hoja) es el alto de los comunes de Zona 1 (esqueleto 120, gárgola 126, acólito 132).

## 2. Resultado por criatura

| Zona | Enemigo | Rango | Arte | Alto natural | Factor aplicado | Alto final vs. normal |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Caballero sepulcral | Élite | hoja | 1,10 | **1,30** | 1,43 |
| 1 | Abominación de huesos | Élite | hoja | 1,43 | 1,04 | 1,49 |
| 1 | El Prior Hueco (fase 1 / 2) | Jefe | hoja | 1,27 / 1,40 | **1,54 / 1,40** | 1,95 |
| 1 | La Plañidera (fase 1 / 2) | Jefe | hoja | 1,23 | **1,59** | 1,96 |
| 2 | Lobo alfa | Élite | hoja | 1,20 | 1,25 | 1,49 |
| 2 | Reina de la zarza | Élite | hoja | 1,42 | 1,06 | 1,49 |
| 2 | La Madre Raíz (fase 1 / 2) | Jefe | hoja | 1,48 / 1,38 | 1,32 / 1,41 | 1,95 |
| 2 | El Cazador Silvano (fase 1 / 2) | Jefe | hoja | 1,33 / 1,43 | 1,47 / 1,36 | 1,96 |
| 3 | Verdugo / Inquisidor de ceniza | Élite | código | 1,35 | 1,11 | 1,49 |
| 3 | Rey Calcinado / Fundidora | Jefe | código | 1,70 | 1,15 | 1,95 |
| 4 | Centinela del Vacío | Élite | código | 1,45 | 1,03 | 1,49 |
| 4 | Mímico de runas | Élite | código | 1,30 | 1,15 | 1,49 |
| 4 | Devorador de Runas | Jefe | código | 1,90 | 1,03 | 1,95 |
| 4 | Eco de los Caídos | Jefe | código | 1,80 | 1,09 | 1,95 |

Efecto secundario deseado: el cambio de fase de un jefe ya no hace saltar su tamaño (Prior: 1,95 en ambas fases).

Los objetivos estructurales (pilares, sellos, braseros, válvulas…) no tienen rango y no cambian. Tampoco los héroes ni
las invocaciones. Los enemigos que el juego promociona a élite (el primero de un combate de élite, el teniente de una
oleada, las salas creadas con `elite`) crecen como élites porque reciben `rank: 'elite'`.

## 3. Implementación (`src/render/board.ts`)

- `RANK_SCALE`, `RANK_CAP`, `visualRank(u)` y `rankScale(u)` junto a `UNIT_SCALE`; `lookScale(kind)` en
  `src/render/sprites.ts` expone la escala propia de los dibujos por código.
- `fig()` multiplica por `RANK_K`, el factor de la figura que se está dibujando. El bucle de figuras lo fija antes de
  cada unidad y lo devuelve a 1 al terminar, así **hoja, cadáver, anillos de turno/selección, sombra de los pies, aura y
  barra de vida** usan la misma escala con los pies anclados en la misma casilla.
- La animación de muerte (`Ghost.rank`) conserva el tamaño del enemigo que cae.
- La transparencia de las capas del escenario (`stageSeeTarget`) mide la silueta con `rankScale`, de modo que un
  jefe grande destapa correctamente las columnas que tiene delante.
- Las figuras dibujadas por código suben la barra de vida con su factor.

Validación: `npm run build` limpio; capturas en laboratorio (1600×900, Santuario y Capilla) en
`docs/MNT_01/capturas/boss-despues.webp`, `elite-despues.webp` y `boss-comparativa.webp`.

## 4. Ajustes posibles

Los tres valores son constantes con nombre. Si dirección artística quiere más diferencia natural entre criaturas,
subir el margen del tope (1,15 → 1,25) separa más a los jefes grandes de los pequeños sin tocar el código de dibujo.
