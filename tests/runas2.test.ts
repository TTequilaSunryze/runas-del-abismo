// Fase 3.0: Sistema Rúnico 2.0 (runas por habilidad).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLAYABLE } from '../src/core/classes/classes';
import { makeHero } from '../src/core/classes/factory';
import { SPELLS } from '../src/core/classes/spells';
import { apCost, cast, castProblem, createCombat, current, spellOf } from '../src/core/combat/engine';
import { relicBattle } from '../src/core/combat/relicEffects';
import { makeEnemy } from '../src/content/enemies';
import { RUNE2_LIST, RUNES2, placeProblem, resolveSkill, runeProblem, spellTags, type Rune2Def } from '../src/core/runes2';
import type { CombatState, ClassId, Unit } from '../src/core/state';
import { availableNodes, chooseNode, heroSpec, initialRunePending, loadable, metaAction, newRun, runeSkills, runes2, giveReward, type HeroSave, type RunState } from '../src/game/run';
import { makeOffer2, offerKey2, rejectGold } from '../src/game/runes2Loot';
import { relicOfferKey } from '../src/game/relicLoot';
import { Session } from '../src/game/session';
import type { Peer, Transport } from '../src/net/transport';
import { newRunClassic } from './helpers';
import { allPaths } from '../src/game/map';
import { expeditionNodeId, resolveUnknown } from '../src/game/expeditionMap';

const P = (cls: ClassId, owner = 'h') => ({ owner, name: owner, cls, routes: ['base'] });
const R = (id: string): Rune2Def => RUNES2[id]!;
/** Pone una oferta del 2.0 concreta (sin azar) para probar la aplicación. */
const offer = (h: HeroSave, ids: string[]): void => { h.runeOffers = [{ src: 'event', runes: ids, sys: 2 }]; };
/** Primera habilidad del héroe con esas etiquetas. */
function skillWith(h: HeroSave, ...tags: string[]): string | undefined {
  return runeSkills(h).find((sk) => tags.every((t) => spellTags(sk.def).has(t as never)))?.id;
}
/** Un héroe del 2.0 de una clase con alguna habilidad que cumpla las etiquetas. */
function heroWith(...tags: string[]): { run: RunState; h: HeroSave; id: string } {
  for (const cls of PLAYABLE) {
    const run = newRun('T', 1, [P(cls)]), h = run.heroes[0]!;
    h.runeOffers = [];
    if (tags.includes('singleTarget')) delete h.classV;
    const id = skillWith(h, ...tags);
    if (id) return { run, h, id };
  }
  throw new Error(`ninguna clase con ${tags.join('+')}`);
}

