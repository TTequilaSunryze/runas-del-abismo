// RDA 1.0.05 — Runas, mejoras y reliquias: una prueba de regresión por incidencia. La matriz completa de runa × habilidad y
// de mejora × habilidad está en tests/runasHabilidades.test.ts.
import { describe, expect, it } from 'vitest';
import { COMMON_EVENTS } from '../src/content/commonEvents';
import { optionOpen } from '../src/content/branching';
import { DAILY_MODS } from '../src/content/modes';
import { PLAYABLE } from '../src/core/classes/classes';
import { REDESIGNS } from '../src/core/classes/redesign';
import { SPELLS } from '../src/core/classes/spells';
import { apCost, cast, castProblem, createCombat, current, endTurn, spellOf, type UnitSpec } from '../src/core/combat/engine';
import { EVOLUTIONS } from '../src/core/evolutions';
import { RELIC_LIST } from '../src/core/relicCatalog';
import { RUNES2, RUNE2_LIST, skillRuneIds } from '../src/core/runes2';
import { alive } from '../src/core/combat/grid';
import type { ClassId, CombatState, Pos, Unit } from '../src/core/state';
import { applyFx, grantRandomRelic } from '../src/game/eventEffects';
import { makeRelicOffer, queueExplicitRelicOffer, relicAction, relicBox, relicOfferKey } from '../src/game/relicLoot';
import { EXPEDITION_PROFILES, generateExpeditionMap, profileWithoutRest, profileWithoutTreasure, validateExpeditionMap, type ExpeditionProfile } from '../src/game/expeditionMap';
import { finishFight, heroMaxHp, heroSpec, newRun, transformRune, type HeroSave, type RunState } from '../src/game/run';

const P = (x: number, y: number): Pos => ({ x, y });
const foe = (pos: Pos, o: Partial<UnitSpec> = {}): UnitSpec => ({
  team: 'enemy', kind: 'maniqui', name: 'E', owner: null, pos, hp: 500, maxHp: 500, shield: 0, armor: 0, power: 0, powerPhys: 0, powerMagic: 0, crit: 0,
  ap: 0, maxAp: 0, mp: 0, maxMp: 0, initiative: 1, apMod: 0, mpMod: 0, resist: {}, statusBonus: 0, statuses: {}, spells: [], ai: 'melee', ...o,
} as UnitSpec);
const solo = (cls: ClassId, seed = 3): RunState => newRun('R105', seed, [{ owner: 'a', name: 'H', cls, routes: ['base'] }]);
function fight(cls: ClassId, edit: (h: HeroSave) => void, foes: UnitSpec[], o: Partial<UnitSpec> = {}, allies: UnitSpec[] = []): { s: CombatState; u: Unit } {
  const h = solo(cls).heroes[0]!;
  h.boons = [...REDESIGNS[cls]!.learnable]; h.relics = [];
  edit(h);
  const { state: s } = createCombat({ seed: 7, w: 10, h: 10, obstacles: [], units: [{ ...heroSpec(h, P(4, 4)), crit: 0, initiative: 99, ap: 6, maxAp: 6, hp: 30, ...o }, ...allies, ...foes] });
  return { s, u: s.units[0]! };
}
const round = (s: CombatState, u: Unit): void => { do endTurn(s, current(s)!.id); while (!s.over && current(s)?.id !== u.id); };

/** Una habilidad de daño de 2 PA o más de cada héroe, con su casilla. */
const HIT: Record<string, [string, Pos]> = {
  arquitecto: ['a2_lanza', P(7, 4)], esferas: ['o2_pulso', P(7, 4)], pistolero: ['p2_disparo', P(7, 4)], carcelero: ['k2_cadena', P(7, 4)],
  arquero: ['r2_perforante', P(7, 4)], zorro: ['z2_llama', P(7, 4)], barbaro: ['b2_desgarrar', P(5, 4)], acechador: ['s2_incision', P(7, 4)],
};

