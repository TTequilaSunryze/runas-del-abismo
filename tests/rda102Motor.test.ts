// RDA 1.0.02: regresión de los dos cuelgues P0 del combate.
//  · RDA-BUG-100: «Hora del ocaso» derriba al último enemigo marcado y el combate debe cerrarse.
//  · RDA-BUG-101: las copias de una unidad dividida no comparten su estado con el original ni entre ellas.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeEnemy } from '../src/content/enemies';
import { runAiTurn } from '../src/core/combat/ai';
import { cast, createCombat, current, endTurn, startCombat, summon, type CombatSetup } from '../src/core/combat/engine';
import type { CombatState, Unit } from '../src/core/state';
import { heroSpec, newRun, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import type { Peer, Transport } from '../src/net/transport';
import { autoplay, enterNode } from './helpers';

const store = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });

/** Red en memoria: lo que envía uno lo reciben los demás como copia (JSON), igual que en línea. */
class Link implements Transport {
  readonly kind = 'local';
  private on1 = new Map<string, (p: unknown, from: string) => void>();
  constructor(readonly id: string, private bus: Link[]) { bus.push(this); }
  send(e: string, p: unknown): void { for (const l of this.bus) if (l !== this) l.on1.get(e)?.(JSON.parse(JSON.stringify(p ?? null)), this.id); }
  on(e: string, h: (p: unknown, from: string) => void): void { this.on1.set(e, h); }
  setPresence(): void { /* nada */ }
  peers(): Peer[] { return this.bus.filter((l) => l !== this).map((l) => ({ id: l.id, data: {} })); }
  onPeers(): void { /* nada */ }
  leave(): void { this.bus.splice(this.bus.indexOf(this), 1); }
  connected(): boolean { return true; }
}

const HERO = { x: 4, y: 4 };
const FOE = { x: 6, y: 4 };
/** Acechador con Ocaso y Sentencia frente a enemigos de 30 de vida; el primero está en FOE. */
function arena(run: RunState, foes: Array<{ x: number; y: number }>, seed = 5): CombatState {
  const heroes = run.heroes.map((h, i) => ({ ...heroSpec(h, { x: HERO.x, y: HERO.y + i * 2 }), crit: 0, initiative: 99 - i }));
  const { state } = createCombat({ seed, w: 12, h: 9, obstacles: [], units: [...heroes, ...foes.map((p) => ({ ...makeEnemy('esqueleto', p), hp: 30, maxHp: 30, armor: 0, traits: [] }))] });
  for (const u of state.units) if (u.team === 'hero') u.ap = u.maxAp = 30;
  state.turn = state.order.indexOf(state.units[0]!.id);
  return state;
}
const stalker = (owners = ['h']): RunState => {
  const run = newRun('OCAS', 3, owners.map((owner, i) => ({ owner, name: owner, cls: i ? 'arquero' as const : 'acechador' as const, routes: ['base'] })));
  run.heroes[0]!.boons.push('s2_sentencia');
  return run;
};
/** Crea una sombra por casilla y programa Incisión en cada una contra `target`. */
function prepare(s: CombatState, act: (spell: string, at: { x: number; y: number }, shadowId?: number) => void, cells: Array<{ x: number; y: number }>, target: { x: number; y: number }): void {
  const u = s.units[0]!;
  for (const c of cells) { act('s2_presencia', c); act('s2_incision', target, u.shadowEchoes!.at(-1)!.id); u.spells.find((x) => x.id === 's2_incision')!.uses = 0; }
}
const go = (s: CombatState) => (spell: string, at: { x: number; y: number }, shadowId?: number): void => {
  const r = cast(s, s.units[0]!.id, spell, at, shadowId === undefined ? {} : { shadowId });
  expect(r.ok, r.ok ? '' : r.reason).toBe(true);
};

