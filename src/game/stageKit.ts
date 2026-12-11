/**
 * ART.MAP.07 — Tipos y utilidades compartidos por los catálogos de escenarios ilustrados (`stages.ts`, Zona 1, y
 * `stageZones.ts`, Zonas 2–4). Vive aparte para que los dos catálogos lo importen sin dependencias circulares.
 */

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
  /**
   * ART.MAP.07: zona a la que pertenece (índice de ZONES: 0 Catacumbas, 1 Bosque, 2 Ceniza, 3 Abismo). Los combates de
   * una zona sólo se juegan en sus escenarios.
   */
  zone: number;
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
  /**
   * ART.MAP.07: zonas del contorno que no se pisan (agua, lava, grietas al vacío, plataformas elevadas). Las casillas
   * cuyo centro cae dentro quedan fuera del tablero, como las que quedan fuera de `floor`. Sin reglas nuevas.
   */
  holes?: readonly (readonly ImgPt[])[];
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
  /**
   * efectos ambientales: motas que suben de las llamas cálidas y banda de niebla baja (0 = sin niebla). `fogRgb`: color de
   * la niebla «r,g,b» (por defecto, el azul frío de las Catacumbas).
   */
  ambience: { motes: boolean; fog: number; fogRgb?: string };
}

/** Márgenes de la interfaz actual (px de 1920 × 1080): barra superior, carril de iniciativa, intención enemiga y HUD inferior. */
export const UI_SAFE = { top: 60, right: 0, bottom: 175, left: 0 } as const;
/**
 * ART.MAP.POC.03 — escala de figura coherente entre salas: la misma por casilla. El Osario fija la referencia
 * (1,45 con casillas de 127 px de ancho); en el resto, figureScale = 1,45 × ancho de casilla / 127.
 */
export const figFor = (u: ImgPt): number => Math.round(((1.45 * u[0] * 2) / 127) * 100) / 100;
/**
 * ART.UI.09: con el HUD por componentes, la franja inferior ocupa el 16 % de la pantalla; los centros de casilla llegan
 * hasta el 83,8 % de la altura (y = 643 en las ilustraciones de 1376 × 768). Las casillas que quedan bajo un componente
 * (recurso de clase, intención enemiga…) a 1920 × 1080 o 1280 × 720 se quitan una a una en `exclude` de cada sala.
 */
export const MAX_Y_768 = 643;
/** ART.MAP.07: el mismo corte del HUD (83,8 % de la altura) para ilustraciones de otra altura. */
export const maxCenterYFor = (height: number): number => Math.round(height * (MAX_Y_768 / 768));
