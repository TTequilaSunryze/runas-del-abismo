# AUDIO.DEMO.01 — Inventario de producción sonora

Estado: **candidatos localizados e integración preparada; recomendados seleccionados para una prueba en juego; aún sin descargar ni aprobar tras escucharlos**.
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

## Candidatos del lote P0 (15-12-2026)

Elegidos por título, duración y descripción, **sin escucharlos**. El primero de cada fila es el recomendado.

| Slot | Candidatos |
| --- | --- |
| `ui_click` | [Click Snap](https://soundza.com/sound/click-snap) (0.3 s) |
| `my_turn` | [Fantasy Crystal Chime](https://soundza.com/sound/fantasy-crystal-chime) (1.27 s) · [Gentle Harp Notification 3 (IA)](https://soundza.com/sound/gentle-harp-notification-3) (1.84 s) |
| `move_step` | [Stone Step](https://soundza.com/sound/stone-step) (0.29 s) · [Footstep 7](https://soundza.com/sound/footstep-7) (0.24 s) · [Armor Step 4](https://soundza.com/sound/armor-step-4) (0.25 s) |
| `cast_arcane` | [Magic Spell 6](https://soundza.com/sound/magic-spell-6) (1.11 s) · [Fast Magic Spell Cast](https://soundza.com/sound/fast-magic-spell-cast) (1.62 s) · [Fire Spell 7](https://soundza.com/sound/fire-spell-7) (0.65 s) |
| `cast_rune` | [Deep Spell Cast](https://soundza.com/sound/deep-spell-cast) (0.86 s) · [Magic Spell 5](https://soundza.com/sound/magic-spell-5) (1.44 s) · [Magic Spell 3](https://soundza.com/sound/magic-spell-3) (1.82 s) |
| `melee_hit` | [Sword Impact on Armor](https://soundza.com/sound/sword-impact-on-armor) (0.32 s) · [Sword Impact Metal](https://soundza.com/sound/sword-impact-metal) (0.42 s) · [Sword Clash 4](https://soundza.com/sound/sword-clash-4) (0.92 s) |
| `critical_hit` | [Heavy Sword Impact](https://soundza.com/sound/heavy-sword-impact) (1.3 s) · [Epic Sword Clang](https://soundza.com/sound/epic-sword-clang-2) (1.58 s) · [Cinematic Impact Hit](https://soundza.com/sound/cinematic-impact-hit) (1.89 s) |
| `heal` | [Healing Spell Cast](https://soundza.com/sound/healing-spell-cast) (1.23 s) · [Healing Chime](https://soundza.com/sound/healing-chime) (0.68 s) · [Magical Heal Chime](https://soundza.com/sound/magical-heal-chime) (0.57 s) |
| `shield` | [Dark Magic Barrier](https://soundza.com/sound/dark-magic-barrier) (1.33 s) · [Spell Cast Buff](https://soundza.com/sound/spell-cast-buff) (1.69 s) |
| `death` | [Wraith Death](https://soundza.com/sound/wraith-death) (0.82 s) · [Medium Monster Death](https://soundza.com/sound/medium-monster-death) (0.9 s) · [Creature Die 1](https://soundza.com/sound/creature-die-1) (1.06 s) |
| `explosion` | [Fireball Explosion](https://soundza.com/sound/fireball-explosion) (1.08 s) · [Fireball Impact](https://soundza.com/sound/fireball-impact) (1.63 s) · [Magic Projectile Impact](https://soundza.com/sound/magic-projectile-impact) (1.94 s) |
| `teleport` | [Shade Sound 14](https://soundza.com/sound/shade-sound-14) (0.56 s) · [Smoke Poof](https://soundza.com/sound/smoke-poof) (1.18 s) |
| `trap` | [Trap Springing Shut](https://soundza.com/sound/trap-springing-shut) (1.0 s) |
| `summon` | [Dark Metallic Whoosh](https://soundza.com/sound/dark-metallic-whoosh) (1.86 s) · [Retro Portal Opening](https://soundza.com/sound/retro-portal-opening) (0.81 s) |
| `boss_enter` | [Dark Boom Impact](https://soundza.com/sound/dark-boom-impact) (2.04 s) |
| `boss_phase` | [Monster Death Roar](https://soundza.com/sound/monster-death-roar) (1.91 s) · [Dark Metallic Whoosh](https://soundza.com/sound/dark-metallic-whoosh) (1.86 s) |
| `victory` | [Win Sting (Strings)](https://soundza.com/sound/win-sting-strings) (3.78 s) · [Grizzly Dwarf Battle Victory Intro](https://soundza.com/sound/grizzly-dwarf-battle-victory-intro) (2.03 s) |
| `defeat` | _Sin candidato: falta buscar_ |

## Cómo incorporarlos

1. El director escucha y aprueba. Sus IDs van en `elegidos` de `tools/audio/seleccion.json` (varios = variantes).
2. `SOUNDZA_API_KEY=… node tools/audio/importar-soundza.mjs` descarga solo los elegidos en `public/sounds/` y
   actualiza `manifest.json`. La clave gratuita se obtiene en soundza.com/developers/keys; nunca se sube al repositorio.
3. `src/audio/samples.ts` los carga tras la primera interacción. Un slot vacío o con error conserva el sintetizado.

El volumen (`volume`) de cada slot se ajusta a mano en el manifiesto y el importador lo respeta.

**Bloqueo externo actual:** falta escuchar y aprobar los sonidos en el juego, y una clave o conexión de Soundza para descargar.
