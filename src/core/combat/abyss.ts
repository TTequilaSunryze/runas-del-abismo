// Fase 13.5. Las decisiones y los temporizadores viven en el estado del anfitrión.
import { SPELLS, type SpellDef } from '../classes/spells';
import { key, type AbyssEnemy, type BoardMark, type CombatState, type Element, type GameEvent, type Pos, type Unit } from '../state';
import { alive, dist, hasLineOfSight, isFree, lineCells, reachable, same, unitAt } from './grid';
import { addMark, marksOf, removeMark } from './marks';
import { announcedStrike, applyStatus, cast, castProblem, current, heal, relocateAbyss, strike, stepToward, summon } from './engine';
import { randInt } from '../rng';

export const ABYSS_FRACTURE = 'abyss-fracture';
export const ABYSS_PORTAL = 'abyss-portal';
export const ABYSS_INTENT = 'abyss-intent';
export const ABYSS_SINGULARITY = 'abyss-singularity';
export const ABYSS_WATCH = 'abyss-watch';

const foes = (s: CombatState, u: Unit) => s.units.filter((t) => alive(t) && t.team !== u.team);
const heroes = (s: CombatState, u: Unit) => foes(s, u).filter((t) => !t.ai && !t.statuses.invis);
const allies = (s: CombatState, u: Unit) => s.units.filter((t) => t !== u && alive(t) && t.team === u.team && !t.summoner && t.ai !== 'pillar');
const neighbors = (p: Pos): Pos[] => [{ x: p.x + 1, y: p.y }, { x: p.x - 1, y: p.y }, { x: p.x, y: p.y + 1 }, { x: p.x, y: p.y - 1 }];
const cells = (s: CombatState): Pos[] => Array.from({ length: s.w * s.h }, (_, i) => ({ x: i % s.w, y: Math.floor(i / s.w) }));

export function abyssPortals(s: CombatState, deployment: string[], ev: GameEvent[]): void {
  if (!s.units.some((u) => u.abisal)) return;
  const excluded = new Set([...deployment, ...s.traps, ...s.puddles, ...(s.roots ?? [])]);
  const entry = s.units.find((u) => u.team === 'hero' && !u.ai);
  const approach = entry ? reachable(s, entry.pos, s.w * s.h, true).cost : null;
  const candidates = cells(s).filter((p) => p.x >= 3 && p.x < s.w - 1 && isFree(s, p)
    && !excluded.has(key(p)) && (!approach || approach.has(key(p))));
  const start = (s.seed0 ?? s.rng) % Math.max(1, candidates.length);
  for (let i = 0; i < candidates.length; i++) {
    const a = candidates[(start + i) % candidates.length]!;
    const walk = reachable(s, a, 8, true).cost;
    const b = candidates.find((p) => dist(a, p) >= 4 && walk.has(key(p)));
    if (!b) continue;
    for (const [pos, c] of [[a, b], [b, a]] as const) addMark(s, { kind: ABYSS_PORTAL, pos, c, team: 'enemy', turns: 3 }, ev);
    return;
  }
}

/** El recorrido se corta en el portal: el jugador conserva los PM de los pasos pendientes. */
export function abyssExit(s: CombatState, at: Pos): Pos | undefined {
  return marksOf(s, ABYSS_PORTAL).find((m) => same(m.pos, at) && m.c && isFree(s, m.c))?.c;
}

/** Geometría compartida por la intención y su resolución. */
const radiusCells = (s: CombatState, at: Pos, radius: number): Pos[] => cells(s).filter((p) => dist(p, at) <= radius);
const imitationLine = (pattern?: string): boolean => pattern === 'línea' || pattern === 'flecha perforante' || pattern === 'proyectil de atracción';

export function abyssIntentCells(s: CombatState, mark: BoardMark): Pos[] {
  if (mark.kind === ABYSS_WATCH || mark.sub === 'e_a_devoracion') {
    const target = s.units.find((u) => alive(u) && u.id === mark.source);
    const caster = s.units.find((u) => u.id === mark.owner);
    return target && (mark.kind !== ABYSS_WATCH || (caster?.abisal?.watch && s.round <= caster.abisal.watch.until)) ? [target.pos] : [];
  }
  if (mark.sub === 'e_a_salto') return radiusCells(s, mark.pos, 1);
  if (mark.sub === 'e_a_colapso') return radiusCells(s, mark.pos, 3);
  const caster = s.units.find((u) => u.id === mark.owner);
  if (caster && mark.sub === 'e_a_imitar' && imitationLine(caster.abisal?.imitation?.pattern)) {
    return lineCells(caster.pos, mark.pos);
  }
  return [mark.sub === 'e_a_espejo' && caster ? caster.pos : mark.pos];
}

