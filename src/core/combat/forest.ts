import { SPELLS } from '../classes/spells';
import type { CombatState, GameEvent, Pos, Unit } from '../state';
import { cryptArea, cryptLine } from './catacombs';
import { applyStatus, announcedStrike, cast, castProblem, current, forestAdvance, heal, summon } from './engine';
import { alive, dist, hasLineOfSight, isFree, same } from './grid';
import { addMark, marksOf, removeMark } from './marks';

export const FOREST_TERRAIN: Record<string, { name: string; color: string }> = {
  'forest-pool': { name: 'Charco tóxico · 3 de daño y veneno al entrar', color: '#b3e76a' },
  'forest-web': { name: 'Red de zarza · inmoviliza al entrar', color: '#e3ddbf' },
  'forest-brush': { name: 'Maleza del nido · 3 de daño al entrar', color: '#dba16d' },
};
const near = (s: CombatState, at: Pos) => cryptArea(s, at, 1).filter((p) => !same(p, at));
const wolf = (u: Unit) => !!u.forest && (u.kind === 'lobo' || u.kind === 'alfa');
const ally = (u: Unit, a: Unit) => a !== u && a.team === u.team && alive(a);
const visible = (s: CombatState, p: Pos, q: Pos, range: number) =>
  dist(p, q) <= range && (dist(p, q) <= 1 || hasLineOfSight(s, p, q));

export function forestPrey(s: CombatState, u: Unit): Unit | undefined {
  if (!wolf(u)) return;
  const ids = s.units.filter((a) => a.team === u.team && alive(a) && (a.forest?.prey?.until ?? 0) > s.round)
    .map((a) => a.forest!.prey!.id);
  return s.units.find((t) => ids.includes(t.id) && alive(t) && !t.statuses.invis);
}
export function forestPack(s: CombatState, u: Unit, target: Unit): boolean {
  return wolf(u) && s.units.some((a) => ally(u, a) && wolf(a) && dist(a.pos, target.pos) === 1);
}
export function forestDamage(s: CombatState, u: Unit, t: Unit, spell: string): number {
  const kit = u.forest;
  if (!kit) return 0;
  let bonus = 0;
  if (kit.barkBonus) {
    delete kit.barkBonus;
    bonus += 3;
  }
  if (!wolf(u)) return bonus;
  if (kit.howlTurn !== undefined && kit.howlTurn === kit.turns) bonus += 3;
  if (spell === 'e_mordida' && forestPack(s, u, t)) bonus += 3;
  if (forestPrey(s, u) === t && kit.preyRound !== s.round) {
    kit.preyRound = s.round;
    bonus += 3;
  }
  return bonus;
}
export function forestRoot(s: CombatState, u: Unit, ev: GameEvent[]): boolean {
  if (u.forestRoot || u.statuses.rooted) return false;
  applyStatus(u, 'rooted', 1, 1, ev);
  if (!u.statuses.rooted) return false;
  if (current(s) === u) {
    delete u.statuses.rooted;
    u.mp = 0;
  }
  u.forestRoot = 2;
  return true;
}
export function forestExit(s: CombatState, u: Unit, from: Pos, to: Pos): boolean {
  return s.units.some((a) => a.kind === 'zarzal' && a.forest && a.team !== u.team && alive(a) &&
    dist(a.pos, from) === 1 && dist(a.pos, to) > 1);
}
export function forestTurnStart(s: CombatState, u: Unit, ev: GameEvent[]): void {
  delete s.forestEntryHits;
  delete u.forestThornStep;
  if (u.forestRoot === 1) delete u.forestRoot;
  else if (u.forestRoot === 2) u.forestRoot = 1;
  if (u.forest) {
    u.forest.turns = (u.forest.turns ?? 0) + 1;
    delete u.forest.bark;
    if (u.forest.howlTurn === u.forest.turns) u.mpMod++;
  }
  for (const a of s.units) {
    const link = a.forest?.linked;
    if (link?.id === u.id && ally(u, a) && s.round < link.until && dist(a.pos, u.pos) <= 4) heal(u, 5, ev);
  }
}

