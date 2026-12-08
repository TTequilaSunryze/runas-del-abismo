import { paletteDef, recolor, type PaletteDef } from './palettes';
import { ANIM_FRAMES, MODEL_CLASSES, MODEL_SIZE, modelFrame, type Anim } from './models';
// Sprites dibujados por código. Cada letra es un color de la paleta.
// Héroes: 16×16, uno por clase. Enemigos: 12×12.
const SPR: Record<string, string[]> = {
  guerrero: [
    '......oooo......', '.....obbbbo.....', '....ommmmmmo....', '...ommmmmmmmo...', '...ommssssmmo...', '...omsesseso....',
    '...omssssso.....', '....oommoo......', '...oaammaao.....', '..oaammmmaao....', '..osammmmaso....', '..ooammmmaoo....',
    '....oaaaao......', '....oao.oao.....', '...ommo.ommo....', '...ooo..ooo.....',
  ],
  mago: [
    '.......oo.......', '......oaao......', '.....oaaaao.....', '.....oaabao.....', '...ooaaaaaaoo...', '..obbbbbbbbbbo..',
    '....osssssso....', '....osesseso....', '....owwwwwwo....', '.....owwwwo.....', '....oaawwaao....', '...oaaaaaaaao...',
    '..osaaabbaaaso..', '...oaaaaaaaao...', '...oaaaaaaaao...', '...oooooooooo...',
  ],
  clerigo: [
    '......oooo......', '.....owwwwo.....', '....owwggwwo....', '....owwwwwwo....', '....osssssso....', '....osesseso....',
    '....osssssso....', '.....oosso......', '....obbggbbo....', '...obbbggbbbo...', '..osbggggggbso..', '..oobbbggbbboo..',
    '....obbggbbo....', '....obbbbbbo....', '...oaaaooaaao...', '...oooo..oooo...',
  ],
  picaro: [
    '......oooo......', '.....oaaaao.....', '....oaaaaaao....', '....oaaaaaao....', '....oassssao....', '....oaesseao....',
    '....oakkkkao....', '.....oakkao.....', '....oabbbbao....', '...oaabbbbaao...', '..osabbbbbbaso..', '..ooabbbbbbaoo..',
    '....oabbbbao....', '....oko..oko....', '...okko..okko...', '...ooo....ooo...',
  ],
  arquero: [
    '......oooo......', '.....oaaaao.....', '....oaaaaaao....', '....oaabbaao....', '....oassssao....', '....oaesseao....',
    '....oassssao....', '.....oassao.....', '....obbaabbo....', '...obbbaabbbo...', '..osbbbaabbbso..', '..oobbbbbbbboo..',
    '....obbbbbbo....', '....oao..oao....', '...okko..okko...', '...ooo....ooo...',
  ],
  slime: ['............', '............', '....oooo....', '...oaaaao...', '..oaaaaaao..', '..oaeaaeao..', '.oaaaaaaaao.', '.oaabaaaaao.', '.oaaaaaaaao.', '..oooooooo..', '............', '............'],
  bat: ['............', 'o..........o', 'oo...oo...oo', 'oao.oaao.oao', 'oaaooaaooaao', '.oaaoeeoaao.', '..ooaaaaoo..', '....oaao....', '....oooo....', '............', '............', '............'],
  skel: ['....oooo....', '...owwwwo...', '...owwwwo...', '...oewweo...', '...owwwwo...', '....owwo....', '...owwwwo...', '..owowwowo..', '...owwwwo...', '....owwo....', '...ow..wo...', '..oo....oo..'],
  ghoul: ['....oooo....', '...oaaaao...', '..oaaaaaao..', '..oaeaaeao..', '..oaaooaao..', '...oaaaao...', '..oabbbbao..', '.oaobbbboao.', '.oa.obbo.ao.', '....obbo....', '...oa..ao...', '..ooo..ooo..'],
  hound: ['............', '............', '.........oo.', '........oaao', 'o......oaaeo', 'oo..oooaaaao', '.oaaaaaaaao.', '.oaaaaaaao..', '.oaaoooaao..', '.oao...oao..', '.oo....oo...', '............'],
  spider: ['............', '............', 'o..o....o..o', '.o..oooo..o.', '..ooaaaaoo..', 'ooaaeaaeaaoo', '..oaaaaaao..', 'ooaaaaaaaaoo', '..ooaaaaoo..', '.o..oooo..o.', 'o..........o', '............'],
  golem: ['...oooooo...', '..oaaaaaao..', '..oaeaaeao..', '..oaaaaaao..', '.oooaaaaooo.', 'oaaoabbaoaao', 'oaaoabbaoaao', 'oaaoaaaaoaao', '.ooooaaoooo.', '...oaaaao...', '..oaa..aao..', '..ooo..ooo..'],
  pillar: ['....oooo....', '...oaaaao...', '..oabbbbao..', '..oaaaaaao..', '...oabbao...', '...oaaaao...', '...oabbao...', '...oaaaao...', '...oabbao...', '..oaaaaaao..', '.oaaaaaaaao.', '.oooooooooo.'],
  ghost: ['....oooo....', '...owwwwo...', '..owwwwwwo..', '..owewwewo..', '..owwooowwo.', '..owwwwwwo..', '..owwwwwwo..', '.owwwwwwwwo.', '.owwowwowwo.', '.owo.ww.owo.', '..o..oo..o..', '............'],
  eye: ['....oooo....', '..oowwwwoo..', '.owwwwwwwwo.', 'owwwaaaawwwo', 'owwaaeeaawwo', 'owwaaeeaawwo', 'owwwaaaawwwo', '.owwwwwwwwo.', '..oowwwwoo..', '...ob..bo...', '..ob....bo..', '............'],
  mushroom: ['...oooooo...', '..oaaaaaao..', '.oabaabaabo.', 'oaaaaaaaaaao', 'oabaaaabaaao', '.oooooooooo.', '...owwwwo...', '...oweewo...', '...owwwwo...', '...owwwwo...', '..oowwwwoo..', '..oooooooo..'],
  worm: ['............', '............', '.......ooo..', '......oaeao.', '.ooo..oaaao.', 'oaaaooaaaao.', 'oabaaaabaao.', 'oaaaabaaao..', '.oaaaaaaao..', '..oooooooo..', '............', '............'],
  cult: ['....oooo....', '...oaaaao...', '..oaaaaaao..', '..oaooooao..', '..oaoeeoao..', '..oaaooaao..', '..oaaaaaao..', '.oaaaaaaaao.', '.oaabaabaao.', '.oaaaaaaaao.', '..oaaaaaao..', '..oooooooo..'],
};