describe('arquitectura: dos ranuras independientes y compatibilidad', () => {
  it('las expediciones nuevas usan el 2.0 y las antiguas el sistema anterior', () => {
    const run = newRun('N', 2, [P('arquero')],{legacyMap:true});
    expect(run.runeSys).toBe(2);
    expect(runes2(run.heroes[0]!)).toBe(true);
    expect(run.heroes[0]!.runeOffers![0]!.sys).toBe(2);
    expect(run.heroes[0]!.runeOffers![0]!.runes.every((id) => RUNES2[id]?.rarity === 'common')).toBe(true);
    const old = newRunClassic('N', 2, [P('arquero')]);
    expect(old.runeSys).toBeUndefined();
    expect(runes2(old.heroes[0]!)).toBe(false);
    expect(old.heroes[0]!.runeOffers![0]!.sys).toBeUndefined();
  });

  it('cada habilidad permanente guarda sus runas en orden de engarce (sin ranuras fijas)', () => {
    const { run, h, id } = heroWith('ranged', 'singleTarget', 'damage');
    offer(h, ['r2_presteza']);
    expect(metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: id })).toBeNull();
    offer(h, ['r2_fragmentacion']);
    expect(metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: id })).toBeNull();
    expect(h.skillRunes![id]).toEqual(['r2_presteza', 'r2_fragmentacion']);
    // los consumibles no tienen ranuras
    const unit = heroSpec(h);
    for (const sp of unit.spells.filter((x) => x.charges !== undefined)) expect(unit.runeSlots![sp.id]).toBeUndefined();
    expect(runeSkills(h).some((sk) => unit.spells.find((x) => x.id === sk.id)?.charges !== undefined)).toBe(false);
  });

  it('compatibilidad declarativa con motivo; exclusivas por clase', () => {
    const arrow = SPELLS.flecha!;
    expect(runeProblem(R('r2_presteza'), arrow, 'arquero')).toBeNull();
    expect(runeProblem(R('r2_expansion'), arrow, 'arquero')).toMatch(/área/);
    expect(runeProblem(R('r2_balsamo'), arrow, 'arquero')).toMatch(/cure/);
    expect(runeProblem(R('r2_repulsion'), arrow, 'arquero')).toMatch(/empuje/);
    // exclusiva de clase (definición de prueba, fuera del catálogo público)
    const excl: Rune2Def = { id: 'r2_test_excl', name: 'Prueba', family: 'vida', rarity: 'rare', slot: 'tf', category: 'exclusive', classes: ['arquero'], requires: ['damage'], text: '', ops: [], hidden: true };
    expect(runeProblem(excl, arrow, 'arquero')).toBeNull();
    expect(runeProblem(excl, arrow, 'barbaro')).toMatch(/exclusiva/);
    expect(runeProblem({ ...excl, classes: undefined }, arrow, 'arquero')).toMatch(/sin clase/);
    expect(runeProblem({ ...excl, spells: ['otra'] }, arrow, 'arquero')).toMatch(/esta habilidad/);
    // las exclusivas públicas son de las clases rediseñadas (una clase y una habilidad cada una); rarezas y ranuras
    expect(RUNE2_LIST.filter((r) => r.category === 'exclusive' && !r.hidden).every((r) => r.classes?.length === 1 && r.spells?.length === 1)).toBe(true);
    expect(new Set(RUNE2_LIST.map((r) => r.rarity))).toEqual(new Set(['common', 'rare', 'legendary']));
    expect(new Set(RUNE2_LIST.map((r) => r.slot))).toEqual(new Set(['mod', 'tf']));
    expect(RUNE2_LIST.length).toBeGreaterThanOrEqual(12);
  });

  it('rechaza lo incompatible, la misma runa dos veces y lo que anularía otra runa', () => {
    const { run, h, id } = heroWith('ranged', 'singleTarget', 'damage');
    offer(h, ['r2_expansion']);
    expect(metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: id })).toMatch(/área/);
    expect(h.runeOffers).toHaveLength(1);
    expect(metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: 'no_existe' })).toBe('No tienes esa habilidad');
    offer(h, ['r2_metralla']);
    expect(metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: id })).toBeNull();
    // otra transformación compatible en la misma habilidad: conviven (sin ranuras exclusivas)
    offer(h, ['r2_fragmentacion']);
    expect(metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: id })).toBeNull();
    expect(h.skillRunes![id]).toEqual(['r2_metralla', 'r2_fragmentacion']);
    // Supernova dejaría de ser «a un solo objetivo» para Metralla: se rechaza y no se toca nada
    offer(h, ['r2_supernova']);
    expect(metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: id })).toMatch(/Dejaría sin efecto Metralla/);
    expect(h.skillRunes![id]).toEqual(['r2_metralla', 'r2_fragmentacion']);
    expect(h.runeOffers).toHaveLength(1);
    // la misma runa otra vez
    expect(placeProblem(R('r2_metralla'), runeSkills(h).find((x) => x.id === id)!.def, h.cls, h.skillRunes![id])).toBe('Ya lleva esa runa');
  });
});

