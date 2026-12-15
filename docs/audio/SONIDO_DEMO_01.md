# AUDIO.DEMO.01 — Inventario de producción sonora

Estado: **diseño de slots; aún sin muestras Soundza descargadas ni aprobadas**.
La skill de Soundza se encuentra en `.claude/skills/soundza/SKILL.md`.

## Contexto técnico verificado

- `src/audio/sfx.ts`: Web Audio con efectos sintetizados y `playEvents(events)`.
- Música existente: 11 pistas MP3 en `public/music/`; no reemplazarlas sin aprobación.
- Respetar `toggleMute`, `setMusicVolume`, `duckMusic`, desbloqueo por interacción, sincronía del combate y cooperativo.
- Conservar audio sintético como fallback hasta integrar archivos reales seleccionados.

## P0 — Demo jugable, primer lote de 18 slots

| Slot | Evento real en código | Intención sonora / búsqueda Soundza | Duración objetivo |
| --- | --- | --- | --- |
| ui_click | `sfx.click` | `dark fantasy subtle stone button click` | 0.1–0.3 s |
| my_turn | `sfx.myTurn` | `fantasy turn start soft chime` | 0.4–0.8 s |
| move_step | `move` | `armored footsteps stone dungeon soft` (3–5 variantes) | 0.15–0.4 s |
| cast_arcane | `cast` | `dark fantasy magical spell cast whoosh` | 0.3–0.8 s |
| cast_rune | `cast` con `runeVisual` | `ancient rune magic activate stone resonance` | 0.3–1.2 s |
| melee_hit | `damage` | `fantasy melee sword hit armor` | 0.15–0.4 s |
| critical_hit | `damage` con `crit` | `heavy fantasy critical impact metallic` | 0.2–0.6 s |
| heal | `heal` | `healing magic warm sparkle` | 0.5–1.0 s |
| shield | `shield` | `magic shield protective shimmer` | 0.4–0.9 s |
| death | `death` | `fantasy enemy defeat dissolve smoke` | 0.4–1.3 s |
| explosion | `explode`, `runeContact burst` | `deep magical explosion low boom` | 0.4–1.0 s |
| teleport | `blink` | `magical shadow teleport whoosh` | 0.2–0.7 s |
| trap | `trap`, `snare` | `metal trap snap chain` | 0.2–0.6 s |
| summon | `summon` | `necromancy summon magical portal` | 0.5–1.3 s |
| boss_enter | `bossEnter` | `dark fantasy boss arrival deep ominous impact` | 1–3 s |
| boss_phase | `phase` | `boss transformation dark magical surge` | 1–2 s |
| victory | `sfx.win`, `over:win` | `dark fantasy victory short orchestral sting` | 1–3 s |
| defeat | `sfx.lose`, `over:lose` | `dark fantasy defeat sombre sting` | 1–3 s |

## P1 — Identidad por clase y mecanismos

- **Bárbaro**: golpe pesado, embestida, furia, grito.
- **Carcelero**: cadenas, linterna espectral, cosecha de almas.
- **Hechicera Zorro**: fuego zorruno, engaño, encanto.
- **Tejedora**: aparición, empuje, colisión y detonación de esferas.
- **Acechador**: shuriken, aparición de sombra, marca mortal.
- **Arquero**: tensado, vuelo de flecha, impacto, trampa.
- **Pistolero arcano**: recarga de tambor, giro, disparos y ruptura de runas (el código ya distingue `p2_*`).
- **Arquitecto Rúnico**: activación de glifos, enlaces, circuitos y barreras.

## P2 — Ambientes y detalles

- Catacumbas: goteos, aire subterráneo, cadenas y ecos.
- Bosque Corrompido: viento húmedo, ramas, insectos distorsionados.
- Ruinas de Ceniza: brasas, fragua, piedra derrumbándose.
- Abismo: resonancia distante, drones etéreos y ecos rúnicos.
- Interfaces: abrir mapa/inventario, equipar, oro, error, recompensa, santuario, descanso, tienda.
- Jefes: identidad por criatura y transición de fase.

## Criterios de integración

1. Buscar en Soundza antes de generar nuevos sonidos. Presentar previsualizaciones al director para seleccionar. No confundir la URL de preview con archivo final.
2. Descargar únicamente los seleccionados; registrar ID, URL fuente, licencia, tipo de generación y nombre de archivo en `public/sounds/manifest.json` cuando existan.
3. Integrar archivos en el administrador de sonido actual conservando fallback, evitando efectos duplicados en ráfagas y respetando el volumen.
4. Ajustar sincronización de golpes al momento real de impacto, especialmente animación de desplazamiento de 380 ms.
5. Validar build `npm run build` y comprobar manualmente sonido, mute, cambios de escena y sesiones cooperativas.

**Bloqueo externo actual:** falta conexión autenticada al servidor Soundza MCP para descargar/generar; el skill en el repositorio por sí solo no habilita sus herramientas.
