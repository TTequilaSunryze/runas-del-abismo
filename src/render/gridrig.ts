// Láminas en rejilla de los héroes (4×4) y de los efectos de la Tejedora: qué hay en cada fila, qué
// animación toca con cada hechizo y cuánto dura. Sin DOM: el tablero (board.ts) solo dibuja lo que esto decide.
//
// Cada lámina sale de tools/arte/laminas_rejilla.py. El fotograma se mide SIEMPRE desde la imagen
// (ancho / columnas, alto / filas), nunca con medidas fijas, y la escala sale de la casilla del tablero:
// la lámina se dibujó para casillas de `tilePx` de ancho, así que se dibuja a (casilla en pantalla / tilePx).
//
// Las láminas no ordenan sus filas igual: el carcelero tiene guadaña, cadena y almas, y no tiene fila de
// «herido»; el bárbaro tiene furia, ataque y herido. Por eso cada clase dice qué es cada fila y qué
// secuencia de filas toca cada hechizo, igual que `spellAnim` hace con la Hechicera Zorro.

/** Una animación: fila de la lámina, qué columnas recorre y cuándo golpea. */
export interface GridAnim {
  row: number;
  /** columnas en orden (por defecto 0, 1, 2, 3) */
  frames?: number[];
  /** ms por fotograma (por defecto FRAME_MS) */
  ms?: number;
  /** fotograma (índice dentro de `frames`) en el que el golpe llega o el proyectil sale (por defecto 2) */
  hit?: number;
}

interface GridStrip {
  file: string;
  cols: number;
  rows: 1;
}

/**
 * ART.HERO.01.2.A · Orientación diagonal de una vista dibujada a mano. Las cuatro direcciones de casilla del tablero
 * isométrico caen exactamente en estas cuatro diagonales de pantalla.
 */
export type ViewFacing = 'se' | 'sw' | 'ne' | 'nw';

/** Tira de una fila con los dibujos de una orientación (1 = estático hasta que llegue su animación). */
export interface ViewStrip {
  /** archivo en public/ (sin la base) */
  file: string;
  /** dibujos de la tira (columnas) */
  cols: number;
  /** ms por dibujo en el bucle de reposo (sin efecto con un único dibujo) */
  ms: number;
  /**
   * Ancho de casilla para el que se dibujó esta tira, si difiere del común de las vistas (p. ej. un original entregado
   * a otra escala que se usa sin reducir). Mantiene el mismo tamaño visual en el tablero.
   */
  tilePx?: number;
}

/**
 * ART.HERO.01.2.B · Cómo se lleva una vista de su resolución a la pantalla.
 * - `high`: se compone a la resolución real del lienzo con remuestreo de alta calidad (una única reducción, cacheada
 *   por tamaño) y se pega píxel a píxel. Estándar de héroes y enemigos con arte de alto detalle.
 * - `bilinear` y `nearest`: dibujo directo con suavizado simple o sin él (sólo para comparar).
 */
export type ViewFilter = 'high' | 'bilinear' | 'nearest';

/**
 * Vistas por orientación (estándar del remake de héroes, ART.HERO.01.2.A). Cada diagonal tiene su propio dibujo:
 * NUNCA se obtiene una orientación invirtiendo otra, porque los héroes son asimétricos (el brazo corrompido de Varkhan
 * siempre va en su lado derecho anatómico). Mientras una clase no tenga arte de acción nuevo, el tablero anima sus
 * acciones con la vista en reposo (embestida hacia el objetivo, retroceso al recibir daño, saltito al andar).
 */
