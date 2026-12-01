import type { SpellDef } from '../classes/spells';
import { key, type BallisticRoute, type CombatState, type GameEvent, type Pos, type RuneCastVisual, type Unit } from '../state';
import { captureRuneResults, heroDmg } from './circuits';
import { alive, dist, inBounds, isFree, lineCells, same, unitAt } from './grid';
import type { TacticalContext, TacticalOpts } from './tacticalTypes';

export const isBallistic = (u: Unit): boolean => !!u.traits?.includes('balistica2');
const state = (u: Unit) => u.ballistics2 ??= { lines: [] };
const wall = (s: CombatState, p: Pos): boolean => s.obstacles.includes(key(p)) || (s.braziers ?? []).includes(key(p));
const step = (a: Pos, b: Pos): Pos => ({ x: Math.sign(b.x - a.x), y: Math.sign(b.y - a.y) });
const plus = (a: Pos, d: Pos): Pos => ({ x: a.x + d.x, y: a.y + d.y });
const isFoe = (u: Unit, t: Unit | undefined): t is Unit => !!t && t.team !== u.team && alive(t);
const clipped = (s: CombatState, a: Pos, b: Pos): Pos[] => {
  const cells = lineCells(a, b);
  const stop = cells.findIndex((p) => !inBounds(s, p) || wall(s, p));
  return stop < 0 ? cells : cells.slice(0, stop);
};

export interface ShotPlan {
  cells: Pos[];
  bounces: Pos[];
  hits: { unit: Unit; damage: number }[];
  to?: Pos;
  stop?: Pos;
  root?: boolean;
  tactical: boolean;
  routes: BallisticRoute[];
}

function routeFrom(from: Pos, fork?: number): BallisticRoute {
  return { points: [{ ...from }], deflections: [], hits: [], fork };
}

export function ballisticVisual(routes: BallisticRoute[] = []): RuneCastVisual {
  return { mode: 'direct', cells: [], links: [], results: [], ballistic: { routes } };
}

export function shotRange(u: Unit, d: SpellDef): number {
  return d.range[1] + (d.id !== 'r2_salto' && u.ballistics2?.reach ? 1 : 0)
    + (d.range[1] > 1 ? u.statuses.reach?.stacks ?? 0 : 0);
}