export function abyssUnitNotes(s: CombatState, u: Unit): string[] {
  const a = u.abisal;
  const out: string[] = [];
  if (a?.fedNext) out.push('Alimentado · +3 de daño el próximo turno');
  if (a?.intent) out.push(SPELLS[a.intent.spell]!.name + ' · próximo turno' + (a.imitation ? ' · ' + a.imitation.pattern : ''));
  if (a?.charges) out.push('Mirada · ' + a.charges + '/3 cargas · +' + a.charges * 3 + ' al próximo rayo');
  if (a?.adaptation) out.push('Adaptación · ' + (a.adaptation.category === 'melee' ? 'cuerpo a cuerpo' : 'a distancia') + ' · ' + a.adaptation.count + '/3' + (a.adaptation.count === 3 ? ' · −30% de daño' : ''));
  if (a?.expires !== undefined) out.push((a.summon === 'egg' ? 'Eclosión' : a.summon === 'echo' ? 'Repite el golpe' : 'Se desvanece') + ' en ' + (a.expires - s.round) + ' r.');
  if (a && u.kind === 'mimico' && !a.summon) out.push('Mímico original');
  if (u.abyssHaste) out.push('Aceleración · +2 PA al próximo turno');
  if (u.abyssDrain) out.push('Devoración · −1 PA al próximo turno');
  for (const watcher of s.units) if (alive(watcher) && watcher.abisal?.watch?.target === u.id && s.round <= watcher.abisal.watch.until) {
    out.push(watcher.kind === 'ojo' ? 'Mirada · lanzar habilidades carga el rayo' : 'Reflejo · el Mímico copia la primera habilidad ofensiva');
  }
  return out;
}

function fracture(s: CombatState, pos: Pos, ev: GameEvent[]): void {
  const old = marksOf(s, ABYSS_FRACTURE).find((m) => same(m.pos, pos));
  if (old) old.turns = 2;
  else addMark(s, { kind: ABYSS_FRACTURE, pos, team: 'enemy', turns: 2 }, ev);
}

export function abyssStep(s: CombatState, u: Unit, ev: GameEvent[]): void {
  if (marksOf(s, ABYSS_FRACTURE).some((m) => same(m.pos, u.pos)) && !s.abyssEntryHits?.includes(u.id)) {
    (s.abyssEntryHits ??= []).push(u.id);
    strike(s, u, 5, ev, 'fractura abisal', { pierce: true });
  }
}

export function abyssResistance(u: Unit, from: Pos): number {
  if (!u.abisal || u.kind !== 'guardian') return 1;
  const category = dist(u.pos, from) <= 1 ? 'melee' : 'ranged';
  const previous = u.abisal.adaptation;
  const count = previous?.category === category ? Math.min(3, previous.count + 1) : 1;
  u.abisal.adaptation = { category, count };
  return count >= 3 ? 0.7 : 1;
}

export function abyssBonus(u: Unit, spell: string, charges = 0): number {
  return (spell === 'e_a_rayo' ? charges * 3 : 0) + (u.abisal?.fed === u.abisal?.turns && u.abisal?.fed !== undefined ? 3 : 0);
}

export function abyssInfect(s: CombatState, t: Unit, ev: GameEvent[]): void {
  if (!alive(t)) return;
  applyStatus(t, 'abyssInfection', 2, 1, ev);
  if ((t.statuses.abyssInfection?.stacks ?? 0) < 3) return;
  delete t.statuses.abyssInfection;
  fracture(s, t.pos, ev);
  strike(s, t, 10, ev, 'infección abisal', { pierce: true });
}

const patterns: Record<string, string> = {
  arquitecto: 'línea', esferas: 'proyectil de atracción', pistolero: 'disparo elemental',
  acechador: 'salto y corte', barbaro: 'embestida', carcelero: 'cadena de atracción',
  arquero: 'flecha perforante', zorro: 'llama',
};

