# MNT.01 · 11. Preparación de la fase de balance integral

Alcance: análisis, datos a recopilar y metodología. **No se cambia ningún valor de balance en esta fase.**

## 1. Palancas actuales (dónde está cada número)

| Área | Parámetros principales | Ubicación |
| --- | --- | --- |
| Enemigos | vida plana ×2,75 (`flatHp`), comunes ×1,1, Catacumbas ×2,0, listas tardías ×1,15, +20 % de vida y +0,65 de daño por profundidad | `src/core/tuning.ts` (`ENEMY_SCALING`) |
| Dificultad por zona | base −0,4, +0,45 por zona | `DIFF` en `src/game/run.ts` |
| Élites y jefes | inmunes a aturdir, resisten pérdida de PA/PM y empujones; jefes con 2 fases y objetivos estructurales | `engine.ts`, `content/zones.ts` |
| Héroes | 60 PV, 6 PA, 3–4 PM, iniciativa 9–17; daño de héroe ×2 (`HERO_DMG_MULT`) | `core/classes/classes.ts`, `spells.ts` |
| Hechizos | daño, coste, recarga, alcance por hechizo y por clase 2.0 | `core/classes/spells.ts`, `redesign.ts` |
| Runas | 90 runas 2.0 y sus límites de activación | `core/runes2.ts`, `combat/runefx.ts` |
| Reliquias | pesos 67/30/3, 35/60/5, jefe 100 % legendaria; efectos | `game/relicLoot.ts`, `core/relicCatalog.ts`, `combat/relicEffects.ts` |
| Economía | poción 25 de oro (+30 %), 6 objetos en tienda, recalibrar en forja, bonificaciones de reliquias | `run.ts`, `rooms.ts`, `pace.ts` |
| Curación | descanso 30 %, tras jefe 50 %, caídos vuelven con 30 %, poción 30 % | `rooms.ts`, `run.ts` |
| Ritmo | perfiles de mapa (9/11/13/11 filas), tempo de IA, despliegue | `game/expeditionMap.ts`, `pace.ts` |
| Cooperativo | +35 % de vida por jugador extra en enemigos que escalan y pilares | `makeEnemy` en `content/enemies.ts` |
| Ascensión | 10 niveles acumulativos | `content/modes.ts` |

## 2. Lo que ya se mide

La telemetría de combate (`src/game/telemetry.ts`, exportable en JSON y CSV desde la herramienta del creador) registra
por combate y héroe: rondas, tiempos activos, turnos sin acción o sin impacto, PA/PM sobrantes, hechizos asequibles y
utilizables, daño directo/invocado/eco, exceso de daño, daño recibido y absorbido, curación y escudos dados y
recibidos, bajas, caídas y lanzamientos; con zona, sala, tipo de combate, ascensión, número de jugadores, ritmo y
`balance_hash`. Permite experimentos A/B/C de vida enemiga (`EXPERIMENTS`). Es una buena base.

## 3. Datos que faltan

| Dato | Para qué | Nivel |
| --- | --- | --- |
| Vida del grupo al entrar y salir de cada sala | curva de desgaste y valor real de la curación | expedición |
| Oro ganado, gastado y sobrante por zona y destino del gasto | economía | expedición |
| Ofertas vistas y elegidas (runas, reliquias, habilidades, evoluciones, bendiciones) | tasa de elección por pieza, piezas muertas | expedición |
| Ruta elegida (tipos de sala) y alternativas disponibles | peso de las decisiones de ruta, élites evitadas | expedición |
| Resultado y punto de derrota (zona, sala, enemigo que mató) | picos de dificultad | expedición |
| Duración total y por zona | duración objetivo | expedición |
| Reliquias y runas equipadas en cada combate | contribución de cada pieza (comparar combates con y sin ella) | combate |
| Activaciones por reliquia y runa | piezas que nunca se activan | combate |
| Turnos hasta matar al jefe por fase | dificultad de jefes y objetivos estructurales | combate |

Propuesta técnica: un `RunTelemetry` hermano de `CombatTelemetry`, también **puro** (solo lee el estado), escrito por
el anfitrión, con tope de tamaño en `localStorage`, sin datos personales (puestos P1–P4 y hash de partida, como hoy) y
sin tocar Supabase. Se exporta junto a los combates.

## 4. Metodología

1. **Fijar objetivos medibles antes de ajustar.** Propuesta inicial (a validar con dirección):
   - Tasa de victoria de la expedición (3 zonas, ascensión 0, un jugador): 35–50 % con jugadores con experiencia.
   - Duración: 60–80 minutos; ninguna zona por encima del 40 %.
   - Combate normal 3–5 rondas, élite 5–7, jefe 8–12.
   - Vida media del grupo al llegar al jefe: 55–75 %.
   - Ningún héroe con tasa de victoria fuera de ±10 puntos de la media; ninguna pieza elegida < 5 % o > 60 % de las
     veces que se ofrece.
   - Reliquias ante el jefe de Z3 en ruta media: 8–10 (apartado 9).
2. **Recoger una línea base** con la versión actual: al menos 30 expediciones completas por modo relevante (en
   solitario y cooperativo de 2) y 10 por clase, con la telemetría ampliada. Anotar en cada sesión versión y
   `balance_hash`.
3. **Analizar por capas**, de lo global a lo concreto: duración y victoria → zona donde se pierde → combate → pieza.
   No tocar una pieza mientras la capa superior esté fuera de objetivo.
4. **Cambiar una sola palanca por iteración** y registrarlo (qué, por qué, valor antes/después, hipótesis).
   Usar el mecanismo de experimentos (`EXPERIMENTS`, ampliable a otras palancas) para comparar A/B en paralelo.
5. **Validar** con un nuevo lote de igual tamaño; aceptar el cambio solo si mueve el indicador objetivo sin sacar
   otro de su rango. Simulaciones (`autoplay`) para regresiones de números; partidas humanas para sensaciones y
   tiempos (la telemetría no cuenta los tiempos de las simulaciones).
6. **Orden propuesto de la fase de balance:** economía y curación → reliquias (frecuencia) → dificultad por zona →
   élites y jefes → clases → runas y reliquias individuales → escalado cooperativo y ascensión.

## 5. Protocolo de partidas de prueba

- Activar la telemetría y exportar al final de cada sesión (JSON).
- Ficha breve por partida: clase(s), ascensión, ruta, sensación de dificultad (1–5) por zona, momento más
  frustrante y más satisfactorio, piezas que parecían inútiles.
- Mezclar jugadores nuevos y veteranos; registrar quién es cada uno (sin datos personales en el registro).
- No cambiar valores durante un lote.

## 6. Salvaguardas

- Ningún ajuste toca metaprogresión, guardados ni Supabase; los cambios de reglas que afecten a partidas en curso se
  versionan (campo opcional en `RunState`, como `rhythm`, `relicV`), para que las partidas guardadas conserven sus
  reglas.
- El motor sigue siendo determinista: los experimentos se fijan al crear la expedición y viajan en el estado.