describe('resolución de la habilidad efectiva', () => {
  it('modifica de verdad la habilidad, sin tocar la definición original ni el azar', () => {
    const before = JSON.stringify(SPELLS.flecha);
    const base = SPELLS.flecha!;
    const r = resolveSkill(base, ['r2_presteza', 'r2_supernova'], 'arquero');
    expect(r.range[1]).toBe(base.range[1] + 1);
    expect(r.area).toBe(1);
    expect(r.ap).toBe(base.ap + 1);
    expect(resolveSkill(base, ['r2_sacrificio'], 'arquero')).toMatchObject({ ap: base.ap, lifePact: 4 });
    // el descuento es del primer uso del turno (lo cobra el motor); con 1 PA no hay nada que rebajar
    expect(resolveSkill({ ...base, ap: 1 }, ['r2_sacrificio'], 'arquero').lifePact).toBeUndefined();
    // incompatible: no se aplica (el motor usa la misma comprobación)
    expect(JSON.stringify(resolveSkill(base, ['r2_expansion'], 'arquero'))).toBe(JSON.stringify(base));
    expect(JSON.stringify(SPELLS.flecha)).toBe(before);
  });

  it('la previsualización y la ejecución usan la misma habilidad; consultar no consume nada', () => {
    const hero = { ...makeHero({ cls: 'arquero', name: 'A', owner: 'a', routes: ['base'], pos: { x: 0, y: 1 } }) };
    const far = makeEnemy('esqueleto', { x: 6, y: 1 });
    const { state: c } = createCombat({ seed: 3, w: 9, h: 4, obstacles: [], units: [hero, far] });
    const u = c.units[0]!, t = c.units[1]!;
    c.turn = c.order.indexOf(u.id);
    u.ap = 99;
    // sin runas: a 6 casillas está fuera de alcance (2-5)
    expect(castProblem(c, u, SPELLS.flecha!, t.pos)).toMatch(/alcance/);
    u.runeSlots = { flecha: ['r2_presteza'] };
    const rng = c.rng, snap = JSON.stringify(c);
    expect(castProblem(c, u, SPELLS.flecha!, t.pos)).toBeNull();
    expect(spellOf(u, 'flecha')!.range[1]).toBe(6);
    expect(apCost(u, 'flecha', c)).toBe(3);
    expect(c.rng).toBe(rng);
    expect(JSON.stringify(c)).toBe(snap);
    expect(cast(c, u.id, 'flecha', t.pos).ok).toBe(true);
    expect(u.ap).toBe(99 - 3);
  });
});

/** Combate mínimo: un arquero y enemigos con 1 de vida en fila. */
function killing(n: number, slots: Unit['runeSlots']): { c: CombatState; u: Unit; foes: Unit[] } {
  const hero = makeHero({ cls: 'arquero', name: 'A', owner: 'a', routes: ['base'], pos: { x: 0, y: 1 } });
  const foes = Array.from({ length: n }, (_, i) => makeEnemy('esqueleto', { x: 3 + i, y: 1 + (i % 2) }));
  const { state: c } = createCombat({ seed: 9, w: 12, h: 4, obstacles: [], units: [hero, ...foes] });
  const u = c.units[0]!;
  c.turn = c.order.indexOf(u.id);
  u.ap = 99; u.mp = 0; u.runeSlots = slots;
  for (const f of c.units.slice(1)) { f.hp = 1; f.armor = 0; f.shield = 0; }
  return { c, u, foes: c.units.slice(1) };
}