function clearMarks(s: CombatState, kind: string, u: Unit, ev: GameEvent[]): void {
  for (const m of marksOf(s, kind, u.id)) removeMark(s, m, ev);
}

function intent(s: CombatState, u: Unit, spell: string, at: Pos, ev: GameEvent[], target?: number): void {
  u.abisal!.intent = { spell, at: { ...at }, target };
  addMark(s, { kind: ABYSS_INTENT, owner: u.id, pos: at, team: u.team, turns: 2, sub: spell, source: target }, ev);
  ev.push({ t: 'note', text: u.name + ' prepara ' + SPELLS[spell]!.name + '.' });
}

export function abyssCast(s: CombatState, u: Unit, base: SpellDef, at: Pos, ev: GameEvent[]): void {
  if (base.id === 'e_a_aceleracion') {
    const target = unitAt(s, at);
    if (target) target.abyssHaste = true;
  }
  if (base.dmg && u.abisal && !u.summoner && u.spells[0]?.id === base.id) {
    u.abisal.attack = { from: { ...u.pos }, at: { ...at }, damage: [...base.dmg], element: base.element };
  }
  if (u.team !== 'hero' || u.ai) return;
  for (const watcher of s.units) {
    const a = watcher.abisal;
    if (!alive(watcher) || !a?.watch || a.watch.target !== u.id || s.round > a.watch.until) continue;
    if (watcher.kind === 'ojo') a.charges = Math.min(3, (a.charges ?? 0) + 1);
    else if ((base.dmg || base.followUp?.dmg) && !a.imitation) {
      a.imitation = { from: { ...u.pos }, at: { ...u.pos }, damage: [...(base.dmg ?? base.followUp!.dmg)], element: base.element ?? base.followUp?.element, pattern: patterns[u.kind] ?? 'proyectil' };
      clearMarks(s, ABYSS_WATCH, watcher, ev);
      delete a.watch;
      intent(s, watcher, 'e_a_imitar', u.pos, ev);
      ev.push({ t: 'note', text: watcher.name + ' imitará ' + a.imitation.pattern + ': ' + base.name + '.' });
    }
  }
}

function spawn(s: CombatState, parent: Unit, pos: Pos, form: NonNullable<AbyssEnemy['summon']>, ev: GameEvent[]): Unit | null {
  const hp = form === 'reflection' ? 15 : 8;
  const name = form === 'reflection' ? 'Reflejo del Mímico' : form === 'echo' ? 'Eco abisal' : 'Huevo abisal';
  return summon(s, {
    team: parent.team, kind: parent.kind, name, owner: null, pos, hp, maxHp: hp,
    shield: 0, armor: 0, power: 0, crit: 0, ap: 3, maxAp: 3, mp: 4, maxMp: 4,
    initiative: 0, apMod: 0, mpMod: 0, resist: {}, statusBonus: 0, statuses: {},
    spells: form === 'reflection' ? [{ id: 'e_a_reflejo', cd: 0 }] : [],
    ai: form === 'reflection' ? 'melee' : 'pillar', summoner: parent.id,
    abisal: { summon: form, expires: s.round + (form === 'echo' ? 1 : 2) },
  }, pos, ev);
}

export function abyssDeath(s: CombatState, u: Unit, ev: GameEvent[]): void {
  for (const m of marksOf(s, ABYSS_SINGULARITY)) if (m.source === u.id) removeMark(s, m, ev);
  if (u.kind !== 'larva' || !u.abisal || u.abisal.summon) return;
  const at = neighbors(u.pos).find((p) => isFree(s, p));
  if (at) spawn(s, u, at, 'egg', ev);
}

export function abyssPending(s: CombatState): boolean {
  return s.units.some((u) => alive(u) && u.abisal?.summon === 'egg');
}

function dismiss(u: Unit, ev: GameEvent[]): void {
  u.hp = 0;
  u.shield = 0;
  u.used = true;
  ev.push({ t: 'death', unit: u.id });
}

function copiedHit(s: CombatState, t: Unit, from: Pos, damage: [number, number], ratio: number, ev: GameEvent[], element?: Element, pierce = false): void {
  if (!hasLineOfSight(s, from, t.pos)) return;
  strike(s, t, Math.round(randInt(s, ...damage) * ratio), ev, 'réplica abisal', { element, pierce });
}