export interface DirectionalViews {
  views: Record<ViewFacing, ViewStrip>;
  /** ancho de casilla, en píxeles de la tira, para el que se dibujaron (misma convención que `GridRig.tilePx`) */
  tilePx: number;
  /** pies (centro de la casilla) dentro del fotograma, en fracción de su ancho y su alto */
  foot: [number, number];
  /** remuestreo hasta la pantalla (por defecto `high`) */
  filter?: ViewFilter;
  /**
   * Contorno del color del jugador. `outer`: sólo por fuera de la silueta, con los huecos interiores rellenos (no
   * cruza el cuerpo). Sin valor, sin contorno. El contorno de las láminas antiguas (silueta desplazada) no se usa aquí:
   * asomaba por los huecos entre el mango del hacha y las piernas como líneas que atravesaban al personaje.
   */
  outline?: 'outer';
  /** ART.HERO.3D.01 · acciones dibujadas; sin ellas, las acciones se leen con la vista en reposo */
  actions?: Partial<Record<ViewAction, Record<ViewFacing, ActionStrip>>>;
}

/**
 * ART.HERO.3D.01 · Acciones con dibujo propio por orientación (propuesta pendiente de aprobación). Cada acción es una
 * tira de una fila por diagonal, con el mismo apoyo (`foot`) y la misma escala (`tilePx`) que las vistas de reposo; el
 * fotograma puede ser mayor que el de reposo (el ataque y la caída usan 768 × 768 para que el hacha no se corte):
 * como el apoyo va en fracción del fotograma y el cuerpo mide lo mismo en píxeles, el tablero lo coloca igual.
 */
export type ViewAction = 'walk' | 'attack' | 'hurt' | 'death';

/** Tira de una acción. `hit`: dibujo del impacto (ataque), alineado con el momento de golpe de la secuencia. */
export interface ActionStrip extends ViewStrip {
  hit?: number;
}

export interface GridRig {
  /** archivo en public/ (sin la base) */
  file: string;
  cols: number;
  rows: number;
  /** ancho de casilla isométrica, en píxeles de la lámina, para el que se dibujó */
  tilePx: number;
  /** pies dentro del fotograma, en fracción de su ancho y su alto */
  foot: [number, number];
  anims: Record<string, GridAnim>;
  idle: string;
  /** reacción al recibir daño; sin ella, destello y retroceso */
  hurt?: string;
  /** se reproduce una vez a lo largo de cada desplazamiento (la voltereta del acechador) */
  move?: string;
  /** Marcha cíclica que se sincroniza con el inicio del camino. */
  walkStrip?: GridStrip & { ms: number };
  /** Caída única, con tiempos acumulados para seleccionar el fotograma. */
  deathStrip?: GridStrip & { ends: readonly number[] };
  /** reposo con la Furia alta (el bárbaro arde con su aura) */
  furious?: string;
  /** animaciones que brillan (el fuego del aura): se les suma una pasada en modo «lighter» con esta fuerza */
  glow?: Record<string, number>;
  /**
   * Vistas por orientación sin espejo (ART.HERO.01.2.A). Si están, sustituyen a la lámina en rejilla en el tablero;
   * la rejilla queda para lo que aún no tiene arte nuevo (el Avatar de la metamorfosis).
   */
  views?: DirectionalViews;
  /** fotograma con el que se dibuja la Sombra del acechador */
  shadow?: { row: number; col: number };
  /** hechizo → secuencia de animaciones (p. ej. canalizar y detonar) */
  spells: Record<string, string[]>;
  /** secuencias por defecto para hechizos sin entrada propia */
  dmg: string[];
  util: string[];
}

/** Ritmo de las láminas: 170 ms por fotograma (una fila de 4 dura 0,68 s). */
export const FRAME_MS = 170;
/** La reacción al golpe va más rápida: se ve sin retrasar el turno. */
export const HURT_FRAME_MS = 110;
/** Ancho de casilla isométrica para el que se exportan las láminas (el de public/iso). */
export const ART_TILE = 128;
/**
 * Tamaño de los héroes con lámina en rejilla frente a la casilla. Dibujados a 1:1 medían casi dos casillas de alto
 * (170-190 px sobre casillas de 128) y doblaban a los enemigos; a 0,72 quedan a la altura de los demás personajes.
 */
