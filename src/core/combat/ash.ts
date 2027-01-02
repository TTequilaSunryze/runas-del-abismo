import { SPELLS } from '../classes/spells';
import { key, type CombatState, type GameEvent, type Pos, type Unit } from '../state';
import { cryptArea } from './catacombs';
import { announcedStrike, applyStatus, breakBrazier, current, heal, move, strike } from './engine';
import { alive, dist, hasLineOfSight, inBounds, isFree, reachable, same } from './grid';
import { addMark, dirOf, marksOf, removeMark } from './marks';

export const ASH_TERRAIN = 'ash-terrain';
export const ASH_INTENT = 'ash-intent';
export const ASH_CORE = 'ash-core';

const ashTiles = (s: CombatState) => marksOf(s, ASH_TERRAIN);
const ashTile = (s: CombatState, p: Pos) => (s.marks ?? []).find((m) => m.kind === ASH_TERRAIN && same(m.pos, p));
const validTile = (s: CombatState, p: Pos) => inBounds(s, p) && !s.obstacles.includes(key(p)) && !s.abyss?.includes(key(p));
const enemyHeroes = (s: CombatState, u: Unit) => s.units.filter((h) =>
  h.team !== u.team && h.owner !== null && alive(h));
const foesOf = (s: CombatState, u: Unit) => s.units.filter((h) =>
  h.team !== u.team && h.ai !== 'decoy' && alive(h) && !h.statuses.invis);
const area = (s: CombatState, p: Pos, radius: number) => cryptArea(s, p, radius).filter((cell) => validTile(s, cell));

function ignite(s: CombatState, u: Unit, p: Pos, ev: GameEvent[], melt: boolean, existingOnly = false): void {
  if (!validTile(s, p)) return;
  const tile = ashTile(s, p);
  if (tile) {
    if (melt) tile.sub = 'molten';
    tile.turns = 2;
    return;
  }
  if (existingOnly || ashTiles(s).length >= 18) return;
  addMark(s, { kind: ASH_TERRAIN, pos: p, team: u.team, turns: 2, sub: 'burning' }, ev);
}

export function ashLeave(s: CombatState, u: Unit, to: Pos, ev: GameEvent[]): void {
  if (u.ash && u.kind === 'escoria' && !same(u.pos, to)) ignite(s, u, u.pos, ev, false);
}

export function ashStep(s: CombatState, u: Unit, ev: GameEvent[]): void {
  if ((u.ash && u.kind === 'escoria') || (u.resist.fire ?? 0) >= 100 || u.traits?.includes('ignifugo')) return;
  const tile = ashTile(s, u.pos);
  if (!tile) return;
  const hits = (s.ashEntryHits ??= []);
  if (hits.includes(u.id)) return;
  hits.push(u.id);
  const molten = tile.sub === 'molten';
  strike(s, u, molten ? 6 : 4, ev, molten ? 'terreno fundido' : 'terreno ardiente', { pierce: true, element: 'fire' });
  if (molten && alive(u)) applyStatus(u, 'burn', 2, 1, ev);
}

export function ashTurnStart(s: CombatState, u: Unit, ev: GameEvent[]): void {
  delete s.ashEntryHits;
  if (u.ash && u.kind === 'sabueso' && enemyHeroes(s, u).some((t) => t.statuses.burn)) u.mpMod += 2;
  if (u.ash && u.kind === 'ascua') {
    const tile = ashTile(s, u.pos);
    if (!tile) return;
    removeMark(s, tile, ev);
    heal(u, 6, ev);
    if ((u.ash.stacks ?? 0) < 3) {
      u.ash.stacks = (u.ash.stacks ?? 0) + 1;
      u.power += 2;
    }
  }
}

export function ashTakeWeapon(u: Unit): boolean {
  if (!u.ash?.weapon) return false;
  delete u.ash.weapon;
  return true;
}

export function ashBonus(u: Unit, target: Unit): number {
  return u.ash && u.kind === 'sabueso' && target.statuses.burn ? 4 : 0;
}

export function ashBurnBonus(s: CombatState, u: Unit): number {
  return (u.ashCondemnedUntil ?? 0) > s.round ? 3 : 0;
}

