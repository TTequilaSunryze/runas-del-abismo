# ART.UI.08.7.1 — Preparación gráfica del mapa

Estado: **lote preparado para revisión artística, sin integrar en el juego**. 19 originales identificados por su sufijo de archivo y huella SHA-256. No se han creado salas ni ilustraciones nuevas; los originales JPG permanecen en la carpeta entregada, intactos, con copia byte a byte en `ART.UI.08_RAW/`.

## Inventario

| Recurso (ID) | Original | Máster RGBA (px / KiB) | Optimizado (px / KiB) | Anclajes optimizados (x, y) |
|---|---|---:|---:|---|
| `backgrounds/catacombs` | `Pixel_art_underground_gothic_cat…_d9bad87f.jpg` | 1376×768 / 1363.1 | 1376×768 / 1363.1 | — |
| `dioramas/platform_master` | `Floating_stone_platform_game_asset_e4c4781e.jpg` | 788×657 / 605.6 | 398×332 / 197.1 | west: (7.1, 110.2); east: (390.9, 110.2); surface_center: (199.0, 110.2); front: (199.0, 186.5) |
| `dioramas/combat` | `Create_dark_fantasy_combat_arena_2d349549.jpg` | 788×945 / 871.4 | 399×479 / 284.5 | west: (7.1, 258.0); east: (390.9, 258.0); surface_center: (199.0, 258.0); front: (199.5, 333.5) |
| `dioramas/elite` | `Create_elite_combat_encounter_di…_344e2abe.jpg` | 788×945 / 890.9 | 399×479 / 291.3 | west: (7.1, 258.0); east: (390.9, 258.0); surface_center: (199.0, 258.0); front: (199.5, 333.5) |
| `dioramas/forge` | `Create_medieval_blacksmith_forge…_974216cb.jpg` | 794×1002 / 1073.7 | 401×506 / 343.5 | west: (7.6, 292.4); east: (391.4, 292.4); surface_center: (199.5, 292.4); front: (199.5, 365.6) |
| `dioramas/sanctuary` | `Create_magical_sanctuary_diorama…_a0d6e335.jpg` | 788×1000 / 1004.3 | 398×505 / 313.5 | west: (7.1, 291.9); east: (390.9, 291.9); surface_center: (199.0, 291.9); front: (199.0, 364.6) |
| `dioramas/treasure` | `Create_ancient_treasure_chamber_…_e41cc3b8.jpg` | 788×964 / 942.9 | 398×487 / 297.3 | west: (7.1, 273.3); east: (390.9, 273.3); surface_center: (199.0, 273.3); front: (199.0, 346.6) |
| `dioramas/merchant` | `Create_merchant_shop_diorama_3cdc24b0.jpg` | 790×1005 / 1067.3 | 399×508 / 335.5 | west: (7.1, 294.7); east: (390.9, 294.7); surface_center: (199.0, 294.7); front: (199.0, 367.5) |
| `dioramas/rest` | `Miniature_adventurer_campsite_pi…_90d88c4a.jpg` | 910×964 / 1076.3 | 398×422 / 262.7 | west: (8.3, 193.9); east: (391.9, 193.9); surface_center: (200.1, 193.9); front: (200.3, 302.5) |
| `dioramas/unknown` | `Create_dark_fantasy_gateway_diorama_61c92c62.jpg` | 788×1000 / 933.9 | 398×505 / 298.3 | west: (7.1, 291.4); east: (390.9, 291.4); surface_center: (199.0, 291.4); front: (199.0, 364.6) |
| `dioramas/event` | `Creating_fantasy_archive_diorama_05087fc7.jpg` | 812×958 / 1086.9 | 410×484 / 341.5 | west: (13.1, 271.3); east: (396.9, 271.3); surface_center: (205.0, 271.3); front: (205.0, 343.6) |
| `dioramas/boss` | `Gothic_boss_entrance_diorama_00de15bb.jpg` | 792×1015 / 1034.9 | 400×513 / 329.5 | west: (9.1, 299.2); east: (392.9, 299.2); surface_center: (201.0, 299.2); front: (201.0, 372.5) |
| `bridges/bridge_master` | `Modular_stone_bridge_pixel_art_773c0674.jpg` | 1120×203 / 299.2 | 566×103 / 96.1 | entry: (21.2, 28.9); exit: (545.8, 21.3); connector_center: (283.5, 25.1) |
| `bridges/bridge_connector` | `Design_modular_stone_bridge_conn…_f5ad3bdb.jpg` | 755×303 / 278.0 | 381×153 / 88.5 | entry: (20.7, 69.7); exit: (369.4, 59.6); connector_center: (195.0, 64.6) |
| `bridges/bridge_damaged` | `Creating_deteriorated_stone_brid…_1a355341.jpg` | 1120×209 / 333.3 | 566×106 / 105.9 | entry: (21.2, 28.9); exit: (545.8, 21.3); connector_center: (283.5, 25.1) |
| `effects/runic_lighting` | `Create_magical_runic_illuminatio…_de53574b.jpg` | 1142×169 / 223.1 | 384×57 / 33.1 | center: (192.0, 28.5) |
| `effects/selection_ring` | `Create_magical_selection_ring_ov…_6a705d54.jpg` | 831×491 / 315.3 | 384×227 / 76.9 | center: (192.0, 113.5) |
| `ui/ornamental_divider` | `Design_dark_fantasy_title_divider_c5e9e9f4.jpg` | 1421×109 / 84.9 | 710×54 / 24.7 | — |
| `ui/context_panel` | `Design_dark_fantasy_UI_frame_4d87837e.jpg` | 1112×701 / 896.6 | 556×350 / 269.5 | — |

