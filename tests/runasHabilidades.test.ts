// RDA-TEC-213: cada runa genérica engarzada en cada habilidad vigente (kit 2.0) debe cambiar algo al jugarla.
// Se lanza la habilidad con y sin la runa en tres situaciones (objetivo vivo, remate y escudo) y se compara el combate
// al lanzarla y una ronda después. Hasta RDA 1.0.05 había 140 parejas sin efecto (RDA-BUG-201), marcadas con `it.fails`:
// ahora son pruebas normales.
import { describe, expect, it } from 'vitest';
import { PLAYABLE } from '../src/core/classes/classes';
import { REDESIGNS } from '../src/core/classes/redesign';
import { SPELLS } from '../src/core/classes/spells';
import { apCost, cast, createCombat, current, endTurn, spellOf, type UnitSpec } from '../src/core/combat/engine';
import { RUNE2_LIST, placeProblem } from '../src/core/runes2';
import { UPGRADES, canUpgrade } from '../src/core/upgrades';
import type { ClassId, CombatState, Pos, Unit } from '../src/core/state';
import { heroSpec, newRun } from '../src/game/run';

const P = (x: number, y: number): Pos => ({ x, y });
const dummy = (pos: Pos, o: Partial<UnitSpec> = {}): UnitSpec => ({
  team: 'enemy', kind: 'maniqui', name: 'E', owner: null, pos, hp: 500, maxHp: 500, shield: 0, armor: 0, power: 0, powerPhys: 0, powerMagic: 0, crit: 0,
  ap: 6, maxAp: 6, mp: 3, maxMp: 3, initiative: 1, apMod: 0, mpMod: 0, resist: {}, statusBonus: 0, statuses: {}, spells: [], ai: 'melee', ...o,
} as UnitSpec);
const spellsOf = (cls: ClassId): string[] => [...REDESIGNS[cls]!.start, ...REDESIGNS[cls]!.learnable];

/** Casilla a la que se apunta y opciones propias de algunas habilidades. */
const aim = (id: string): Pos => (id === 'r2_rebote' ? P(0, 5) : id === 'k2_redencion' ? P(4, 4) : id === 'a2_bastion' ? P(4, 6) : SPELLS[id]!.range[1] === 0 ? P(4, 4) : SPELLS[id]!.range[1] === 1 || id === 'k2_guadana' || id === 'b2_embestida' ? P(5, 4) : P(7, 4));
const OPTS: Record<string, object> = { r2_bifurcada: { anchor: P(4, 9) }, r2_rebote: { anchor: P(4, 6) }, k2_siega: { soul: 'vital' }, k2_cadena: { soul: 'vital' } };

function board(cls: ClassId, id: string, runes: string[], foes: UnitSpec[], ups: string[] = [], seed = 7): { s: CombatState; u: Unit } {
  const h = newRun('MATRIZ', 1, [{ owner: 'a', name: 'H', cls, routes: ['base'] }]).heroes[0]!;
  h.boons = [...REDESIGNS[cls]!.learnable]; h.relics = []; h.skillRunes = runes.length ? { [id]: runes } : {}; if (ups.length) h.ups[id] = ups;
  const hero = heroSpec(h, P(4, 4));
  const { state: s } = createCombat({ seed, w: 10, h: 10, obstacles: id === 'r2_rebote' ? [P(4, 6)] : [], units: [{ ...hero, crit: 0, initiative: 99, ap: 12, maxAp: 12, hp: 30 }, ...(id === 'a2_bastion' ? [dummy(P(4, 6), { team: 'hero', owner: 'b', ai: null, initiative: 50, hp: 40, maxHp: 60 })] : []), ...foes] });
  const u = s.units[0]!;
  // recursos de clase que algunas habilidades necesitan
  if (cls === 'carcelero') u.prison2 = { souls: ['atormentada', 'vital', 'protectora'], marks: [2], extracted: {} };
  if (cls === 'pistolero') u.drum = ['fire', 'volt', 'ice', 'fire'];
  if (cls === 'barbaro') u.metamorphosis = { levels: { brazos: 1, piernas: 1 } } as Unit['metamorphosis'];
  return { s, u };
}

