// ART.MAP.POC.03 — escenarios ilustrados de la Zona 1: configuración y asignación a los encuentros existentes.
import { describe, expect, it } from 'vitest';
import { createCombat } from '../src/core/combat/engine';
import { reachable } from '../src/core/combat/grid';
import type { ClassId } from '../src/core/state';
import { buildFight, newRun, type RunState } from '../src/game/run';
import { stageCapacity, stageFreeCells, ZONE_STAGES } from '../src/game/stageAssign';
import { engineCell, STAGES, stageGeometry } from '../src/game/stages';
import { autoplay } from './helpers';

const CLASSES: ClassId[] = ['barbaro', 'arquero', 'acechador', 'pistolero'];
const party = (n: number) => CLASSES.slice(0, n).map((cls, i) => ({ owner: `p${i}`, name: `J${i}`, cls, routes: ['base'] }));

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

  it('sin la marca de prueba, la expedición juega en el tablero de siempre', () => {
    const run = newRun('T', 42, party(2));
    expect(run.stages).toBeUndefined();
    const s = buildFight(run);
    expect(s.stage).toBeUndefined();
  });

  it('con la marca, los combates de la Zona 1 usan sus escenarios sin cambiar los enemigos', () => {
    const seen = new Set<string>();
    for (const n of [1, 2, 3, 4]) for (const kind of ['combat', 'elite', 'boss'] as const) for (let seed = 1; seed <= 6; seed++) {
      const make = (stages: boolean): RunState => { const r = newRun('T', seed * 97 + n, party(n), { stages }); r.kind = kind; r.step = seed; return r; };
      const a = make(true), b = make(false);
      const sa = buildFight(a), sb = buildFight(b);
      const foes = (s: typeof sa) => s.units.filter((u) => u.team === 'enemy').map((u) => u.kind).sort().join(',');
      // mismos enemigos (mismo encuentro); sólo cambia el tablero
      expect(foes(sa)).toBe(foes(sb));
      if (!sa.stage) continue;
      seen.add(sa.stage);
      expect(ZONE_STAGES[0]![kind]).toContain(sa.stage);
      const st = createCombat(sa).state;
      const walk = reachable(st, sa.units.find((u) => u.team === 'hero')!.pos, 99, true).cost;
      for (const u of st.units) {
        expect(st.obstacles.includes(`${u.pos.x},${u.pos.y}`), `${sa.stage} ${u.kind} sobre un obstáculo`).toBe(false);
        expect(walk.has(`${u.pos.x},${u.pos.y}`), `${sa.stage} ${u.kind} inalcanzable`).toBe(true);
      }
      expect(st.units.length).toBeLessThanOrEqual(stageCapacity(STAGES[sa.stage]!) + 4);
    }
    // se usan las cinco salas (el jefe, en el Santuario)
    expect([...seen].sort()).toEqual(['capilla', 'cripta', 'mazmorras', 'osario', 'santuario']);
  });

  it('un combate completo en cada escenario termina (victoria o derrota) sin errores', () => {
    for (const id of Object.keys(STAGES)) {
      for (let seed = 1; seed <= 40; seed++) {
        const run = newRun('T', seed, party(2), { stages: true });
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