export const HERO_SCALE = 0.72;
/**
 * Reposo: los dibujos de cada fila no siempre mantienen la postura (el arma sube y baja de un dibujo a otro) y, en
 * bucle rápido, el personaje daba saltos. Cada clase recorre solo sus dibujos de reposo más parecidos (medidos por
 * diferencia de píxeles) y a un ritmo más pausado; la respiración suave la pone el tablero por encima.
 */
export const IDLE_FRAME_MS = 300;

/**
 * ART.HERO.01.2.A · Reposo de Varkhan: 4 dibujos a 500 ms (ciclo de 2 s). Se evaluaron 250–400 ms: a ese ritmo la
 * respiración se lee como jadeo nervioso y el pulso de las grietas parpadea; 500 ms da un aliento pausado y pesado
 * (ver docs/arte/ART.HERO.01.2.A/INFORME.md).
 */
export const VARKHAN_IDLE_MS = 500;

/**
 * Fotograma de las vistas de héroe del remake (ART.HERO.01.2.B: 384 × 384, cuerpo de 336 px de la cabeza a la suela).
 * Es el doble del tamaño de diseño (192, cuerpo 168, el del bárbaro anterior): el dibujo se ve al mismo tamaño en el
 * tablero (`tilePx` proporcional) y conserva al menos 2,5 veces el detalle que la pantalla puede mostrar al tamaño
 * máximo del lienzo; el filtro `high` lo reduce una sola vez hasta los píxeles reales.
 */
export const HERO_VIEW_FRAME = 384;
/** Tamaño de diseño del fotograma: el que tendría la vista a la escala de los demás héroes. */
const HERO_DESIGN_FRAME = 192;

/** Casilla (en píxeles de las vistas de Varkhan) para la que se dibujaron: el doble del diseño, a la escala de héroe. */
const VARKHAN_VIEW_TILE = (ART_TILE / HERO_SCALE) * (HERO_VIEW_FRAME / HERO_DESIGN_FRAME);

/** Las 8 direcciones del tablero (`sheetDir`: S, SE, E, NE, N, NO, O, SO) agrupadas en las 4 diagonales dibujadas. */
const VIEW_OF_DIR: readonly ViewFacing[] = ['se', 'se', 'ne', 'ne', 'nw', 'nw', 'sw', 'sw'];
/** Vista que corresponde a una dirección del tablero (0 → sureste, de frente a la cámara). */
export function viewFacing(dir: number): ViewFacing {
  return VIEW_OF_DIR[((Math.round(dir) % 8) + 8) % 8]!;
}

/** Dibujo de una vista en bucle a los `now` ms (desfasado por unidad, para que dos héroes no respiren a la vez). */
export function viewLoop(view: ViewStrip, now: number, phase = 0): number {
  if (view.cols <= 1) return 0;
  return ((Math.floor((now + phase) / view.ms) % view.cols) + view.cols) % view.cols;
}

/**
 * ART.HERO.3D.01 · Dibujo de un ataque a los `elapsed` ms de una secuencia que dura `total` ms y golpea a los `hitMs`.
 * Los dibujos previos al impacto se reparten hasta el golpe y los posteriores hasta el final: el combate conserva sus
 * tiempos y el hacha llega justo cuando el motor aplica el daño.
 */
export function actionCol(strip: ActionStrip, elapsed: number, total: number, hitMs: number): number {
  const n = strip.cols, hit = Math.min(n - 1, Math.max(0, strip.hit ?? Math.floor(n / 2)));
  if (!(elapsed > 0)) return 0;
  if (elapsed < hitMs && hit > 0) return Math.min(hit - 1, Math.floor((elapsed / Math.max(1, hitMs)) * hit));
  const k = (elapsed - hitMs) / Math.max(1, total - hitMs);
  return Math.min(n - 1, hit + Math.floor(Math.max(0, k) * (n - hit)));
}

/** Dibujo de una acción que se reproduce una vez (herido, caída); se queda en el último. */
export function actionOnce(strip: ActionStrip, elapsed: number): number {
  return Math.min(strip.cols - 1, Math.max(0, Math.floor(elapsed / strip.ms)));
}