/** Todo lo que un jugador podría notar: vida, recursos, posiciones, estados, marcas, fuego, sombras y coste. */
function outcomes(cls: ClassId, id: string, runes: string[], ups: string[] = [], seed = 7): string[] {
  const at = aim(id), x = at.x === 4 ? 5 : at.x, front = at.x === 4 ? P(5, 4) : at;
  const cases: UnitSpec[][] = id === 'r2_rebote'
    ? [{ armor: 6 }, { hp: 5, maxHp: 60, statuses: { poison: { turns: 3, stacks: 2 } } }, { shield: 3 }].map((o) => [dummy(P(2, 5), o), dummy(P(2, 6)), dummy(P(1, 5))])
    : [
      [dummy(front, { armor: 6 }), dummy(P(x, 5), { armor: 6 }), dummy(P(x + 1, 4), { armor: 6 }), dummy(P(x, 2), { armor: 6 })],
      [dummy(front, { hp: 5, maxHp: 60, statuses: { poison: { turns: 3, stacks: 2 } } }), dummy(P(x, 5)), dummy(P(x + 1, 4))],
      [dummy(front, { shield: 3 }), dummy(P(x, 5))],
    ];
  return cases.map((foes) => {
    const { s, u } = board(cls, id, runes, foes, ups, seed), cost = apCost(u, id, s);
    const r = cast(s, u.id, id, at, OPTS[id] ?? {});
    if (!r.ok) return `NO ${r.reason}`; // p. ej. habilidades que exigen un estado previo en el objetivo
    const look = (): string => JSON.stringify([s.units.map((q) => [q.hp, q.shield, q === u ? q.ap + cost : q.ap, q.mp, q.pos, Object.entries(q.statuses)]), s.marks, u.shadowEchoes, s.fire, u.spells.find((x) => x.id === id)?.cd]);
    let out = `${cost}|${look()}`;
    for (let i = 0; i < 40 && !s.over; i++) { endTurn(s, current(s)!.id); if (current(s)?.id === u.id) break; }
    out += look();
    return out;
  });
}

/** Runas sin ninguna habilidad vigente que las admita: están ocultas y nunca se ofrecen (RDA-CONT-204). */
const NO_SKILL = ['r2_repulsion'];
const generic = RUNE2_LIST.filter((r) => r.category !== 'exclusive');
interface Pair { rune: string; cls: ClassId; spell: string }
const pairs: Pair[] = generic.flatMap((r) => PLAYABLE.flatMap((cls) => spellsOf(cls).flatMap((spell) => {
  return placeProblem(r, SPELLS[spell], cls, []) === null ? [{ rune: r.id, cls, spell }] : [];
})));
const label = (p: Pair): string => `${p.rune} en ${p.spell}`;
/** ¿Se nota la runa en alguna de las tres situaciones? */
function acts({ rune, cls, spell }: Pair): boolean {
  // Presteza solo alarga el alcance: se mira el que usa el motor para validar el lanzamiento
  if (rune === 'r2_presteza') return spellOf(board(cls, spell, [rune], []).u, spell)!.range[1] === spellOf(board(cls, spell, [], []).u, spell)!.range[1] + 1;
  const without = outcomes(cls, spell, []), with1 = outcomes(cls, spell, [rune]);
  if (without.every((x) => x.startsWith('NO '))) throw new Error(`${spell} no se ha podido lanzar: ${without[0]}`);
  return with1.some((x, i) => x !== without[i]);
}

describe('runas genéricas en las habilidades vigentes', () => {
  it('la matriz cubre todas las runas que se ofrecen y a los ocho héroes', () => {
    expect(new Set(pairs.map((p) => p.cls)).size).toBe(8);
    // RDA-CONT-204: toda runa del catálogo que pueda salir tiene al menos una habilidad que la admite
    const without = generic.filter((r) => !pairs.some((p) => p.rune === r.id));
    expect(without.map((r) => r.id)).toEqual(NO_SKILL);
    expect(without.every((r) => r.hidden)).toBe(true);
  });
  it.each(pairs.map((p) => [label(p), p] as const))('%s hace algo', (_, p) => { expect(acts(p)).toBe(true); });
});

