/**
 * ART.MAP.POC.01 — Escenarios ilustrados a pantalla completa (prototipo, sin publicar).
 *
 * Un escenario es una ilustración completa prerenderizada (no un tablero de losetas) sobre la que se juega un combate
 * real del motor. La imagen no lleva información funcional: todo lo jugable se describe aquí, por escenario:
 *  - calibración de la cuadrícula lógica (proyección afín de casilla a píxel de la imagen) y su inversa;
 *  - suelo transitable (polígono de la imagen) y su corte inferior para no esconder casillas bajo el HUD;
 *  - obstáculos (bloquean movimiento; `sight` indica si también la línea de visión) y elementos decorativos;
 *  - posiciones iniciales de héroes y enemigos;
 *  - capas de oclusión recortadas de la propia imagen (polígonos), con su casilla de profundidad o «siempre delante»;
 *  - luces y ambiente.
 * El motor no sabe nada de esto: recibe una sala normal (RoomDef) con muros, vacíos e inicios.
 * Añadir una sala nueva = añadir otra entrada a STAGES con su imagen, sin tocar el renderizador.
 */
import type { CellKind, RoomDef } from './salas';

/** Punto en píxeles de la imagen original. */
export type ImgPt = readonly [number, number];
/** Casilla de la rejilla de la imagen («i,j»): i crece hacia abajo a la derecha y j hacia abajo a la izquierda. */
export type GridKey = `${number},${number}`;

export interface StageBlock {
  /** nombre legible (informe, depuración) */
  id: string;
  cells: GridKey[];
  /** impide pisar la casilla. false = elemento decorativo que se pisa (no genera nada en el motor). */
  movement: boolean;
  /**
   * debería tapar la línea de visión. El motor sólo tiene obstáculos completos (muro: bloquea las dos cosas), así que
   * `movement: true, sight: false` se registra pero se juega como muro hasta que exista un obstáculo bajo (no se añaden reglas).
   */
  sight: boolean;
}

export interface StageOccluder {
  id: string;
  /** silueta en píxeles de la imagen: se recorta de la ilustración original, sin retocarla */
  poly: readonly ImgPt[];
  /** casilla de profundidad (la más adelantada de su base); null = primer plano, siempre delante de las unidades */
  anchor: GridKey | null;
}

export interface StageLight {
  at: ImgPt;
  /** radio en píxeles de la imagen */
  r: number;
  /** intensidad base (0–1) del resplandor aditivo */
  a: number;
  /** color «r,g,b» */
  rgb: string;
}

export interface StageDef {
  id: string;
  name: string;
  /** ruta bajo public/ */
  image: string;
  /** tamaño de la imagen original */
  size: readonly [number, number];
  /** resolución de referencia de la pantalla */
  reference: readonly [number, number];
  /**
   * Escala de las figuras de pie (personajes, efectos anclados a ellos, barras) respecto a la casilla: la ilustración
   * dibuja la arquitectura más grande que el tablero clásico (una puerta mide unos 200 px y una casilla 130).
   */
  figureScale: number;
  /** vértice superior de la casilla (0,0) de la rejilla de la imagen y vectores de una casilla en x (i) y en y (j) */
  grid: { origin: ImgPt; u: ImgPt; v: ImgPt };
  /** contorno del pavimento visible */
  floor: readonly ImgPt[];
  /** las casillas cuyo centro queda por debajo de esta altura quedan fuera (bajo el HUD inferior, también a 1280 × 720) */
  maxCenterY: number;
  /** casillas del pavimento que no se pisan por otro motivo (bordes, escalones…) */
  exclude: GridKey[];
  /**
   * márgenes que ocupa la interfaz, en píxeles de la resolución de referencia (barra superior, HUD inferior, carriles
   * laterales). Sólo los dibuja el modo de diagnóstico; el límite que decide qué se pisa es `maxCenterY`.
   */
  uiSafe: { top: number; right: number; bottom: number; left: number };
  blocks: StageBlock[];
  /** decoración que se pisa (huesos, velas, sangre): sólo informativo */
  decor: string[];
  heroes: GridKey[];
  enemies: Array<{ kind: string; at: GridKey }>;
  occluders: StageOccluder[];
  lights: StageLight[];
  /** efectos ambientales: motas que suben de las llamas cálidas y banda de niebla baja (0 = sin niebla) */
  ambience: { motes: boolean; fog: number };
}