/** Duración de una acción que se reproduce una vez. */
export const actionMs = (strip: ActionStrip): number => strip.cols * strip.ms;

const ALL = [0, 1, 2, 3];
const framesOf = (a: GridAnim): number[] => a.frames ?? ALL;
const msOf = (a: GridAnim): number => a.ms ?? FRAME_MS;

/** Atajo: la misma secuencia para varios hechizos. */
function each(ids: string[], seq: string[]): Record<string, string[]> {
  return Object.fromEntries(ids.map((id) => [id, seq]));
}

// la escala del héroe va en `tilePx`: dibujado para casillas mayores, sale más pequeño en todas partes
// (tablero, Sombra, cadáver y altura de la barra de vida) sin tocar cada llamada
const hero = (file: string, r: Omit<GridRig, 'file' | 'cols' | 'rows' | 'tilePx' | 'foot'>): GridRig => ({
  file: `iso/units/${file}_grid.png`, cols: 4, rows: 4, tilePx: ART_TILE / HERO_SCALE, foot: [0.5, 0.95], ...r,
});
/** Reposo con los dibujos indicados (en ese orden, en bucle). */
const idle = (frames: number[], ms = IDLE_FRAME_MS): GridAnim => ({ row: 0, frames, ms });

export const GRID_RIGS: Record<string, GridRig> = {
  // fila 0 reposo · 1 furia (el aura de fuego en el 3.er dibujo) · 2 tajo, barrido y golpe de hielo · 3 herido
  barbaro: hero('barbaro', {
    walkStrip: { file: 'iso/units/barbaro_walk.png', cols: 4, rows: 1, ms: 95 },
    deathStrip: { file: 'iso/units/barbaro_death.png', cols: 4, rows: 1, ends: [120, 280, 480, 900] },
    anims: {
      idle: idle([0, 3, 2, 3]), rage: { row: 1 }, aura: { row: 1, frames: [1, 2, 3, 2] },
      abyssalStrike: { row: 2, frames: [0, 0, 3, 3], ms: 100, hit: 2 },
      prepareMutation: { row: 0, frames: [0, 0, 1, 0], ms: 100, hit: 2 },
      attack: { row: 2, hit: 2 }, hurt: { row: 3, frames: [0, 1, 2], ms: HURT_FRAME_MS },
    },
    idle: 'idle', hurt: 'hurt', furious: 'aura',
    // el fuego se recortó de un fondo negro y quedó apagado: una pasada aditiva le devuelve el resplandor
    glow: { rage: 0.38, aura: 0.45 },
    spells: {
      ...each(['b2_sacrificio', 'b2_espinas', 'b2_rugido', 'b2_hemorragia'], ['prepareMutation']),
      ...each(['b2_desgarrar', 'b2_embestida', 'b2_mandibula', 'b2_salto', 'b2_catastrofe'], ['abyssalStrike']),
      ...each(['b_sed', 'b_grito', 'b_pacto', 'b_frenesi', 'b_piel', 'b_arenga', 'b_mirada'], ['rage']),
      ...each(['b_tajo', 'b_colosal', 'b_decapitar', 'b_salto', 'b_agarre', 'b_embiste', 'b_cuchillada'], ['attack']),
    },
    dmg: ['attack'], util: ['rage'],
    // ART.HERO.01.2.A · Varkhan, el Quebrantado: una vista por diagonal, sin espejo. Sureste con su reposo de 4
    // dibujos; las otras tres, estáticas hasta que lleguen sus animaciones (sustituir la tira y subir `cols`).
    views: {
      tilePx: VARKHAN_VIEW_TILE, foot: [0.5, 0.875], filter: 'high',
      views: {
        se: { file: 'iso/units/varkhan/varkhan_se.png', cols: 4, ms: VARKHAN_IDLE_MS },
        sw: { file: 'iso/units/varkhan/varkhan_sw.png', cols: 1, ms: VARKHAN_IDLE_MS },
        ne: { file: 'iso/units/varkhan/varkhan_ne.png', cols: 1, ms: VARKHAN_IDLE_MS },
        nw: { file: 'iso/units/varkhan/varkhan_nw.png', cols: 1, ms: VARKHAN_IDLE_MS },
      },
    },
  }),
  // fila 0 reposo · 1 guadaña (amago, barrido espectral) · 2 lanza la cadena y tira · 3 magia de almas. Sin herido.
  carcelero: hero('carcelero', {
    walkStrip: { file: 'iso/units/carcelero_walk.png', cols: 4, rows: 1, ms: 95 },
    deathStrip: { file: 'iso/units/carcelero_death.png', cols: 4, rows: 1, ends: [120, 280, 480, 900] },
    anims: { idle: idle([0, 3], 420), scythe: { row: 1, hit: 2 }, chain: { row: 2, hit: 1 }, souls: { row: 3, hit: 2 },
      prisonStrike: { row: 1, ms: 100, hit: 2 }, prisonChain: { row: 2, ms: 100, hit: 2 },
      prisonRelease: { row: 3, ms: 100, hit: 2 } },
    idle: 'idle',
    spells: {
      ...each(['k_guadana', 'k_despellejar'], ['scythe']),
      // el tormento espectral es el barrido de guadaña del 3.er dibujo, no un hechizo de almas
      k_tormento: ['scythe'],
      // recorrer la cadena: la lanza y tira de ella
      ...each(['k2_cadena','k2_destino','k2_prision'], ['prisonChain']),
      ...each(['k2_siega','k2_guadana'], ['prisonStrike']),
      ...each(['k2_inicial','k2_liberacion','k2_pacto','k2_redencion','k2_juicio'], ['prisonRelease']),
      ...each(['k_sentencia', 'k_grilletes', 'k_vinculo', 'k_azote', 'k_siega', 'k_viaje'], ['chain']),
      ...each(['k_linterna', 'k_atraccion', 'k_caja', 'k_explosion', 'k_sacrificio', 'k_condena', 'k_alma', 'k_farol', 'k_cosecha', 'k_huesos'], ['souls']),
    },
    dmg: ['scythe'], util: ['souls'],
  }),
  // fila 0 reposo · 1 se deshace en humo y queda su Sombra · 2 dagas · 3 voltereta (al moverse)
  acechador: hero('acechador', {
    walkStrip: { file: 'iso/units/acechador_walk.png', cols: 4, rows: 1, ms: 95 },
    deathStrip: { file: 'iso/units/acechador_death.png', cols: 4, rows: 1, ends: [120, 280, 480, 900] },
    // al recibir un golpe se agacha (el aterrizaje del 4.º dibujo de la voltereta)
    anims: { idle: idle([0, 2, 1, 3]), shadow: { row: 1, hit: 2 }, attack: { row: 2, hit: 1 },
      spectral: { row: 2, hit: 1, ms: 136 }, prepareEcho: { row: 1, hit: 1, ms: 136 }, leap: { row: 3, hit: 2 }, hurt: { row: 3, frames: [3, 3, 0], ms: HURT_FRAME_MS } },
    idle: 'idle', hurt: 'hurt', move: 'leap', shadow: { row: 1, col: 2 },
    spells: {
      ...each(['s_sombra', 's_velo', 's_paso', 's_marca', 's_cosecha', 's_bruma', 's_cambio', 's_ocaso'], ['shadow']),
      ...each(['s_shuriken', 's_tajo', 's_danza', 's_hoja', 's_ejecucion', 's_kunai', 's_convergencia'], ['attack']),
      s_garrote: ['leap', 'attack'],
      ...each(['s2_incision', 's2_corte', 's2_lluvia', 's2_sentencia'], ['spectral']),
      ...each(['s2_presencia', 's2_reflejo', 's2_ocaso'], ['prepareEcho']),
      ...each(['s2_paso', 's2_errante'], ['shadow']),
    },
    dmg: ['attack'], util: ['shadow'],
  }),
  // fila 0 reposo · 1 invoca la esfera · 2 la detona · 3 reacción (el escudo de arcos en el 2.º dibujo)
  esferas: hero('esferas', {
    walkStrip: { file: 'iso/units/tejedora_walk.png', cols: 4, rows: 1, ms: 95 },
    deathStrip: { file: 'iso/units/tejedora_death.png', cols: 4, rows: 1, ends: [120, 280, 480, 900] },
    anims: {
      idle: idle([0, 3, 1, 3]), astral: { row: 1, frames: [0, 1, 2, 3], ms: 90 }, conjure: { row: 1, hit: 3 }, detonate: { row: 2, hit: 2 },
      hurt: { row: 3, frames: [0, 2, 3], ms: HURT_FRAME_MS }, ward: { row: 3, frames: [1, 1, 2, 3], hit: 1 },
    },
    idle: 'idle', hurt: 'hurt',
    spells: {
      // invocar: solo canaliza (la esfera sale al final)
      ...each(['t_pulso', 't_semilla', 't_transfusion'], ['conjure']),
      // canaliza y detona en el impacto
      ...each(['t_descarga', 't_voluntad', 't_singularidad', 't_implosion', 't_resonancia', 't_gravedad', 't_pozo', 't_vacio', 't_eclipse', 't_dispersion'], ['conjure', 'detonate']),
      t_orbita: ['ward'],
      // Tejedora 2.0
      ...each(['o2_pulso', 'o2_intercambio', 'o2_orbita'], ['astral']),
      ...each(['o2_impulso', 'o2_colapso', 'o2_rebote', 'o2_singularidad', 'o2_fragmentacion', 'o2_supernova'], ['astral']),
    },
    dmg: ['conjure', 'detonate'], util: ['conjure'],
  }),
  // fila 0 reposo · 1 dispara (fogonazo en el 2.º dibujo) · 2 apunta y carga runas · 3 rueda y se rehace
  pistolero: hero('pistolero', {
    walkStrip: { file: 'iso/units/pistolero_walk.png', cols: 4, rows: 1, ms: 95 },
    deathStrip: { file: 'iso/units/pistolero_death.png', cols: 4, rows: 1, ends: [120, 280, 480, 900] },
    // al recibir un golpe hinca la rodilla (3.er dibujo de la fila de rodar)
    anims: { idle: idle([0, 3], 420), shoot: { row: 1, hit: 1 }, arcane: { row: 2, hit: 1 }, roll: { row: 3, hit: 2 },
      reloadHands: { row: 2, frames: [0, 0, 0], ms: 125 },
      prepareShot: { row: 2, frames: [0], ms: 140 },
      primeShot: { row: 2, frames: [0, 1], ms: 155 },
      aimShot: { row: 2, frames: [3], ms: 320 },
      recoverShot: { row: 1, frames: [3], ms: 140 },
      hurt: { row: 3, frames: [2, 2, 3], ms: HURT_FRAME_MS } },
    idle: 'idle', hurt: 'hurt',
    spells: {
      ...each(['g_gancho', 'g_danza'], ['shoot']),
      // Pistolero 2.0
      ...each(['p2_disparo', 'p2_ultima', 'g_disparo', 'g_rebote', 'g_rodilla', 'g_trazadora', 'g_abanico', 'g_certero', 'g_tambor', 'g_bengala'], ['prepareShot', 'aimShot', 'recoverShot']),
      ...each(['p2_fusion', 'p2_ruptura'], ['primeShot', 'aimShot', 'recoverShot']),
      ...each(['p2_recarga', 'p2_camara', 'p2_giro', 'p2_inicial'], ['reloadHands']),
      p2_reaccion: ['arcane'],
      ...each(['p2_paso', 'p2_fantasma'], ['roll']),
      ...each(['g_plata', 'g_mina', 'g_humo', 'g_muralla', 'g_estandarte'], ['arcane']),
      // cuerpo a cuerpo de las mejoras: rueda hasta el objetivo y dispara a quemarropa
      g_recarga: ['reloadHands'], g_remolino: ['roll'],
      g_carniceria: ['shoot'],
      g_carga: ['roll', 'shoot'],
    },
    dmg: ['shoot'], util: ['arcane'],
  }),
  // fila 0 reposo · 1 se arrodilla, graba el glifo y alza el muro · 2 clava el bastón y estalla · 3 gestos (y retroceso)
  arquitecto: hero('arquitecto', {
    walkStrip: { file: 'iso/units/arquitecto_walk.png', cols: 4, rows: 1, ms: 95 },
    deathStrip: { file: 'iso/units/arquitecto_death.png', cols: 4, rows: 1, ends: [120, 280, 480, 900] },
    anims: {
      idle: idle([0, 2, 1, 3]), glyph: { row: 1, hit: 2 }, slam: { row: 2, hit: 2 },
      gesture: { row: 3, frames: [0, 0, 2, 3], hit: 1 }, hurt: { row: 3, frames: [1, 1, 2], ms: HURT_FRAME_MS },
    },
    idle: 'idle', hurt: 'hurt',
    spells: {
      ...each(['r_glifo', 'r_gravedad', 'r_cercado', 'r_matriz', 'r_ciudadela', 'r_inercia', 'r_sello'], ['glyph']),
      ...each(['r_pulsar', 'r_sobrecarga', 'r_arquitectonico'], ['slam']),
      ...each(['r_barrera', 'r_baluarte', 'r_runa', 'r_lanza'], ['gesture']),
      // Arquitecto Rúnico 2.0
      ...each(['a2_inscripcion', 'a2_ciudadela', 'a2_sello', 'a2_prisma', 'a2_recolocar'], ['glyph']),
      ...each(['a2_pulso', 'a2_sobrecarga'], ['slam']),
      ...each(['a2_lanza', 'a2_bastion', 'a2_transposicion'], ['gesture']),
    },
    dmg: ['slam'], util: ['gesture'],
  }),
};

