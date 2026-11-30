// Fase 5.0: Tejedora de Esferas 2.0 (esferas astrales, trayectorias, colisiones y gravedad).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPELLS } from '../src/core/classes/spells';
import { REDESIGNS, skillsOf } from '../src/core/classes/redesign';
import { ASTRAL, astralPlan, orbsOfOwner } from '../src/core/combat/astral';
import { heroDmg as H } from '../src/core/combat/circuits';
import { cast, castProblem, createCombat, current, endTurn, move, spellOf } from '../src/core/combat/engine';
import { runAiTurn } from '../src/core/combat/ai';
import { makeEnemy } from '../src/content/enemies';
import { EVOLUTIONS } from '../src/core/evolutions';
import { RUNES2, runeProblem } from '../src/core/runes2';
import type { CombatState, Pos, Unit } from '../src/core/state';
import { heroSpec, metaAction, newRun, offerBossReward, runeSkills, skillOffer, type HeroSave, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import type { Peer, Transport } from '../src/net/transport';
import { newRunClassic } from './helpers';

const P = (owner = 'a', cls: HeroSave['cls'] = 'esferas') => ({ owner, name: owner, cls, routes: ['base'] });
const tejRun = (seed = 1): RunState => newRun('T2', seed, [P()]);

/** Combate de prueba: la Tejedora 2.0 en (0,2) y enemigos con mucha vida, sin armadura ni rasgos. */
function arena(opts: { foes?: Pos[]; obstacles?: Pos[]; at?: Pos; tweak?: (h: HeroSave) => void; second?: Pos } = {}): { c: CombatState; u: Unit; foes: Unit[]; other?: Unit } {
  const run = tejRun(), h = run.heroes[0]!;
  h.runeOffers = [];
  opts.tweak?.(h);
  const units = [heroSpec(h, opts.at ?? { x: 0, y: 2 })];
  if (opts.second) { const h2 = newRun('T3', 2, [P('b')]).heroes[0]!; units.push(heroSpec(h2, opts.second)); }
  const foes = (opts.foes ?? [{ x: 9, y: 5 }]).map((p) => makeEnemy('esqueleto', p));
  const { state: c } = createCombat({ seed: 5, w: 12, h: 6, obstacles: opts.obstacles ?? [], units: [...units, ...foes] });
  c.deploy = null;
  const u = c.units[0]!;
  c.turn = c.order.indexOf(u.id);
  u.ap = 99; u.mp = 9;
  for (const f of c.units.filter((x) => x.team === 'enemy')) { f.hp = f.maxHp = 500; f.armor = 0; f.shield = 0; f.dodge = 0; f.traits = []; }
  return { c, u, foes: c.units.filter((x) => x.team === 'enemy'), other: opts.second ? c.units[1] : undefined };
}
const reset = (u: Unit): void => { for (const sp of u.spells) { sp.cd = 0; delete sp.uses; } u.ap = 99; };
/** Lanza una habilidad (el alcance no es lo que se prueba: si hace falta, la Tejedora se coloca y vuelve). */
function use(c: CombatState, u: Unit, id: string, at: Pos): void {
  reset(u);
  const home = { ...u.pos };
  const base = SPELLS[id]!;
  if (castProblem(c, u, base, at)?.match(/alcance|visión/i)) {
    const spot = [{ x: at.x, y: at.y + 2 }, { x: at.x, y: at.y - 2 }, { x: at.x + 2, y: at.y }, { x: at.x - 2, y: at.y }, { x: at.x + 1, y: at.y + 1 }]
      .find((p) => p.x >= 0 && p.y >= 0 && p.x < c.w && p.y < c.h && !c.units.some((x) => x !== u && x.hp > 0 && x.pos.x === p.x && x.pos.y === p.y) && !c.obstacles.includes(`${p.x},${p.y}`));
    if (spot) u.pos = spot;
  }
  const r = cast(c, u.id, id, at);
  if (id !== 'o2_intercambio') u.pos = home;
  if (!r.ok) throw new Error(`${id} ${at.x},${at.y}: ${r.reason}`);
}
const orb = (c: CombatState, u: Unit, at: Pos): void => { c.marks ??= []; c.marks.push({ id: c.nextId++, kind: 'orb', pos: { ...at }, team: u.team, turns: 3, owner: u.id }); };
const orbs = (c: CombatState, u: Unit): string[] => orbsOfOwner(c, u.id).map((m) => `${m.pos.x},${m.pos.y}`);
function nextOwnTurn(c: CombatState, u: Unit): void { do endTurn(c, current(c)!.id); while (current(c)!.id !== u.id && !c.over); u.ap = 99; }

describe('versionado y kit', () => {
  it('las expediciones nuevas usan la Tejedora 2.0; las clásicas, la de siempre', () => {
    const h = tejRun().heroes[0]!;
    expect(h.classV).toBe(2);
    expect(heroSpec(h).spells.filter((s) => s.charges === undefined).map((s) => s.id)).toEqual(['o2_pulso', 'o2_impulso', 'o2_colapso']);
    expect(heroSpec(h).traits).toContain('astral');
    expect(runeSkills(h).map((s) => s.id)).toEqual(['o2_pulso', 'o2_impulso', 'o2_colapso']);
    const old = newRunClassic('V', 1, [P()]).heroes[0]!;
    expect(old.classV).toBeUndefined();
    expect(heroSpec(old).spells.map((s) => s.id)).toContain('t_pulso');
    expect(REDESIGNS.esferas!.learnable).toHaveLength(6);
  });
});

describe('esferas', () => {
  it('Pulso astral: daña y genera la esfera pegada al objetivo (o en la casilla vacía); máximo 3, la cuarta sustituye a la más antigua', () => {
    const { c, u, foes } = arena({ foes: [{ x: 4, y: 2 }] });
    const hp = foes[0]!.hp;
    use(c, u, 'o2_pulso', { x: 4, y: 2 });
    expect(foes[0]!.hp).toBeLessThan(hp);
    expect(orbs(c, u)).toHaveLength(1);
    expect(Math.max(Math.abs(orbsOfOwner(c, u.id)[0]!.pos.x - 4), Math.abs(orbsOfOwner(c, u.id)[0]!.pos.y - 2))).toBe(1);
    use(c, u, 'o2_pulso', { x: 2, y: 0 });
    use(c, u, 'o2_pulso', { x: 2, y: 4 });
    expect(orbs(c, u).slice(1)).toEqual(['2,0', '2,4']);
    use(c, u, 'o2_pulso', { x: 1, y: 0 });
    expect(orbs(c, u)).toEqual(['2,0', '2,4', '1,0']);
  });
  it('no bloquean el paso y duran 3 turnos propios', () => {
    const { c, u } = arena();
    use(c, u, 'o2_pulso', { x: 1, y: 2 });
    expect(move(c, u.id, { x: 2, y: 2 }).ok).toBe(true);
    nextOwnTurn(c, u); nextOwnTurn(c, u);
    expect(orbs(c, u)).toHaveLength(1);
    nextOwnTurn(c, u);
    expect(orbs(c, u)).toHaveLength(0);
  });
  it('Impulso cinético: atraviesa enemigos (6 a cada uno, una vez) y se detiene en los obstáculos', () => {
    const { c, u, foes } = arena({ foes: [{ x: 3, y: 1 }, { x: 4, y: 1 }], obstacles: [{ x: 6, y: 1 }] });
    orb(c, u, { x: 2, y: 1 });
    const hp = foes.map((f) => f.hp);
    use(c, u, 'o2_impulso', { x: 6, y: 1 });
    expect(foes.map((f, i) => hp[i]! - f.hp)).toEqual([H(ASTRAL.passDmg), H(ASTRAL.passDmg)]);
    expect(orbs(c, u)).toEqual(['5,1']);
    expect(castProblem(c, u, SPELLS.o2_impulso!, { x: 3, y: 3 })).toMatch(/alineada/);
  });
  it('Resonancia cinética: dos esferas que chocan se consumen y estallan (12 alrededor, solo a enemigos)', () => {
    const { c, u, foes } = arena({ foes: [{ x: 5, y: 2 }, { x: 9, y: 5 }] });
    orb(c, u, { x: 1, y: 1 }); orb(c, u, { x: 4, y: 1 });
    const hp = foes.map((f) => f.hp), mine = u.hp;
    use(c, u, 'o2_impulso', { x: 4, y: 1 });
    expect(orbs(c, u)).toEqual([]);
    expect(hp[0]! - foes[0]!.hp).toBe(H(ASTRAL.collision));
    expect(foes[1]!.hp).toBe(hp[1]);
    expect(u.hp).toBe(mine);
  });
  it('cada Tejedora controla sus esferas: las de otra no chocan con las suyas', () => {
    const { c, u, other } = arena({ second: { x: 0, y: 5 } });
    orb(c, u, { x: 1, y: 1 }); orb(c, other!, { x: 3, y: 1 });
    use(c, u, 'o2_impulso', { x: 4, y: 1 });
    expect(orbs(c, u)).toEqual(['4,1']);
    expect(orbs(c, other!)).toEqual(['3,1']);
  });
  it('Colapso gravitatorio: atrae una casilla, 8 de daño alrededor y consume la esfera', () => {
    const { c, u, foes } = arena({ foes: [{ x: 6, y: 2 }] });
    orb(c, u, { x: 4, y: 2 });
    const hp = foes[0]!.hp;
    use(c, u, 'o2_colapso', { x: 4, y: 2 });
    expect(foes[0]!.pos).toEqual({ x: 5, y: 2 });
    expect(hp - foes[0]!.hp).toBe(H(ASTRAL.collapseDmg));
    expect(orbs(c, u)).toEqual([]);
  });
  it('la previsualización no toca el estado ni el azar y coincide con el resultado', () => {
    const { c, u, foes } = arena({ foes: [{ x: 3, y: 1 }, { x: 5, y: 2 }] });
    orb(c, u, { x: 1, y: 1 }); orb(c, u, { x: 4, y: 1 });
    const snap = JSON.stringify(c);
    const plan = astralPlan(c, u, spellOf(u, 'o2_impulso')!, { x: 4, y: 1 })!;
    expect(JSON.stringify(c)).toBe(snap);
    const hp = foes.map((f) => f.hp);
    use(c, u, 'o2_impulso', { x: 4, y: 1 });
    expect(plan.targets.map((t) => [t.unit, t.amount])).toEqual(foes.map((f, i) => [f.id, hp[i]! - f.hp]));
    expect(plan.blasts).toEqual([{ x: 4, y: 1 }]);
  });
});

describe('habilidades avanzadas', () => {
  const learnAll = (h: HeroSave): void => { h.boons.push(...REDESIGNS.esferas!.learnable); };
  it('Rebote astral: en diagonal, rebota en los bordes', () => {
    const { c, u } = arena({ tweak: learnAll });
    orb(c, u, { x: 2, y: 2 });
    use(c, u, 'o2_rebote', { x: 3, y: 3 });
    // (2,2) → (3,3) (4,4) (5,5) → rebota abajo → (6,4) (7,3) (8,2)
    expect(orbs(c, u)).toEqual(['8,2']);
  });
  it('Singularidad atrae enemigos y esferas (pueden chocar)', () => {
    const { c, u, foes } = arena({ foes: [{ x: 8, y: 2 }], tweak: learnAll });
    orb(c, u, { x: 5, y: 0 }); orb(c, u, { x: 5, y: 1 });
    use(c, u, 'o2_singularidad', { x: 5, y: 2 });
    expect(foes[0]!.pos).toEqual({ x: 7, y: 2 });
    expect(orbs(c, u)).toEqual([]); // la de (5,0) entra en (5,1)… y chocan
  });
  it('Intercambio dimensional, Fragmentación y Supernova', () => {
    const { c, u, foes } = arena({ foes: [{ x: 4, y: 0 }, { x: 7, y: 2 }, { x: 4, y: 5 }], tweak: learnAll });
    orb(c, u, { x: 4, y: 2 });
    use(c, u, 'o2_intercambio', { x: 4, y: 2 });
    expect(u.pos).toEqual({ x: 4, y: 2 });
    expect(orbs(c, u)).toEqual(['0,2']);
    u.pos = { x: 0, y: 4 };
    orb(c, u, { x: 4, y: 3 });
    const hp = foes.map((f) => f.hp);
    use(c, u, 'o2_fragmentacion', { x: 4, y: 3 });
    expect(foes.map((f, i) => hp[i]! - f.hp)).toEqual([H(ASTRAL.shardDmg), 0, H(ASTRAL.shardDmg)]); // el de (7,2) no está en cruz
    orb(c, u, { x: 6, y: 2 }); orb(c, u, { x: 8, y: 2 });
    const h2 = foes[1]!.hp;
    use(c, u, 'o2_supernova', u.pos);
    expect(h2 - foes[1]!.hp).toBe(H(ASTRAL.collision) * ASTRAL.maxBlasts); // tres esferas cerca, máximo dos explosiones
    expect(orbs(c, u)).toEqual([]);
  });
  it('Órbita letal: la esfera la acompaña y golpea al empezar su turno', () => {
    const { c, u, foes } = arena({ foes: [{ x: 4, y: 3 }], tweak: learnAll });
    use(c, u, 'o2_orbita', u.pos);
    expect(orbsOfOwner(c, u.id)[0]!.sub).toBe('orbit');
    expect(move(c, u.id, { x: 3, y: 2 }).ok).toBe(true);
    expect(orbs(c, u)).toEqual(['3,2']);
    const hp = foes[0]!.hp;
    nextOwnTurn(c, u);
    expect(hp - foes[0]!.hp).toBe(H(ASTRAL.orbitDmg));
  });
});

describe('runas exclusivas', () => {
  const rs = (sr: Record<string, { mod?: string; tf?: string }>) => (h: HeroSave): void => { h.skillRunes = sr; };
  it('las 9 son exclusivas de la Tejedora y de su habilidad', () => {
    const ex = Object.values(RUNES2).filter((r) => r.classes?.includes('esferas'));
    expect(ex).toHaveLength(9);
    for (const r of ex) {
      expect(runeProblem(r, SPELLS[r.spells![0]!], 'esferas')).toBeNull();
      expect(runeProblem(r, SPELLS[r.spells![0]!], 'arquitecto')).toMatch(/exclusiva/);
    }
  });
  it('Pulso: Persistencia astral (+1 turno), Gemela (dos esferas) y Órbita (junto a ella, con escudo)', () => {
    const { c, u } = arena({ tweak: rs({ o2_pulso: { mod: 'r2_t_persistencia', tf: 'r2_t_gemela' } }) });
    use(c, u, 'o2_pulso', { x: 3, y: 3 });
    expect(orbsOfOwner(c, u.id).map((m) => m.turns)).toEqual([4]);
    use(c, u, 'o2_pulso', { x: 9, y: 4 } as Pos);
    const { c: c2, u: u2, foes } = arena({ foes: [{ x: 4, y: 2 }], tweak: rs({ o2_pulso: { tf: 'r2_t_gemela' } }) });
    use(c2, u2, 'o2_pulso', foes[0]!.pos);
    expect(orbs(c2, u2)).toHaveLength(2);
    const { c: c3, u: u3, foes: f3 } = arena({ foes: [{ x: 4, y: 2 }], tweak: rs({ o2_pulso: { tf: 'r2_t_orbita' } }) });
    u3.shield = 0;
    use(c3, u3, 'o2_pulso', f3[0]!.pos);
    expect(orbs(c3, u3)).toEqual(['1,2']);
    expect(u3.shield).toBe(ASTRAL.orbitShield);
  });
  it('Impulso: Aceleración (+2), Rebote (rebota) y Refracción (rayos perpendiculares)', () => {
    const { c, u } = arena({ tweak: rs({ o2_impulso: { mod: 'r2_t_aceleracion' } }) });
    orb(c, u, { x: 1, y: 1 });
    use(c, u, 'o2_impulso', { x: 7, y: 1 });
    expect(orbs(c, u)).toEqual(['7,1']);
    const { c: c2, u: u2 } = arena({ tweak: rs({ o2_impulso: { tf: 'r2_t_rebote' } }) });
    orb(c2, u2, { x: 9, y: 1 });
    use(c2, u2, 'o2_impulso', { x: 11, y: 1 });
    expect(orbs(c2, u2)).toEqual(['9,1']); // 2 hasta el borde, rebota y vuelve 2
    const { c: c3, u: u3, foes } = arena({ foes: [{ x: 4, y: 3 }], tweak: rs({ o2_impulso: { tf: 'r2_t_refraccion' } }) });
    orb(c3, u3, { x: 1, y: 1 });
    const hp = foes[0]!.hp;
    use(c3, u3, 'o2_impulso', { x: 4, y: 1 });
    expect(hp - foes[0]!.hp).toBe(H(ASTRAL.refractDmg));
  });
  it('Colapso: Gravedad (+1 de radio), Singularidad (no consume) y Supernova (estallan las cercanas)', () => {
    const { c, u, foes } = arena({ foes: [{ x: 7, y: 2 }], tweak: rs({ o2_colapso: { mod: 'r2_t_gravedad', tf: 'r2_t_singularidad' } }) });
    orb(c, u, { x: 4, y: 2 });
    use(c, u, 'o2_colapso', { x: 4, y: 2 });
    expect(foes[0]!.pos).toEqual({ x: 6, y: 2 });
    expect(orbs(c, u)).toEqual(['4,2']);
    const { c: c2, u: u2, foes: f2 } = arena({ foes: [{ x: 7, y: 4 }], tweak: rs({ o2_colapso: { tf: 'r2_t_supernova' } }) });
    orb(c2, u2, { x: 4, y: 2 }); orb(c2, u2, { x: 6, y: 3 });
    const hp = f2[0]!.hp;
    use(c2, u2, 'o2_colapso', { x: 4, y: 2 });
    expect(orbs(c2, u2)).toEqual([]);
    expect(hp - f2[0]!.hp).toBe(H(ASTRAL.collision));
  });
});

describe('evoluciones', () => {
  it('Colisionadora (+4 y aparta), Gravitacional (dos casillas) y Orbital (4 esferas y roce)', () => {
    const { c, u, foes } = arena({ foes: [{ x: 5, y: 1 }], tweak: (h) => { h.evolutions = ['t2_colisionadora']; } });
    orb(c, u, { x: 1, y: 1 }); orb(c, u, { x: 4, y: 1 });
    const hp = foes[0]!.hp;
    use(c, u, 'o2_impulso', { x: 4, y: 1 });
    expect(hp - foes[0]!.hp).toBe(H(ASTRAL.collision + ASTRAL.colliderBonus));
    expect(foes[0]!.pos).toEqual({ x: 6, y: 1 });
    const { c: c2, u: u2, foes: f2 } = arena({ foes: [{ x: 6, y: 2 }], tweak: (h) => { h.evolutions = ['t2_gravitacional']; } });
    orb(c2, u2, { x: 3, y: 2 });
    use(c2, u2, 'o2_colapso', { x: 3, y: 2 });
    expect(f2[0]!.pos).toEqual({ x: 6, y: 2 }); // a 3: fuera del radio de 2
    const { c: c3, u: u3, foes: f3 } = arena({ foes: [{ x: 5, y: 3 }], tweak: (h) => { h.evolutions = ['t2_orbital']; } });
    for (const x of [1, 3, 5, 7]) use(c3, u3, 'o2_pulso', { x, y: 0 });
    expect(orbs(c3, u3)).toHaveLength(4);
    orb(c3, u3, { x: 5, y: 4 }); // la quinta sustituye a la más antigua
    const hp3 = f3[0]!.hp;
    nextOwnTurn(c3, u3);
    expect(hp3 - f3[0]!.hp).toBe(H(ASTRAL.orbitalTouch));
  });
  it('se ofrecen tras los jefes (las de su clase, como mucho 2) y la elección es idempotente', () => {
    const run = tejRun(), h = run.heroes[0]!;
    offerBossReward(run, h);
    expect(h.evoOffer).toEqual(['t2_colisionadora', 't2_gravitacional', 't2_orbital']);
    expect(metaAction(run, 'a', { a: 'evolve', idx: 2 })).toBeNull();
    expect(metaAction(run, 'a', { a: 'evolve', idx: 2 })).toMatch(/pendiente/);
    expect(h.evolutions).toEqual(['t2_orbital']);
    expect(Object.values(EVOLUTIONS).filter((e) => e.cls === 'esferas')).toHaveLength(3);
  });
});

describe('progresión y agentes', () => {
  it('ofertas de habilidad avanzada; máximo 6 con sustitución', () => {
    const run = tejRun(), h = run.heroes[0]!;
    expect(skillOffer(run, h).some((o) => o.kind === 'spell' && o.id.startsWith('o2_'))).toBe(true);
    h.boons.push('o2_rebote', 'o2_singularidad', 'o2_orbita');
    expect(skillsOf(h)).toHaveLength(6);
    h.bossOffer = [{ kind: 'spell', id: 'o2_supernova' }];
    expect(metaAction(run, 'a', { a: 'bossreward', idx: 0 })).toMatch(/sustituir/);
    expect(metaAction(run, 'a', { a: 'bossreward', idx: 0, replace: 'o2_orbita' })).toBeNull();
    expect(h.boons).toEqual(['o2_rebote', 'o2_singularidad', 'o2_supernova']);
  });
  it('la IA de campeón juega con la Tejedora 2.0 sin acciones inválidas', () => {
    const { c, u } = arena({ foes: [{ x: 6, y: 1 }, { x: 7, y: 3 }], tweak: (h) => { h.boons.push('o2_supernova', 'o2_singularidad'); } });
    for (const f of c.units.filter((x) => x.team === 'enemy')) f.hp = f.maxHp = 60;
    u.ai = 'champ'; u.ap = 6; u.mp = 4;
    let casts = 0;
    for (let i = 0; i < 80 && !c.over; i++) for (const e of runAiTurn(c)) if (e.t === 'cast' && e.unit === u.id) casts++;
    expect(casts).toBeGreaterThan(0);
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
  it('el anfitrión valida la evolución de la Tejedora del cliente y se sincroniza sin duplicar', () => {
    host.resume(newRun('ROOM', 11, [P('h', 'arquitecto'), P('c')]));
    const hc = (): HeroSave => host.run!.heroes.find((x) => x.owner === 'c')!;
    hc().runeOffers = []; hc().evoOffer = ['t2_colisionadora', 't2_orbital'];
    host.resume(host.run!);
    cli.act({ a: 'evolve', idx: 1 });
    cli.act({ a: 'evolve', idx: 1 });
    expect(hc().evolutions).toEqual(['t2_orbital']);
    host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
    expect(cli.run!.heroes.find((x) => x.owner === 'c')!.evolutions).toEqual(['t2_orbital']);
    expect(cli.run!.heroes.find((x) => x.owner === 'c')!.classV).toBe(2);
  });
});
