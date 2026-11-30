import { BULLETS, BULLET_INFO, type Bullet } from '../core/combat/drum';
import { key, type GameEvent, type Pos, type RuneCastVisual } from '../core/state';
import { drawFxAtlas, preloadFxAtlas, type FxAtlas } from './fxAtlas';

type Launch = Extract<GameEvent, { t: 'cast' }>;
type DrumVisual = NonNullable<RuneCastVisual['drum']>;
export type Shot = { delay: number; index: number; bullet?: Bullet };
export const DRUM_RECIPES: Record<string, { signal: number; tail: number }> = {
  p2_disparo: { signal: 140, tail: 390 },
  p2_ruptura: { signal: 310, tail: 390 },
  p2_fusion: { signal: 310, tail: 650 },
  p2_ultima: { signal: 140, tail: 610 },
  p2_reaccion: { signal: 170, tail: 240 },
  p2_camara: { signal: 170, tail: 280 },
  p2_giro: { signal: 170, tail: 230 },
  p2_recarga: { signal: 170, tail: 348 },
  p2_inicial: { signal: 170, tail: 348 },
  p2_paso: { signal: 0, tail: 200 },
  p2_fantasma: { signal: 0, tail: 200 },
};
const VOLLEY_STEP = 65;
export const bulletAtlas = (bullet?: Bullet): FxAtlas => bullet === 'volt' ? 'lightning' : bullet ?? 'heavy';

const REACTION_ATLAS: Record<string, FxAtlas> = {
  incineracion: 'fire',
  choque: 'thermal',
  tormenta: 'firestorm',
  cero: 'ice',
  paralisis: 'conductive',
  sobretension: 'lightning',
  cataclismo: 'cataclysm',
};

export function drumShots(launch: Launch, drum: DrumVisual): Shot[] {
  if (launch.spell === 'p2_ultima') return (drum.volley ?? []).map((shot, order) => ({ ...shot, delay: order * VOLLEY_STEP }));
  if (launch.spell === 'p2_disparo' || launch.spell === 'p2_ruptura' || drum.reaction) {
    return [{ delay: 0, index: 0, bullet: drum.bullet }];
  }
  return [];
}

export function drumTravel(from: Pos, to: Pos): number {
  return Math.min(205, 95 + Math.hypot(to.x - from.x, to.y - from.y) * 22);
}

export function drumImpact(launch: Launch, event: GameEvent, at: Pos, shots: Shot[], index: number) {
  const visual = launch.runeVisual?.drum;
  if (!visual) return;
  const shot = shots.reduce<Shot | undefined>((best, item) => item.index <= index ? item : best, undefined);
  const primary = key(launch.at) === key(at);
  const flight = shot ? drumTravel(launch.from!, launch.at) + shot.delay : 0;
  let delay = flight, atlas: FxAtlas | undefined, color = '#d7bcff';
  if (event.t === 'damage') {
    if (event.source === 'replica') delay += 105;
    if (event.source === 'voltaica') delay += 45;
    if (event.source === 'polvora') delay += 90;
    if (event.source === 'fusion' && !primary) delay += 34;
    if (primary || event.source === 'fusion' || event.source === 'voltaica' || event.source === 'polvora') {
      atlas = event.source === 'voltaica' ? 'lightning' : event.source === 'polvora' ? undefined
        : visual.reaction ? (primary ? REACTION_ATLAS[visual.reaction] : visual.reaction === 'tormenta' ? 'lightning' : undefined) : bulletAtlas(shot?.bullet);
    }
    if (event.source === 'voltaica') color = BULLET_INFO.volt.color;
    else if (visual.reaction && !primary) color = '#b7eee8';
    else if (shot?.bullet) color = BULLET_INFO[shot.bullet].color;
  } else if (event.t === 'status') {
    if (visual.reaction && !primary) delay += 34;
    if (launch.spell === 'p2_reaccion') atlas = bulletAtlas(visual.bullet);
    if (visual.reaction === 'paralisis' && !primary) atlas = 'ice';
  } else if (event.t === 'heal') {
    atlas = 'heal';
  }
  if (event.t === 'push') delay += 25;
  return { delay, atlas, color };
}

export function drumGesture(launch: Launch): { atlas: FxAtlas; color: string } | undefined {
  switch (launch.spell) {
    case 'p2_inicial':
    case 'p2_recarga':
    case 'p2_giro': return { atlas: 'reload', color: '#f5cb6b' };
    case 'p2_camara': return { atlas: 'buff', color: BULLET_INFO.fire.color };
    case 'p2_paso': return { atlas: 'heavy', color: '#dcb88a' };
    case 'p2_fantasma': return { atlas: 'abyss', color: '#cda4ff' };
  }
}

export function preloadDrum(launch: Launch, shots: Shot[]): void {
  if (shots.length) preloadFxAtlas('muzzle');
  if (shots.some((shot) => shot.bullet)) preloadFxAtlas('projectiles');
  const gesture = drumGesture(launch);
  if (gesture) preloadFxAtlas(gesture.atlas);
  if (launch.runeVisual?.drum?.returned) preloadFxAtlas('reload');
  if (launch.runeVisual?.drum?.powder?.length) preloadFxAtlas('heavy');
}

export function drawDrumShot(g: CanvasRenderingContext2D, shot: Shot, elapsed: number, flight: number,
  from: Pos, to: Pos, scale: number, penetration: boolean): void {
  const dx = to.x - from.x, dy = to.y - from.y, angle = Math.atan2(dy, dx);
  const k = Math.min(1, elapsed / flight), x = from.x + k * dx, y = from.y + k * dy;
  const color = shot.bullet ? BULLET_INFO[shot.bullet].color : '#eed7ff';
  g.save();
  if (elapsed < 150 && !drawFxAtlas(g, 'muzzle', elapsed, from.x, from.y, scale * 0.85, angle)) {
    const radius = 3 + 10 * Math.max(0, 1 - elapsed / 90);
    g.strokeStyle = '#ffdb91'; g.lineWidth = 2;
    g.beginPath(); g.arc(from.x, from.y, radius, angle - 0.65, angle + 0.65); g.stroke();
  }
  if (elapsed < flight && !(shot.bullet && drawFxAtlas(g, 'projectiles', elapsed, x, y, scale * 0.85, angle, BULLETS.indexOf(shot.bullet)))) {
    g.strokeStyle = color; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(angle) * 13, y - Math.sin(angle) * 13); g.stroke();
  }
  if (penetration && elapsed < flight) {
    g.strokeStyle = '#fff6db'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(angle) * 21, y - Math.sin(angle) * 21); g.stroke();
  }
  g.restore();
}
