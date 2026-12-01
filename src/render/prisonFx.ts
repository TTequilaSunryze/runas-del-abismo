import { SOULS } from '../core/combat/prison';
import { type GameEvent, type Pos, type SoulKind } from '../core/state';
import { drawFxAtlas, preloadFxAtlas, readyFxAtlas, type FxAtlas } from './fxAtlas';

export type PrisonCue = Extract<GameEvent, { t: 'prisonFx' }>;
type Project = (p: Pos, lift: number) => Pos;

export const PRISON_SOUL_FILE = 'iso/fx/carcelero_souls.png';
export const soulRow = (kind: SoulKind): number => SOULS.indexOf(kind);

const atlases: Record<PrisonCue['effect']['kind'], FxAtlas> = {
  capture: 'soulCapture', release: 'soulRelease', convert: 'soulRelease', echo: 'prisonSouls',
  chain: 'spectralChain', condemn: 'spiritualCondemnation', procession: 'spectralProcession',
  exorcism: 'exorcism', cleanse: 'heal',
};
const durations: Record<PrisonCue['effect']['kind'], number> = {
  capture: 360, release: 300, convert: 300, echo: 180, chain: 290,
  condemn: 420, procession: 272, exorcism: 480, cleanse: 220,
};

export function prisonAssets(event: PrisonCue): FxAtlas[] {
  return [atlases[event.effect.kind], ...('soul' in event.effect || 'souls' in event.effect ? ['prisonSouls' as const] : [])];
}

export function warmPrisonFx(): void {
  for (const atlas of new Set<FxAtlas>([...Object.values(atlases), 'scytheSlash', 'shield'])) preloadFxAtlas(atlas);
}

export const prisonFxDuration = (event: PrisonCue): number => durations[event.effect.kind];

export function drawPrisonSoul(g: CanvasRenderingContext2D, soul: SoulKind, now: number,
  at: Pos, scale: number, reduced: boolean): boolean {
  return drawFxAtlas(g, 'prisonSouls', reduced ? 200 : now, at.x, at.y, scale, 0, soulRow(soul));
}

/** Cada eslabón mantiene su tamaño. Se recortan solo los dos extremos contra los anclajes. */
export function drawPrisonChain(g: CanvasRenderingContext2D, from: Pos, to: Pos,
  time: number, scale: number, progress = 1): boolean {
  if (!readyFxAtlas('spectralChain')) return false;
  const dx = to.x - from.x, dy = to.y - from.y, span = Math.hypot(dx, dy), length = span * progress;
  if (length < 1) return false;
  // En una conexión excepcionalmente larga todos los segmentos escalan por igual.
  const width = Math.max(64 * scale * 0.58, span / 20 + 2);
  const spacing = width - 2;
  const count = Math.min(20, Math.ceil(length / spacing));
  g.save();
  g.translate(Math.round(from.x), Math.round(from.y));
  g.rotate(Math.atan2(dy, dx));
  g.beginPath();
  g.rect(0, -width / 2, length, width);
  g.clip();
  const step = Math.min(length / count, spacing);
  const elapsed = Math.floor(time / 68) * 68;
  for (let i = 0; i < count; i++) drawFxAtlas(g, 'spectralChain', elapsed,
    (i + 0.5) * step, 0, width / 64);
  g.restore();
  return true;
}

function along(a: Pos, b: Pos, k: number): Pos {
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

export function paintPrisonFx(g: CanvasRenderingContext2D, event: PrisonCue, elapsed: number,
  reduced: boolean, project: Project, scale: number): boolean {
  const { effect } = event;
  const at = project(event.at, 38), other = event.from && project(event.from, 38);
  const frame = reduced ? Math.min(170, durations[effect.kind] / 2) : elapsed;
  if (effect.kind === 'chain') {
    return !!other && drawPrisonChain(g, other, at, reduced ? 68 : elapsed, scale,
      reduced ? 1 : Math.max(0.13, Math.min(1, elapsed / 90)));
  }
  if (effect.kind === 'procession' && other) {
    const k = reduced ? 1 : Math.min(1, elapsed / 110);
    const p = along(other, at, k);
    const angle = Math.atan2(at.y - other.y, at.x - other.x);
    return drawFxAtlas(g, 'spectralProcession', frame, p.x, p.y, scale * 0.78, angle);
  }
  if (effect.kind === 'echo' && other) {
    const point = along(other, at, reduced ? 1 : Math.min(1, elapsed / 90));
    return drawPrisonSoul(g, effect.soul, elapsed, point, scale * 0.48, reduced);
  }
  const grounded = effect.kind === 'condemn' || effect.kind === 'exorcism';
  const p = grounded ? project(event.at, 4) : at;
  g.save();
  if (grounded) g.globalAlpha *= effect.kind === 'condemn' ? 0.72 : 0.88;
  const painted = drawFxAtlas(g, atlases[effect.kind], frame, p.x, p.y, scale * (grounded ? 1 : 0.82));
  g.restore();
  if (effect.kind === 'capture') {
    const k = reduced ? 1 : Math.max(0, Math.min(1, (elapsed - 100) / 235));
    const point = other ? along(at, other, k) : at;
    drawPrisonSoul(g, effect.soul, frame, point, scale * 0.56, reduced);
  } else if (effect.kind === 'release') {
    const point = other ? along(at, other, reduced ? 1 : Math.min(1, elapsed / 100)) : at;
    effect.souls.forEach((soul, i) => drawPrisonSoul(g, soul, frame + i * 31,
      { x: point.x + (i - (effect.souls.length - 1) / 2) * 18 * scale, y: point.y - 7 }, scale * 0.46, reduced));
  } else if (effect.kind === 'convert') {
    drawPrisonSoul(g, reduced || elapsed >= 115 ? effect.soul : effect.before, frame, at, scale * 0.6, reduced);
  }
  return painted;
}