export function abyssRound(s: CombatState, ev: GameEvent[]): void {
  for (const m of marksOf(s, ABYSS_SINGULARITY)) {
    const nearby = s.units.filter((u) => alive(u) && u.ai !== 'pillar' && u.kind !== 'centinela' && dist(u.pos, m.pos) <= 2);
    nearby.sort((a, b) => dist(a.pos, m.pos) - dist(b.pos, m.pos));
    for (const u of nearby) {
      if (s.over) return;
      stepToward(s, u, m.pos, ev);
    }
  }
  for (const u of [...s.units]) {
    const a = u.abisal;
    if (s.over || !alive(u) || a?.expires === undefined || a.expires > s.round) continue;
    if (a.summon === 'egg') {
      u.name = 'Larva abisal menor';
      u.hp = u.maxHp = 14;
      u.ai = 'melee';
      u.spells = [{ id: 'e_a_mordisco', cd: 0 }];
      u.abisal = { summon: 'minor' };
      ev.push({ t: 'note', text: 'Eclosiona una larva abisal menor.' });
    } else {
      const attack = a.attack;
      if (attack) {
        const t = unitAt(s, attack.at);
        if (t && t.team !== u.team) {
          ev.push({ t: 'cast', unit: u.id, spell: 'e_a_imitar', at: attack.at, element: attack.element });
          copiedHit(s, t, attack.from, attack.damage, 0.5, ev, attack.element);
        }
      }
      if (alive(u)) dismiss(u, ev);
    }
  }
}

function watch(s: CombatState, u: Unit, t: Unit, ev: GameEvent[]): void {
  const eye = u.kind === 'ojo';
  u.ap -= eye ? 3 : 2;
  u.abisal!.watch = { target: t.id, until: s.round + 1 };
  addMark(s, { kind: ABYSS_WATCH, owner: u.id, pos: t.pos, team: u.team, turns: 2, source: t.id }, ev);
  ev.push({ t: 'note', text: u.name + ' observa a ' + t.name + '.' });
}

function singularity(s: CombatState, u: Unit, near: Pos, ev: GameEvent[]): Pos | undefined {
  const existing = marksOf(s, ABYSS_SINGULARITY).find((m) => m.source === u.id);
  if (existing) return existing.pos;
  const at = cells(s).filter((p) => isFree(s, p) && dist(u.pos, p) <= 5)
    .sort((a, b) => dist(a, near) - dist(b, near) || dist(a, u.pos) - dist(b, u.pos))[0];
  if (at) addMark(s, { kind: ABYSS_SINGULARITY, source: u.id, pos: at, team: u.team, turns: 2 }, ev);
  return at;
}

function imitate(s: CombatState, u: Unit, at: Pos, ev: GameEvent[]): void {
  const copy = u.abisal!.imitation;
  delete u.abisal!.imitation;
  if (!copy || u.ap < 3) return;
  u.ap -= 3;
  const range = copy.pattern === 'embestida' || copy.pattern === 'salto y corte' ? 4 : 6;
  if (dist(u.pos, at) > range || !hasLineOfSight(s, u.pos, at)) return;
  const near = unitAt(s, at);
  const target = near?.team !== u.team ? near : undefined;
  const lane = lineCells(u.pos, at);
  const line = copy.pattern === 'línea' || copy.pattern === 'flecha perforante';
  ev.push({ t: 'cast', unit: u.id, spell: 'e_a_imitar', at, cells: line ? lane : [at], element: copy.element });
  if (line) {
    for (const t of foes(s, u).filter((f) => lane.some((p) => same(p, f.pos)))) {
      if (s.over) break;
      copiedHit(s, t, u.pos, copy.damage, 0.6, ev, copy.element, copy.pattern === 'flecha perforante');
    }
    return;
  }
  if (copy.pattern === 'proyectil de atracción') {
    const first = lane.map((p) => unitAt(s, p)).find((x) => x && x.team !== u.team);
    if (first) {
      copiedHit(s, first, u.pos, copy.damage, 0.6, ev, copy.element);
      if (alive(first)) stepToward(s, first, u.pos, ev);
    }
    return;
  }
  if (!target) return;
  if (copy.pattern === 'salto y corte') {
    const landing = neighbors(at).find((p) => isFree(s, p));
    if (dist(u.pos, at) > 1 && !landing) return;
    if (dist(u.pos, at) > 1 && landing) relocateAbyss(s, u, landing, ev);
  }
  if (copy.pattern === 'embestida') {
    for (let i = 0; i < 3 && dist(u.pos, at) > 1 && !s.over && alive(u); i++) stepToward(s, u, at, ev);
    if (dist(u.pos, at) > 1) return;
  }
  if (!alive(u) || s.over) return;
  const element = copy.pattern === 'llama' ? 'fire' : copy.pattern === 'disparo elemental' ? copy.element ?? 'fire' : copy.element;
  copiedHit(s, target, u.pos, copy.damage, 0.6, ev, element);
  if (alive(target) && copy.pattern === 'cadena de atracción') stepToward(s, target, u.pos, ev);
  if (alive(target) && copy.pattern === 'llama') applyStatus(target, 'burn', 1, 1, ev);
}