const offspring = {
  spore: { name: 'Espora de hongo', kind: 'hongo', hp: 6, ap: 0, mp: 0, spell: 'e_b_hongo_menor' },
  nest: { name: 'Nido de zarza', kind: 'arana', hp: 8, ap: 0, mp: 0, spell: 'e_b_colmillos' },
  wolf: { name: 'Lobo menor', kind: 'lobo', hp: 18, ap: 3, mp: 4, spell: 'e_mordida' },
  spider: { name: 'Araña menor', kind: 'arana', hp: 14, ap: 3, mp: 3, spell: 'e_b_colmillos' },
};
type Offspring = keyof typeof offspring;

function spawn(s: CombatState, parent: Unit, type: Offspring, pos: Pos, ev: GameEvent[]): Unit | null {
  if (!isFree(s, pos)) return null;
  const { name, kind, hp, ap, mp, spell } = offspring[type];
  const growth = type === 'nest' || type === 'spore' ? { kind: type, at: s.round + 2 } : undefined;
  return summon(s, {
    team: parent.team, kind, name, owner: null, summoner: parent.id, pos,
    hp, maxHp: hp, shield: 0, armor: 0, power: 0, crit: 0, ap, maxAp: ap, mp, maxMp: mp,
    initiative: parent.initiative, apMod: 0, mpMod: 0, statuses: {}, resist: {}, statusBonus: 0,
    spells: [{ id: spell, cd: 0 }], ai: type === 'nest' ? 'pillar' : 'melee',
    forest: { growth }, used: !!growth,
  }, pos, ev);
}
function count(s: CombatState, type: Offspring): number {
  return s.units.filter((a) => alive(a) && a.forest && a.summoner !== undefined &&
    (type === 'wolf' ? a.kind === 'lobo' : type === 'spider' ? a.kind === 'arana' && !a.forest.growth : a.forest.growth?.kind === type)).length;
}
export function forestWounded(s: CombatState, u: Unit, ev: GameEvent[]): void {
  if (u.kind !== 'alfa' || !u.forest || u.forest.called || !alive(u) || u.hp > u.maxHp * 0.4) return;
  u.forest.called = true;
  const solo = s.units.filter((a) => a.team !== u.team && a.owner !== null && a.summoner === undefined).length <= 1;
  const slots = Math.max(0, (solo ? 1 : 2) - count(s, 'wolf'));
  for (const p of near(s, u.pos).filter((p) => isFree(s, p)).slice(0, slots)) spawn(s, u, 'wolf', p, ev);
}
export function forestDeath(s: CombatState, u: Unit, ev: GameEvent[]): void {
  if (!u.forest) return;
  for (const m of marksOf(s, 'forest-brush').filter((m) => m.source === u.id)) removeMark(s, m, ev);
  if (u.kind !== 'hongo' || u.summoner !== undefined) return;
  const slots = Math.min(2, Math.max(0, 4 - count(s, 'spore')));
  for (const p of near(s, u.pos).filter((p) => isFree(s, p)).slice(0, slots)) spawn(s, u, 'spore', p, ev);
}
function hatch(s: CombatState, nest: Unit, ev: GameEvent[]): void {
  if (count(s, 'spider') >= 3) return;
  const p = near(s, nest.pos).find((p) => isFree(s, p));
  if (!p || !spawn(s, nest, 'spider', p, ev)) return;
  nest.hp = 0;
  forestDeath(s, nest, ev);
  ev.push({ t: 'death', unit: nest.id });
}
export function forestRound(s: CombatState, ev: GameEvent[]): void {
  for (const a of s.units) {
    const growth = a.forest?.growth;
    if (!growth || !alive(a)) continue;
    if (growth.kind === 'spore' && s.round >= growth.at) {
      delete a.forest!.growth;
      a.name = 'Hongo menor';
      a.hp = a.maxHp = 12;
      a.ap = a.maxAp = 3;
      a.mp = a.maxMp = 2;
      ev.push({ t: 'note', text: 'Una espora madura en Hongo menor.' });
    }
    if (growth.kind === 'nest' && s.round >= growth.at - 1) {
      if (s.round >= growth.at) hatch(s, a, ev);
      if (!alive(a)) continue;
      for (const p of near(s, a.pos)) {
        const mark = marksOf(s, 'forest-brush').find((m) => m.source === a.id && same(m.pos, p));
        if (mark) mark.turns = 2;
        else addMark(s, { kind: 'forest-brush', source: a.id, pos: p, team: a.team, turns: 2 }, ev);
      }
    }
  }
}

