/**
 * ART.MAP.07 — Escenarios ilustrados de las Zonas 2, 3 y 4 (cinco por zona; el quinto de cada zona es el del jefe).
 *
 * ARCHIVO GENERADO por `tools/arte/calibrar-escenarios-art-map-07.py` (fuente única de la calibración): no se edita a
 * mano. Misma descripción que las salas de las Catacumbas (`stages.ts`): rejilla calibrada sobre las juntas del
 * pavimento, contorno pisable y agujeros (agua, lava, grietas), obstáculos, inicios, oclusores recortados de la propia
 * ilustración y luces, en píxeles de la imagen original. La figura se escala con la casilla (`figFor`), como en la
 * Zona 1. No hay mecánicas ambientales: el agua, la lava y el vacío sólo son casillas que no se pisan.
 */
import { figFor, maxCenterYFor, UI_SAFE, type StageDef } from './stageKit';

// ---------------------------------------------------------------------------------------------------------------------
// Zona 2 — El Bosque Corrompido
// ---------------------------------------------------------------------------------------------------------------------

const CLARO_GRID: StageDef['grid'] = { origin: [690, 492.5], u: [51, 25], v: [-51, 25] };
/** El Claro de las Raíces: claro empedrado entre troncos colosales y arcos góticos en ruinas; centro despejado (normal y élite). 107 casillas pisables, 107 libres. */
const CLARO: StageDef = {
  id: 'bosque_claro', zone: 1, name: 'El Claro de las Raíces', image: 'stages/bosque_claro/bosque_claro.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(CLARO_GRID.u), grid: CLARO_GRID,
  floor: [[330, 250], [600, 232], [900, 240], [1010, 290], [1060, 380], [1060, 470], [1010, 520], [960, 600], [880, 640], [500, 640], [420, 600], [300, 560], [280, 420], [290, 300]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
  ],
  decor: ['setas luminosas', 'raíces planas', 'cascotes'],
  heroes: ['-2,3', '-1,3', '-2,2', '-1,4', '-3,2', '-2,4'],
  enemies: [{ kind: 'lobo', at: '-1,-5' }, { kind: 'arana', at: '-2,-6' }, { kind: 'tejedora', at: '-2,-5' }],
  occluders: [
    { id: 'arcos góticos', anchor: null, poly: [[1036, 480], [1050, 462], [1080, 452], [1110, 462], [1140, 450], [1180, 452], [1210, 440], [1250, 445], [1290, 470], [1376, 460], [1376, 768], [1036, 768]] },
    { id: 'pilar caído', anchor: null, poly: [[458, 598], [478, 585], [500, 592], [510, 640], [515, 700], [512, 768], [470, 768], [468, 700], [460, 640]] },
    { id: 'pilar inclinado', anchor: null, poly: [[872, 622], [900, 605], [915, 620], [935, 700], [945, 768], [905, 768], [895, 700], [880, 660]] },
    { id: 'pilar roto', anchor: null, poly: [[962, 668], [985, 655], [1003, 665], [1003, 768], [962, 768]] },
  ],
  lights: [
    { at: [120, 380], r: 90, a: 0.12, rgb: '150,230,120' },
    { at: [480, 250], r: 70, a: 0.1, rgb: '150,230,120' },
    { at: [1280, 520], r: 80, a: 0.1, rgb: '150,230,120' },
    { at: [700, 80], r: 220, a: 0.07, rgb: '120,220,150' },
  ],
  ambience: { motes: false, fog: 0.08, fogRgb: '70,120,90' },
};

const HONDONADA_GRID: StageDef['grid'] = { origin: [901.2, 468.6], u: [50, 24.5], v: [-50, 24.5] };
/** La Hondonada Pútrida: tierra y losas entre charcas de savia que no se pisan; favorece la distancia y la movilidad (normal). 76 casillas pisables, 73 libres. */
const HONDONADA: StageDef = {
  id: 'bosque_hondonada', zone: 1, name: 'La Hondonada Pútrida', image: 'stages/bosque_hondonada/bosque_hondonada.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(HONDONADA_GRID.u), grid: HONDONADA_GRID,
  floor: [[200, 430], [300, 330], [420, 290], [600, 280], [850, 290], [900, 380], [1100, 430], [1130, 470], [1050, 490], [800, 520], [760, 560], [600, 610], [560, 643], [420, 643], [400, 600], [260, 580], [190, 520]],
  holes: [[[285, 330], [330, 312], [560, 318], [590, 360], [560, 395], [420, 400], [300, 390]]],
  maxCenterY: maxCenterYFor(768),
  exclude: ['-8,0', '-9,1'],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'pata izquierda del arco', cells: ['-2,-2'], movement: true, sight: true },
    { id: 'pata derecha del arco', cells: ['0,-3'], movement: true, sight: true },
    { id: 'ruinas de la izquierda', cells: ['-5,6'], movement: true, sight: true },
  ],
  decor: ['charcas de savia', 'setas luminosas', 'juncos'],
  heroes: ['-3,6', '-4,5', '-4,6', '-3,5', '-2,7', '-3,7'],
  enemies: [{ kind: 'lobo', at: '-1,-2' }, { kind: 'arana', at: '0,-1' }, { kind: 'tejedora', at: '0,-2' }],
  occluders: [
    { id: 'arco en ruinas', anchor: '0,-2', poly: [[866, 300], [880, 285], [905, 272], [930, 262], [950, 228], [975, 212], [1010, 215], [1040, 240], [1060, 280], [1080, 330], [1085, 405], [1015, 408], [1012, 330], [1005, 270], [985, 255], [968, 262], [960, 290], [960, 405], [866, 405]] },
    { id: 'columna delantera', anchor: null, poly: [[428, 578], [450, 575], [456, 590], [456, 655], [468, 665], [468, 695], [412, 695], [414, 665], [426, 655]] },
  ],
  lights: [
    { at: [130, 260], r: 110, a: 0.14, rgb: '90,230,200' },
    { at: [480, 200], r: 90, a: 0.12, rgb: '90,230,200' },
    { at: [750, 180], r: 90, a: 0.12, rgb: '90,230,200' },
    { at: [1300, 240], r: 120, a: 0.12, rgb: '210,230,120' },
    { at: [120, 640], r: 100, a: 0.12, rgb: '90,230,200' },
    { at: [1000, 560], r: 180, a: 0.06, rgb: '80,200,170' },
  ],
  ambience: { motes: false, fog: 0.14, fogRgb: '60,140,120' },
};

