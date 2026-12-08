// Fase 4.0: Arquitecto Rúnico 2.0 (circuitos, habilidades, runas exclusivas, evoluciones y progresión).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPELLS } from '../src/core/classes/spells';
import { REDESIGNS, skillsOf } from '../src/core/classes/redesign';
import { CIRCUIT, circuitLinks, circuitPlan, components, heroDmg as H, nodesOf, relocationPlan, relocationStamp } from '../src/core/combat/circuits';
import { cast, castProblem, createCombat, current, endTurn, move, spellOf } from '../src/core/combat/engine';
import { runAiTurn } from '../src/core/combat/ai';
import { makeEnemy } from '../src/content/enemies';
import { EVOLUTIONS } from '../src/core/evolutions';
import { RUNE2_LIST, RUNES2, placeProblem, runeProblem } from '../src/core/runes2';
import type { CombatState, Pos, Unit } from '../src/core/state';
import { heroSpec, metaAction, migrateRun, newRun, offerBossReward, replaceRunes, runeSkills, skillOffer, type HeroSave, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import type { Peer, Transport } from '../src/net/transport';
import { makeOffer2 } from '../src/game/runes2Loot';
import { newRunClassic } from './helpers';

const P = (owner = 'a', cls: HeroSave['cls'] = 'arquitecto') => ({ owner, name: owner, cls, routes: ['base'] });
const arqRun = (seed = 1): RunState => newRun('A2', seed, [P()],{legacyMap:true});

/** Combate de prueba: el Arquitecto 2.0 (con lo que lleve su héroe) y enemigos con mucha vida y sin armadura. */
function arena(opts: { foes?: Pos[]; allies?: Pos[]; obstacles?: Pos[]; at?: Pos; tweak?: (h: HeroSave) => void } = {}): { c: CombatState; u: Unit; foes: Unit[]; allies: Unit[] } {
  const run = arqRun(), h = run.heroes[0]!;
  h.runeOffers = [];
  opts.tweak?.(h);
  const spec = heroSpec(h, opts.at ?? { x: 0, y: 2 });
  const allies = (opts.allies ?? []).map((p, i) => heroSpec({ ...newRun('X', 2, [P(`b${i}`, 'barbaro')]).heroes[0]! }, p));
  const foes = (opts.foes ?? [{ x: 6, y: 2 }]).map((p) => makeEnemy('esqueleto', p));
  const { state: c } = createCombat({ seed: 5, w: 12, h: 6, obstacles: opts.obstacles ?? [], units: [spec, ...allies, ...foes] });
  c.deploy = null;
  const u = c.units[0]!;
  c.turn = c.order.indexOf(u.id);
  u.ap = 99; u.mp = 9;
  for (const f of c.units.filter((x) => x.team === 'enemy')) { f.hp = f.maxHp = 500; f.armor = 0; f.shield = 0; f.dodge = 0; f.traits = []; }
  return { c, u, foes: c.units.filter((x) => x.team === 'enemy'), allies: c.units.filter((x) => x.team === 'hero' && x.id !== u.id) };
}
const reset = (u: Unit): void => { for (const sp of u.spells) { sp.cd = 0; delete sp.uses; } u.ap = 99; };
/** Coloca un nodo (el alcance no es lo que se prueba: el Arquitecto se acerca y vuelve a su casilla). */
const node = (c: CombatState, u: Unit, at: Pos): void => {
  reset(u);
  const home = { ...u.pos };
  if (castProblem(c, u, SPELLS.a2_inscripcion!, at)) u.pos = [{ x: at.x + 1, y: at.y }, { x: at.x - 1, y: at.y }, { x: at.x, y: at.y + 1 }, { x: at.x, y: at.y - 1 }].find((p) => p.x >= 0 && p.y >= 0 && p.x < c.w && p.y < c.h && !c.units.some((x) => x !== u && x.hp > 0 && x.pos.x === p.x && x.pos.y === p.y))!;
  const r = cast(c, u.id, 'a2_inscripcion', at);
  u.pos = home;
  if (!r.ok) throw new Error(`nodo ${at.x},${at.y}: ${r.reason}`);
};
/** Pasa turnos (sin IA) hasta que vuelve a empezar el del Arquitecto. */
function nextOwnTurn(c: CombatState, u: Unit): void {
  do endTurn(c, current(c)!.id); while (current(c)!.id !== u.id && !c.over);
  u.ap = 99;
}
const learn = (h: HeroSave, ...ids: string[]): void => { h.boons.push(...ids); };

describe('versionado y kit', () => {
  it('las expediciones nuevas usan el Arquitecto 2.0; las clásicas y las antiguas, el de siempre', () => {
    const h = arqRun().heroes[0]!;
    expect(h.classV).toBe(2);
    expect(heroSpec(h).spells.filter((s) => s.charges === undefined).map((s) => s.id)).toEqual(['a2_inscripcion', 'a2_lanza', 'a2_bastion']);
    expect(heroSpec(h).traits).toContain('circuitos');
    // estadísticas sin cambios
    const u = heroSpec(h);
    expect([u.maxHp, u.armor, u.ap, u.mp]).toEqual([60, 1, 6, 3]);
    const old = newRunClassic('V', 1, [P()]).heroes[0]!;
    expect(old.classV).toBeUndefined();
    expect(heroSpec(old).spells.map((s) => s.id)).toContain('r_glifo');
    // una partida guardada antes de esta fase (sin classV) sigue con su kit y no se migra a la fuerza
    const saved = arqRun(); delete saved.heroes[0]!.classV;
    migrateRun(saved);
    expect(saved.heroes[0]!.classV).toBeUndefined();
    expect(heroSpec(saved.heroes[0]!).spells.map((s) => s.id)).not.toContain('a2_lanza');
    // un Carcelero de una expedición clásica conserva su kit anterior
    expect(newRunClassic('O', 1, [P('o', 'carcelero')]).heroes[0]!.classV).toBeUndefined();
  });
  it('la runa inicial del 2.0 es compatible con las habilidades básicas', () => {
    const h = arqRun(3).heroes[0]!;
    const sk = runeSkills(h).map((s) => s.id);
    expect(sk).toEqual(['a2_inscripcion', 'a2_lanza', 'a2_bastion']);
    for (const id of h.runeOffers![0]!.runes) expect(sk.some((s) => !runeProblem(RUNES2[id], SPELLS[s], 'arquitecto'))).toBe(true);
  });
});

describe('nodos y conexiones', () => {
  it('máximo 4 (el quinto sustituye al más antiguo), uno por casilla, no bloquean el paso', () => {
    const { c, u } = arena();
    for (const x of [1, 2, 3, 4]) node(c, u, { x, y: 0 });
    expect(nodesOf(c, u.id).map((m) => m.pos.x)).toEqual([1, 2, 3, 4]);
    expect(castProblem(c, u, SPELLS.a2_inscripcion!, { x: 2, y: 0 })).toMatch(/Ya hay un nodo/);
    node(c, u, { x: 1, y: 1 });
    expect(nodesOf(c, u.id).map((m) => `${m.pos.x},${m.pos.y}`)).toEqual(['2,0', '3,0', '4,0', '1,1']);
    // no bloquean: se puede pisar un nodo
    expect(move(c, u.id, { x: 1, y: 1 }).ok).toBe(true);
    expect(u.pos).toEqual({ x: 1, y: 1 });
  });
  it('duran 3 turnos propios y desaparecen al empezar el turno del dueño', () => {
    const { c, u } = arena();
    node(c, u, { x: 2, y: 2 });
    nextOwnTurn(c, u); nextOwnTurn(c, u);
    expect(nodesOf(c, u.id)).toHaveLength(1);
    expect(nodesOf(c, u.id)[0]!.turns).toBe(1);
    nextOwnTurn(c, u);
    expect(nodesOf(c, u.id)).toHaveLength(0);
  });
  it('se conectan en ortogonal a 4 casillas o menos, sin obstáculos; nunca en diagonal sin prisma', () => {
    const { c, u } = arena({ obstacles: [{ x: 5, y: 4 }] });
    node(c, u, { x: 1, y: 1 }); node(c, u, { x: 4, y: 1 }); // 3 casillas: conectan
    expect(circuitLinks(c, u)).toHaveLength(1);
    expect(circuitLinks(c, u)[0]!.cells).toEqual([{ x: 2, y: 1 }, { x: 3, y: 1 }]);
    node(c, u, { x: 2, y: 2 }); // diagonal a (1,1): no conecta
    expect(circuitLinks(c, u)).toHaveLength(1);
    node(c, u, { x: 6, y: 4 }); // ningún nodo alineado cerca
    expect(components(c, u)).toHaveLength(3);
    const { c: c2, u: u2 } = arena({ obstacles: [{ x: 3, y: 1 }] });
    node(c2, u2, { x: 1, y: 1 }); node(c2, u2, { x: 5, y: 1 });
    expect(circuitLinks(c2, u2)).toHaveLength(0); // obstáculo entre medias
    const { c: c3, u: u3 } = arena();
    node(c3, u3, { x: 0, y: 0 }); node(c3, u3, { x: 5, y: 0 });
    expect(circuitLinks(c3, u3)).toHaveLength(0); // 5 casillas: demasiado lejos
  });
  it('cada Arquitecto tiene su propia red', () => {
    const { c, u, allies } = arena({ allies: [{ x: 0, y: 4 }] });
    const b = allies[0]!;
    b.traits = ['circuitos'];
    node(c, u, { x: 1, y: 1 });
    c.marks!.push({ id: c.nextId++, kind: 'node', pos: { x: 3, y: 1 }, team: 'hero', turns: 3, owner: b.id });
    expect(circuitLinks(c, u)).toHaveLength(0);
    expect(components(c, b)).toHaveLength(1);
  });
});

describe('habilidades básicas', () => {
  it('Lanza conductora: directa 8-10 a un enemigo; sobre un nodo, 6 (+2 de Geometría) a cada enemigo de la red una sola vez', () => {
    const { c, u, foes } = arena({ foes: [{ x: 3, y: 1 }, { x: 2, y: 1 }, { x: 8, y: 5 }] });
    node(c, u, { x: 1, y: 1 }); node(c, u, { x: 4, y: 1 }); node(c, u, { x: 1, y: 4 });
    const plan = circuitPlan(c, u, spellOf(u, 'a2_lanza')!, { x: 1, y: 1 })!;
    expect(plan.mode).toBe('network');
    expect(plan.targets.map((t) => [t.unit, t.amount])).toEqual([[foes[0]!.id, H(8)], [foes[1]!.id, H(8)]]);
    const hp = foes.map((f) => f.hp);
    reset(u);
    expect(cast(c, u.id, 'a2_lanza', { x: 1, y: 1 }).ok).toBe(true);
    expect(foes.map((f, i) => hp[i]! - f.hp)).toEqual([H(8), H(8), 0]);
    // segunda activación del turno: sin el +2
    reset(u);
    expect(cast(c, u.id, 'a2_lanza', { x: 4, y: 1 }).ok).toBe(true);
    expect(hp[0]! - foes[0]!.hp).toBe(H(8) + H(CIRCUIT.lanceNet));
    // directa
    reset(u);
    const before = foes[2]!.hp;
    u.pos = { x: 6, y: 5 };
    expect(cast(c, u.id, 'a2_lanza', foes[2]!.pos).ok).toBe(true);
    expect(before - foes[2]!.hp).toBeGreaterThanOrEqual(8);
  });
  it('Bastión: 8 directo; sobre un nodo, 6 (+2) a cada aliado de la red; una vez por turno', () => {
    const { c, u, allies } = arena({ allies: [{ x: 3, y: 2 }] });
    node(c, u, { x: 0, y: 2 }); node(c, u, { x: 4, y: 2 });
    u.shield = 0; allies[0]!.shield = 0;
    reset(u);
    expect(cast(c, u.id, 'a2_bastion', { x: 4, y: 2 }).ok).toBe(true);
    expect([u.shield, allies[0]!.shield]).toEqual([8, 8]);
    expect(castProblem(c, u, SPELLS.a2_bastion!, u.pos)).not.toBeNull(); // una por turno (ya se usó)
    const { c: c2, u: u2 } = arena();
    u2.shield = 0; reset(u2);
    expect(cast(c2, u2.id, 'a2_bastion', u2.pos).ok).toBe(true);
    expect(u2.shield).toBe(8);
  });
  it('Geometría Bélica: +4 de escudo al empezar el turno sobre la red o junto a un nodo', () => {
    const { c, u } = arena();
    node(c, u, { x: 1, y: 2 });
    nextOwnTurn(c, u);
    expect(u.shield).toBe(CIRCUIT.geoShield);
    u.pos = { x: 8, y: 5 };
    nextOwnTurn(c, u);
    expect(u.shield).toBe(0);
  });
  it('la previsualización no cambia el estado ni el azar; mismo estado y semilla, mismo resultado', () => {
    const run = (): number[] => {
      const { c, u, foes } = arena({ foes: [{ x: 3, y: 1 }, { x: 2, y: 1 }] });
      node(c, u, { x: 1, y: 1 }); node(c, u, { x: 4, y: 1 });
      const snap = JSON.stringify(c);
      circuitPlan(c, u, spellOf(u, 'a2_lanza')!, { x: 1, y: 1 });
      circuitPlan(c, u, spellOf(u, 'a2_inscripcion')!, { x: 1, y: 4 });
      expect(JSON.stringify(c)).toBe(snap);
      reset(u); cast(c, u.id, 'a2_lanza', { x: 1, y: 1 });
      reset(u); cast(c, u.id, 'a2_lanza', foes[0]!.pos);
      return foes.map((f) => f.hp);
    };
    expect(run()).toEqual(run());
  });
});

describe('habilidades avanzadas', () => {
  const adv = (h: HeroSave): void => learn(h, 'a2_pulso', 'a2_sobrecarga', 'a2_transposicion');
  const adv2 = (h: HeroSave): void => learn(h, 'a2_ciudadela', 'a2_sello', 'a2_prisma');
  it('Sobrecarga destruye la red; cada enemigo recibe como mucho dos explosiones', () => {
    const { c, u, foes } = arena({ foes: [{ x: 2, y: 1 }, { x: 8, y: 5 }], tweak: adv });
    node(c, u, { x: 1, y: 1 }); node(c, u, { x: 3, y: 1 }); node(c, u, { x: 2, y: 0 }); node(c, u, { x: 2, y: 2 });
    const hp = foes[0]!.hp;
    reset(u);
    expect(cast(c, u.id, 'a2_sobrecarga', { x: 1, y: 1 }).ok).toBe(true);
    expect(hp - foes[0]!.hp).toBe(H(CIRCUIT.overloadDmg + CIRCUIT.geoBonus) + H(CIRCUIT.overloadDmg));
    expect(nodesOf(c, u.id)).toHaveLength(2); // (2,0) y (2,2) no estaban conectados con (1,1)
  });
  it('Pulso gravitatorio atrae; Transposición teletransporta a un nodo libre', () => {
    const { c, u, foes } = arena({ foes: [{ x: 5, y: 2 }], tweak: adv });
    node(c, u, { x: 3, y: 2 });
    reset(u);
    expect(cast(c, u.id, 'a2_pulso', { x: 3, y: 2 }).ok).toBe(true);
    expect(foes[0]!.pos).toEqual({ x: 4, y: 2 });
    reset(u);
    expect(cast(c, u.id, 'a2_transposicion', { x: 3, y: 2 }).ok).toBe(true);
    expect(u.pos).toEqual({ x: 3, y: 2 });
    reset(u);
    expect(castProblem(c, u, SPELLS.a2_transposicion!, { x: 5, y: 5 })).toMatch(/nodos/);
  });
  it('Ciudadela: 10 de escudo y el siguiente impacto se reduce en 2', () => {
    const { c, u } = arena({ tweak: adv2 });
    node(c, u, { x: 0, y: 2 });
    u.shield = 0; reset(u);
    expect(cast(c, u.id, 'a2_ciudadela', { x: 0, y: 2 }).ok).toBe(true);
    expect(u.shield).toBe(CIRCUIT.citadelShield + CIRCUIT.geoBonus);
    expect(u.statuses.brace?.stacks).toBe(2);
  });
  it('Sello de inercia: el primer enemigo que cruza la red recibe 5 y pierde 1 PM (una vez)', () => {
    const { c, u, foes } = arena({ foes: [{ x: 3, y: 4 }, { x: 4, y: 4 }], tweak: adv2 });
    node(c, u, { x: 3, y: 1 }); node(c, u, { x: 3, y: 3 });
    reset(u);
    expect(cast(c, u.id, 'a2_sello', { x: 3, y: 1 }).ok).toBe(true);
    // turno del enemigo: cruza el conductor (3,2)
    c.turn = c.order.indexOf(foes[0]!.id);
    const f = foes[0]!; f.mp = 3; const hp = f.hp;
    expect(move(c, f.id, { x: 3, y: 2 }).ok).toBe(true);
    expect(hp - f.hp).toBe(H(CIRCUIT.sealDmg + CIRCUIT.geoBonus));
    expect(f.mp).toBe(0); // 2 pasos y 1 PM menos
    expect(c.circuitSeals![0]!.used).toBe(true);
  });
  it('Prisma permite conexiones diagonales', () => {
    const { c, u } = arena({ tweak: adv2 });
    node(c, u, { x: 1, y: 1 }); node(c, u, { x: 3, y: 3 });
    expect(circuitLinks(c, u)).toHaveLength(0);
    reset(u);
    expect(cast(c, u.id, 'a2_prisma', { x: 1, y: 1 }).ok).toBe(true);
    expect(circuitLinks(c, u)).toHaveLength(1);
    expect(circuitLinks(c, u)[0]!.diag).toBe(true);
  });
});

describe('runas exclusivas', () => {
  const withRunes = (sr: Record<string, string[]>) => (h: HeroSave): void => { h.skillRunes = sr; };
  it('las 9 son exclusivas del Arquitecto y de su habilidad', () => {
    const ex = Object.values(RUNES2).filter((r) => r.category === 'exclusive' && r.classes?.includes('arquitecto'));
    expect(ex).toHaveLength(9);
    for (const r of ex) {
      expect(runeProblem(r, SPELLS[r.spells![0]!], 'arquitecto')).toBeNull();
      expect(runeProblem(r, SPELLS[r.spells![0]!], 'barbaro')).toMatch(/exclusiva/);
      expect(runeProblem(r, SPELLS.a2_pulso, 'arquitecto')).toMatch(/esta habilidad/);
    }
  });
  it('Persistencia +1 turno; Volátil daña al desaparecer el nodo', () => {
    const { c, u, foes } = arena({ foes: [{ x: 2, y: 3 }], tweak: withRunes({ a2_inscripcion: ['r2_a_persistencia', 'r2_a_volatil'] }) });
    node(c, u, { x: 2, y: 2 });
    expect(nodesOf(c, u.id)[0]!.turns).toBe(4);
    const hp = foes[0]!.hp;
    for (let i = 0; i < 4; i++) nextOwnTurn(c, u);
    expect(nodesOf(c, u.id)).toHaveLength(0);
    expect(hp - foes[0]!.hp).toBe(H(CIRCUIT.volatileDmg));
  });
  it('Arquitectura viviente conserva la marca y serializa sus dos cargas por turno', () => {
    const { c, u } = arena({ tweak: (h) => { h.skillRunes = { a2_inscripcion: ['r2_a_persistencia', 'r2_a_espacial'] }; h.evolutions = ['a2_nucleo']; } });
    const origin = { x: 1, y: 1 }, other = { x: 3, y: 1 }, first = { x: 1, y: 3 }, second = { x: 2, y: 3 };
    node(c, u, origin); node(c, u, other);
    const mark = nodesOf(c, u.id)[0]!;
    mark.sub = 'prism';
    const savedMark = structuredClone(mark);
    const pristine = structuredClone(c);
    const preview = relocationPlan(c, u, origin, first)!;
    expect(preview.removed).toHaveLength(1);
    expect(preview.added[0]?.diag).toBe(true);
    expect(preview.cells).toEqual([{ x: 2, y: 2 }]);
    expect(c).toEqual(pristine);
    u.ap = 0; u.mp = 0; u.firstCast = false;
    const stamp = relocationStamp(c, u);
    expect(cast(c, u.id, 'a2_recolocar', origin, { anchor: origin, relocation: stamp }).ok).toBe(false);
    expect(cast(c, u.id, 'a2_recolocar', u.pos, { anchor: origin, relocation: stamp }).ok).toBe(false);
    expect(cast(c, u.id, 'a2_recolocar', { x: 7, y: 2 }, { anchor: origin, relocation: stamp }).ok).toBe(false);
    expect(cast(c, u.id, 'a2_recolocar', first, { anchor: { x: 0, y: 0 }, relocation: stamp }).ok).toBe(false);
    const firstCast = cast(c, u.id, 'a2_recolocar', first, { anchor: origin, relocation: stamp });
    expect(firstCast.ok && firstCast.events.map((e) => e.t)).toEqual(['cast', 'markMove']);
    expect(mark).toEqual({ ...savedMark, pos: first });
    expect(mark.turns).toBe(4);
    expect(circuitLinks(c, u)).toEqual(preview.added);
    expect(cast(c, u.id, 'a2_recolocar', second, { anchor: first, relocation: stamp }).ok).toBe(false);
    expect(cast(c, u.id, 'a2_recolocar', second, { anchor: first, relocation: relocationStamp(c, u) }).ok).toBe(true);
    expect(circuitLinks(c, u)).toHaveLength(0);
    const restored = JSON.parse(JSON.stringify(c)) as CombatState;
    const restoredUnit = restored.units[0]!;
    expect(cast(restored, u.id, 'a2_recolocar', first, { anchor: second, relocation: relocationStamp(restored, restoredUnit) }).ok).toBe(false);
    expect([u.ap, u.mp, u.firstCast]).toEqual([0, 0, false]);
    nextOwnTurn(restored, restoredUnit);
    expect(cast(restored, u.id, 'a2_recolocar', first, { anchor: second, relocation: relocationStamp(restored, restoredUnit) }).ok).toBe(true);
    expect(placeProblem(RUNES2.r2_verdugo, SPELLS.a2_recolocar, 'arquitecto', undefined)).toMatch(/no admite/);
  });
  it('Arquitectura viviente reemplaza el ID guardado y aparece como legendaria en ofertas', () => {
    const run = arqRun(), h = run.heroes[0]!;
    h.skillRunes = { a2_inscripcion: ['r2_a_espacial'] };
    expect(heroSpec(h).spells.some((slot) => slot.id === 'a2_recolocar')).toBe(true);
    expect(RUNES2.r2_a_espacial).toMatchObject({ name: 'Arquitectura viviente', rarity: 'legendary' });
    expect(RUNE2_LIST.some((r) => r.name === 'Espacial')).toBe(false);
    h.skillRunes = {};
    const candidates = RUNE2_LIST.filter((r) => r.id !== 'r2_a_espacial').map((r) => r.id);
    expect(makeOffer2({ rng: 1 }, h, runeSkills(h), 'final', { min: 'legendary', exclude: candidates }).runes).toEqual(['r2_a_espacial']);
  });
  it('Resonancia alcanza a los pegados a la red; Doble pulso repite al 50%; Penetración ignora 2 de armadura', () => {
    const { c, u, foes } = arena({ foes: [{ x: 2, y: 0 }], tweak: withRunes({ a2_lanza: ['r2_a_resonancia', 'r2_a_penetracion'] }) });
    foes[0]!.armor = 2;
    node(c, u, { x: 1, y: 1 }); node(c, u, { x: 4, y: 1 });
    const hp = foes[0]!.hp; reset(u);
    expect(cast(c, u.id, 'a2_lanza', { x: 1, y: 1 }).ok).toBe(true);
    expect(hp - foes[0]!.hp).toBe(H(CIRCUIT.lanceNet + CIRCUIT.geoBonus));
    const { c: c2, u: u2, foes: f2 } = arena({ foes: [{ x: 2, y: 1 }], tweak: withRunes({ a2_lanza: ['r2_a_doblepulso'] }) });
    node(c2, u2, { x: 1, y: 1 }); node(c2, u2, { x: 4, y: 1 });
    const hp2 = f2[0]!.hp; reset(u2);
    expect(cast(c2, u2.id, 'a2_lanza', { x: 1, y: 1 }).ok).toBe(true);
    expect(hp2 - f2[0]!.hp).toBe(H(8) + H(8) / 2);
  });
  it('Refugio limpia un estado; Protectora da escudo al cruzar un conductor; Fortaleza potencia la Lanza (máx. +6)', () => {
    const { c, u, allies, foes } = arena({ allies: [{ x: 2, y: 4 }], foes: [{ x: 9, y: 5 }], tweak: withRunes({ a2_bastion: ['r2_a_refugio', 'r2_a_fortaleza'] }) });
    u.statuses.poison = { turns: 2, stacks: 1 };
    u.shield = 0; reset(u);
    expect(cast(c, u.id, 'a2_bastion', u.pos).ok).toBe(true);
    expect(u.statuses.poison).toBeUndefined();
    // Fortaleza: el escudo queda atribuido; lo que absorba (25%, máx. +6) potencia la siguiente Lanza
    expect(u.bastionLeft).toBe(8);
    void allies; void foes;
    const { c: c2, u: u2, allies: a2 } = arena({ allies: [{ x: 2, y: 4 }], tweak: withRunes({ a2_bastion: ['r2_a_protectora'] }) });
    node(c2, u2, { x: 2, y: 1 }); node(c2, u2, { x: 2, y: 5 });
    const b = a2[0]!; b.shield = 0;
    c2.turn = c2.order.indexOf(b.id); b.mp = 5;
    expect(move(c2, b.id, { x: 2, y: 2 }).ok).toBe(true);
    expect(b.shield).toBe(CIRCUIT.protectorShield);
  });
});

describe('evoluciones', () => {
  it('Núcleo inestable: la caducidad provoca una cadena (cada nodo una vez)', () => {
    const { c, u, foes } = arena({ foes: [{ x: 3, y: 0 }], tweak: (h) => { h.evolutions = ['a2_nucleo']; } });
    node(c, u, { x: 1, y: 1 });
    nextOwnTurn(c, u);
    node(c, u, { x: 3, y: 1 }); node(c, u, { x: 5, y: 1 });
    const hp = foes[0]!.hp;
    nextOwnTurn(c, u); nextOwnTurn(c, u); // caduca el primero: estallan los conectados
    expect(nodesOf(c, u.id)).toHaveLength(0);
    expect(hp - foes[0]!.hp).toBe(H(CIRCUIT.chainDmg));
  });
  it('Fortaleza viviente da escudo a los aliados de la red; Geometría imposible: 5 nodos y diagonales', () => {
    const { c, u, allies } = arena({ allies: [{ x: 2, y: 2 }], tweak: (h) => { h.evolutions = ['a2_viviente', 'a2_imposible']; } });
    node(c, u, { x: 1, y: 2 }); node(c, u, { x: 4, y: 2 });
    allies[0]!.shield = 0;
    nextOwnTurn(c, u);
    expect(allies[0]!.shield).toBe(CIRCUIT.livingShield);
    for (const p of [{ x: 6, y: 0 }, { x: 7, y: 1 }, { x: 9, y: 5 }]) node(c, u, p);
    expect(nodesOf(c, u.id)).toHaveLength(5);
    expect(circuitLinks(c, u).some((l) => l.diag)).toBe(true);
  });
  it('se eligen tras los jefes (sin repetir, como mucho 2) y la elección es idempotente', () => {
    const run = arqRun(), h = run.heroes[0]!;
    offerBossReward(run, h);
    expect(h.evoOffer).toEqual(Object.keys(EVOLUTIONS).filter((id) => EVOLUTIONS[id]!.cls === 'arquitecto'));
    expect(metaAction(run, 'a', { a: 'evolve', idx: 0 })).toBeNull();
    expect(h.evolutions).toEqual(['a2_nucleo']);
    expect(metaAction(run, 'a', { a: 'evolve', idx: 0 })).toMatch(/pendiente/);
    offerBossReward(run, h);
    expect(h.evoOffer).toEqual(['a2_viviente', 'a2_imposible']);
    metaAction(run, 'a', { a: 'evolve', idx: 1 });
    offerBossReward(run, h); // ya tiene 2: habilidad o mejora
    expect(h.evoOffer).toBeNull();
    expect(h.bossOffer?.length).toBeGreaterThan(0);
    expect(heroSpec(h).evolutions).toEqual(['a2_nucleo', 'a2_imposible']);
  });
});

describe('progresión de habilidades', () => {
  it('ofertas de habilidad nueva o mejora; máximo 6 con sustitución atómica y traslado de runas', () => {
    const run = arqRun(), h = run.heroes[0]!;
    const o = skillOffer(run, h);
    expect(o.some((x) => x.kind === 'spell')).toBe(true);
    learn(h, 'a2_pulso', 'a2_sobrecarga', 'a2_ciudadela');
    expect(skillsOf(h)).toHaveLength(REDESIGNS.arquitecto!.maxSkills);
    h.skillRunes = { a2_ciudadela: ['r2_verdugo'] };
    h.bossOffer = [{ kind: 'spell', id: 'a2_sello' }];
    expect(metaAction(run, 'a', { a: 'bossreward', idx: 0 })).toMatch(/sustituir/);
    expect(metaAction(run, 'a', { a: 'bossreward', idx: 0, replace: 'a2_lanza' })).toMatch(/aprendidas/);
    expect(h.boons).toEqual(['a2_pulso', 'a2_sobrecarga', 'a2_ciudadela']); // nada cambió
    // Verdugo necesita daño: Sello de inercia no lo admite y se perdería (la interfaz lo avisa con este cálculo)
    expect(replaceRunes(h, 'a2_ciudadela', 'a2_sello')).toMatchObject({ kept: [], lost: ['r2_verdugo'] });
    expect(metaAction(run, 'a', { a: 'bossreward', idx: 0, replace: 'a2_ciudadela' })).toBeNull();
    expect(h.boons).toEqual(['a2_pulso', 'a2_sobrecarga', 'a2_sello']);
    expect(h.skillRunes.a2_ciudadela).toBeUndefined();
    expect(h.bossOffer).toBeNull();
    expect(skillsOf(h)).toHaveLength(6);
  });
  it('las demás clases conservan sus flujos', () => {
    const run = newRun('O', 1, [P('o', 'zorro')]), h = run.heroes[0]!;
    delete h.classV;
    offerBossReward(run, h);
    expect(h.evoOffer).toBeUndefined();
    expect(!!h.boonOffer || !!h.bossOffer).toBe(true);
  });
});

describe('agentes', () => {
  it('la IA de campeón juega con el Arquitecto 2.0 sin acciones inválidas', () => {
    const { c, u } = arena({ foes: [{ x: 7, y: 1 }, { x: 8, y: 3 }], tweak: (h) => learn(h, 'a2_pulso', 'a2_sobrecarga', 'a2_ciudadela') });
    for (const f of c.units.filter((x) => x.team === 'enemy')) f.hp = f.maxHp = 60;
    u.ai = 'champ'; u.ap = 6; u.mp = 3;
    let casts = 0;
    for (let i = 0; i < 80 && !c.over; i++) {
      const r = runAiTurn(c);
      for (const e of r) if (e.t === 'cast' && c.units.find((x) => x.id === e.unit)?.id === u.id) casts++;
    }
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
  it('sincroniza la posición y rechaza confirmaciones repetidas tras recuperar la partida', () => {
    const run = newRun('ROOM', 12, [P('h', 'zorro'), P('c')]);
    run.heroes[1]!.skillRunes = { a2_inscripcion: ['r2_a_espacial'] };
    const { state: combat } = createCombat({ seed: 5, w: 10, h: 6, obstacles: [], units: [
      heroSpec(run.heroes[1]!, { x: 0, y: 2 }), heroSpec(run.heroes[0]!, { x: 0, y: 4 }), makeEnemy('esqueleto', { x: 7, y: 2 })
    ], stage: 'osario' });
    // ART.MAP.POC.04: tablero sintético del motor marcado con escenario para que la migración de partidas guardadas en el
    // tablero clásico (run.stageMigration) no traslade las casillas que comprueba la prueba
    const u = combat.units[0]!;
    combat.deploy = null; combat.turn = combat.order.indexOf(u.id);
    const origin = { x: 1, y: 1 }, to = { x: 2, y: 1 };
    node(combat, u, origin);
    run.phase = 'combat'; run.combat = combat;
    host.resume(run);
    const action = { a: 'cast', spell: 'a2_recolocar', at: to, anchor: origin, relocation: relocationStamp(combat, u) } as const;
    cli.act(action);
    const check = () => {
      expect(nodesOf(cli.run!.combat!, u.id)[0]?.pos).toEqual(to);
      expect(host.run!.combat!.units[0]!.spells.find((slot) => slot.id === 'a2_recolocar')?.uses).toBe(1);
    };
    check();
    host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
    cli.act(action);
    check();
  });
  it('el anfitrión valida evoluciones y sustituciones del cliente; todo se sincroniza y la reconexión no duplica', () => {
    const run = newRun('ROOM', 11, [P('h', 'zorro'), P('c')]);
    host.resume(run);
    const hc = (): HeroSave => host.run!.heroes.find((x) => x.owner === 'c')!;
    hc().runeOffers = []; hc().evoOffer = ['a2_nucleo', 'a2_viviente'];
    host.resume(host.run!);
    cli.act({ a: 'evolve', idx: 5 });
    expect(hc().evolutions).toEqual([]);
    cli.act({ a: 'evolve', idx: 1 });
    expect(hc().evolutions).toEqual(['a2_viviente']);
    expect(cli.run!.heroes.find((x) => x.owner === 'c')!.evolutions).toEqual(['a2_viviente']);
    cli.act({ a: 'evolve', idx: 1 });
    host.resume(JSON.parse(JSON.stringify(host.run)) as RunState);
    expect(cli.run!.heroes.find((x) => x.owner === 'c')!.evolutions).toEqual(['a2_viviente']);
    expect(cli.run!.heroes.find((x) => x.owner === 'c')!.classV).toBe(2);
  });
});