function startIntent(s: CombatState, u: Unit, spell: string, cells: Pos[], ev: GameEvent[]): void {
  for (const m of marksOf(s, ASH_INTENT, u.id)) removeMark(s, m, ev);
  u.ash!.intent = spell;
  for (const p of cells) addMark(s, { kind: ASH_INTENT, pos: p, team: u.team, turns: 2, sub: spell, owner: u.id, c: u.pos }, ev);
  ev.push({ t: 'note', text: u.name + ' prepara ' + SPELLS[spell]!.name + '.' });
}

export function ashWounded(s: CombatState, u: Unit, ev: GameEvent[]): void {
  if (!u.ash || !alive(u)) return;
  if (u.kind === 'ceniciento') {
    const reached = Math.min(3, Math.floor(4 * (u.maxHp - u.hp) / u.maxHp));
    const stacks = u.ash.stacks ?? 0;
    if (reached > stacks) {
      u.ash.stacks = reached;
      u.power += 2 * (reached - stacks);
      if (reached === 3) u.maxMp++;
      ev.push({ t: 'note', text: u.name + ' acumula Ira de las cenizas (' + reached + '/3).' });
    }
  }
  if (u.kind === 'verdugo' && !u.ash.execution && u.hp < u.maxHp * 0.35) {
    const victim = enemyHeroes(s, u).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id)[0];
    if (victim) {
      u.ash.execution = true;
      startIntent(s, u, 'e_c_ejecucion', [victim.pos], ev);
    }
  }
}

function primeCore(s: CombatState, u: Unit, ev: GameEvent[]): void {
  if (!u.ash || u.kind !== 'salamandra' || u.ash.spentCore || u.ash.core) return;
  u.ash.core = { at: { ...u.pos }, round: s.round + 1 };
  for (const p of area(s, u.pos, 1).filter((p) => !same(p, u.pos))) {
    addMark(s, { kind: ASH_CORE, pos: p, team: u.team, turns: 2, source: u.id, sub: 'e_c_nucleo' }, ev);
  }
  ev.push({ t: 'note', text: u.name + ' detonará en la zona señalada al inicio de la próxima ronda.' });
}

export function ashDeath(s: CombatState, u: Unit, ev: GameEvent[]): void {
  if (!u.ash) return;
  primeCore(s, u, ev);
  if (u.kind === 'ascua' && u.ash.stacks === 3) {
    for (const p of area(s, u.pos, 1).filter((p) => !same(p, u.pos))) ignite(s, u, p, ev, false);
  }
}

export function ashHasCore(s: CombatState): boolean {
  return s.units.some((u) => u.ash?.core !== undefined);
}

export function ashRound(s: CombatState, ev: GameEvent[]): void {
  const due = s.units.filter((u) => u.ash?.core && u.ash.core.round <= s.round);
  for (const u of due) {
    if (s.over) break;
    u.ash!.spentCore = true;
    const { at } = u.ash!.core!;
    const marks = (s.marks ?? []).filter((m) => m.kind === ASH_CORE && m.source === u.id);
    const cells = marks.map((m) => m.pos);
    for (const m of marks) removeMark(s, m, ev);
    ev.push({ t: 'cast', unit: u.id, spell: 'e_c_nucleo', at, cells, element: 'fire' });
    for (const p of cells) ignite(s, u, p, ev, true, true);
    for (const t of s.units.filter((t) => alive(t) && cells.some((p) => same(p, t.pos)))) {
      primeCore(s, t, ev);
      strike(s, t, 10, ev, 'núcleo inestable', { pierce: true, element: 'fire' });
    }
    delete u.ash!.core;
  }
}

function targets(s: CombatState, u: Unit, cells: Pos[]): Unit[] {
  return s.units.filter((a) => a.team !== u.team && alive(a) && cells.some((p) => same(p, a.pos)));
}

