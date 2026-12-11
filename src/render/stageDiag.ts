/**
 * ART.MAP.POC.02 — Modo de calibración y diagnóstico de los escenarios ilustrados.
 *
 * Se activa con `?diagnostico` en la URL o con la tecla F3 durante un combate en escenario (`?fps` muestra sólo el
 * medidor). Dibuja sobre la ilustración, sin tocar el estado del combate:
 *  - la rejilla completa de la imagen con la clave «i,j» de cada casilla (la que se escribe en `stages.ts`);
 *  - las casillas pisables (verde), las bloqueadas (rojo: bloquea movimiento; aspa si además tapa la visión;
 *    naranja si se declaró `sight: false`, que el motor juega como muro) y las que quedan fuera del pavimento;
 *  - el contorno del pavimento, la línea `maxCenterY`, los márgenes de interfaz configurados (`uiSafe`) y las cajas
 *    reales del HUD en este momento;
 *  - las siluetas de oclusión con su casilla de profundidad, los puntos de anclaje (pies) de cada unidad y las
 *    posiciones iniciales de héroes y enemigos;
 *  - un medidor de FPS y tiempo de fotograma (medio, percentil 95 y coste del dibujo en JavaScript).
 * Sólo lee datos: el escenario y el motor no cambian por activarlo.
 */
import { baseTransform, canvasK } from './resolution';
import type { CombatState } from '../core/state';
import type { StageArt } from './stageArt';

export const stageDiag = { on: false, meter: false };

let started = false;
/** Lee la URL y escucha F3 (una sola vez). */
export function initStageDiag(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  const q = new URLSearchParams(location.search);
  stageDiag.on = q.has('diagnostico');
  stageDiag.meter = stageDiag.on || q.has('fps');
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'F3') return;
    e.preventDefault();
    stageDiag.on = !stageDiag.on;
    stageDiag.meter = stageDiag.on || q.has('fps');
    if (!stageDiag.meter) meter.hide();
  });
}

/** Nombre del adaptador gráfico (para saber si el navegador dibuja con la GPU o por software). */
function rendererName(): string {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return 'sin WebGL';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch { return 'desconocido'; }
}

/** Medidor de FPS: intervalos entre fotogramas y coste del dibujo, publicado dos veces por segundo en un panel DOM. */
class FrameMeter {
  private el: HTMLDivElement | null = null;
  private last = 0;
  private gaps: number[] = [];
  private costs: number[] = [];
  private shownAt = 0;
  private gpu = '';
  /** último resumen publicado (también lo leen las pruebas de rendimiento) */
  summary = { fps: 0, avg: 0, p95: 0, max: 0, draw: 0 };

  frame(now: number, drawMs: number, canvas: HTMLCanvasElement): void {
    if (this.last) this.gaps.push(now - this.last);
    this.last = now;
    this.costs.push(drawMs);
    if (now - this.shownAt < 500 || this.gaps.length < 5) return;
    const gaps = [...this.gaps].sort((a, b) => a - b), avg = gaps.reduce((s, x) => s + x, 0) / gaps.length;
    const draw = this.costs.reduce((s, x) => s + x, 0) / this.costs.length;
    this.summary = { fps: 1000 / avg, avg, p95: gaps[Math.floor(gaps.length * 0.95)] ?? avg, max: gaps.at(-1) ?? avg, draw };
    this.gaps = []; this.costs = []; this.shownAt = now;
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.className = 'stage-meter';
      this.el.setAttribute('aria-hidden', 'true');
      document.body.append(this.el);
      this.gpu = rendererName();
    }
    const r = canvas.getBoundingClientRect(), f = (x: number) => x.toFixed(1).replace('.', ',');
    this.el.hidden = false;
    this.el.textContent = `${Math.round(this.summary.fps)} FPS · fotograma ${f(avg)} ms (p95 ${f(this.summary.p95)}, máx ${f(this.summary.max)})`
      + ` · dibujo ${f(draw)} ms\nlienzo ${canvas.width}×${canvas.height} → ${Math.round(r.width)}×${Math.round(r.height)} en ${innerWidth}×${innerHeight}`
      + ` · ${this.gpu}${stageDiag.on ? '\nF3: ocultar el diagnóstico' : ''}`;
  }
  hide(): void { if (this.el) this.el.hidden = true; this.last = 0; this.gaps = []; this.costs = []; }
}
export const meter = new FrameMeter();

