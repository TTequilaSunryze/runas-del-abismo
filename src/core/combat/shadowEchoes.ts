import type { SpellDef } from '../classes/spells';
import { key, type CombatState, type GameEvent, type Pos, type RuneCastVisual, type ShadowAttack, type ShadowEcho, type Unit } from '../state';
import { captureRuneResults, heroDmg } from './circuits';
import { alive, dist, hasLineOfSight, inBounds, isFree, lineCells, same, unitAt } from './grid';

export interface ShadowOpts { shadowId?: number }
export interface ShadowContext {
  defOf: (u: Unit, id: string) => SpellDef | undefined;
  hit: (s: CombatState, u: Unit, target: Unit, origin: Pos, attack: ShadowAttack, bonus: number, ev: GameEvent[]) => number;
  walk: (s: CombatState, u: Unit, at: Pos, ev: GameEvent[]) => void;
  /** Resuelve el ataque guardado `id` de una sombra con las runas y mejoras de esa habilidad. */
  strike: (s: CombatState, u: Unit, id: string, at: Pos, from: Pos, ev: GameEvent[], run: () => void) => void;
}

export const isEchoUnit = (u: Unit): boolean => !!u.traits?.includes('ecosumbríos');
export const echoesOf = (u: Unit): ShadowEcho[] => u.shadowEchoes ?? [];
export const echoCapacity = (def?: SpellDef): number => 3 + (def?.echoCapacity ?? 0);
export const canProgram = (def: SpellDef): boolean => ['s2incision', 's2cut', 's2rain'].includes(def.special ?? '');
const playable = (s: CombatState, p: Pos): boolean => inBounds(s, p) && !s.obstacles.includes(key(p));
const adjacent = ({ x, y }: Pos): Pos[] => [{ x: x - 1, y }, { x: x + 1, y }, { x, y: y - 1 }, { x, y: y + 1 }];

function makeAttack(def: SpellDef, origin: Pos, at: Pos): ShadowAttack {
  return { spell: def.id, offset: { x: at.x - origin.x, y: at.y - origin.y }, damage: [...def.dmg!],
    bleed: def.echoBleed ?? 0, double: !!def.echoDouble, armorIgnore: def.armorIgnore, crit: def.crit, critMul: def.critMul };
}

export function echoCells(s: CombatState, origin: Pos, attack: ShadowAttack): Pos[] {
  const at = { x: origin.x + attack.offset.x, y: origin.y + attack.offset.y };
  if (!playable(s, at)) return [];
  const cells = [at];
  if (attack.spell === 's2_lluvia') cells.push(...adjacent(at));
  if (attack.double) {
    const before = [origin, ...lineCells(origin, at)].filter((p) => !same(p, at)).at(-1)!;
    cells.push({ x: at.x + at.x - before.x, y: at.y + at.y - before.y });
  }
  return cells.filter((p) => playable(s, p));
}

export function echoProblem(s: CombatState, u: Unit, def: SpellDef, at: Pos, opts: ShadowOpts): string | null | undefined {
  if (!def.special?.startsWith('s2')) return undefined;
  if (!isEchoUnit(u)) return 'Esta habilidad requiere Ecos de oscuridad';
  if (def.special === 's2activate') {
    return same(at, u.pos) && echoesOf(u).some((e) => e.attack) ? null : 'Necesitas una sombra preparada';
  }
  if (!playable(s, at)) return 'Casilla inválida';
  const selected = echoesOf(u).find((e) => e.id === opts.shadowId);
  const onCell = echoesOf(u).find((e) => same(e.pos, at));
  if (def.special === 's2decoy') return onCell && !onCell.attack && !onCell.decoy ? null : 'Elige una sombra vacía';
  if (def.special === 's2step') return onCell && isFree(s, at) ? null : 'Elige una sombra propia en una casilla libre';
  if (def.special === 's2move') {
    if (!selected) return 'Selecciona una sombra propia';
    if (onCell || dist(selected.pos, at) < 1 || dist(selected.pos, at) > 3) return 'Elige una casilla a tres pasos o menos';
    return null;
  }
  if (opts.shadowId !== undefined && canProgram(def) && (!selected || selected.attack || selected.decoy)) return 'Elige una sombra vacía';
  const programming = canProgram(def) && !!selected;
  const origin = programming ? selected.pos : u.pos;
  const distance = dist(origin, at);
  const extra = def.range[1] > 1 ? u.statuses.reach?.stacks ?? 0 : 0;
  if (distance < def.range[0] || distance > def.range[1] + extra) return 'Fuera de alcance';
  if (def.los && distance > 1 && !hasLineOfSight(s, origin, at)) return 'Sin línea de visión';
  if (def.special === 's2create') return onCell ? 'Ya tienes una sombra en esa casilla' : null;
  if (!programming && def.target === 'enemy') {
    const target = unitAt(s, at);
    if (!target || target.team === u.team) return 'Elige un enemigo';
  }
  return null;
}

