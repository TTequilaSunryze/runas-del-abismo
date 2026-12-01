import { key, type GameEvent, type Pos } from '../core/state';
import { drawFxAtlas, fxAtlasDuration, type FxAtlas } from './fxAtlas';

type Launch = Extract<GameEvent, { t: 'cast' }>;
interface Leg { from: Pos; to: Pos; start: number; end: number; hand: boolean }
interface Burst { at: Pos; start: number; atlas: FxAtlas }
export interface ArcheryFx {
  arrow: 'archerArrow' | 'archerPiercing';
  arc: boolean;
  legs: Leg[];
  bursts: Burst[];
  arrivals: Map<string | number, number>;
  assets: FxAtlas[];
  end: number;
}

export function archeryFx(launch: Launch, reduced: boolean): ArcheryFx {
  const visual = launch.runeVisual!.ballistic!;
  const arrow: ArcheryFx['arrow'] = ['r2_perforante', 'r2_horizonte', 'perforante'].includes(launch.spell) ? 'archerPiercing' : 'archerArrow';
  const arc = launch.spell === 'r2_parabolica';
  const legs: Leg[] = [], bursts: Burst[] = [];
  const arrivals = new Map<string | number, number>();
  const firstTimes: number[] = [];
  if (visual.rain) bursts.push({ at: launch.at, start: 0, atlas: 'archerRain' });
  for (const [i, route] of visual.routes.entries()) {
    let start = route.fork === undefined ? 0 : firstTimes[route.fork] ?? 0;
    if (i > 0 && route.fork === undefined) start += 55;
    for (let point = 1; point < route.points.length; point++) {
      const from = route.points[point - 1]!, to = route.points[point]!;
      const end = start + Math.max(42, Math.min(300, Math.hypot(to.x - from.x, to.y - from.y) * 47));
      legs.push({ from, to, start, end, hand: point === 1 && route.fork === undefined });
      if (!arrivals.has(key(to))) arrivals.set(key(to), end);
      for (const hit of route.hits) if (hit.point === point) arrivals.set(hit.unit, end);
      if (i === 0) firstTimes[point] = end;
      if (route.deflections.includes(point)) bursts.push({ at: to, start: end, atlas: 'archerRicochet' });
      start = end;
    }
    if (route.fork !== undefined && route.points.length > 1) {
      bursts.push({ at: route.points[0]!, start: firstTimes[route.fork] ?? 0, atlas: 'archerFork' });
    }
  }
  const assets = [...new Set<FxAtlas>([...(!reduced && legs.length ? [arrow] : []), ...bursts.map((b) => b.atlas)])];
  const end = reduced ? bursts.length ? 220 : 0 : Math.max(0, ...legs.map((l) => l.end), ...bursts.map((b) => b.start + fxAtlasDuration(b.atlas)));
  return { arrow, arc, legs, bursts, arrivals, assets, end };
}

export function drawArcheryFx(g: CanvasRenderingContext2D, fx: ArcheryFx, elapsed: number, reduced: boolean,
  project: (at: Pos, lift: number) => Pos, scale: number, limit: number): number {
  let visible = 0;
  if (!reduced) for (const leg of fx.legs) {
    if (visible >= limit || elapsed < leg.start || elapsed >= leg.end) continue;
    const from = project(leg.from, 20), to = project(leg.to, 20);
    const dx = to.x - from.x, dy = to.y - from.y;
    const angle = Math.atan2(dy, dx);
    const k = (elapsed - leg.start) / (leg.end - leg.start);
    const lap = fx.arc ? Math.sin(k * Math.PI) * 36 * scale : 0;
    const lead = (leg.hand ? 9 * (1 - k) : 0) - 13 * scale;
    if (drawFxAtlas(g, fx.arrow, elapsed - (leg.hand ? leg.start : 0),
      from.x + k * dx + Math.cos(angle) * lead, from.y + k * dy + Math.sin(angle) * lead - lap,
      scale * (fx.arrow === 'archerPiercing' ? 0.4 : 0.55), angle)) visible++;
  }
  for (const burst of fx.bursts) {
    const age = elapsed - (reduced ? 0 : burst.start);
    if (visible >= limit || age < 0 || age >= (reduced ? 200 : fxAtlasDuration(burst.atlas))) continue;
    const rain = burst.atlas === 'archerRain';
    const p = project(burst.at, rain ? 3 : 20);
    if (drawFxAtlas(g, burst.atlas, reduced ? 130 : age, p.x, p.y, scale * (rain ? 0.75 : 0.7))) visible++;
  }
  return visible;
}