/** Osario: la primera sala ilustrada (Catacumbas). Calibración en píxeles de la imagen de 1672 × 941. */
const OSARIO: StageDef = {
  id: 'osario',
  name: 'Osario',
  image: 'stages/osario/osario.png',
  size: [1672, 941],
  reference: [1920, 1080],
  figureScale: 1.45,
  // POC.02: rejilla ajustada por correlación con las juntas reales del pavimento (tools/arte/ajustar-rejilla.py):
  // rombos de 127 × 60,4 px (2,1:1), dos losas por casilla. Cada borde de casilla cae sobre una junta.
  grid: { origin: [808, 517.6], u: [63.5, 30.2], v: [-63.5, 30.2] },
  floor: [[205, 480], [420, 392], [560, 348], [700, 300], [870, 250], [985, 252], [1060, 282], [1250, 348], [1440, 432], [1440, 688],
    [1140, 790], [985, 858], [985, 941], [760, 941], [760, 866], [450, 700], [300, 680], [262, 650], [262, 560]],
  maxCenterY: 788,
  exclude: [], // ART.MAP.POC.04: con el recurso de clase compacto ya no hace falta excluir casillas bajo el HUD
  uiSafe: { top: 60, right: 0, bottom: 175, left: 0 }, // = UI_SAFE
  blocks: [
    // El plinto de la columna ocupa dos casillas de la nueva rejilla (su centro cae sobre una junta).
    { id: 'columna central', cells: ['-1,-2', '-1,-1'], movement: true, sight: true },
    { id: 'brasero', cells: ['0,0'], movement: true, sight: true },
    { id: 'arca junto al sarcófago', cells: ['0,-2'], movement: true, sight: true },
    // Es bajo: idealmente no taparía la visión, pero el motor sólo tiene obstáculos completos (no se añaden reglas).
    { id: 'sarcófago', cells: ['-1,-4', '0,-4', '1,-4', '-1,-3', '0,-3', '1,-3', '2,-3'], movement: true, sight: false },
  ],
  decor: ['calaveras y velas al pie del sarcófago', 'charcos de sangre', 'esqueletos en el suelo', 'círculo rúnico', 'musgo'],
  heroes: ['-4,2', '-2,3', '-3,3', '-3,1', '-1,3', '-5,3'],
  enemies: [{ kind: 'esqueleto', at: '2,-6' }, { kind: 'acolito', at: '0,-6' }, { kind: 'necrofago', at: '3,-2' }],
  occluders: [
    { id: 'columna', anchor: '-1,-1', poly: [[855, 231], [918, 255], [918, 292], [911, 300], [911, 446], [903, 482], [870, 512], [850, 520], [806, 500], [800, 456], [806, 442], [806, 292], [798, 285], [798, 257]] },
    { id: 'brasero', anchor: '0,0', poly: [[778, 350], [792, 350], [802, 374], [819, 389], [819, 432], [804, 446], [804, 528], [812, 540], [770, 540], [778, 528], [778, 446], [752, 432], [752, 391], [768, 376]] },
    { id: 'sarcófago', anchor: '2,-3', poly: [[923, 381], [997, 353], [1150, 427], [1158, 432], [1158, 512], [1150, 529], [1083, 555], [998, 523], [992, 470], [923, 446]] },
    { id: 'arca', anchor: '0,-2', poly: [[894, 452], [937, 435], [996, 448], [996, 531], [943, 550], [894, 529]] },
    { id: 'pilar en primer plano', anchor: null, poly: [[1437, 472], [1452, 446], [1470, 428], [1500, 410], [1672, 404], [1672, 941], [1450, 941], [1450, 760], [1446, 500]] },
    { id: 'pedestal de las velas', anchor: null, poly: [[180, 556], [192, 527], [205, 552], [212, 574], [232, 574], [233, 598], [259, 610], [259, 941], [118, 941], [118, 600], [165, 595]] },
  ],
  lights: [
    { at: [785, 395], r: 170, a: 0.2, rgb: '255,140,60' },
    { at: [352, 205], r: 150, a: 0.16, rgb: '255,150,70' },
    { at: [618, 140], r: 140, a: 0.15, rgb: '255,150,70' },
    { at: [440, 312], r: 110, a: 0.14, rgb: '255,170,90' },
    { at: [1048, 535], r: 110, a: 0.15, rgb: '255,170,90' },
    { at: [205, 580], r: 120, a: 0.16, rgb: '255,170,90' },
    { at: [1275, 705], r: 120, a: 0.15, rgb: '255,170,90' },
    { at: [1410, 810], r: 120, a: 0.15, rgb: '255,170,90' },
    { at: [1405, 300], r: 110, a: 0.13, rgb: '255,170,90' },
    { at: [1150, 230], r: 160, a: 0.08, rgb: '110,160,255' },
  ],
  ambience: { motes: true, fog: 0.1 },
};