describe('RDA-BUG-203 y RDA-BAL-205 · runa Sacrificio', () => {
  it.each(PLAYABLE)('%s: 1 PA menos y 4 de vida en el primer uso de cada turno, y nada en los siguientes', (cls) => {
    const [id, at] = HIT[cls]!, base = SPELLS[id]!.ap;
    const { s, u } = fight(cls, (h) => { h.skillRunes = { [id]: ['r2_sacrificio'] }; }, [foe(at)], { hp: 20 });
    if (cls === 'pistolero') u.drum = [];
    const paid = (): number => {
      const hp = u.hp, r = cast(s, u.id, id, at);
      if (!r.ok) throw new Error(r.reason);
      const healed = r.events.reduce((n, e) => n + (e.t === 'heal' && e.unit === u.id ? e.amount : 0), 0);
      return hp + healed - u.hp;
    };
    expect(apCost(u, id, s)).toBe(base - 1);
    expect(paid()).toBe(4);
    expect(u.ap).toBe(6 - (base - 1));
    expect(apCost(u, id, s)).toBe(base);
    expect(paid()).toBe(0);
    round(s, u);
    expect(apCost(u, id, s)).toBe(base - 1);
  });
  it('sin vida para pagarla no descuenta ni mata, y consultar el coste no cambia nada', () => {
    const { s, u } = fight('zorro', (h) => { h.skillRunes = { z2_llama: ['r2_sacrificio'] }; }, [foe(P(7, 4))], { hp: 4 });
    const before = JSON.stringify(s);
    expect(apCost(u, 'z2_llama', s)).toBe(2);
    expect(JSON.stringify(s)).toBe(before);
    expect(cast(s, u.id, 'z2_llama', P(7, 4)).ok).toBe(true);
    expect(u.hp).toBe(4);
  });
  it('no multiplica por más de 1,5 el daño sostenido a un objetivo en ningún héroe, tampoco con Eficiente', () => {
    const damage = (cls: ClassId, id: string, at: Pos, runes: string[], ups: string[]): number => {
      const { s, u } = fight(cls, (h) => { h.skillRunes = runes.length ? { [id]: runes } : {}; if (ups.length) h.ups[id] = ups; }, [foe(at, { hp: 9000, maxHp: 9000 })], { hp: 200, maxHp: 200 });
      for (let turn = 0; turn < 6; turn++) {
        if (cls === 'pistolero') u.drum = [];
        while (cast(s, u.id, id, at).ok);
        round(s, u);
      }
      return 9000 - s.units[1]!.hp;
    };
    for (const cls of PLAYABLE) {
      const [id, at] = HIT[cls]!, plain = damage(cls, id, at, [], []);
      expect(damage(cls, id, at, ['r2_sacrificio'], []) / plain, id).toBeLessThanOrEqual(1.5);
    }
    const heavy = damage('zorro', 'z2_fractura', P(7, 4), [], ['efi']);
    expect(damage('zorro', 'z2_fractura', P(7, 4), ['r2_sacrificio'], ['efi']) / heavy).toBeLessThanOrEqual(1.5);
  });
});

describe('RDA-BUG-201 y RDA-BUG-202 · golpes con resolución propia', () => {
  it('el Acechador aplica runas y mejoras también en el ataque guardado de una sombra', () => {
    const { s, u } = fight('acechador', (h) => { h.skillRunes = { s2_incision: ['r2_ruptura'] }; h.ups.s2_incision = ['el_fuego']; }, [foe(P(7, 4), { shield: 3 })], { ap: 12 });
    u.shadowEchoes = [{ id: 90, pos: P(6, 4), turns: 3 }];
    expect(cast(s, u.id, 's2_incision', P(7, 4), { shadowId: 90 }).ok).toBe(true);
    const t = s.units[1]!;
    expect(t.statuses.burn).toBeUndefined(); // programar no golpea
    expect(cast(s, u.id, 's2_ocaso', u.pos).ok).toBe(true);
    expect(t.statuses.burn?.turns).toBe(2);
    expect(t.statuses.vuln).toBeDefined();
  });
  it('Umbrío cura al Zorro el 20% del daño y Tóxico alimenta su transmutación', () => {
    const { s, u } = fight('zorro', (h) => { h.ups.z2_llama = ['el_sombra']; }, [foe(P(7, 4))]);
    cast(s, u.id, 'z2_llama', P(7, 4));
    expect(u.hp).toBe(30 + Math.round((500 - s.units[1]!.hp) * 0.2));
    const b = fight('zorro', (h) => { h.ups.z2_llama = ['el_veneno']; }, [foe(P(7, 4)), foe(P(7, 5))]);
    cast(b.s, b.u.id, 'z2_llama', P(7, 4));
    expect(cast(b.s, b.u.id, 'z2_transmutacion', P(7, 4), { condition: 'poison' }).ok).toBe(true);
    expect(b.s.units[2]!.statuses.poison).toBeDefined();
  });
  it('los golpes secundarios de la clase no disparan runas: Verdugo da 1 PA una sola vez', () => {
    const { s, u } = fight('arquero', (h) => { h.skillRunes = { r2_perforante: ['r2_verdugo'] }; }, [foe(P(5, 4), { hp: 1, maxHp: 1 }), foe(P(6, 4), { hp: 1, maxHp: 1 }), foe(P(9, 9))]);
    cast(s, u.id, 'r2_perforante', P(7, 4));
    expect(s.units.filter((x) => x.team === 'enemy' && !alive(x))).toHaveLength(2);
    expect(u.ap).toBe(6 - 2 + 1);
  });
});