function resolveIntent(s: CombatState, u: Unit, ev: GameEvent[]): void {
  const a = u.abisal!;
  if (!a.intent) return;
  const { spell, at, target } = a.intent;
  delete a.intent;
  clearMarks(s, ABYSS_INTENT, u, ev);
  if (spell === 'e_a_imitar') { imitate(s, u, at, ev); return; }
  if (spell === 'e_a_espejo') {
    const free = cells(s).filter((p) => isFree(s, p) && dist(u.pos, p) <= 3 && hasLineOfSight(s, u.pos, p));
    free.sort((a, b) => dist(u.pos, a) - dist(u.pos, b));
    for (const p of free.slice(0, 2)) spawn(s, u, p, 'reflection', ev);
    return;
  }
  if (spell === 'e_a_devoracion') {
    const t = s.units.find((x) => x.id === target && alive(x) && !x.statuses.invis && dist(x.pos, u.pos) === 1);
    if (!t) return;
    announcedStrike(s, u, spell, t.pos, [t], [t.pos], ev);
    if (alive(t) && !t.abyssDrain && t.apMod >= 0) {
      t.abyssDrain = true;
      ev.push({ t: 'drain', unit: t.id, ap: -1, mp: 0 });
    }
    return;
  }
  if (spell === 'e_a_salto') {
    if (!isFree(s, at)) return;
    const from = u.pos;
    relocateAbyss(s, u, at, ev);
    fracture(s, from, ev);
    if (!alive(u) || s.over) return;
  }
  const radius = spell === 'e_a_salto' ? 1 : 3;
  const area = radiusCells(s, at, radius);
  announcedStrike(s, u, spell, at, foes(s, u).filter((t) => !t.ai && dist(t.pos, at) <= radius), area, ev);
  if (spell === 'e_a_colapso') {
    for (const p of area) if (inTerrain(s, p)) fracture(s, p, ev);
    for (const m of marksOf(s, ABYSS_SINGULARITY)) if (m.source === u.id) removeMark(s, m, ev);
  }
}

function inTerrain(s: CombatState, p: Pos): boolean {
  const k = key(p);
  return !s.obstacles.includes(k) && !s.abyss?.includes(k);
}

