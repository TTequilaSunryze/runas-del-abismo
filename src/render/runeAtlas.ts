const ATLAS = {
  impact: { size: 64, frames: 5, x: 32, y: 32, ms: 40 },
  shield: { size: 96, frames: 4, x: 48, y: 80, ms: 60 },
  burst: { size: 128, frames: 6, x: 64, y: 96, ms: 40 },
} as const;

export type RuneAtlas = keyof typeof ATLAS;
const images = new Map<RuneAtlas, HTMLImageElement>();

export function preloadRuneAtlas(kind: RuneAtlas): void {
  if (images.has(kind) || typeof Image === 'undefined') return;
  const img = new Image();
  images.set(kind, img);
  img.src = `${import.meta.env.BASE_URL}iso/fx/arquitecto_${kind}.png`;
}

export function readyRuneAtlas(kind: RuneAtlas): boolean {
  const img = images.get(kind), { size, frames } = ATLAS[kind];
  return !!img?.complete && img.naturalWidth === size * frames && img.naturalHeight === size;
}

export function runeAtlasDuration(kind: RuneAtlas): number {
  return ATLAS[kind].frames * ATLAS[kind].ms;
}

/** Dibuja una reproducción única sobre el pivote indicado, en coordenadas de pantalla. */
export function drawRuneAtlas(g: CanvasRenderingContext2D, kind: RuneAtlas, elapsed: number,
  cx: number, cy: number, scale: number): void {
  const img = images.get(kind);
  const { size, frames, x, y, ms } = ATLAS[kind];
  const frame = Math.floor(elapsed / ms);
  if (!img || frame < 0 || frame >= frames) return;
  g.imageSmoothingEnabled = false;
  const side = Math.round(size * scale);
  g.drawImage(img, frame * size, 0, size, size,
    Math.round(cx - x * side / size), Math.round(cy - y * side / size), side, side);
}