const TEMPLO_GRID: StageDef['grid'] = { origin: [707.6, 496.6], u: [50, 24.7], v: [-50, 24.7] };
/** El Templo Engullido: nave de un templo devorado por el bosque; el altar y su escalinata quedan fuera (normal, élite). 96 casillas pisables, 94 libres. */
const TEMPLO: StageDef = {
  id: 'bosque_templo', zone: 1, name: 'El Templo Engullido', image: 'stages/bosque_templo/bosque_templo.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(TEMPLO_GRID.u), grid: TEMPLO_GRID,
  floor: [[300, 420], [430, 330], [560, 300], [900, 300], [960, 420], [1100, 480], [1260, 560], [1270, 640], [470, 640], [400, 600], [280, 560], [250, 470]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'árbol de la columnata', cells: ['1,-4', '2,-4'], movement: true, sight: true },
  ],
  decor: ['raíces', 'losas rotas', 'estatuas cubiertas de musgo'],
  heroes: ['0,3', '-1,2', '0,2', '-1,3', '1,3', '0,4'],
  enemies: [{ kind: 'lobo', at: '-3,-4' }, { kind: 'arana', at: '-2,-3' }, { kind: 'tejedora', at: '-2,-4' }],
  occluders: [
    { id: 'árbol', anchor: '2,-4', poly: [[950, 140], [990, 130], [1010, 180], [1030, 260], [1045, 360], [1060, 420], [1065, 470], [1000, 470], [930, 465], [940, 420], [960, 360], [965, 260], [955, 190]] },
    { id: 'columna izquierda', anchor: '-4,4', poly: [[226, 462], [242, 455], [262, 462], [262, 540], [272, 548], [272, 572], [212, 572], [214, 545], [226, 538]] },
    { id: 'columna delantera', anchor: null, poly: [[431, 578], [448, 573], [461, 580], [461, 640], [472, 648], [472, 668], [416, 668], [418, 648], [430, 640]] },
  ],
  lights: [
    { at: [330, 200], r: 140, a: 0.16, rgb: '190,80,230' },
    { at: [760, 120], r: 200, a: 0.06, rgb: '120,220,150' },
    { at: [1250, 690], r: 80, a: 0.1, rgb: '200,230,120' },
  ],
  ambience: { motes: false, fog: 0.08, fogRgb: '70,120,90' },
};

const NIDO_GRID: StageDef['grid'] = { origin: [718.7, 442.4], u: [50, 25], v: [-50, 25] };
/** El Nido de la Tejedora: claro de tierra entre troncos envueltos en telarañas (normal, élite). 93 casillas pisables, 89 libres. */
const NIDO: StageDef = {
  id: 'bosque_nido', zone: 1, name: 'El Nido de la Tejedora', image: 'stages/bosque_nido/bosque_nido.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(NIDO_GRID.u), grid: NIDO_GRID,
  floor: [[300, 400], [420, 320], [560, 300], [820, 300], [950, 360], [1010, 420], [1120, 480], [1200, 540], [1200, 640], [560, 640], [450, 600], [330, 560], [280, 480]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'tronco caído con telarañas', cells: ['-2,4', '-2,5'], movement: true, sight: false },
    { id: 'tronco caído', cells: ['3,1', '3,2'], movement: true, sight: false },
  ],
  decor: ['telarañas', 'capullos', 'huesos'],
  heroes: ['1,5', '0,4', '1,4', '0,5', '0,3', '-1,4'],
  enemies: [{ kind: 'lobo', at: '0,-3' }, { kind: 'arana', at: '-1,-4' }, { kind: 'tejedora', at: '-1,-3' }],
  occluders: [
    { id: 'tronco delantero', anchor: null, poly: [[300, 560], [330, 540], [365, 560], [375, 640], [380, 768], [290, 768], [292, 640]] },
    { id: 'tocón con telarañas', anchor: '6,-3', poly: [[1143, 395], [1158, 378], [1172, 372], [1182, 380], [1182, 505], [1140, 505]] },
  ],
  lights: [
    { at: [760, 120], r: 220, a: 0.06, rgb: '130,210,160' },
    { at: [120, 690], r: 70, a: 0.1, rgb: '200,230,120' },
    { at: [1260, 690], r: 70, a: 0.1, rgb: '200,230,120' },
  ],
  ambience: { motes: false, fog: 0.1, fogRgb: '80,120,100' },
};

