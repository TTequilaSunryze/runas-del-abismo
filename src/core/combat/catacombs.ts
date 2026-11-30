import { SPELLS } from '../classes/spells';
import { key, type CombatState, type GameEvent, type Pos, type Unit } from '../state';
import { alive, dist, inBounds, same } from './grid';
import { addMark, marksOf, removeMark } from './marks';

export function cryptArea(s: CombatState, center: Pos, radius: number): Pos[] {
  const cells: Pos[] = [];
  for (let y = center.y - radius; y <= center.y + radius; y++) {
    for (let x = center.x - radius; x <= center.x + radius; x++) {
      const p = { x, y };
      if (inBounds(s, p) && dist(p, center) <= radius && !s.obstacles.includes(key(p))) cells.push(p);
    }
  }
  return cells;
}

export function cryptLine(s: CombatState, u: Unit, length: number, foes: Unit[], fallback = false): Pos[] {
  if (!foes.length) return [];
  let best: Pos[] = [];
  let high = fallback ? -Infinity : 0;
  const challenged = challengeTarget(s, u);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const cells: Pos[] = [];
    let score = 0;
    for (let i = 1; i <= length; i++) {
      const p = { x: u.pos.x + dx * i, y: u.pos.y + dy * i };
      if (!inBounds(s, p) || s.obstacles.includes(key(p))) break;
      cells.push(p);
      const foe = foes.find((f) => same(f.pos, p));
      if (foe) score += foe === challenged ? 2 : 1;
    }
    if (!cells.length) continue;
    if (fallback && score === 0) score = -Math.min(...cells.flatMap((p) => foes.map((f) => dist(p, f.pos))));
    if (score > high) { high = score; best = cells; }
  }
  return best;
}

export function challengeTarget(s: CombatState, u: Unit): Unit | undefined {
  const mark = u.catacomb?.challenged;
  return mark && s.round <= mark.until ? s.units.find((t) => t.id === mark.id && alive(t)) : undefined;
}

export function cryptProtected(s: CombatState, u: Unit): Unit | undefined {
  if (!u.catacomb || u.kind !== 'esqueleto' || u.catacomb.guardRound === s.round) return undefined;
  return s.units.find((t) => t !== u && t.team === u.team && alive(t) && t.ai !== 'pillar' && dist(t.pos, u.pos) === 1);
}

export function cryptDamageBonus(s: CombatState, attacker: Unit, target: Unit): number {
  const kit = attacker.catacomb;
  if (!kit) return 0;
  if (attacker.kind === 'caballero' && challengeTarget(s, attacker) === target) return 4;
  if (attacker.kind === 'abominacion' && (kit.bones ?? 0) >= 2) return 4;
  if (attacker.kind === 'necrofago' && kit.hunger) return 4;
  if (attacker.kind === 'espectro' && !s.units.some((t) => t !== target && t.team === target.team && alive(t) && dist(t.pos, target.pos) === 1)) return 3;
  return 0;
}

export function announceCrypt(s: CombatState, u: Unit, spell: string, cells: Pos[], ev: GameEvent[], corpse?: number): void {
  if (!u.catacomb || !cells.length) return;
  u.catacomb.intent = { spell, corpse, turn: u.catacomb.turns ?? 0 };
  for (const pos of cells) addMark(s, { kind: 'crypt-intent', pos, team: u.team, turns: 2, sub: spell, owner: u.id, c: u.pos }, ev);
  ev.push({ t: 'note', text: `${u.name} prepara ${SPELLS[spell]!.name}.` });
}

export function clearCryptIntent(s: CombatState, u: Unit, ev: GameEvent[]): void {
  if (!u.catacomb?.intent) return;
  delete u.catacomb.intent;
  for (const m of marksOf(s, 'crypt-intent', u.id)) removeMark(s, m, ev);
}