describe('RDA-BUG-112 · Intercambio dimensional', () => {
  it('no se puede ir a una esfera pisada por otra unidad: dos nunca comparten casilla', () => {
    const { s, u } = fight('esferas', () => undefined, [foe(P(6, 4))]);
    s.marks = [{ id: 80, kind: 'orb', pos: P(6, 4), team: 'hero', turns: 3, owner: u.id }, { id: 81, kind: 'orb', pos: P(4, 7), team: 'hero', turns: 3, owner: u.id }];
    const before = JSON.stringify(s);
    expect(cast(s, u.id, 'o2_intercambio', P(6, 4))).toMatchObject({ ok: false, reason: 'Hay alguien en la casilla de esa esfera' });
    expect(JSON.stringify(s)).toBe(before);
    expect(cast(s, u.id, 'o2_intercambio', P(4, 7)).ok).toBe(true);
    expect(u.pos).toEqual(P(4, 7));
  });
});

describe('RDA-BAL-206 · todo lo que se ofrece sirve en solitario', () => {
  const ally = (pos: Pos): UnitSpec => foe(pos, { team: 'hero', owner: 'b', ai: null, initiative: 50 });
  const net = (s: CombatState, u: Unit): void => { s.marks = [P(4, 4), P(4, 7)].map((pos, i) => ({ id: 80 + i, kind: 'node', pos, team: 'hero' as const, turns: 9, owner: u.id })); };
  it('Fortaleza viviente te escuda si estás solo, y solo a los demás si hay grupo', () => {
    const shield = (evo: string[], allies: UnitSpec[]): number => {
      const { s, u } = fight('arquitecto', (h) => { h.evolutions = evo; }, [foe(P(9, 9))], {}, allies);
      net(s, u); round(s, u);
      return u.shield;
    };
    expect(shield(['a2_viviente'], []) - shield([], [])).toBe(4);
    expect(shield(['a2_viviente'], [ally(P(0, 0))])).toBe(shield([], [ally(P(0, 0))]));
  });
  it('Pacto de segunda vida salva una vez al Carcelero en solitario', () => {
    const { s, u } = fight('carcelero', (h) => { h.evolutions = ['k2_segunda']; }, [foe(P(5, 4), { ap: 6, maxAp: 6, power: 400, spells: [{ id: 'e_zarpazo', cd: 0 }] })], { hp: 5 });
    u.prison2 = { souls: ['vital'], marks: [], extracted: {} };
    endTurn(s, u.id);
    expect(cast(s, s.units[1]!.id, 'e_zarpazo', P(4, 4)).ok).toBe(true);
    expect(u.hp).toBe(10);
    expect(u.prison2.souls).toEqual([]);
  });
  it('Guardián de las puertas te devuelve 4 de escudo en solitario', () => {
    const left = (evo: string[]): number => {
      const { s, u } = fight('carcelero', (h) => { h.evolutions = evo; }, [foe(P(5, 4), { ap: 6, maxAp: 6, power: 40, spells: [{ id: 'e_zarpazo', cd: 0 }] })], { hp: 60, maxHp: 60 });
      u.prison2 = { souls: ['protectora'], marks: [], extracted: {} };
      expect(cast(s, u.id, 'k2_liberacion', P(4, 4), { soul: 'protectora' }).ok).toBe(true);
      u.shield = 1;
      endTurn(s, u.id);
      cast(s, s.units[1]!.id, 'e_zarpazo', P(4, 4));
      return u.shield;
    };
    expect(left(['k2_puertas']) - left([])).toBe(4);
  });
  it('Pacto del guardián: sobre ti solo en solitario, y absorbe el 40% del golpe', () => {
    const lost = (pact: boolean): number => {
      const { s, u } = fight('carcelero', () => undefined, [foe(P(5, 4), { ap: 6, maxAp: 6, power: 100, spells: [{ id: 'e_zarpazo', cd: 0 }] })], { hp: 200, maxHp: 200, armor: 0 });
      u.prison2 = { souls: ['protectora'], marks: [], extracted: {} };
      if (pact) expect(cast(s, u.id, 'k2_pacto', P(4, 4)).ok).toBe(true);
      endTurn(s, u.id);
      cast(s, s.units[1]!.id, 'e_zarpazo', P(4, 4));
      return 200 - u.hp;
    };
    const plain = lost(false), sealed = lost(true);
    expect(sealed).toBeGreaterThan(0);
    expect(Math.abs(sealed - plain * 0.6)).toBeLessThanOrEqual(1);
    const { s, u } = fight('carcelero', () => undefined, [foe(P(9, 9))], {}, [ally(P(4, 6))]);
    u.prison2 = { souls: ['protectora'], marks: [], extracted: {} };
    expect(castProblem(s, u, SPELLS.k2_pacto!, P(4, 4))).not.toBeNull();
    expect(castProblem(s, u, SPELLS.k2_pacto!, P(4, 6))).toBeNull();
  });
  it('las runas Protectora y Procesión espectral también actúan en solitario', () => {
    const { s, u } = fight('carcelero', (h) => { h.skillRunes = { k2_siega: ['r2_k2_procesion'] }; }, [foe(P(5, 4))]);
    u.prison2 = { souls: [], marks: [s.units[1]!.id], extracted: {} };
    cast(s, u.id, 'k2_siega', P(5, 4));
    expect(u.shield).toBe(4);
    expect(RUNES2.r2_a_protectora!.text).toContain('En solitario');
    expect(EVOLUTIONS.k2_segunda!.text).toContain('en solitario');
  });
});

