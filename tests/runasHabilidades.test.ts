// RDA-TEC-213: cada runa genérica engarzada en cada habilidad vigente (kit 2.0) debe cambiar algo al jugarla.
// Se lanza la habilidad con y sin la runa en tres situaciones (objetivo vivo, remate y escudo) y se compara el combate
// al lanzarla y una ronda después. Las parejas que hoy no hacen nada son el defecto abierto RDA-BUG-201 (fase 1.0.05):
// van con `it.fails`, así que avisarán en cuanto se corrijan y habrá que sacarlas de la lista.
import { describe, expect, it } from 'vitest';
import { PLAYABLE } from '../src/core/classes/classes';
import { REDESIGNS } from '../src/core/classes/redesign';
import { SPELLS } from '../src/core/classes/spells';
import { apCost, cast, createCombat, current, endTurn, spellOf, type UnitSpec } from '../src/core/combat/engine';
import { RUNE2_LIST, placeProblem } from '../src/core/runes2';
import type { ClassId, CombatState, Pos, Unit } from '../src/core/state';
import { heroSpec, newRun } from '../src/game/run';

const P = (x: number, y: number): Pos => ({ x, y });
const dummy = (pos: Pos, o: Partial<UnitSpec> = {}): UnitSpec => ({
  team: 'enemy', kind: 'maniqui', name: 'E', owner: null, pos, hp: 500, maxHp: 500, shield: 0, armor: 0, power: 0, powerPhys: 0, powerMagic: 0, crit: 0,
  ap: 6, maxAp: 6, mp: 3, maxMp: 3, initiative: 1, apMod: 0, mpMod: 0, resist: {}, statusBonus: 0, statuses: {}, spells: [], ai: 'melee', ...o,
} as UnitSpec);
const spellsOf = (cls: ClassId): string[] => [...REDESIGNS[cls]!.start, ...REDESIGNS[cls]!.learnable];

/** Casilla a la que se apunta y opciones propias de algunas habilidades. */
const aim = (id: string): Pos => (id === 'r2_rebote' ? P(3, 4) : id === 'a2_bastion' ? P(4, 6) : SPELLS[id]!.range[1] === 0 ? P(4, 4) : SPELLS[id]!.range[1] === 1 || id === 'k2_guadana' || id === 'b2_embestida' ? P(5, 4) : P(7, 4));
const OPTS: Record<string, object> = { r2_bifurcada: { anchor: P(4, 9) }, r2_rebote: { anchor: P(4, 6) }, k2_siega: { soul: 'vital' }, k2_cadena: { soul: 'vital' } };

function board(cls: ClassId, id: string, runes: string[], foes: UnitSpec[]): { s: CombatState; u: Unit } {
  const h = newRun('MATRIZ', 1, [{ owner: 'a', name: 'H', cls, routes: ['base'] }]).heroes[0]!;
  h.boons = [...REDESIGNS[cls]!.learnable]; h.relics = []; h.skillRunes = runes.length ? { [id]: runes } : {};
  const hero = heroSpec(h, P(4, 4));
  const { state: s } = createCombat({ seed: 7, w: 10, h: 10, obstacles: id === 'r2_rebote' ? [P(4, 6)] : [], units: [{ ...hero, crit: 0, initiative: 99, ap: 12, maxAp: 12, hp: 30 }, ...(id === 'a2_bastion' ? [dummy(P(4, 6), { team: 'hero', owner: 'b', ai: null, initiative: 50, hp: 40, maxHp: 60 })] : []), ...foes] });
  const u = s.units[0]!;
  // recursos de clase que algunas habilidades necesitan
  if (cls === 'carcelero') u.prison2 = { souls: ['atormentada', 'vital', 'protectora'], marks: [2], extracted: {} };
  if (cls === 'pistolero') u.drum = ['fire', 'volt', 'ice', 'fire'];
  if (cls === 'barbaro') u.metamorphosis = { levels: { brazos: 1, piernas: 1 } } as Unit['metamorphosis'];
  return { s, u };
}