const KEY = (i: number, j: number): string => `${i},${j}`;

/**
 * Capa de calibración, en píxeles del lienzo (= de la imagen). `rigAnchor` da el punto de los pies de una unidad
 * (el mismo que usa el dibujo de las figuras), así se comprueba que coincide con el centro de su casilla.
 */
export function drawStageDiagnostics(g: CanvasRenderingContext2D, art: StageArt, c: CombatState, canvas: HTMLCanvasElement,
  rigAnchor: (x: number, y: number) => { px: number; py: number }): void {
  const { def, geo } = art;
  const [ax, ay] = def.grid.origin, [ux, uy] = def.grid.u, [vx, vy] = def.grid.v;
  const P = (i: number, j: number): [number, number] => [ax + i * ux + j * vx, ay + i * uy + j * vy];
  const diamond = (i: number, j: number): void => {
    const pts = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
    g.beginPath(); pts.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  };
  const iMin = geo.iMin, jMin = geo.jMin, iMax = iMin + geo.w - 1, jMax = jMin + geo.h - 1;
  const blocked = new Map<string, { sight: boolean; id: string }>();
  for (const b of def.blocks) if (b.movement) for (const k of b.cells) blocked.set(k, { sight: b.sight, id: b.id });
  g.save(); baseTransform(g); g.lineJoin = 'round';
  // 1) casillas: pisables, bloqueadas y fuera del pavimento
  for (let i = iMin - 2; i <= iMax + 2; i++) for (let j = jMin - 2; j <= jMax + 2; j++) {
    const k = KEY(i, j), walk = geo.walk.has(KEY(i - iMin, j - jMin)), b = blocked.get(k);
    diamond(i, j);
    if (b) { g.fillStyle = b.sight ? 'rgba(230,50,50,.38)' : 'rgba(240,150,40,.38)'; g.fill(); }
    else if (walk) { g.fillStyle = 'rgba(60,220,120,.16)'; g.fill(); }
    g.strokeStyle = walk || b ? 'rgba(120,255,240,.85)' : 'rgba(120,255,240,.25)'; g.lineWidth = 1; g.stroke();
    if (b?.sight) {
      const [x0, y0] = P(i + 0.3, j + 0.3), [x1, y1] = P(i + 0.7, j + 0.7), [x2, y2] = P(i + 0.7, j + 0.3), [x3, y3] = P(i + 0.3, j + 0.7);
      g.strokeStyle = 'rgba(255,200,200,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x2, y2); g.lineTo(x3, y3); g.stroke();
    }
    if (walk || b) {
      const [cx, cy] = P(i + 0.5, j + 0.5);
      g.font = '600 11px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(k, cx, cy - 6); g.fillStyle = '#fff6c0'; g.fillText(k, cx, cy - 6);
      g.font = '10px ui-monospace, monospace'; g.strokeText(`${i - iMin},${j - jMin}`, cx, cy + 7); g.fillStyle = '#9fd8ff'; g.fillText(`${i - iMin},${j - jMin}`, cx, cy + 7);
    }
  }
  // 2) contorno del pavimento y corte inferior
  g.setLineDash([8, 5]); g.strokeStyle = '#ffe14a'; g.lineWidth = 2;
  g.beginPath(); def.floor.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke();
  g.strokeStyle = 'rgba(255,225,74,.7)'; g.beginPath(); g.moveTo(0, def.maxCenterY); g.lineTo(def.size[0], def.maxCenterY); g.stroke();
  g.setLineDash([]);
  // 3) siluetas de oclusión y su casilla de profundidad
  for (const o of def.occluders) {
    g.beginPath(); o.poly.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = 'rgba(80,160,255,.14)'; g.fill(); g.strokeStyle = '#5aa8ff'; g.lineWidth = 2; g.stroke();
    const [lx, ly] = o.poly[0]!;
    g.font = '600 12px ui-monospace, monospace'; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.lineWidth = 3; g.strokeStyle = '#000';
    const label = `${o.id} · ${o.anchor ?? 'primer plano'}`;
    g.strokeText(label, lx, ly - 2); g.fillStyle = '#bcdcff'; g.fillText(label, lx, ly - 2);
    if (o.anchor) { const [i, j] = o.anchor.split(',').map(Number) as [number, number]; diamond(i, j); g.strokeStyle = '#5aa8ff'; g.lineWidth = 3; g.stroke(); }
  }
  // 4) posiciones iniciales
  const start = (k: string, col: string, txt: string): void => {
    const [i, j] = k.split(',').map(Number) as [number, number];
    diamond(i, j); g.strokeStyle = col; g.lineWidth = 3; g.setLineDash([6, 4]); g.stroke(); g.setLineDash([]);
    const [cx, cy] = P(i + 0.5, j + 0.5);
    g.font = '700 12px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#000';
    g.strokeText(txt, cx, cy + 19); g.fillStyle = col; g.fillText(txt, cx, cy + 19);
  };
  def.heroes.forEach((k, n) => start(k, '#5ab0ff', `H${n + 1}`));
  def.enemies.forEach((e) => start(e.at, '#ff6a6a', e.kind));
  // 5) anclajes: pies de cada unidad viva (deben caer en el centro de su rombo)
  for (const u of c.units) {
    if (u.hp <= 0) continue;
    const a = rigAnchor(u.pos.x, u.pos.y), [cx, cy] = P(u.pos.x + iMin + 0.5, u.pos.y + jMin + 0.5);
    g.fillStyle = '#ff3df2'; g.beginPath(); g.arc(a.px, a.py, 4, 0, 6.3); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - 7, cy); g.lineTo(cx + 7, cy); g.moveTo(cx, cy - 7); g.lineTo(cx, cy + 7); g.stroke();
  }
  // 6) márgenes de interfaz: los configurados (a la escala de esta ventana) y las cajas reales del HUD ahora mismo
  const r = canvas.getBoundingClientRect(), kx = canvas.width / canvasK() / r.width, ky = canvas.height / canvasK() / r.height;
  const toCanvas = (x: number, y: number): [number, number] => [(x - r.left) * kx, (y - r.top) * ky];
  const s = innerHeight / def.reference[1], m = def.uiSafe;
  const [lx0, ty0] = toCanvas(m.left * s, m.top * s), [rx1, by1] = toCanvas(innerWidth - m.right * s, innerHeight - m.bottom * s);
  g.strokeStyle = '#ff9a3d'; g.lineWidth = 2; g.setLineDash([10, 6]); g.strokeRect(lx0, ty0, rx1 - lx0, by1 - ty0); g.setLineDash([]);
  g.strokeStyle = 'rgba(255,80,220,.85)'; g.lineWidth = 1.5;
  for (const el of document.querySelectorAll<HTMLElement>('.h8-plaque, .h8-labwrap, .h8-relics, #init, .h8-notices, .h8-tr, #enemy-intent, .h8-pop, .h8-hero, .h8-spellframe, .h8-aim, .h8-aux, .h8-class, .h8-end, #clogwin, #uinspect')) {
    const b = el.getBoundingClientRect();
    if (!b.width || !b.height || getComputedStyle(el).visibility === 'hidden') continue;
    const [x0, y0] = toCanvas(b.left, b.top), [x1, y1] = toCanvas(b.right, b.bottom);
    g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  }
  // leyenda
  const legend = ['verde: pisable · rojo: bloquea movimiento y visión · naranja: bloquea movimiento (sight: false, el motor lo juega como muro)',
    'amarillo: pavimento y corte maxCenterY · azul: siluetas de oclusión · rosa: pies (anclaje) · naranja discontinuo: uiSafe · magenta: HUD real',
    'arriba «i,j» = clave de la imagen (stages.ts) · abajo = casilla del motor'];
  g.font = '12px ui-monospace, monospace'; g.textAlign = 'left'; g.textBaseline = 'top';
  const lw = Math.max(...legend.map((t) => g.measureText(t).width)) + 16, [lgx, lgy] = toCanvas(m.left * s + 8, m.top * s + 76);
  g.fillStyle = 'rgba(5,3,7,.78)'; g.fillRect(lgx, lgy, lw, legend.length * 16 + 10);
  g.fillStyle = '#e9dcc3'; legend.forEach((t, n) => g.fillText(t, lgx + 8, lgy + 6 + n * 16));
  g.restore();
}
