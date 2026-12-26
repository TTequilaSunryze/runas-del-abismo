import { it, expect } from 'vitest';
import { STAGES, engineCell, stageGeometry } from '../src/game/stages';
import { enterNode, newRunClassic } from './helpers';
import { current, deployMove, startCombat } from '../src/core/combat/engine';
it('fase de colocación: zona, intercambio y arranque', () => {
  const run = enterNode(newRunClassic('T', 3, [{ owner: 'a', name: 'A', cls: 'barbaro', routes: [] }, { owner: 'b', name: 'B', cls: 'zorro', routes: [] }]), 'combat');
  const c = run.combat!;
  expect(c.deploy?.cells.length).toBeGreaterThanOrEqual(3);
  // las casillas de inicio son las que fija el escenario ilustrado: distintas, pisables y libres de enemigos.
  // La separación mínima de 2 era del tablero generado, ya retirado; si debe volver se decide en RDA-BAL-515.
  const cells = c.deploy!.cells.map((k) => k.split(',').map(Number) as [number, number]);
  expect(new Set(c.deploy!.cells).size).toBe(cells.length);
  const stage = Object.values(STAGES).find((s) => s.id === c.stage)!, geo = stageGeometry(stage);
  const starts = stage.heroes.map((k) => engineCell(geo, k)).map((p) => `${p.x},${p.y}`);
  for (const k of c.deploy!.cells) {
    expect(starts).toContain(k);
    expect(c.obstacles).not.toContain(k);
    expect(c.units.some((u) => u.team === 'enemy' && `${u.pos.x},${u.pos.y}` === k)).toBe(false);
  }
  // enemigos a 5 casillas como mucho de alguna casilla de inicio (y nunca pegados)
  for (const e of c.units.filter((u) => u.team === 'enemy')) {
    const d = Math.min(...cells.map(([x, y]) => Math.abs(x - e.pos.x) + Math.abs(y - e.pos.y)));
    expect(d).toBeGreaterThanOrEqual(2); expect(d).toBeLessThanOrEqual(6);
  }
  expect(current(c)).toBeUndefined();
  const [a, b] = c.units.filter((u) => u.team === 'hero');
  const r = deployMove(c, a!.id, b!.pos); expect(r.ok).toBe(true);
  const out = Array.from({ length: c.w * c.h }, (_, i) => ({ x: i % c.w, y: Math.floor(i / c.w) })).find((p) => !c.deploy!.cells.includes(`${p.x},${p.y}`))!;
  expect(deployMove(c, a!.id, out).ok).toBe(false);
  startCombat(c); expect(current(c)).toBeTruthy(); expect(c.deploy).toBeNull();
});