/** Márgenes de la interfaz actual (px de 1920 × 1080): barra superior, carril de iniciativa, intención enemiga y HUD inferior. */
const UI_SAFE = { top: 60, right: 0, bottom: 175, left: 0 } as const;
/**
 * ART.MAP.POC.03 — escala de figura coherente entre salas: la misma por casilla. El Osario fija la referencia
 * (1,45 con casillas de 127 px de ancho); en el resto, figureScale = 1,45 × ancho de casilla / 127.
 */
const figFor = (u: ImgPt): number => Math.round(((1.45 * u[0] * 2) / 127) * 100) / 100;
/**
 * ART.UI.09: con el HUD por componentes, la franja inferior ocupa el 16 % de la pantalla; los centros de casilla llegan
 * hasta el 83,8 % de la altura (y = 643 en las ilustraciones de 1376 × 768). Las casillas que quedan bajo un componente
 * (recurso de clase, intención enemiga…) a 1920 × 1080 o 1280 × 720 se quitan una a una en `exclude` de cada sala.
 */
const MAX_Y_768 = 643;

const CAPILLA_GRID = { origin: [816.5, 545.1] as ImgPt, u: [53.5, 23.8] as ImgPt, v: [-53.5, 23.8] as ImgPt };
/** La Capilla Profanada: suelo abierto y casi sin obstáculos en el centro (movilidad y combate a distancia). */
const CAPILLA: StageDef = {
  id: 'capilla',
  name: 'La Capilla Profanada',
  image: 'stages/capilla/capilla.jpg',
  size: [1376, 768],
  reference: [1920, 1080],
  figureScale: figFor(CAPILLA_GRID.u),
  grid: CAPILLA_GRID,
  // el altar y su escalinata quedan fuera (no hay desniveles); la valla baja y las ruinas delanteras cierran el suelo
  floor: [[240, 415], [345, 395], [600, 335], [650, 290], [700, 255], [770, 225], [880, 225], [960, 235], [1050, 280], [1110, 320],
    [1110, 520], [1000, 560], [940, 575], [935, 640], [640, 640], [620, 590], [470, 560], [240, 440]],
  maxCenterY: MAX_Y_768,
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'brasero', cells: ['-8,2'], movement: true, sight: true },
    { id: 'muro bajo derruido', cells: ['-2,-6', '-1,-6', '-1,-5'], movement: true, sight: false },
    { id: 'lápida', cells: ['-7,-6'], movement: true, sight: false },
  ],
  decor: ['círculo rúnico', 'velas al pie de la escalinata', 'calaveras', 'charco de sangre', 'musgo'],
  heroes: ['-1,0', '0,-1', '-2,1', '1,-2', '-2,-1', '-1,-2'],
  enemies: [{ kind: 'arquero', at: '-5,-5' }, { kind: 'acolito', at: '-6,-4' }, { kind: 'espectro', at: '-4,-6' }],
  occluders: [
    { id: 'brasero', anchor: '-8,2', poly: [[255, 342], [295, 342], [302, 372], [290, 394], [286, 440], [262, 440], [262, 394], [250, 372]] },
    { id: 'lápida', anchor: '-7,-6', poly: [[746, 252], [772, 244], [780, 300], [746, 304]] },
    { id: 'muro bajo derruido', anchor: '-1,-5', poly: [[985, 352], [1010, 338], [1050, 344], [1102, 378], [1112, 440], [1060, 452], [988, 428]] },
    { id: 'ruinas delanteras izquierdas', anchor: null, poly: [[0, 560], [130, 540], [250, 545], [330, 576], [460, 566], [560, 600], [625, 626], [625, 768], [0, 768]] },
    { id: 'muro de las velas', anchor: null, poly: [[935, 582], [1000, 556], [1095, 548], [1145, 566], [1150, 768], [930, 768]] },
  ],
  lights: [
    { at: [275, 355], r: 120, a: 0.2, rgb: '255,140,60' }, { at: [632, 212], r: 120, a: 0.2, rgb: '255,140,60' },
    { at: [290, 165], r: 100, a: 0.15, rgb: '255,150,70' }, { at: [508, 113], r: 100, a: 0.15, rgb: '255,150,70' },
    { at: [450, 200], r: 110, a: 0.16, rgb: '255,170,90' }, { at: [545, 275], r: 90, a: 0.15, rgb: '255,170,90' },
    { at: [380, 360], r: 100, a: 0.15, rgb: '255,170,90' }, { at: [165, 470], r: 80, a: 0.14, rgb: '255,170,90' },
    { at: [1045, 585], r: 90, a: 0.15, rgb: '255,170,90' }, { at: [1175, 650], r: 90, a: 0.14, rgb: '255,170,90' },
    { at: [1160, 250], r: 80, a: 0.13, rgb: '255,170,90' }, { at: [940, 110], r: 140, a: 0.08, rgb: '110,160,255' },
  ],
  ambience: { motes: true, fog: 0.08 },
};

