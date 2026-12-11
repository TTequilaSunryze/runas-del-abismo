# ART.MAP.07 — Integración global de mapas y escenarios

**Fecha:** 11 de diciembre de 2026 · **Base:** `main` en `5fb2dba` (MNT.01) · Trabajo directo sobre `main`.

Estado de publicación y commits: ver [PUBLICACION.md](PUBLICACION.md).

## 1. Resumen ejecutivo

- **Mapas de ruta.** Las cuatro zonas usan el mapa ambiental de la Zona 1 (composición, cámara, sello rúnico, navegación luminosa, despertar, votación y HUD del mapa), cada una con su fondo panorámico y su colección de diez dioramas. El mapa de respaldo con líneas SVG ya no se muestra en ninguna zona con arte.
- **Escenarios.** El juego tiene **20 escenarios de combate** (5 por zona). Cada combate se juega en una sala de su zona; los jefes de las Zonas 2, 3 y 4 juegan en su sala de jefe. Selección determinista, sin selector manual, activa por defecto en todos los modos. La Zona 1 conserva exactamente su reparto anterior.
- **Configuración táctica individual** de los 15 escenarios nuevos: rejilla calibrada sobre las juntas o la perspectiva de cada ilustración, pavimento, agujeros (agua, lava, vacío), obstáculos, inicios, 35 oclusores recortados de la propia imagen, luces y niebla de su color. Ninguna casilla queda bajo el HUD a 1920×1080, 1600×900 ni 1280×720 y el ratón señala correctamente las 2 287 casillas de los 20 escenarios en las tres resoluciones.
- **Recursos.** 30 dioramas extraídos del verde (cristales esmeralda y setas turquesa conservados), 3 fondos y 15 escenarios optimizados (JPEG 4:4:4, PSNR ≥ 40 dB: 58 % menos peso en los escenarios y 66 % en los fondos). Originales intactos como maestros.
- **Validación en navegador:** los 4 mapas y los 20 escenarios en 3 resoluciones; combate con clics reales hasta su final en los 20 (victoria a 1920 en los de las Zonas 1–3; derrota en los del Abismo a 1920 y en todos a 1280) con 56,7–58,6 FPS en combate y 59,8–60 en reposo, en línea con la referencia de la Zona 1 (58–58,6); expedición completa por la interfaz de la Zona 1 a la victoria final en el Abismo (22 combates, 4 jefes); cooperativo con reconexión en las Zonas 2, 3 y 4; partida guardada antes de esta actualización.
- **Pruebas:** compilación limpia; suite completa con los mismos 46 fallos preexistentes que `main` y 0 regresiones; 6 pruebas nuevas.

## 2. Inventario de recursos integrados

### Mapas de ruta (`public/map/zones/<zona>/`)

| Recurso | Tipos de sala del juego | Bosque | Ceniza | Abismo |
| --- | --- | --- | --- | --- |
| Fondo panorámico | — | 1376×768 · 272 KiB | 1584×672 · 219 KiB | 1584×672 · 264 KiB |
| Plataforma neutra | tesoro, jaula, altar, senda de sangre, pasaje secreto | 388×378 · 227 KiB | 393×327 · 189 KiB | 388×377 · 203 KiB |
| Combate normal | `combat` | 388×449 · 271 KiB | 387×465 · 285 KiB | 389×427 · 241 KiB |
| Élite | `elite` | 416×465 · 325 KiB | 387×464 · 282 KiB | 389×443 · 251 KiB |
| Jefe | `boss` (×1,18) | 397×514 · 331 KiB | 388×462 · 301 KiB | 410×451 · 283 KiB |
| Mercader | `shop` | 391×443 · 284 KiB | 388×410 · 263 KiB | 389×427 · 255 KiB |
| Santuario | `shrine` | 398×456 · 279 KiB | 388×426 · 274 KiB | 389×444 · 249 KiB |
| Forja | `forge` | 388×447 · 275 KiB | 388×446 · 279 KiB | 388×439 · 253 KiB |
| Descanso | `rest` | 388×442 · 276 KiB | 388×377 · 239 KiB | 388×426 · 247 KiB |
| Encuentro desconocido | `event` sin revelar | 388×439 · 263 KiB | 388×430 · 243 KiB | 388×437 · 244 KiB |
| Acontecimiento revelado | `event` visitado o actual | 388×448 · 273 KiB | 388×408 · 269 KiB | 388×426 · 254 KiB |

Fondos: JPEG a la resolución original (Bosque 1376×768; Ceniza y Abismo 1584×672, panorámicos), `object-fit: cover` como el de la Zona 1. Dioramas: PNG RGBA con alfa duro, losa normalizada a 384 px entre los anclajes oeste y este, vecino más cercano. Anclajes en `src/ui/mapZoneLayout.json`.

### Escenarios de combate (`public/stages/<id>/<id>.jpg`)