const BASE: Record<string, string> = { o: '#15101f', w: '#f1ead8', s: '#f0c9a0', e: '#15101f', m: '#b9bfd0', g: '#f2c14e', k: '#2a2438' };

interface Look {
  sprite: string;
  pal: Record<string, string>;
  scale?: number;
}

/** Colores por jugador (1 a 4): a = oscuro, b = claro. */
export const PLAYER_COLORS = [
  { a: '#8a2636', b: '#d8485f' },
  { a: '#234a8c', b: '#4a93ee' },
  { a: '#22662e', b: '#55c765' },
  { a: '#8a661c', b: '#eabd3a' },
];

/** Héroes en el bando rival (némesis y duelos). */
const RIVAL_COLORS = [
  { a: '#5a1f6a', b: '#b05ad8' },
  { a: '#6a2a1a', b: '#e07a3a' },
  { a: '#1f5a5a', b: '#4ad0c0' },
];
const HERO_SPRITES = ['guerrero', 'mago', 'clerigo', 'picaro', 'arquero'];

const ENEMY_LOOK: Record<string, Look> = {
  limo: { sprite: 'slime', pal: { a: '#8fbf6a', b: '#c4e8a0', e: '#102010' } },
  murcielago: { sprite: 'bat', pal: { a: '#7a4a9a', e: '#ff4060' } },
  halcon: { sprite: 'bat', pal: { a: '#a07040', e: '#ffd24a' } },
  esqueleto: { sprite: 'skel', pal: { e: '#c02030' } },
  arquero: { sprite: 'skel', pal: { w: '#c9d6a8', e: '#30a040' } },
  // H6: el Arquero óseo (enemigo) comparte id con la clase Arquero: se dibuja con su propio aspecto
  arquero_oseo: { sprite: 'skel', pal: { w: '#c9d6a8', e: '#30a040' } },
  necrofago: { sprite: 'ghoul', pal: { a: '#7d9a78', b: '#4a3a4a', e: '#ffd24a' } },
  acolito: { sprite: 'cult', pal: { a: '#8a2a2a', b: '#f2c14e', e: '#ffb030' } },
  prior: { sprite: 'cult', pal: { a: '#4a2a7a', b: '#b9a8d8', e: '#ff3060' }, scale: 1.6 },
  caballero: { sprite: 'skel', pal: { w: '#c8c8d8', e: '#ff2040' }, scale: 1.25 },
  lobo: { sprite: 'hound', pal: { a: '#5a6a58', e: '#c8ff60' } },
  arana: { sprite: 'spider', pal: { a: '#4a3a5a', e: '#7fe05a' } },
  tejedora: { sprite: 'spider', pal: { a: '#8a8a70', e: '#ffffff' } },
  chaman: { sprite: 'cult', pal: { a: '#3f6a3a', b: '#c8ff60', e: '#c8ff60' } },
  ent: { sprite: 'golem', pal: { a: '#5a4a30', b: '#3f6a3a', e: '#c8ff60' }, scale: 1.2 },
  alfa: { sprite: 'hound', pal: { a: '#2f3a30', e: '#ff4040' }, scale: 1.4 },
  madre: { sprite: 'golem', pal: { a: '#3f5a2a', b: '#8a2a5a', e: '#ff60c0' }, scale: 1.7 },
  sabueso: { sprite: 'hound', pal: { a: '#6a3a2a', e: '#ffb030' } },
  ceniciento: { sprite: 'skel', pal: { w: '#6a6058', e: '#ff8a30' } },
  piromante: { sprite: 'cult', pal: { a: '#5a2a1a', b: '#ff8a30', e: '#ffe060' } },
  escoria: { sprite: 'golem', pal: { a: '#4a4040', b: '#ff6a20', e: '#ffb030' }, scale: 1.25 },
  verdugo: { sprite: 'skel', pal: { w: '#4a4040', e: '#ff3020' }, scale: 1.35 },
  pilar: { sprite: 'pillar', pal: { a: '#8a8478', b: '#c9c0a8' } },
  brote: { sprite: 'pillar', pal: { a: '#3f6a3a', b: '#8ae060' } },
  brasero: { sprite: 'pillar', pal: { a: '#4a4040', b: '#ff8a30' } },
  espectro: { sprite: 'ghost', pal: { w: '#9ad0e8', e: '#102040' } },
  momia: { sprite: 'ghoul', pal: { a: '#c8b890', b: '#8a7a5a', e: '#40ff80' } },
  calavera: { sprite: 'skel', pal: { w: '#ffb060', e: '#ff3020' }, scale: 0.8 },
  sepulturero: { sprite: 'cult', pal: { a: '#4a4038', b: '#a09070', e: '#ffd24a' } },
  gargola: { sprite: 'golem', pal: { a: '#6a6a78', b: '#9a9aa8', e: '#ff4060' }, scale: 0.95 },
  abominacion: { sprite: 'golem', pal: { a: '#d8d0b8', b: '#8a2a2a', e: '#ff2040' }, scale: 1.3 },
  planidera: { sprite: 'ghost', pal: { w: '#c8a8e8', e: '#401060' }, scale: 1.6 },
  hongo: { sprite: 'mushroom', pal: { a: '#a83a5a', b: '#f0d8a0', e: '#201010' } },
  pantera: { sprite: 'hound', pal: { a: '#2a2438', e: '#c77dff' } },
  zarzal: { sprite: 'golem', pal: { a: '#3a5a28', b: '#8a6a3a', e: '#ff60c0' } },
  druida: { sprite: 'cult', pal: { a: '#2a4a2a', b: '#a0d070', e: '#ffe060' } },
  reina: { sprite: 'spider', pal: { a: '#6a1a4a', e: '#ff60c0' }, scale: 1.4 },
  cazador: { sprite: 'cult', pal: { a: '#3a4a28', b: '#c8a060', e: '#ff4040' }, scale: 1.6 },
  salamandra: { sprite: 'worm', pal: { a: '#ff6a20', b: '#ffd040', e: '#201010' } },
  forjador: { sprite: 'golem', pal: { a: '#5a4038', b: '#ffb030', e: '#ff3020' } },
  tirador: { sprite: 'skel', pal: { w: '#8a7060', e: '#ffb030' } },
  ascua: { sprite: 'slime', pal: { a: '#ff6a20', b: '#ffd040', e: '#401000' } },
  inquisidor: { sprite: 'cult', pal: { a: '#6a1a10', b: '#e8b83a', e: '#ffe060' }, scale: 1.35 },
  fundidora: { sprite: 'golem', pal: { a: '#8a3010', b: '#ffd040', e: '#ffffff' }, scale: 1.7 },
  vacio: { sprite: 'ghost', pal: { w: '#5a3a8a', e: '#ff4080' } },
  ojo: { sprite: 'eye', pal: { w: '#d8c8f0', a: '#7a3fc0', e: '#000000', b: '#5a3a8a' } },
  devorador: { sprite: 'ghoul', pal: { a: '#3a2a5a', b: '#7a3fc0', e: '#ff4080' }, scale: 1.15 },
  heraldo: { sprite: 'cult', pal: { a: '#2a1a4a', b: '#c77dff', e: '#ffffff' } },
  larva: { sprite: 'worm', pal: { a: '#7a3fc0', b: '#c77dff', e: '#ffffff' } },
  guardian: { sprite: 'golem', pal: { a: '#3a3a5a', b: '#58a6ff', e: '#c77dff' }, scale: 1.2 },
  centinela: { sprite: 'golem', pal: { a: '#241c38', b: '#c77dff', e: '#ff4080' }, scale: 1.45 },
  mimico: { sprite: 'hound', pal: { a: '#5a4a8a', e: '#ffd24a' }, scale: 1.3 },
  devorarunas: { sprite: 'worm', pal: { a: '#3a1a5a', b: '#c77dff', e: '#ff4080' }, scale: 1.9 },
  eco: { sprite: 'ghost', pal: { w: '#e8e0ff', e: '#7a3fc0' }, scale: 1.8 },
  obelisco: { sprite: 'pillar', pal: { a: '#241c38', b: '#c77dff' } },
  // Q1: objetivos estructurales de los jefes
  sello: { sprite: 'pillar', pal: { a: '#5a5048', b: '#ffd24a' }, scale: 0.85 },
  eco_lamento: { sprite: 'ghost', pal: { w: '#e0c8ff', e: '#ff60c0' }, scale: 0.7 },
  raiz_madre: { sprite: 'pillar', pal: { a: '#4a3a20', b: '#ff60c0' } },
  puesto_caza: { sprite: 'pillar', pal: { a: '#5a4a30', b: '#c8a060' }, scale: 0.8 },
  brasero_pira: { sprite: 'pillar', pal: { a: '#3a2020', b: '#ffe060' } },
  valvula: { sprite: 'pillar', pal: { a: '#6a6a78', b: '#ff6a20' }, scale: 0.8 },
  fragmento: { sprite: 'pillar', pal: { a: '#3a2a6a', b: '#58a6ff' }, scale: 0.75 },
  alma_caida: { sprite: 'ghost', pal: { w: '#b0f0e0', e: '#2a1a4a' }, scale: 0.8 },
  mercenario: { sprite: 'skel', pal: { w: '#d8c8a0', e: '#58a6ff' }, scale: 1.05 },
  caballero_aliado: { sprite: 'skel', pal: { w: '#e8e8f0', e: '#58a6ff' }, scale: 1.15 },
  sacerdotisa: { sprite: 'cult', pal: { a: '#2a6a4a', b: '#f0f0d0', e: '#58ffa0' } },
  lobo_aliado: { sprite: 'hound', pal: { a: '#8a8a98', e: '#58a6ff' } },
  guardia_forja: { sprite: 'golem', pal: { a: '#6a5a48', b: '#58a6ff', e: '#ffffff' } },
  caido: { sprite: 'skel', pal: { w: '#f2c14e', e: '#ffffff' }, scale: 1.2 },
  ciervo: { sprite: 'hound', pal: { a: '#f0f0f8', e: '#58ffa0' }, scale: 1.3 },
  rey: { sprite: 'cult', pal: { a: '#3a2020', b: '#f2c14e', e: '#ff5020' }, scale: 1.7 },
};