const CORAZON_BOSQUE_GRID: StageDef['grid'] = { origin: [709.2, 532.1], u: [50, 24], v: [-50, 24] };
/** El Corazón del Bosque: explanada en abanico ante el árbol-madre (jefe y élite); el árbol y sus raíces quedan fuera. 139 casillas pisables, 139 libres. */
const CORAZON_BOSQUE: StageDef = {
  id: 'bosque_corazon', zone: 1, name: 'El Corazón del Bosque', image: 'stages/bosque_corazon/bosque_corazon.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(CORAZON_BOSQUE_GRID.u), grid: CORAZON_BOSQUE_GRID,
  floor: [[130, 420], [250, 350], [420, 330], [560, 335], [850, 335], [1050, 330], [1150, 380], [1250, 450], [1260, 640], [120, 640], [100, 500]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
  ],
  decor: ['círculo rúnico', 'cristales violeta', 'setas'],
  heroes: ['1,1', '0,1', '1,2', '0,0', '1,0', '-1,0'],
  enemies: [{ kind: 'lobo', at: '-4,-4' }, { kind: 'arana', at: '-4,-3' }, { kind: 'tejedora', at: '-3,-3' }],
  occluders: [
    { id: 'menhir izquierdo', anchor: '-8,1', poly: [[234, 220], [248, 200], [262, 203], [276, 220], [280, 330], [290, 345], [236, 350], [232, 330]] },
    { id: 'menhir derecho', anchor: '-1,-8', poly: [[1036, 200], [1052, 182], [1066, 190], [1078, 215], [1080, 320], [1090, 330], [1032, 335], [1030, 310]] },
    { id: 'cristales', anchor: '3,-7', poly: [[1243, 400], [1268, 393], [1284, 354], [1298, 360], [1305, 410], [1300, 455], [1245, 455]] },
  ],
  lights: [
    { at: [690, 140], r: 200, a: 0.22, rgb: '190,80,240' },
    { at: [80, 400], r: 90, a: 0.14, rgb: '180,90,240' },
    { at: [1280, 410], r: 90, a: 0.14, rgb: '180,90,240' },
    { at: [300, 290], r: 80, a: 0.1, rgb: '180,90,240' },
    { at: [1000, 290], r: 80, a: 0.1, rgb: '180,90,240' },
    { at: [120, 450], r: 70, a: 0.1, rgb: '150,230,120' },
  ],
  ambience: { motes: false, fog: 0.08, fogRgb: '90,70,130' },
};

// ---------------------------------------------------------------------------------------------------------------------
// Zona 3 — Las Ruinas de Ceniza
// ---------------------------------------------------------------------------------------------------------------------

const PLAZA_GRID: StageDef['grid'] = { origin: [694.6, 580.2], u: [53, 25.7], v: [-53, 25.7] };
/** La Plaza Calcinada: gran plaza enlosada entre escalinatas y braseros (normal, élite). 136 casillas pisables, 131 libres. */
const PLAZA: StageDef = {
  id: 'ceniza_plaza', zone: 2, name: 'La Plaza Calcinada', image: 'stages/ceniza_plaza/ceniza_plaza.jpg',
  size: [1344, 756], reference: [1920, 1080], figureScale: figFor(PLAZA_GRID.u), grid: PLAZA_GRID,
  floor: [[150, 400], [300, 330], [480, 300], [620, 290], [850, 300], [1000, 350], [1100, 360], [1160, 400], [1200, 500], [1344, 560], [1344, 640], [0, 640], [0, 560], [110, 470]],
  maxCenterY: maxCenterYFor(756),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'muro bajo derruido', cells: ['-6,-6', '-6,-5'], movement: true, sight: false },
    { id: 'brasero sobre pedestal', cells: ['-3,-7'], movement: true, sight: true },
    { id: 'columna rota', cells: ['-5,0'], movement: true, sight: true },
    { id: 'cristal', cells: ['0,-5'], movement: true, sight: true },
  ],
  decor: ['ceniza', 'grietas', 'cascotes'],
  heroes: ['-2,3', '-3,2', '-2,2', '-3,3', '-3,1', '-4,2'],
  enemies: [{ kind: 'sabueso', at: '-2,-7' }, { kind: 'ceniciento', at: '-1,-6' }, { kind: 'piromante', at: '-1,-7' }],
  occluders: [
    { id: 'columna rota', anchor: '-5,0', poly: [[396, 395], [410, 388], [428, 394], [430, 440], [440, 455], [442, 478], [390, 478], [388, 455], [396, 440]] },
    { id: 'brasero sobre pedestal', anchor: '-3,-7', poly: [[862, 320], [895, 282], [935, 300], [945, 335], [945, 358], [905, 372], [862, 355]] },
    { id: 'cristal', anchor: '0,-5', poly: [[934, 440], [950, 428], [960, 425], [972, 450], [975, 475], [935, 478]] },
  ],
  lights: [
    { at: [275, 335], r: 110, a: 0.2, rgb: '255,140,60' },
    { at: [493, 240], r: 110, a: 0.2, rgb: '255,140,60' },
    { at: [897, 300], r: 120, a: 0.2, rgb: '255,140,60' },
    { at: [925, 210], r: 100, a: 0.18, rgb: '255,140,60' },
    { at: [1147, 300], r: 100, a: 0.18, rgb: '255,140,60' },
    { at: [775, 80], r: 120, a: 0.12, rgb: '190,90,255' },
    { at: [950, 455], r: 80, a: 0.12, rgb: '190,90,255' },
    { at: [30, 410], r: 90, a: 0.1, rgb: '255,90,40' },
  ],
  ambience: { motes: true, fog: 0.06, fogRgb: '120,80,70' },
};