| Zona | Id | Nombre | Uso | Tamaño | Peso (original → juego) | Codificación |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | `bosque_claro` | El Claro de las Raíces | normal, élite | 1376×768 | 815 → 346 KiB | jpeg q92 4:4:4 progresivo (40.87 dB) |
| 2 | `bosque_hondonada` | La Hondonada Pútrida | normal | 1376×768 | 852 → 296 KiB | jpeg q90 4:4:4 progresivo (40.64 dB) |
| 2 | `bosque_templo` | El Templo Engullido | normal, élite | 1376×768 | 850 → 360 KiB | jpeg q92 4:4:4 progresivo (40.68 dB) |
| 2 | `bosque_nido` | El Nido de la Tejedora | normal, élite | 1376×768 | 847 → 306 KiB | jpeg q90 4:4:4 progresivo (40.14 dB) |
| 2 | `bosque_corazon` | El Corazón del Bosque | élite, jefe | 1376×768 | 800 → 284 KiB | jpeg q90 4:4:4 progresivo (40.42 dB) |
| 3 | `ceniza_plaza` | La Plaza Calcinada | normal, élite | 1344×756 | 643 → 359 KiB | jpeg q92 4:4:4 progresivo (40.76 dB) |
| 3 | `ceniza_forja` | La Forja de los Condenados | normal, élite | 1376×768 | 808 → 305 KiB | jpeg q90 4:4:4 progresivo (40.35 dB) |
| 3 | `ceniza_catedral` | La Catedral de Ceniza | normal, élite | 1376×768 | 890 → 395 KiB | jpeg q92 4:4:4 progresivo (40.17 dB) |
| 3 | `ceniza_falla` | La Falla Ardiente | normal | 1376×768 | 814 → 313 KiB | jpeg q90 4:4:4 progresivo (40.26 dB) |
| 3 | `ceniza_trono` | El Trono Calcinado | élite, jefe | 1376×768 | 910 → 398 KiB | jpeg q92 4:4:4 progresivo (40.16 dB) |
| 4 | `abismo_umbral` | El Umbral del Abismo | normal, élite | 1376×768 | 857 → 379 KiB | jpeg q92 4:4:4 progresivo (40.17 dB) |
| 4 | `abismo_entranas` | Las Entrañas del Vacío | normal | 1376×768 | 862 → 361 KiB | jpeg q92 4:4:4 progresivo (40.65 dB) |
| 4 | `abismo_santuario` | El Santuario de la Distorsión | normal, élite | 1376×768 | 856 → 365 KiB | jpeg q92 4:4:4 progresivo (40.87 dB) |
| 4 | `abismo_prision` | La Prisión de los Olvidados | normal, élite | 1376×768 | 836 → 259 KiB | jpeg q90 4:4:4 progresivo (41.2 dB) |
| 4 | `abismo_corazon` | El Corazón del Abismo | élite, jefe | 1376×768 | 937 → 513 KiB | jpeg q94 4:4:4 progresivo (41.38 dB) |

Total escenarios: 12.3 MiB de originales → 5.1 MiB en el juego.

**Nombres de la Zona 2.** El encargo no nombra los cinco escenarios aprobados del Bosque; se usan los de la ficha MNT.01 §6 (El Claro de las Raíces, La Hondonada Pútrida, El Templo Engullido, El Nido de la Tejedora y El Corazón del Bosque), que coinciden con el contenido de cada ilustración. Los de las Zonas 3 y 4 son los del encargo. Los ids son estables; los nombres visibles pueden cambiarse sin tocar la lógica.

## 3. Archivos originales utilizados

Copiados intactos (SHA-256 verificado) en `originales/`. La correspondencia se fija por el sufijo hash del nombre en `tools/arte/preparar-art-map-07.py`; el manifiesto completo, con huellas, recortes, escalas y anclajes, está en `manifest.json`.

| Zona | Recurso | Original |
| --- | --- | --- |
| bosque | background | `Zona_2/Corrupted_forest_pixel_art_envir#U2026_295a2b75.jpg` |
| bosque | platform_master | `Zona_2/Creating_pixel_art_floating_island_6941907b.jpg` |
| bosque | combat | `Zona_2/Pixel_art_combat_diorama_557665b9.jpg` |
| bosque | elite | `Zona_2/Guardian_statue_combat_diorama_p#U2026_a4281352.jpg` |
| bosque | boss | `Zona_2/Corrupted_tree_boss_encounter_di#U2026_469a8a86.jpg` |
| bosque | merchant | `Zona_2/Pixel_art_merchant_diorama_914b9f78.jpg` |
| bosque | sanctuary | `Zona_2/Create_sacred_sanctuary_encounte#U2026_909b30d4.jpg` |
| bosque | forge | `Zona_2/Medieval_forge_encounter_diorama_65152863.jpg` |
| bosque | rest | `Zona_2/Adventurer_campsite_diorama_pixe#U2026_b2c57703.jpg` |
| bosque | unknown | `Zona_2/Create_mysterious_encounter_pixe#U2026_ff84686a.jpg` |
| bosque | event | `Zona_2/Creating_miniature_forest_archiv#U2026_0ecae653.jpg` |
| ceniza | background | `Zona_3/Dark_fantasy_expedition_map_back#U2026_54b49fb3.jpg` |
| ceniza | platform_master | `Zona_3/unnamed.webp_8c55f2f5.jpg` |
| ceniza | combat | `Zona_3/Dark_fantasy_floating_island_dio#U2026_4ca29600.jpg` |
| ceniza | elite | `Zona_3/Pixel_art_floating_island_diorama_304f0d62.jpg` |
| ceniza | boss | `Zona_3/Pixel_art_floating_island_diorama_e55842f9.jpg` |
| ceniza | merchant | `Zona_3/Merchant_encounter_pixel_art_dio#U2026_845f21b0.jpg` |
| ceniza | sanctuary | `Zona_3/Pixel_art_floating_island_diorama_e51271da.jpg` |
| ceniza | forge | `Zona_3/Blacksmith_forge_pixel_art_diorama_585980aa.jpg` |
| ceniza | rest | `Zona_3/Pixel_art_floating_island_diorama_9a4d2480.jpg` |
| ceniza | unknown | `Zona_3/Monolith_in_ancient_ruins_659891d2.jpg` |
| ceniza | event | `Zona_3/Floating_archive_diorama_design_de2c5277.jpg` |
| abismo | background | `Zona_4/Corrupted_astral_dimension_pixel#U2026_ec392594.jpg` |
| abismo | platform_master | `Zona_4/Astral_island_pixel_art_asset_e0b903ea.jpg` |
| abismo | combat | `Zona_4/Pixel_art_tactical_RPG_diorama_6067b13e.jpg` |
| abismo | elite | `Zona_4/Create_dark_fantasy_combat_diorama_7fa0044b.jpg` |
| abismo | boss | `Zona_4/Create_astral_sanctuary_diorama_9e320f7b.jpg` |
| abismo | merchant | `Zona_4/Astral_merchant_diorama_creation_8cfaf8e4.jpg` |
| abismo | sanctuary | `Zona_4/Constructing_gothic_shrine_diorama_1b7062ff.jpg` |
| abismo | forge | `Zona_4/Creating_pixel_art_forge_diorama_b57abf11.jpg` |
| abismo | rest | `Zona_4/Creating_pixel_art_campfire_diorama_3f930be4.jpg` |
| abismo | unknown | `Zona_4/Creating_obsidian_monolith_diorama_8a6dff2d.jpg` |
| abismo | event | `Zona_4/Create_astral_archive_pixel_diorama_0742b352.jpg` |
| escenario | bosque_claro | `Zona_2_Mapas_combate/Corrupted_forest_tactical_combat#U2026_58d7cb3a.jpg` |
| escenario | bosque_hondonada | `Zona_2_Mapas_combate/Creating_corrupted_swamp_combat_#U2026_79e09f11.jpg` |
| escenario | bosque_templo | `Zona_2_Mapas_combate/Gothic_sanctuary_tactical_combat#U2026_3c2fb56d.jpg` |
| escenario | bosque_nido | `Zona_2_Mapas_combate/Spider_nest_pixel_art_environment_6dfc116b.jpg` |
| escenario | bosque_corazon | `Zona_2_Mapas_combate/Corrupted_forest_boss_arena_design_37af5b85.jpg` |
| escenario | ceniza_plaza | `Zona_3_Mapas_combate/unnamed.webp_a33aa3b4.jpg` |
| escenario | ceniza_forja | `Zona_3_Mapas_combate/Pixel_art_industrial_tactical_en#U2026_cec2e66f.jpg` |
| escenario | ceniza_catedral | `Zona_3_Mapas_combate/Pixel_art_gothic_cathedral_interior_55dd9f58.jpg` |
| escenario | ceniza_falla | `Zona_3_Mapas_combate/Volcanic_rift_pixel_art_environment_5e0439a3.jpg` |
| escenario | ceniza_trono | `Zona_3_Mapas_combate/Creating_dark_fantasy_pixel_art_0775bbef.jpg` |
| escenario | abismo_umbral | `Zona_4_Mapas_combate/Pixel_art_dark_fantasy_battlefield_377f35c2.jpg` |
| escenario | abismo_entranas | `Zona_4_Mapas_combate/Pixel_art_tactical_combat_enviro#U2026_b36f619d.jpg` |
| escenario | abismo_santuario | `Zona_4_Mapas_combate/Pixel_art_dark_fantasy_battlefield_2039118c.jpg` |
| escenario | abismo_prision | `Zona_4_Mapas_combate/Cosmic_prison_pixel_art_environment_ece4f86f.jpg` |
| escenario | abismo_corazon | `Zona_4_Mapas_combate/Pixel_art_boss_arena_c12140a3.jpg` |