export function shotPlan(s: CombatState, u: Unit, d: SpellDef, at: Pos, opts: TacticalOpts = {}): ShotPlan | null {
  if (!inBounds(s, at) || same(at, u.pos)) return null;
  const range = shotRange(u, d), raw = d.dmg?.[0] ?? 0;
  const result: ShotPlan = { cells: [], bounces: [], hits: [], tactical: false, routes: [] };
  const seen = new Set<number>();
  const record = (t: Unit | undefined, damage: number, route: BallisticRoute): boolean => {
    if (!isFoe(u, t) || seen.has(t.id)) return false;
    route.hits.push({ unit: t.id, point: route.points.length - 1 });
    seen.add(t.id); result.hits.push({ unit: t, damage: Math.round(damage) }); return true;
  };
  if (d.id === 'r2_rebote') {
    const pivot = opts.anchor;
    if (!pivot || !inBounds(s, pivot) || same(pivot, u.pos) || same(pivot, at)) return null;
    const incoming = lineCells(u.pos, pivot), start = incoming.at(-2) ?? u.pos;
    const magical = !wall(s, pivot) && u.evolutions?.includes('r2_geometria') && !u.ballistics2?.magic && !unitAt(s, pivot);
    if ((!wall(s, pivot) && !magical) || incoming.length >= range || incoming.slice(0, -1).some((p) => wall(s, p))) return null;
    result.cells.push(...incoming.slice(0, -1));
    const first = routeFrom(u.pos);
    result.routes.push(first);
    for (const p of result.cells) {
      first.points.push(p);
      if (record(unitAt(s, p), raw, first)) { result.cells = result.cells.slice(0, result.cells.indexOf(p) + 1); return result; }
    }
    first.points.push(pivot);
    first.deflections.push(first.points.length - 1);
    result.bounces.push(pivot);
    if (magical) result.cells.push(pivot);
    const inDir = step(start, pivot), outgoing = step(magical ? pivot : start, at);
    if (same(outgoing, inDir) || (!magical && wall(s, plus(start, outgoing)))) return null;
    const rays = d.tacticLegend ? [outgoing, { x: -outgoing.y, y: outgoing.x }] : [outgoing];
    for (const [i, ray] of rays.entries()) {
      const route = i === 0 ? first : routeFrom(pivot, first.deflections[0]);
      if (i !== 0) result.routes.push(route);
      let point = magical ? pivot : start, dir = ray, bounced = 1;
      for (let remaining = range - incoming.length; remaining > 0; remaining--) {
        const p = plus(point, dir);
        if (!inBounds(s, p)) break;
        if (wall(s, p)) {
          result.stop = p;
          route.points.push(p);
          if (!d.tacticRare || bounced >= 2) break;
          const reflected = dir.x && dir.y
            ? (wall(s, { x: p.x, y: point.y }) ? { x: -dir.x, y: dir.y } : { x: dir.x, y: -dir.y })
            : { x: -dir.y, y: dir.x };
          if (wall(s, plus(point, reflected))) break;
          route.deflections.push(route.points.length - 1);
          dir = reflected; bounced++; result.bounces.push(p); continue;
        }
        if (!result.cells.some((c) => same(c, p))) result.cells.push(p);
        route.points.push(p);
        if (record(unitAt(s, p), raw * (d.tacticLegend ? .7 : 1), route)) { result.tactical = true; break; }
        point = p;
      }
    }
    return result;
  }
  const distance = dist(u.pos, at);
  if (distance < d.range[0] || distance > range) return null;
  if (d.id === 'r2_salto') return isFree(s, at) && !u.statuses.rooted ? { ...result, cells: [at], to: at } : null;
  if (d.id === 'r2_perforante' || d.id === 'r2_horizonte' || d.id === 'r2_ejecucion' || d.id === 'r2_bifurcada') {
    if (d.id === 'r2_bifurcada' && (!opts.anchor || !inBounds(s, opts.anchor) || same(u.pos, opts.anchor)
      || dist(u.pos, opts.anchor) > range || same(step(u.pos, opts.anchor), step(u.pos, at)))) return null;
    const endpoints = d.id === 'r2_bifurcada' ? [opts.anchor!, at] : [at];
    for (const endpoint of endpoints) {
      const lane = clipped(s, u.pos, endpoint);
      result.cells.push(...lane);
      if (!same(lane.at(-1) ?? u.pos, endpoint)) result.stop = lineCells(u.pos, endpoint)[lane.length];
      if (d.id === 'r2_ejecucion') continue;
      const route = routeFrom(u.pos);
      result.routes.push(route);
      const percentages = d.tacticRare ? [1,.85,.7] : [1,.7,.5];
      for (const p of lane) {
        route.points.push(p);
        const i = result.hits.length;
        const falloff = d.id !== 'r2_perforante' || u.evolutions?.includes('r2_horizonte_evo') ? 1 : percentages[i] ?? (d.tacticRare ? .55 : .35);
        if (record(unitAt(s,p), raw * falloff, route) && (d.id === 'r2_bifurcada' || (d.id === 'r2_perforante' && !d.tacticLegend && result.hits.length >= 3))) break;
      }
    }
    result.tactical = d.id === 'r2_perforante' && result.hits.length >= 2;
    return result.cells.length ? result : null;
  }
  const route = routeFrom(u.pos);
  route.points.push({ ...at });
  if (!record(unitAt(s, at), raw, route)) return null;
  result.routes.push(route);
  result.cells = d.id === 'r2_parabolica' ? [at] : clipped(s, u.pos, at);
  if (d.id !== 'r2_parabolica' && !same(result.cells.at(-1) ?? u.pos, at)) return null;
  if (d.id === 'r2_anclaje') result.root = wall(s, plus(at, step(u.pos, at)));
  return result;
}

function passive(u: Unit, tactical: boolean, successful: number, ctx: TacticalContext, s: CombatState, target: Unit | undefined, ev: GameEvent[]): void {
  if (!tactical || !successful || state(u).tactical) return;
  state(u).tactical = true;
  if (target && alive(target) && !s.over) ctx.hit(s,u,target,heroDmg(3),'geometría letal',ev);
  ev.push({ t: 'note', text: 'Geometría letal' });
}