const FORJA_GRID: StageDef['grid'] = { origin: [433, 685.5], u: [60.5, 30.2], v: [-60.5, 30.2] };
/** La Forja de los Condenados: nave industrial con calderas, rejillas y bancos de trabajo (normal, élite). 99 casillas pisables, 91 libres. */
const FORJA: StageDef = {
  id: 'ceniza_forja', zone: 2, name: 'La Forja de los Condenados', image: 'stages/ceniza_forja/ceniza_forja.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(FORJA_GRID.u), grid: FORJA_GRID,
  floor: [[200, 470], [300, 380], [500, 330], [520, 240], [800, 220], [950, 260], [1050, 330], [1250, 470], [1376, 520], [1376, 640], [150, 640], [180, 520]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'máquina de vapor', cells: ['-4,-4', '-3,-5', '-3,-4', '-3,-3'], movement: true, sight: true },
    { id: 'cajas y barriles', cells: ['-3,-9'], movement: true, sight: true },
    { id: 'yunque y banco', cells: ['0,-8'], movement: true, sight: true },
    { id: 'torre de la grúa', cells: ['1,-4'], movement: true, sight: true },
    { id: 'tablones y cajas', cells: ['3,-8'], movement: true, sight: true },
  ],
  decor: ['rejillas', 'lingotes', 'herramientas'],
  heroes: ['-3,-1', '-2,-1', '-3,-2', '-4,-2', '-3,0', '-4,-1'],
  enemies: [{ kind: 'sabueso', at: '-1,-10' }, { kind: 'ceniciento', at: '-1,-11' }, { kind: 'piromante', at: '0,-10' }],
  occluders: [
    { id: 'torre de la grúa', anchor: '1,-4', poly: [[697, 488], [715, 470], [722, 462], [730, 470], [748, 488], [748, 560], [760, 565], [762, 617], [688, 617], [688, 565], [697, 560]] },
    { id: 'máquina de vapor', anchor: '-3,-3', poly: [[390, 470], [395, 450], [440, 440], [470, 400], [500, 405], [510, 425], [560, 430], [575, 470], [575, 500], [520, 528], [470, 535], [420, 525], [392, 500]] },
  ],
  lights: [
    { at: [400, 250], r: 170, a: 0.24, rgb: '255,130,50' },
    { at: [90, 320], r: 140, a: 0.18, rgb: '255,110,40' },
    { at: [130, 480], r: 100, a: 0.15, rgb: '255,110,40' },
    { at: [60, 470], r: 60, a: 0.12, rgb: '190,90,255' },
    { at: [1310, 465], r: 60, a: 0.12, rgb: '190,90,255' },
  ],
  ambience: { motes: true, fog: 0.05, fogRgb: '120,80,70' },
};