Total de originales: 11.34 MiB. Lote optimizado: 5.23 MiB.

## Procesamiento y normalización

- 17 activos con fondos verdes: clave por cromaticidad de cada JPG, tratamiento de huecos internos, banda local de desmezcla y eliminación de contaminación en los bordes. Los verdes interiores quedan fuera de la banda. Los huecos minúsculos que sobrevivían a la clave se han identificado visualmente y tratado con máscaras locales registradas; no se ha aplicado una clave agresiva a las gemas, pociones ni al musgo iluminado.
- Anillo sobre negro: máscara de intensidad máxima RGB, umbral 7/255 para ruido de fondo y RGB des-premultiplicado; conserva el brillo cian y la transparencia central.
- Fondo ambiental: 1376×768 RGBA opaco; se conservan todos los píxeles RGB decodificados y la resolución original.
- Panel: clave verde exterior; centro oscuro opaco, verificado por alfa 255. Cortes nine-slice de 96 px en los másteres y 48 px en los optimizados.
- Superficie de piedra: 384 px entre anclajes oeste y este. Se escala uniformemente, sin recortar arquitectura ni forzar alturas; la profundidad relativa del descanso se conserva. Los puentes comparten la escala del máster de plataforma. La representación usa vecino más cercano, sin interpolación suave.
- `native/` conserva la resolución del original recortado; `map/` es el lote optimizado con estructura prevista `public/map/` para una integración futura. El fondo no está duplicado.
- `anchors_source`, `anchors_native` y `anchors_game` en `manifest.json` recogen coordenadas de superficie y conexión; origen de coordenadas superior izquierdo. Los anclajes son mediciones manuales de la referencia visual, no el límite de la arquitectura. Los extremos de los puentes están sobre piedra opaca, no sobre un margen transparente.

## Validación

- Todos los PNG son RGBA; se han comprobado sus dimensiones y huellas de origen. Los 17 archivos con clave verde pasan una comprobación de residuos saturados en bordes (criterio RGB: G−máx(R,B)>12, G>1,3×B y G>40). Las runas cian y la vegetación oscura no se confunden con la clave.
- La extracción no altera los píxeles verdes del interior fuera de la banda de borde; la cuenta individual está en el manifiesto. El contorno de roca no presenta las franjas verdes detectadas en la primera pasada, incluidos los originales que rozan el borde inferior del JPG.
- Inspección visual a escala real del optimizado sobre fondo oscuro y pruebas de alineación de los tres puentes; revisión en contexto a 1280×720 y 1920×1080. Los montajes son pruebas gráficas, no capturas del juego.
- El nine-slice conserva esquinas idénticas a los originales optimizados en dos proporciones distintas y el centro opaco. La textura del panel no se elimina.

## Archivos de revisión

- `review_all.png`: inventario completo. `review_dioramas.png` y `review_other.png`: familias por separado.
- `review_alignment.png`: coincidencia de extremos y bordes para los tres puentes.
- `review_context_1280.png` y `review_context_1920.png`: prueba de lectura y proporciones.
- `review_nine_slice.png`: verificación del panel. `review_edges.png`: comparación de detalle de fondos, musgo y luz.

## Reproducción

`python tools/arte/preparar_mapa_0871.py <carpeta_originales> docs/arte/ART.UI.08.7.1` (Pillow y NumPy).

No se ha retocado el arte ni convertido a PXO: el encargo autoriza expresamente la extracción técnica con Python y Pillow. No se han cambiado el mapa existente, la lógica procedural, las reglas ni la metaprogresión. La integración, las capturas reales de juego y la comprobación de navegación quedan para la fase autorizada posterior.

## Cierre técnico — 5 de diciembre de 2026

- 19 huellas originales y copias archivadas verificadas; 19 PNG de juego, 18 másteres adicionales y 11 huecos pequeños identificados visualmente.
- 17 claves verdes sin píxeles residuales detectados por la comprobación de borde; 228.926 píxeles verdes del interior preservados fuera de la banda de extracción.
- Ancho entre anclajes de las plataformas: 383,57–383,86 px tras el redondeo de la rejilla (objetivo 384 px). Lote optimizado: 5,23 MiB.
- `npm run build` correcto. No se ejecutó la suite masiva.
- Trabajo guardado en `main` local, sin crear ramas. La copia de `main` estaba 35 commits por detrás de `origin/main` y contenía modificaciones ajenas solapadas en arte anterior; no se hizo pull, traslado, commit ni publicación para no interferir con ellas ni integrar un lote pendiente de revisión. Los archivos de esta fase están aislados bajo `docs/arte/ART.UI.08.7.1` y el script junto a las herramientas de arte.