const CRIPTA_GRID = { origin: [823.1, 489.5] as ImgPt, u: [57.5, 26.2] as ImgPt, v: [-57.5, 26.2] as ImgPt };
/** La Cripta Inundada: el agua no se pisa (sin mecánicas de agua ni desniveles); sala pequeña de escaramuza. */
const CRIPTA: StageDef = {
  id: 'cripta',
  name: 'La Cripta Inundada',
  image: 'stages/cripta/cripta.jpg',
  size: [1376, 768],
  reference: [1920, 1080],
  figureScale: figFor(CRIPTA_GRID.u),
  grid: CRIPTA_GRID,
  // el pavimento seco: el agua, el pedestal de la columna rota, la escalinata del agua y la del altar quedan fuera
  floor: [[375, 420], [460, 365], [530, 338], [710, 345], [760, 300], [870, 255], [880, 300], [860, 350], [1000, 410], [1115, 430],
    [1180, 440], [1180, 560], [1115, 610], [820, 650], [600, 660], [530, 590], [390, 505]],
  maxCenterY: MAX_Y_768,
  exclude: [], // ART.MAP.POC.04: con el recurso de clase compacto ya no hace falta excluir casillas bajo el HUD
  uiSafe: { ...UI_SAFE },
  blocks: [{ id: 'pilar derecho', cells: ['2,-4'], movement: true, sight: true }],
  decor: ['círculo rúnico', 'huesos', 'musgo', 'velas de la escalinata'],
  heroes: ['0,1', '1,0', '-1,2', '2,-1', '-1,0', '0,-1'],
  enemies: [{ kind: 'esqueleto', at: '-3,-3' }, { kind: 'momia', at: '-1,-3' }, { kind: 'limo', at: '-5,-1' }],
  occluders: [
    { id: 'pilar derecho', anchor: '2,-4', poly: [[1120, 350], [1155, 338], [1192, 352], [1192, 505], [1155, 520], [1120, 505]] },
    { id: 'arco delantero', anchor: null, poly: [[820, 562], [858, 522], [930, 502], [990, 515], [1030, 556], [1036, 768], [820, 768]] },
    { id: 'arco delantero izquierdo', anchor: null, poly: [[130, 562], [200, 530], [300, 535], [380, 580], [386, 768], [130, 768]] },
  ],
  lights: [
    { at: [895, 222], r: 120, a: 0.2, rgb: '255,140,60' }, { at: [1110, 322], r: 120, a: 0.2, rgb: '255,140,60' },
    { at: [925, 300], r: 90, a: 0.15, rgb: '255,170,90' }, { at: [1060, 385], r: 90, a: 0.15, rgb: '255,170,90' },
    { at: [805, 100], r: 70, a: 0.12, rgb: '255,170,90' }, { at: [1160, 250], r: 80, a: 0.13, rgb: '255,170,90' },
    { at: [960, 110], r: 170, a: 0.1, rgb: '110,160,255' }, { at: [220, 330], r: 170, a: 0.06, rgb: '80,200,190' },
  ],
  ambience: { motes: true, fog: 0.16 },
};