function announce(s: CombatState, u: Unit, spell: string, cells: Pos[], ev: GameEvent[], target?: Unit): boolean {
  if (!cells.length || u.ap < SPELLS[spell]!.ap) return false;
  u.ap -= SPELLS[spell]!.ap;
  u.forest!.intent = { spell, target: target?.id };
  for (const pos of cells) addMark(s, { kind: 'forest-intent', pos, team: u.team, turns: 2, sub: spell, owner: u.id, c: u.pos }, ev);
  ev.push({ t: 'note', text: u.name + ' prepara ' + SPELLS[spell]!.name + (target ? ' sobre ' + target.name : '') + '.' });
  return true;
}
function resolve(s: CombatState, u: Unit, ev: GameEvent[]): boolean {
  const intent = u.forest!.intent;
  if (!intent) return false;
  delete u.forest!.intent;
  const signs = marksOf(s, 'forest-intent', u.id);
  for (const m of signs) removeMark(s, m, ev);
  const { spell } = intent;
  if (!signs.length) return false;
  let cells = signs.map((m) => m.pos);
  if (spell === 'e_b_acecho') {
    const target = s.units.find((a) => a.id === intent.target && alive(a));
    if (!target || target.statuses.invis || !visible(s, u.pos, target.pos, 5) ||
      s.units.filter((a) => ally(target, a) && a.ai !== 'decoy' && dist(a.pos, target.pos) === 1).length >= 2) return false;
    const spot = near(s, target.pos).filter((p) => same(p, u.pos) || isFree(s, p))
      .sort((a, b) => dist(a, u.pos) - dist(b, u.pos))[0];
    if (!spot) return false;
    if (!same(spot, u.pos) && !forestAdvance(s, u, [spot], ev)) return true;
    cells = [target.pos];
  }
  if (spell === 'e_b_caceria') {
    if (!signs[0]?.c || !same(signs[0].c, u.pos)) return false;
    const collision = cells.findIndex((p) => !isFree(s, p));
    const path = collision < 0 ? cells : cells.slice(0, collision);
    cells = collision < 0 ? [] : [cells[collision]!];
    if (path.length && !forestAdvance(s, u, path, ev)) return true;
  }
  const targets = s.units.filter((a) => a.team !== u.team && alive(a) && cells.some((p) => same(p, a.pos)));
  const hit = announcedStrike(s, u, spell, cells[0] ?? u.pos, targets, cells, ev);
  if (spell === 'e_b_raices' || spell === 'e_b_asfixiante') {
    for (const a of hit) if (alive(a)) forestRoot(s, a, ev);
  }
  return true;
}