const cache = new Map<string, HTMLCanvasElement>();

/** Paleta de sprite clásico con la variante aplicada a todos sus colores (BASE incluido). */
function skinned(pal: Record<string, string>, p: PaletteDef): Record<string, string> {
  const full = { ...BASE, ...pal };
  return Object.fromEntries(Object.entries(full).map(([k, v]) => [k, recolor(v, p)]));
}
function bake(sprite: string, pal: Record<string, string>): HTMLCanvasElement {
  const k = sprite + JSON.stringify(pal);
  let c = cache.get(k);
  if (c) return c;
  const rows = SPR[sprite]!;
  c = document.createElement('canvas');
  c.width = c.height = rows.length;
  const g = c.getContext('2d')!;
  const full = { ...BASE, ...pal };
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = full[row[x]!];
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  });
  cache.set(k, c);
  return c;
}

/** Arma de cada clase, en píxeles del sprite de 16. */
function weapon(g: CanvasRenderingContext2D, cls: string, x: number, y: number, s: number, swing: number): void {
  const r = (px: number, py: number, w: number, h: number, col: string): void => { g.fillStyle = col; g.fillRect(x + px * s, y + py * s, w * s, h * s); };
  const up = Math.round(swing * 3);
  if (cls === 'guerrero') { r(13, 3 - up, 1, 8, '#e4e8f4'); r(12, 11 - up, 3, 1, '#8a6a2a'); r(13, 12 - up, 1, 2, '#5a4520'); r(1, 8, 2, 5, '#6a7088'); r(1, 9, 2, 1, '#f2c14e'); }
  else if (cls === 'mago') { r(14, 4 - up, 1, 12, '#7a4a1a'); r(13, 2 - up, 3, 3, '#58a6ff'); r(14, 3 - up, 1, 1, '#d6ecff'); }
  else if (cls === 'clerigo') { r(14, 5 - up, 1, 10, '#7a4a1a'); r(13, 3 - up, 3, 3, '#f2c14e'); r(14, 2 - up, 1, 1, '#fff2c0'); }
  else if (cls === 'arquero') { r(14, 5, 1, 8, '#8a5a2a'); r(13, 4, 1, 1, '#8a5a2a'); r(13, 13, 1, 1, '#8a5a2a'); r(12 - up, 5, 1, 8, '#d8d0c0'); if (up) r(9, 8, 6, 1, '#e4e8f4'); }
  else { r(14, 8 - up, 1, 4, '#e4e8f4'); r(1, 8 + up, 1, 4, '#e4e8f4'); r(14, 12 - up, 1, 1, '#5a4520'); r(1, 12 + up, 1, 1, '#5a4520'); }
}