describe('RDA-BUG-100 · Hora del ocaso y el final del combate', () => {
  it('el último enemigo, marcado por Sentencia, cae y el combate termina en victoria', () => {
    const s = arena(stalker(), [FOE]), act = go(s), e = s.units[1]!;
    prepare(s, act, [{ x: 7, y: 4 }], FOE);
    act('s2_sentencia', FOE);
    expect(e.shadowMarkedBy).toEqual([s.units[0]!.id]);
    e.hp = 1;
    act('s2_ocaso', HERO);
    expect(e.hp).toBe(0);
    expect(s.over).toBe('win');
    expect(s.units.some((u) => u.shadowEchoes?.length || u.shadowMarkedBy)).toBe(false);
  });
  it('con más enemigos vivos la marca se consume y el combate sigue', () => {
    const s = arena(stalker(), [FOE, { x: 10, y: 7 }]), act = go(s), e = s.units[1]!;
    prepare(s, act, [{ x: 7, y: 4 }], FOE);
    act('s2_sentencia', FOE);
    e.hp = e.maxHp = 200;
    act('s2_ocaso', HERO);
    expect(e.hp).toBeLessThan(200);
    expect(e.shadowMarkedBy ?? []).toEqual([]);
    expect(s.over).toBeNull();
    expect(endTurn(s, s.units[0]!.id).ok).toBe(true);
  });
  it('varias sombras: el objetivo muere en la primera y las demás no vuelven a golpearlo', () => {
    for (const foes of [[FOE], [FOE, { x: 10, y: 7 }]]) {
      const s = arena(stalker(), foes), act = go(s), e = s.units[1]!;
      prepare(s, act, [{ x: 7, y: 4 }, { x: 6, y: 3 }], FOE);
      act('s2_sentencia', FOE);
      e.hp = 1;
      const r = cast(s, s.units[0]!.id, 's2_ocaso', HERO);
      expect(r.ok).toBe(true);
      expect((r.ok ? r.events : []).filter((x) => x.t === 'death' && x.unit === e.id)).toHaveLength(1);
      expect(s.over).toBe(foes.length === 1 ? 'win' : null);
    }
  });
  it('sin Sentencia el combate se cierra igual', () => {
    const s = arena(stalker(), [FOE]), act = go(s);
    prepare(s, act, [{ x: 7, y: 4 }], FOE);
    s.units[1]!.hp = 1;
    act('s2_ocaso', HERO);
    expect(s.over).toBe('win');
  });
  it('es determinista: el mismo combate da el mismo estado, también tras guardar y cargar a mitad', () => {
    const play = (reload: boolean): string => {
      let s = arena(stalker(), [FOE, { x: 10, y: 7 }], 77);
      prepare(s, go(s), [{ x: 7, y: 4 }], FOE);
      go(s)('s2_sentencia', FOE);
      if (reload) s = JSON.parse(JSON.stringify(s)) as CombatState;
      s.units[1]!.hp = 1;
      go(s)('s2_ocaso', HERO);
      endTurn(s, s.units[0]!.id);
      return JSON.stringify(s);
    };
    expect(play(false)).toBe(play(false));
    expect(play(true)).toBe(play(false));
  });

  describe('en una partida real', () => {
    afterEach(() => { vi.useRealTimers(); store.clear(); });
    const enter = (run: RunState): RunState => {
      enterNode(run, 'combat');
      startCombat(run.combat!);
      run.combat = Object.assign(arena(run, [FOE]), { stage: run.combat!.stage });
      return run;
    };
    it('en solitario: victoria, una sola recompensa y vuelta al mapa', () => {
      vi.useFakeTimers();
      const ses = new Session(new Link('h', []), 'h', 'OCAS', true, 's'), refused: string[] = [];
      ses.onError = (t) => refused.push(t);
      try {
        ses.resume(enter(stalker()));
        const s = ses.run!.combat!, gold = ses.run!.heroes[0]!.gold, step = ses.run!.step, fight = ses.run!.fight;
        const act = (spell: string, at: { x: number; y: number }, shadowId?: number): void => ses.act({ a: 'cast', spell, at, shadowId });
        prepare(s, act, [{ x: 7, y: 4 }], FOE);
        act('s2_sentencia', FOE);
        s.units[1]!.hp = 1;
        act('s2_ocaso', HERO);
        expect(refused).toEqual([]);
        expect(s.over).toBe('win');
        vi.advanceTimersByTime(8000);
        expect(ses.run).toMatchObject({ phase: 'map', combat: null, step: step + 1, fight: fight + 1 });
        const after = ses.run!.heroes[0]!.gold, spells = JSON.stringify(ses.run!.heroes[0]);
        expect(after).toBeGreaterThan(gold);
        vi.advanceTimersByTime(60_000);
        expect(ses.run!.heroes[0]!.gold).toBe(after);
        expect(JSON.stringify(ses.run!.heroes[0])).toBe(spells);
      } finally { ses.leave(); }
    });
    it('en cooperativo: anfitrión e invitado ven la misma victoria', () => {
      vi.useFakeTimers();
      const bus: Link[] = [], host = new Session(new Link('h', bus), 'h', 'OCAS', true, 's'), guest = new Session(new Link('c', bus), 'c', 'OCAS', false, 's');
      try {
        // el acechador es el invitado: sus acciones viajan al anfitrión
        const run = stalker(['c', 'h']);
        host.resume(enter(run));
        const s = host.run!.combat!;
        prepare(s, (spell, at, shadowId) => guest.act({ a: 'cast', spell, at, shadowId }), [{ x: 7, y: 4 }], FOE);
        guest.act({ a: 'cast', spell: 's2_sentencia', at: FOE });
        s.units.find((u) => u.team === 'enemy')!.hp = 1;
        guest.act({ a: 'cast', spell: 's2_ocaso', at: HERO });
        expect(s.over).toBe('win');
        expect(guest.run!.combat!.over).toBe('win');
        vi.advanceTimersByTime(8000);
        expect(host.run!.phase).toBe('map');
        expect(JSON.stringify(guest.run)).toBe(JSON.stringify(host.run));
      } finally { guest.leave(); host.leave(); }
    });
  });
});