const CATEDRAL_GRID: StageDef['grid'] = { origin: [960, 548.3], u: [56.5, 27.7], v: [-56.5, 27.7] };
/** La Catedral de Ceniza: nave con bancos volcados y sarcófagos; el presbiterio elevado queda fuera (normal, élite). 81 casillas pisables, 74 libres. */
const CATEDRAL: StageDef = {
  id: 'ceniza_catedral', zone: 2, name: 'La Catedral de Ceniza', image: 'stages/ceniza_catedral/ceniza_catedral.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(CATEDRAL_GRID.u), grid: CATEDRAL_GRID,
  floor: [[0, 600], [60, 575], [150, 560], [300, 480], [450, 360], [600, 300], [750, 330], [850, 400], [1000, 460], [1150, 520], [1250, 560], [1300, 640], [0, 640]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'bancos', cells: ['-6,2', '-5,2'], movement: true, sight: false },
    { id: 'sarcófago', cells: ['-6,4', '-5,4'], movement: true, sight: false },
    { id: 'estatua', cells: ['-8,1'], movement: true, sight: true },
    { id: 'banco del pasillo', cells: ['-2,2'], movement: true, sight: false },
    { id: 'sarcófago delantero', cells: ['-2,4'], movement: true, sight: false },
  ],
  decor: ['mosaicos rúnicos', 'velas', 'cristales violeta'],
  heroes: ['-5,6', '-6,5', '-6,6', '-5,7', '-5,5', '-4,6'],
  enemies: [{ kind: 'sabueso', at: '-4,-1' }, { kind: 'ceniciento', at: '-5,-2' }, { kind: 'piromante', at: '-4,-2' }],
  occluders: [
    { id: 'estatua', anchor: '-7,1', poly: [[462, 320], [470, 303], [482, 302], [488, 320], [488, 375], [500, 385], [502, 418], [450, 418], [450, 385], [460, 375]] },
    { id: 'columna de la nave', anchor: '-7,7', poly: [[100, 300], [140, 300], [145, 560], [160, 575], [95, 575], [100, 560]] },
  ],
  lights: [
    { at: [1110, 100], r: 220, a: 0.12, rgb: '200,160,255' },
    { at: [300, 500], r: 90, a: 0.14, rgb: '255,190,110' },
    { at: [130, 580], r: 80, a: 0.14, rgb: '255,190,110' },
    { at: [620, 320], r: 80, a: 0.12, rgb: '255,190,110' },
    { at: [1150, 500], r: 90, a: 0.14, rgb: '255,190,110' },
    { at: [830, 310], r: 80, a: 0.12, rgb: '255,190,110' },
    { at: [930, 220], r: 100, a: 0.1, rgb: '170,80,240' },
  ],
  ambience: { motes: false, fog: 0.07, fogRgb: '90,70,120' },
};

const FALLA_GRID: StageDef['grid'] = { origin: [567.5, 387], u: [54.5, 27.8], v: [-54.5, 27.8] };
/** La Falla Ardiente: meseta de roca y losas rodeada de grietas de lava que no se pisan (normal). 87 casillas pisables, 80 libres. */
const FALLA: StageDef = {
  id: 'ceniza_falla', zone: 2, name: 'La Falla Ardiente', image: 'stages/ceniza_falla/ceniza_falla.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(FALLA_GRID.u), grid: FALLA_GRID,
  floor: [[330, 330], [450, 280], [700, 270], [950, 270], [1060, 320], [1100, 420], [1100, 560], [1000, 620], [800, 640], [500, 640], [380, 600], [320, 500]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'ruinas centrales', cells: ['4,-2', '4,-1', '4,0', '5,-2', '5,-1', '5,0'], movement: true, sight: true },
    { id: 'pilar roto', cells: ['4,-5'], movement: true, sight: true },
  ],
  decor: ['losas quebradas', 'cristales violeta', 'ceniza'],
  heroes: ['2,4', '1,3', '1,4', '2,3', '0,3', '3,4'],
  enemies: [{ kind: 'sabueso', at: '1,-5' }, { kind: 'ceniciento', at: '2,-4' }, { kind: 'piromante', at: '2,-5' }],
  occluders: [
    { id: 'columnas en ruinas', anchor: '5,-2', poly: [[858, 420], [870, 416], [880, 422], [880, 440], [895, 442], [915, 440], [930, 442], [940, 438], [950, 445], [952, 505], [930, 512], [880, 498], [858, 478]] },
    { id: 'arco delantero', anchor: null, poly: [[547, 605], [570, 600], [600, 612], [645, 640], [645, 735], [547, 735]] },
  ],
  lights: [
    { at: [400, 210], r: 140, a: 0.18, rgb: '255,110,40' },
    { at: [920, 80], r: 150, a: 0.18, rgb: '255,110,40' },
    { at: [90, 370], r: 140, a: 0.18, rgb: '255,110,40' },
    { at: [1250, 400], r: 140, a: 0.18, rgb: '255,110,40' },
    { at: [600, 740], r: 120, a: 0.14, rgb: '255,110,40' },
    { at: [840, 230], r: 60, a: 0.12, rgb: '190,90,255' },
    { at: [240, 120], r: 60, a: 0.12, rgb: '190,90,255' },
  ],
  ambience: { motes: true, fog: 0.05, fogRgb: '140,70,50' },
};