const FACINGS: readonly ViewFacing[] = ['se', 'sw', 'ne', 'nw'];
/** Las cuatro tiras (una por diagonal) de una animación de Varkhan 3D. */
const varkhan3d = (anim: string, cols: number, ms: number, hit?: number): Record<ViewFacing, ActionStrip> =>
  Object.fromEntries(FACINGS.map((f) => [f, { file: `iso/units/varkhan3d/varkhan3d_${anim}_${f}.png`, cols, ms, ...(hit === undefined ? {} : { hit }) }])) as Record<ViewFacing, ActionStrip>;

/**
 * ART.HERO.3D.01 · Propuesta: Varkhan renderizado desde su modelo 3D (hoja «Varkhan · Modelo 3D»), con reposo, marcha,
 * hachazo, herida y caída en las cuatro diagonales, sin espejo. Mismo estándar que ART.HERO.01.2.B (cuerpo de 336 px,
 * apoyo [0.5, 0.875], filtro `high`). NO sustituye a las vistas aprobadas: el tablero sólo la usa con `?varkhan3d`
 * hasta que el director la apruebe (docs/arte/ART.HERO.3D.01/INFORME.md).
 */
export const VARKHAN_3D_VIEWS: DirectionalViews = {
  tilePx: VARKHAN_VIEW_TILE, foot: [0.5, 0.875], filter: 'high',
  views: varkhan3d('idle', 4, VARKHAN_IDLE_MS),
  actions: {
    walk: varkhan3d('walk', 8, 110),
    attack: varkhan3d('attack', 6, 110, 3),
    hurt: varkhan3d('hurt', 3, 110),
    death: varkhan3d('death', 6, 150),
  },
};