describe('RDA-BUG-301 · modificador «Sin descanso»', () => {
  it('cada zona exige un combate más por ruta que el mapa normal, sin perder servicios ni salidas, y el diario lo conserva', () => {
    const fights = (p: ExpeditionProfile): [number, number] => p.combat as [number, number];
    for (const [zone, base] of EXPEDITION_PROFILES.entries()) {
      const plain = profileWithoutTreasure(base), hard = profileWithoutRest(plain);
      expect(fights(hard)).toEqual([fights(plain)[0] + 1, fights(plain)[1] + 1]);
      for (let seed = 1; seed <= 250; seed++) expect(validateExpeditionMap(generateExpeditionMap({ rng: seed * 7919 }, zone, true, true), hard), `zona ${zone + 1}, semilla ${seed}`).toEqual([]);
    }
    const map = (mods: string[]): string => JSON.stringify(newRun('M', 5, [{ owner: 'a', name: 'H', cls: 'zorro', routes: ['base'] }], { mods }).map);
    expect(map(['sin_descanso'])).not.toBe(map([]));
    expect(DAILY_MODS.some((m) => m.id === 'sin_descanso')).toBe(true);
  });
});

describe('RDA-BUG-302 · La Forja de Runas Rotas', () => {
  const [reforge, melt] = COMMON_EVENTS.find((e) => e.id === 'c_forja_runas')!.options;
  it('sin runas, reforjar y fundir están bloqueadas con su motivo', () => {
    const run = solo('zorro');
    run.heroes[0]!.skillRunes = {};
    for (const o of [reforge!, melt!]) { expect(optionOpen(run, o)).toBe(false); expect(o.need).toBeTruthy(); }
  });
  it('con cualquier runa del catálogo engarzada, siempre la cambia por otra que encaja y no es peor', () => {
    const order = ['common', 'rare', 'legendary'];
    for (const cls of PLAYABLE) for (const r of RUNE2_LIST.filter((x) => !x.hidden)) for (const spell of REDESIGNS[cls]!.start) {
      const run = solo(cls), h = run.heroes[0]!;
      h.skillRunes = { [spell]: [r.id] };
      if (r.classes && !r.classes.includes(cls) || r.spells && !r.spells.includes(spell)) continue;
      expect(optionOpen(run, reforge!)).toBe(true);
      expect(transformRune(run, h), `${r.id} en ${spell}`).not.toBeNull();
      const now = Object.values(h.skillRunes).flatMap(skillRuneIds);
      expect(now).toHaveLength(1);
      expect(now[0]).not.toBe(r.id);
      expect(order.indexOf(RUNES2[now[0]!]!.rarity)).toBeGreaterThanOrEqual(order.indexOf(r.rarity));
    }
  });
  it('conserva las demás runas y es determinista', () => {
    const make = (): HeroSave => { const run = solo('zorro'), h = run.heroes[0]!; h.skillRunes = { z2_llama: ['r2_presteza', 'r2_verdugo'], z2_paso: ['r2_z2_ligero'] }; transformRune(run, h); return h; };
    const h = make();
    expect(Object.values(h.skillRunes!).flat()).toEqual(expect.arrayContaining(['r2_verdugo', 'r2_z2_ligero']));
    expect(Object.values(h.skillRunes!).flat()).toHaveLength(3);
    expect(make().skillRunes).toEqual(h.skillRunes);
  });
});