export interface DrawOpts {
  flash?: boolean;
  alpha?: number;
  /** 0..1: arma levantada al atacar */
  swing?: number;
  flip?: boolean;
  /** modelos animados (clases nuevas): animación y fotograma */
  anim?: Anim;
  frame?: number;
  /** la Sombra del Acechador */
  tint?: 'shadow';
  /** variante de color (cosmético): id de PALETTES */
  skin?: string;
}

const modelCache = new Map<string, HTMLCanvasElement>();

/** Fotograma de un modelo de 32×32 convertido en imagen (con caché). */
function bakeModel(kind: string, anim: Anim, frame: number, tint?: 'shadow', skin?: string): HTMLCanvasElement {
  const pal = tint ? undefined : paletteDef(skin);
  const k = `${kind}:${anim}:${frame}:${tint ?? ''}:${pal?.id ?? ''}`;
  let c = modelCache.get(k);
  if (c) return c;
  const grid = modelFrame(kind, anim, frame, tint);
  c = document.createElement('canvas');
  c.width = c.height = MODEL_SIZE;
  const g = c.getContext('2d')!;
  grid.forEach((row, y) => row.forEach((col, x) => { if (col) { const c = col[0] === '~' ? col.slice(1) : col; g.fillStyle = pal ? recolor(c, pal) : c; g.fillRect(x, y, 1, 1); } }));
  modelCache.set(k, c);
  return c;
}

