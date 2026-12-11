/**
 * ART.MAP.POC.01 — Dibujo de los escenarios ilustrados: la imagen de fondo, las capas de oclusión recortadas de la propia
 * ilustración (sin retocarla) y un ambiente ligero (resplandor de las llamas, motas de polvo y niebla).
 * El lienzo del combate tiene el tamaño de la imagen original: fondo, unidades, cuadrícula y efectos escalan juntos con el CSS.
 */
import { baseTransform } from './resolution';
import { engineCell, stageGeometry, type StageDef, type StageGeometry } from '../game/stages';

/**
 * Interruptores de diagnóstico (ART.MAP.POC.02): permiten medir el coste de cada parte del escenario desde la consola
 * (`(await import('/src/render/stageArt.ts')).stageFx.fog = false`). No se guardan ni afectan al combate.
 */
export const stageFx = { backdrop: true, layers: true, glow: true, motes: true, fog: true };

/** Capa de oclusión preparada: recorte de la ilustración con su caja y su casilla de profundidad (null = primer plano). */
export interface StageLayer {
  id: string;
  canvas: HTMLCanvasElement | null;
  /** caja [x0, y0, x1, y1] en píxeles de la imagen (= del lienzo) */
  box: readonly [number, number, number, number];
  cell: { x: number; y: number } | null;
  /** el punto (x, y) cae dentro de la silueta */
  covers: (x: number, y: number) => boolean;
}

export interface StageArt {
  def: StageDef;
  geo: StageGeometry;
  img: HTMLImageElement | null;
  layers: StageLayer[];
  ready: () => boolean;
}