describe('RDA-BUG-305 · reliquias de fin de combate en los combates de acontecimiento', () => {
  const close = (relic: string | null, event: boolean): { gold: number; hp: number; kills: number } => {
    const run = solo('zorro'), h = run.heroes[0]!;
    h.relics = relic ? [relic] : []; h.relicOffers = []; h.gold = 100;
    run.kind = 'combat'; run.phase = 'combat';
    const { state } = createCombat({ seed: 1, w: 6, h: 4, obstacles: [], units: [{ ...heroSpec(h, P(0, 0)), hp: 12 }, foe(P(5, 3))] });
    state.units[0]!.relicKills = 4;
    state.units[0]!.relicBattle = { ...(state.units[0]!.relicBattle ?? {}), gold: relic === 'C11' ? 9 : 0 } as Unit['relicBattle'];
    state.over = 'win'; run.combat = state;
    if (event) run.eventFight = { source: 'EVC.008', wave: 0, owners: ['a'], spec: { kind: 'combat', rewards: [{ kind: 'gold', amount: 50 }] } as never };
    finishFight(run);
    return { gold: h.gold, hp: h.hp, kills: h.relicProgress?.kills ?? 0 };
  };
  it.each([['C11', 9, 0], ['C43', 5, 0], ['R37', 15, 0], ['C22', 0, 3], ['R23', 0, 10], ['L21', 50, 0]] as const)('%s da lo que dice su carta', (id, gold, hp) => {
    const with1 = close(id, true), without = close(null, true);
    expect([with1.gold - without.gold, with1.hp - without.hp]).toEqual([gold, hp]);
    if (id !== 'L21') { const a = close(id, false), b = close(null, false); expect([a.gold - b.gold, a.hp - b.hp]).toEqual([gold, hp]); }
  });
  it('L02 conserva las bajas del combate', () => { expect(close('L02', true).kills).toBe(4); expect(close('L02', false).kills).toBe(4); });
});

describe('RDA-BUG-306 · reliquias de más opciones en los acontecimientos', () => {
  const offer = (relics: string[], times = 1): number[] => {
    const run = solo('zorro'), h = run.heroes[0]!;
    h.relics = relics; h.runeOffers = [];
    for (let i = 0; i < times; i++) applyFx(run, h, { kind: 'rune', rarity: 'common' }, { notes: [], src: 'EVC.011' });
    return h.runeOffers.map((o) => o.runes.length);
  };
  it('runas: R38 en todas; C47 solo en la primera de la zona', () => {
    expect(offer([])).toEqual([1]);
    expect(offer(['R38'], 2)).toEqual([2, 2]);
    expect(offer(['C47'], 2)).toEqual([2, 1]);
  });
  it('hechizos: R40 y C48 añaden una opción', () => {
    const choices = (relics: string[]): number | undefined => {
      const run = solo('zorro'), h = run.heroes[0]!;
      h.relics = relics; h.boons = [];
      applyFx(run, h, { kind: 'learn', choices: 2 }, { notes: [], src: 'x' });
      return h.eventPicks?.map((p) => (p.kind === 'learn' ? p.choices : 0))[0] ?? (h.bossOffer?.length);
    };
    expect([choices([]), choices(['R40']), choices(['C48'])]).toEqual([2, 3, 3]);
  });
});