const TRONO_GRID: StageDef['grid'] = { origin: [578.8, 572.4], u: [47.25, 23.175], v: [-47.25, 23.175] };
/** El Trono Calcinado: salón del trono (jefe y élite); el estrado y su escalinata quedan fuera del pavimento. 103 casillas pisables, 94 libres. */
const TRONO: StageDef = {
  id: 'ceniza_trono', zone: 2, name: 'El Trono Calcinado', image: 'stages/ceniza_trono/ceniza_trono.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(TRONO_GRID.u), grid: TRONO_GRID,
  floor: [[250, 480], [420, 400], [560, 300], [780, 300], [800, 350], [950, 420], [1100, 470], [1180, 500], [1180, 560], [1050, 600], [950, 640], [150, 640], [140, 560]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'escombros', cells: ['-5,-2', '-5,-1'], movement: true, sight: true },
    { id: 'columna caída', cells: ['4,-5', '4,-4', '4,-3', '5,-5'], movement: true, sight: true },
    { id: 'brasero', cells: ['-6,-5'], movement: true, sight: true },
    { id: 'verja rota', cells: ['-5,3', '-5,4'], movement: true, sight: false },
  ],
  decor: ['alfombra quemada', 'estandartes', 'cristales violeta'],
  heroes: ['-1,2', '-2,1', '-1,1', '-2,2', '-2,0', '-3,0'],
  enemies: [{ kind: 'sabueso', at: '-2,-7' }, { kind: 'ceniciento', at: '-2,-6' }, { kind: 'piromante', at: '-1,-6' }],
  occluders: [
    { id: 'pilar derecho', anchor: '5,-7', poly: [[1168, 440], [1185, 430], [1215, 432], [1222, 450], [1222, 530], [1236, 540], [1236, 595], [1162, 595], [1160, 540], [1170, 530]] },
    { id: 'columna rota delantera', anchor: null, poly: [[850, 585], [870, 572], [900, 578], [905, 700], [848, 700]] },
    { id: 'pilar delantero', anchor: null, poly: [[1015, 525], [1035, 512], [1060, 515], [1072, 535], [1072, 610], [1085, 620], [1085, 680], [1005, 680], [1005, 620], [1015, 610]] },
  ],
  lights: [
    { at: [660, 250], r: 110, a: 0.2, rgb: '255,140,60' },
    { at: [515, 320], r: 100, a: 0.2, rgb: '255,140,60' },
    { at: [80, 520], r: 100, a: 0.18, rgb: '255,140,60' },
    { at: [1095, 560], r: 90, a: 0.18, rgb: '255,140,60' },
    { at: [300, 120], r: 220, a: 0.06, rgb: '170,200,255' },
    { at: [1060, 240], r: 90, a: 0.14, rgb: '190,90,255' },
    { at: [1240, 380], r: 80, a: 0.12, rgb: '190,90,255' },
  ],
  ambience: { motes: true, fog: 0.05, fogRgb: '120,80,70' },
};

// ---------------------------------------------------------------------------------------------------------------------
// Zona 4 — El Abismo
// ---------------------------------------------------------------------------------------------------------------------

const UMBRAL_GRID: StageDef['grid'] = { origin: [590.3, 625.9], u: [51, 25], v: [-51, 25] };
/** El Umbral del Abismo: plataforma de obsidiana ante el portal; la escalinata del portal queda fuera (normal, élite). 132 casillas pisables, 124 libres. */
const UMBRAL: StageDef = {
  id: 'abismo_umbral', zone: 3, name: 'El Umbral del Abismo', image: 'stages/abismo_umbral/abismo_umbral.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(UMBRAL_GRID.u), grid: UMBRAL_GRID,
  floor: [[130, 400], [300, 300], [480, 220], [640, 250], [760, 330], [850, 380], [1000, 380], [1150, 420], [1250, 480], [1250, 560], [1100, 620], [1000, 640], [200, 640], [100, 560], [60, 470]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'muro derruido', cells: ['-7,-2', '-7,-1', '-7,0'], movement: true, sight: true },
    { id: 'pilares rotos', cells: ['-6,-6', '-6,-5', '-5,-6'], movement: true, sight: true },
    { id: 'pedestal', cells: ['1,-5'], movement: true, sight: true },
    { id: 'cráter', cells: ['-3,-2'], movement: true, sight: true },
  ],
  decor: ['raíces de sombra', 'runas sueltas', 'cascotes'],
  heroes: ['-4,1', '-3,2', '-4,2', '-3,1', '-5,1', '-5,0'],
  enemies: [{ kind: 'vacio', at: '0,-8' }, { kind: 'ojo', at: '-1,-9' }, { kind: 'larva', at: '1,-7' }],
  occluders: [
    { id: 'pedestal', anchor: '2,-5', poly: [[890, 470], [905, 452], [925, 450], [940, 460], [940, 500], [952, 510], [952, 570], [915, 580], [878, 570], [878, 505], [890, 500]] },
    { id: 'pilares rotos', anchor: '-5,-5', poly: [[522, 320], [540, 312], [560, 262], [575, 258], [590, 270], [610, 282], [615, 300], [630, 312], [645, 305], [658, 320], [660, 380], [522, 385]] },
  ],
  lights: [
    { at: [960, 180], r: 240, a: 0.2, rgb: '110,150,255' },
    { at: [1130, 80], r: 140, a: 0.12, rgb: '190,90,255' },
    { at: [230, 310], r: 50, a: 0.12, rgb: '110,200,255' },
    { at: [470, 690], r: 50, a: 0.12, rgb: '110,200,255' },
  ],
  ambience: { motes: false, fog: 0.06, fogRgb: '70,90,160' },
};