describe('efectos, límites y bucles', () => {
  it('Persecución da PM al rematar una sola vez por turno (y de nuevo al turno siguiente)', () => {
    // 4 enemigos: con el último muerto el combate acaba y ya no hay efectos que aplicar
    const { c, u, foes } = killing(4, { flecha: ['r2_persecucion'] });
    const shoot = (t: Unit) => { const sl = u.spells.find((x) => x.id === 'flecha')!; sl.cd = 0; delete sl.uses; return cast(c, u.id, 'flecha', t.pos); };
    expect(shoot(foes[0]!).ok).toBe(true);
    expect(u.mp).toBe(2);
    expect(shoot(foes[1]!).ok).toBe(true);
    expect(u.mp).toBe(2);
    c.round++; // otro turno
    expect(shoot(foes[2]!).ok).toBe(true);
    expect(u.mp).toBe(4);
  });

  it('Verdugo: +1 PA al rematar, una vez por turno aunque esté en dos habilidades', () => {
    const { c, u, foes } = killing(2, { flecha: ['r2_verdugo'], tiro_rasante: ['r2_verdugo'] });
    const ap0 = u.ap;
    expect(cast(c, u.id, 'flecha', foes[0]!.pos).ok).toBe(true);
    const after1 = u.ap;
    expect(after1).toBe(ap0 - apCost({ ...u, ap: 99 }, 'flecha', c) + 1);
    const p = castProblem(c, u, SPELLS.tiro_rasante!, foes[1]!.pos);
    if (!p) { const cost = apCost(u, 'tiro_rasante', c); expect(cast(c, u.id, 'tiro_rasante', foes[1]!.pos).ok).toBe(true); expect(u.ap).toBe(after1 - cost); }
  });

  it('los golpes secundarios no reactivan efectos: Metralla + Eco terminan y no se multiplican', () => {
    const { c, u, foes } = killing(5, { flecha: ['r2_metralla', 'r2_ruptura'] });
    for (const f of foes) { f.hp = f.maxHp = 500; }
    const r = cast(c, u.id, 'flecha', foes[0]!.pos);
    expect(r.ok).toBe(true);
    const dmg = (r.ok ? r.events : []).filter((e) => e.t === 'damage');
    // golpe principal + 2 rebotes como mucho
    expect(dmg.length).toBeGreaterThanOrEqual(1);
    expect(dmg.length).toBeLessThanOrEqual(3);
    // con Eco: se programa un solo eco, que al resolverse solo hace daño
    u.runeSlots = { flecha: ['r2_eco'] };
    const sl = u.spells.find((x) => x.id === 'flecha')!; sl.cd = 0; delete sl.uses;
    expect(cast(c, u.id, 'flecha', foes[1]!.pos).ok).toBe(true);
    expect(u.runeEchoes ?? []).toHaveLength(1);
  });

  it('Ruptura: romper el escudo deja Vulnerable', () => {
    const { c, u, foes } = killing(1, { flecha: ['r2_ruptura'] });
    const t = foes[0]!;
    t.hp = t.maxHp = 300; t.shield = 2;
    expect(cast(c, u.id, 'flecha', t.pos).ok).toBe(true);
    expect(t.shield).toBe(0);
    expect(t.statuses.vuln).toBeDefined();
  });
});