/** Esfera oscura: una fila de 4 en bucle. Semilla oscura: reposo, detonación y el rayo que las une. */
export const SHADOW_RIG = {
  idle: { file: 'iso/units/acechador_shadow_idle.png', cols: 4, ms: 250 },
  summon: { file: 'iso/units/acechador_shadow_summon.png', cols: 6, ms: 60 },
} as const;
export const ORB_RIG = { file: 'iso/units/orbe_grid.png', cols: 4, rows: 1 } as const;
export const SEED_RIG = { file: 'iso/units/semilla_grid.png', cols: 4, rows: 3, idleRow: 0, blastRow: 1, beamRow: 2 } as const;
/** ms por fotograma de la detonación de la Semilla y del parpadeo del rayo */
export const SEED_BLAST_MS = 110;

/** Secuencia que toca un hechizo (sin entrada propia: la de daño o la de apoyo). */
export function rigSequence(rig: GridRig, spell: string | undefined, dmg: boolean): string[] {
  const seq = (spell && rig.spells[spell]) || (dmg ? rig.dmg : rig.util);
  return seq.filter((a) => rig.anims[a]);
}

/** Duración total de una secuencia y momento del golpe (en la última animación de la secuencia). */
export function rigTiming(rig: GridRig, seq: string[]): { ms: number; hit: number } {
  let ms = 0, hit = 0;
  seq.forEach((name, i) => {
    const a = rig.anims[name]!;
    if (i === seq.length - 1) hit = ms + Math.min(a.hit ?? 2, framesOf(a).length - 1) * msOf(a);
    ms += framesOf(a).length * msOf(a);
  });
  return { ms, hit };
}