function resolve(s: CombatState, u: Unit, ev: GameEvent[]): boolean {
  const spell = u.ash!.intent;
  if (!spell) return false;
  delete u.ash!.intent;
  const signs = marksOf(s, ASH_INTENT, u.id);
  for (const m of signs) removeMark(s, m, ev);
  if (!signs.length) return false;
  let cells = signs.map((m) => m.pos);
  if (spell === 'e_c_quebranto') {
    const origin = signs[0]!.c!;
    if (!same(origin, u.pos)) return false;
    for (const p of cells) {
      if (s.braziers?.includes(key(p))) breakBrazier(s, p, dirOf(origin, p), ev);
    }
  }
  if (spell === 'e_c_municion' && !hasLineOfSight(s, u.pos, signs[0]!.pos)) return false;
  if (spell === 'e_c_juicio') {
    cells = cells.filter((p) => ashTile(s, p));
    for (const p of cells) removeMark(s, ashTile(s, p)!, ev);
  }
  if (spell === 'e_c_incendio' || spell === 'e_c_municion' || spell === 'e_c_ruptura' || spell === 'e_c_quebranto') {
    for (const p of cells) ignite(s, u, p, ev, spell === 'e_c_incendio');
  }
  if (SPELLS[spell]!.dmg) announcedStrike(s, u, spell, cells[0] ?? u.pos, targets(s, u, cells), cells, ev);
  else ev.push({ t: 'cast', unit: u.id, spell, at: cells[0]!, cells, element: 'fire' });
  return true;
}

function pay(u: Unit, id: string): boolean {
  const slot = u.spells.find((sp) => sp.id === id);
  const def = SPELLS[id]!;
  if (!slot || slot.cd || u.ap < def.ap) return false;
  u.ap -= def.ap;
  slot.cd = def.cd;
  return true;
}

function prepare(s: CombatState, u: Unit, id: string, cells: Pos[], ev: GameEvent[]): boolean {
  if (!cells.length || !pay(u, id)) return false;
  startIntent(s, u, id, cells, ev);
  return true;
}

function breakLine(s: CombatState, u: Unit, foes: Unit[]): Pos[] {
  const lines: Pos[][] = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const line: Pos[] = [];
    for (let i = 1; i <= 4; i++) {
      const p = { x: u.pos.x + dx * i, y: u.pos.y + dy * i };
      if (!inBounds(s, p) || s.abyss?.includes(key(p))) break;
      if (s.obstacles.includes(key(p)) && !s.braziers?.includes(key(p))) break;
      line.push(p);
    }
    lines.push(line);
  }
  const score = (ps: Pos[]) => ps.reduce((n, p) => n + (foes.some((t) => same(t.pos, p)) ? 3 : 0) +
    Number(s.braziers?.includes(key(p)) && foes.some((t) => dist(t.pos, p) <= 2)), 0);
  return lines.filter((ps) => score(ps) > 0).sort((a, b) => score(b) - score(a))[0] ?? [];
}

function ashSupport(s: CombatState, u: Unit, foes: Unit[], ev: GameEvent[]): boolean {
  const allies = s.units.filter((a) => a !== u && a.team === u.team && a.ash && alive(a) &&
    dist(u.pos, a.pos) <= 4 && hasLineOfSight(s, u.pos, a.pos));
  const armed = allies.find((a) => !a.ash!.weapon && foes.some((t) => dist(t.pos, a.pos) <= a.maxMp + 2));
  if (armed && pay(u, 'e_c_arma')) {
    armed.ash!.weapon = true;
    ev.push({ t: 'cast', unit: u.id, spell: 'e_c_arma', at: armed.pos });
    return true;
  }
  const guard = allies.filter((a) => a.shield === 0 && foes.some((t) => dist(t.pos, a.pos) <= 3))
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id)[0];
  if (!guard || !pay(u, 'e_c_coraza')) return false;
  guard.shield += 12;
  ev.push({ t: 'cast', unit: u.id, spell: 'e_c_coraza', at: guard.pos }, { t: 'shield', unit: guard.id, amount: 12 });
  return true;
}