describe('RDA-CONT-304 · cuatro reliquias retiradas de las ofertas nuevas', () => {
  it('no se ofrecen ni con Tóxico, Herida profunda o cofres', () => {
    const dead = ['C45', 'C38', 'R33', 'C41'];
    for (const cls of PLAYABLE) for (let seed = 1; seed <= 60; seed++) {
      const run = solo(cls, seed), h = run.heroes[0]!;
      expect(h.relicOffers!.flatMap((o) => o.ids).filter((id) => dead.includes(id))).toEqual([]);
      for (let i = 0; i < 10; i++) expect(makeRelicOffer(relicBox(run), [], 'elite').ids.filter((id) => dead.includes(id))).toEqual([]);
    }
    const run = solo('barbaro'), h = run.heroes[0]!;
    for (const build of ['normal', 'toxico', 'herida']) {
      h.ups = build==='toxico' ? { b2_desgarrar:['el_veneno'] } : {};
      h.relics = build==='herida' ? ['R11'] : [];
      for (const r of ['common', 'rare'] as const) for (let i = 0; i < 80; i++) grantRandomRelic(run,h,r);
      expect(h.relics.filter(id=>dead.includes(id))).toEqual([]);
      expect(h.relics).toHaveLength(86);
    }
    delete run.noTreasure;
    for (const source of ['event','chest'] as const) expect(queueExplicitRelicOffer(run,h,source,dead)).toBeNull();
    expect(dead.every((id) => RELIC_LIST.some((r) => r.id === id))).toBe(true);
  });
  it('conserva una oferta guardada y excluye las retiradas al renovarla', () => {
    const run = solo('barbaro'), h = run.heroes[0]!;
    h.relics = ['R39','R11'];
    h.relicOffers = [{ source:'elite', nonce:1, ids:['C45','C38'], exhausted:[] }];
    expect(relicAction(run,h,'take',relicOfferKey(h.relicOffers[0]!,1),'C45')).toBeNull();
    expect(h.relics).toContain('C45');
    h.relicOffers = [{ source:'elite', nonce:2, ids:['C01'], exhausted:[] }];
    expect(relicAction(run,h,'reroll',relicOfferKey(h.relicOffers[0]!,1))).toBeNull();
    expect(h.relicOffers[0]!.ids.filter(id=>['C45','C38','C41','R33'].includes(id))).toEqual([]);
  });
  it('con Tóxico, las tres de veneno actúan de verdad', () => {
    const poison = (relics: string[]): { stacks: number; hp: number } => {
      const { s, u } = fight('barbaro', (h) => { h.relics = relics; h.ups.b2_desgarrar = ['el_veneno']; }, [foe(P(5, 4))]);
      cast(s, u.id, 'b2_desgarrar', P(5, 4)); const stacks = s.units[1]!.statuses.poison!.stacks;
      cast(s, u.id, 'b2_desgarrar', P(5, 4));
      return { stacks, hp: s.units[1]!.hp };
    };
    const plain = poison([]);
    expect(poison(['C38']).stacks).toBe(plain.stacks + 1);
    expect(poison(['R33']).stacks).toBe(plain.stacks + 2);
    expect(poison(['C41']).hp).toBeLessThan(plain.hp);
  });
});

describe('RDA-UX-208 · los textos dicen la cifra que se aplica', () => {
  it('pasiva del Arquitecto, Línea de ejecución, Liberación, Esencia pura, Inercia y Cosecha voraz', () => {
    expect(REDESIGNS.arquitecto!.passive.text).toContain('4 más de daño o da 2 más de escudo');
    expect(SPELLS.r2_ejecucion!.text).toContain('20 de daño');
    expect(SPELLS.k2_liberacion!.text).toMatch(/cura 10.*24 de daño.*12 de escudo/);
    expect(RUNES2.r2_k2_pura!.text).toContain('4 más de daño');
    expect(RUNES2.r2_k2_voraz!.text).toContain('8 más de daño');
    expect(RUNES2.r2_r2_inercia!.text).toContain('85%');
  });
  it('las cifras de Liberación y Cosecha voraz son las del motor', () => {
    const { s, u } = fight('carcelero', () => undefined, [foe(P(7, 4))]);
    u.prison2 = { souls: ['atormentada'], marks: [], extracted: {} };
    cast(s, u.id, 'k2_liberacion', P(7, 4), { soul: 'atormentada' });
    expect(500 - s.units[1]!.hp).toBe(24);
    const reap = (runes: string[]): number => { const b = fight('carcelero', (h) => { h.skillRunes = runes.length ? { k2_siega: runes } : {}; }, [foe(P(5, 4))]); b.u.prison2 = { souls: [], marks: [b.s.units[1]!.id], extracted: {} }; cast(b.s, b.u.id, 'k2_siega', P(5, 4)); return 500 - b.s.units[1]!.hp; };
    expect(reap(['r2_k2_voraz']) - reap([])).toBe(8);
    expect(spellOf(u, 'k2_siega')!.dmg).toEqual(SPELLS.k2_siega!.dmg);
    expect(heroMaxHp(solo('zorro').heroes[0]!)).toBeGreaterThan(0);
  });
});