function insidePoly(poly: readonly (readonly [number, number])[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const CACHE = new Map<string, StageArt>();
/**
 * ART.MAP.07.7 — como mucho los escenarios de una zona y el que está en juego: con veinte ilustraciones de ≈4 MB
 * decodificadas, cargarlas todas no hace falta. `preloadStages` prepara los de la zona (sin bloquear: la imagen se carga
 * de fondo) y libera de la caché los demás; un tablero que siga usando uno liberado conserva su referencia.
 */
export function preloadStages(defs: readonly StageDef[]): void {
  const keep = new Set(defs.map((d) => d.id));
  for (const id of [...CACHE.keys()]) if (!keep.has(id)) CACHE.delete(id);
  for (const d of defs) stageArt(d);
}

/** Escenario listo para dibujar (la imagen se carga una vez; las capas se recortan cuando ha cargado). */
export function stageArt(def: StageDef): StageArt {
  const hit = CACHE.get(def.id);
  if (hit) return hit;
  const geo = stageGeometry(def);
  const img = typeof Image === 'undefined' ? null : new Image();
  const layers: StageLayer[] = def.occluders.map((o) => {
    const xs = o.poly.map((p) => p[0]), ys = o.poly.map((p) => p[1]);
    const box = [Math.floor(Math.min(...xs)), Math.floor(Math.min(...ys)), Math.ceil(Math.max(...xs)), Math.ceil(Math.max(...ys))] as const;
    return { id: o.id, canvas: null, box, cell: o.anchor ? engineCell(geo, o.anchor) : null, covers: (x: number, y: number) => insidePoly(o.poly, x, y) };
  });
  const art: StageArt = { def, geo, img, layers, ready: () => !!img && img.complete && img.naturalWidth > 0 };
  if (img) {
    img.onload = () => {
      // recorte exacto de cada silueta sobre la ilustración original (mismos píxeles: sin costuras con el fondo)
      def.occluders.forEach((o, n) => {
        const l = layers[n]!, [x0, y0, x1, y1] = l.box, cv = document.createElement('canvas');
        cv.width = x1 - x0; cv.height = y1 - y0;
        const g = cv.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        g.beginPath(); o.poly.forEach(([x, y], i) => (i ? g.lineTo(x - x0, y - y0) : g.moveTo(x - x0, y - y0))); g.closePath(); g.clip();
        g.drawImage(img, -x0, -y0);
        l.canvas = cv;
      });
    };
    img.src = `${import.meta.env.BASE_URL}${def.image}`;
  }
  CACHE.set(def.id, art);
  return art;
}

/** Fondo: la ilustración a su tamaño original (con el temblor de los golpes; lo que asoma se rellena de negro). */
export function drawStageBackdrop(g: CanvasRenderingContext2D, art: StageArt, shake: readonly [number, number], w: number, h: number): void {
  g.save(); baseTransform(g);
  g.fillStyle = '#050307'; g.fillRect(0, 0, w, h);
  if (art.ready() && stageFx.backdrop) { g.imageSmoothingEnabled = false; g.drawImage(art.img!, Math.round(shake[0]), Math.round(shake[1])); }
  g.restore();
}

/** Una capa de oclusión, en su sitio exacto sobre el fondo. */
export function drawStageLayer(g: CanvasRenderingContext2D, l: StageLayer, shake: readonly [number, number], alpha: number): void {
  if (!l.canvas || !stageFx.layers) return;
  g.save(); baseTransform(g); g.imageSmoothingEnabled = false; g.globalAlpha = alpha;
  g.drawImage(l.canvas, l.box[0] + Math.round(shake[0]), l.box[1] + Math.round(shake[1]));
  g.restore();
}

/** Ruido determinista (las motas no dependen de Math.random: el dibujo se puede repetir). */
const hash = (n: number): number => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Resplandor de una luz, dibujado una sola vez (cada fotograma sólo cambia su opacidad: barato también sin GPU). */
const GLOWS = new Map<string, HTMLCanvasElement>();
function glow(rgb: string, r: number): HTMLCanvasElement {
  const key = `${rgb}:${r}`, hit = GLOWS.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = cv.height = r * 2;
  const g = cv.getContext('2d')!, gr = g.createRadialGradient(r, r, 2, r, r, r);
  gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.45, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
  GLOWS.set(key, cv);
  return cv;
}
/** Banda de niebla por color (ART.MAP.07: cada zona tiene su tono; las Catacumbas conservan el azul frío). */
const FOGS = new Map<string, HTMLCanvasElement>();
function fogBand(rgb: string | undefined, h: number): HTMLCanvasElement {
  const key = `${rgb ?? 'catacumbas'}:${h}`, hit = FOGS.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = 8; cv.height = Math.round(h * 0.45);
  const fg = cv.getContext('2d')!, gr = fg.createLinearGradient(0, 0, 0, cv.height);
  gr.addColorStop(0, rgb ? `rgba(${rgb},0)` : 'rgba(90,100,140,0)'); gr.addColorStop(1, rgb ? `rgba(${rgb},1)` : 'rgba(70,80,120,1)');
  fg.fillStyle = gr; fg.fillRect(0, 0, 8, cv.height);
  FOGS.set(key, cv);
  return cv;
}

/**
 * Ambiente (efectos secundarios): resplandor cálido que late en cada llama, motas que suben junto al fuego y una niebla baja
 * muy suave. Con movimiento reducido, la luz queda fija y no hay motas. Los degradados se preparan una vez.
 */
export function drawStageAmbience(g: CanvasRenderingContext2D, art: StageArt, now: number, reduced: boolean, shake: readonly [number, number]): void {
  const [sx, sy] = shake, t = reduced ? 0 : now;
  g.save(); baseTransform(g, sx, sy); g.globalCompositeOperation = 'lighter';
  if (stageFx.glow) art.def.lights.forEach((l, i) => {
    g.globalAlpha = Math.max(0, l.a * (reduced ? 1 : 0.82 + 0.12 * Math.sin(t / 110 + i * 1.7) + 0.06 * Math.sin(t / 47 + i)));
    g.drawImage(glow(l.rgb, l.r), l.at[0] - l.r, l.at[1] - l.r);
  });
  g.globalAlpha = 1;
  if (!reduced && stageFx.motes && art.def.ambience.motes) {
    // motas: suben despacio desde las llamas cálidas y se apagan
    art.def.lights.filter((l) => l.rgb.startsWith('255')).forEach((l, i) => {
      for (let k = 0; k < 5; k++) {
        const seed = i * 13 + k, life = 3200 + hash(seed) * 2400, ph = ((now + hash(seed + 1) * life) % life) / life;
        const x = l.at[0] + (hash(seed + 2) - 0.5) * l.r * 0.7 + Math.sin(now / 900 + seed) * 6, y = l.at[1] - ph * l.r * 0.9;
        g.fillStyle = `rgba(255,${170 + Math.round(hash(seed + 3) * 60)},110,${(0.55 * Math.sin(ph * Math.PI)).toFixed(3)})`;
        g.fillRect(Math.round(x), Math.round(y), 2, 2);
      }
    });
  }
  g.globalCompositeOperation = 'source-over';
  // niebla baja: una banda fría y muy tenue que se desplaza lentamente sobre el pavimento
  const [w, h] = art.def.size, fog = art.def.ambience.fog;
  if (!fog) { g.restore(); return; }
  const band = fogBand(art.def.ambience.fogRgb, h);
  const drift = reduced ? 0 : Math.sin(now / 5200) * 40;
  if (stageFx.fog) { g.globalAlpha = fog; g.drawImage(band, -60 + drift, h * 0.55, w + 120, h * 0.45); }
  g.restore();
}