function ashJudgment(s: CombatState, u: Unit, foes: Unit[], ev: GameEvent[]): void {
  const danger = (p: Pos) => Math.min(...foes.map((t) => dist(p, t.pos)));
  const fire = ashTiles(s).sort((a, b) => danger(a.pos) - danger(b.pos) || a.id - b.id);
  if (fire.some((m) => danger(m.pos) <= 2)) prepare(s, u, 'e_c_juicio', fire.slice(0, 6).map((m) => m.pos), ev);
  const visible = foes.filter((a) => a.owner !== null && dist(a.pos, u.pos) <= 6 && hasLineOfSight(s, u.pos, a.pos));
  const spread = visible.find((a) => a.statuses.burn && visible.some((b) => dist(a.pos, b.pos) === 1 && !b.statuses.burn));
  if (spread && pay(u, 'e_c_propagacion')) {
    ev.push({ t: 'cast', unit: u.id, spell: 'e_c_propagacion', at: spread.pos });
    for (const a of enemyHeroes(s, u).filter((t) => dist(t.pos, spread.pos) === 1)) applyStatus(a, 'burn', 2, 1, ev);
  }
  const condemned = visible.find((a) => a.statuses.burn && !(ashBurnBonus(s, a))) ??
    visible.find((a) => !ashBurnBonus(s, a));
  if (condemned && pay(u, 'e_c_condena')) {
    condemned.ashCondemnedUntil = s.round + 2;
    ev.push({ t: 'cast', unit: u.id, spell: 'e_c_condena', at: condemned.pos });
  }
}

export function ashTurn(s: CombatState, u: Unit, ev: GameEvent[], fight: () => void): void {
  const missed = u.ash?.intent === 'e_c_municion' &&
    !targets(s, u, marksOf(s, ASH_INTENT, u.id).map(m => m.pos)).length;
  const usedIntent = resolve(s, u, ev);
  if (!alive(u) || s.over || current(s) !== u) return;
  // El incendio crea terreno, sin impacto. Si se esquiva la munición, permite un tiro normal.
  if (usedIntent && u.maxAp <= 4) {
    if (u.kind === 'piromante' || missed) fight();
    return;
  }
  const foes = foesOf(s, u).sort((a, b) => dist(u.pos, a.pos) - dist(u.pos, b.pos) || a.id - b.id);
  if (u.kind === 'forjador' && !foes.some(t => dist(t.pos, u.pos) <= u.mp + 1) && ashSupport(s, u, foes, ev)) return;
  if (u.kind === 'piromante' || u.kind === 'tirador') {
    const id = u.kind === 'piromante' ? 'e_c_incendio' : 'e_c_municion';
    const t = foes.find((a) => dist(a.pos, u.pos) >= SPELLS[id]!.range[0] &&
      dist(a.pos, u.pos) <= 6 && hasLineOfSight(s, u.pos, a.pos));
    if (t) {
      const cells = area(s, t.pos, 1).sort((a, b) => dist(a, t.pos) - dist(b, t.pos));
      if (prepare(s, u, id, cells, ev)) return;
    }
  }
  if (u.kind === 'escoria' && foes.some((a) => dist(a.pos, u.pos) <= 2)) {
    const cross = area(s, u.pos, 2).filter((p) => !same(p, u.pos) && (p.x === u.pos.x || p.y === u.pos.y));
    if (prepare(s, u, 'e_c_ruptura', cross, ev)) return;
  }
  if (u.kind === 'verdugo') {
    if (!usedIntent && prepare(s, u, 'e_c_quebranto', breakLine(s, u, foes), ev)) return;
    const adjacent = foes.find((a) => dist(u.pos, a.pos) === 1);
    if (adjacent) {
      const [dx, dy] = dirOf(u.pos, adjacent.pos);
      const cells = [-1, 0, 1].map((n) => ({ x: adjacent.pos.x - dy * n, y: adjacent.pos.y + dx * n }))
        .filter((p) => validTile(s, p));
      const victims = targets(s, u, cells);
      if (victims.length >= 2 && pay(u, 'e_c_barrido')) announcedStrike(s, u, 'e_c_barrido', adjacent.pos, victims, cells, ev);
    }
  }
  if (u.kind === 'inquisidor' && !usedIntent) ashJudgment(s, u, foes, ev);
  if (u.kind === 'ascua' && u.mp > 0 && (u.ash?.stacks ?? 0) < 3 && !ashTile(s, u.pos)) {
    const reach = reachable(s, u.pos, u.mp);
    const tile = ashTiles(s).find((m) => isFree(s, m.pos) && reach.cost.has(key(m.pos)));
    if (tile) {
      const result = move(s, u.id, tile.pos);
      if (result.ok) ev.push(...result.events);
      if (same(tile.pos, u.pos)) return;
    }
  }
  if (!s.over && alive(u) && current(s) === u) fight();
}