No se encontraron versiones duplicadas ni descartadas en los ZIP entregados: cada carpeta contiene exactamente un fondo, una plataforma neutra y nueve dioramas (zonas) o cinco escenarios (mapas de combate). Tampoco faltaba ningún original. Ninguna colección incluye un diorama de tesoro (ver §12).

## 4. Preparación de recursos (ART.MAP.07.1)

- **Herramienta.** Pixelorama no está disponible en el entorno de trabajo (sin binario y sin acceso de red a su descarga). El encargo permite otras herramientas; la extracción es técnica, reproducible y sin retoque del arte: `tools/arte/preparar-art-map-07.py` (Pillow, NumPy, SciPy). No se han generado PXO; los PNG son exportaciones directas del original recortado y escalado.
- **Clave verde por componentes.** Es fondo el verde de clave conectado con el exterior y los huecos interiores (ventanas, arcos, cadenas) cuyo color es el de la clave (b/g < 0,40 y r/g < 0,42 de mediana). Los cristales esmeralda de los santuarios (b/g ≈ 0,5–0,6), las setas turquesa y el musgo iluminado se conservan: 1 747 píxeles protegidos en el santuario del Bosque, 543 en el de Ceniza (vitral) y 1 000 en el del Abismo.
- **Bordes.** Banda de desmezcla de 5 px, alfa duro (sin semitransparencias ni halos), descontaminación final del contorno; residuo de clave en contorno = 0 en los 30 recursos (comprobado por el script). Dos manchas de humo verdoso (forja y descanso de Ceniza) se corrigen con máscaras locales registradas en el script.
- **Normalización.** Anclajes de la losa medidos sobre la máscara (fila más alta de anchura máxima del cuerpo de la plataforma, sin cadenas ni raíces), escala uniforme a 384 px, proporciones originales, recorte al contenido con 2 px técnicos.
- **Fondos y escenarios.** Resolución original sin recortes (no tenían márgenes ajenos a la ilustración). JPEG progresivo 4:4:4: la primera calidad entre 90, 92 y 94 con PSNR ≥ 40 dB y al menos un 20 % más ligera.
- **Revisión.** Hojas de control sobre fondo oscuro y magenta en `capturas/recursos/` (ampliar para ver contornos).

## 5. Archivos y componentes modificados