function create(s: CombatState, u: Unit, at: Pos, def: SpellDef | undefined, ev: GameEvent[]): void {
  const list = u.shadowEchoes ??= [];
  if (list.length >= echoCapacity(def)) {
    const oldest = list.shift()!;
    ev.push({ t: 'markGone', kind: 'echo-shadow', at: { ...oldest.pos }, node: oldest.id });
  }
  list.push({ id: s.nextId++, pos: { ...at }, turns: 3 + (def?.echoDuration ?? 0),
    ...(def?.echoDecoy && !u.shadowCreated ? { decoy: true } : {}) });
  u.shadowCreated = true;
  ev.push({ t: 'markAdd', kind: 'echo-shadow', at: { ...at }, node: list.at(-1)!.id });
}

function strike(s: CombatState, u: Unit, origin: Pos, cells: Pos[], attack: ShadowAttack, stored: boolean, ctx: ShadowContext, ev: GameEvent[]): Unit[] {
  const targets = s.units.filter((t) => alive(t) && t.team !== u.team && cells.some((p) => same(p, t.pos)));
  const hits: Unit[] = [];
  for (const t of targets) {
    if (s.over || !alive(u)) break;
    if (!alive(t)) continue;
    const marked = stored && t.shadowMarkedBy?.includes(u.id);
    if (ctx.hit(s, u, t, origin, attack, marked ? ECHO_MARK_DAMAGE : 0, ev) <= 0) continue;
    // El golpe puede acabar el combate, y entonces clearEchoes ya ha retirado todas las marcas.
    if (marked) t.shadowMarkedBy = t.shadowMarkedBy?.filter((id) => id !== u.id);
    hits.push(t);
  }
  return hits;
}

function activate(s: CombatState, u: Unit, prepared: ShadowEcho[], def: SpellDef | undefined, ctx: ShadowContext, ev: GameEvent[]): void {
  const hits = new Map<Unit, number>();
  let killed = false;
  let lastCast: Extract<GameEvent, { t: 'cast' }> | undefined;
  let lastIndex = 0;
  for (const [i, echo] of prepared.entries()) {
    if (s.over || !alive(u)) break;
    const attack = echo.attack!;
    const index = ev.length;
    const cast: Extract<GameEvent, { t: 'cast' }> = {
      t: 'cast', unit: u.id, spell: attack.spell, from: { ...echo.pos },
      at: { x: echo.pos.x + attack.offset.x, y: echo.pos.y + attack.offset.y }, element: 'shadow',
      runeVisual: shadowVisual(echo.id),
    };
    ev.push(cast);
    lastCast = cast;
    lastIndex = index;
    let targets: Unit[] = [];
    ctx.strike(s, u, attack.spell, cast.at, echo.pos, ev, () => { targets = strike(s, u, echo.pos, echoCells(s, echo.pos, attack), attack, true, ctx, ev); });
    for (const target of targets) {
      killed ||= !alive(target);
      const count = (hits.get(target) ?? 0) + 1;
      hits.set(target, count);
      if (def && count === 2 && alive(target) && !s.over) {
        ev.push({ t: 'markAdd', kind: 'echo-overlap', at: { ...target.pos } });
        ev.push({ t: 'note', text: 'Ataque desde lo imposible.' });
        ctx.hit(s, u, target, echo.pos, { ...attack, spell: 'emboscada', damage: [0, 0], bleed: 0 }, ECHO_MULTI_DAMAGE, ev);
        killed ||= !alive(target);
      }
    }
    if (targets.length || !def?.echoEternal) {
      if (i === 0 && def?.echoResidual) delete echo.attack;
      else {
        u.shadowEchoes = echoesOf(u).filter((x) => x.id !== echo.id);
        ev.push({ t: 'markGone', kind: 'echo-shadow', at: { ...echo.pos }, node: echo.id });
      }
    }
    captureShadowVisual(s, cast, ev, index, attack.double);
  }
  const stamp = s.round + ':' + s.turn;
  if (u.shadowTurn?.stamp !== stamp) u.shadowTurn = { stamp };
  let mp = def?.echoSwift && prepared.length >= 2 ? 1 : 0;
  let ap = 0;
  if (hits.size && !u.shadowTurn.ambush) { u.shadowTurn.ambush = true; mp++; }
  if (killed && u.evolutions?.includes('s2_muerte') && !u.shadowTurn.execution) { u.shadowTurn.execution = true; ap = 2; }
  if (mp || ap) {
    u.mp += mp; u.ap += ap;
    lastCast?.runeVisual?.results.push({ index: ev.length - lastIndex, at: { ...u.pos } });
    ev.push({ t: 'drain', unit: u.id, ap, mp });
  }
  if (s.over) clearEchoes(s);
}