describe('recompensas', () => {
  it('ofertas válidas: hasta tres distintas, todas compatibles, reproducibles; para todas las clases', () => {
    for (const cls of PLAYABLE) {
      const run = newRun('O', 5, [P(cls)]), h = run.heroes[0]!, skills = runeSkills(h);
      for (const src of ['start', 'event', 'elite', 'boss', 'final', 'shop'] as const) {
        const a = makeOffer2({ rng: 77 }, h, skills, src, { zone: 1 }), b = makeOffer2({ rng: 77 }, h, skills, src, { zone: 1 });
        expect(a).toEqual(b);
        expect(a.sys).toBe(2);
        expect(a.runes.length).toBeLessThanOrEqual(src === 'shop' ? 1 : 3);
        expect(new Set(a.runes).size).toBe(a.runes.length);
        for (const id of a.runes) expect(skills.some((sk) => !runeProblem(R(id), sk.def, h.cls))).toBe(true);
      }
    }
  });

  it('una exclusiva candidata aparece siempre; sin candidatas, se reparten los pesos', () => {
    const excl: Rune2Def = { id: 'r2_test_excl2', name: 'Prueba', family: 'vida', rarity: 'common', slot: 'mod', category: 'exclusive', classes: ['arquero'], requires: ['damage'], text: 'x', ops: [] };
    RUNE2_LIST.push(excl); RUNES2[excl.id] = excl;
    try {
      const run = newRun('X', 5, [P('arquero')]), h = run.heroes[0]!;
      delete h.classV;
      for (let seed = 1; seed < 20; seed++) expect(makeOffer2({ rng: seed }, h, runeSkills(h), 'event').runes).toContain(excl.id);
      const other = newRun('X', 5, [P('barbaro')]).heroes[0]!;
      expect(makeOffer2({ rng: 3 }, other, runeSkills(other), 'event').runes).not.toContain(excl.id);
    } finally { RUNE2_LIST.pop(); delete RUNES2[excl.id]; }
  });

  it('rechazar da oro y consume la oferta; cancelar (no enviar nada) no consume nada', () => {
    const run = newRun('S', 6, [P('arquero')]), h = run.heroes[0]!;
    offer(h, ['r2_presteza']);
    const n = h.runeOffers!.length, g = h.gold;
    expect(metaAction(run, h.owner, { a: 'rune', op: 'skip' })).toBeNull();
    expect(h.runeOffers!.length).toBe(n - 1);
    expect(h.gold).toBe(g + rejectGold(run.zone));
  });

  it('no hay sustituciones: pedirla se rechaza sin consumir; dos modificaciones conviven', () => {
    const { run, h, id } = heroWith('ranged', 'singleTarget', 'damage');
    offer(h, ['r2_presteza']);
    metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: id });
    offer(h, ['r2_penetracion']);
    expect(metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: id, replace: true })).toMatch(/ya no se sustituyen/);
    expect(h.skillRunes![id]).toEqual(['r2_presteza']);
    expect(h.runeOffers).toHaveLength(1);
    expect(metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: id })).toBeNull();
    expect(h.skillRunes![id]).toEqual(['r2_presteza', 'r2_penetracion']);
    expect(h.runeOffers).toEqual([]);
  });

  it('sin equipamiento: eventos y tienda dan runas del 2.0', () => {
    const run = newRun('G', 7, [P('arquero')]), h = run.heroes[0]!;
    expect(run.noGear).toBe(true);
    h.runeOffers = [];
    giveReward(run, h, 'elite', 1);
    expect(h.runeOffers![0]!.sys).toBe(2);
  });
});

describe('persistencia, compatibilidad y cooperativo', () => {
  it('guardar y cargar conserva runas equipadas y ofertas pendientes del 2.0 (sin duplicar)', () => {
    const { run, h, id } = heroWith('ranged', 'singleTarget', 'damage');
    offer(h, ['r2_presteza']);
    metaAction(run, h.owner, { a: 'rune', op: 'apply', idx: 0, spell: id });
    offer(h, ['r2_metralla', 'r2_eco']);
    const saved = JSON.parse(JSON.stringify(run)) as RunState;
    expect(loadable(saved)).toBe(true);
    const h2 = saved.heroes[0]!;
    expect(h2.skillRunes).toEqual(h.skillRunes);
    expect(h2.runeOffers).toEqual([{ src: 'event', runes: ['r2_metralla', 'r2_eco'], sys: 2 }]);
    expect(heroSpec(h2).runeSlots).toEqual(heroSpec(h).runeSlots);
    // cargar dos veces no cambia nada
    expect(loadable(saved)).toBe(true);
    expect(saved.heroes[0]!.runeOffers).toHaveLength(1);
  });

  it('runas guardadas que ya no son válidas no se aplican, pero tampoco se borran', () => {
    const { run, h, id } = heroWith('ranged', 'singleTarget', 'damage');
    h.skillRunes = { [id]: ['r2_expansion', 'no_existe'] };
    expect(loadable(run)).toBe(true);
    expect(heroSpec(h).runeSlots?.[id]).toBeUndefined();
    expect(h.skillRunes[id]).toEqual(['r2_expansion', 'no_existe']);
  });

  it('las expediciones antiguas conservan sus runas globales y su efecto', () => {
    const old = newRunClassic('V', 3, [P('arquero')]);
    const h = old.heroes[0]!;
    h.runes = ['caparazon'];
    expect(heroSpec(h).armor).toBe(heroSpec({ ...h, runes: [] }).armor + 2);
    expect(heroSpec(h).runeSlots).toBeUndefined();
  });
});