export function abyssTurn(s: CombatState, u: Unit, ev: GameEvent[], fight: () => void): void {
  const a = u.abisal!;
  if (a.summon === 'egg' || a.summon === 'echo') return;
  if (a.summon) { fight(); return; }
  a.turns = (a.turns ?? 0) + 1;
  if (a.fedNext !== undefined) { a.fed = a.fedNext; delete a.fedNext; }
  clearMarks(s, ABYSS_WATCH, u, ev);
  delete a.watch;
  resolveIntent(s, u, ev);
  if (s.over || !alive(u) || current(s)?.id !== u.id) return;
  const targets = heroes(s, u).sort((x, y) => dist(x.pos, u.pos) - dist(y.pos, u.pos));
  const t = targets[0];
  if (u.kind === 'devorador') {
    const corpse = s.units.find((x) => !alive(x) && !x.used && x.team === u.team && !x.summoner && x.ai !== 'pillar' && dist(x.pos, u.pos) === 1);
    if (corpse) {
      corpse.used = true;
      a.fedNext = a.turns + 1;
      heal(u, u.maxHp * 0.1, ev);
      ev.push({ t: 'devour', unit: u.id, corpse: corpse.id });
    }
  }
  if (u.kind === 'heraldo') {
    const pool = allies(s, u);
    if (a.turns % 3 === 0) {
      const freeOrigin = (x: Unit) => {
        const from = x.abisal?.attack?.from;
        return from && [from, ...neighbors(from)].find((p) => isFree(s, p));
      };
      const ally = pool.find((x) => freeOrigin(x));
      const at = ally && freeOrigin(ally);
      if (ally && at) {
        const echo = spawn(s, ally, at, 'echo', ev);
        if (echo) echo.abisal!.attack = structuredClone(ally.abisal!.attack);
      }
    }
    for (const id of ['e_a_aceleracion', 'e_a_barrera']) {
      const ally = pool.filter((x) => id === 'e_a_aceleracion' ? !x.abyssHaste : x.shield < 12)
        .sort((x, y) => id === 'e_a_aceleracion' ? y.maxAp - x.maxAp : x.hp / x.maxHp - y.hp / y.maxHp)
        .find((x) => !castProblem(s, u, SPELLS[id]!, x.pos));
      if (!ally) continue;
      const r = cast(s, u.id, id, ally.pos);
      if (r.ok) ev.push(...r.events);
    }
  }
  if (t && u.kind === 'vacio' && u.ap >= 3 && a.turns >= (a.ready ?? 1)) {
    const at = neighbors(t.pos).find((p) => isFree(s, p) && dist(u.pos, p) <= 5);
    if (at) { u.ap -= 3; a.ready = a.turns + SPELLS.e_a_salto!.cd + 1; intent(s, u, 'e_a_salto', at, ev); }
  }
  if (t && u.kind === 'ojo' && u.ap >= 3 && !a.charges && dist(t.pos, u.pos) <= 6 && hasLineOfSight(s, u.pos, t.pos) && a.turns >= (a.ready ?? 1)) {
    watch(s, u, t, ev);
    a.ready = a.turns + 2;
  }
  if (t && u.kind === 'devorador' && u.ap >= 3 && dist(t.pos, u.pos) === 1 && a.turns >= (a.ready ?? 1)) {
    u.ap -= 3; a.ready = a.turns + SPELLS.e_a_devoracion!.cd + 1; intent(s, u, 'e_a_devoracion', t.pos, ev, t.id);
  }
  if (t && u.kind === 'centinela') {
    if (a.turns % 3 === 0) singularity(s, u, t.pos, ev);
    if (!a.opened && u.hp <= u.maxHp / 2 && u.ap >= 4) {
      const at = singularity(s, u, t.pos, ev);
      if (at) { a.opened = true; u.ap -= 4; intent(s, u, 'e_a_colapso', at, ev); }
    }
    const laneTarget = targets.find((x) => dist(x.pos, u.pos) >= 2 && dist(x.pos, u.pos) <= 5
      && (x.pos.x === u.pos.x || x.pos.y === u.pos.y) && hasLineOfSight(s, u.pos, x.pos));
    if (laneTarget && u.ap >= 3) {
      const lane = lineCells(u.pos, laneTarget.pos);
      u.ap -= 3;
      announcedStrike(s, u, 'e_a_ruptura', laneTarget.pos, foes(s, u).filter((x) => lane.some((p) => same(p, x.pos))), lane, ev);
      for (const p of lane) if (inTerrain(s, p)) fracture(s, p, ev);
    }
    if (!s.over && alive(u) && u.ap >= 3 && targets.some((x) => dist(x.pos, u.pos) >= 2 && dist(x.pos, u.pos) <= 3)) {
      u.ap -= 3;
      ev.push({ t: 'note', text: 'El Centinela atrae a los héroes cercanos.' });
      for (const x of foes(s, u).filter((x) => !x.ai && dist(x.pos, u.pos) <= 3)) for (let i = 0; i < 2 && !s.over; i++) stepToward(s, x, u.pos, ev);
    }
  }
  if (t && u.kind === 'mimico') {
    if (!a.opened && u.hp <= u.maxHp * 0.4 && u.ap >= 4) {
      a.opened = true; u.ap -= 4; intent(s, u, 'e_a_espejo', u.pos, ev);
    } else if (u.ap >= 2 && a.turns >= (a.ready ?? 1) && dist(t.pos, u.pos) <= 6 && hasLineOfSight(s, u.pos, t.pos)) {
      watch(s, u, t, ev);
      a.ready = a.turns + 2;
    }
  }
  if (!s.over && alive(u) && current(s)?.id === u.id) fight();
}