export function castEcho(s: CombatState, u: Unit, def: SpellDef, at: Pos, opts: ShadowOpts, ctx: ShadowContext, ev: GameEvent[]): void {
  const list = echoesOf(u);
  const selected = list.find((e) => e.id === opts.shadowId);
  switch (def.special) {
    case 's2create': create(s, u, at, def, ev); return;
    case 's2activate': activate(s, u, list.filter((e) => e.attack), def, ctx, ev); return;
    case 's2step': ctx.walk(s, u, at, ev); return;
    case 's2move': {
      const echo = selected!;
      ev.push({ t: 'markMove', kind: 'echo-shadow', from: { ...echo.pos }, to: { ...at }, node: echo.id });
      echo.pos = { ...at };
      return;
    }
    case 's2decoy': {
      const echo = list.find((e) => same(e.pos, at))!;
      echo.decoy = true;
      ev.push({ t: 'markAdd', kind: 'echo-decoy', at: { ...echo.pos }, node: echo.id });
      return;
    }
  }
  if (selected && canProgram(def)) {
    selected.attack = makeAttack(def, selected.pos, at);
    ev.push({ t: 'markAdd', kind: 'echo-program', at: { ...selected.pos }, node: selected.id });
    ev.push({ t: 'note', text: 'La sombra prepara un ataque.' });
    return;
  }
  const attack = makeAttack(def, u.pos, at);
  const hits = strike(s, u, u.pos, echoCells(s, u.pos, attack), attack, false, ctx, ev);
  if (def.special === 's2sentence') for (const t of hits.filter(alive)) {
    const marks = t.shadowMarkedBy ??= [];
    if (!marks.includes(u.id)) marks.push(u.id);
  }
}

export function echoTurnStart(s: CombatState, u: Unit, ctx: ShadowContext, ev: GameEvent[]): void {
  const list = echoesOf(u);
  for (const e of list) { e.turns--; delete e.decoy; }
  const expiring = list.find((e) => e.turns <= 0 && e.attack);
  if (expiring && u.evolutions?.includes('s2_eclipse')) activate(s, u, [expiring], undefined, ctx, ev);
  if (s.over) return;
  for (const e of echoesOf(u)) if (e.turns <= 0) ev.push({ t: 'markGone', kind: 'echo-shadow', at: { ...e.pos }, node: e.id });
  u.shadowEchoes = echoesOf(u).filter((e) => e.turns > 0);
  if (!s.over && alive(u) && !u.shadowEchoes.length && u.evolutions?.includes('s2_ejercito')) {
    const at = adjacent(u.pos).find((p) => isFree(s, p));
    if (at) create(s, u, at, ctx.defOf(u, 's2_presencia'), ev);
  }
}

export const ECHO_MULTI_DAMAGE = heroDmg(4);
export const ECHO_MARK_DAMAGE = heroDmg(6);

export function clearEchoes(s: CombatState): void {
  for (const u of s.units) { delete u.shadowEchoes; delete u.shadowMarkedBy; delete u.shadowTurn; delete u.shadowCreated; }
}

export function echoPreview(s: CombatState, u: Unit, def: SpellDef, at: Pos, opts: ShadowOpts): Pos[][] {
  const selected = echoesOf(u).find((e) => e.id === opts.shadowId);
  if (def.special === 's2activate') return echoesOf(u).flatMap((e) => e.attack ? [echoCells(s, e.pos, e.attack)] : []);
  if (def.special === 's2move') return selected?.attack ? [echoCells(s, at, selected.attack)] : [];
  if (!def.dmg) return [];
  const origin = canProgram(def) && selected ? selected.pos : u.pos;
  return [echoCells(s, origin, makeAttack(def, origin, at))];
}

export function shadowVisual(id?: number): RuneCastVisual {
  return { mode: 'direct', cells: [], links: [], results: [], shadow: { id } };
}

/** Los índices son relativos a cada gesto, incluso si Ocaso o Eclipse emiten varios en la misma tanda. */
export function captureShadowVisual(s: CombatState, cast: Extract<GameEvent, { t: 'cast' }>,
  events: GameEvent[], index: number, double: boolean): void {
  const visual = cast.runeVisual!;
  const end = events.findIndex((e, i) => i > index && e.t === 'cast');
  const batch = end < 0 ? events : events.slice(0, end);
  captureRuneResults(visual, batch, index + 1, cast.at, s);
  const hits = new Set(visual.results.flatMap((r) => {
    const event = events[r.index];
    return event?.t === 'damage' && event.source === cast.spell && event.amount + event.absorbed > 0 ? [event.unit] : [];
  }));
  visual.shadow!.double = double && hits.size >= 2;
  for (let i = index + 1; i < batch.length; i++) {
    const e = events[i]!;
    if (e.t === 'markAdd' && e.kind.startsWith('echo-')) {
      if (e.kind === 'echo-program') visual.shadow!.programmed = true;
      visual.results.push({ index: i, at: e.at, node: e.node });
    }
    if (e.t === 'markGone' && e.kind === 'echo-shadow') visual.results.push({ index: i, at: e.at, node: e.node, delay: visual.shadow!.id === e.node ? 120 : 0 });
    if (e.t === 'markMove' && (e.kind === 'echo-shadow' || e.kind === 'shadow')) visual.results.push({ index: i, at: e.to, from: e.from, node: e.node, delay: 160 });
    if (e.t === 'blink' && e.unit === cast.unit) {
      visual.shadow!.teleported = true;
      visual.results.push({ index: i, at: e.to, delay: 160 });
    }
  }
  for (const result of visual.results) {
    if (visual.shadow!.teleported) result.delay = 160;
    result.index -= index;
  }
}