| Archivo | Cambio |
| --- | --- |
| `src/game/stageKit.ts` (nuevo) | Tipos y utilidades comunes de los escenarios (antes en `stages.ts`). `StageDef` añade `zone`, `holes` (zonas no pisables) y `ambience.fogRgb`. |
| `src/game/stageZones.ts` (nuevo, generado) | Los 15 escenarios de las Zonas 2–4. Generado por `tools/arte/calibrar-escenarios-art-map-07.py`. |
| `src/game/stages.ts` | Las cinco salas de la Zona 1 declaran `zone: 0`; `STAGES` incluye las 15 nuevas; el pavimento descarta las casillas de `holes`; `stageRoom` lleva la zona del escenario. |
| `src/game/stageAssign.ts` | `ZONE_STAGE_ROLES` (normal, élite y jefe por zona; la Zona 1 conserva su reparto), `zoneStages`, y `stageCandidates` limitado a la zona del combate (relevo por capacidad sin salir de la zona). |
| `src/game/run.ts` | El laboratorio de una sala usa la guarnición de la zona del escenario. Nada más: `buildFight`, recompensas, balance y guardado sin cambios. |
| `src/render/stageArt.ts` | Niebla del color de cada escenario (la de las Catacumbas idéntica a la anterior) y `preloadStages` (carga anticipada de la zona y liberación de las demás). |
| `src/ui/mapZones.ts` (nuevo) | Arte del mapa por zona, unión de anclajes y correspondencia tipo de sala → diorama. |
| `src/ui/mapZoneLayout.json` (nuevo, generado) | Tamaños y anclajes de los 33 recursos nuevos del mapa. |
| `src/ui/mapEnvironment.ts` | Monta el mapa ambiental en las cuatro zonas con su fondo y sus dioramas; carga anticipada de los escenarios de la zona y, ante el jefe, del mapa de la zona siguiente. |
| `src/ui/mapEnvironment.css` | Atmósfera (niebla y viñeta) y luz ambiental de navegación por zona (`data-zone`). El sello turquesa es común. |
| `src/ui/panels.ts` | El acceso «Mapa del acto» se oculta en el mapa ambiental de cualquier zona (antes sólo en la 1). |
| `public/map/zones/`, `public/stages/<15 ids>/` | Recursos optimizados. |
| `tools/arte/preparar-art-map-07.py`, `calibrar-escenarios-art-map-07.py`, `validar-art-map-07.cjs` | Preparación, calibración y validación reproducibles (ver `tools/arte/LEEME.md`). |
| `tests/escenarios.test.ts`, `tests/art_map_07.test.ts` (nuevo) | Asignación por zona, jefes en su sala, pavimento conexo, distancias iniciales, oclusores, capacidad de jefes, partidas anteriores, mapas por zona. |
| `AGENTS.md` | Mapa del código con los módulos nuevos. |

No se ha tocado el motor de combate, la IA, los hechizos, las recompensas, el balance, la metaprogresión, Supabase ni el HUD de combate de ART.UI.09.1.

## 6. Asignación de escenarios (ART.MAP.07.3)

| Zona | Normal | Élite | Jefe |
| --- | --- | --- | --- |
| 1 | osario, capilla, cripta, mazmorras | mazmorras, osario, capilla | santuario |
| 2 | bosque_claro, bosque_hondonada, bosque_templo, bosque_nido | bosque_claro, bosque_templo, bosque_nido, bosque_corazon | bosque_corazon (Madre Raíz y Cazador) |
| 3 | ceniza_plaza, ceniza_forja, ceniza_catedral, ceniza_falla | ceniza_plaza, ceniza_forja, ceniza_catedral, ceniza_trono | ceniza_trono (Rey Calcinado y Fundidora) |
| 4 | abismo_umbral, abismo_entranas, abismo_santuario, abismo_prision | abismo_umbral, abismo_santuario, abismo_prision, abismo_corazon | abismo_corazon (Devorador de Runas y Eco) |

- Elección por hash de la semilla, zona, paso, combate y tipo: no consume el azar de la expedición; en cooperativo la calcula el anfitrión y viaja en el `RunState` (el combate guarda `stage`).
- Si el reparto no cabe con holgura (ocupación 0,2) se pasa a la sala más amplia de la misma zona; nunca a otra zona ni a un tablero generado. Emboscadas, acontecimientos con combate, salas creadas, reto diario y arena siguen las mismas reglas.
- **Partidas anteriores:** un combate en curso guardado con una sala de las Catacumbas en las Zonas 2–4 se conserva tal cual (sin moverlo a mitad de combate); el siguiente combate ya usa las salas de su zona. Los combates del tablero clásico (anteriores a POC.04) siguen migrando con `relocateCombat`, ahora a una sala de su zona. Sin cambios de esquema de guardado.

## 7. Configuración de cada escenario (ART.MAP.07.4 y 07.5)

Rejilla en píxeles de la ilustración (ancho × alto del rombo). «Pisables» = casillas del tablero; «libres» = sin obstáculo; capacidad = libres × 0,2. Obstáculos marcados «visión libre*» deberían dejar ver, pero el motor sólo tiene obstáculos completos y no se añaden reglas (igual que en la Zona 1). Imágenes de control en `capturas/calibracion/`.

### Zona 2 · El Bosque Corrompido

#### El Claro de las Raíces (`bosque_claro`)

| Campo | Valor |
| --- | --- |
| Uso | normal, élite |
| Rejilla | casilla 102×50 px, origen (690, 492.5); tablero 13×12; figura 1.16 |
| Casillas | 107 pisables · 107 libres · capacidad 21 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | ninguno (superficie abierta) |
| Oclusores | arcos góticos (primer plano); pilar caído (primer plano); pilar inclinado (primer plano); pilar roto (primer plano) |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 4 luces; niebla 0.08 «70,120,90»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 107/107, HUD 0 · 1600x900: 107/107, HUD 0 · 1280x720: 107/107, HUD 0 |
| Combate real 1920 | victoria en ronda 4; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 57.8 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### La Hondonada Pútrida (`bosque_hondonada`)

| Campo | Valor |
| --- | --- |
| Uso | normal |
| Rejilla | casilla 100×49 px, origen (901.2, 468.6); tablero 10×12; figura 1.14 |
| Casillas | 76 pisables · 73 libres · capacidad 14 |
| Agujeros / exclusiones | 1 / 2 |
| Obstáculos | pata izquierda del arco (1); pata derecha del arco (1); ruinas de la izquierda (1) |
| Oclusores | arco en ruinas; columna delantera (primer plano) |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 6 luces; niebla 0.14 «60,140,120»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 76/76, HUD 0 · 1600x900: 76/76, HUD 0 · 1280x720: 76/76, HUD 0 |
| Combate real 1920 | victoria en ronda 4; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 57.4 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### El Templo Engullido (`bosque_templo`)