function openingChoice(h: HeroSave) {
  const opening = h.runeOffers![0]!;
  const spell = runeSkills(h).find((sk) => !placeProblem(R(opening.runes[0]!), sk.def, h.cls, undefined))!.id;
  return { a: 'rune', op: 'apply', idx: 0, spell, offer: offerKey2(opening, h.runeOffers!.length) } as const;
}
function openingRelic(h:HeroSave) {
  const o=h.relicOffers![0]!;
  return {a:'relic',op:'take',key:relicOfferKey(o,h.relicOffers!.length),id:o.ids[0]} as const;
}

it('la apertura en solitario ofrece runas comunes compatibles y bloquea el combate hasta engarzar una', () => {
  for (const cls of PLAYABLE) {
    const run = newRun('OPEN', 17, [P(cls)],{legacyMap:true});
    const hero = run.heroes[0]!;
    expect(hero.runeOffers).toHaveLength(1);
    expect(hero.runeOffers![0]).toMatchObject({ src: 'start', sys: 2 });
    expect(hero.runeOffers![0]!.runes).toHaveLength(3);
    for (const id of hero.runeOffers![0]!.runes) {
      expect(R(id).rarity).toBe('common');
      expect(runeSkills(hero).some((sk) => !placeProblem(R(id), sk.def, hero.cls, undefined))).toBe(true);
    }
    const node = availableNodes(run)[0]!;
    chooseNode(run, node);
    expect(run.combat).toBeNull();
    expect(metaAction(run, hero.owner, { a: 'rune', op: 'skip' })).toBeTruthy();
    const action = openingChoice(hero);
    expect(metaAction(run, hero.owner, action)).toBeNull();
    expect(metaAction(run, hero.owner, action)).toBeTruthy();
    expect(initialRunePending(run)).toEqual([]);
    chooseNode(run,node);expect(run.combat).toBeNull();
    expect(metaAction(run,hero.owner,openingRelic(hero))).toBeNull();
    chooseNode(run, node);
    expect(run.phase).toBe('combat');
  }
});

