// ART.MAP.POC.03 / ART.MAP.POC.04 — escenarios ilustrados: configuración, asignación a todos los combates y migración.
import { describe, expect, it } from 'vitest';
import { createCombat } from '../src/core/combat/engine';
import { reachable } from '../src/core/combat/grid';
import type { ClassId, CombatState } from '../src/core/state';
import { allRooms, buildFight, championOf, migrateRun, newArena, newRun, type RunState } from '../src/game/run';
import { relocateCombat, stageCandidates, stageCapacity, stageFreeCells, stagedRoom, STAGE_ROLES } from '../src/game/stageAssign';
import { engineCell, STAGES, stageGeometry } from '../src/game/stages';
import { autoplay } from './helpers';

const CLASSES: ClassId[] = ['barbaro', 'arquero', 'acechador', 'pistolero'];
const party = (n: number) => CLASSES.slice(0, n).map((cls, i) => ({ owner: `p${i}`, name: `J${i}`, cls, routes: ['base'] }));
const IDS = ['capilla', 'cripta', 'mazmorras', 'osario', 'santuario'];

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

  it('la asignación es determinista, no gasta azar y siempre da una de las cinco salas', () => {
    for (const role of ['combat', 'elite', 'boss'] as const) for (const units of [3, 8, 14, 19, 40]) {
      const a = stageCandidates(1, role, `k${units}`, units), b = stageCandidates(1, role, `k${units}`, units);
      expect(a.map((d) => d.id)).toEqual(b.map((d) => d.id));
      expect([...a.map((d) => d.id)].sort()).toEqual(IDS);
    }
    // el jefe de la Zona 1, en el Santuario; los encuentros grandes no van a la Cripta
    expect(stageCandidates(0, 'boss', 'x', 10)[0]!.id).toBe('santuario');
    expect(stageCandidates(0, 'combat', 'x', stageCapacity(STAGES.cripta!) + 1)[0]!.id).not.toBe('cripta');
    for (const role of ['combat', 'elite'] as const) for (let i = 0; i < 40; i++) expect(STAGE_ROLES[role]).toContain(stageCandidates(2, role, `s${i}`, 6)[0]!.id);
  });

  it('todos los combates de expedición (cuatro zonas, 1-4 jugadores, normal/élite/jefe/emboscada) usan un escenario', () => {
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
      if (zone === 0 && kind === 'boss') expect(st.stage).toBe('santuario');
      expect(JSON.stringify(run.map)).toBe(before);
    }
    expect([...seen].sort()).toEqual(IDS);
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
      expect(st.stage, r.id).toBeDefined();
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
    for (const id of IDS) {
      for (let seed = 1; seed <= 60; seed++) {
        const run = newRun('T', seed, party(2));
        run.kind = id === 'santuario' ? 'boss' : 'combat'; run.step = seed;
        const setup = buildFight(run);
        if (setup.stage !== id) continue;
        const st = createCombat(setup).state;
        autoplay(st, 900);
        expect(st.over, id).not.toBeNull();
        break;
      }
    }
  });
});