| Campo | Valor |
| --- | --- |
| Uso | normal, élite |
| Rejilla | casilla 100×49.4 px, origen (707.6, 496.6); tablero 14×11; figura 1.14 |
| Casillas | 96 pisables · 94 libres · capacidad 18 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | árbol de la columnata (2) |
| Oclusores | árbol; columna izquierda; columna delantera (primer plano) |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 3 luces; niebla 0.08 «70,120,90»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 96/96, HUD 0 · 1600x900: 96/96, HUD 0 · 1280x720: 96/96, HUD 0 |
| Combate real 1920 | victoria en ronda 4; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 58 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### El Nido de la Tejedora (`bosque_nido`)

| Campo | Valor |
| --- | --- |
| Uso | normal, élite |
| Rejilla | casilla 100×50 px, origen (718.7, 442.4); tablero 13×10; figura 1.14 |
| Casillas | 93 pisables · 89 libres · capacidad 17 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | tronco caído con telarañas (2, visión libre*); tronco caído (2, visión libre*) |
| Oclusores | tronco delantero (primer plano); tocón con telarañas |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 3 luces; niebla 0.1 «80,120,100»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 93/93, HUD 0 · 1600x900: 93/93, HUD 0 · 1280x720: 93/93, HUD 0 |
| Combate real 1920 | victoria en ronda 4; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 58.5 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### El Corazón del Bosque (`bosque_corazon`)

| Campo | Valor |
| --- | --- |
| Uso | élite, jefe |
| Rejilla | casilla 100×48 px, origen (709.2, 532.1); tablero 16×16; figura 1.14 |
| Casillas | 139 pisables · 139 libres · capacidad 27 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | ninguno (superficie abierta) |
| Oclusores | menhir izquierdo; menhir derecho; cristales |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 6 luces; niebla 0.08 «90,70,130»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 139/139, HUD 0 · 1600x900: 139/139, HUD 0 · 1280x720: 139/139, HUD 0 |
| Combate real 1920 | victoria en ronda 4; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 58.1 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

### Zona 3 · Las Ruinas de Ceniza

#### La Plaza Calcinada (`ceniza_plaza`)

| Campo | Valor |
| --- | --- |
| Uso | normal, élite |
| Rejilla | casilla 106×51.4 px, origen (694.6, 580.2); tablero 16×16; figura 1.21 |
| Casillas | 136 pisables · 131 libres · capacidad 26 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | muro bajo derruido (2, visión libre*); brasero sobre pedestal (1); columna rota (1); cristal (1) |
| Oclusores | columna rota; brasero sobre pedestal; cristal |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 8 luces; niebla 0.06 «120,80,70»; motas sí |
| Ratón ↔ casilla y HUD | 1920x1080: 136/136, HUD 0 · 1600x900: 136/136, HUD 0 · 1280x720: 136/136, HUD 0 |
| Combate real 1920 | victoria en ronda 10; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 58 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### La Forja de los Condenados (`ceniza_forja`)

| Campo | Valor |
| --- | --- |
| Uso | normal, élite |
| Rejilla | casilla 121×60.4 px, origen (433, 685.5); tablero 13×12; figura 1.38 |
| Casillas | 99 pisables · 91 libres · capacidad 18 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | máquina de vapor (4); cajas y barriles (1); yunque y banco (1); torre de la grúa (1); tablones y cajas (1) |
| Oclusores | torre de la grúa; máquina de vapor |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 5 luces; niebla 0.05 «120,80,70»; motas sí |
| Ratón ↔ casilla y HUD | 1920x1080: 99/99, HUD 0 · 1600x900: 99/99, HUD 0 · 1280x720: 99/99, HUD 0 |
| Combate real 1920 | victoria en ronda 7; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 58.3 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### La Catedral de Ceniza (`ceniza_catedral`)

| Campo | Valor |
| --- | --- |
| Uso | normal, élite |
| Rejilla | casilla 113×55.4 px, origen (960, 548.3); tablero 12×12; figura 1.29 |
| Casillas | 81 pisables · 74 libres · capacidad 14 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | bancos (2, visión libre*); sarcófago (2, visión libre*); estatua (1); banco del pasillo (1, visión libre*); sarcófago delantero (1, visión libre*) |
| Oclusores | estatua; columna de la nave |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 7 luces; niebla 0.07 «90,70,120»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 81/81, HUD 0 · 1600x900: 81/81, HUD 0 · 1280x720: 81/81, HUD 0 |
| Combate real 1920 | victoria en ronda 12; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 57.8 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### La Falla Ardiente (`ceniza_falla`)

| Campo | Valor |
| --- | --- |
| Uso | normal |
| Rejilla | casilla 109×55.6 px, origen (567.5, 387); tablero 11×11; figura 1.24 |
| Casillas | 87 pisables · 80 libres · capacidad 16 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | ruinas centrales (6); pilar roto (1) |
| Oclusores | columnas en ruinas; arco delantero (primer plano) |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 7 luces; niebla 0.05 «140,70,50»; motas sí |
| Ratón ↔ casilla y HUD | 1920x1080: 87/87, HUD 0 · 1600x900: 87/87, HUD 0 · 1280x720: 87/87, HUD 0 |
| Combate real 1920 | victoria en ronda 8; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 57.9 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### El Trono Calcinado (`ceniza_trono`)

| Campo | Valor |
| --- | --- |
| Uso | élite, jefe |
| Rejilla | casilla 94.5×46.35 px, origen (578.8, 572.4); tablero 12×14; figura 1.08 |
| Casillas | 103 pisables · 94 libres · capacidad 18 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | escombros (2); columna caída (4); brasero (1); verja rota (2, visión libre*) |
| Oclusores | pilar derecho; columna rota delantera (primer plano); pilar delantero (primer plano) |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 7 luces; niebla 0.05 «120,80,70»; motas sí |
| Ratón ↔ casilla y HUD | 1920x1080: 103/103, HUD 0 · 1600x900: 103/103, HUD 0 · 1280x720: 103/103, HUD 0 |
| Combate real 1920 | victoria en ronda 10; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 57.9 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