// ---------- cooperativo real: anfitrión y cliente sobre un transporte en memoria ----------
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
  it('VS.MAP.02.02: el cliente vota sin revelar, el anfitrión guarda antes de publicar y recupera una sala desconocida',()=>{
    const writes:RunState[]=[];
    vi.stubGlobal('localStorage',{
      getItem:()=>null,removeItem:()=>{},setItem:(k:string,v:string)=>{
        if(k==='rda_snap'){const saved=JSON.parse(v);if(saved.host&&saved.run)writes.push(saved.run);}
      },
    });
    try {
      const r=newRun('ROOM',496,[P('zorro','h'),P('arquero','c')]);
      for(const h of r.heroes){h.relicOffers=[];h.runeOffers=[];h.relics=['C46'];}
      const path=allPaths({layers:r.map,links:r.links})[0]!;
      const d=path.findIndex((i,l)=>r.map[l]![i]==='event'),idx=path[d]!;
      r.step=d;r.at=path[d-1]!;r.trail=path.slice(0,d);
      for(let rng=0;;rng++)if(resolveUnknown({rng})==='rest'){r.rng=rng;break;}
      const id=expeditionNodeId(r.zone,d,idx);
      const before=r.heroes.map(h=>h.gold);
      host.resume(r);const rng=r.rng;
      cli.choose(idx);expect(host.run!.mapResolved?.[id]).toBeUndefined();expect(host.run!.rng).toBe(rng);
      host.choose(idx);expect(cli.run!.room?.kind).toBe('rest');
      expect(writes.at(-1)?.mapResolved?.[id]).toBe('rest');
      expect(cli.run!.mapResolved).toEqual(host.run!.mapResolved);
      expect(cli.run!.heroes.map(h=>h.gold)).toEqual(before.map(g=>g+3));
      const saved=structuredClone(writes.at(-1)!);
      host.resume(saved);expect(cli.run!.room).toEqual(saved.room);expect(cli.run!.rng).toBe(saved.rng);
      const escofinas=cli.run!.heroes.map(h=>h.escofinas??0);
      cli.act({a:'room',op:'rest',idx:1});host.act({a:'room',op:'rest',idx:1});
      expect(writes.at(-1)?.heroes.map(h=>h.escofinas)).toEqual(escofinas.map(n=>n+2));
      host.resume(structuredClone(writes.at(-1)!));
      cli.act({a:'room',op:'rest',idx:1});
      expect(cli.run!.heroes.map(h=>h.escofinas)).toEqual(escofinas.map(n=>n+2));
      cli.act({a:'ready'});host.leaveNode();
      expect(host.run!.phase).toBe('map');expect(host.run!.mapRewards?.[id]).toBe(true);
      expect(writes.at(-1)?.mapRewards?.[id]).toBe(true);
      const done=structuredClone(host.run!);
      cli.act({a:'mapvote',idx,nodeId:id});
      expect(host.run).toEqual(done);
    } finally {vi.unstubAllGlobals();}
  });
  it('VS.MAP: el anfitrión comparte el grafo y conserva selección y progreso al reconectar',()=>{
    host.resume(newRun('ROOM',496,[P('zorro','h'),P('arquero','c')]));
    const original=JSON.stringify([host.run!.map,host.run!.links,host.run!.mapSeed]);
    expect(JSON.stringify([cli.run!.map,cli.run!.links,cli.run!.mapSeed])).toBe(original);
    host.act(openingRelic(host.run!.heroes[0]!));cli.act(openingRelic(cli.run!.heroes[1]!));
    host.choose(0);cli.choose(0);expect(cli.run!.phase).toBe('combat');
    expect(cli.run!.trail).toEqual([0]);host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
    expect(JSON.stringify([cli.run!.map,cli.run!.links,cli.run!.mapSeed])).toBe(original);
    expect(cli.run!.trail).toEqual(host.run!.trail);expect(cli.run!.heroes).toEqual(host.run!.heroes);
  });

  it('sincroniza el turno adicional de L18 y conserva su contador en la reconexión',()=>{
    const r=newRun('ROOM',17,[P('zorro','h'),P('arquero','c')]);
    r.heroes[0]!.relics=['L18'];
    for(const h of r.heroes){h.runeOffers=[];h.relicOffers=[];}
    const a=heroSpec(r.heroes[0]!,{x:0,y:0}),b=heroSpec(r.heroes[1]!,{x:0,y:1});
    a.initiative=999;b.initiative=1;
    const enemy=makeEnemy('esqueleto',{x:5,y:0});enemy.initiative=0;
    const {state:c}=createCombat({seed:321,w:8,h:6,obstacles:[],units:[a,b,enemy]});
    r.phase='combat';r.combat=c;
    const unit=c.units[0]!;relicBattle(unit)!.normalTurns=5;unit.ap=0;unit.mp=0;
    host.resume(r);host.act({a:'end'});
    const own=current(host.run!.combat!)!;
    expect(own.owner).toBe('h');expect(own.ap).toBe(own.maxAp);
    expect(current(cli.run!.combat!)).toEqual(own);
    host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
    expect(current(cli.run!.combat!)?.relicBattle?.extraTurn).toBe(true);
    host.act({a:'end'});
    expect(current(cli.run!.combat!)?.owner).not.toBe('h');
    expect(host.run!.combat).toEqual(cli.run!.combat);
  });

  it('la apertura cooperativa espera a cada héroe y conserva su elección al reanudar', () => {
    host.resume(newRun('ROOM', 17, [P('zorro', 'h'), P('arquero', 'c')],{legacyMap:true}));
    const opening = host.run!;
    const hostChoice = openingChoice(opening.heroes[0]!);
    const guestChoice = openingChoice(cli.run!.heroes[1]!);
    expect(hostChoice.offer).not.toBe(guestChoice.offer);
    cli.act(hostChoice);
    expect(initialRunePending(host.run!)).toHaveLength(2);
    host.act(hostChoice);
    host.goNow();
    cli.choose(availableNodes(opening)[0]!);
    expect(host.run!.mapVotes).toBeUndefined();
    expect(host.run!.combat).toBeNull();
    host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
    expect(initialRunePending(cli.run!).map((h) => h.owner)).toEqual(['c']);
    cli.act(guestChoice);
    cli.act(guestChoice);
    expect(initialRunePending(host.run!)).toEqual([]);
    expect(host.run!.heroes.map((h) => h.runeOffers!.length)).toEqual([0, 0]);
    const hostRelic=openingRelic(host.run!.heroes[0]!),guestRelic=openingRelic(cli.run!.heroes[1]!);
    host.act(hostRelic);
    expect(host.run!.heroes[0]!.relics).toEqual([hostRelic.id]);
    host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
    expect(cli.run!.heroes[0]!.relics).toEqual([hostRelic.id]);
    cli.act(guestRelic);cli.act(guestRelic);
    expect(host.run!.heroes[1]!.relics).toEqual([guestRelic.id]);
    const node = availableNodes(host.run!)[0]!;
    host.choose(node);
    cli.choose(node);
    expect(cli.run!.phase).toBe('combat');
  });

  it('el anfitrión valida la elección del cliente y todos ven la habilidad modificada', () => {
    const run = newRun('ROOM', 11, [P('zorro', 'h'), P('arquero', 'c')]);
    host.resume(run);
    const c = host.run!.heroes.find((x) => x.owner === 'c')!;
    const id = skillWith(c, 'ranged', 'damage')!;
    c.runeOffers = [{ src: 'event', runes: ['r2_presteza', 'r2_expansion'], sys: 2 }];
    host.resume(host.run!);
    // opción incompatible: el anfitrión la rechaza (la interfaz no basta)
    cli.act({ a: 'rune', op: 'apply', idx: 1, spell: id });
    expect(host.run!.heroes.find((x) => x.owner === 'c')!.skillRunes?.[id]).toBeUndefined();
    // un jugador no puede usar la oferta de otro: la acción va siempre a su propio héroe
    expect(host.run!.heroes.find((x) => x.owner === 'h')!.skillRunes).toEqual({});
    // la válida se aplica y se sincroniza
    cli.act({ a: 'rune', op: 'apply', idx: 0, spell: id });
    expect(host.run!.heroes.find((x) => x.owner === 'c')!.skillRunes![id]).toEqual(['r2_presteza']);
    expect(cli.run!.heroes.find((x) => x.owner === 'c')!.skillRunes![id]).toEqual(['r2_presteza']);
    expect(cli.run!.heroes.find((x) => x.owner === 'c')!.runeOffers).toEqual([]);
    // reconexión: el estado reenviado es el mismo y no duplica nada
    host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
    expect(cli.run!.heroes.find((x) => x.owner === 'c')!.skillRunes![id]).toEqual(['r2_presteza']);
    expect(cli.run!.heroes.find((x) => x.owner === 'c')!.runeOffers).toEqual([]);
  });
});