const ENTRANAS_GRID: StageDef['grid'] = { origin: [789.9, 585.7], u: [57.5, 29.3], v: [-57.5, 29.3] };
/** Las Entrañas del Vacío: losas agrietadas bajo la singularidad; las grietas al vacío no se pisan (normal). 145 casillas pisables, 138 libres. */
const ENTRANAS: StageDef = {
  id: 'abismo_entranas', zone: 3, name: 'Las Entrañas del Vacío', image: 'stages/abismo_entranas/abismo_entranas.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(ENTRANAS_GRID.u), grid: ENTRANAS_GRID,
  floor: [[60, 330], [200, 240], [500, 210], [1000, 210], [1250, 260], [1376, 300], [1376, 400], [1250, 420], [1250, 640], [150, 640], [150, 560], [60, 500]],
  holes: [[[70, 520], [180, 520], [180, 640], [70, 640]]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'excrecencia del vacío', cells: ['-7,1', '-7,2', '-6,0', '-6,1'], movement: true, sight: true },
    { id: 'fragmentos flotantes', cells: ['-2,-3'], movement: true, sight: true },
    { id: 'brote de sombra', cells: ['-3,-7', '-2,-8'], movement: true, sight: true },
  ],
  decor: ['grietas violeta', 'fragmentos de obsidiana'],
  heroes: ['-3,3', '-4,2', '-3,2', '-4,3', '-4,1', '-5,2'],
  enemies: [{ kind: 'vacio', at: '-4,-6' }, { kind: 'ojo', at: '-5,-7' }, { kind: 'larva', at: '-5,-6' }],
  occluders: [
    { id: 'excrecencia del vacío', anchor: '-6,2', poly: [[275, 365], [300, 380], [320, 330], [330, 290], [355, 272], [395, 275], [410, 300], [395, 340], [400, 360], [430, 370], [455, 380], [470, 420], [455, 470], [400, 498], [320, 498], [270, 470], [262, 420]] },
    { id: 'fragmentos flotantes', anchor: '-1,-3', poly: [[810, 380], [840, 345], [880, 340], [925, 355], [950, 400], [950, 470], [880, 482], [810, 470]] },
  ],
  lights: [
    { at: [690, 80], r: 240, a: 0.12, rgb: '200,90,255' },
    { at: [890, 400], r: 110, a: 0.14, rgb: '150,140,255' },
    { at: [130, 570], r: 100, a: 0.12, rgb: '110,120,255' },
    { at: [1300, 470], r: 100, a: 0.12, rgb: '110,120,255' },
  ],
  ambience: { motes: false, fog: 0.05, fogRgb: '110,70,160' },
};

const DISTORSION_GRID: StageDef['grid'] = { origin: [858.5, 513], u: [48.75, 24.375], v: [-48.75, 24.375] };
/** El Santuario de la Distorsión: explanada rúnica ante la pirámide escalonada, que queda fuera del pavimento (normal, élite). 132 casillas pisables, 127 libres. */
const DISTORSION: StageDef = {
  id: 'abismo_santuario', zone: 3, name: 'El Santuario de la Distorsión', image: 'stages/abismo_santuario/abismo_santuario.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(DISTORSION_GRID.u), grid: DISTORSION_GRID,
  floor: [[40, 520], [250, 420], [450, 330], [500, 400], [700, 420], [830, 360], [950, 330], [1150, 420], [1376, 520], [1376, 640], [40, 640]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'obelisco', cells: ['-7,4', '-6,4'], movement: true, sight: true },
    { id: 'obelisco caído', cells: ['-7,5'], movement: true, sight: true },
    { id: 'cristales', cells: ['2,-3', '3,-3'], movement: true, sight: false },
  ],
  decor: ['inscripciones rúnicas', 'cristales de obsidiana'],
  heroes: ['-3,5', '-3,6', '-2,6', '-4,5', '-4,4', '-2,5'],
  enemies: [{ kind: 'vacio', at: '-1,-4' }, { kind: 'ojo', at: '0,-3' }, { kind: 'larva', at: '-1,-3' }],
  occluders: [
    { id: 'obelisco', anchor: '-6,4', poly: [[322, 240], [345, 195], [368, 235], [380, 420], [398, 440], [398, 478], [300, 478], [305, 440], [325, 420]] },
    { id: 'obelisco caído', anchor: '-7,5', poly: [[228, 400], [250, 392], [285, 440], [300, 495], [262, 500], [232, 450]] },
  ],
  lights: [
    { at: [640, 120], r: 220, a: 0.14, rgb: '190,90,255' },
    { at: [720, 300], r: 120, a: 0.12, rgb: '150,120,255' },
    { at: [420, 600], r: 120, a: 0.1, rgb: '110,150,255' },
    { at: [1110, 520], r: 80, a: 0.12, rgb: '190,90,255' },
  ],
  ambience: { motes: false, fog: 0.05, fogRgb: '90,70,170' },
};