const MAZMORRAS_GRID = { origin: [646, 516.9] as ImgPt, u: [57.5, 25.5] as ImgPt, v: [-57.5, 25.5] as ImgPt };
/** Las Mazmorras del Olvido: pilar central y potro de tortura parten la sala en rutas alternativas. */
const MAZMORRAS: StageDef = {
  id: 'mazmorras',
  name: 'Las Mazmorras del Olvido',
  image: 'stages/mazmorras/mazmorras.jpg',
  size: [1376, 768],
  reference: [1920, 1080],
  figureScale: figFor(MAZMORRAS_GRID.u),
  grid: MAZMORRAS_GRID,
  floor: [[200, 430], [270, 350], [440, 265], [600, 215], [850, 215], [1000, 262], [1100, 320], [1250, 400], [1180, 470], [1180, 640],
    [640, 640], [600, 560], [330, 560], [220, 555]],
  maxCenterY: MAX_Y_768,
  exclude: ['6,-3'], // ART.MAP.POC.04: a 1920 × 1080 queda bajo el recurso de clase a su altura máxima, sobre el «Fin de turno»
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'pilar central', cells: ['-3,0', '-4,-1'], movement: true, sight: true },
    // armazón abierto: idealmente no taparía la visión (el motor sólo tiene obstáculos completos)
    { id: 'potro de tortura', cells: ['0,-4', '1,-4', '0,-5', '1,-5'], movement: true, sight: false },
    { id: 'barricada de tablones', cells: ['-5,-6'], movement: true, sight: true },
  ],
  decor: ['cadenas y grilletes', 'huesos', 'sangre', 'cascotes alrededor del pilar'],
  heroes: ['-1,1', '0,0', '-2,2', '1,-1', '-1,0', '0,-1'],
  enemies: [{ kind: 'esqueleto', at: '-5,-5' }, { kind: 'necrofago', at: '-6,-4' }, { kind: 'gargola', at: '-4,-6' }],
  occluders: [
    { id: 'pilar central', anchor: '-3,0', poly: [[434, 334], [470, 316], [518, 324], [522, 446], [540, 470], [532, 500], [480, 508], [424, 488], [428, 450]] },
    { id: 'potro de tortura', anchor: '1,-4', poly: [[818, 340], [880, 318], [1002, 322], [1012, 500], [990, 532], [900, 538], [828, 508]] },
    { id: 'barricada de tablones', anchor: '-5,-6', poly: [[658, 200], [700, 192], [772, 214], [772, 292], [700, 302], [658, 286]] },
    { id: 'brasero', anchor: '5,-4', poly: [[1118, 498], [1162, 498], [1168, 530], [1152, 560], [1158, 612], [1124, 612], [1130, 560], [1114, 530]] },
    { id: 'ruinas delanteras', anchor: null, poly: [[0, 640], [130, 562], [250, 546], [380, 560], [560, 560], [622, 600], [626, 768], [0, 768]] },
  ],
  lights: [
    { at: [290, 165], r: 110, a: 0.17, rgb: '255,150,70' }, { at: [507, 110], r: 110, a: 0.17, rgb: '255,150,70' },
    { at: [158, 490], r: 120, a: 0.18, rgb: '255,140,60' }, { at: [1140, 520], r: 120, a: 0.18, rgb: '255,140,60' },
    { at: [950, 100], r: 190, a: 0.09, rgb: '110,160,255' },
  ],
  ambience: { motes: true, fog: 0.1 },
};