/** Todo lo que un jugador podría notar: vida, recursos, posiciones, estados, marcas, fuego, sombras y coste. */
function outcomes(cls: ClassId, id: string, runes: string[]): string[] {
  const at = aim(id), x = at.x === 4 ? 5 : at.x, front = at.x === 4 ? P(5, 4) : at;
  const cases: UnitSpec[][] = id === 'r2_rebote'
    ? [{ armor: 6 }, { hp: 5, maxHp: 60 }, { shield: 3 }].map((o) => [dummy(P(2, 5), o), dummy(P(2, 6)), dummy(P(1, 5))])
    : [
      [dummy(front, { armor: 6 }), dummy(P(x, 5), { armor: 6 }), dummy(P(x + 1, 4), { armor: 6 }), dummy(P(x, 2), { armor: 6 })],
      [dummy(front, { hp: 5, maxHp: 60, statuses: { poison: { turns: 3, stacks: 2 } } }), dummy(P(x, 5)), dummy(P(x + 1, 4))],
      [dummy(front, { shield: 3 }), dummy(P(x, 5))],
    ];
  return cases.map((foes) => {
    const { s, u } = board(cls, id, runes, foes), cost = apCost(u, id, s);
    const r = cast(s, u.id, id, at, OPTS[id] ?? {});
    if (!r.ok) return `NO ${r.reason}`; // p. ej. habilidades que exigen un estado previo en el objetivo
    const look = (): string => JSON.stringify([s.units.map((q) => [q.hp, q.shield, q === u ? q.ap + cost : q.ap, q.mp, q.pos, Object.entries(q.statuses)]), s.marks, u.shadowEchoes, s.fire]);
    let out = `${cost}|${look()}`;
    for (let i = 0; i < 40 && !s.over; i++) { endTurn(s, current(s)!.id); if (current(s)?.id === u.id) break; }
    out += look();
    return out;
  });
}

/** Runas genéricas que ninguna habilidad vigente admite (RDA-CONT-204). */
const NO_SKILL = ['r2_persistencia', 'r2_repulsion', 'r2_balsamo', 'r2_fragmentacion', 'r2_perforacion', 'r2_metralla', 'r2_supernova'];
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

/** Habilidades de daño con resolución propia en las que las runas de golpe no llegan a aplicarse (RDA-BUG-201). */
const OWN = {
  zorro: ['z2_llama', 'z2_fuego', 'z2_fractura'],
  acechador: ['s2_incision', 's2_corte', 's2_lluvia', 's2_sentencia'],
  carcelero: ['k2_cadena', 'k2_siega', 'k2_guadana'],
  barbaro: ['b2_desgarrar', 'b2_embestida', 'b2_mandibula', 'b2_catastrofe'],
  arquero: ['r2_perforante', 'r2_rebote', 'r2_parabolica', 'r2_anclaje', 'r2_bifurcada', 'r2_arrastre', 'r2_horizonte'],
};
const ALL_OWN = Object.values(OWN).flat();
const KNOWN = new Set([
  ...['r2_verdugo', 'r2_persecucion', 'r2_ruptura', 'r2_brasa', 'r2_contagio', 'r2_eco'].flatMap((r) => ALL_OWN.map((s) => `${r}/${s}`)),
  ...[...OWN.zorro, ...OWN.carcelero, ...OWN.arquero].map((s) => `r2_penetracion/${s}`),
  // el propio disparo rompe el escudo antes del golpe y la runa ya no encuentra ninguno que romper
  'r2_ruptura/p2_ruptura',
]);
const known = (p: Pair): boolean => KNOWN.has(`${p.rune}/${p.spell}`);

describe('runas genéricas en las habilidades vigentes', () => {
  it('la matriz cubre todas las runas genéricas y a los ocho héroes', () => {
    expect(new Set(pairs.map((p) => p.cls)).size).toBe(8);
    // el juego nunca las ofrece porque ninguna habilidad vigente las admite; si una nueva lo hace, entra sola en la matriz
    const without = generic.filter((r) => !pairs.some((p) => p.rune === r.id)).map((r) => r.id);
    expect(without).toEqual(NO_SKILL);
    expect([...KNOWN].filter((k) => !pairs.some((p) => `${p.rune}/${p.spell}` === k))).toEqual([]);
  });
  it.each(pairs.filter((p) => !known(p)).map((p) => [label(p), p] as const))('%s hace algo', (_, p) => { expect(acts(p)).toBe(true); });
});

describe('RDA-BUG-201 · parejas que hoy no hacen nada (defecto abierto, fase 1.0.05)', () => {
  it.fails.each(pairs.filter(known).map((p) => [label(p), p] as const))('%s', (_, p) => { expect(acts(p)).toBe(true); });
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