const PRISION_GRID: StageDef['grid'] = { origin: [602.5, 623.5], u: [63.5, 31.4], v: [-63.5, 31.4] };
/** La Prisión de los Olvidados: plataforma con pilares rúnicos y cadenas; el borde derrumbado no se pisa (normal, élite). 91 casillas pisables, 85 libres. */
const PRISION: StageDef = {
  id: 'abismo_prision', zone: 3, name: 'La Prisión de los Olvidados', image: 'stages/abismo_prision/abismo_prision.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: figFor(PRISION_GRID.u), grid: PRISION_GRID,
  floor: [[30, 400], [230, 300], [470, 220], [600, 230], [800, 300], [1000, 380], [1150, 450], [1300, 500], [1300, 540], [1000, 560], [850, 600], [750, 640], [0, 640], [0, 450]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
    { id: 'pilar rúnico', cells: ['-6,0', '-5,-1'], movement: true, sight: true },
    { id: 'pilar rúnico del fondo', cells: ['-5,-4', '-5,-3', '-4,-4'], movement: true, sight: true },
    { id: 'ancla encadenada', cells: ['0,-4'], movement: true, sight: false },
  ],
  decor: ['cadenas', 'losas rotas'],
  heroes: ['-2,1', '-3,0', '-3,1', '-2,0', '-4,0', '-4,-1'],
  enemies: [{ kind: 'vacio', at: '-2,-7' }, { kind: 'ojo', at: '-1,-6' }, { kind: 'larva', at: '-2,-6' }],
  occluders: [
    { id: 'pilar rúnico', anchor: '-5,0', poly: [[222, 95], [250, 78], [300, 78], [338, 95], [338, 400], [348, 420], [348, 488], [212, 488], [212, 420], [222, 400]] },
    { id: 'pilar rúnico del fondo', anchor: '-6,-5', poly: [[505, 0], [615, 0], [615, 230], [625, 240], [625, 300], [480, 300], [480, 240], [505, 230]] },
  ],
  lights: [
    { at: [930, 120], r: 200, a: 0.16, rgb: '255,60,90' },
    { at: [280, 250], r: 120, a: 0.14, rgb: '200,90,255' },
    { at: [560, 140], r: 120, a: 0.14, rgb: '200,90,255' },
    { at: [1050, 700], r: 180, a: 0.12, rgb: '255,60,80' },
  ],
  ambience: { motes: false, fog: 0.05, fogRgb: '120,60,110' },
};

const CORAZON_ABISMO_GRID: StageDef['grid'] = { origin: [687.5, 536.9], u: [43.5, 18.9], v: [-43.5, 18.9] };
/** El Corazón del Abismo: gran explanada rúnica bajo el remolino (jefe y élite); los círculos son decorativos. 279 casillas pisables, 279 libres. */
const CORAZON_ABISMO: StageDef = {
  id: 'abismo_corazon', zone: 3, name: 'El Corazón del Abismo', image: 'stages/abismo_corazon/abismo_corazon.jpg',
  size: [1376, 768], reference: [1920, 1080], figureScale: 1.12, grid: CORAZON_ABISMO_GRID,
  floor: [[180, 400], [250, 310], [400, 220], [700, 200], [1000, 220], [1150, 300], [1250, 420], [1300, 480], [1300, 640], [0, 640], [0, 520], [100, 470]],
  maxCenterY: maxCenterYFor(768),
  exclude: [],
  uiSafe: { ...UI_SAFE },
  blocks: [
  ],
  decor: ['círculos rúnicos', 'grietas de energía', 'cristales'],
  heroes: ['1,1', '2,2', '2,1', '1,2', '1,0', '0,0'],
  enemies: [{ kind: 'vacio', at: '-6,-6' }, { kind: 'ojo', at: '-5,-5' }, { kind: 'larva', at: '-7,-7' }],
  occluders: [
    { id: 'cristales delanteros', anchor: null, poly: [[1235, 620], [1260, 610], [1280, 640], [1300, 600], [1330, 615], [1376, 600], [1376, 768], [1230, 768]] },
  ],
  lights: [
    { at: [690, 90], r: 260, a: 0.16, rgb: '200,120,255' },
    { at: [700, 320], r: 160, a: 0.1, rgb: '170,140,255' },
    { at: [60, 330], r: 100, a: 0.14, rgb: '200,90,255' },
    { at: [1320, 360], r: 100, a: 0.14, rgb: '200,90,255' },
    { at: [1300, 690], r: 100, a: 0.12, rgb: '200,90,255' },
  ],
  ambience: { motes: false, fog: 0.05, fogRgb: '110,70,170' },
};

/** Los quince escenarios, en orden de zona; el quinto de cada zona es el del jefe. */
export const ZONE_STAGES: readonly StageDef[] = [
  CLARO, HONDONADA, TEMPLO, NIDO, CORAZON_BOSQUE,
  PLAZA, FORJA, CATEDRAL, FALLA, TRONO,
  UMBRAL, ENTRANAS, DISTORSION, PRISION, CORAZON_ABISMO,
];