const SANTUARIO_GRID = { origin: [659.7, 512] as ImgPt, u: [56.5, 25.4] as ImgPt, v: [-56.5, 25.4] as ImgPt };
/** El Santuario Abisal (jefe): explanada amplia; el círculo rúnico es decorativo; el trono y su escalinata, fuera. */
const SANTUARIO: StageDef = {
  id: 'santuario',
  name: 'El Santuario Abisal',
  image: 'stages/santuario/santuario.jpg',
  size: [1376, 768],
  reference: [1920, 1080],
  figureScale: figFor(SANTUARIO_GRID.u),
  grid: SANTUARIO_GRID,
  floor: [[180, 470], [260, 445], [400, 445], [430, 430], [600, 355], [640, 330], [700, 300], [800, 290], [880, 290], [960, 345],
    [1100, 360], [1160, 400], [1210, 440], [1210, 640], [180, 640]],
  maxCenterY: MAX_Y_768,
  exclude: ['6,-3'], // ART.MAP.POC.04: a 1920 × 1080 queda bajo el recurso de clase a su altura máxima, sobre el «Fin de turno»
  uiSafe: { ...UI_SAFE },
  blocks: [{ id: 'brasero derecho', cells: ['3,-6'], movement: true, sight: true }],
  decor: ['círculo rúnico (decorativo)', 'cadenas y huesos', 'velas del trono'],
  heroes: ['-1,1', '-2,2', '-2,1', '-1,0', '0,0', '-3,2'],
  enemies: [{ kind: 'esqueleto', at: '-4,-2' }, { kind: 'prior', at: '-3,-3' }, { kind: 'arquero', at: '-2,-4' }],
  occluders: [
    { id: 'brasero izquierdo', anchor: '-5,1', poly: [[314, 360], [356, 360], [362, 395], [346, 410], [350, 466], [320, 466], [324, 410], [310, 395]] },
    { id: 'brasero derecho', anchor: '3,-6', poly: [[1170, 376], [1210, 376], [1216, 405], [1200, 420], [1205, 492], [1175, 492], [1180, 420], [1166, 405]] },
    { id: 'pilar roto', anchor: null, poly: [[1200, 492], [1240, 478], [1286, 492], [1290, 646], [1200, 650]] },
  ],
  lights: [
    { at: [337, 370], r: 120, a: 0.2, rgb: '255,140,60' }, { at: [660, 230], r: 120, a: 0.2, rgb: '255,140,60' },
    { at: [850, 212], r: 120, a: 0.2, rgb: '255,140,60' }, { at: [1190, 390], r: 120, a: 0.2, rgb: '255,140,60' },
    { at: [560, 330], r: 100, a: 0.15, rgb: '255,170,90' }, { at: [400, 430], r: 80, a: 0.14, rgb: '255,170,90' },
    { at: [800, 145], r: 90, a: 0.14, rgb: '255,170,90' }, { at: [1320, 400], r: 80, a: 0.13, rgb: '255,170,90' },
    { at: [1080, 200], r: 220, a: 0.1, rgb: '190,80,210' }, { at: [700, 505], r: 170, a: 0.08, rgb: '255,60,90' },
  ],
  ambience: { motes: true, fog: 0.08 },
};

