/**
 * ART.MAP.POC.04 — Plano del editor de salas.
 *
 * El editor de salas ya no usa el tablero de combate: el tablero clásico generado se retiró y los combates sólo se
 * juegan en los escenarios ilustrados. El editor dibuja aquí un plano esquemático de la sala (casillas, terreno, inicios
 * y enemigos) para colocar cosas con precisión. No es un tablero de combate: al probarla o al salir en una expedición, la
 * sala se traslada a un escenario ilustrado (stageAssign.stagedRoom).
 */
import { ENEMIES } from '../content/enemies';
import type { Pos } from '../core/state';
import type { CellKind, RoomDef } from '../game/salas';
import { unitThumbUrl } from '../render/board';

/** Marca del editor sobre una casilla: color de relleno, borde y texto. */
export interface PlanMark { x: number; y: number; fill: string; stroke?: string; text?: string }

/** lado de la casilla del plano, en píxeles del lienzo */
const CELL = 48;
const PAD = 6;

const FILL: Record<CellKind | 'floor', string> = {
  floor: '#2b2530', void: '#08060a', wall: '#6b6170', brazier: '#7a3a1c', abyss: '#050309', root: '#2b2530', puddle: '#2b2530', trap: '#2b2530',
};
const GLYPH: Partial<Record<CellKind, string>> = { wall: '🪨', brazier: '🔥', abyss: '🕳️', root: '🌿', puddle: '💧', trap: '📌' };

const thumbs = new Map<string, HTMLImageElement | null>();
/** Miniatura de un enemigo (la misma que usa la interfaz), cuando ya está disponible. */
function thumb(kind: string): HTMLImageElement | null {
  if (thumbs.has(kind) && thumbs.get(kind)) return thumbs.get(kind)!;
  const url = unitThumbUrl({ kind, team: 'enemy' });
  if (!url) return null;
  const img = new Image();
  img.src = url;
  thumbs.set(kind, img);
  return img;
}

export class RoomPlan {
  /** clic o arrastre sobre una casilla (drag = arrastrando) */
  pick: ((p: Pos, drag: boolean) => void) | null = null;
  private g: CanvasRenderingContext2D;
  private painting: Pos | null = null;
  private listeners = new AbortController();
  private last: { room: RoomDef; marks: PlanMark[] } | null = null;
  private raf = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!;
    const options = { signal: this.listeners.signal };
    canvas.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; const p = this.cell(e); this.painting = p; if (p) this.pick?.(p, false); }, options);
    canvas.addEventListener('pointermove', (e) => {
      if (!this.painting || !(e.buttons & 1)) return;
      const p = this.cell(e);
      if (p && (p.x !== this.painting.x || p.y !== this.painting.y)) { this.painting = p; this.pick?.(p, true); }
    }, options);
    window.addEventListener('pointerup', () => { this.painting = null; }, options);
  }

  destroy(): void { this.listeners.abort(); cancelAnimationFrame(this.raf); }

  /** Proporción ancho/alto del lienzo, para el CSS. */
  aspect(r: RoomDef): number { return (r.w * CELL + PAD * 2) / (r.h * CELL + PAD * 2); }

  private cell(e: PointerEvent): Pos | null {
    const r = this.last?.room;
    if (!r) return null;
    const b = this.canvas.getBoundingClientRect();
    const x = Math.floor((((e.clientX - b.left) / b.width) * this.canvas.width - PAD) / CELL);
    const y = Math.floor((((e.clientY - b.top) / b.height) * this.canvas.height - PAD) / CELL);
    return x >= 0 && y >= 0 && x < r.w && y < r.h ? { x, y } : null;
  }

  /** Dibuja la sala con sus marcas (y vuelve a dibujarla cuando cargan las miniaturas). */
  draw(room: RoomDef, marks: PlanMark[]): void {
    this.last = { room, marks };
    this.paint();
    // las miniaturas pueden tardar un fotograma en estar listas
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(() => this.paint());
  }

  private paint(): void {
    const s = this.last;
    if (!s) return;
    const { room: r, marks } = s, g = this.g;
    const W = r.w * CELL + PAD * 2, H = r.h * CELL + PAD * 2;
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.translate(PAD, PAD);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      const k = r.cells[`${x},${y}`], X = x * CELL, Y = y * CELL;
      g.fillStyle = FILL[k ?? 'floor'];
      g.fillRect(X, Y, CELL, CELL);
      if (!k || k === 'root' || k === 'puddle' || k === 'trap') { g.fillStyle = (x + y) % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,240,220,.03)'; g.fillRect(X, Y, CELL, CELL); }
      if (k !== 'void') { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.strokeRect(X + 0.5, Y + 0.5, CELL - 1, CELL - 1); }
      const glyph = k ? GLYPH[k] : undefined;
      if (glyph) { g.font = `${Math.round(CELL * 0.42)}px serif`; g.fillText(glyph, X + CELL / 2, Y + CELL / 2); }
    }
    // enemigos desde el principio (las oleadas posteriores se marcan con R2, R3…)
    for (const e of r.enemies.filter((q) => (q.wave ?? 0) <= 1)) {
      const X = e.x * CELL, Y = e.y * CELL, def = ENEMIES[e.kind], img = thumb(e.kind);
      g.fillStyle = def?.ai === 'boss' ? 'rgba(190,40,60,.55)' : 'rgba(150,40,50,.4)';
      g.beginPath(); g.arc(X + CELL / 2, Y + CELL / 2, CELL * 0.42, 0, Math.PI * 2); g.fill();
      if (img?.complete && img.naturalWidth) { g.imageSmoothingEnabled = false; g.drawImage(img, X + 4, Y + 2, CELL - 8, CELL - 8); }
      else { g.fillStyle = '#ffe2d0'; g.font = `bold ${Math.round(CELL * 0.3)}px sans-serif`; g.fillText((def?.name ?? e.kind).slice(0, 2), X + CELL / 2, Y + CELL / 2); }
    }
    for (const m of marks) {
      const X = m.x * CELL, Y = m.y * CELL;
      g.fillStyle = m.fill; g.fillRect(X + 1, Y + 1, CELL - 2, CELL - 2);
      if (m.stroke) { g.strokeStyle = m.stroke; g.lineWidth = 3; g.strokeRect(X + 2.5, Y + 2.5, CELL - 5, CELL - 5); }
      if (m.text) {
        g.font = `bold ${Math.round(CELL * 0.28)}px sans-serif`;
        g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(m.text, X + CELL / 2, Y + CELL - 10);
        g.fillStyle = '#fff3c0'; g.fillText(m.text, X + CELL / 2, Y + CELL - 10);
      }
    }
  }
}
