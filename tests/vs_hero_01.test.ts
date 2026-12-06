// VS.HERO.01 · Rework y balance del Bárbaro Desatado: sacrificios sin límite por turno, curación por golpe, Brazos,
// Piernas y Avatar del Abismo redefinido. Cubre la validación obligatoria del encargo (puntos 1–16).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeEnemy } from '../src/content/enemies';
import { cast, createCombat, current, endTurn, spellOf } from '../src/core/combat/engine';
import {
  avatarDamagePct, healsOnHit, isAvatar, mutationCells, mutationCount, mutationLevel, mutationSpell, sacrificedThisTurn,
} from '../src/core/combat/metamorphosis';
import type { CombatState, MutationRegion, Pos, Unit } from '../src/core/state';
import { heroSpec, newRun, type HeroSave, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import type { Transport } from '../src/net/transport';

const pos = (x: number, y: number): Pos => ({ x, y });
const build = { owner: 'a', name: 'Brasa', cls: 'barbaro' as const, routes: ['base'] };
const ALL: MutationRegion[] = ['brazos', 'piernas', 'torso', 'corazon'];

/** Bárbaro 2.0 en (5,3) de un tablero 11×7 con enemigos de 150 PV sin armadura; es su primer turno. */
function arena(points: Pos[] = [pos(6, 3), pos(9, 6)], tweak?: (h: HeroSave) => void) {
  const h = newRun('HERO01', 3, [build]).heroes[0]!;
  tweak?.(h);
  const { state: c } = createCombat({ seed: 4, w: 11, h: 7, obstacles: [], units: [heroSpec(h, pos(5, 3)), ...points.map((p) => makeEnemy('esqueleto', p))] });
  c.deploy = null;
  const [u, ...foes] = c.units as [Unit, ...Unit[]];
  c.turn = c.order.indexOf(u.id);
  Object.assign(u, { crit: 0, ap: 20 });
  for (const f of foes) Object.assign(f, { hp: 150, maxHp: 150, armor: 0, shield: 0, traits: [], statuses: {}, ap: 0, mp: 0 });
  const use = (id: string, at: Pos = u.pos, region?: MutationRegion) => cast(c, u.id, 'b2_' + id, at, { region });
  /** Pasa los turnos de los demás hasta volver al Bárbaro, con la recarga normal de PA y PM. */
  const nextTurn = () => {
    for (let i = 0; i < c.order.length * 2 && !c.over; i++) {
      endTurn(c, current(c)!.id);
      if (current(c) === u) break;
      const who = current(c)!; who.ap = 0; who.mp = 0;
    }
  };
  return { c, h, u, foes, use, nextTurn };
}
const notes = (c: CombatState, r: ReturnType<typeof cast>) => (r.ok ? r.events : []).filter((e) => e.t === 'note').map((e) => (e as { text: string }).text);

describe('VS.HERO.01 · sacrificios', () => {
  it('1 · una sola parte: 1 PA y 6 PV, beneficio inmediato y el turno sigue', () => {
    const { c, u, use, foes } = arena();
    expect(use('sacrificio', u.pos, 'brazos').ok).toBe(true);
    expect([u.ap, u.hp, mutationLevel(u, 'brazos')]).toEqual([19, 54, 1]);
    expect(current(c)).toBe(u);
    // puede seguir actuando: Desgarrar ya suma +4
    expect(use('desgarrar', foes[0]!.pos).ok).toBe(true);
    expect(foes[0]!.hp).toBe(150 - 24);
  });

  it('2 · dos y tres partes en un mismo turno, sin repetir ninguna', () => {
    const { c, u, use } = arena();
    expect(use('sacrificio', u.pos, 'brazos').ok).toBe(true);
    expect(use('sacrificio', u.pos, 'piernas').ok).toBe(true);
    expect([u.ap, u.hp, sacrificedThisTurn(c, u)]).toEqual([18, 48, 2]);
    expect(use('sacrificio', u.pos, 'torso').ok).toBe(true);
    expect([u.ap, u.hp, sacrificedThisTurn(c, u)]).toEqual([17, 42, 3]);
    // una parte ya sacrificada no se vuelve a sacrificar (y no cobra nada)
    const r = use('sacrificio', u.pos, 'piernas');
    expect(r.ok).toBe(false);
    expect(r.ok ? '' : r.reason).toMatch(/Ya sacrificada/);
    expect([u.ap, u.hp]).toEqual([17, 42]);
  });

  it('3 · 4 · 6 · 7 · las cuatro en el primer turno: 24 PV, +2 PA, Avatar y +2 PA máximos una sola vez', () => {
    const { c, u, use, nextTurn } = arena();
    expect(c.round).toBe(1);
    let last: ReturnType<typeof cast> | undefined;
    for (const region of ALL) { last = use('sacrificio', u.pos, region); expect(last.ok).toBe(true); }
    expect(u.hp).toBe(60 - 24);
    // 4 PA de sacrificios y 2 de vuelta por el sacrificio total
    expect(u.ap).toBe(20 - 4 + 2);
    expect(notes(c, last!).join(' ')).toMatch(/Sacrificio total.*2 PA/);
    expect(notes(c, last!).join(' ')).toMatch(/Avatar del Abismo/);
    expect(isAvatar(u)).toBe(true);
    expect(u.maxAp).toBe(6 + 2);
    expect(current(c)).toBe(u);
    nextTurn();
    expect(current(c)).toBe(u);
    expect(u.ap).toBe(8);
  });

  it('5 · 6 · las cuatro en turnos distintos: Avatar sí, devolución especial de PA no', () => {
    const { c, u, use, nextTurn } = arena();
    for (const region of ALL) {
      u.ap = 20;
      expect(use('sacrificio', u.pos, region).ok).toBe(true);
      if (region !== 'corazon') { expect(isAvatar(u)).toBe(false); nextTurn(); }
    }
    expect(isAvatar(u)).toBe(true);
    expect(u.ap).toBe(19);
    expect(u.metamorphosis?.fullSacrifice).toBeUndefined();
    expect(u.maxAp).toBe(8);
    expect(u.hp).toBe(60 - 24);
    expect(sacrificedThisTurn(c, u)).toBe(1);
  });

  it('8 · Piernas: +2 PM máximos al instante y en todos los turnos siguientes', () => {
    const { u, use, nextTurn } = arena();
    const mp = u.mp;
    expect(use('sacrificio', u.pos, 'piernas').ok).toBe(true);
    expect([u.maxMp, u.mp]).toEqual([3 + 2, mp + 2]);
    for (let i = 0; i < 3; i++) { nextTurn(); expect(u.mp).toBe(5); }
  });
});

describe('VS.HERO.01 · Brazos', () => {
  it('9 · +4 de daño plano en los golpes a enemigos', () => {
    const { u, foes, use } = arena();
    expect(use('desgarrar', foes[0]!.pos).ok).toBe(true);
    expect(foes[0]!.hp).toBe(130);
    expect(use('sacrificio', u.pos, 'brazos').ok).toBe(true);
    expect(use('desgarrar', foes[0]!.pos).ok).toBe(true);
    expect(foes[0]!.hp).toBe(130 - 24);
    expect(mutationSpell(u, spellOf(u, 'b2_desgarrar')!).text).toMatch(/\+4 de daño/);
  });

  it('10 · costados y detrás del objetivo, según la dirección del ataque, desde las cuatro orientaciones', () => {
    // [dirección, objetivo, detrás, costado A, costado B] con el Bárbaro en (5,3)
    const cases: [string, Pos, Pos, Pos, Pos][] = [
      ['este', pos(6, 3), pos(7, 3), pos(6, 4), pos(6, 2)],
      ['oeste', pos(4, 3), pos(3, 3), pos(4, 2), pos(4, 4)],
      ['sur', pos(5, 4), pos(5, 5), pos(4, 4), pos(6, 4)],
      ['norte', pos(5, 2), pos(5, 1), pos(6, 2), pos(4, 2)],
    ];
    for (const [name, target, behind, sideA, sideB] of cases) {
      const extra = [behind, sideA, sideB];
      const { c, u, foes, use } = arena([target, ...extra]);
      expect(use('sacrificio', u.pos, 'brazos').ok, name).toBe(true);
      const def = mutationSpell(u, spellOf(u, 'b2_desgarrar')!);
      // previsualización = casillas del motor
      expect(mutationCells(c, u, def, target), name).toEqual([target, behind, sideA, sideB]);
      expect(use('desgarrar', target).ok, name).toBe(true);
      expect(foes.map((f) => f.hp), name).toEqual([126, 126, 126, 126]);
      // la casilla detrás del Bárbaro nunca se toca
      expect(mutationCells(c, u, def, target).some((p) => p.x === 2 * u.pos.x - target.x && p.y === 2 * u.pos.y - target.y), name).toBe(false);
    }
  });
});

describe('VS.HERO.01 · pasiva', () => {
  it('11 · 4 PV por golpe a un enemigo desde el inicio, sin fracturas ni remate y sin superar la vida máxima', () => {
    const { u, foes, use } = arena([pos(6, 3), pos(9, 6)]);
    expect(mutationCount(u)).toBe(0);
    u.hp = 30;
    const r = use('desgarrar', foes[0]!.pos);
    expect(r.ok).toBe(true);
    expect(u.hp).toBe(34);
    expect((r.ok ? r.events : []).filter((e) => e.t === 'heal' && e.unit === u.id)).toHaveLength(1);
    u.hp = 58;
    use('desgarrar', foes[0]!.pos);
    expect(u.hp).toBe(60);
    // ni aliados, ni el propio Bárbaro, ni objetos
    const ally = { ...u, id: 99, team: u.team } as Unit;
    expect(healsOnHit(u, ally)).toBe(false);
    expect(healsOnHit(u, u)).toBe(false);
    expect(healsOnHit(u, { ...foes[0]!, ai: 'pillar' })).toBe(false);
    expect(healsOnHit(u, foes[0]!)).toBe(true);
  });
});

describe('VS.HERO.01 · Avatar del Abismo', () => {
  it('12 · el daño de Avatar sigue la vida actual: +5% por cada 10% que falta', () => {
    const { u, foes, use } = arena([pos(6, 3), pos(9, 6)]);
    for (const region of ALL) use('sacrificio', u.pos, region);
    const table: [number, number][] = [[60, 0], [54, 5], [48, 10], [36, 20], [24, 30], [12, 40], [6, 45]];
    for (const [hp, pct] of table) { u.hp = hp; expect(avatarDamagePct(u), `${hp} PV`).toBe(pct); }
    // a 40 % de vida: (20 + 4) × 1,30 = 31; al recuperar vida, el extra baja
    u.hp = 24;
    use('desgarrar', foes[0]!.pos);
    expect(foes[0]!.hp).toBe(150 - 31);
    u.hp = 60;
    use('desgarrar', foes[0]!.pos);
    expect(foes[0]!.hp).toBe(150 - 31 - 24);
  });

  it('13 · sin beneficios duplicados: Avatar, PM de Piernas, PA y curación se aplican una vez', () => {
    const { u, foes, use, nextTurn } = arena([pos(6, 3), pos(9, 6)], (h) => {
      h.skillRunes = { b2_sacrificio: { tf: 'r2_b_aberrante' } };
    });
    for (const region of ALL) use('sacrificio', u.pos, region);
    const after = [u.maxAp, u.maxMp, u.ap];
    // la runa Evolución aberrante permite un segundo nivel: no vuelve a dar Avatar, PM ni la devolución de PA
    nextTurn(); u.ap = 20;
    expect(use('sacrificio', u.pos, 'piernas').ok).toBe(true);
    expect(use('sacrificio', u.pos, 'brazos').ok).toBe(true);
    expect([u.maxAp, u.maxMp]).toEqual([after[0], after[1]]);
    expect(u.ap).toBe(18);
    // un golpe a un enemigo = una curación
    u.hp = 20;
    const r = use('desgarrar', foes[0]!.pos);
    expect((r.ok ? r.events : []).filter((e) => e.t === 'heal' && e.unit === u.id)).toHaveLength(1);
  });

  it('15 · al terminar el combate no queda nada: el siguiente empieza sin fracturas ni bonificaciones', () => {
    const { h, u, use } = arena();
    const saved = JSON.stringify(h);
    for (const region of ALL) use('sacrificio', u.pos, region);
    expect(JSON.stringify(h)).toBe(saved);
    const next = heroSpec(h);
    expect(next.metamorphosis).toBeUndefined();
    expect([next.maxAp, next.maxMp]).toEqual([6, 3]);
    expect(next.metamorphosis?.levels ?? {}).toEqual({});
  });
});

// ---------- 14 · cooperativo: el anfitrión valida y sincroniza ----------
describe('VS.HERO.01 · cooperativo', () => {
  afterEach(() => { vi.useRealTimers(); });
  it('14 · un invitado sacrifica las cuatro partes en su turno; anfitrión e invitado ven lo mismo', () => {
    vi.useFakeTimers();
    const bus = new Map<string, Map<string, (p: unknown, from: string) => void>>();
    const transport = (id: string): Transport => {
      const listeners = new Map<string, (p: unknown, from: string) => void>();
      bus.set(id, listeners);
      return {
        kind: 'local', on: (event, callback) => { listeners.set(event, callback); },
        send: (event, payload) => { for (const [owner, handlers] of bus) if (owner !== id) handlers.get(event)?.(structuredClone(payload), id); },
        setPresence: () => undefined,
        peers: () => [...bus.keys()].filter((owner) => owner !== id).map((owner) => ({ id: owner, data: { host: owner === 'a' } })),
        onPeers: () => undefined,
        leave: () => { bus.delete(id); },
        connected: () => true,
      };
    };
    const host = new Session(transport('a'), 'a', 'HERO01', true, 's');
    const guest = new Session(transport('b'), 'b', 'HERO01', false, 's');
    try {
      const run = newRun('HERO01', 9, [build, { ...build, owner: 'b' }]);
      const { state: c } = createCombat({ seed: 8, w: 9, h: 7, obstacles: [], units: [
        heroSpec(run.heroes[0]!, pos(2, 2)), heroSpec(run.heroes[1]!, pos(3, 2)), makeEnemy('esqueleto', pos(6, 2)),
      ] });
      const b = c.units[1]!;
      c.deploy = null; c.turn = c.order.indexOf(b.id); run.phase = 'combat'; run.combat = c;
      b.ap = 6;
      host.resume(run);
      for (const region of ALL) guest.act({ a: 'cast', spell: 'b2_sacrificio', at: b.pos, region });
      // un quinto intento (parte repetida) lo rechaza el anfitrión sin cobrar
      guest.act({ a: 'cast', spell: 'b2_sacrificio', at: b.pos, region: 'brazos' });
      const hb = host.run!.combat!.units[1]!, gb = guest.run!.combat!.units[1]!;
      expect([hb.hp, hb.ap, hb.maxAp, hb.maxMp, isAvatar(hb)]).toEqual([36, 6 - 4 + 2, 8, 5, true]);
      expect(gb).toEqual(hb);
      expect(mutationCount(host.run!.combat!.units[0]!)).toBe(0);
      host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
      expect(guest.run!.combat!.units[1]!.metamorphosis).toEqual(hb.metamorphosis);
    } finally { host.leave(); guest.leave(); }
  });
});