### Zona 4 · El Abismo

#### El Umbral del Abismo (`abismo_umbral`)

| Campo | Valor |
| --- | --- |
| Uso | normal, élite |
| Rejilla | casilla 102×50 px, origen (590.3, 625.9); tablero 14×14; figura 1.16 |
| Casillas | 132 pisables · 124 libres · capacidad 24 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | muro derruido (3); pilares rotos (3); pedestal (1); cráter (1) |
| Oclusores | pedestal; pilares rotos |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 4 luces; niebla 0.06 «70,90,160»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 132/132, HUD 0 · 1600x900: 132/132, HUD 0 · 1280x720: 132/132, HUD 0 |
| Combate real 1920 | derrota en ronda 7; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 57.8 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### Las Entrañas del Vacío (`abismo_entranas`)

| Campo | Valor |
| --- | --- |
| Uso | normal |
| Rejilla | casilla 115×58.6 px, origen (789.9, 585.7); tablero 16×16; figura 1.31 |
| Casillas | 145 pisables · 138 libres · capacidad 27 |
| Agujeros / exclusiones | 1 / 0 |
| Obstáculos | excrecencia del vacío (4); fragmentos flotantes (1); brote de sombra (2) |
| Oclusores | excrecencia del vacío; fragmentos flotantes |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 4 luces; niebla 0.05 «110,70,160»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 145/145, HUD 0 · 1600x900: 145/145, HUD 0 · 1280x720: 145/145, HUD 0 |
| Combate real 1920 | derrota en ronda 5; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 57.9 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### El Santuario de la Distorsión (`abismo_santuario`)

| Campo | Valor |
| --- | --- |
| Uso | normal, élite |
| Rejilla | casilla 97.5×48.75 px, origen (858.5, 513); tablero 16×16; figura 1.11 |
| Casillas | 132 pisables · 127 libres · capacidad 25 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | obelisco (2); obelisco caído (1); cristales (2, visión libre*) |
| Oclusores | obelisco; obelisco caído |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 4 luces; niebla 0.05 «90,70,170»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 132/132, HUD 0 · 1600x900: 132/132, HUD 0 · 1280x720: 132/132, HUD 0 |
| Combate real 1920 | derrota en ronda 5; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 57.1 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### La Prisión de los Olvidados (`abismo_prision`)

| Campo | Valor |
| --- | --- |
| Uso | normal, élite |
| Rejilla | casilla 127×62.8 px, origen (602.5, 623.5); tablero 12×12; figura 1.45 |
| Casillas | 91 pisables · 85 libres · capacidad 17 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | pilar rúnico (2); pilar rúnico del fondo (3); ancla encadenada (1, visión libre*) |
| Oclusores | pilar rúnico; pilar rúnico del fondo |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 4 luces; niebla 0.05 «120,60,110»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 91/91, HUD 0 · 1600x900: 91/91, HUD 0 · 1280x720: 91/91, HUD 0 |
| Combate real 1920 | derrota en ronda 5; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 58.2 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

#### El Corazón del Abismo (`abismo_corazon`)

| Campo | Valor |
| --- | --- |
| Uso | élite, jefe |
| Rejilla | casilla 87×37.8 px, origen (687.5, 536.9); tablero 22×22; figura 1.12 |
| Casillas | 279 pisables · 279 libres · capacidad 55 |
| Agujeros / exclusiones | 0 / 0 |
| Obstáculos | ninguno (superficie abierta) |
| Oclusores | cristales delanteros (primer plano) |
| Inicios | 6 de héroe (4 jugadores + 2 de colocación); guarnición de prueba a ≥ 4 casillas |
| Luces y ambiente | 5 luces; niebla 0.05 «110,70,170»; motas no |
| Ratón ↔ casilla y HUD | 1920x1080: 279/279, HUD 0 · 1600x900: 279/279, HUD 0 · 1280x720: 279/279, HUD 0 |
| Combate real 1920 | derrota en ronda 7; movimiento con clic ✔; fin de turno ✔; «Repetir» ✔; 58.3 FPS (p95 16.8 ms) |
| Combate real 1280 | derrota; cambio de resolución en caliente sin casillas tapadas |
| Estado | **Integrado y validado** |

Los cinco escenarios de la Zona 1 conservan su configuración; su validación se repite en §9 como prueba de no regresión.

**Criterios de calibración.** Donde el suelo tiene juntas regulares (Plaza, Forja, Catedral, Falla, Prisión, Umbral, Entrañas) la casilla coincide con la losa medida por correlación. En empedrados irregulares y tierra (Bosque) la casilla mide ≈ 100 px con la pendiente medida. En el Trono y el Santuario de la Distorsión la casilla es 1,5 losas para dar al jefe y a las élites una superficie amplia; en el Corazón del Abismo coincide con la losa (87 px) y la figura se fija en 1,12 para no empequeñecer a los personajes. La figura del resto sigue `figFor` (Zona 1): 1,08–1,45.

**Oclusión.** Columnas, pilares, árboles, menhires, estatuas, braseros, maquinaria y cristales del tercio medio tienen su silueta recortada de la ilustración y su casilla de profundidad: el personaje pasa por delante o por detrás. Las piezas del borde inferior (pilares caídos, arcos, troncos, cristales) están siempre delante. Ningún personaje desaparece: la capa se vuelve translúcida (0,4 / 0,72) si tapa a una unidad (sistema de POC.01, sin cambios).

## 8. Mapas de ruta (ART.MAP.07.2)

