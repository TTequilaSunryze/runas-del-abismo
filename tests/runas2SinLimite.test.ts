// Sistema Rúnico 2.0 sin límite de runas por hechizo: colección ordenada, migración, validación central y engarce
// sin sustituciones (recompensas, mercader, eventos, combate y cooperativo).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLAYABLE } from '../src/core/classes/classes';
import { SPELLS, type SpellDef } from '../src/core/classes/spells';
import { apCost, cast, createCombat, spellOf } from '../src/core/combat/engine';
import { makeEnemy } from '../src/content/enemies';
import { applyEvolutions } from '../src/core/evolutions';
import { applyRuneOp } from '../src/core/runes';
import {
  RUNE2_LIST, RUNES2, analyzeSkillRunes, cleanSkillRunes, migrateSkillRunes, placeProblem, resolveSkill, runeEligible, runeProblem,
  skillRuneIds, type LegacySkillRunes, type Rune2Def, type Rune2Op,
} from '../src/core/runes2';
import type { ClassId, Unit } from '../src/core/state';
import { pickCandidates } from '../src/game/eventEffects';
import { merchantSockets, type MerchantPurchase } from '../src/game/merchant';
import { chooseNode, heroSpec, loadable, metaAction, newRun, replaceRunes, runeSkills, sacrificeRune, type HeroSave, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import type { Peer, Transport } from '../src/net/transport';

const P = (cls: ClassId, owner = 'h') => ({ owner, name: owner, cls, routes: ['base'] });
const offer = (h: HeroSave, ids: string[]): void => { h.runeOffers = [{ src: 'event', runes: ids, sys: 2 }]; };
const apply = (run: RunState, h: HeroSave, spell: string, idx = 0) => metaAction(run, h.owner, { a: 'rune', op: 'apply', idx, spell });
/** Arquero con sus hechizos clásicos (Flecha: a distancia, a un solo objetivo y con daño). */
function archer(): { run: RunState; h: HeroSave } {
  const run = newRun('SIN', 7, [P('arquero')]), h = run.heroes[0]!;
  delete h.classV; h.runeOffers = [];
  return { run, h };
}

/**
 * Resolución anterior (dos ranuras), copiada de 4f6f454 sin cambios de lógica: referencia independiente para comprobar
 * que una build con una transformación y una modificación resuelve exactamente igual tras migrar.
 */
function legacyResolve(base: SpellDef, sr: LegacySkillRunes, cls: string): SpellDef {
  if (!runeEligible(base) || (!sr.mod && !sr.tf)) return base;
  const spell: SpellDef = structuredClone(base);
  const op2 = (s: SpellDef, op: Rune2Op): void => {
    if (op.op === 'selfHp') { s.selfDmg = (s.selfDmg ?? 0) + op.v; return; }
    if (op.op === 'circuit') { s[op.field] = op.add ? (s[op.field] ?? 0) + op.v : op.v; return; }
    if (op.op === 'grant') { s.grantAux = op.spell; return; }
    applyRuneOp(s, op);
  };
  for (const k of ['tf', 'mod'] as const) {
    const r = sr[k] ? RUNES2[sr[k]!] : undefined;
    if (!r || r.slot !== k || runeProblem(r, base, cls)) continue;
    for (const op of r.ops) {
      const before = spell.runeFx?.length ?? 0;
      op2(spell, op);
      if (op.op === 'trigger') { const fx = spell.runeFx?.find((x) => x.t === op.t); if (fx && (spell.runeFx!.length > before || !fx.src)) { fx.src = r.id; if (r.limit) fx.lim = { ...r.limit }; } }
    }
  }
  return applyEvolutions(spell, []);
}

describe('guardados anteriores { mod, tf }', () => {
  it('toda build válida de dos ranuras se conserva entera y resuelve igual antes y después de migrar', () => {
    let checked = 0;
    for (const cls of PLAYABLE) for (const def of Object.values(SPELLS)) {
      if (!runeEligible(def)) continue;
      const fits = (slot: 'mod' | 'tf') => [undefined, ...RUNE2_LIST.filter((r) => r.slot === slot && !runeProblem(r, def, cls)).map((r) => r.id)];
      for (const mod of fits('mod')) for (const tf of fits('tf')) {
        if (!mod && !tf) continue;
        const legacy: LegacySkillRunes = { ...(mod ? { mod } : {}), ...(tf ? { tf } : {}) };
        const map: Record<string, unknown> = { [def.id]: { ...legacy } };
        migrateSkillRunes(map);
        expect(map[def.id]).toEqual([mod, tf].filter(Boolean));
        // ninguna runa válida se pierde y la habilidad efectiva es idéntica
        expect(cleanSkillRunes(map[def.id], def, cls)).toEqual([mod, tf].filter(Boolean));
        expect(resolveSkill(def, map[def.id], cls)).toEqual(legacyResolve(def, legacy, cls));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(500);
  });

  it('una partida guardada con { mod, tf } (también en combate) se migra sin pérdidas y se puede recargar', () => {
    const { run, h } = archer();
    h.skillRunes = { flecha: { mod: 'r2_presteza', tf: 'r2_fragmentacion' } as unknown as string[] };
    const before = spellOf(heroSpec({ ...h, skillRunes: { flecha: ['r2_presteza', 'r2_fragmentacion'] } }), 'flecha');
    const unit = heroSpec({ ...h, skillRunes: {} });
    unit.runeSlots = { flecha: { tf: 'r2_fragmentacion', mod: 'r2_presteza' } as unknown as string[] };
    run.combat = createCombat({ seed: 1, w: 6, h: 3, obstacles: [], units: [unit, makeEnemy('esqueleto', { x: 4, y: 1 })] }).state;
    const saved = JSON.parse(JSON.stringify(run)) as RunState;
    expect(loadable(saved)).toBe(true);
    expect(saved.heroes[0]!.skillRunes).toEqual({ flecha: ['r2_presteza', 'r2_fragmentacion'] });
    expect(saved.combat!.units[0]!.runeSlots).toEqual({ flecha: ['r2_presteza', 'r2_fragmentacion'] });
    expect(spellOf(heroSpec(saved.heroes[0]!), 'flecha')).toEqual(before);
    // idempotente
    const again = JSON.stringify(saved);
    loadable(saved);
    expect(JSON.stringify(saved)).toBe(again);
  });
});

describe('más de dos runas por hechizo', () => {
  it('Supernova + Expansión + Verdugo: la vista previa y el motor usan el área ampliada; Verdugo devuelve PA una vez por turno', () => {
    const { run, h } = archer();
    // sin Supernova, Expansión no encaja en un hechizo de un solo objetivo
    offer(h, ['r2_expansion']);
    expect(apply(run, h, 'flecha')).toMatch(/área/);
    offer(h, ['r2_supernova', 'r2_expansion', 'r2_verdugo']);
    expect(apply(run, h, 'flecha', 0)).toBeNull();
    offer(h, ['r2_expansion']);
    expect(apply(run, h, 'flecha')).toBeNull();
    offer(h, ['r2_verdugo']);
    expect(apply(run, h, 'flecha')).toBeNull();
    expect(h.skillRunes!.flecha).toEqual(['r2_supernova', 'r2_expansion', 'r2_verdugo']);
    // vista previa: la misma resolución que el motor (Supernova crea área 1, Expansión la lleva a 2)
    const preview = spellOf(heroSpec(h), 'flecha')!;
    expect(preview.area).toBe(2);
    expect(preview.square && preview.fullArea).toBe(true);
    expect(preview.runeFx?.find((x) => x.t === 'hasteOnKill')?.src).toBe('r2_verdugo');
    // motor: golpea a 2 casillas del objetivo, no a 3
    const hero = heroSpec(h, { x: 0, y: 1 });
    const foes = [{ x: 5, y: 1 }, { x: 7, y: 1 }, { x: 2, y: 3 }, { x: 10, y: 1 }].map((p) => makeEnemy('esqueleto', p));
    const { state: c } = createCombat({ seed: 5, w: 12, h: 5, obstacles: [], units: [hero, ...foes] });
    const u = c.units[0]!, [main, side, other, far] = c.units.slice(1) as [Unit, Unit, Unit, Unit];
    c.turn = c.order.indexOf(u.id);
    u.ap = 99; u.mp = 0;
    for (const f of [main, side, other]) { f.hp = 1; f.armor = 0; f.shield = 0; }
    far.hp = far.maxHp = 500;
    const cost = apCost(u, 'flecha', c);
    expect(cast(c, u.id, 'flecha', main.pos).ok).toBe(true);
    expect(main.hp).toBeLessThanOrEqual(0);
    expect(side.hp).toBeLessThanOrEqual(0);
    expect(far.hp).toBe(500);
    // dos remates en el mismo lanzamiento: +1 PA una sola vez
    expect(u.ap).toBe(99 - cost + 1);
    const sl = u.spells.find((x) => x.id === 'flecha')!; sl.cd = 0; delete sl.uses;
    const ap = u.ap;
    expect(cast(c, u.id, 'flecha', other.pos).ok).toBe(true);
    expect(other.hp).toBeLessThanOrEqual(0);
    expect(u.ap).toBe(ap - apCost(u, 'flecha', c));
  });

  it('el mismo id dos veces en un hechizo se rechaza sin consumir la oferta; otra copia en otro hechizo funciona', () => {
    const { run, h } = archer();
    offer(h, ['r2_verdugo']);
    expect(apply(run, h, 'flecha')).toBeNull();
    offer(h, ['r2_verdugo']);
    expect(apply(run, h, 'flecha')).toBe('Ya lleva esa runa');
    expect(h.runeOffers).toHaveLength(1);
    expect(h.skillRunes!.flecha).toEqual(['r2_verdugo']);
    const other = runeSkills(h).find((sk) => sk.id !== 'flecha' && !placeProblem(RUNES2.r2_verdugo, sk.def, h.cls, h.skillRunes![sk.id]))!.id;
    expect(apply(run, h, other)).toBeNull();
    expect(h.skillRunes![other]).toEqual(['r2_verdugo']);
    expect(h.runeOffers).toEqual([]);
  });

  it('un engarce incompatible explica el motivo y no altera la build (ni anula runas ya engarzadas)', () => {
    const { run, h } = archer();
    offer(h, ['r2_metralla']);
    expect(apply(run, h, 'flecha')).toBeNull();
    const build = JSON.stringify(h.skillRunes);
    offer(h, ['r2_supernova']);
    expect(apply(run, h, 'flecha')).toMatch(/Dejaría sin efecto Metralla \(incompatible con Supernova: necesita una habilidad a un solo objetivo\)/);
    expect(JSON.stringify(h.skillRunes)).toBe(build);
    expect(h.runeOffers).toHaveLength(1);
    // una petición de sustitución (cliente anterior) tampoco toca nada
    expect(metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: 'flecha', replace: true })).toMatch(/ya no se sustituyen/);
    expect(JSON.stringify(h.skillRunes)).toBe(build);
  });

  it('dos runas que fijan el mismo campo chocan: la segunda se rechaza con el motivo', () => {
    const fake: Rune2Def = { ...RUNES2.r2_brasa!, id: 'r2_test_hielo', name: 'Escarcha de prueba', ops: [{ op: 'element', el: 'ice' }], hidden: true };
    RUNES2[fake.id] = fake;
    try {
      const def = SPELLS.flecha!;
      expect(placeProblem(fake, def, 'arquero', ['r2_brasa'])).toBe('Choca con Brasa: ambas cambian el elemento del daño');
      // en un guardado manipulado, la primera engarzada gana y la otra no se aplica (determinista)
      const a = analyzeSkillRunes(def, ['r2_brasa', fake.id], 'arquero');
      expect(a.active.map((r) => r.id)).toEqual(['r2_brasa']);
      expect(resolveSkill(def, ['r2_brasa', fake.id], 'arquero').element).toBe('fire');
    } finally { delete RUNES2[fake.id]; }
  });

  it('guardar y recargar con tres o más runas las conserva todas, en orden', () => {
    const { run, h } = archer();
    h.skillRunes = { flecha: ['r2_supernova', 'r2_expansion', 'r2_verdugo', 'r2_penetracion'] };
    const copy = JSON.parse(JSON.stringify(run)) as RunState;
    expect(loadable(copy)).toBe(true);
    expect(copy.heroes[0]!.skillRunes!.flecha).toEqual(['r2_supernova', 'r2_expansion', 'r2_verdugo', 'r2_penetracion']);
    expect(heroSpec(copy.heroes[0]!).runeSlots!.flecha).toEqual(['r2_supernova', 'r2_expansion', 'r2_verdugo', 'r2_penetracion']);
    expect(spellOf(heroSpec(copy.heroes[0]!), 'flecha')).toEqual(spellOf(heroSpec(h), 'flecha'));
  });

  it('las runas exclusivas de un hechizo pueden ir las tres juntas (modificación y dos transformaciones)', () => {
    for (const spell of ['a2_inscripcion', 'a2_lanza', 'a2_bastion', 'k2_liberacion', 'z2_paso']) {
      const ids = RUNE2_LIST.filter((r) => r.spells?.includes(spell)).map((r) => r.id);
      const cls = RUNES2[ids[0]!]!.classes![0]!;
      expect(analyzeSkillRunes(SPELLS[spell]!, ids, cls).problems).toEqual({});
    }
  });
});

describe('mecánicas que retiran o trasladan runas', () => {
  it('el sacrificio de un evento no deja runas sin efecto y la sustitución de un hechizo traslada las compatibles', () => {
    const { h } = archer();
    h.skillRunes = { flecha: ['r2_supernova', 'r2_expansion', 'r2_verdugo'] };
    // Supernova no se puede entregar mientras Expansión dependa de su área
    const legend = pickCandidates(h, { from: 'rune', rarity: 'legendary', count: 1 });
    expect(legend.some((c) => c.id === 'flecha:r2_supernova')).toBe(false);
    expect(pickCandidates(h, { from: 'rune', rarity: 'legendary', count: 1, transform: 'legendary' }).some((c) => c.id === 'flecha:r2_supernova')).toBe(true);
    // el sacrificio genérico entrega primero modificaciones (la última engarzada)
    expect(sacrificeRune(h)).toBe('Verdugo');
    expect(h.skillRunes.flecha).toEqual(['r2_supernova', 'r2_expansion']);
    // traslado: se conservan en orden las que encajan en el hechizo nuevo
    h.skillRunes = { flecha: ['r2_verdugo', 'r2_penetracion', 'r2_supernova'] };
    const moved = replaceRunes(h, 'flecha', 'tiro_rasante');
    expect([...moved.kept, ...moved.lost].sort()).toEqual(['r2_penetracion', 'r2_supernova', 'r2_verdugo']);
    expect(moved.runes).toEqual(moved.kept);
    for (const id of moved.runes) expect(skillRuneIds(moved.runes).filter((x) => x === id)).toHaveLength(1);
  });
});

describe('mercader: comprar y engarzar sin sustituciones', () => {
  function shop(): { run: RunState; h: HeroSave; buy: MerchantPurchase; id: string } {
    const run = newRun('SHOP', 2026, [P('arquero', 'p0')], { legacyMap: true });
    run.map = [['combat'], ['shop'], ['combat', 'treasure'], ['elite', 'rest'], ['boss']];
    run.links = [[[0]], [[0, 1]], [[0], [1]], [[0], [0]]];
    run.at = 0; run.step = 1;
    const h = run.heroes[0]!;
    h.gold = 1000; h.relicOffers = []; h.runeOffers = [];
    chooseNode(run, 0);
    const offers = run.merchant!.offers[h.owner]!;
    const index = offers.findIndex(({ product }) => product.kind === 'rune');
    // Verdugo (universal, con daño) encaja en varios hechizos del arquero: el caso es determinista
    offers[index]!.product = { kind: 'rune', id: 'r2_verdugo' };
    return { run, h, id: 'r2_verdugo', buy: { a: 'merchantbuy', nonce: run.merchant!.nonce, index, left: offers[index]!.left } };
  }

  it('un destino que ya lleva ese id se rechaza sin cobrar ni consumir existencias; la sustitución no existe', () => {
    const { run, h, buy, id } = shop();
    const target = merchantSockets(h, id).find((x) => !x.problem)!.spell;
    h.skillRunes = { ...(h.skillRunes ?? {}), [target]: [...skillRuneIds(h.skillRunes?.[target]), id] };
    const runes = JSON.stringify(h.skillRunes), offer0 = run.merchant!.offers[h.owner]![buy.index]!;
    expect(merchantSockets(h, id).find((x) => x.spell === target)!.problem).toBe('Ya lleva esa runa');
    expect(merchantSockets(h, id).some((x) => !x.problem)).toBe(true);
    expect(metaAction(run, h.owner, { ...buy, target })).toBe('Ya lleva esa runa');
    expect(metaAction(run, h.owner, { ...buy, target, replace: id })).toMatch(/ya no se sustituyen/);
    expect(h.gold).toBe(1000);
    expect(offer0.left).toBe(buy.left);
    expect(JSON.stringify(h.skillRunes)).toBe(runes);
  });

  it('«Comprar y engarzar» en un destino disponible cobra una vez y añade la runa', () => {
    const { run, h, buy, id } = shop();
    const target = merchantSockets(h, id).find((x) => !x.problem)!.spell;
    const before = skillRuneIds(h.skillRunes?.[target]);
    expect(metaAction(run, h.owner, { ...buy, target })).toBeNull();
    expect(h.skillRunes![target]).toEqual([...before, id]);
    const paid = h.gold;
    expect(metaAction(run, h.owner, { ...buy, target })).toBe('La oferta ha cambiado');
    expect(h.gold).toBe(paid);
  });
});

// ---------- cooperativo: anfitrión y cliente sobre un transporte en memoria ----------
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

  it('el anfitrión valida tres runas del invitado, rechaza el duplicado y ambos ven la misma build y habilidad', () => {
    const run = newRun('ROOM', 11, [P('zorro', 'h'), P('arquero', 'c')]);
    const guest = run.heroes[1]!;
    delete guest.classV;
    for (const x of run.heroes) { x.runeOffers = []; x.relicOffers = []; }
    // una partida antigua del invitado, todavía con la forma { mod, tf }
    guest.skillRunes = { flecha: { tf: 'r2_supernova' } as unknown as string[] };
    host.resume(run);
    const me = () => host.run!.heroes[1]!, them = () => cli.run!.heroes[1]!;
    expect(me().skillRunes!.flecha).toEqual(['r2_supernova']);
    me().runeOffers = [{ src: 'event', runes: ['r2_expansion', 'r2_verdugo'], sys: 2 }];
    host.resume(host.run!);
    cli.act({ a: 'rune', op: 'apply', idx: 0, spell: 'flecha' });
    me().runeOffers = [{ src: 'event', runes: ['r2_verdugo'], sys: 2 }];
    host.resume(host.run!);
    cli.act({ a: 'rune', op: 'apply', idx: 0, spell: 'flecha' });
    me().runeOffers = [{ src: 'event', runes: ['r2_verdugo'], sys: 2 }];
    host.resume(host.run!);
    cli.act({ a: 'rune', op: 'apply', idx: 0, spell: 'flecha' });
    expect(me().skillRunes!.flecha).toEqual(['r2_supernova', 'r2_expansion', 'r2_verdugo']);
    expect(me().runeOffers).toHaveLength(1);
    expect(them().skillRunes).toEqual(me().skillRunes);
    expect(them().runeOffers).toEqual(me().runeOffers);
    expect(spellOf(heroSpec(them()), 'flecha')).toEqual(spellOf(heroSpec(me()), 'flecha'));
    expect(spellOf(heroSpec(them()), 'flecha')!.area).toBe(2);
  });
});