/** Todos los objetos que cuelgan de una unidad: ninguno puede ser también de otra. */
function owned(u: Unit): object[] {
  const out: object[] = [], walk = (v: unknown): void => { if (v && typeof v === 'object') { out.push(v); Object.values(v).forEach(walk); } };
  Object.values(u).forEach(walk);
  return out;
}
function noSharing(s: CombatState): void {
  const seen = new Map<object, string>();
  for (const u of s.units) for (const o of owned(u)) { expect(seen.get(o), `${u.name}#${u.id} comparte estado`).toBeUndefined(); seen.set(o, `${u.name}#${u.id}`); }
}
const duel = (kind: string, affixes: string[] = [], extra: Partial<CombatSetup> = {}): CombatState => {
  const run = newRun('SPLT', 4, [{ owner: 'h', name: 'H', cls: 'arquero', routes: ['base'] }]);
  // el estado propio de la Zona 3 lo pone la expedición al montar el combate
  const u = { ...makeEnemy(kind, { x: 7, y: 4 }, 2, 1, affixes.length ? { affixes } : {}), ash: {} };
  const { state } = createCombat({ seed: 8, w: 12, h: 9, obstacles: [], units: [{ ...heroSpec(run.heroes[0]!, HERO), hp: 900, maxHp: 900, initiative: 99, crit: 0 }, u], ...extra });
  state.turn = state.order.indexOf(state.units[0]!.id);
  state.units[0]!.ap = 30;
  return state;
};
/** Derriba a la unidad con un disparo del héroe. */
function shootDown(s: CombatState, u: Unit): void {
  u.hp = 1; u.armor = 0; u.shield = 0;
  const h = s.units[0]!, r = cast(s, h.id, h.spells.find((x) => cast(structuredClone(s), h.id, x.id, u.pos).ok)!.id, u.pos);
  expect(r.ok).toBe(true);
  expect(u.hp).toBe(0);
}

