// ART.MAP.POC.03 / ART.MAP.POC.04 / ART.MAP.07 — escenarios ilustrados: configuración, asignación por zona a todos los
// combates y migración.
import { describe, expect, it } from 'vitest';
import { createCombat } from '../src/core/combat/engine';
import { reachable } from '../src/core/combat/grid';
import type { ClassId, CombatState } from '../src/core/state';
import { allRooms, buildFight, championOf, migrateRun, newArena, newRun, type RunState } from '../src/game/run';
import { relocateCombat, stageCandidates, stageCapacity, stageFreeCells, stagedRoom, STAGE_ROLES, ZONE_STAGE_ROLES, zoneStages } from '../src/game/stageAssign';
import { engineCell, STAGES, stageGeometry } from '../src/game/stages';
import { autoplay } from './helpers';

const CLASSES: ClassId[] = ['barbaro', 'arquero', 'acechador', 'pistolero'];
const party = (n: number) => CLASSES.slice(0, n).map((cls, i) => ({ owner: `p${i}`, name: `J${i}`, cls, routes: ['base'] }));
/** Escenarios de cada zona (ART.MAP.07: cinco por zona, veinte en total). */
const ZONE_IDS = [
  ['capilla', 'cripta', 'mazmorras', 'osario', 'santuario'],
  ['bosque_claro', 'bosque_corazon', 'bosque_hondonada', 'bosque_nido', 'bosque_templo'],
  ['ceniza_catedral', 'ceniza_falla', 'ceniza_forja', 'ceniza_plaza', 'ceniza_trono'],
  ['abismo_corazon', 'abismo_entranas', 'abismo_prision', 'abismo_santuario', 'abismo_umbral'],
];
const IDS = ZONE_IDS.flat();
const BOSS_STAGE = ['santuario', 'bosque_corazon', 'ceniza_trono', 'abismo_corazon'];

/** Todas las unidades sobre suelo libre, sin compartir casilla y alcanzables desde el primer héroe. */
function sane(st: CombatState, label: string): void {
  expect(st.stage, label).toBeDefined();
  expect(IDS, label).toContain(st.stage);
  const walk = reachable(st, st.units.find((u) => u.team === 'hero')!.pos, 99, true).cost;
  const seen = new Set<string>();
  for (const u of st.units.filter((x) => x.hp > 0)) {
    const k = `${u.pos.x},${u.pos.y}`;
    expect(st.obstacles.includes(k), `${label}: ${u.kind} sobre un obstáculo`).toBe(false);
    expect(seen.has(k), `${label}: casilla compartida ${k}`).toBe(false);
    seen.add(k);
    if (u.ai !== 'pillar') expect(walk.has(k), `${label}: ${u.kind} inalcanzable`).toBe(true);
  }
}