export function fireShot(s: CombatState, u: Unit, d: SpellDef, at: Pos, opts: TacticalOpts, ctx: TacticalContext, ev: GameEvent[]): void {
  const plan = shotPlan(s,u,d,at,opts)!;
  const st = state(u);
  if (d.id === 'r2_salto') {
    const index = ev.length;
    ctx.walk(s,u,at,ev);
    if (alive(u)) st.reach = true;
    const launch = ev[0];
    if (launch?.t === 'cast' && launch.from && !same(launch.from, u.pos)) {
      launch.runeVisual = ballisticVisual();
      launch.runeVisual.results.push({ index, at: { ...u.pos }, from: launch.from });
    }
    return;
  }
  st.reach = false;
  if (d.id === 'r2_ejecucion') {
    if (st.lines.length >= (u.evolutions?.includes('r2_cazador') ? 2 : 1)) st.lines.shift();
    st.lines.push({ cells: plan.cells, seen: [], remaining: d.tacticLegend ? 3 : 1, damage: heroDmg(10), drain: d.tacticRare ? 2 : 1 });
    return;
  }
  const launch = ev[0];
  if (launch?.t === 'cast') launch.runeVisual = ballisticVisual(plan.routes);
  if (d.id === 'r2_rebote' && opts.anchor && !wall(s, opts.anchor)) st.magic = true;
  const bonus = st.bonus ?? 0;
  st.bonus = 0;
  let success = 0, target: Unit | undefined;
  for (const hit of plan.hits) {
    if (s.over || !alive(u)) break;
    const was = hit.unit.hp;
    const hitAt = { ...hit.unit.pos }, index = ev.length;
    const dealt = ctx.hit(s,u,hit.unit,hit.damage + (!success ? heroDmg(bonus) : 0),d.id,ev,{direct:true});
    if (launch?.t === 'cast' && launch.runeVisual) captureRuneResults(launch.runeVisual, ev, index, hitAt, s);
    if (!dealt && hit.unit.hp === was) continue;
    success++;
    if ((!target || !alive(target)) && alive(hit.unit)) target=hit.unit;
    const follow = ev.length;
    if (alive(hit.unit) && plan.root) ctx.status(hit.unit,'rooted',1,1,ev);
    if (alive(hit.unit) && d.id === 'r2_arrastre') {
      const dir = step(hit.unit.pos,u.pos); ctx.shift(s,hit.unit,dir.x,dir.y,2,ev);
    }
    if (launch?.t === 'cast' && launch.runeVisual) {
      captureRuneResults(launch.runeVisual, ev, follow, hitAt, s);
      let from = hitAt;
      let delay = 0;
      for (let i = follow; i < ev.length; i++) {
        const event = ev[i]!;
        if (event.t === 'push' && event.unit === hit.unit.id) {
          launch.runeVisual.results.push({ index: i, at: event.to, from, delay });
          from = event.to;
          delay += 140;
        }
      }
    }
  }
  const index = ev.length;
  passive(u, d.id === 'r2_perforante' ? success >= 2 : plan.tactical, success, ctx, s, target, ev);
  if (target && launch?.t === 'cast' && launch.runeVisual) captureRuneResults(launch.runeVisual, ev, index, target.pos, s);
  if (d.id === 'r2_perforante' && u.evolutions?.includes('r2_horizonte_evo')) st.bonus = Math.min(3, Math.max(0,success-1));
}

export function ballisticsTurn(u: Unit, ev: GameEvent[]): void {
  const st = state(u);
  st.lines = []; st.tactical = false; st.magic = false;
  if (st.nextAp) { st.nextAp = false; u.ap++; ev.push({t:'drain',unit:u.id,ap:1,mp:0}); }
}

export function intercept(s: CombatState, moved: Unit, ctx: TacticalContext, ev: GameEvent[]): void {
  for (const owner of s.units) {
    if (!alive(moved) || s.over) return;
    if (!isFoe(moved, owner) || !owner.ballistics2?.lines.length) continue;
    const st = owner.ballistics2;
    const line = st.lines.find((l) => l.remaining > 0 && !l.seen.includes(moved.id) && l.cells.some((p) => same(p,moved.pos)));
    if (!line) continue;
    line.seen.push(moved.id);
    line.remaining--;
    st.lines = st.lines.filter((l) => l.remaining);
    const at = { ...moved.pos }, from = { ...owner.pos };
    const route = routeFrom(from);
    route.points.push(at);
    route.hits.push({ unit: moved.id, point: 1 });
    const visual = ballisticVisual([route]);
    visual.ballistic!.crossing = moved.id;
    const start = ev.length;
    ev.push({t:'cast',unit:owner.id,spell:'r2_ejecucion',at,from,runeVisual:visual});
    if (ctx.hit(s,owner,moved,line.damage + (!st.tactical ? heroDmg(3) : 0),'interceptación',ev) > 0) {
      if (!st.tactical) { st.tactical = true; ev.push({t:'note',text:'Geometría letal'}); }
      const mp = Math.min(moved.mp,line.drain);
      moved.mp -= mp;
      ev.push({t:'drain',unit:moved.id,ap:0,mp:-mp});
      if (owner.evolutions?.includes('r2_cazador')) st.nextAp = true;
    }
    captureRuneResults(visual, ev.slice(start), 1, at, s);
  }
}