export const STAGES: Record<string, StageDef> = { osario: OSARIO, capilla: CAPILLA, cripta: CRIPTA, mazmorras: MAZMORRAS, santuario: SANTUARIO };
export const stageOf = (id: string | undefined): StageDef | undefined => (id ? STAGES[id] : undefined);

const parse = (k: GridKey): [number, number] => k.split(',').map(Number) as [number, number];

function inside(poly: readonly ImgPt[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Geometría ya resuelta de un escenario: rejilla del motor (x = i − iMin, y = j − jMin) y proyección en píxeles de la imagen. */
export interface StageGeometry {
  def: StageDef;
  w: number;
  h: number;
  iMin: number;
  jMin: number;
  /** píxel de la imagen del vértice superior de la casilla (0,0) del motor */
  ox: number;
  oy: number;
  ux: number;
  uy: number;
  vx: number;
  vy: number;
  /** casillas pisables (claves del motor) */
  walk: Set<string>;
}

const GEOMETRY = new Map<string, StageGeometry>();

/** Casilla de la imagen cuyo centro está en el pavimento y por encima del corte del HUD. */
function floorCells(def: StageDef): Array<[number, number]> {
  const { origin: [ax, ay], u: [ux, uy], v: [vx, vy] } = def.grid, out: Array<[number, number]> = [];
  for (let i = -40; i <= 40; i++) for (let j = -40; j <= 40; j++) {
    const cx = ax + (i + 0.5) * ux + (j + 0.5) * vx, cy = ay + (i + 0.5) * uy + (j + 0.5) * vy;
    if (cy <= def.maxCenterY && inside(def.floor, cx, cy) && !def.exclude.includes(`${i},${j}`)) out.push([i, j]);
  }
  return out;
}

export function stageGeometry(def: StageDef): StageGeometry {
  const cached = GEOMETRY.get(def.id);
  if (cached) return cached;
  const cells = floorCells(def);
  const iMin = Math.min(...cells.map((c) => c[0])), jMin = Math.min(...cells.map((c) => c[1]));
  const iMax = Math.max(...cells.map((c) => c[0])), jMax = Math.max(...cells.map((c) => c[1]));
  const { origin: [ax, ay], u: [ux, uy], v: [vx, vy] } = def.grid;
  const g: StageGeometry = {
    def, w: iMax - iMin + 1, h: jMax - jMin + 1, iMin, jMin,
    ox: ax + iMin * ux + jMin * vx, oy: ay + iMin * uy + jMin * vy, ux, uy, vx, vy,
    walk: new Set(cells.map(([i, j]) => `${i - iMin},${j - jMin}`)),
  };
  GEOMETRY.set(def.id, g);
  return g;
}

/** Casilla de la imagen → casilla del motor. */
export function engineCell(g: StageGeometry, k: GridKey): { x: number; y: number } {
  const [i, j] = parse(k);
  return { x: i - g.iMin, y: j - g.jMin };
}

/**
 * Sala del motor equivalente al escenario: fuera del pavimento = vacío; obstáculos = muro (bloquea movimiento y visión).
 * Sin publicar ni probabilidad: sólo la usa el prototipo.
 */
export function stageRoom(def: StageDef): RoomDef {
  const g = stageGeometry(def), cells: Record<string, CellKind> = {};
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (!g.walk.has(`${x},${y}`)) cells[`${x},${y}`] = 'void';
  for (const b of def.blocks) if (b.movement) for (const k of b.cells) { const p = engineCell(g, k); cells[`${p.x},${p.y}`] = 'wall'; }
  return {
    id: `stage:${def.id}`, name: def.name, zone: 0, kind: 'combat', w: g.w, h: g.h, cells,
    starts: def.heroes.map((k) => engineCell(g, k)),
    enemies: def.enemies.map((e) => ({ kind: e.kind, ...engineCell(g, e.at) })),
    goal: { kind: 'kill' }, published: false, chance: 0, t: 0,
  };
}