describe('escenarios ilustrados', () => {
  it('cada escenario tiene inicios válidos, obstáculos dentro del pavimento y sitio para el grupo completo', () => {
    for (const def of Object.values(STAGES)) {
      const g = stageGeometry(def), key = (k: string) => { const p = engineCell(g, k as `${number},${number}`); return `${p.x},${p.y}`; };
      const blocked = new Set(def.blocks.filter((b) => b.movement).flatMap((b) => b.cells.map(key)));
      for (const k of [...def.heroes, ...def.enemies.map((e) => e.at)]) expect(g.walk.has(key(k)) && !blocked.has(key(k)), `${def.id} ${k}`).toBe(true);
      for (const k of def.blocks.flatMap((b) => b.cells)) expect(g.walk.has(key(k)), `${def.id} obstáculo ${k}`).toBe(true);
      // hasta 4 jugadores: 4 + 2 casillas de colocación
      expect(def.heroes.length, def.id).toBeGreaterThanOrEqual(6);
      expect(stageFreeCells(def), def.id).toBeGreaterThanOrEqual(45);
    }
  });

  it('la asignación es determinista, no gasta azar y siempre da una de las cinco salas de la zona', () => {
    for (let zone = 0; zone < 4; zone++) for (const role of ['combat', 'elite', 'boss'] as const) for (const units of [3, 8, 14, 19, 40]) {
      const a = stageCandidates(zone, role, `k${units}`, units), b = stageCandidates(zone, role, `k${units}`, units);
      expect(a.map((d) => d.id)).toEqual(b.map((d) => d.id));
      expect([...a.map((d) => d.id)].sort(), `zona ${zone + 1} ${role}`).toEqual(ZONE_IDS[zone]);
    }
    // el jefe de cada zona, en su sala; los encuentros grandes no van a la Cripta
    for (let zone = 0; zone < 4; zone++) expect(stageCandidates(zone, 'boss', 'x', 10)[0]!.id).toBe(BOSS_STAGE[zone]);
    expect(stageCandidates(0, 'combat', 'x', stageCapacity(STAGES.cripta!) + 1)[0]!.id).not.toBe('cripta');
    // la Zona 1 conserva exactamente su reparto anterior
    for (const role of ['combat', 'elite'] as const) for (let i = 0; i < 40; i++) expect(STAGE_ROLES[role]).toContain(stageCandidates(0, role, `s${i}`, 6)[0]!.id);
    for (let zone = 1; zone < 4; zone++) for (const role of ['combat', 'elite'] as const) for (let i = 0; i < 40; i++) {
      expect(ZONE_STAGE_ROLES[zone]![role]).toContain(stageCandidates(zone, role, `s${i}`, 6)[0]!.id);
    }
    // una zona sin escenarios propios (índice fuera de rango) juega en los de la Zona 1
    expect(zoneStages(9).map((d) => d.id).sort()).toEqual(ZONE_IDS[0]);
  });

  it('todos los combates de expedición (cuatro zonas, 1-4 jugadores, normal/élite/jefe/emboscada) usan un escenario de su zona', () => {
    const seen = new Set<string>();
    for (let zone = 0; zone < 4; zone++) for (const n of [1, 2, 3, 4]) for (const kind of ['combat', 'elite', 'boss', 'ambush'] as const) for (let seed = 1; seed <= 4; seed++) {
      const run: RunState = newRun('T', seed * 97 + n + zone * 13, party(n));
      run.zone = zone; run.step = seed; run.zoneFight = seed;
      run.kind = kind === 'ambush' ? 'combat' : kind; run.ambush = kind === 'ambush';
      const before = JSON.stringify(newRun('T', seed * 97 + n + zone * 13, party(n)).map);
      const setup = buildFight(run);
      const st = createCombat(setup).state;
      sane(st, `zona ${zone + 1} ${kind} ${n}J s${seed}`);
      seen.add(st.stage!);
      expect(ZONE_IDS[zone], `zona ${zone + 1} ${kind} ${n}J s${seed}`).toContain(st.stage);
      if (kind === 'boss') expect(st.stage).toBe(BOSS_STAGE[zone]);
      expect(JSON.stringify(run.map)).toBe(before);
    }
    for (let zone = 0; zone < 4; zone++) expect(ZONE_IDS[zone]!.filter((id) => seen.has(id)).length, `zona ${zone + 1}`).toBeGreaterThanOrEqual(4);
  });

  it('reto diario, arena y salas creadas se juegan también en un escenario', () => {
    const daily = newRun('D', 777, party(2), { daily: '2026-12-08' });
    sane(createCombat(buildFight(daily)).state, 'diario');
    const src = newRun('A', 4, [{ owner: 'a', name: 'Ana', cls: 'guerrero', routes: ['baluarte'] }, { owner: 'b', name: 'Leo', cls: 'mago', routes: ['fuego'] }, { owner: 'c', name: 'Sara', cls: 'arquero', routes: ['francotirador'] }]);
    const team = src.heroes.map((h) => championOf(src, h));
    const ar = newArena('A', 5, { owner: 'a', name: 'A', team }, { owner: null, name: 'B', team })!;
    sane(ar.combat!, 'arena');
    expect(ar.combat!.units).toHaveLength(6);
    for (const r of allRooms()) {
      for (const id of IDS) {
        const moved = stagedRoom(r, STAGES[id]!);
        const open = (k: string) => !moved.cells[k] || ['trap', 'puddle', 'root'].includes(moved.cells[k]!);
        for (const e of moved.enemies) expect(open(`${e.x},${e.y}`), `${r.id} en ${id}`).toBe(true);
        expect(moved.enemies.length).toBe(r.enemies.length);
        expect(moved.goal).toEqual(r.goal);
      }
      const run = newRun('R', 31, party(2));
      run.zone = Math.min(r.zone, 3); run.kind = r.kind === 'event' ? 'combat' : r.kind;
      const st = createCombat(buildFight(run, r)).state;
      expect(ZONE_IDS[run.zone], r.id).toContain(st.stage);
    }
  });

  it('un combate guardado en el tablero clásico migra a un escenario sin perder su estado', () => {
    const run = newRun('M', 9, party(3));
    run.kind = 'combat';
    run.combat = createCombat({ seed: 5, w: 14, h: 8, obstacles: [{ x: 6, y: 3 }], abyss: [{ x: 7, y: 7 }], braziers: [{ x: 5, y: 5 }], traps: [{ x: 9, y: 1 }],
      units: buildFight(run).units.map((u, i) => ({ ...u, pos: { x: u.team === 'hero' ? 1 : 12, y: i % 8 } })) }).state;
    delete run.combat.stage;
    run.phase = 'combat';
    const c = run.combat;
    const before = c.units.map((u) => [u.id, u.hp, u.maxHp, JSON.stringify(u.statuses)]);
    const order = [...c.order], turn = c.turn, round = c.round, rng = c.rng;
    expect(migrateRun(run)).toBe(true);
    sane(c, 'migrado');
    expect(c.units.map((u) => [u.id, u.hp, u.maxHp, JSON.stringify(u.statuses)])).toEqual(before);
    expect([c.order, c.turn, c.round, c.rng]).toEqual([order, turn, round, rng]);
    expect(c.abyss).toEqual([]); expect(c.braziers).toEqual([]);
    // idempotente
    const snap = JSON.stringify(c);
    migrateRun(run);
    expect(JSON.stringify(c)).toBe(snap);
    // también con la colocación pendiente: los héroes vuelven a las casillas de inicio
    const d = createCombat({ ...buildFight(newRun('M', 10, party(2))), deploy: true }).state;
    d.stage = undefined; d.w = 14; d.h = 8;
    relocateCombat(d, STAGES.capilla!);
    for (const u of d.units.filter((x) => x.team === 'hero')) expect(d.deploy!.cells).toContain(`${u.pos.x},${u.pos.y}`);
  });

  it('un combate completo en cada escenario termina (victoria o derrota) sin errores', () => {
    const played = new Set<string>();
    for (const id of IDS) {
      const zone = STAGES[id]!.zone;
      for (let seed = 1; seed <= 200 && !played.has(id); seed++) {
        const run = newRun('T', seed, party(2));
        run.zone = zone; run.kind = BOSS_STAGE.includes(id) ? 'boss' : seed % 3 === 0 ? 'elite' : 'combat'; run.step = seed;
        const setup = buildFight(run);
        if (setup.stage !== id) continue;
        const st = createCombat(setup).state;
        autoplay(st, 900);
        expect(st.over, id).not.toBeNull();
        played.add(id);
      }
    }
    expect([...played].sort()).toEqual([...IDS].sort());
  });

  // ART.MAP.07.4 — configuración táctica individual de los quince escenarios nuevos
  it('cada escenario tiene un único pavimento conexo, inicios contiguos a distancia de los enemigos y oclusores anclados en el pavimento', () => {
    for (const id of IDS) {
      const def = STAGES[id]!, g = stageGeometry(def), key = (k: string) => { const p = engineCell(g, k as `${number},${number}`); return `${p.x},${p.y}`; };
      const blocked = new Set(def.blocks.filter((b) => b.movement).flatMap((b) => b.cells.map(key)));
      const free = [...g.walk].filter((k) => !blocked.has(k));
      // conexo (4 vecinos, como el movimiento del motor)
      const seen = new Set([free[0]!]), todo = [free[0]!];
      while (todo.length) {
        const [x, y] = todo.pop()!.split(',').map(Number) as [number, number];
        for (const n of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]) if (free.includes(n) && !seen.has(n)) { seen.add(n); todo.push(n); }
      }
      expect(seen.size, `${id}: casillas aisladas`).toBe(free.length);
      // inicios sin repetir y separados de la guarnición
      expect(new Set(def.heroes).size, id).toBe(def.heroes.length);
      const dist = (a: string, b: string) => { const [ax, ay] = key(a).split(',').map(Number) as [number, number], [bx, by] = key(b).split(',').map(Number) as [number, number]; return Math.abs(ax - bx) + Math.abs(ay - by); };
      const gap = Math.min(...def.heroes.flatMap((h) => def.enemies.map((e) => dist(h, e.at))));
      // ART.MAP.07: las salas nuevas separan al menos 4 casillas los inicios de la guarnición (la Cripta, de la Zona 1, 3)
      if (def.zone > 0) expect(gap, `${id}: distancia inicial`).toBeGreaterThanOrEqual(4);
      if (def.zone > 0) for (const o of def.occluders) if (o.anchor) expect(g.walk.has(key(o.anchor)), `${id} oclusor ${o.id}`).toBe(true);
      // superficie amplia: la de las Catacumbas como mínimo, más en las de jefe
      if (def.zone > 0) expect(stageFreeCells(def), id).toBeGreaterThanOrEqual(BOSS_STAGE.includes(id) ? 90 : 70);
    }
  });

  it('los jefes de las Zonas 2–4 caben en su sala con el grupo completo y sus aliados', () => {
    for (let zone = 1; zone < 4; zone++) for (const boss of [0, 1]) for (let seed = 1; seed <= 3; seed++) {
      const run = newRun('J', seed * 11 + zone, party(4));
      run.zone = zone; run.kind = 'boss'; run.step = seed; run.bossPick[zone] = boss;
      run.allies = ['lobo', 'arana'];
      const st = createCombat(buildFight(run)).state;
      expect(st.stage, `zona ${zone + 1} jefe ${boss}`).toBe(BOSS_STAGE[zone]);
      sane(st, `zona ${zone + 1} jefe ${boss}`);
    }
  });

  it('partidas anteriores: un combate de las Zonas 2–4 guardado en una sala de las Catacumbas se conserva tal cual; el siguiente usa las de su zona', () => {
    const run = newRun('V', 21, party(2));
    run.zone = 2; run.kind = 'combat'; run.step = 3;
    const setup = buildFight(run);
    run.combat = createCombat({ ...setup, stage: 'osario', ...stageLayoutOf('osario') }).state;
    run.phase = 'combat';
    const snap = JSON.stringify(run.combat);
    migrateRun(run);
    expect(JSON.stringify(run.combat)).toBe(snap);
    expect(run.combat.stage).toBe('osario');
    const next = newRun('V', 21, party(2));
    next.zone = 2; next.kind = 'combat'; next.step = 4;
    expect(ZONE_IDS[2]).toContain(createCombat(buildFight(next)).state.stage);
  });
});

/** Tablero (tamaño, obstáculos y vacíos) de un escenario, para fabricar un combate guardado de una versión anterior. */
function stageLayoutOf(id: string) {
  const def = STAGES[id]!, g = stageGeometry(def), open = (x: number, y: number) => g.walk.has(`${x},${y}`);
  const voids: { x: number; y: number }[] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (!open(x, y)) voids.push({ x, y });
  return { w: g.w, h: g.h, voids, obstacles: [] };
}