export function forestTurn(s: CombatState, u: Unit, ev: GameEvent[], fight: () => void): void {
  const kit = u.forest!;
  const resolved = resolve(s, u, ev);
  if (s.over || !alive(u) || current(s) !== u) return;
  if (resolved && (u.kind === 'ent' || u.kind === 'pantera')) return;
  const foes = s.units.filter((a) => a.team !== u.team && alive(a) && !a.statuses.invis && a.ai !== 'decoy')
    .sort((a, b) => dist(u.pos, a.pos) - dist(u.pos, b.pos) || a.id - b.id);
  const turns = kit.turns ?? 0;
  const inRange = (range: number) => foes.find((a) => visible(s, u.pos, a.pos, range));
  const allies = s.units.filter((a) => ally(u, a) && !a.forest?.growth && a.ai !== 'pillar');
  const use = (spell: string, at: Pos) => {
    if (u.ap < SPELLS[spell]!.ap) return false;
    u.ap -= SPELLS[spell]!.ap;
    ev.push({ t: 'cast', unit: u.id, spell, at });
    return true;
  };
  const support = (spell: string, filter: (a: Unit) => boolean) => {
    const at = allies.filter((a) => filter(a) && !castProblem(s, u, SPELLS[spell]!, a.pos))
      .sort((a, b) => b.maxHp - b.hp - (a.maxHp - a.hp))[0];
    if (!at) return undefined;
    const result = cast(s, u.id, spell, at.pos);
    if (!result.ok) return undefined;
    ev.push(...result.events);
    return at;
  };
  if (u.kind === 'ent' && !resolved && turns % 2 === 0) {
    const target = foes.find((a) => dist(u.pos, a.pos) <= 3);
    if (target && announce(s, u, 'e_b_raices', cryptArea(s, target.pos, 2)
      .filter((p) => p.x === target.pos.x || p.y === target.pos.y), ev)) return;
  }
  if (u.kind === 'pantera' && !resolved && (kit.cooldown ?? 0) <= turns) {
    const target = inRange(5);
    if (target && announce(s, u, 'e_b_acecho', [target.pos], ev, target)) {
      kit.cooldown = turns + 3;
      return;
    }
  }
  if (u.kind === 'chaman') {
    const protectedAlly = support('e_escudo', (a) => !!a.forest && a.shield === 0 && foes.some((f) => dist(f.pos, a.pos) <= 3));
    if (protectedAlly?.forest) protectedAlly.forest.bark = true;
  }
  if (u.kind === 'druida' && !support('e_savia', (a) => a.maxHp - a.hp >= 10) && (kit.linked?.until ?? 0) <= s.round) {
    const a = allies.find((a) => dist(u.pos, a.pos) <= 4 && a.hp < a.maxHp);
    if (a && use('e_b_vinculo', a.pos)) kit.linked = { id: a.id, until: s.round + 2 };
  }
  if (u.kind === 'tejedora' && marksOf(s, 'forest-web').length < 2 && turns % 2 === 0) {
    const p = foes.flatMap((a) => near(s, a.pos)).find((p) => isFree(s, p) && visible(s, u.pos, p, 5) &&
      !marksOf(s, 'forest-web').some((m) => same(m.pos, p)));
    if (p && use('e_b_red', p)) {
      addMark(s, { kind: 'forest-web', pos: p, team: u.team, turns: 2 }, ev);
      return;
    }
  }
  if (u.kind === 'alfa') {
    const prey = inRange(5);
    if (prey && !forestPrey(s, u) && use('e_b_presa', prey.pos)) kit.prey = { id: prey.id, until: s.round + 2 };
    const pack = allies.filter(wolf);
    const charging = !resolved && turns % 2 === 0 && announce(s, u, 'e_b_caceria', cryptLine(s, u, 5, foes, !!prey), ev);
    if (pack.length && (charging || turns % 2 !== 0) && use('e_b_aullido', u.pos)) {
      for (const a of pack) a.forest!.howlTurn = (a.forest!.turns ?? 0) + 1;
    }
    if (charging) return;
  }
  if (u.kind === 'reina') {
    const ready = s.units.filter((a) => ally(u, a) && a.summoner === u.id && a.forest?.growth?.kind === 'nest' &&
      s.round >= a.forest.growth.at - 1 && near(s, a.pos).some((p) => isFree(s, p)));
    if (ready.length && count(s, 'spider') < 3 && use('e_b_eclosion', u.pos)) for (const a of ready) hatch(s, a, ev);
    const foe = inRange(5);
    if (!resolved && foe && turns % 2 === 0) announce(s, u, 'e_b_asfixiante', cryptArea(s, foe.pos, 1), ev);
    const pos = near(s, u.pos).find((p) => isFree(s, p));
    if (pos && count(s, 'nest') < 3 && use('e_b_nido', pos)) spawn(s, u, 'nest', pos, ev);
  }
  fight();
}