interface UpPair { up: string; cls: ClassId; spell: string }
const upPairs: UpPair[] = PLAYABLE.flatMap((cls) => spellsOf(cls).flatMap((spell) => Object.keys(UPGRADES).filter((up) => canUpgrade(SPELLS[spell]!, [], up)).map((up) => ({ up, cls, spell }))));
function upgradeActs({ up, cls, spell }: UpPair): boolean {
  if (up === 'alc') return spellOf(board(cls, spell, [], [], [up]).u, spell)!.range[1] === spellOf(board(cls, spell, [], []).u, spell)!.range[1] + 1;
  // Presto y Eficiente cambian lo que cobra el motor, sin depender de esferas, nodos o casillas libres
  if (up === 'rap') return spellOf(board(cls, spell, [], [], [up]).u, spell)!.cd === spellOf(board(cls, spell, [], []).u, spell)!.cd - 1;
  if (up === 'efi') { const cost = (ups: string[]): number => { const { s, u } = board(cls, spell, [], [], ups); return apCost(u, spell, s); }; return cost([up]) === cost([]) - 1; }
  // Certero es una probabilidad: basta con que en alguna de estas semillas aparezca un crítico que antes no salía
  return (up === 'cri' ? [...Array(40).keys()] : [7]).some((seed) => {
    const without = outcomes(cls, spell, [], [], seed), with1 = outcomes(cls, spell, [], [up], seed);
    if (without.every((x) => x.startsWith('NO '))) throw new Error(`${spell} no se ha podido lanzar: ${without[0]}`);
    return with1.some((x, i) => x !== without[i]);
  });
}
describe('RDA-BUG-202 · mejoras de habilidad en las habilidades vigentes', () => {
  it.each(upPairs.map((p) => [`${p.up} en ${p.spell}`, p] as const))('%s hace algo', (_, p) => { expect(upgradeActs(p)).toBe(true); });
});

describe('límites de las runas en habilidades vigentes', () => {
  const pistol = (runes: string[]) => {
    const { s, u } = board('pistolero', 'p2_disparo', runes, [P(4, 1), P(7, 4), P(4, 8), P(1, 4), P(9, 9)].map((p) => dummy(p, { hp: 1, maxHp: 1 })));
    const shoot = (i: number): number => {
      const sl = u.spells.find((x) => x.id === 'p2_disparo')!; sl.cd = 0; delete sl.uses; u.drum = ['fire', 'volt', 'ice', 'fire'];
      const before = u.ap, cost = apCost(u, 'p2_disparo', s);
      expect(cast(s, u.id, 'p2_disparo', s.units[i]!.pos).ok).toBe(true);
      return u.ap - (before - cost);
    };
    return { s, u, shoot };
  };
  it('Verdugo devuelve 1 PA al rematar, una sola vez por turno', () => {
    const { s, u, shoot } = pistol(['r2_verdugo']);
    expect(shoot(1)).toBe(1);
    expect(shoot(2)).toBe(0);
    do endTurn(s, current(s)!.id); while (current(s)!.id !== u.id); // un turno propio después
    expect(shoot(3)).toBe(1);
  });
  it('Eco programa un solo eco por lanzamiento', () => {
    const { s, u } = board('pistolero', 'p2_disparo', ['r2_eco'], [dummy(P(6, 4))]);
    expect(cast(s, u.id, 'p2_disparo', P(6, 4)).ok).toBe(true);
    expect(u.runeEchoes).toHaveLength(1);
  });
  it('tres runas en la misma habilidad actúan a la vez', () => {
    const { u, shoot } = pistol(['r2_verdugo', 'r2_persecucion', 'r2_presteza']), mp = u.mp;
    expect(shoot(1)).toBe(1);
    expect(u.mp).toBeGreaterThan(mp);
    expect(spellOf(u, 'p2_disparo')!.range[1]).toBe(SPELLS.p2_disparo!.range[1] + 1);
  });
});