/** Dibuja un modelo animado (a escala entera) con los pies en la base de la casilla. */
function drawModel(g: CanvasRenderingContext2D, kind: string, team: string, cx: number, baseY: number, tile: number, o: DrawOpts): void {
  const img = bakeModel(kind, o.anim ?? 'idle', o.frame ?? 0, o.tint, team === 'hero' ? o.skin : undefined);
  const s = Math.max(1, Math.round(tile / 28));
  const w = MODEL_SIZE * s;
  const x = Math.round(cx - w / 2), y = Math.round(baseY - w + s * 2);
  g.save();
  g.imageSmoothingEnabled = false;
  g.globalAlpha = o.alpha ?? 1;
  if (team === 'hero' ? o.flip : !o.flip) { g.translate(x + w, y); g.scale(-1, 1); } else g.translate(x, y);
  g.drawImage(img, 0, 0, w, w);
  if (o.flash) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(img, 0, 0, w, w); }
  g.restore();
}

/** H6: aspecto con el que se dibuja una unidad (el Arquero óseo no es el héroe Arquero). */
export const lookKind = (u: { kind: string; ai: string | null }): string => (u.kind === 'arquero' && u.ai !== null && u.ai !== 'champ' ? 'arquero_oseo' : u.kind);

/** ¿Esta clase usa modelo animado? */
export const isModel = (kind: string): boolean => MODEL_CLASSES.includes(kind);

