import { key, type AlchemyKind, type GameEvent, type Pos } from '../core/state';
import { drawFxAtlas, fxAtlasDuration, type FxAtlas } from './fxAtlas';

type Launch = Extract<GameEvent, { t: 'cast' }>;
interface Paint { atlas: FxAtlas; at: Pos; start: number; lift: number; scale: number; from?: Pos; duration?: number }
export interface FoxFx {
  paints: Paint[];
  assets: FxAtlas[];
  arrivals: Map<string, number>;
  inferno: Set<string>;
  end: number;
}

const CONDITION_ATLAS: Record<AlchemyKind, FxAtlas> = { burn: 'fire', slow: 'ice', poison: 'poison', vuln: 'abyss' };
const flight = (a: Pos, b: Pos): number => Math.max(130, Math.min(290, 90 + Math.hypot(a.x - b.x, a.y - b.y) * 47));

export function foxFx(launch: Launch, landing: Pos | undefined, reduced: boolean): FoxFx {
  const paints: Paint[] = [], arrivals = new Map<string, number>(), inferno = new Set<string>();
  const place = (atlas: FxAtlas, at: Pos, start: number, lift: number, scale: number): void => {
    paints.push({ atlas, at, start, lift, scale });
  };
  const travel = (atlas: 'foxFlame' | 'foxSpirit', from: Pos, at: Pos, start: number): number => {
    const duration = flight(from, at);
    if (!reduced) paints.push({ atlas, at, from, start, duration, lift: 30, scale: atlas === 'foxFlame' ? 0.8 : 0.75 });
    const end = start + duration;
    arrivals.set(key(at), end);
    return end;
  };
  if (landing) {
    if (!reduced) place('foxDepart', launch.from!, 0, 4, 0.8);
    place('foxArrive', landing, 130, 4, 0.8);
  }
  if (launch.spell === 'z2_llama' || launch.spell === 'z2_fuego') {
    travel('foxFlame', launch.from!, launch.at, 0);
  }
  for (const [i, effect] of launch.runeVisual!.fox!.entries()) {
    switch (effect.kind) {
      case 'flight':
        travel('foxFlame', effect.from, effect.at, landing ? 160 : 0);
        break;
      case 'transmute': {
        const start = i * 115;
        if (!reduced) place(CONDITION_ATLAS[effect.state], effect.at, start, 26, 0.39);
        place('foxTransmutation', effect.at, start + 40, 23, 0.79);
        if (effect.residual) place(CONDITION_ATLAS[effect.state], effect.at, start + 175, 26, 0.31);
        break;
      }
      case 'transfer': {
        place(CONDITION_ATLAS[effect.state], effect.from, 0, 24, 0.4);
        const end = travel('foxSpirit', effect.from, effect.at, 30);
        place(CONDITION_ATLAS[effect.state], effect.at, end, 24, 0.55);
        break;
      }
      case 'purify':
        place(CONDITION_ATLAS[effect.state], effect.at, 0, 25, 0.38);
        place('foxTransmutation', effect.at, 45, 24, 0.64);
        break;
      case 'prolong':
        place(CONDITION_ATLAS[effect.state], effect.at, 130, 26, 0.42);
        break;
      case 'inferno': {
        inferno.add(key(effect.at));
        const start = arrivals.get(key(effect.at)) ?? arrivals.get(key(launch.at)) ?? 0;
        place('foxInferno', effect.at, start, 4, 0.84);
        for (const at of effect.spread) {
          place('foxFire', at, start + 75, 4, 0.54);
          if (launch.spell === 'z2_llama') arrivals.set(key(at), start + 75);
        }
        break;
      }
      case 'resonance':
        place('buff', launch.from!, 0, 4, 0.58);
        break;
      case 'paths':
        place('foxPaths', effect.at, 260, 4, 0.75);
        break;
    }
  }
  return {
    paints, arrivals, inferno,
    assets: [...new Set(paints.map((p) => p.atlas))],
    end: reduced ? 180 : Math.max(0, ...paints.map((p) => p.start + (p.duration ?? fxAtlasDuration(p.atlas)))),
  };
}

export function foxArrival(fx: FoxFx, launch: Launch, event: GameEvent, at: Pos): number {
  if (launch.spell === 'z2_paso' || launch.spell === 'z2_danza') return 130;
  if (launch.spell === 'z_impulso' && event.t === 'blink') return 130;
  if (launch.spell === 'z2_espejo') return 135;
  return fx.arrivals.get(key(at)) ?? fx.arrivals.get(key(launch.at)) ?? 0;
}

export function foxContact(fx: FoxFx, launch: Launch, event: GameEvent, at: Pos): FxAtlas | undefined {
  if (event.t === 'shield' && launch.spell === 'z2_espejo') return 'shield';
  if (event.t === 'heal' && event.amount > 0) return 'heal';
  if (event.t === 'status' && (event.kind === 'rooted' || event.kind === 'slow')) return 'ice';
  if (event.t === 'status' && event.kind === 'poison' && event.unit !== launch.unit && !launch.runeVisual!.fox!.some(
    (effect) => (effect.kind === 'transfer' || effect.kind === 'transmute') && key(effect.at) === key(at))) return 'poison';
  if (event.t !== 'damage' || event.amount + event.absorbed <= 0) return undefined;
  if (event.source === 'combustión') return 'fire';
  if (event.source === 'ruptura espiritual' || event.source === 'z2_fractura') return 'abyss';
  if (event.source === 'z2_llama' || event.source === 'z2_fuego' || event.source === 'z_impulso') {
    return fx.inferno.has(key(at)) ? undefined : 'foxFire';
  }
  return undefined;
}

export function drawFoxFx(g: CanvasRenderingContext2D, fx: FoxFx, elapsed: number, reduced: boolean,
  project: (at: Pos, lift: number) => Pos, scale: number, limit: number): number {
  let visible = 0;
  for (const paint of fx.paints) {
    if (visible >= limit) break;
    const age = elapsed - (reduced ? 0 : paint.start);
    if (age < 0 || age >= (reduced ? 175 : paint.duration ?? fxAtlasDuration(paint.atlas))) continue;
    const to = project(paint.at, paint.lift), from = paint.from ? project(paint.from, paint.lift) : to;
    const k = paint.duration ? age / paint.duration : 1;
    const dx = to.x - from.x, dy = to.y - from.y;
    const spirit = paint.atlas === 'foxSpirit';
    const angle = spirit ? 0 : Math.atan2(dy, dx);
    if (drawFxAtlas(g, paint.atlas, reduced ? fxAtlasDuration(paint.atlas) / 3 : age,
      from.x + k * dx, from.y + k * dy, scale * paint.scale, angle, 0, spirit && dx < 0)) visible++;
  }
  return visible;
}