| Zona | Resolución | Tema | Salas (DOM / grafo) | Dioramas cargados | Fondo | Solapes | Salas accesibles bajo el HUD | Selección con clic |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1920x1080 | catacumbas | 15 / 15 | 15 | ✔ | 0 | 0 de 1 | combat → combate en mazmorras |
| 1 | 1600x900 | catacumbas | 15 / 15 | 15 | ✔ | 0 | 0 de 1 | combat → combate en mazmorras |
| 1 | 1280x720 | catacumbas | 15 / 15 | 15 | ✔ | 0 | 0 de 1 | combat → combate en mazmorras |
| 2 | 1920x1080 | bosque | 22 / 22 | 22 | ✔ | 0 | 0 de 3 | elite → combate en bosque_corazon |
| 2 | 1600x900 | bosque | 22 / 22 | 22 | ✔ | 0 | 0 de 3 | elite → combate en bosque_corazon |
| 2 | 1280x720 | bosque | 22 / 22 | 22 | ✔ | 0 | 0 de 3 | elite → combate en bosque_corazon |
| 3 | 1920x1080 | ceniza | 26 / 26 | 26 | ✔ | 0 | 0 de 4 | elite → combate en ceniza_catedral |
| 3 | 1600x900 | ceniza | 26 / 26 | 26 | ✔ | 0 | 0 de 4 | elite → combate en ceniza_catedral |
| 3 | 1280x720 | ceniza | 26 / 26 | 26 | ✔ | 0 | 0 de 4 | elite → combate en ceniza_catedral |
| 4 | 1920x1080 | abismo | 21 / 21 | 21 | ✔ | 0 | 0 de 4 | desconocido → acontecimiento |
| 4 | 1600x900 | abismo | 21 / 21 | 21 | ✔ | 0 | 0 de 4 | desconocido → acontecimiento |
| 4 | 1280x720 | abismo | 21 / 21 | 21 | ✔ | 0 | 0 de 4 | desconocido → acontecimiento |

La distribución y la generación de rutas no cambian (mismo `composeMap`, mismo grafo). Los dioramas nuevos tienen la misma losa (384 px) y una altura de 327–514 px, dentro de la envolvente de la Zona 1 (332–513), así que la composición reserva el mismo espacio y no hay solapes ni invasión de filas. El jefe se dibuja ×1,18 como en la Zona 1. No hay puentes: la conexión entre salas es la navegación luminosa (sello, pulso, partículas, vista previa de destinos).

Capturas en `capturas/mapas/`: inicio de cada zona en las tres resoluciones, recorrido completo y sala enfocada con sus destinos.

## 9. Resultados por resolución

| Comprobación | 1920×1080 | 1600×900 | 1280×720 |
| --- | --- | --- | --- |
| Casillas señaladas correctamente por el ratón (20 escenarios) | 2287 / 2287 | 2287 / 2287 | 2287 / 2287 |
| Casillas bajo el HUD | 0 | 0 | 0 |
| Mapas: salas accesibles visibles y pulsables | 4 / 4 zonas | 4 / 4 | 4 / 4 |
| Errores de página | 0 | 0 | 0 |

El HUD de ART.UI.09.1 no se ha modificado: barra superior, vida, retratos, iniciativa, reliquias, PA/PM/escudo, recursos de los ocho héroes, hechizos, estados, fin de turno, registro y ventanas funcionan igual sobre los escenarios nuevos (sus paneles son opacos). Comprobada la legibilidad sobre los escenarios luminosos del Abismo y los oscuros de Ceniza en las capturas.

## 10. Rendimiento (ART.MAP.07.7)

Chrome sin cabeza con renderizado por software, `vite` de desarrollo: las mismas condiciones que ART.MAP.POC.02–04 (referencia Zona 1: 58–58,6 FPS en combate).

| Escenario | FPS en combate | p95 | > 33 ms | FPS en reposo |
| --- | --- | --- | --- | --- |
| osario | 58 | 16.8 ms | 10 de 943 | 59.8 |
| capilla | 56.7 | 16.8 ms | 17 de 732 | 59.8 |
| cripta | 58.1 | 16.8 ms | 9 de 746 | 60 |
| mazmorras | 58.6 | 16.8 ms | 9 de 1108 | 60 |
| santuario | 57.9 | 16.8 ms | 25 de 2305 | 59.8 |
| bosque_claro | 57.8 | 16.8 ms | 17 de 1420 | 60 |
| bosque_hondonada | 57.4 | 16.8 ms | 18 de 1264 | 60 |
| bosque_templo | 58 | 16.8 ms | 17 de 1335 | 59.8 |
| bosque_nido | 58.5 | 16.8 ms | 13 de 1467 | 60 |
| bosque_corazon | 58.1 | 16.8 ms | 18 de 1455 | 60 |
| ceniza_plaza | 58 | 16.8 ms | 25 de 2316 | 60 |
| ceniza_forja | 58.3 | 16.8 ms | 19 de 2172 | 60 |
| ceniza_catedral | 57.8 | 16.8 ms | 27 de 2452 | 60 |
| ceniza_falla | 57.9 | 16.8 ms | 25 de 2071 | 60 |
| ceniza_trono | 57.9 | 16.8 ms | 22 de 2239 | 60 |
| abismo_umbral | 57.8 | 16.8 ms | 26 de 2113 | 60 |
| abismo_entranas | 57.9 | 16.8 ms | 14 de 1142 | 60 |
| abismo_santuario | 57.1 | 16.8 ms | 24 de 1447 | 60 |
| abismo_prision | 58.2 | 16.8 ms | 9 de 1146 | 60 |
| abismo_corazon | 58.3 | 16.8 ms | 26 de 2199 | 60 |

- Rango en combate: 56,7–58,6 FPS (todos los escenarios, incluidos los de la Zona 1 en esta misma ejecución); en reposo 59,8–60.
- **Carga:** con el mapa a la vista se preparan, en un momento libre del navegador, los cinco escenarios de la zona (sus capas de oclusión se recortan al cargar) y se liberan los de otras zonas: como mucho cinco ilustraciones decodificadas más la del combate en curso. Ante la sala del jefe se piden el fondo y los dioramas de la zona siguiente, para que el descenso no muestre un fondo vacío. Peso por zona: ≈ 2,8 MiB de dioramas y fondo, 1,5–1,9 MiB de escenarios.
- Sin filtros nuevos en el combate; el mapa usa los mismos filtros de estado que la Zona 1. Los fondos son estáticos.
- No se ha medido memoria de GPU ni tiempos de carga en red real (servidor local); el consumo de memoria se acota por diseño (caché limitada a la zona).