/** MNT.01: escala propia del dibujo por código de un enemigo (élites y jefes ya nacen más grandes). */
export const lookScale = (kind: string): number => ENEMY_LOOK[kind]?.scale ?? 1;
/** Dibuja una unidad centrada en la base de una casilla de tamaño `tile`. */
export function drawUnit(g: CanvasRenderingContext2D, kind: string, team: string, colorIdx: number, cx: number, baseY: number, tile: number, o: DrawOpts = {}): void {
  if (MODEL_CLASSES.includes(kind)) { drawModel(g, kind, team, cx, baseY, tile, o); return; }
  const hero = team === 'hero';
  // un héroe puede estar en el bando rival (némesis) y un monstruo en el nuestro (invocaciones)
  const cls = HERO_SPRITES.includes(kind);
  const look: Look = cls ? { sprite: kind, pal: hero ? PLAYER_COLORS[colorIdx % 4]! : RIVAL_COLORS[colorIdx % 3]! } : ENEMY_LOOK[kind] ?? ENEMY_LOOK.esqueleto!;
  const skinPal = cls && hero ? paletteDef(o.skin) : undefined;
  const img = bake(look.sprite, skinPal ? skinned(look.pal, skinPal) : look.pal);
  const n = img.width;
  const s = Math.max(2, Math.floor((tile * (cls ? 0.98 : 0.9) * (look.scale ?? 1)) / n));
  const w = n * s;
  const x = Math.round(cx - w / 2), y = Math.round(baseY - w);
  g.save();
  g.imageSmoothingEnabled = false;
  g.globalAlpha = o.alpha ?? 1;
  // los enemigos miran a la izquierda; `flip` invierte el sentido habitual
  if (hero ? o.flip : !o.flip) { g.translate(x + w, y); g.scale(-1, 1); } else g.translate(x, y);
  g.drawImage(img, 0, 0, w, w);
  if (cls) weapon(g, kind, 0, 0, s, o.swing ?? 0);
  if (o.flash) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.6;
    g.drawImage(img, 0, 0, w, w);
  }
  g.restore();
}

const portraits = new Map<string, string>();
/** Retrato de una clase (para la selección de personaje), como imagen. */
export function classPortraitUrl(cls: string): string {
  let url = portraits.get(cls);
  if (url) return url;
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d')!;
  drawUnit(g, cls, 'hero', 0, 48, 94, 96, { anim: 'idle', frame: 0 });
  url = c.toDataURL();
  portraits.set(cls, url);
  return url;
}

/** Tira de fotogramas de una animación (para retratos animados con CSS). Devuelve url y nº de fotogramas. */
export function classStripUrl(cls: string, anim: Anim = 'idle'): { url: string; n: number } {
  const n = isModel(cls) ? ANIM_FRAMES[anim] : 1;
  const k = `s:${cls}:${anim}`;
  let url = portraits.get(k);
  if (!url) {
    const c = document.createElement('canvas');
    c.width = 96 * n; c.height = 96;
    const g = c.getContext('2d')!;
    for (let f = 0; f < n; f++) drawUnit(g, cls, 'hero', 0, 48 + f * 96, 94, 96, { anim, frame: f });
    url = c.toDataURL();
    portraits.set(k, url);
  }
  return { url, n };
}

/** Retrato pequeño de cualquier unidad (para la línea de turnos), con caché. */
export function unitPortraitUrl(kind: string, team: string, colorIdx = 0, skin?: string): string {
  const k = `u:${kind}:${team}:${colorIdx}:${skin ?? ''}`;
  let url = portraits.get(k);
  if (url) return url;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  try { drawUnit(g, kind, team, colorIdx, 32, 62, 64, { anim: 'idle', frame: 0, skin }); } catch { /* sin sprite: queda vacío */ }
  url = c.toDataURL();
  portraits.set(k, url);
  return url;
}

/** Para comprobaciones: todas las filas de cada sprite miden lo mismo que su alto. */
export function spriteErrors(): string[] {
  return Object.entries(SPR).flatMap(([k, rows]) => rows.filter((r) => r.length !== rows.length).map((r) => `${k}: "${r}" mide ${r.length}`));
}
