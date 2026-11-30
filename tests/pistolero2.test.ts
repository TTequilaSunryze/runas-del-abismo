// Fase 6.0: Pistolero Arcano 2.0 (tambor alquímico, reacciones y fusiones).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPELLS } from '../src/core/classes/spells';
import { REDESIGNS } from '../src/core/classes/redesign';
import { heroDmg as H } from '../src/core/combat/circuits';
import { DRUM, REACTIONS, cleanCastOpts, drumOf, drumPlan, reactionOf, type Bullet } from '../src/core/combat/drum';
import { cast, castProblem, createCombat, current, endTurn, spellOf } from '../src/core/combat/engine';
import { runAiTurn } from '../src/core/combat/ai';
import { makeEnemy } from '../src/content/enemies';
import { EVOLUTIONS } from '../src/core/evolutions';
import { RUNES2, runeProblem } from '../src/core/runes2';
import { GRID_RIGS } from '../src/render/gridrig';
import type { CombatState, Pos, Unit } from '../src/core/state';
import { heroSpec, metaAction, newRun, offerBossReward, runeSkills, type HeroSave, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import type { Peer, Transport } from '../src/net/transport';
import { newRunClassic } from './helpers';

const P = (owner = 'a', cls: HeroSave['cls'] = 'pistolero') => ({ owner, name: owner, cls, routes: ['base'] });
const pisRun = (seed = 1): RunState => newRun('P2', seed, [P()]);

/** Combate de prueba: el Pistolero 2.0 en (0,2) y enemigos con mucha vida, sin armadura, esquiva ni rasgos. */
function arena(opts: { foes?: Pos[]; tweak?: (h: HeroSave) => void; second?: Pos; obstacles?: Pos[] } = {}): { c: CombatState; u: Unit; foes: Unit[]; other?: Unit } {
  const run = pisRun(), h = run.heroes[0]!;
  h.runeOffers = [];
  opts.tweak?.(h);
  const units = [heroSpec(h, { x: 0, y: 2 })];
  if (opts.second) units.push(heroSpec(newRun('P3', 2, [P('b')]).heroes[0]!, opts.second));
  const foes = (opts.foes ?? [{ x: 4, y: 2 }]).map((p) => makeEnemy('esqueleto', p));
  const { state: c } = createCombat({ seed: 5, w: 12, h: 6, obstacles: opts.obstacles ?? [], units: [...units, ...foes] });
  c.deploy = null;
  const u = c.units[0]!;
  c.turn = c.order.indexOf(u.id);
  u.ap = 99; u.mp = 4; u.crit = 0;
  for (const f of c.units.filter((x) => x.team === 'enemy')) { f.hp = f.maxHp = 500; f.armor = 0; f.shield = 0; f.dodge = 0; f.traits = []; f.statuses = {}; }
  return { c, u, foes: c.units.filter((x) => x.team === 'enemy'), other: opts.second ? c.units[1] : undefined };
}
const reset = (u: Unit): void => { for (const sp of u.spells) { sp.cd = 0; delete sp.uses; } u.ap = 99; };
function use(c: CombatState, u: Unit, id: string, at: Pos, ammo?: Bullet[], slot?: number): void {
  reset(u);
  const r = cast(c, u.id, id, at, { ...(ammo ? { ammo } : {}), ...(slot !== undefined ? { slot } : {}) });
  if (!r.ok) throw new Error(`${id}: ${r.reason}`);
}
const load = (u: Unit, ...b: Bullet[]): void => { u.drum = [...b]; };
function nextOwnTurn(c: CombatState, u: Unit): void { do endTurn(c, current(c)!.id); while (current(c)!.id !== u.id && !c.over); u.ap = 99; }

describe('versionado y kit', () => {
  it('las expediciones nuevas usan el Pistolero 2.0 con sus estadísticas; las clásicas, el de siempre', () => {
    const h = pisRun().heroes[0]!;
    expect(h.classV).toBe(2);
    const u = heroSpec(h);
    expect(u.spells.filter((s) => s.charges === undefined).map((s) => s.id)).toEqual(['p2_disparo', 'p2_recarga', 'p2_fusion', 'p2_inicial']);
    expect([u.maxHp, u.armor, u.crit, u.ap, u.mp, u.initiative, u.tackle, u.dodge]).toEqual([60, 0, 12, 6, 4, 17, 2, 7]);
    expect(u.magazine).toBeUndefined();
    expect(runeSkills(h).map((s) => s.id)).toEqual(['p2_disparo', 'p2_recarga', 'p2_fusion']);
    const old = newRunClassic('V', 1, [P()]).heroes[0]!;
    expect(old.classV).toBeUndefined();
    expect(heroSpec(old).spells.map((s) => s.id)).toContain('g_disparo');
    expect(REDESIGNS.pistolero!.learnable).toHaveLength(6);
  });
  it('conserva los recursos gráficos: la lámina del Pistolero y las animaciones de sus habilidades nuevas', () => {
    expect(GRID_RIGS.pistolero!.file).toBe('iso/units/pistolero_grid.png');
    for (const id of [...REDESIGNS.pistolero!.start, ...REDESIGNS.pistolero!.learnable]) expect(GRID_RIGS.pistolero!.spells[id], id).toBeTruthy();
  });
});

describe('tambor', () => {
  it('balas iniciales elegidas (una vez por combate) y orden FIFO al disparar', () => {
    const { c, u, foes } = arena();
    use(c, u, 'p2_inicial', u.pos, ['ice', 'fire']);
    expect(drumOf(u)).toEqual(['ice', 'fire']);
    expect(u.spells.some((s) => s.id === 'p2_inicial')).toBe(false);
    use(c, u, 'p2_disparo', foes[0]!.pos);
    expect(drumOf(u)).toEqual(['fire']);
    expect(foes[0]!.statuses.slow).toBeTruthy();
    use(c, u, 'p2_disparo', foes[0]!.pos);
    expect(foes[0]!.statuses.burn).toBeTruthy();
    expect(drumOf(u)).toEqual([]);
  });
  it('sin munición: disparo básico (6-8, en la escala de héroe) sin efecto (nunca queda incapacitado)', () => {
    const { c, u, foes } = arena();
    for (let i = 0; i < 5; i++) {
      const hp = foes[0]!.hp;
      use(c, u, 'p2_disparo', foes[0]!.pos);
      expect(hp - foes[0]!.hp).toBe(H(7));
    }
    expect(foes[0]!.statuses).toEqual({});
  });
  it('Recarga: carga las elegidas al final, da 1 PM, una vez por turno; con el tambor lleno no se puede', () => {
    const { c, u } = arena();
    load(u, 'volt');
    const mp = u.mp;
    use(c, u, 'p2_recarga', u.pos, ['fire', 'ice']);
    expect(drumOf(u)).toEqual(['volt', 'fire', 'ice']);
    expect(u.mp).toBe(mp + 1);
    expect(castProblem(c, u, SPELLS.p2_recarga!, u.pos)).not.toBeNull(); // ya usada este turno
    nextOwnTurn(c, u);
    load(u, 'volt', 'volt', 'volt');
    use(c, u, 'p2_recarga', u.pos, ['fire', 'ice']);
    expect(drumOf(u)).toEqual(['volt', 'volt', 'volt', 'fire']); // no pasa de 4
    nextOwnTurn(c, u);
    expect(castProblem(c, u, SPELLS.p2_recarga!, u.pos)).toMatch(/lleno/);
  });
  it('la munición se reinicia entre combates y cada Pistolero tiene su propio tambor', () => {
    const { c, u, other, foes } = arena({ second: { x: 0, y: 4 } });
    load(u, 'fire', 'fire'); load(other!, 'ice');
    use(c, u, 'p2_disparo', foes[0]!.pos);
    expect(drumOf(u)).toEqual(['fire']);
    expect(drumOf(other!)).toEqual(['ice']);
    expect(heroSpec(pisRun().heroes[0]!).drum).toBeUndefined();
    // serialización: el tambor y su orden sobreviven al guardado del combate
    const back = JSON.parse(JSON.stringify(c)) as CombatState;
    expect(drumOf(back.units[0]!)).toEqual(['fire']);
  });
});

describe('reacciones', () => {
  const pairs: Array<[Bullet, Bullet]> = [['fire', 'fire'], ['fire', 'ice'], ['fire', 'volt'], ['ice', 'ice'], ['ice', 'volt'], ['volt', 'volt']];
  it('las seis combinaciones y el orden de las dos balas no cambia el resultado', () => {
    expect(Object.keys(REACTIONS)).toHaveLength(6);
    for (const [a, b] of pairs) {
      expect(reactionOf(a, b)).toBe(reactionOf(b, a));
      const run = (x: Bullet, y: Bullet): number[] => {
        const { c, u, foes } = arena({ foes: [{ x: 4, y: 2 }, { x: 5, y: 2 }, { x: 4, y: 3 }, { x: 8, y: 5 }] });
        load(u, x, y);
        const hp = foes.map((f) => f.hp);
        use(c, u, 'p2_fusion', foes[0]!.pos);
        expect(drumOf(u)).toEqual([]);
        return foes.map((f, i) => hp[i]! - f.hp);
      };
      expect(run(a, b)).toEqual(run(b, a));
    }
  });
  it('valores de cada reacción', () => {
    const fuse = (a: Bullet, b: Bullet, foesAt: Pos[] = [{ x: 4, y: 2 }, { x: 5, y: 2 }, { x: 5, y: 3 }, { x: 9, y: 5 }]) => {
      const { c, u, foes } = arena({ foes: foesAt });
      load(u, a, b);
      const hp = foes.map((f) => f.hp);
      use(c, u, 'p2_fusion', foes[0]!.pos);
      return { dmg: foes.map((f, i) => hp[i]! - f.hp), foes };
    };
    let r = fuse('fire', 'fire');
    expect(r.dmg).toEqual([H(14), 0, 0, 0]); expect(r.foes[0]!.statuses.burn?.turns).toBe(2);
    r = fuse('fire', 'ice'); // cruz: (5,2) está en cruz, (5,3) no
    expect(r.dmg).toEqual([H(12), H(12), 0, 0]);
    r = fuse('fire', 'volt'); // salta a los dos más cercanos y quema
    expect(r.dmg).toEqual([H(10), H(10), H(10), 0]); expect(r.foes[2]!.statuses.burn).toBeTruthy();
    r = fuse('ice', 'ice');
    expect(r.dmg).toEqual([H(10), 0, 0, 0]); expect(r.foes[0]!.statuses.slow?.stacks).toBe(2);
    r = fuse('ice', 'volt');
    expect(r.dmg).toEqual([H(10), 0, 0, 0]); expect(r.foes[1]!.statuses.slow?.stacks).toBe(1); expect(r.foes[3]!.statuses.slow).toBeUndefined();
    const { c, u, foes } = arena();
    foes[0]!.armor = 3;
    load(u, 'volt', 'volt');
    const hp = foes[0]!.hp;
    use(c, u, 'p2_fusion', foes[0]!.pos);
    expect(hp - foes[0]!.hp).toBe(H(16)); // ignora sus 3 de armadura
  });
  it('Improvisación arcana: +1 PM con la primera fusión de elementos distintos del turno (no con iguales)', () => {
    const { c, u, foes } = arena();
    load(u, 'fire', 'fire');
    let mp = u.mp; use(c, u, 'p2_fusion', foes[0]!.pos); expect(u.mp).toBe(mp);
    nextOwnTurn(c, u);
    load(u, 'fire', 'ice');
    mp = u.mp; use(c, u, 'p2_fusion', foes[0]!.pos); expect(u.mp).toBe(mp + 1);
    expect(castProblem(c, u, SPELLS.p2_fusion!, foes[0]!.pos)).not.toBeNull(); // una fusión por turno
  });
  it('la previsualización coincide con el resultado y no toca el estado', () => {
    const { c, u, foes } = arena({ foes: [{ x: 4, y: 2 }, { x: 5, y: 2 }, { x: 4, y: 3 }] });
    load(u, 'volt', 'fire', 'ice');
    const snap = JSON.stringify(c);
    const plan = drumPlan(c, u, spellOf(u, 'p2_fusion')!, foes[0]!.pos)!;
    expect(JSON.stringify(c)).toBe(snap);
    expect(plan.reaction).toBe('Tormenta incendiaria');
    expect(plan.spend).toEqual(['volt', 'fire']);
    expect(plan.drum).toEqual(['ice']);
    const hp = foes.map((f) => f.hp);
    use(c, u, 'p2_fusion', foes[0]!.pos);
    expect(plan.targets).toEqual(foes.map((f, i) => ({ unit: f.id, amount: hp[i]! - f.hp })).filter((t) => t.amount > 0));
  });
});

describe('habilidades avanzadas', () => {
  const learnAll = (h: HeroSave): void => { h.boons.push(...REDESIGNS.pistolero!.learnable); };
  it('Giro de tambor, Cámara ardiente (amplía la fusión) y Reacción alquímica (no consume)', () => {
    const { c, u, foes } = arena({ foes: [{ x: 4, y: 2 }, { x: 5, y: 3 }], tweak: learnAll });
    load(u, 'ice', 'volt', 'fire');
    use(c, u, 'p2_giro', u.pos);
    expect(drumOf(u)).toEqual(['volt', 'fire', 'ice']);
    use(c, u, 'p2_reaccion', foes[0]!.pos);
    expect(drumOf(u)).toEqual(['volt', 'fire', 'ice']);
    use(c, u, 'p2_camara', u.pos);
    expect(drumOf(u)).toEqual(['fire', 'fire', 'fire']);
    const hp = foes.map((f) => f.hp);
    use(c, u, 'p2_fusion', foes[0]!.pos);
    expect(foes.map((f, i) => hp[i]! - f.hp)).toEqual([H(14), H(14)]); // Incineración también al pegado
    expect(u.drumWide).toBe(false);
  });
  it('Paso de pólvora (línea recta, respeta obstáculos) y carga una bala; Ruptura rompe escudos; Última palabra vacía el tambor', () => {
    const { c, u, foes } = arena({ obstacles: [{ x: 3, y: 2 }], tweak: learnAll });
    expect(castProblem(c, u, SPELLS.p2_paso!, { x: 3, y: 2 })).toMatch(/bloqueado/);
    use(c, u, 'p2_paso', { x: 2, y: 2 }, ['volt']);
    expect(u.pos).toEqual({ x: 2, y: 2 });
    expect(drumOf(u)).toEqual(['volt']);
    foes[0]!.pos = { x: 2, y: 5 }; foes[0]!.shield = 30;
    const hp = foes[0]!.hp;
    use(c, u, 'p2_ruptura', foes[0]!.pos);
    expect(foes[0]!.shield).toBe(0);
    expect(hp - foes[0]!.hp).toBe(H(14));
    expect(drumOf(u)).toEqual([]);
    expect(castProblem(c, u, SPELLS.p2_ultima!, foes[0]!.pos)).toMatch(/vacío/);
    load(u, 'fire', 'ice', 'fire');
    const hp2 = foes[0]!.hp;
    use(c, u, 'p2_ultima', foes[0]!.pos);
    expect(hp2 - foes[0]!.hp).toBe(H(DRUM.lastWord) * 3);
    expect(drumOf(u)).toEqual([]);
    expect(foes[0]!.statuses.burn && foes[0]!.statuses.slow).toBeTruthy();
  });
});

describe('runas exclusivas', () => {
  const rs = (sr: Record<string, { mod?: string; tf?: string }>) => (h: HeroSave): void => { h.skillRunes = sr; };
  it('las 9 son exclusivas del Pistolero y de su habilidad', () => {
    const ex = Object.values(RUNES2).filter((r) => r.classes?.includes('pistolero'));
    expect(ex).toHaveLength(9);
    for (const r of ex) {
      expect(runeProblem(r, SPELLS[r.spells![0]!], 'pistolero')).toBeNull();
      expect(runeProblem(r, SPELLS[r.spells![0]!], 'esferas')).toMatch(/exclusiva/);
    }
  });
  it('Disparo: Perforante, Propulsora y Réplica (una vez por turno, sin otra bala)', () => {
    const { c, u, foes } = arena({ tweak: rs({ p2_disparo: { mod: 'r2_p_perforante', tf: 'r2_p_replica' } }) });
    foes[0]!.armor = 2;
    load(u, 'fire', 'fire');
    const hp = foes[0]!.hp;
    use(c, u, 'p2_disparo', foes[0]!.pos);
    expect(hp - foes[0]!.hp).toBe(H(9) + H(9) / 2); // sin armadura (Perforante) + réplica al 50%
    expect(drumOf(u)).toEqual(['fire']);
    const hp2 = foes[0]!.hp;
    use(c, u, 'p2_disparo', foes[0]!.pos);
    expect(hp2 - foes[0]!.hp).toBe(H(9)); // sin réplica en el segundo disparo del turno
    const { c: c2, u: u2, foes: f2 } = arena({ tweak: rs({ p2_disparo: { tf: 'r2_p_propulsora' } }) });
    u2.pos = { x: 2, y: 2 };
    use(c2, u2, 'p2_disparo', f2[0]!.pos);
    expect(u2.pos).toEqual({ x: 1, y: 2 });
  });
  it('Recarga: Reserva (+1 ranura), Recarga táctica (sustituye) y Alquimia pura (bala extra en la primera)', () => {
    const { c, u } = arena({ tweak: rs({ p2_recarga: { mod: 'r2_p_reserva', tf: 'r2_p_pura' } }) });
    load(u, 'ice', 'ice');
    use(c, u, 'p2_recarga', u.pos, ['fire', 'volt', 'ice']);
    expect(drumOf(u)).toEqual(['ice', 'ice', 'fire', 'volt', 'ice']); // 5 de capacidad y la bala extra
    nextOwnTurn(c, u);
    u.drum = ['ice'];
    use(c, u, 'p2_recarga', u.pos, ['fire', 'volt', 'ice']);
    expect(drumOf(u)).toEqual(['ice', 'fire', 'volt']); // la bala extra solo en la primera recarga
    const { c: c2, u: u2 } = arena({ tweak: rs({ p2_recarga: { tf: 'r2_p_tactica' } }) });
    load(u2, 'ice', 'ice', 'ice', 'ice');
    use(c2, u2, 'p2_recarga', u2.pos, ['volt', 'fire'], 2);
    expect(drumOf(u2)).toEqual(['ice', 'ice', 'volt', 'ice']);
  });
  it('Reacción residual devuelve la primera bala consumida aunque se elija la segunda', () => {
    const { c, u, foes } = arena({ tweak: rs({ p2_fusion: { tf: 'r2_p_residual' } }) });
    load(u, 'fire', 'ice');
    use(c, u, 'p2_fusion', foes[0]!.pos, ['ice']);
    expect(drumOf(u)).toEqual(['fire']);
  });

  it('Fusión: Catalizador, Reacción residual (una vez por turno) y Trifusión (Cataclismo o fusión normal)', () => {
    const { c, u, foes } = arena({ tweak: rs({ p2_fusion: { mod: 'r2_p_catalizador', tf: 'r2_p_residual' } }) });
    foes[0]!.armor = 2;
    load(u, 'fire', 'fire');
    const hp = foes[0]!.hp;
    use(c, u, 'p2_fusion', foes[0]!.pos, ['fire']);
    expect(hp - foes[0]!.hp).toBe(H(14));
    expect(drumOf(u)).toEqual(['fire']);
    const { c: c2, u: u2, foes: f2 } = arena({ foes: [{ x: 4, y: 2 }, { x: 5, y: 2 }, { x: 7, y: 2 }], tweak: rs({ p2_fusion: { tf: 'r2_p_trifusion' } }) });
    load(u2, 'fire', 'ice', 'volt', 'fire');
    const hp2 = f2.map((f) => f.hp);
    use(c2, u2, 'p2_fusion', f2[0]!.pos);
    expect(f2.map((f, i) => hp2[i]! - f.hp)).toEqual([H(DRUM.cataclysm), H(DRUM.cataclysm), H(DRUM.cataclysmJump)]);
    expect(drumOf(u2)).toEqual(['fire']);
    const { c: c3, u: u3, foes: f3 } = arena({ tweak: rs({ p2_fusion: { tf: 'r2_p_trifusion' } }) });
    load(u3, 'fire', 'fire', 'volt');
    use(c3, u3, 'p2_fusion', f3[0]!.pos);
    expect(drumOf(u3)).toEqual(['volt']); // sin tres distintas: Incineración normal
  });
});

describe('evoluciones', () => {
  it('Tambor imposible + Reacción residual devuelven una sola bala (la elegida); sin bucles', () => {
    const { c, u, foes } = arena({ tweak: (h) => { h.evolutions = ['p2_imposible']; h.skillRunes = { p2_fusion: { tf: 'r2_p_residual' } }; } });
    load(u, 'fire', 'volt');
    use(c, u, 'p2_fusion', foes[0]!.pos, ['volt']);
    expect(drumOf(u)).toEqual(['volt']);
    nextOwnTurn(c, u);
    load(u, 'ice', 'ice');
    use(c, u, 'p2_fusion', foes[0]!.pos);
    expect(drumOf(u)).toEqual(['ice']); // Tambor imposible (1.ª fusión del turno)
  });
  it('Corazón de pólvora: el enemigo rematado por una fusión estalla (sin cadenas)', () => {
    const { c, u, foes } = arena({ foes: [{ x: 4, y: 2 }, { x: 5, y: 2 }, { x: 6, y: 2 }, { x: 9, y: 5 }], tweak: (h) => { h.evolutions = ['p2_polvora']; } });
    foes[0]!.hp = 5; foes[1]!.hp = 6;
    load(u, 'fire', 'fire');
    use(c, u, 'p2_fusion', foes[0]!.pos);
    expect(foes[0]!.hp).toBeLessThanOrEqual(0);
    expect(foes[1]!.hp).toBeLessThanOrEqual(0); // la explosión lo remata…
    expect(foes[2]!.hp).toBe(500); // …pero su muerte no provoca otra explosión
  });
  it('Fantasma del gatillo: tras una fusión, desplazamiento elegido de hasta 2 casillas, una vez por turno', () => {
    const { c, u, foes } = arena({ tweak: (h) => { h.evolutions = ['p2_fantasma']; } });
    load(u, 'fire', 'ice', 'fire', 'ice');
    use(c, u, 'p2_fusion', foes[0]!.pos);
    expect(u.spells.some((s) => s.id === 'p2_fantasma')).toBe(true);
    expect(castProblem(c, u, SPELLS.p2_fantasma!, { x: 3, y: 2 })).not.toBeNull();
    use(c, u, 'p2_fantasma', { x: 1, y: 3 });
    expect(u.pos).toEqual({ x: 1, y: 3 });
    expect(u.spells.some((s) => s.id === 'p2_fantasma')).toBe(false);
  });
  it('se ofrecen tras los jefes y la elección es idempotente', () => {
    const run = pisRun(), h = run.heroes[0]!;
    offerBossReward(run, h);
    expect(h.evoOffer).toEqual(['p2_polvora', 'p2_fantasma', 'p2_imposible']);
    expect(metaAction(run, 'a', { a: 'evolve', idx: 1 })).toBeNull();
    expect(metaAction(run, 'a', { a: 'evolve', idx: 1 })).toMatch(/pendiente/);
    expect(Object.values(EVOLUTIONS).filter((e) => e.cls === 'pistolero')).toHaveLength(3);
  });
});

describe('agentes y validación', () => {
  it('cleanCastOpts descarta lo que no es munición válida', () => {
    expect(cleanCastOpts({ ammo: ['fire', 'x', 3, 'ice', 'volt', 'fire'], slot: 1.5 })).toEqual({ ammo: ['fire', 'ice', 'volt'] });
    expect(cleanCastOpts({ ammo: 'fire', slot: 2 })).toEqual({ slot: 2 });
  });
  it('la IA de campeón juega con el Pistolero 2.0 sin acciones inválidas', () => {
    const { c, u } = arena({ foes: [{ x: 5, y: 1 }, { x: 6, y: 3 }], tweak: (h) => { h.boons.push('p2_camara', 'p2_ultima'); } });
    for (const f of c.units.filter((x) => x.team === 'enemy')) f.hp = f.maxHp = 60;
    u.ai = 'champ'; u.ap = 6;
    let casts = 0;
    for (let i = 0; i < 60 && !c.over; i++) for (const e of runAiTurn(c)) if (e.t === 'cast' && e.unit === u.id) casts++;
    expect(casts).toBeGreaterThan(0);
    expect(u.drumInit).toBe(true);
  });
});

class MemBus { list: MemT[] = []; }
class MemT implements Transport {
  readonly kind = 'local' as const;
  private hs = new Map<string, Array<(p: unknown, from: string) => void>>();
  constructor(readonly id: string, private bus: MemBus) { bus.list.push(this); }
  send(e: string, p: unknown): void { for (const o of this.bus.list) if (o !== this) o.emit(e, structuredClone(p), this.id); }
  emit(e: string, p: unknown, from: string): void { for (const cb of this.hs.get(e) ?? []) cb(p, from); }
  on(e: string, cb: (p: unknown, from: string) => void): void { this.hs.set(e, [...(this.hs.get(e) ?? []), cb]); }
  setPresence(): void { /* nada */ }
  peers(): Peer[] { return this.bus.list.filter((o) => o !== this).map((o) => ({ id: o.id, data: {} })); }
  onPeers(): void { /* nada */ }
  leave(): void { this.bus.list = this.bus.list.filter((o) => o !== this); }
  connected(): boolean { return true; }
}

describe('cooperativo', () => {
  let host: Session, cli: Session;
  beforeEach(() => { vi.useFakeTimers(); const bus = new MemBus(); host = new Session(new MemT('h', bus), 'h', 'ROOM', true, 's'); cli = new Session(new MemT('c', bus), 'c', 'ROOM', false, 's'); });
  afterEach(() => { host.leave(); cli.leave(); vi.useRealTimers(); });
  it('el anfitrión valida la munición elegida por el cliente; los tambores de dos Pistoleros son independientes y se sincronizan', () => {
    const run = newRun('ROOM', 11, [P('h'), P('c')]);
    const units = run.heroes.map((h, i) => heroSpec(h, { x: 0, y: 1 + i * 2 }));
    const { state: c } = createCombat({ seed: 3, w: 10, h: 5, obstacles: [], units: [...units, makeEnemy('esqueleto', { x: 8, y: 2 })] });
    c.deploy = null;
    const cu = c.units.find((x) => x.owner === 'c')!, hu = c.units.find((x) => x.owner === 'h')!;
    c.turn = c.order.indexOf(cu.id);
    run.combat = c; run.phase = 'combat';
    host.resume(run);
    // munición no válida mezclada: el anfitrión la limpia
    cli.act({ a: 'cast', spell: 'p2_inicial', at: cu.pos, ammo: ['volt', 'bogus' as never, 'ice'] });
    const hostC = host.run!.combat!;
    expect(drumOf(hostC.units.find((x) => x.owner === 'c')!)).toEqual(['volt', 'ice']);
    expect(drumOf(hostC.units.find((x) => x.owner === 'h')!)).toEqual([]);
    expect(drumOf(cli.run!.combat!.units.find((x) => x.owner === 'c')!)).toEqual(['volt', 'ice']);
    // el cliente no puede actuar con la unidad de otro
    cli.act({ a: 'cast', spell: 'p2_inicial', at: hu.pos, ammo: ['fire', 'fire'] });
    expect(drumOf(hostC.units.find((x) => x.owner === 'h')!)).toEqual([]);
    // reconexión: el estado reenviado conserva el orden
    host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
    expect(drumOf(cli.run!.combat!.units.find((x) => x.owner === 'c')!)).toEqual(['volt', 'ice']);
  });
});