/** Fotograma de una secuencia a los `elapsed` ms de empezar; null si ya ha terminado. */
export function rigFrame(rig: GridRig, seq: string[], elapsed: number): { anim: string; row: number; col: number } | null {
  // antes de empezar no hay fotograma: sin esto, un tiempo negativo daba una columna inexistente y el
  // personaje desaparecía (pasaba con los golpes programados para el momento del impacto)
  if (!(elapsed >= 0)) return null;
  let t = elapsed;
  for (const name of seq) {
    const a = rig.anims[name]!, fr = framesOf(a), dur = fr.length * msOf(a);
    if (t < dur) return { anim: name, row: a.row, col: fr[Math.floor(t / msOf(a))]! };
    t -= dur;
  }
  return null;
}

/** Fotograma de una animación en bucle (reposo, aura): avanza con el reloj, desfasado por unidad. */
export function rigLoop(rig: GridRig, name: string, now: number, phase = 0): { row: number; col: number } {
  const a = rig.anims[name] ?? rig.anims[rig.idle]!, fr = framesOf(a);
  // módulo siempre positivo: con un reloj o un desfase negativos no puede salir una columna inexistente
  const i = ((Math.floor((now + phase) / msOf(a)) % fr.length) + fr.length) % fr.length;
  return { row: a.row, col: fr[i]! };
}

/** Fotograma de una animación repartida a lo largo de un progreso 0..1 (la voltereta mientras se desplaza). */
export function rigSpan(rig: GridRig, name: string, k: number): { row: number; col: number } {
  const a = rig.anims[name]!, fr = framesOf(a);
  return { row: a.row, col: fr[Math.min(fr.length - 1, Math.max(0, Math.floor(k * fr.length)))]! };
}

/** Duración de la reacción al golpe (0 si la lámina no tiene). */
export function hurtMs(rig: GridRig): number {
  const a = rig.hurt ? rig.anims[rig.hurt] : undefined;
  return a ? framesOf(a).length * msOf(a) : 0;
}

/** Tamaño de fotograma medido en la imagen (nunca fijo en el código). */
export function frameSize(img: { naturalWidth: number; naturalHeight: number }, cols: number, rows: number): { w: number; h: number } {
  return { w: img.naturalWidth / cols, h: img.naturalHeight / rows };
}

/** Escala de dibujo: la casilla en pantalla frente a la casilla para la que se dibujó la lámina. */
export const rigScale = (rig: Pick<GridRig, 'tilePx'>, tileOnScreen: number): number => tileOnScreen / rig.tilePx;