## 11. Compatibilidad y multijugador (ART.MAP.07.8)

- **Cooperativo 2** (élite, 2 jugadores, transporte local): anfitrión e invitado en `bosque_corazon`, misma configuración táctica (tamaño, obstáculos, vacíos) ✔; posiciones y vida sincronizadas ✔; reconexión del invitado con la misma sala y posiciones ✔.
- **Cooperativo 3** (élite, 2 jugadores, transporte local): anfitrión e invitado en `ceniza_trono`, misma configuración táctica (tamaño, obstáculos, vacíos) ✔; posiciones y vida sincronizadas ✔; reconexión del invitado con la misma sala y posiciones ✔.
- **Cooperativo 4** (élite, 2 jugadores, transporte local): anfitrión e invitado en `abismo_corazon`, misma configuración táctica (tamaño, obstáculos, vacíos) ✔; posiciones y vida sincronizadas ✔; reconexión del invitado con la misma sala y posiciones ✔.
- **Partida anterior:** combate de la Zona 3 guardado en `osario` → se carga sin cambios (✔) y se juega hasta el final (derrota); el siguiente combate va a `ceniza_catedral`. Guardar y cargar a mitad de un combate de la Zona 2 conserva estado y sala (`bosque_corazon`) ✔.
- **Expedición completa por la interfaz** (Bárbaro reforzado para recorrer el contenido, enemigos a 1 de vida: valida recorrido, no balance): 22 combates, resultado **victoria**. Zonas y salas: Z1 elite → capilla; Z1 boss → santuario; Z2 boss → bosque_corazon; Z3 boss → ceniza_trono; Z4 boss → abismo_corazon. Transiciones entre las cuatro zonas, victoria, recompensas y regreso al mapa sin errores de página.
- Grupos de 1 a 4 jugadores en todas las zonas y tipos de encuentro (prueba `escenarios.test.ts`); jefes de las Zonas 2–4 con 4 jugadores y 2 aliados caben en su sala.
- No se ha cambiado balance, estadísticas, hechizos, recompensas ni reglas.

## 12. Limitaciones pendientes

- Las colecciones de las Zonas 2–4 no incluyen diorama de **tesoro**: esas salas usan la plataforma neutra de su zona con su rótulo (como jaula, altar, senda de sangre y pasaje secreto en todas las zonas). Si se quiere un tesoro propio, hace falta un original por zona (400 px de losa, misma plataforma).
- Pixelorama no estaba disponible: no hay PXO de los recursos nuevos (la extracción es técnica y reproducible por script).
- Obstáculos bajos (troncos caídos, bancos, sarcófagos, ancla, verja, cristales) se registran como «visión libre» pero el motor los juega como obstáculo completo, igual que en la Zona 1: no se han añadido reglas.
- Los oclusores son polígonos trazados sobre la ilustración (2–4 por escenario); un ajuste fino de silueta a 4× puede mejorar algún contorno sin cambiar la lógica.
- Rendimiento medido en renderizado por software en un entorno sin GPU; la validación cooperativa usa el transporte local (BroadcastChannel), no una sala de Supabase.
- Un combate de las Zonas 2–4 que estuviera en curso al actualizar termina en su sala de las Catacumbas (decisión de compatibilidad); los siguientes ya usan su zona.
- Los fondos son estáticos; la animación ambiental es una fase posterior.

## 13. Errores preexistentes y regresiones

- **Suite completa antes:** 21 archivos y 46 pruebas fallidas (+ `tests/iso.test.ts` que no carga: `addEventListener` en `sfx.ts`). **Después:** los mismos 46 fallos, idénticos uno a uno (`resultados/pruebas_antes.txt`, `pruebas_despues.txt`); 1 059 correctas (+6 nuevas).
- **Detectados y corregidos durante la fase:** (1) la Hondonada dejaba dos casillas aisladas entre la charca y el borde: el generador excluye ahora los fragmentos inalcanzables y la prueba lo exige; (2) la niebla se cacheaba con la altura del primer escenario: ahora por color y altura; (3) el botón «Mapa del acto» y el atajo del mapa estaban ligados a la Zona 1: ahora a cualquier zona con mapa ambiental; (4) las pruebas de escenarios suponían que todas las zonas jugaban en las cinco salas de las Catacumbas: actualizadas al nuevo reparto; (5) `tests/art_map_07.test.ts` importaba `node:fs` sin la anotación del repositorio y rompía `tsc`: corregido.
- **Regresiones en la Zona 1:** ninguna. Mismo reparto, misma niebla, mismas salas; validadas otra vez sus 5 salas en 3 resoluciones y en combate real.

## 14. Capturas

- `capturas/mapas/`: los cuatro mapas de ruta (1920×1080, 1600×900, 1280×720, recorrido completo y sala enfocada).
- `capturas/escenarios/`: los 20 escenarios a 1920×1080 y los 15 nuevos a 1280×720, en combate real (laboratorio con 4 héroes).
- `capturas/calibracion/`: rejilla, pavimento, obstáculos, inicios y oclusores de los 15 escenarios nuevos.
- `capturas/combate/`: final de combate real en cada escenario nuevo; `capturas/expedicion/`: entrada de cada zona y combates de jefe de la expedición completa; `capturas/coop/`, `capturas/guardado/`, `capturas/recursos/`.

## 15. Reproducción

```bash
python3 -I tools/arte/preparar-art-map-07.py <originales> .      # recursos (ART.MAP.07.1)
python3 -I tools/arte/calibrar-escenarios-art-map-07.py --revision /tmp/rev   # src/game/stageZones.ts
npm run build && npx vitest run tests/escenarios.test.ts tests/art_map_07.test.ts
npx vite --port 5199 & node tools/arte/validar-art-map-07.cjs http://localhost:5199/ /tmp/validacion
```