describe('RDA-BUG-101 · unidades que se dividen', () => {
  it('Salamandra escindida: el núcleo detona una vez y la ronda sigue sin excepción', () => {
    const s = duel('salamandra', ['escindido']), sal = s.units[1]!;
    expect(sal.traits).toContain('split');
    shootDown(s, sal);
    const copies = s.units.filter((u) => u.name.includes('menor'));
    expect(copies).toHaveLength(2);
    expect(sal.ash?.core).toBeDefined();
    for (const c of copies) { expect(c.ash?.core).toBeUndefined(); expect(c.ash).not.toBe(sal.ash); }
    noSharing(s);
    // dos rondas completas: aquí fallaba al resolver el núcleo compartido
    let blasts = 0;
    for (let i = 0; i < 12 && s.round < 4 && !s.over; i++) {
      const u = current(s)!, r = u.ai ? runAiTurn(s) : endTurn(s, u.id), ev = Array.isArray(r) ? r : r.ok ? r.events : [];
      blasts += ev.filter((e) => e.t === 'cast' && e.spell === 'e_c_nucleo').length;
    }
    expect(s.round).toBeGreaterThanOrEqual(3);
    expect(blasts).toBe(1);
  });
  it('dos Salamandras y sus copias: cambiar una no cambia a las demás', () => {
    const s = duel('salamandra', ['escindido']);
    summon(s, { ...makeEnemy('salamandra', { x: 9, y: 6 }, 2, 1, { affixes: ['escindido'] }), ash: {} }, { x: 9, y: 6 }, []);
    for (const u of s.units.filter((x) => x.kind === 'salamandra')) shootDown(s, u);
    noSharing(s);
    const [a, b] = s.units.filter((u) => u.name.includes('menor')) as [Unit, Unit], before = JSON.stringify(b);
    a.ash!.stacks = 3; a.resist = { fire: 99 }; a.spells[0]!.cd = 7; a.statuses.burn = { turns: 2, stacks: 2 };
    expect(JSON.stringify(b)).toBe(before);
  });
  it('ninguna unidad que se divide comparte estado con sus copias (todas las zonas)', () => {
    for (const kind of ['hongo', 'ascua', 'larva', 'abominacion', 'limo', 'salamandra', 'esqueleto']) {
      const s = duel(kind, ['escindido']);
      shootDown(s, s.units[1]!);
      expect(s.units.filter((u) => u.name.includes('menor')).length, kind).toBe(2);
      noSharing(s);
    }
  });
  it('el combate no escribe sobre las fichas con las que se creó (unidades, invocaciones y oleadas)', () => {
    const spec = { ...makeEnemy('salamandra', { x: 7, y: 4 }, 2, 1), ash: {}, hp: 40, maxHp: 40 };
    const before = JSON.stringify(spec);
    const s = duel('esqueleto', [], { waves: [{ round: 2, units: [spec] }] });
    summon(s, spec, { x: 8, y: 6 }, []); summon(s, spec, { x: 8, y: 2 }, []);
    noSharing(s);
    autoplay(s, 60);
    expect(JSON.stringify(spec)).toBe(before);
  });
  it('un combate con divisiones avanza igual tras guardarlo y cargarlo', () => {
    let a = duel('salamandra', ['escindido']);
    shootDown(a, a.units[1]!);
    let b = JSON.parse(JSON.stringify(a)) as CombatState;
    for (let i = 0; i < 14 && !a.over; i++) for (const s of [a, b]) { const u = current(s)!; if (u.ai) runAiTurn(s); else endTurn(s, u.id); }
    b = JSON.parse(JSON.stringify(b)) as CombatState; a = JSON.parse(JSON.stringify(a)) as CombatState;
    expect(b).toEqual(a);
  });
});
