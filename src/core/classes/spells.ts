// Definición de hechizos (datos). El motor los interpreta en combat/engine.ts.
import type { Element, StatusKind } from '../state';
import type { RuneTrigger } from '../runeCatalog';

export interface SpellDef {
  id: string;
  name: string;
  /** ruta a la que pertenece; 'base' = lo tiene la clase siempre; 'enemy' = de monstruos */
  route: string;
  ap: number;
  cd: number;
  /** alcance mínimo y máximo en casillas; [0,0] = sobre uno mismo */
  range: [number, number];
  /** necesita línea de visión */
  los: boolean;
  /** 'cell' = una casilla libre (cepos e invocaciones); 'ground' = cualquier casilla sin obstáculo (daña al enemigo que haya) */
  target: 'enemy' | 'ally' | 'self' | 'cell' | 'ground';
  /** radio del área alrededor del objetivo (0 = solo el objetivo) */
  area?: number;
  dmg?: [number, number];
  heal?: number;
  shield?: number;
  status?: { kind: StatusKind; turns: number; stacks?: number };
  /** segundo estado (lo añaden las runas) */
  extraStatus?: { kind: StatusKind; turns: number; stacks?: number };
  /** elemento del daño: lo reducen las resistencias */
  element?: Element;
  /** % de crítico extra */
  crit?: number;
  /** escudo que gana el lanzador */
  selfShield?: number;
  /** casillas que empuja al objetivo */
  push?: number;
  /** PA que da al objetivo aliado */
  giveAp?: number;
  /** PM que da al objetivo aliado */
  giveMp?: number;
  /** PA que quita al objetivo en su próximo turno */
  drainAp?: number;
  /** PM que quita al objetivo (para su próximo turno) */
  drainMp?: number;
  /** arma de fuego del Pistolero: suma cargas al cargador; con el cargador lleno, crítico seguro y daño elemental extra */
  gun?: boolean;
  /** el disparo rebota a otro enemigo a esta distancia del primero */
  ricochet?: number;
  /** multiplica la probabilidad de crítico */
  critMul?: number;
  /** puntos de armadura que ignora */
  armorIgnore?: number;
  /** vida que paga el lanzador */
  selfDmg?: number;
  /** fracción del daño hecho que cura al lanzador */
  lifesteal?: number;
  /** el lanzador salta junto al objetivo antes de golpear */
  dash?: boolean;
  /** efecto sobre el propio lanzador (potenciarse, alcance, invisibilidad…) */
  buff?: { kind: StatusKind; turns: number; stacks?: number };
  /** cuesta este % de tu vida actual */
  selfDmgPct?: number;
  /** cura un % de la vida máxima del objetivo */
  healPct?: number;
  /** resucita a un aliado caído con este % de vida */
  revive?: number;
  /** PM que gana el lanzador */
  selfMp?: number;
  /** segundo efecto sobre el propio lanzador */
  selfBuff2?: { kind: StatusKind; turns: number; stacks?: number };
  /** te teletransportas a la casilla (objetivo: casilla libre) */
  teleport?: boolean;
  /** ignora la armadura */
  pierce?: boolean;
  /** alcanza a todos los enemigos en la línea hasta el objetivo */
  line?: boolean;
  /** casillas que retrocede el lanzador, alejándose del objetivo */
  retreat?: number;
  /** coloca un cepo en la casilla */
  snare?: { dmg: number; burn?: number };
  /** solo se puede apuntar en línea recta (misma fila o columna) */
  straight?: boolean;
  /** veces que golpea a los enemigos de la línea (el orbe rebota) */
  bounce?: number;
  /** tras teletransportarte, golpea al enemigo más cercano en `radius` casillas */
  followUp?: { dmg: [number, number]; element?: Element; radius: number };
  /** deja una Esfera oscura en la casilla: dura `turns` turnos tuyos, como mucho `max` a la vez */
  sphere?: { turns: number; max: number };
  /** consume todas tus esferas: +`per` de daño por cada una */
  consume?: { per: number };
  /** cono frontal de este largo (apuntas a la casilla de al lado para elegir dirección) */
  cone?: number;
  /** las esferas empujadas que chocan con un enemigo lo dañan y aturden */
  sphereHit?: { dmg: [number, number]; stun: number };
  /** detona todas tus esferas: daño en área alrededor de cada una */
  detonate?: { dmg: [number, number]; area: number; square?: boolean };
  /** daño al resto del área (fracción; por defecto 50%, o 100% con fullArea) */
  areaPct?: number;
  /** siempre crítico si quien lo lanza es invisible */
  invisCrit?: boolean;
  /** el área es un cuadrado (3×3 con radio 1) en vez de un rombo */
  square?: boolean;
  /** empuja a todos los alcanzados, no solo al objetivo principal */
  pushAll?: boolean;
  /** gancho: engancha al primer enemigo de la línea y lo arrastra estas casillas hacia ti */
  hook?: { pull: number };
  /** solo sobre el enemigo enganchado este turno (Recorrer la cadena) */
  hookOnly?: boolean;
  /** linterna en una casilla libre: escudo (y cura) a los aliados pegados; permite Tomar la linterna */
  lantern?: { turns: number; shield: number; heal?: number };
  /** te lleva junto al dueño de la linterna que tienes al lado */
  lanternJump?: boolean;
  /** escudo por cada alma cosechada en este combate */
  soulShield?: number;
  /** golpea al primer enemigo de la línea recta */
  firstHit?: boolean;
  /** coloca tu Sombra (una a la vez) `turns` turnos tuyos; replica tus hechizos de daño al `echo` del daño */
  shadow?: { turns: number; echo: number };
  /** intercambias tu posición con la de tu Sombra */
  swapShadow?: boolean;
  /** veces que se puede lanzar por turno */
  perTurn?: number;
  /** si remata a un enemigo, se puede volver a usar este turno gratis */
  resetOnKill?: boolean;
  /** atrae al objetivo estas casillas hacia ti */
  pull?: number;
  /** escudo extra por cada esfera tuya en el tablero */
  sphereShield?: number;
  /** efecto propio de un hechizo concreto (ver `special` en combat/engine.ts) */
  special?: string;
  /** Implosión (Red de implosión): daño de cada conexión entre semillas */
  link?: number;
  /** necesita al menos una esfera tuya en el tablero */
  needSphere?: boolean;
  /** se apunta a una de tus esferas */
  atSphere?: boolean;
  /** Furia que consume (y que hay que tener) */
  furyCost?: number;
  /** Furia que genera por cada enemigo golpeado (si no, +20 por lanzamiento que golpee) */
  furyPer?: number;
  /** daño extra por cada punto de Furia (sobre el objetivo principal) */
  furyScale?: number;
  /** todo el área recibe el daño completo (no el 50% de los secundarios) */
  fullArea?: boolean;
  /** apareces a la espalda del objetivo antes de golpear */
  behind?: boolean;
  /** la Sombra no lo replica */
  noEcho?: boolean;
  /** detonar sin consumir las esferas */
  keepSpheres?: boolean;
  /** G3.4: daño extra (ya definitivo, no se duplica) contra objetivos con este estado */
  bonusVs?: { kind: StatusKind; dmg: number };
  /** invoca un aliado controlado por la IA (uno a la vez) */
  summon?: { kind: string; name: string; hpPct: number; armor: number; ap: number; mp: number; initiative: number; spell: string };
  /** Runas: estados extra que aplica cada golpe (los añade core/runes.ts, nunca las definiciones base) */
  runeStatus?: Array<{ kind: StatusKind; turns: number; stacks: number }>;
  // ---------- Arquitecto 2.0 (core/combat/circuits.ts) ----------
  /** también se puede lanzar sobre un nodo propio para activar su red */
  netMode?: boolean;
  /** solo sobre un nodo propio */
  needNode?: boolean;
  /** turnos propios que dura el nodo que coloca */
  nodeTurns?: number;
  /** Volátil: daño a los enemigos pegados cuando un nodo desaparece */
  nodeVolatile?: number;
  /** Resonancia: la activación alcanza también a los enemigos a esta distancia de la red */
  netReach?: number;
  /** Doble pulso: repite el efecto ofensivo de la activación a esta fracción */
  netEcho?: number;
  /** Refugio: quita un estado negativo al protegido */
  cleanseOne?: number;
  /** Protectora: escudo al primer aliado que cruza cada conductor en la ronda */
  protector?: number;
  /** Fortaleza: fracción del daño absorbido por sus escudos que potencia la siguiente Lanza */
  fortress?: number;
  /** La runa concede esta acción auxiliar (id de SPELLS) */
  grantAux?: string;
  // ---------- Tejedora de Esferas 2.0 (core/combat/astral.ts) ----------
  /** turnos propios que duran las esferas que genera */
  orbTurns?: number;
  /** Gemela: genera dos esferas */
  orbTwin?: number;
  /** Órbita: la esfera aparece junto a la Tejedora */
  orbNear?: number;
  /** Rebote: la esfera rebota contra bordes y obstáculos */
  orbBounce?: number;
  /** Aceleración: casillas extra de recorrido */
  orbTravel?: number;
  /** Refracción: al detenerse, dos rayos perpendiculares */
  refract?: number;
  /** Gravedad: radio de atracción extra */
  pullBonus?: number;
  /** Singularidad (runa): el Colapso no consume la esfera */
  keepOrb?: number;
  /** Supernova (runa): el Colapso hace estallar las esferas cercanas */
  chainBlast?: number;
  // ---------- Pistolero Arcano 2.0 (core/combat/drum.ts) ----------
  /** Reserva: ranuras extra del tambor */
  drumBonus?: number;
  echoBleed?: number;
  echoDouble?: number;
  echoDuration?: number;
  echoDecoy?: number;
  echoCapacity?: number;
  echoSwift?: number;
  echoResidual?: number;
  echoEternal?: number;
  tacticMod?: number;
  tacticRare?: number;
  tacticLegend?: number;
  mutationBleed?: number;
  mutationDevour?: number;
  mutationPush?: number;
  mutationRefund?: number;
  mutationDiscount?: number;
  mutationRegen?: number;
  mutationUpgrade?: number;
  /** Recarga táctica: puede sustituir una bala */
  tactical?: number;
  /** Alquimia pura: la primera recarga del combate da una bala más */
  pureAlchemy?: number;
  /** Catalizador: armadura que ignoran las fusiones */
  catalyst?: number;
  /** Reacción residual: la fusión devuelve una bala (una vez por turno) */
  residual?: number;
  /** Trifusión: tres balas distintas → Cataclismo elemental */
  trifusion?: number;
  /** Réplica: segundo impacto del primer disparo elemental del turno */
  replica?: number;
  /** Runas: daño extra contra objetivos con estos estados */
  runeBonusVs?: Array<{ kind: StatusKind; dmg: number }>;
  /** Runas: efectos de combate que ejecuta core/combat/runefx.ts (uno por tipo) */
  /** src: runa que lo da y lim: límite de activación (Sistema Rúnico 2.0) */
  runeFx?: Array<{ t: RuneTrigger; v: number; n?: number; src?: string; lim?: { per: 'turn' | 'round' | 'combat'; n: number } }>;
  text: string;
}

const S = (d: SpellDef): SpellDef => d;

export const SPELLS: Record<string, SpellDef> = Object.fromEntries(
  [
    // ---------- Hechicera Zorro ----------
    S({ id: 'z_orbe', name: 'Orbe del engaño', route: 'base', ap: 3, cd: 0, perTurn: 2, range: [1, 5], los: true, straight: true, line: true, bounce: 2, target: 'enemy', dmg: [4, 6], element: 'shadow', text: 'Un orbe en línea recta: golpea a los enemigos del camino al ir y otra vez al volver (la vuelta hace el 50%). Sus efectos se aplican una sola vez.' }),
    S({ id: 'z_encanto', name: 'Encanto', route: 'base', ap: 2, cd: 2, range: [1, 7], los: true, straight: true, firstHit: true, drainMp: 2, status: { kind: 'charm', turns: 2 }, target: 'enemy', text: 'Encanta al primer enemigo de la línea: le quita 2 PM en su próximo turno y queda Encantado 2 turnos: recibe +2 de daño de cada golpe.' }),
    S({ id: 'z_impulso', name: 'Impulso espiritual', route: 'base', ap: 2, cd: 0, perTurn: 2, range: [1, 3], los: false, straight: true, target: 'cell', teleport: true, followUp: { dmg: [8, 8], element: 'shadow', radius: 4 }, text: 'Te desplazas hasta 3 casillas en línea recta ignorando el placaje y lanzas un proyectil (8 de daño) al enemigo más cercano a 4 casillas. Si un enemigo muere por cualquier daño tuyo, tu próximo Impulso cuesta 0 PA. Máximo 2 veces por turno.' }),
    S({ id: 'z_drenaje', name: 'Drenaje de esencia', route: 'boon', ap: 3, cd: 2, range: [1, 3], los: true, target: 'enemy', dmg: [20, 20], element: 'shadow', lifesteal: 1, perTurn: 1, text: 'Te curas todo el daño que haces.' }),
    S({ id: 'z_velo', name: 'Velo espectral', route: 'boon', ap: 1, cd: 3, range: [0, 0], los: false, target: 'self', selfMp: 2, text: 'Te envuelves en un velo de humo azul: ganas 2 PM.' }),
    S({ id: 'z_colas', name: 'Danza de colas', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'enemy', area: 1, dmg: [6, 8], element: 'shadow', push: 1, pushAll: true, text: 'Giras con tus nueve colas: daña y empuja 1 casilla a los enemigos pegados a ti.' }),
    S({ id: 'z_maldicion', name: 'Maldición kitsune', route: 'boon', ap: 2, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [3, 4], element: 'shadow', status: { kind: 'mark', turns: 2 }, text: 'Marca al objetivo: recibe +2 de daño 2 turnos.' }),
    // ---------- Tejedora de Esferas ----------
    S({ id: 't_pulso', name: 'Pulso oscuro', route: 'base', ap: 2, cd: 0, perTurn: 2, range: [1, 5], los: true, target: 'ground', dmg: [10, 10], element: 'shadow', sphere: { turns: 2, max: 4 }, text: 'Daña al enemigo de la casilla (si lo hay) y deja una Esfera oscura 2 turnos. Máximo 4 esferas: la 5.ª borra la más antigua.' }),
    S({ id: 't_dispersion', name: 'Dispersión', route: 'base', ap: 2, cd: 1, range: [1, 1], los: false, straight: true, target: 'ground', cone: 2, dmg: [8, 8], element: 'shadow', push: 3, sphereHit: { dmg: [9, 11], stun: 1 }, perTurn: 1, text: 'Onda en cono de 2 casillas: empuja 3 casillas a enemigos, aliados y esferas (a los aliados no los daña). Una esfera que choca con un enemigo lo daña y lo aturde 1 turno.' }),
    S({ id: 't_descarga', name: 'Descarga desatada', route: 'base', ap: 3, cd: 0, perTurn: 1, range: [1, 5], los: true, target: 'enemy', dmg: [16, 16], element: 'shadow', consume: { per: 8 }, special: 'descarga', text: 'Golpea a un solo objetivo y consume todas tus esferas: +8 de daño por cada una.' }),
    S({ id: 't_semilla', name: 'Semilla oscura', route: 'boon', ap: 1, cd: 0, range: [1, 5], los: true, target: 'cell', perTurn: 3, special: 'seed', text: 'Planta una Semilla oscura en una casilla libre: tiene 20 de vida, ocupa la casilla y los enemigos pueden destruirla. Cada turno que pase sin detonar suma +2 al daño de su Implosión (máx. +10) y cambia de color. Hasta 3 por turno. Red de implosión: con Implosión equipada, las semillas seguidas de una misma fila o columna se conectan y dañan a los enemigos que haya entre ellas (ver Implosión).' }),
    S({ id: 't_implosion', name: 'Implosión', route: 'boon', ap: 1, cd: 0, range: [0, 30], los: false, target: 'cell', element: 'shadow', perTurn: 1, special: 'implode', link: 8, text: 'Elige una de tus Semillas oscuras y detónala: hace 14 de daño (más lo que haya crecido) a los enemigos de las 8 casillas a su alrededor. Red de implosión (pasiva, con Semilla oscura e Implosión): las semillas seguidas de una misma fila o columna, sin obstáculos entre ellas, quedan conectadas (nunca en diagonal); cada conexión hace 8 de daño (+2 por turno de vida de la más joven de sus semillas, máx. +10) a los enemigos que haya entre sus semillas: al crearse, cuando un enemigo entra en una de sus casillas y cuando empieza su turno en ella. Detonar una semilla conectada detona toda su red a la vez y cada conexión hace también su daño. Si golpea a algún enemigo, recuperas 1 PA.' }),
    S({ id: 't_pozo', name: 'Pozo gravitatorio', route: 'boon', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', area: 1, dmg: [3, 5], element: 'shadow', status: { kind: 'slow', turns: 1, stacks: 2 }, text: 'Un pozo en área 1: daña y quita 2 PM.' }),
    S({ id: 't_vacio', name: 'Rayo del vacío', route: 'boon', ap: 4, cd: 0, range: [1, 6], los: true, straight: true, line: true, target: 'enemy', dmg: [6, 8], element: 'shadow', text: 'Un rayo en línea recta que atraviesa a todos los enemigos.' }),
    S({ id: 't_eclipse', name: 'Eclipse', route: 'boon', ap: 3, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [4, 6], element: 'shadow', drainAp: 2, text: 'Apaga la luz del objetivo: daña y le quita 2 PA.' }),
    // ---------- Acechador de Sombras ----------
    S({ id: 's_shuriken', name: 'Shuriken sombrío', route: 'base', ap: 2, cd: 0, perTurn: 2, range: [1, 5], los: true, target: 'enemy', dmg: [7, 9], text: 'Proyectil a un enemigo a la vista. Tu Sombra lanza otro al mismo enemigo si lo ve.' }),
    S({ id: 's_tajo', name: 'Tajo de sombra', route: 'base', ap: 2, cd: 0, perTurn: 2, range: [0, 0], los: false, target: 'enemy', area: 1, dmg: [5, 7], status: { kind: 'slow', turns: 1, stacks: 1 }, text: 'Giras sobre ti: daña a los enemigos pegados a ti y a tu Sombra y les quita 1 PM.' }),
    S({ id: 's_sombra', name: 'Sombra viviente', route: 'base', ap: 2, cd: 2, range: [1, 4], los: false, target: 'cell', shadow: { turns: 2, echo: 0.5 }, perTurn: 1, text: 'Pones tu Sombra en una casilla libre durante 2 turnos. Replica tus hechizos de daño al 50%. Mientras exista, Intercambiar (1 PA) te cambia de sitio con ella ignorando el placaje.' }),
    S({ id: 's_cambio', name: 'Intercambiar', route: 'temp', ap: 1, cd: 0, range: [0, 0], los: false, target: 'self', swapShadow: true, perTurn: 1, text: 'Te cambias de sitio con tu Sombra, ignorando el placaje. Una vez por turno.' }),
    S({ id: 's_ocaso', name: 'Ocaso', route: 'boon', ap: 2, cd: 3, range: [0, 0], los: false, target: 'self', buff: { kind: 'invis', turns: 1 }, selfMp: 2, text: 'Te fundes en la sombra: invisible 1 turno y +2 PM.' }),
    S({ id: 's_kunai', name: 'Lluvia de kunai', route: 'boon', ap: 2, cd: 0, range: [2, 5], los: true, target: 'enemy', area: 1, dmg: [6, 8], perTurn: 1, text: 'Una lluvia de kunai en área 1.' }),
    S({ id: 's_hoja', name: 'Hoja envenenada', route: 'boon', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [5, 7], element: 'poison', status: { kind: 'poison', turns: 2, stacks: 5 }, text: 'Cuerpo a cuerpo: envenena x5 durante 2 turnos.' }),
    S({ id: 's_ejecucion', name: 'Ejecución silenciosa', route: 'boon', ap: 3, cd: 3, range: [1, 1], los: false, target: 'enemy', dmg: [40, 40], perTurn: 1, invisCrit: true, text: 'Un golpe cuerpo a cuerpo devastador. Si lo das siendo invisible, siempre es crítico.' }),
    // ---------- Carcelero de Almas ----------
    S({ id: 'k_sentencia', name: 'Sentencia de muerte', route: 'base', ap: 2, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [5, 7], element: 'shadow', drainAp: 2, hook: { pull: 2 }, extraStatus: { kind: 'bleed', turns: 2, stacks: 1 }, perTurn: 1, text: 'Cadena a cualquier enemigo a la vista: lo engancha, le hace sangrar 2 turnos, le quita 2 PA y lo arrastra 2 casillas hacia ti. Este turno puedes usar Recorrer la cadena (1 PA) para saltar a su lado ignorando el placaje. Una vez por turno.' }),
    S({ id: 'k_viaje', name: 'Recorrer la cadena', route: 'temp', ap: 1, cd: 0, range: [1, 14], los: false, target: 'enemy', dash: true, hookOnly: true, text: 'Saltas junto al enemigo enganchado, ignorando el placaje.' }),
    S({ id: 'k_linterna', name: 'Linterna espectral', route: 'base', ap: 2, cd: 1, range: [1, 4], los: true, target: 'cell', lantern: { turns: 1, shield: 8 }, text: 'Linterna en una casilla libre hasta tu próximo turno: da 8 de escudo a los aliados pegados. Un aliado junto a ella puede Tomar la linterna (1 PA) para aparecer a tu lado, ignorando el placaje.' }),
    S({ id: 'k_farol', name: 'Tomar la linterna', route: 'temp', ap: 1, cd: 0, range: [0, 0], los: false, target: 'self', lanternJump: true, text: 'Apareces junto al Carcelero, ignorando el placaje. Necesitas tener su linterna al lado.' }),
    S({ id: 'k_guadana', name: 'Corte de Guadaña Espectral', route: 'base', ap: 2, cd: 0, perTurn: 2, range: [1, 1], los: false, straight: true, target: 'ground', cone: 3, dmg: [5, 5], element: 'shadow', push: 1, special: 'scythe', text: 'Tajo en arco frontal de 3 casillas: daña y empuja 1 casilla a los enemigos que alcanza. Se carga: +3 de daño por cada turno que pases sin usarlo (máx. 3 turnos, +9) y +1 por cada 5 almas del combate (máx. +3). Hasta 2 veces por turno.' }),
    S({ id: 'k_despellejar', name: 'Despellejar', route: 'base', ap: 3, cd: 0, range: [0, 0], los: false, target: 'enemy', area: 1, square: true, pushAll: true, dmg: [6, 8], status: { kind: 'slow', turns: 1, stacks: 2 }, push: 1, text: 'Barrido 3×3 a tu alrededor: daña, quita 2 PM y empuja 1 casilla a todos los enemigos. (Retirado del kit del Carcelero.)' }),
    S({ id: 'k_cosecha', name: 'Cosecha', route: 'boon', ap: 2, cd: 3, range: [0, 0], los: false, target: 'self', soulShield: 2, text: 'Ganas 2 de escudo por cada alma cosechada en la partida (máx. 20).' }),
    S({ id: 'k_grilletes', name: 'Grilletes', route: 'boon', ap: 2, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [4, 6], element: 'shadow', status: { kind: 'slow', turns: 2, stacks: 2 }, text: 'Encadena al objetivo: daña y le quita 2 PM durante 2 turnos.' }),
    S({ id: 'k_condena', name: 'Condena', route: 'boon', ap: 2, cd: 2, range: [1, 5], los: true, target: 'enemy', status: { kind: 'mark', turns: 2 }, extraStatus: { kind: 'exposed', turns: 2, stacks: 2 }, perTurn: 1, text: 'Durante 2 turnos el objetivo pierde 2 de armadura y recibe +2 de daño de cada golpe.' }),
    S({ id: 'k_azote', name: 'Azote de cadenas', route: 'boon', ap: 3, cd: 0, range: [1, 3], los: true, straight: true, line: true, target: 'enemy', dmg: [6, 8], element: 'shadow', perTurn: 2, text: 'Las cadenas barren la línea: dañan a todos los enemigos en ella.' }),
    S({ id: 'k_huesos', name: 'Coraza de huesos', route: 'boon', ap: 2, cd: 3, range: [0, 0], los: false, target: 'self', shield: 12, text: 'Ganas 12 de escudo.' }),
    S({ id: 'k_alma', name: 'Alma en pena', route: 'boon', ap: 3, cd: 0, range: [1, 2], los: true, target: 'enemy', dmg: [6, 8], element: 'shadow', lifesteal: 0.5, perTurn: 2, text: 'Arrancas un trozo de alma: te curas la mitad del daño.' }),
    // ---------- Hechizos únicos (v9): Hechicera Zorro ----------
    S({ id: 'z_fuego', name: 'Fuego zorruno', route: 'boon', ap: 2, cd: 0, perTurn: 1, range: [0, 0], los: false, target: 'self', dmg: [4, 4], element: 'fire', special: 'fatuo', text: '3 llamas azules giran a tu alrededor. Al acabar tu turno, cada una vuela al enemigo más cercano (a 3 casillas; si empatan, al de menos vida y luego al de menos resistencias) y suma Esencia.' }),
    S({ id: 'z_espejismo', name: 'Espejismo ilusorio', route: 'boon', ap: 2, cd: 2, range: [0, 0], los: false, target: 'self', special: 'decoy', perTurn: 1, text: 'Dejas un señuelo con 1 de vida en tu casilla y retrocedes 2 casillas ignorando el placaje. Los enemigos cercanos atacan antes al señuelo. Ganas 1 carga de esencia.' }),
    S({ id: 'z_vortice', name: 'Vórtice espiritual', route: 'boon', ap: 3, cd: 0, range: [2, 5], los: true, target: 'ground', area: 1, fullArea: true, dmg: [4, 6], element: 'shadow', special: 'vortex', text: 'Un remolino daña en cruz y atrae 1 casilla hacia el centro a los enemigos de alrededor. Ideal para alinearlos antes del Orbe.' }),
    S({ id: 'z_seduccion', name: 'Seducción arcana', route: 'boon', ap: 2, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [3, 4], element: 'shadow', special: 'seduce', text: 'Si el objetivo está Encantado o por debajo de la mitad de su vida, le robas 1 PA y 1 PM para este turno.' }),
    S({ id: 'z_estallido', name: 'Estallido de colas', route: 'boon', ap: 3, cd: 0, range: [1, 1], los: false, straight: true, target: 'ground', cone: 2, dmg: [5, 7], element: 'shadow', push: 1, special: 'tails', text: 'Cono frontal de 2 casillas: daña y empuja 1. Si alcanza a 2 o más enemigos, te curas al instante como con el Robo de esencia.' }),
    S({ id: 'z_vinculo', name: 'Vínculo etéreo', route: 'boon', ap: 3, cd: 0, range: [1, 4], los: true, target: 'enemy', behind: true, dmg: [4, 6], element: 'shadow', status: { kind: 'vuln', turns: 1 }, text: 'Apareces a la espalda del enemigo, lo golpeas y lo dejas Vulnerable: +2 de daño recibido hasta su turno.' }),
    S({ id: 'z_resguardo', name: 'Resguardo de zorro', route: 'boon', ap: 2, cd: 3, range: [0, 5], los: true, target: 'ally', shield: 10, giveMp: 1, perTurn: 1, text: 'Llamas azules protegen a un aliado (o a ti): 10 de escudo y +1 PM en su próximo turno.' }),
    // ---------- Tejedora de Esferas ----------
    S({ id: 't_voluntad', name: 'Fuerza de voluntad', route: 'boon', ap: 2, cd: 0, range: [1, 5], los: true, target: 'ground', needSphere: true, special: 'throwsphere', area: 1, fullArea: true, dmg: [5, 7], element: 'shadow', status: { kind: 'slow', turns: 1, stacks: 2 }, areaPct: 0.75, text: 'Agarras tu esfera más antigua y la arrojas a la casilla: daña en cruz (75% al resto del área) y quita 2 PM.' }),
    S({ id: 't_gravedad', name: 'Gravedad inversa', route: 'boon', ap: 2, cd: 0, range: [0, 7], los: false, target: 'ground', atSphere: true, special: 'gravity', fullArea: true, dmg: [9, 9], element: 'shadow', perTurn: 1, text: 'Elige una de tus esferas: atrae 1 casilla hacia ella a los enemigos a 2 casillas y les hace daño ligero.' }),
    S({ id: 't_orbita', name: 'Órbita defensiva', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', needSphere: true, special: 'orbit', shield: 10, perTurn: 1, text: 'Consumes tu esfera más cercana: escudo de 10 y el primer enemigo que te golpee cuerpo a cuerpo sale despedido 1 casilla.' }),
    S({ id: 't_resonancia', name: 'Resonancia oscura', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', needSphere: true, detonate: { dmg: [6, 8], area: 1, square: true }, element: 'shadow', text: 'Todas tus esferas explotan: dañan a los enemigos de las 8 casillas a su alrededor.' }),
    S({ id: 't_singularidad', name: 'Singularidad', route: 'boon', ap: 3, cd: 1, range: [2, 5], los: true, target: 'ground', special: 'singularity', dmg: [9, 12], element: 'shadow', perTurn: 1, text: 'Un agujero negro de 2×2: daño alto a los enemigos de dentro y crea 2 esferas.' }),
    S({ id: 't_transfusion', name: 'Transfusión de vacío', route: 'boon', ap: 1, cd: 0, perTurn: 1, range: [0, 0], los: false, target: 'self', needSphere: true, special: 'transfuse', text: 'Consumes tu esfera más antigua y recuperas 2 PA. Una vez por turno.' }),
    // ---------- Carcelero de Almas ----------
    S({ id: 'k_caja', name: 'La caja', route: 'boon', ap: 2, cd: 1, range: [2, 5], los: true, target: 'ground', special: 'cage', text: 'Muros espectrales en las 8 casillas alrededor de la elegida, hasta tu próximo turno. El enemigo que entre en ellas sufre daño y pierde todos sus PM. Se puede usar una vez cada 2 turnos.' }),
    S({ id: 'k_explosion', name: 'Explosión de almas', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'enemy', area: 1, square: true, dmg: [5, 7], element: 'shadow', special: 'soulburst', text: 'Gastas hasta 3 almas: onda 3×3 a tu alrededor con +6 de daño y 5 de curación por cada alma gastada.' }),
    S({ id: 'k_vinculo', name: 'Cadenas vinculantes', route: 'boon', ap: 2, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [3, 4], element: 'shadow', special: 'chainlink', text: 'Encadenas al objetivo con el enemigo más cercano a 3 casillas de él durante 2 turnos: cuando uno de los dos recibe daño, el otro recibe la mitad.' }),
    S({ id: 'k_atraccion', name: 'Atracción del abismo', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', special: 'absorb', perTurn: 1, text: 'Las almas del tablero vuelan hacia ti: 5 de escudo por cada una. Una vez por turno.' }),
    S({ id: 'k_tormento', name: 'Tormento espectral', route: 'boon', ap: 3, cd: 1, range: [1, 1], los: false, straight: true, target: 'ground', cone: 3, dmg: [5, 7], element: 'shadow', status: { kind: 'hobble', turns: 2 }, text: 'Arco frontal de 3 casillas con la guadaña: daña y reduce a la mitad la Huida de los golpeados (quedan atrapados por tu placaje).' }),
    S({ id: 'k_siega', name: 'Siega del condenado', route: 'boon', ap: 3, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [5, 6], element: 'shadow', special: 'soulreap', text: 'Una cadena de almas golpea a distancia. Gasta hasta 2 almas sin gastar: +6 de daño por cada una. Si remata al objetivo, recuperas las almas gastadas y 1 más.' }),
    S({ id: 'k_sacrificio', name: 'Sacrificio del guardián', route: 'boon', ap: 2, cd: 2, range: [1, 6], los: true, target: 'ally', special: 'guardian', text: 'Proteges a un aliado hasta su próximo turno: de cada golpe que reciba, él se lleva el 60% y tú el 40% (con tu armadura).' }),
    // ---------- Acechador de Sombras ----------
    S({ id: 's_marca', name: 'Marca de la muerte', route: 'boon', ap: 3, cd: 0, range: [1, 3], los: true, target: 'enemy', dmg: [5, 7], status: { kind: 'deathmark', turns: 2 }, special: 'deathmark', text: 'Dejas una Sombra a su espalda. Guarda el 50% de todo el daño que le hagáis tú y tus sombras y estalla al final de tu turno. Si ya tienes una Sombra en el tablero, cuesta 1 PA menos.' }),
    S({ id: 's_danza', name: 'Danza de cuchillas', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'enemy', area: 1, dmg: [4, 6], status: { kind: 'bleed', turns: 2, stacks: 1 }, text: 'Tú y todas tus sombras giráis a la vez: corte en cruz que hace sangrar 2 turnos.' }),
    S({ id: 's_paso', name: 'Paso sombrío', route: 'boon', ap: 2, cd: 0, range: [1, 4], los: false, target: 'enemy', behind: true, special: 'isolated', selfShield: 10, text: 'Te teletransportas a la espalda de un enemigo ignorando el placaje y ganas 10 de escudo. Si está aislado (sin aliados a 2 casillas), ganas 1 PM.' }),
    S({ id: 's_velo', name: 'Velo de penumbra', route: 'boon', ap: 1, cd: 2, range: [0, 0], los: false, target: 'self', buff: { kind: 'invis', turns: 1 }, special: 'veil', perTurn: 1, text: 'Invisible 1 turno (o hasta que ataques) y dejas una Sombra en tu casilla.' }),
    S({ id: 's_convergencia', name: 'Convergencia letal', route: 'boon', ap: 3, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [18, 18], noEcho: true, special: 'converge', perTurn: 1, text: 'Tu Sombra se lanza junto al objetivo y lo golpeáis los dos a la vez. Si lo flanqueáis por lados opuestos, ambos golpes son críticos (+5 de daño cada uno).' }),
    S({ id: 's_cosecha', name: 'Cosecha oscura', route: 'boon', ap: 1, cd: 0, perTurn: 1, range: [0, 0], los: false, target: 'self', special: 'reap', text: 'Si tu Sombra y tú habéis golpeado al mismo enemigo este turno, recuperas 2 PA. Una vez por turno.' }),
    S({ id: 's_garrote', name: 'Garrote', route: 'boon', ap: 2, cd: 0, range: [1, 4], los: true, target: 'enemy', behind: true, dmg: [20, 20], status: { kind: 'rooted', turns: 1 }, drainAp: 1, text: 'Apareces a su espalda y lo estrangulas: queda Inmovilizado 1 turno y pierde 1 PA.' }),
    S({ id: 's_bruma', name: 'Bruma de sombras', route: 'boon', ap: 3, cd: 0, range: [2, 4], los: true, target: 'enemy', area: 1, dmg: [5, 7], element: 'shadow', status: { kind: 'slow', turns: 2 }, text: 'Nube de sombra en área 1: daña y ralentiza (−1 PM) 2 turnos a todos los enemigos dentro.' }),
    // ---------- Bárbaro Desatado ----------
    S({ id: 'b_sed', name: 'Sed de batalla', route: 'base', ap: 2, cd: 0, perTurn: 1, range: [0, 0], los: false, target: 'self', special: 'thirst', text: 'Consumes toda tu Furia para curarte: 2 de vida, más 20 por cada 100 de Furia. Reinicia la Furia a 0.' }),
    S({ id: 'b_tajo', name: 'Tajo despiadado', route: 'base', ap: 2, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [12, 12], furyScale: 0.04, text: 'Golpe cuerpo a cuerpo que pega más cuanta más Furia tengas (+8 con 100). Genera 20 de Furia.' }),
    S({ id: 'b_embiste', name: 'Embiste giratorio', route: 'base', ap: 2, cd: 0, perTurn: 1, range: [1, 3], los: false, straight: true, target: 'cell', dmg: [3, 5], special: 'charge', text: 'Te lanzas en línea recta hasta 3 casillas ignorando el placaje: dañas a los enemigos que atraviesas y a los pegados al aterrizar (+2 de daño por cada 20 de Furia). Genera 20 de Furia por cada enemigo dañado.' }),
    S({ id: 'b_grito', name: 'Grito desmoralizador', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', special: 'roar', area: 1, square: true, text: 'Rugido 3×3 a tu alrededor: los enemigos quedan Desmoralizados (−5 de armadura) 2 turnos y ganas 15 de Furia por cada uno.' }),
    S({ id: 'b_colosal', name: 'Golpe colosal', route: 'boon', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [30, 30], special: 'colossal', text: 'Golpe devastador. Con 100 de Furia, además empuja 2 casillas y, si choca contra algo, aturde 1 turno (no gasta la Furia).' }),
    S({ id: 'b_pacto', name: 'Pacto de sangre', route: 'boon', ap: 2, cd: 0, perTurn: 1, range: [0, 0], los: false, target: 'self', selfDmgPct: 0.2, special: 'pact', text: 'Sacrificas el 20% de tu vida actual: +3 de daño hasta el final del combate (se acumula).' }),
    S({ id: 'b_cuchillada', name: 'Cuchillada giratoria', route: 'boon', ap: 3, cd: 0, range: [0, 0], los: false, target: 'enemy', area: 1, square: true, dmg: [5, 7], furyPer: 10, text: 'Golpeas las 8 casillas de alrededor: 10 de Furia por cada enemigo golpeado.' }),
    S({ id: 'b_mirada', name: 'Mirada del verdugo', route: 'boon', ap: 2, cd: 0, range: [1, 4], los: true, target: 'enemy', status: { kind: 'verdugo', turns: 2 }, text: 'Marcas a tu presa 2 turnos: empiezas tus turnos con +1 PM y tus ataques contra ella generan el doble de Furia.' }),
    S({ id: 'b_frenesi', name: 'Frenesí imparable', route: 'boon', ap: 2, cd: 0, furyCost: 30, range: [0, 0], los: false, target: 'self', buff: { kind: 'frenzy', turns: 2 }, text: 'Consume 30 de Furia: durante 2 turnos eres inmune al placaje y al aturdimiento, pero recibes +1 de daño de cada golpe.' }),
    S({ id: 'b_salto', name: 'Salto del berserker', route: 'boon', ap: 2, cd: 0, range: [2, 4], los: true, target: 'enemy', dash: true, dmg: [8, 10], resetOnKill: true, text: 'Saltas junto al enemigo ignorando el placaje y lo golpeas. Si lo remata, puedes repetirlo gratis este turno. Genera 20 de Furia.' }),
    S({ id: 'b_piel', name: 'Piel de hierro', route: 'boon', ap: 2, cd: 0, furyCost: 40, range: [0, 0], los: false, target: 'self', shield: 18, text: 'Consume 40 de Furia: ganas 18 de escudo.' }),
    S({ id: 'b_arenga', name: 'Arenga salvaje', route: 'boon', ap: 2, cd: 0, range: [0, 4], los: true, target: 'ally', giveAp: 1, status: { kind: 'empower', turns: 2, stacks: 2 }, text: 'Tú o un aliado: +1 PA en el próximo turno y +2 de daño durante 2 turnos.' }),
    S({ id: 'b_decapitar', name: 'Decapitar', route: 'boon', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [12, 14], furyCost: 40, furyScale: 0.15, resetOnKill: true, text: 'Consume 40 de Furia: golpe que pega más cuanta más Furia te quede (+9 con 60). Si remata, puedes repetirlo gratis este turno.' }),
    S({ id: 'b_agarre', name: 'Agarre brutal', route: 'boon', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [6, 8], status: { kind: 'rooted', turns: 1 }, extraStatus: { kind: 'exposed', turns: 2, stacks: 2 }, text: 'Agarras al enemigo: queda Inmovilizado 1 turno y Expuesto (−2 de armadura) 2 turnos. Genera 20 de Furia.' }),
    // ---------- Guerrero ----------
    S({ id: 'tajo', name: 'Tajo', route: 'base', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [8, 11], text: 'Golpe cuerpo a cuerpo.' }),
    S({ id: 'muro', name: 'Muro de escudos', route: 'baluarte', ap: 2, cd: 2, range: [0, 0], los: false, target: 'self', shield: 12, text: 'Ganas 12 de escudo.' }),
    S({ id: 'proteger', name: 'Proteger', route: 'baluarte', ap: 2, cd: 2, range: [1, 3], los: true, target: 'ally', shield: 10, text: 'Da 10 de escudo a un aliado.' }),
    S({ id: 'embate', name: 'Embate de escudo', route: 'baluarte', ap: 3, cd: 2, range: [1, 1], los: false, target: 'enemy', dmg: [6, 8], push: 2, text: 'Golpea y empuja 2 casillas.' }),
    S({ id: 'frenesi', name: 'Frenesí', route: 'berserker', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [13, 17], selfDmg: 4, text: 'Golpe brutal que te cuesta 4 de vida.' }),
    S({ id: 'sed', name: 'Sed de sangre', route: 'berserker', ap: 4, cd: 2, range: [1, 1], los: false, target: 'enemy', dmg: [9, 12], lifesteal: 0.5, text: 'Te curas la mitad del daño hecho.' }),
    S({ id: 'torbellino', name: 'Torbellino', route: 'berserker', ap: 4, cd: 2, range: [0, 0], los: false, target: 'enemy', area: 1, dmg: [9, 12], selfDmg: 3, text: 'Golpea a todos los enemigos a 1 casilla. Te cuesta 3 de vida.' }),
    S({ id: 'arenga', name: 'Arenga', route: 'caudillo', ap: 2, cd: 3, range: [1, 4], los: true, target: 'ally', giveAp: 2, text: 'Un aliado gana 2 PA.' }),
    S({ id: 'avanzad', name: '¡Avanzad!', route: 'caudillo', ap: 2, cd: 2, range: [1, 4], los: true, target: 'ally', giveMp: 3, text: 'Un aliado gana 3 PM.' }),
    S({ id: 'grito', name: 'Grito de guerra', route: 'caudillo', ap: 4, cd: 3, range: [0, 0], los: false, target: 'ally', area: 2, giveAp: 1, shield: 5, text: 'Aliados en área 2 (y tú): +1 PA y escudo 5.' }),
    S({ id: 'estocada', name: 'Estocada', route: 'duelista', ap: 3, cd: 2, range: [2, 4], los: true, target: 'enemy', dmg: [8, 11], dash: true, text: 'Saltas junto al enemigo y golpeas.' }),
    S({ id: 'desarmar', name: 'Desarmar', route: 'duelista', ap: 3, cd: 3, range: [1, 1], los: false, target: 'enemy', dmg: [5, 7], drainAp: 3, text: 'El enemigo pierde 3 PA en su turno.' }),
    S({ id: 'ejecucion', name: 'Ejecución', route: 'duelista', ap: 4, cd: 3, range: [1, 1], los: false, target: 'enemy', dmg: [14, 18], text: 'Un golpe devastador.' }),
    // ---------- Mago ----------
    S({ id: 'dardo', name: 'Dardo arcano', route: 'base', ap: 3, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [6, 9], text: 'Proyectil mágico básico.' }),
    S({ id: 'bola', name: 'Bola de fuego', route: 'fuego', ap: 4, cd: 1, range: [2, 6], los: true, target: 'enemy', area: 1, dmg: [8, 12], status: { kind: 'burn', turns: 3 }, text: 'Explota en área 1 y quema.' }),
    S({ id: 'ignicion', name: 'Ignición', route: 'fuego', ap: 2, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [3, 5], status: { kind: 'burn', turns: 3 }, text: 'Daño leve y Quemadura.' }),
    S({ id: 'lluvia', name: 'Lluvia de ascuas', route: 'fuego', ap: 5, cd: 3, range: [2, 6], los: true, target: 'enemy', area: 2, dmg: [6, 8], status: { kind: 'burn', turns: 3 }, text: 'Área 2: daña y quema a todos.' }),
    S({ id: 'escarcha', name: 'Escarcha', route: 'hielo', ap: 3, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [5, 8], status: { kind: 'slow', turns: 2, stacks: 2 }, text: 'Quita 2 PM durante 2 turnos.' }),
    S({ id: 'congelar', name: 'Congelar', route: 'hielo', ap: 4, cd: 3, range: [1, 4], los: true, target: 'enemy', dmg: [3, 5], status: { kind: 'stun', turns: 1 }, text: 'Congela: pierde su próximo turno.' }),
    S({ id: 'ventisca', name: 'Ventisca', route: 'hielo', ap: 4, cd: 3, range: [0, 0], los: false, target: 'enemy', area: 2, dmg: [4, 6], status: { kind: 'slow', turns: 2, stacks: 2 }, text: 'Enemigos en área 2 a tu alrededor: daño y -2 PM.' }),
    S({ id: 'rayo', name: 'Rayo', route: 'tormenta', ap: 3, cd: 0, range: [1, 6], los: true, target: 'enemy', dmg: [7, 10], drainAp: 1, text: 'Quita 1 PA al objetivo.' }),
    S({ id: 'vendaval', name: 'Vendaval', route: 'tormenta', ap: 3, cd: 2, range: [1, 3], los: true, target: 'enemy', dmg: [4, 6], push: 3, text: 'Empuja 3 casillas; chocar hace daño extra.' }),
    S({ id: 'tempestad', name: 'Tempestad', route: 'tormenta', ap: 5, cd: 3, range: [1, 6], los: true, target: 'enemy', area: 1, dmg: [7, 9], drainAp: 1, text: 'Área 1: daña y quita 1 PA a cada uno.' }),
    S({ id: 'barrera', name: 'Barrera arcana', route: 'arcano', ap: 2, cd: 2, range: [0, 4], los: true, target: 'ally', shield: 9, text: 'Da 9 de escudo a ti o a un aliado.' }),
    S({ id: 'impulso', name: 'Impulso temporal', route: 'arcano', ap: 3, cd: 3, range: [1, 4], los: true, target: 'ally', giveAp: 3, text: 'Un aliado gana 3 PA.' }),
    S({ id: 'cupula', name: 'Cúpula arcana', route: 'arcano', ap: 4, cd: 3, range: [0, 0], los: false, target: 'ally', area: 2, shield: 8, text: 'Aliados en área 2 (y tú): escudo 8.' }),
    // ---------- Clérigo ----------
    S({ id: 'maza', name: 'Maza', route: 'base', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [6, 9], text: 'Golpe cuerpo a cuerpo.' }),
    S({ id: 'sanar', name: 'Sanar', route: 'luz', ap: 3, cd: 0, range: [0, 4], los: true, target: 'ally', heal: 12, text: 'Cura 12 a ti o a un aliado.' }),
    S({ id: 'aura', name: 'Aura de luz', route: 'luz', ap: 4, cd: 3, range: [0, 0], los: false, target: 'ally', area: 2, heal: 8, text: 'Cura 8 a todos los aliados en área 2.' }),
    S({ id: 'plegaria', name: 'Plegaria mayor', route: 'luz', ap: 4, cd: 3, range: [0, 5], los: true, target: 'ally', heal: 20, shield: 5, text: 'Cura 20 y da escudo 5.' }),
    S({ id: 'flagelo', name: 'Flagelo', route: 'penitencia', ap: 3, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [11, 14], selfDmg: 3, text: 'Daño sagrado que te cuesta 3 de vida.' }),
    S({ id: 'expiar', name: 'Expiación', route: 'penitencia', ap: 4, cd: 2, range: [1, 4], los: true, target: 'enemy', dmg: [8, 11], lifesteal: 0.6, text: 'Te curas el 60% del daño hecho.' }),
    S({ id: 'martirio', name: 'Martirio', route: 'penitencia', ap: 4, cd: 2, range: [1, 4], los: true, target: 'enemy', dmg: [16, 20], selfDmg: 8, text: 'Daño enorme que te cuesta 8 de vida.' }),
    S({ id: 'consagrar', name: 'Consagrar', route: 'egida', ap: 3, cd: 2, range: [0, 0], los: false, target: 'ally', area: 2, shield: 7, text: 'Escudo 7 a todos los aliados en área 2.' }),
    S({ id: 'custodia', name: 'Custodia', route: 'egida', ap: 2, cd: 1, range: [1, 4], los: true, target: 'ally', shield: 11, text: 'Escudo 11 a un aliado.' }),
    S({ id: 'bastion', name: 'Bastión', route: 'egida', ap: 3, cd: 3, range: [0, 4], los: true, target: 'ally', shield: 16, text: 'Escudo 16 a ti o a un aliado.' }),
    S({ id: 'marca', name: 'Marca del juicio', route: 'juicio', ap: 2, cd: 1, range: [1, 5], los: true, target: 'enemy', status: { kind: 'mark', turns: 2 }, text: 'El objetivo recibe +2 de daño 2 turnos.' }),
    S({ id: 'sentencia', name: 'Sentencia', route: 'juicio', ap: 4, cd: 3, range: [1, 4], los: true, target: 'enemy', dmg: [6, 8], status: { kind: 'stun', turns: 1 }, text: 'Daña y aturde 1 turno.' }),
    S({ id: 'veredicto', name: 'Veredicto', route: 'juicio', ap: 4, cd: 2, range: [1, 5], los: true, target: 'enemy', dmg: [10, 13], status: { kind: 'slow', turns: 2, stacks: 1 }, text: 'Daño sagrado y -1 PM.' }),
    // ---------- Pícaro ----------
    S({ id: 'punalada', name: 'Puñalada', route: 'base', ap: 2, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [5, 8], text: 'Golpe rápido y barato.' }),
    S({ id: 'daga_ven', name: 'Daga envenenada', route: 'veneno', ap: 3, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [4, 6], status: { kind: 'poison', turns: 3, stacks: 2 }, text: 'Aplica 2 cargas de veneno.' }),
    S({ id: 'nube', name: 'Nube tóxica', route: 'veneno', ap: 4, cd: 2, range: [2, 5], los: true, target: 'enemy', area: 1, dmg: [2, 4], status: { kind: 'poison', turns: 3, stacks: 2 }, text: 'Área 1: envenena a todos.' }),
    S({ id: 'toxina', name: 'Toxina paralizante', route: 'veneno', ap: 4, cd: 3, range: [1, 1], los: false, target: 'enemy', dmg: [6, 8], status: { kind: 'stun', turns: 1 }, text: 'Daña y paraliza 1 turno.' }),
    S({ id: 'apunalar', name: 'Apuñalar', route: 'asesino', ap: 3, cd: 1, range: [1, 1], los: false, target: 'enemy', dmg: [10, 13], text: 'Golpe certero.' }),
    S({ id: 'emboscada', name: 'Emboscada', route: 'asesino', ap: 3, cd: 2, range: [2, 5], los: true, target: 'enemy', dmg: [9, 12], dash: true, text: 'Saltas junto al enemigo y golpeas.' }),
    S({ id: 'golpe_mortal', name: 'Golpe mortal', route: 'asesino', ap: 5, cd: 3, range: [1, 1], los: false, target: 'enemy', dmg: [18, 24], text: 'El remate.' }),
    S({ id: 'cegar', name: 'Polvo cegador', route: 'sombras', ap: 2, cd: 2, range: [1, 4], los: true, target: 'enemy', dmg: [2, 3], drainAp: 2, text: 'El enemigo pierde 2 PA.' }),
    S({ id: 'punto_debil', name: 'Punto débil', route: 'sombras', ap: 2, cd: 2, range: [1, 5], los: true, target: 'enemy', dmg: [3, 4], status: { kind: 'mark', turns: 3 }, text: 'El objetivo recibe +2 de daño 3 turnos.' }),
    S({ id: 'golpe_bajo', name: 'Golpe bajo', route: 'sombras', ap: 3, cd: 3, range: [1, 1], los: false, target: 'enemy', dmg: [4, 6], status: { kind: 'stun', turns: 1 }, text: 'Aturde 1 turno.' }),
    S({ id: 'voltereta', name: 'Voltereta', route: 'acrobata', ap: 2, cd: 1, range: [2, 4], los: true, target: 'enemy', dmg: [5, 7], dash: true, text: 'Saltas junto al enemigo y golpeas.' }),
    S({ id: 'evasion', name: 'Evasión', route: 'acrobata', ap: 2, cd: 2, range: [0, 0], los: false, target: 'self', shield: 10, text: 'Ganas 10 de escudo.' }),
    S({ id: 'senal', name: 'Señal de avance', route: 'acrobata', ap: 3, cd: 3, range: [1, 4], los: true, target: 'ally', giveMp: 2, giveAp: 1, text: 'Un aliado gana 2 PM y 1 PA.' }),
    // ---------- Arquero ----------
    S({ id: 'flecha', name: 'Flecha', route: 'base', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [6, 9], text: 'Disparo básico. No alcanza a enemigos pegados a ti.' }),
    S({ id: 'certero', name: 'Disparo certero', route: 'francotirador', ap: 4, cd: 1, range: [3, 7], los: true, target: 'enemy', dmg: [12, 16], crit: 10, text: 'Disparo lejano de mucho daño.' }),
    S({ id: 'marca_caza', name: 'Marca del cazador', route: 'francotirador', ap: 2, cd: 2, range: [1, 7], los: true, target: 'enemy', dmg: [2, 3], status: { kind: 'mark', turns: 3 }, text: 'El objetivo recibe +2 de daño 3 turnos.' }),
    S({ id: 'perforante', name: 'Tiro perforante', route: 'francotirador', ap: 5, cd: 0, range: [2, 7], los: true, target: 'enemy', dmg: [13, 17], pierce: true, line: true, text: 'Atraviesa a todos los enemigos en línea e ignora la armadura.' }),
    S({ id: 'rapido', name: 'Disparo rápido', route: 'rafaga', ap: 2, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [4, 6], text: 'Barato: se puede repetir varias veces por turno.' }),
    S({ id: 'andanada', name: 'Lluvia de flechas', route: 'rafaga', ap: 4, cd: 2, range: [3, 6], los: true, target: 'enemy', area: 1, dmg: [7, 10], text: 'Área 1 alrededor del objetivo.' }),
    S({ id: 'salto_atras', name: 'Salto atrás', route: 'rafaga', ap: 2, cd: 0, range: [1, 3], los: true, target: 'enemy', dmg: [5, 7], retreat: 2, text: 'Disparas y retrocedes 2 casillas.' }),
    S({ id: 'cepo', name: 'Cepo', route: 'trampero', ap: 2, cd: 1, range: [1, 4], los: true, target: 'cell', snare: { dmg: 9 }, text: 'Trampa en una casilla libre: daña y detiene al primer enemigo que la pise.' }),
    S({ id: 'flecha_hielo', name: 'Flecha de escarcha', route: 'trampero', ap: 3, cd: 0, range: [2, 6], los: true, target: 'enemy', dmg: [5, 7], status: { kind: 'slow', turns: 2, stacks: 2 }, text: 'Quita 2 PM durante 2 turnos.' }),
    S({ id: 'red', name: 'Red', route: 'trampero', ap: 4, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [3, 4], status: { kind: 'stun', turns: 1 }, text: 'Atrapa al objetivo: pierde su próximo turno.' }),
    S({ id: 'lobo', name: 'Invocar lobo', route: 'bestias', ap: 4, cd: 4, range: [1, 2], los: true, target: 'cell', summon: { kind: 'lobo', name: 'Lobo', hpPct: 0.6, armor: 1, ap: 6, mp: 5, initiative: 12, spell: 'e_mordida' }, text: 'Un lobo lucha a tu lado (uno a la vez). Hereda tu daño extra.' }),
    S({ id: 'orden', name: 'Orden de caza', route: 'bestias', ap: 2, cd: 0, range: [1, 6], los: false, target: 'ally', giveAp: 3, giveMp: 2, text: 'Tu lobo (o un aliado) gana 3 PA y 2 PM en su próximo turno.' }),
    S({ id: 'vinculo', name: 'Vínculo', route: 'bestias', ap: 3, cd: 3, range: [0, 0], los: false, target: 'ally', area: 3, heal: 10, text: 'Cura 10 a ti y a los aliados en área 3.' }),
    // ---------- Kit inicial: segunda habilidad de daño y potenciación propia ----------
    S({ id: 'hachazo', name: 'Hachazo', route: 'base', ap: 4, cd: 1, range: [1, 1], los: false, target: 'enemy', dmg: [11, 15], text: 'Golpe pesado cuerpo a cuerpo.' }),
    S({ id: 'sed_sangre', name: 'Sed de sangre', route: 'base', ap: 2, cd: 3, range: [0, 0], los: false, target: 'self', selfDmgPct: 0.15, buff: { kind: 'empower', turns: 2, stacks: 35 }, text: 'Pierdes el 15% de tu vida actual: +4 de daño este turno y el siguiente.' }),
    S({ id: 'chispa', name: 'Chispa ígnea', route: 'base', ap: 3, cd: 1, range: [1, 4], los: true, target: 'enemy', dmg: [7, 10], status: { kind: 'burn', turns: 1 }, text: 'Daño de fuego que quema 1 turno.' }),
    S({ id: 'escudo_arcano', name: 'Escudo arcano', route: 'base', ap: 2, cd: 3, range: [0, 0], los: false, target: 'self', shield: 14, buff: { kind: 'empower', turns: 2, stacks: 15 }, text: 'Escudo de 14 y +2 de daño este turno y el siguiente.' }),
    S({ id: 'castigo', name: 'Castigo divino', route: 'base', ap: 3, cd: 1, range: [1, 4], los: true, target: 'enemy', dmg: [7, 10], text: 'Rayo de luz a distancia.' }),
    S({ id: 'fervor', name: 'Fervor', route: 'base', ap: 2, cd: 3, range: [0, 0], los: false, target: 'self', heal: 8, buff: { kind: 'empower', turns: 2, stacks: 20 }, text: 'Te curas 8 y ganas +2 de daño este turno y el siguiente.' }),
    S({ id: 'tiro_rasante', name: 'Tiro rasante', route: 'base', ap: 3, cd: 1, range: [1, 4], los: true, target: 'enemy', dmg: [6, 9], push: 1, text: 'Disparo corto que sí alcanza a los pegados y los empuja 1 casilla.' }),
    S({ id: 'ojo_halcon', name: 'Ojo de halcón', route: 'base', ap: 2, cd: 3, range: [0, 0], los: false, target: 'self', buff: { kind: 'reach', turns: 2, stacks: 2 }, text: '+2 de alcance a tus ataques a distancia este turno y el siguiente.' }),
    S({ id: 'cuchillo', name: 'Cuchillo arrojadizo', route: 'base', ap: 3, cd: 1, range: [2, 4], los: true, target: 'enemy', dmg: [6, 9], text: 'Lanzas un cuchillo a media distancia.' }),
    S({ id: 'desvanecer', name: 'Desvanecerse', route: 'base', ap: 3, cd: 4, range: [0, 0], los: false, target: 'self', buff: { kind: 'invis', turns: 2 }, text: 'Invisible este turno y el siguiente: no te pueden apuntar ni placar. Atacar te hace visible.' }),
    // ---------- Consumibles ----------
    // --- v15: Arquitecto Rúnico (glifos y escudos, daño mágico) ---
    S({ id: 's2_incision', name: 'Incisión umbría', route: 'base', ap: 2, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [8, 10], element: 'shadow', special: 's2incision', text: 'Ataca a un enemigo o programa el ataque en una sombra vacía.' }),
    S({ id: 's2_presencia', name: 'Presencia ilusoria', route: 'base', ap: 1, cd: 0, perTurn: 2, range: [1, 4], los: false, target: 'ground', special: 's2create', text: 'Crea una sombra vacía durante tres turnos propios.' }),
    S({ id: 's2_ocaso', name: 'Hora del ocaso', route: 'base', ap: 1, cd: 0, perTurn: 1, range: [0, 0], los: false, target: 'self', special: 's2activate', text: 'Ejecuta y consume todas tus sombras preparadas.' }),
    S({ id: 's2_reflejo', name: 'Falso reflejo', route: 'boon', ap: 2, cd: 0, range: [0, 99], los: false, target: 'ground', special: 's2decoy', text: 'Convierte una sombra vacía en un señuelo hasta tu próximo turno.' }),
    S({ id: 's2_paso', name: 'Paso entre tinieblas', route: 'boon', ap: 1, cd: 0, range: [0, 99], los: false, target: 'ground', special: 's2step', text: 'Teletranspórtate a una sombra propia si su casilla está libre.' }),
    S({ id: 's2_corte', name: 'Corte del verdugo', route: 'boon', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [14, 14], element: 'shadow', special: 's2cut', text: 'Ataca cuerpo a cuerpo o programa el ataque en una sombra.' }),
    S({ id: 's2_lluvia', name: 'Lluvia espectral', route: 'boon', ap: 3, cd: 0, range: [1, 4], los: true, target: 'ground', dmg: [8, 8], element: 'shadow', special: 's2rain', text: 'Ataca en cruz o programa el ataque en una sombra.' }),
    S({ id: 's2_errante', name: 'Sombra errante', route: 'boon', ap: 1, cd: 0, range: [1, 3], los: false, target: 'ground', special: 's2move', text: 'Mueve una sombra hasta tres casillas y desplaza su zona preparada.' }),
    S({ id: 's2_sentencia', name: 'Sentencia nocturna', route: 'boon', ap: 3, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [10, 10], element: 'shadow', special: 's2sentence', text: 'Ataca y marca al enemigo. Tu siguiente ataque almacenado que lo alcance consume la marca y le inflige {6} de daño adicional.' }),

    // ---------- Pistolero Arcano 2.0: tambor alquímico (ver core/combat/drum.ts; parámetros en DRUM y REACTIONS) ----------
    S({ id: 'k2_cadena', name: 'Cadena del condenado', route: 'base', ap: 2, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [7,9], perTurn: 2, special: 'k2_cadena', text: 'Marca al enemigo. Una segunda Cadena extrae el alma si hay espacio.' }),
    S({ id: 'k2_liberacion', name: 'Liberación espiritual', route: 'base', ap: 2, cd: 0, range: [0, 5], los: false, target: 'ground', special: 'k2_liberacion', text: 'Consume el alma elegida para curar, dañar o proteger.' }),
    S({ id: 'k2_siega', name: 'Siega espiritual', route: 'base', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [8,10], perTurn: 1, special: 'k2_siega', text: 'Extrae el alma de un enemigo marcado.' }),
    S({ id: 'k2_pacto', name: 'Pacto del guardián', route: 'boon', ap: 2, cd: 0, range: [1, 5], los: true, target: 'ally', special: 'k2_pacto', text: 'Consume un alma protectora y transfiere el 40% del daño del aliado durante una ronda.' }),
    S({ id: 'k2_guadana', name: 'Guadaña de los condenados', route: 'boon', ap: 3, cd: 0, range: [1, 2], los: false, target: 'ground', dmg: [14,14], special: 'k2_guadana', text: 'Consume un alma atormentada y golpea en un arco frontal.' }),
    S({ id: 'k2_redencion', name: 'Redención espiritual', route: 'boon', ap: 3, cd: 0, range: [0, 5], los: false, target: 'ground', special: 'k2_redencion', text: 'Consume un alma vital, cura 8 PV y purifica un estado negativo en radio dos.' }),
    S({ id: 'k2_destino', name: 'Cadenas del destino', route: 'boon', ap: 2, cd: 0, range: [1, 5], los: true, target: 'enemy', special: 'k2_destino', text: 'Vincula a dos enemigos durante una ronda para transmitir el 30% del daño directo.' }),
    S({ id: 'k2_prision', name: 'Prisión eterna', route: 'boon', ap: 2, cd: 0, range: [1, 5], los: true, target: 'enemy', special: 'k2_prision', text: 'Consume un alma para quitar hasta 2 PM al próximo desplazamiento voluntario.' }),
    S({ id: 'k2_juicio', name: 'Juicio del purgatorio', route: 'boon', ap: 4, cd: 0, range: [0, 0], los: false, target: 'self', special: 'k2_juicio', text: 'Consume todas las almas. Cura, daña y protege en radio dos según la composición.' }),
    S({ id: 'k2_inicial', name: 'Alma inicial', route: 'aux', ap: 0, cd: 0, range: [0, 0], los: false, target: 'self', perTurn: 1, special: 'k2_inicial', text: 'Elige gratuitamente la primera alma del combate.' }),
    S({ id: 'r2_perforante', name: 'Flecha perforante', route: 'base', ap: 2, cd: 0, range: [1, 7], los: false, target: 'ground', dmg: [9,11], special: 'r2_perforante', text: 'Atraviesa hasta tres enemigos, con daño decreciente.' }),
    S({ id: 'r2_rebote', name: 'Flecha de rebote', route: 'base', ap: 2, cd: 0, range: [1, 8], los: false, target: 'ground', dmg: [10,12], special: 'r2_rebote', text: 'Selecciona una superficie y la dirección de salida. Distancia total máxima de ocho casillas.' }),
    S({ id: 'r2_ejecucion', name: 'Línea de ejecución', route: 'base', ap: 2, cd: 0, range: [2, 7], los: false, target: 'ground', special: 'r2_ejecucion', text: 'Vigila una trayectoria e intercepta al primer enemigo que entre.' }),
    S({ id: 'r2_parabolica', name: 'Flecha parabólica', route: 'boon', ap: 3, cd: 0, range: [3, 6], los: false, target: 'enemy', dmg: [12,12], special: 'r2_parabolica', text: 'Alcanza al objetivo por encima de los obstáculos.' }),
    S({ id: 'r2_anclaje', name: 'Flecha de anclaje', route: 'boon', ap: 2, cd: 0, range: [1, 6], los: true, target: 'enemy', dmg: [8,8], special: 'r2_anclaje', text: 'Inmoviliza durante un turno si hay un obstáculo detrás del objetivo.' }),
    S({ id: 'r2_salto', name: 'Salto del cazador', route: 'boon', ap: 2, cd: 0, range: [1, 3], los: false, target: 'cell', special: 'r2_salto', text: 'Salta a una casilla libre y aumenta en uno el alcance del siguiente disparo.' }),
    S({ id: 'r2_bifurcada', name: 'Flecha bifurcada', route: 'boon', ap: 3, cd: 0, range: [1, 6], los: false, target: 'ground', dmg: [8,8], special: 'r2_bifurcada', text: 'Elige dos direcciones. Cada enemigo solo puede recibir un disparo.' }),
    S({ id: 'r2_arrastre', name: 'Flecha de arrastre', route: 'boon', ap: 2, cd: 0, range: [1, 6], los: true, target: 'enemy', dmg: [6,6], special: 'r2_arrastre', text: 'Atrae al enemigo hasta dos casillas.' }),
    S({ id: 'r2_horizonte', name: 'Horizonte partido', route: 'boon', ap: 4, cd: 0, range: [1, 10], los: false, target: 'ground', dmg: [14,14], special: 'r2_horizonte', text: 'Atraviesa a todos los enemigos en la trayectoria hasta el primer obstáculo.' }),
    S({ id: 'z2_llama', name: 'Llama espiritual', route: 'base', ap: 2, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [7,9], special: 'z2_llama', text: 'Aplica Quemadura durante dos turnos.' }),
    S({ id: 'z2_transmutacion', name: 'Transmutación espiritual', route: 'base', ap: 2, cd: 0, range: [1, 5], los: false, target: 'enemy', perTurn: 1, special: 'z2_transmutacion', text: 'Consume un estado negativo y lo transforma.' }),
    S({ id: 'z2_paso', name: 'Paso kitsune', route: 'base', ap: 2, cd: 0, range: [1, 3], los: false, target: 'cell', perTurn: 1, special: 'z2_paso', text: 'Salta a una casilla libre y ralentiza a los enemigos adyacentes.' }),
    S({ id: 'z2_nueve_caminos', name: 'Nueve caminos', route: 'aux', ap: 0, cd: 0, range: [1, 1], los: false, target: 'cell', perTurn: 1, special: 'z2_nueve_caminos', text: 'Da un paso gratuito tras transmutar después de Paso kitsune.' }),
    S({ id: 'z2_espejo', name: 'Espejo espiritual', route: 'boon', ap: 2, cd: 0, range: [0, 5], los: false, target: 'ally', special: 'z2_espejo', text: 'Purifica un estado compatible y otorga 6 de escudo.' }),
    S({ id: 'z2_maldicion', name: 'Maldición errante', route: 'boon', ap: 2, cd: 0, range: [1, 5], los: false, target: 'enemy', special: 'z2_maldicion', text: 'Traslada un estado negativo a otro enemigo conservando su duración.' }),
    S({ id: 'z2_fuego', name: 'Fuego ilusorio', route: 'boon', ap: 3, cd: 0, range: [1, 5], los: true, target: 'ground', dmg: [8,8], special: 'z2_fuego', text: 'Inflige daño y quema en radio uno.' }),
    S({ id: 'z2_fractura', name: 'Fractura espiritual', route: 'boon', ap: 3, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [10,10], special: 'z2_fractura', text: 'Aplica Vulnerabilidad durante un turno.' }),
    S({ id: 'z2_danza', name: 'Danza de los espíritus', route: 'boon', ap: 2, cd: 0, range: [1, 3], los: false, target: 'cell', special: 'z2_danza', text: 'Salta y prolonga los estados compatibles de los enemigos adyacentes.' }),
    S({ id: 'z2_eclipse', name: 'Eclipse espiritual', route: 'boon', ap: 4, cd: 0, range: [1, 5], los: false, target: 'ground', special: 'z2_eclipse', text: 'Transmuta un estado en hasta tres enemigos dentro de radio dos.' }),

    S({ id: 'b2_desgarrar', name: 'Desgarrar', route: 'base', ap: 2, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [9, 11], special: 'b2rend', text: 'Ataque cuerpo a cuerpo. Las garras amplían el ataque.' }),
    S({ id: 'b2_embestida', name: 'Embestida', route: 'base', ap: 2, cd: 0, range: [1, 3], los: false, target: 'ground', dmg: [6, 8], perTurn: 1, straight: true, special: 'b2charge', text: 'Avanza en línea recta e impacta al enemigo del destino.' }),
    S({ id: 'b2_sacrificio', name: 'Sacrificio', route: 'base', ap: 1, cd: 0, range: [0, 0], los: false, target: 'self', perTurn: 1, special: 'b2sacrifice', text: 'Sacrifica vida para mutar una región corporal.' }),
    S({ id: 'b2_mandibula', name: 'Mandíbula voraz', route: 'boon', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [12, 12], special: 'b2bite', text: 'Un impacto exitoso recupera 5 PV.' }),
    S({ id: 'b2_salto', name: 'Salto depredador', route: 'boon', ap: 2, cd: 0, range: [1, 3], los: false, target: 'cell', special: 'b2leap', text: 'Salta a una casilla libre. Con Piernas, inflige {6} de daño al aterrizar.' }),
    S({ id: 'b2_espinas', name: 'Espinas de sangre', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', special: 'b2thorns', text: 'Otorga 8 de escudo. Con Torso, el siguiente atacante sufre Sangrado.' }),
    S({ id: 'b2_rugido', name: 'Rugido abisal', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', special: 'b2roar', text: 'Provoca a enemigos cercanos. Con Torso, gana escudo por enemigo provocado.' }),
    S({ id: 'b2_hemorragia', name: 'Hemorragia voluntaria', route: 'boon', ap: 1, cd: 0, range: [0, 0], los: false, target: 'self', perTurn: 1, special: 'b2blood', text: 'Sacrifica 5 PV. El siguiente ataque directo suma {6} de daño.' }),
    S({ id: 'b2_catastrofe', name: 'Catástrofe corporal', route: 'boon', ap: 4, cd: 0, range: [0, 0], los: false, target: 'self', area: 2, dmg: [12, 12], special: 'b2catastrophe', text: 'Con dos mutaciones o más, inflige {12} de daño más {2} por región en radio 2.' }),

    S({ id: 'p2_disparo', name: 'Disparo arcano', route: 'base', ap: 2, cd: 0, range: [1, 6], los: true, target: 'enemy', dmg: [8, 10], special: 'p2shot', text: 'Dispara la primera bala del tambor ({8-10} de daño y su efecto: Ígnea quema, Glacial ralentiza, Voltaica salta a enemigos cercanos). Con el tambor vacío, disparo básico de {6-8}.' }),
    S({ id: 'p2_recarga', name: 'Recarga alquímica', route: 'base', ap: 1, cd: 0, perTurn: 1, range: [0, 0], los: false, target: 'self', special: 'p2reload', text: 'Carga las dos balas que elijas al final del tambor (máximo 4) y ganas 1 PM. Una vez por turno.' }),
    S({ id: 'p2_fusion', name: 'Fusión balística', route: 'base', ap: 3, cd: 0, perTurn: 1, range: [1, 5], los: true, target: 'enemy', special: 'p2fusion', text: 'Consume las dos primeras balas y desata su reacción alquímica sobre el objetivo. Una vez por turno.' }),
    S({ id: 'p2_camara', name: 'Cámara ardiente', route: 'boon', ap: 2, cd: 1, range: [0, 0], los: false, target: 'self', special: 'p2chamber', text: 'Toda tu munición pasa a ser Ígnea y tu siguiente fusión alcanza también a los enemigos pegados al objetivo.' }),
    S({ id: 'p2_giro', name: 'Giro de tambor', route: 'boon', ap: 1, cd: 0, range: [0, 0], los: false, target: 'self', special: 'p2spin', text: 'La primera bala pasa al último lugar del tambor.' }),
    S({ id: 'p2_paso', name: 'Paso de pólvora', route: 'boon', ap: 2, cd: 1, range: [1, 3], los: false, straight: true, target: 'cell', special: 'p2step', text: 'Avanzas hasta 3 casillas en línea recta (el camino debe estar libre) y cargas una bala elegida.' }),
    S({ id: 'p2_ruptura', name: 'Disparo de ruptura', route: 'boon', ap: 3, cd: 1, range: [1, 6], los: true, target: 'enemy', dmg: [14, 14], special: 'p2break', text: 'Rompe el escudo del objetivo, le hace {14} de daño y consume la primera bala (con su efecto).' }),
    S({ id: 'p2_reaccion', name: 'Reacción alquímica', route: 'boon', ap: 2, cd: 0, range: [1, 6], los: true, target: 'enemy', special: 'p2react', text: 'Aplica el efecto de la primera bala al objetivo sin consumirla.' }),
    S({ id: 'p2_ultima', name: 'Última palabra', route: 'boon', ap: 4, cd: 2, range: [1, 6], los: true, target: 'enemy', special: 'p2last', text: 'Vacía el tambor sobre el objetivo: {5} de daño por bala, cada una con su efecto.' }),
    S({ id: 'p2_inicial', name: 'Improvisación arcana', route: 'aux', ap: 0, cd: 0, range: [0, 0], los: false, target: 'self', special: 'p2init', text: 'Eliges tus dos balas iniciales del combate (una vez por combate, sin coste).' }),
    S({ id: 'p2_fantasma', name: 'Fantasma del gatillo', route: 'temp', ap: 0, cd: 0, range: [1, 2], los: false, target: 'cell', special: 'p2ghost', text: 'Tras una fusión: te desplazas hasta 2 casillas ignorando el placaje.' }),
    // ---------- Tejedora de Esferas 2.0: billar táctico (ver core/combat/astral.ts; parámetros en ASTRAL) ----------
    S({ id: 'o2_pulso', name: 'Pulso astral', route: 'base', ap: 2, cd: 0, range: [1, 5], los: true, target: 'ground', dmg: [7, 9], special: 'o2pulse', orbTurns: 3, text: 'Daña al enemigo ({7-9}) y genera una esfera en una casilla libre pegada a él; sobre una casilla vacía, la esfera aparece allí. Máximo 3 esferas, duran 3 turnos propios.' }),
    S({ id: 'o2_impulso', name: 'Impulso cinético', route: 'base', ap: 2, cd: 0, range: [1, 6], los: false, target: 'ground', special: 'o2push', text: 'Elige una casilla alineada con una de tus esferas: la esfera avanza hacia ella hasta 4 casillas, atravesando enemigos ({6} de daño a cada uno). Si choca con otra esfera tuya, estallan.' }),
    S({ id: 'o2_colapso', name: 'Colapso gravitatorio', route: 'base', ap: 2, cd: 0, range: [1, 5], los: false, target: 'ground', special: 'o2collapse', text: 'Consume una de tus esferas: atrae una casilla a los enemigos a 2 o menos y hace {8} de daño a su alrededor.' }),
    S({ id: 'o2_rebote', name: 'Rebote astral', route: 'boon', ap: 2, cd: 1, range: [1, 8], los: false, target: 'ground', special: 'o2bounce', text: 'Lanza en diagonal una de tus esferas: recorre 6 casillas rebotando hasta dos veces en paredes y obstáculos ({6} de daño a cada enemigo atravesado).' }),
    S({ id: 'o2_singularidad', name: 'Singularidad', route: 'boon', ap: 3, cd: 2, range: [2, 5], los: true, target: 'ground', special: 'o2well', text: 'Un pozo gravitatorio: enemigos y esferas tuyas a 3 casillas o menos se acercan una casilla (las esferas pueden chocar). {5} de daño a los enemigos pegados al centro.' }),
    S({ id: 'o2_intercambio', name: 'Intercambio dimensional', route: 'boon', ap: 2, cd: 1, range: [1, 6], los: false, target: 'ground', special: 'o2swap', text: 'Cambias tu posición con una de tus esferas (sin placaje).' }),
    S({ id: 'o2_fragmentacion', name: 'Fragmentación', route: 'boon', ap: 3, cd: 1, range: [1, 6], los: false, target: 'ground', special: 'o2shards', text: 'Consume una de tus esferas: cuatro fragmentos salen en cruz y golpean al primer enemigo de cada lado ({7} de daño, hasta 4 casillas).' }),
    S({ id: 'o2_orbita', name: 'Órbita letal', route: 'boon', ap: 2, cd: 0, perTurn: 1, range: [0, 0], los: false, target: 'self', special: 'o2orbit', text: 'Tu esfera más cercana (o una nueva) pasa a orbitarte: te acompaña y, al empezar tu turno, hace {6} de daño a los enemigos pegados a ti.' }),
    S({ id: 'o2_supernova', name: 'Supernova', route: 'boon', ap: 4, cd: 2, range: [0, 0], los: false, target: 'self', special: 'o2nova', text: 'Todas tus esferas estallan ({12} de daño a su casilla y alrededor). Un enemigo recibe como mucho dos explosiones.' }),
    // ---------- Arquitecto Rúnico 2.0: circuitos (ver core/combat/circuits.ts; parámetros en CIRCUIT) ----------
    S({ id: 'a2_inscripcion', name: 'Inscripción rúnica', route: 'base', ap: 2, cd: 0, range: [1, 4], los: true, target: 'ground', special: 'a2node', nodeTurns: 3, text: 'Coloca un nodo durante 3 turnos propios (máximo 4: el quinto sustituye al más antiguo). Los nodos alineados a 4 casillas o menos, sin obstáculos entre ellos, se conectan.' }),
    S({ id: 'a2_lanza', name: 'Lanza conductora', route: 'base', ap: 2, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [8, 10], special: 'a2lance', netMode: true, text: 'Sobre un enemigo: {8-10} de daño. Sobre un nodo propio: {6} de daño a cada enemigo sobre su red conectada.' }),
    S({ id: 'a2_bastion', name: 'Bastión rúnico', route: 'base', ap: 2, cd: 0, perTurn: 1, range: [0, 4], los: true, target: 'ally', shield: 8, special: 'a2bastion', netMode: true, text: 'Sobre ti o un aliado: 8 de escudo. Sobre un nodo propio: 6 de escudo a cada aliado sobre su red conectada. Una vez por turno.' }),
    S({ id: 'a2_pulso', name: 'Pulso gravitatorio', route: 'boon', ap: 2, cd: 1, range: [0, 6], los: false, target: 'ground', special: 'a2pulse', needNode: true, text: 'Elige un nodo propio: los enemigos a 2 casillas o menos se acercan una casilla hacia él (élites y jefes resisten).' }),
    S({ id: 'a2_sobrecarga', name: 'Sobrecarga', route: 'boon', ap: 3, cd: 2, range: [0, 6], los: false, target: 'ground', special: 'a2overload', needNode: true, text: 'Destruye los nodos de la red elegida: cada uno estalla ({12} de daño a 1 casilla). Un enemigo recibe como mucho dos explosiones.' }),
    S({ id: 'a2_transposicion', name: 'Transposición rúnica', route: 'boon', ap: 2, cd: 1, range: [1, 12], los: false, target: 'ground', special: 'a2swap', needNode: true, text: 'Te teletransportas a un nodo propio que no tenga a nadie encima.' }),
    S({ id: 'a2_ciudadela', name: 'Ciudadela', route: 'boon', ap: 3, cd: 2, range: [0, 6], los: false, target: 'ground', special: 'a2citadel', needNode: true, text: 'Los aliados sobre la red elegida reciben 10 de escudo y el siguiente impacto que reciban se reduce en 2.' }),
    S({ id: 'a2_sello', name: 'Sello de inercia', route: 'boon', ap: 2, cd: 1, range: [0, 6], los: false, target: 'ground', special: 'a2seal', needNode: true, text: 'Durante una ronda, el primer enemigo que cruce la red elegida recibe {5} de daño y pierde 1 PM.' }),
    S({ id: 'a2_prisma', name: 'Prisma rúnico', route: 'boon', ap: 2, cd: 0, perTurn: 1, range: [0, 6], los: false, target: 'ground', special: 'a2prism', needNode: true, text: 'Convierte un nodo propio en prisma: puede conectarse también en diagonal (mismo límite de distancia, respetando obstáculos).' }),
    S({ id: 'a2_recolocar', name: 'Reposicionar nodo', route: 'aux', ap: 0, cd: 0, perTurn: 2, range: [1, 4], los: true, target: 'ground', special: 'a2move', text: 'Elige un nodo propio y muévelo dentro del alcance de Inscripción rúnica. Conserva sus propiedades.' }),
    S({ id: 'r_glifo', name: 'Glifo fulminante', route: 'base', ap: 2, cd: 0, range: [1, 4], los: true, target: 'ground', dmg: [6, 8], special: 'glyph', text: 'Dibuja un glifo en la casilla durante 2 turnos. Si un enemigo lo pisa (o ya está encima), explota: daña y le quita 1 PM (Ralentizado 1 turno). Máximo 6 glifos.' }),
    S({ id: 'r_barrera', name: 'Barrera cinética', route: 'base', ap: 2, cd: 1, range: [0, 3], los: true, target: 'ally', shield: 12, status: { kind: 'kinetic', turns: 1 }, special: 'barrier', text: 'Da 12 de escudo a ti o a un aliado. Mientras le dure el escudo, quien le golpee cuerpo a cuerpo retrocede 1 casilla.' }),
    S({ id: 'r_lanza', name: 'Lanza de energía', route: 'base', ap: 2, cd: 0, perTurn: 2, range: [2, 5], los: true, target: 'enemy', dmg: [7, 9], armorIgnore: 2, text: 'Haz de luz enfocado: perfora la armadura del objetivo (ignora 2 puntos). Hasta 2 veces por turno.' }),
    S({ id: 'r_gravedad', name: 'Glifo de gravedad', route: 'boon', ap: 3, cd: 0, range: [1, 4], los: true, target: 'ground', dmg: [5, 7], special: 'gravglyph', text: 'Runa de 2×2 durante 2 turnos: el enemigo que empiece su turno dentro es atraído 1 casilla hacia su centro y sufre daño mágico.' }),
    S({ id: 'r_baluarte', name: 'Baluarte prismático', route: 'boon', ap: 3, cd: 0, range: [0, 3], los: true, target: 'ally', shield: 18, status: { kind: 'prism', turns: 2 }, special: 'barrier', text: 'Gran escudo de 18 a ti o a un aliado. Durante 2 turnos devuelve el 15% de todo el daño que reciba al atacante.' }),
    S({ id: 'r_pulsar', name: 'Pulsar rúnico', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', dmg: [4, 4], special: 'pulsar', text: 'Detona todos tus glifos: cada uno daña a los enemigos a 1 casilla y te da 3 de escudo.' }),
    S({ id: 'r_cercado', name: 'Cercado de púas', route: 'boon', ap: 3, cd: 0, range: [1, 3], los: true, target: 'ground', dmg: [6, 6], special: 'fence', text: 'Valla de 3 casillas de runas sólidas (perpendicular a ti) durante 2 turnos: nadie la atraviesa y el enemigo que empiece su turno pegado a ella sufre daño.' }),
    S({ id: 'r_inercia', name: 'Campo de inercia', route: 'boon', ap: 3, cd: 0, range: [2, 5], los: true, target: 'ground', special: 'inertia', text: 'Campo de 3×3 en la casilla elegida (a 2-5 casillas) durante 2 turnos: los aliados que empiecen su turno dentro ganan +1 PM y los enemigos pierden 1 PM.' }),
    S({ id: 'r_arquitectonico', name: 'Disparo arquitectónico', route: 'boon', ap: 3, cd: 0, range: [2, 5], los: true, target: 'ground', dmg: [10, 12], special: 'archshot', text: 'Proyectil pesado. Si impacta en una casilla con un glifo tuyo, el glifo también se activa (a su alrededor) sin gastarse.' }),
    S({ id: 'r_sello', name: 'Sello de anclaje', route: 'boon', ap: 2, cd: 0, range: [1, 4], los: true, target: 'enemy', status: { kind: 'rooted', turns: 2 }, extraStatus: { kind: 'anchor', turns: 2 }, text: 'Glifo flotante sobre un enemigo durante 2 turnos: queda Inmovilizado (0 PM) y recibe +4 de daño de tus hechizos.' }),
    S({ id: 'r_sobrecarga', name: 'Sobrecarga defensiva', route: 'boon', ap: 1, cd: 0, range: [0, 0], los: false, target: 'self', special: 'overload', text: 'Consume todo tu escudo: 4 de daño mágico por cada punto a los enemigos pegados a ti (máx. 50).' }),
    S({ id: 'r_matriz', name: 'Matriz de distorsión', route: 'boon', ap: 3, cd: 0, range: [1, 3], los: true, target: 'ground', dmg: [8, 8], special: 'matrix', text: 'Glifo mayor durante 3 turnos: cada enemigo que lo pise sufre daño y pierde 2 PA en su próximo turno. No se gasta.' }),
    S({ id: 'r_ciudadela', name: 'Ciudadela de cristal', route: 'boon', ap: 4, cd: 0, range: [0, 0], los: false, target: 'self', dmg: [6, 8], special: 'citadel', text: 'Fortaleza de cristal: 25 de escudo, inmune a estados alterados 1 turno y un Glifo fulminante en cada casilla libre pegada a ti.' }),
    S({ id: 'r_runa', name: 'Runa de poder', route: 'boon', ap: 2, cd: 0, range: [0, 4], los: true, target: 'ally', status: { kind: 'empower', turns: 2, stacks: 2 }, text: 'Grabas una runa en un aliado (o en ti): +2 de daño durante 2 turnos.' }),
    // --- v15: Pistolero Arcano (pólvora y magia, daño físico) ---
    S({ id: 'g_disparo', name: 'Disparo arcano', route: 'base', ap: 2, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [6, 8], gun: true, text: 'Disparo a distancia. Añade 1 carga al Cargador arcano.' }),
    S({ id: 'g_rebote', name: 'Tiro rebotado', route: 'base', ap: 3, cd: 0, range: [2, 4], los: true, target: 'enemy', dmg: [4, 6], gun: true, ricochet: 2, text: 'El disparo rebota a otro enemigo a 2 casillas o menos del primero, con el mismo daño. Añade 1 carga.' }),
    S({ id: 'g_recarga', name: 'Recarga acrobática', route: 'base', ap: 1, cd: 1, range: [0, 0], los: false, target: 'self', selfMp: 1, special: 'reload', text: 'Llenas el cargador (4 cargas: el próximo disparo es crítico seguro con daño elemental extra) y ganas 1 PM. Vuelve a estar lista en 2 turnos.' }),
    S({ id: 'g_abanico', name: 'Abanico de plomo', route: 'boon', ap: 3, cd: 0, range: [1, 1], los: false, straight: true, target: 'ground', cone: 2, dmg: [7, 9], push: 1, pushAll: true, gun: true, text: 'Perdigones a quemarropa: cono de 2 casillas que daña y empuja 1 casilla a todos.' }),
    S({ id: 'g_trazadora', name: 'Bala trazadora', route: 'boon', ap: 2, cd: 0, range: [2, 6], los: false, target: 'enemy', dmg: [3, 4], gun: true, status: { kind: 'mark', turns: 99 }, text: 'Proyectil guiado que ignora obstáculos y deja al enemigo Marcado (+2 de daño recibido) hasta que muera.' }),
    S({ id: 'g_rodilla', name: 'Disparo a la rodilla', route: 'boon', ap: 2, cd: 0, range: [2, 4], los: true, target: 'enemy', dmg: [4, 6], gun: true, status: { kind: 'rooted', turns: 1 }, text: 'Daña y deja al enemigo Inmovilizado (0 PM) en su próximo turno.' }),
    S({ id: 'g_danza', name: 'Danza de balas', route: 'boon', ap: 4, cd: 0, range: [0, 0], los: false, target: 'self', area: 1, square: true, fullArea: true, dmg: [6, 8], gun: true, text: 'Giras disparando a todos los enemigos pegados a ti (también en diagonal).' }),
    S({ id: 'g_mina', name: 'Mina de proximidad', route: 'boon', ap: 2, cd: 0, range: [1, 2], los: true, target: 'cell', snare: { dmg: 22, burn: 2 }, text: 'Trampa explosiva en una casilla libre: el enemigo que la pise sufre 22 de daño de fuego, se detiene y se quema 2 turnos.' }),
    S({ id: 'g_certero', name: 'Tiro certero a la cabeza', route: 'boon', ap: 4, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [14, 16], gun: true, critMul: 2, bonusVs: { kind: 'mark', dmg: 6 }, text: 'Disparo de alta precisión con el doble de probabilidad de crítico. +6 de daño contra enemigos Marcados (Bala trazadora).' }),
    S({ id: 'g_humo', name: 'Cortina de humo', route: 'boon', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', special: 'smoke', text: 'Nube de humo en tu casilla y las 4 de alrededor hasta tu próximo turno: quien esté dentro esquiva todos los ataques a distancia.' }),
    S({ id: 'g_plata', name: 'Balas de plata imbuidas', route: 'boon', ap: 3, cd: 0, range: [0, 0], los: false, target: 'self', buff: { kind: 'silver', turns: 2 }, text: 'Durante 2 turnos tus disparos ignoran por completo la armadura.' }),
    S({ id: 'g_gancho', name: 'Disparo de gancho', route: 'boon', ap: 3, cd: 0, range: [2, 5], los: true, target: 'ground', special: 'grapple', text: 'A un muro, brasero o enemigo grande: te arrastras junto a él. A un enemigo normal: lo atraes hasta ti.' }),
    S({ id: 'g_tambor', name: 'Sobrecarga de tambor', route: 'boon', ap: 5, cd: 0, range: [2, 4], los: true, target: 'enemy', dmg: [0, 0], special: 'drum', text: 'Descargas todo el cargador en una ráfaga: 10 de daño por cada carga (máx. 40) y lo vacías.' }),
    S({ id: 'g_bengala', name: 'Bengala arcana', route: 'boon', ap: 2, cd: 0, range: [2, 6], los: true, target: 'enemy', area: 1, dmg: [3, 4], element: 'fire', status: { kind: 'mark', turns: 2 }, text: 'Bengala en área 1: daño leve y deja Marcados (+2 de daño recibido) 2 turnos a todos los enemigos dentro.' }),
    S({ id: 'c_vida', name: 'Poción de curación', route: 'item', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', healPct: 0.35, text: 'Recuperas el 35% de tu vida.' }),
    S({ id: 'c_resu', name: 'Poción de resurrección', route: 'item', ap: 4, cd: 0, range: [1, 2], los: false, target: 'ally', revive: 0.4, text: 'Levanta a un aliado caído con el 40% de su vida. Apunta a su casilla.' }),
    S({ id: 'c_fuego', name: 'Bomba de fuego', route: 'item', ap: 3, cd: 0, range: [1, 4], los: true, target: 'ground', area: 1, dmg: [12, 16], status: { kind: 'burn', turns: 2 }, text: 'Se lanza a cualquier casilla, aunque esté vacía: explota en área 1 y quema 2 turnos.' }),
    S({ id: 'c_humo', name: 'Bomba de humo', route: 'item', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', selfMp: 2, buff: { kind: 'invis', turns: 2 }, text: 'Te vuelves invisible y ganas +2 PM para escapar.' }),
    // ---------- Bendiciones de clase: hechizos nuevos ----------
    S({ id: 'g_remolino', name: 'Remolino de acero', route: 'boon', ap: 4, cd: 2, range: [0, 0], los: false, target: 'enemy', area: 1, dmg: [10, 13], text: 'Golpea a todos los enemigos pegados a ti.' }),
    S({ id: 'g_carniceria', name: 'Carnicería', route: 'boon', ap: 4, cd: 2, range: [1, 1], los: false, target: 'enemy', dmg: [16, 20], selfDmgPct: 0.1, text: 'Golpe brutal que te cuesta el 10% de tu vida actual.' }),
    S({ id: 'g_muralla', name: 'Muralla viviente', route: 'boon', ap: 4, cd: 3, range: [0, 0], los: false, target: 'ally', area: 2, shield: 12, text: 'Escudo de 12 a ti y a los aliados a 2 casillas.' }),
    S({ id: 'g_carga', name: 'Carga', route: 'boon', ap: 3, cd: 2, range: [2, 4], los: true, target: 'enemy', dash: true, dmg: [9, 12], push: 1, text: 'Cargas contra el objetivo, lo golpeas y lo empujas.' }),
    S({ id: 'g_estandarte', name: 'Estandarte', route: 'boon', ap: 3, cd: 3, range: [0, 0], los: false, target: 'ally', area: 2, giveAp: 1, text: 'Tú y los aliados a 2 casillas ganáis 1 PA en el próximo turno.' }),
    S({ id: 'm_meteoro', name: 'Meteoro', route: 'boon', ap: 5, cd: 3, range: [3, 7], los: true, target: 'enemy', area: 1, dmg: [16, 20], status: { kind: 'burn', turns: 2 }, text: 'Cae del cielo en área 1 y quema.' }),
    S({ id: 'm_glaciar', name: 'Glaciar', route: 'boon', ap: 4, cd: 4, range: [1, 5], los: true, target: 'enemy', dmg: [6, 8], status: { kind: 'stun', turns: 1 }, text: 'Encierra al objetivo en hielo: pierde su turno (los élites y jefes son inmunes).' }),
    S({ id: 'm_rayo_cadena', name: 'Cadena de rayos', route: 'boon', ap: 4, cd: 2, range: [2, 6], los: true, target: 'enemy', area: 1, dmg: [9, 12], drainAp: 1, text: 'Salta a los pegados al objetivo y quita 1 PA.' }),
    S({ id: 'm_parpadeo', name: 'Parpadeo', route: 'boon', ap: 2, cd: 3, range: [1, 4], los: true, target: 'cell', teleport: true, text: 'Te teletransportas a una casilla libre.' }),
    S({ id: 'c_milagro', name: 'Milagro', route: 'boon', ap: 4, cd: 3, range: [0, 5], los: false, target: 'ally', heal: 26, text: 'Gran curación a un aliado (o a ti).' }),
    S({ id: 'c_martillo', name: 'Martillo celestial', route: 'boon', ap: 4, cd: 2, range: [1, 5], los: true, target: 'enemy', dmg: [12, 15], text: 'Un martillo de luz cae sobre el objetivo.' }),
    S({ id: 'c_santuario', name: 'Santuario', route: 'boon', ap: 4, cd: 3, range: [0, 0], los: false, target: 'ally', area: 2, shield: 14, heal: 6, text: 'Escudo de 14 y cura 6 a ti y a los aliados a 2 casillas.' }),
    S({ id: 'c_sacrificio', name: 'Sacrificio', route: 'boon', ap: 4, cd: 3, range: [1, 4], los: true, target: 'enemy', area: 1, dmg: [14, 18], selfDmgPct: 0.2, text: 'Das el 20% de tu vida para castigar un área.' }),
    S({ id: 'a_letal', name: 'Disparo letal', route: 'boon', ap: 4, cd: 0, range: [4, 8], los: true, target: 'enemy', dmg: [18, 22], crit: 10, text: 'El disparo más lejano y potente.' }),
    S({ id: 'a_abanico', name: 'Abanico', route: 'boon', ap: 3, cd: 0, range: [1, 4], los: true, target: 'enemy', area: 1, dmg: [7, 10], text: 'Varias flechas a la vez en área 1.' }),
    S({ id: 'a_campo', name: 'Campo de cepos', route: 'boon', ap: 2, cd: 0, range: [1, 5], los: true, target: 'cell', snare: { dmg: 12 }, text: 'Otro cepo oculto, más fuerte.' }),
    S({ id: 'a_halcon', name: 'Halcón', route: 'boon', ap: 3, cd: 0, range: [1, 2], los: true, target: 'cell', summon: { kind: 'halcon', name: 'Halcón', hpPct: 0.4, armor: 0, ap: 6, mp: 6, initiative: 18, spell: 'e_mordida' }, text: 'Un halcón rápido lucha a tu lado (uno a la vez).' }),
    S({ id: 'a_ignea', name: 'Flecha ígnea', route: 'boon', ap: 3, cd: 0, range: [2, 6], los: true, target: 'enemy', dmg: [5, 7], element: 'fire', status: { kind: 'burn', turns: 2 }, bonusVs: { kind: 'burn', dmg: 6 }, text: 'Una flecha en llamas que quema 2 turnos. +6 de daño si el objetivo ya arde.' }),
    S({ id: 'a_conmocion', name: 'Disparo conmocionante', route: 'boon', ap: 3, cd: 0, range: [1, 4], los: true, target: 'enemy', dmg: [4, 6], drainAp: 2, text: 'Aturde los sentidos: daña y quita 2 PA.' }),
    S({ id: 'p_frasco', name: 'Frasco tóxico', route: 'boon', ap: 3, cd: 2, range: [1, 4], los: true, target: 'enemy', area: 1, dmg: [3, 5], status: { kind: 'poison', turns: 3, stacks: 2 }, text: 'Envenena x2 en área 1 durante 3 turnos.' }),
    S({ id: 'p_degollar', name: 'Degollar', route: 'boon', ap: 4, cd: 2, range: [1, 1], los: false, target: 'enemy', dmg: [16, 21], crit: 15, text: 'Golpe letal cuerpo a cuerpo.' }),
    S({ id: 'p_debilidad', name: 'Señalar debilidad', route: 'boon', ap: 2, cd: 3, range: [1, 5], los: true, target: 'enemy', dmg: [2, 3], status: { kind: 'exposed', turns: 2, stacks: 4 }, extraStatus: { kind: 'mark', turns: 2 }, text: 'Marca y deja Expuesto (−4 de armadura) 2 turnos.' }),
    S({ id: 'p_danza', name: 'Danza de cuchillas', route: 'boon', ap: 3, cd: 2, range: [0, 0], los: false, target: 'enemy', area: 1, dmg: [9, 12], text: 'Golpea a todos los enemigos pegados a ti.' }),
    // ---------- Enemigos (Zona 1) ----------
    S({ id: 'e_golpe', name: 'Golpe', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [5, 7], text: '' }),
    S({ id: 'e_osario', name: 'Garra de osario', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [9, 12], text: '' }),
    S({ id: 'e_preparado', name: 'Disparo preparado', route: 'enemy', ap: 0, cd: 0, range: [1, 5], los: true, target: 'enemy', dmg: [12, 12], text: 'Dispara al primer héroe de la trayectoria anunciada.' }),
    S({ id: 'e_sentencia', name: 'Sentencia sepulcral', route: 'enemy', ap: 4, cd: 0, range: [1, 3], los: false, target: 'ground', dmg: [18, 22], text: 'Alcanza a los héroes en la línea anunciada.' }),
    S({ id: 'e_detonacion', name: 'Detonación inminente', route: 'enemy', ap: 0, cd: 0, range: [0, 0], los: false, target: 'ground', dmg: [14, 14], element: 'fire', text: 'Explota en las casillas adyacentes y consume a la calavera.' }),
    S({ id: 'e_ritual', name: 'Ritual prohibido', route: 'enemy', ap: 2, cd: 0, range: [1, 5], los: false, target: 'cell', text: 'Resucita a un enemigo común con un 25% de sus PV máximos.' }),
    S({ id: 'e_oseo', name: 'Estallido de huesos', route: 'enemy', ap: 3, cd: 0, range: [0, 0], los: false, target: 'ground', dmg: [8, 10], text: 'Alcanza a todos los héroes cercanos.' }),
    S({ id: 'e_monstruoso', name: 'Aplastamiento monstruoso', route: 'enemy', ap: 4, cd: 0, range: [0, 0], los: false, target: 'ground', dmg: [16, 20], text: 'Golpea en las casillas anunciadas de radio dos.' }),
    S({ id: 'e_tajo', name: 'Tajo sepulcral', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [8, 10], text: '' }),
    // Q1: habilidades exclusivas de jefe algo más dañinas (compensan las runas); las compartidas con enemigos comunes no cambian
    S({ id: 'e_maldicion', name: 'Maldición del Prior', route: 'enemy', ap: 3, cd: 0, range: [2, 7], los: true, target: 'enemy', dmg: [7, 10], status: { kind: 'mark', turns: 2 }, text: '' }),
    S({ id: 'e_barrido', name: 'Barrido del coloso', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', area: 1, dmg: [11, 14], text: '' }),
    S({ id: 'e_llama', name: 'Llama hereje', route: 'enemy', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [4, 6], status: { kind: 'burn', turns: 2 }, text: '' }),
    S({ id: 'e_toque', name: 'Toque helado', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [7, 9], status: { kind: 'mark', turns: 1 }, text: '' }),
    S({ id: 'e_escudo', name: 'Corteza protectora', route: 'enemy', ap: 2, cd: 2, range: [1, 4], los: true, target: 'ally', shield: 10, text: '' }),
    S({ id: 'e_avivar', name: 'Avivar las brasas', route: 'enemy', ap: 2, cd: 2, range: [1, 4], los: true, target: 'ally', giveAp: 2, text: '' }),
    S({ id: 'e_b_colmillos', name: 'Colmillos de zarza', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [6, 8], element: 'poison', status: { kind: 'poison', turns: 3 }, text: 'Deja un charco tóxico si la víctima ya estaba envenenada.' }),
    S({ id: 'e_b_telarana', name: 'Telaraña', route: 'enemy', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [4, 6], status: { kind: 'slow', turns: 1, stacks: 2 }, text: 'Quita 2 PM durante un turno.' }),
    S({ id: 'e_b_red', name: 'Red de zarza', route: 'enemy', ap: 3, cd: 0, range: [1, 5], los: true, target: 'ground', text: 'Inmoviliza al primer héroe que entra. Dura dos rondas.' }),
    S({ id: 'e_b_raices', name: 'Raíces emergentes', route: 'enemy', ap: 3, cd: 0, range: [0, 0], los: false, target: 'ground', dmg: [12, 15], text: 'Brota en la cruz anunciada e inmoviliza.' }),
    S({ id: 'e_b_acecho', name: 'Salto de acecho', route: 'enemy', ap: 3, cd: 3, range: [1, 5], los: true, target: 'enemy', dmg: [14, 16], text: 'Se cancela con dos aliados adyacentes, fuera de alcance o al romper la línea de visión.' }),
    S({ id: 'e_b_vinculo', name: 'Vínculo de savia', route: 'enemy', ap: 2, cd: 0, range: [1, 4], los: false, target: 'ally', text: 'Cura 5 PV al inicio del turno del aliado durante dos rondas y a distancia 4.' }),
    S({ id: 'e_b_mordida', name: 'Mordida del alfa', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [10, 13], text: '' }),
    S({ id: 'e_b_aullido', name: 'Aullido de manada', route: 'enemy', ap: 2, cd: 0, range: [0, 0], los: false, target: 'self', text: 'Los lobos aliados ganan 1 PM y 3 de daño en su próximo turno.' }),
    S({ id: 'e_b_presa', name: 'Presa de la manada', route: 'enemy', ap: 2, cd: 0, range: [1, 5], los: true, target: 'enemy', text: 'Los lobos priorizan al héroe marcado durante dos rondas.' }),
    S({ id: 'e_b_caceria', name: 'Cacería del alfa', route: 'enemy', ap: 4, cd: 0, range: [1, 5], los: true, target: 'ground', dmg: [16, 20], text: 'Embestida por la línea anunciada.' }),
    S({ id: 'e_b_reina', name: 'Colmillos de la reina', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [9, 12], element: 'poison', status: { kind: 'poison', turns: 3 }, text: '' }),
    S({ id: 'e_b_nido', name: 'Nido de zarza', route: 'enemy', ap: 2, cd: 0, range: [1, 3], los: true, target: 'ground', text: 'Nido destruible. La segunda ronda genera maleza y la tercera eclosiona.' }),
    S({ id: 'e_b_asfixiante', name: 'Red asfixiante', route: 'enemy', ap: 3, cd: 0, range: [1, 5], los: true, target: 'ground', dmg: [8, 10], text: 'Inflige daño e inmoviliza en el área anunciada.' }),
    S({ id: 'e_b_eclosion', name: 'Eclosión masiva', route: 'enemy', ap: 4, cd: 0, range: [0, 0], los: false, target: 'self', text: 'Activa los nidos que ya generaron maleza.' }),
    S({ id: 'e_b_hongo_menor', name: 'Golpe de hongo menor', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [4, 6], text: '' }),
    S({ id: 'e_mordida', name: 'Mordida', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [7, 9], text: '' }),
    S({ id: 'e_telarana', name: 'Telaraña', route: 'enemy', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [4, 6], status: { kind: 'slow', turns: 2, stacks: 2 }, text: '' }),
    S({ id: 'e_espora', name: 'Esporas', route: 'enemy', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [3, 5], status: { kind: 'poison', turns: 3, stacks: 2 }, text: '' }),
    S({ id: 'e_raiz', name: 'Golpe de raíz', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [10, 13], text: '' }),
    S({ id: 'e_latigo', name: 'Látigo de zarzas', route: 'enemy', ap: 3, cd: 0, range: [2, 6], los: true, target: 'enemy', dmg: [9, 12], status: { kind: 'slow', turns: 2, stacks: 1 }, text: '' }),
    S({ id: 'e_aplastar', name: 'Aplastar', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', area: 1, dmg: [12, 15], text: '' }),
    S({ id: 'e_c_bola', name: 'Bola de ceniza', route: 'enemy', ap: 3, cd: 0, range: [2, 6], los: true, target: 'enemy', dmg: [8, 10], element: 'fire', status: { kind: 'burn', turns: 2 }, area: 1, areaPct: 1, text: '' }),
    S({ id: 'e_c_incendio', name: 'Incendio provocado', route: 'enemy', ap: 3, cd: 2, range: [2, 6], los: true, target: 'ground', area: 1, text: 'En el próximo turno incendia el área anunciada. El terreno ardiente se funde.' }),
    S({ id: 'e_c_ruptura', name: 'Ruptura volcánica', route: 'enemy', ap: 3, cd: 3, range: [1, 3], los: true, target: 'ground', dmg: [14, 17], element: 'fire', text: 'Golpea la cruz anunciada en el próximo turno e incendia sus casillas.' }),
    S({ id: 'e_c_arma', name: 'Arma incandescente', route: 'enemy', ap: 3, cd: 2, range: [1, 4], los: true, target: 'ally', text: 'El próximo ataque del aliado inflige 4 de daño adicional y aplica Quemadura.' }),
    S({ id: 'e_c_coraza', name: 'Coraza reforzada', route: 'enemy', ap: 3, cd: 2, range: [1, 4], los: true, target: 'ally', text: 'Proporciona 12 de escudo al aliado.' }),
    S({ id: 'e_c_proyectil', name: 'Proyectil de ceniza', route: 'enemy', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [6, 8], element: 'fire', status: { kind: 'burn', turns: 2 }, text: '' }),
    S({ id: 'e_c_municion', name: 'Munición explosiva', route: 'enemy', ap: 4, cd: 2, range: [1, 6], los: true, target: 'ground', dmg: [12, 14], element: 'fire', area: 1, text: 'En el próximo turno impacta en el área anunciada e incendia sus casillas.' }),
    S({ id: 'e_c_hachazo', name: 'Hachazo calcinado', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [13, 16], text: '' }),
    S({ id: 'e_c_barrido', name: 'Barrido devastador', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'ground', dmg: [10, 13], text: 'Golpea tres casillas delante del Verdugo.' }),
    S({ id: 'e_c_quebranto', name: 'Quebrantamiento', route: 'enemy', ap: 4, cd: 0, range: [1, 4], los: true, target: 'ground', dmg: [18, 22], text: 'Golpea la línea anunciada, rompe la cobertura destructible e incendia el suelo.' }),
    S({ id: 'e_c_ejecucion', name: 'Ejecución', route: 'enemy', ap: 4, cd: 0, range: [0, 0], los: false, target: 'ground', dmg: [22, 26], text: 'Al bajar del 35 % de vida, prepara un golpe en la casilla del héroe más herido.' }),
    S({ id: 'e_c_llama', name: 'Llama inquisitorial', route: 'enemy', ap: 3, cd: 0, range: [2, 6], los: true, target: 'enemy', dmg: [10, 13], element: 'fire', status: { kind: 'burn', turns: 2 }, text: '' }),
    S({ id: 'e_c_condena', name: 'Condena ardiente', route: 'enemy', ap: 2, cd: 0, range: [1, 6], los: true, target: 'enemy', text: 'Durante dos rondas, la Quemadura inflige 3 de daño periódico adicional.' }),
    S({ id: 'e_c_propagacion', name: 'Propagación infernal', route: 'enemy', ap: 3, cd: 0, range: [1, 6], los: true, target: 'enemy', text: 'Aplica Quemadura a los héroes adyacentes al objetivo en llamas.' }),
    S({ id: 'e_c_juicio', name: 'Juicio de ceniza', route: 'enemy', ap: 4, cd: 3, range: [0, 0], los: false, target: 'ground', dmg: [14, 18], element: 'fire', text: 'Detona hasta seis casillas anunciadas y las devuelve a su estado normal.' }),
    S({ id: 'e_c_nucleo', name: 'Núcleo inestable', route: 'enemy', ap: 0, cd: 0, range: [0, 0], los: false, target: 'ground', dmg: [10, 10], element: 'fire', text: 'Al comenzar la próxima ronda, explota y activa las Salamandras que alcanza.' }),
    S({ id: 'e_dentellada', name: 'Dentellada ardiente', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [8, 10], status: { kind: 'burn', turns: 2 }, text: '' }),
    S({ id: 'e_espadazo', name: 'Espadazo', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [11, 14], text: '' }),
    S({ id: 'e_bola', name: 'Bola de ceniza', route: 'enemy', ap: 3, cd: 0, range: [2, 6], los: true, target: 'enemy', area: 1, dmg: [8, 10], status: { kind: 'burn', turns: 2 }, text: '' }),
    S({ id: 'e_escoria', name: 'Puño de escoria', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [13, 16], text: '' }),
    S({ id: 'e_pira', name: 'Pira real', route: 'enemy', ap: 3, cd: 0, range: [2, 7], los: true, target: 'enemy', dmg: [11, 14], status: { kind: 'burn', turns: 3 }, text: '' }),
    S({ id: 'e_cataclismo', name: 'Cataclismo', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', area: 1, dmg: [17, 21], text: '' }),
    S({ id: 'e_mordisco', name: 'Mordisco', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [3, 5], lifesteal: 0.5, text: '' }),
    S({ id: 'e_flecha', name: 'Flecha de hueso', route: 'enemy', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [5, 7], text: '' }),
    S({ id: 'e_savia', name: 'Savia curativa', route: 'enemy', ap: 2, cd: 2, range: [1, 4], los: true, target: 'ally', heal: 14, text: '' }),
    S({ id: 'e_vendaje', name: 'Vendas pútridas', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [6, 8], status: { kind: 'slow', turns: 1, stacks: 1 }, text: '' }),
    S({ id: 'e_garra', name: 'Garra de piedra', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [7, 9], text: '' }),
    S({ id: 'e_pala', name: 'Palada', route: 'enemy', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [5, 7], text: '' }),
    S({ id: 'e_espinas', name: 'Latigazo de espinas', route: 'enemy', ap: 3, cd: 0, range: [1, 2], los: true, target: 'enemy', dmg: [7, 9], status: { kind: 'poison', turns: 2, stacks: 1 }, text: '' }),
    S({ id: 'e_zarpa', name: 'Zarpa sombría', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [9, 11], crit: 15, text: '' }),
    S({ id: 'e_martillo', name: 'Martillo de forja', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [10, 13], text: '' }),
    S({ id: 'e_ascua', name: 'Escupir ascuas', route: 'enemy', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [6, 8], status: { kind: 'burn', turns: 2 }, text: '' }),
    S({ id: 'e_lamento', name: 'Lamento', route: 'enemy', ap: 3, cd: 0, range: [2, 6], los: true, target: 'enemy', area: 1, dmg: [8, 11], drainAp: 1, text: '' }),
    S({ id: 'e_saeta', name: 'Saeta del cazador', route: 'enemy', ap: 3, cd: 0, range: [2, 7], los: true, target: 'enemy', dmg: [10, 14], status: { kind: 'mark', turns: 1 }, text: '' }),
    S({ id: 'e_fundir', name: 'Colada de metal', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', area: 1, dmg: [15, 18], status: { kind: 'burn', turns: 2 }, text: '' }),
    S({ id: 'e_a_corte', name: 'Corte del vacío', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [10, 13], text: '' }),
    S({ id: 'e_a_rayo', name: 'Rayo abisal', route: 'enemy', ap: 3, cd: 0, range: [2, 6], los: true, target: 'enemy', dmg: [10, 12], element: 'shadow', text: 'Consume las cargas de Mirada: +3 de daño por carga.' }),
    S({ id: 'e_a_mandibula', name: 'Mandíbula abisal', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [14, 17], lifesteal: 0.4, text: '' }),
    S({ id: 'e_a_pulso', name: 'Pulso del vacío', route: 'enemy', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [8, 10], element: 'shadow', status: { kind: 'slow', turns: 1, stacks: 1 }, text: '' }),
    S({ id: 'e_a_aceleracion', name: 'Aceleración', route: 'enemy', ap: 2, cd: 2, range: [1, 4], los: false, target: 'ally', text: 'Concede 2 PA al aliado en su turno siguiente.' }),
    S({ id: 'e_a_barrera', name: 'Barrera abisal', route: 'enemy', ap: 2, cd: 2, range: [1, 4], los: false, target: 'ally', shield: 12, text: '' }),
    S({ id: 'e_a_mordisco', name: 'Mordisco infeccioso', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [8, 11], lifesteal: 0.3, text: 'La tercera carga de Infección inflige 10 de daño y abre una fractura.' }),
    S({ id: 'e_a_impacto', name: 'Impacto rúnico', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [15, 18], area: 1, areaPct: 1, text: '' }),
    S({ id: 'e_a_espada', name: 'Espada del Vacío', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [15, 18], text: '' }),
    S({ id: 'e_a_garra', name: 'Garra de runas', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [12, 15], text: '' }),
    S({ id: 'e_a_reflejo', name: 'Garra del reflejo', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [5, 7], text: '' }),
    S({ id: 'e_a_salto', name: 'Salto del vacío', route: 'enemy', ap: 3, cd: 2, range: [1, 5], los: false, target: 'enemy', dmg: [12, 15], text: '' }),
    S({ id: 'e_a_devoracion', name: 'Devoración', route: 'enemy', ap: 3, cd: 3, range: [1, 1], los: false, target: 'enemy', dmg: [10, 12], text: '' }),
    S({ id: 'e_a_ruptura', name: 'Ruptura', route: 'enemy', ap: 3, cd: 0, range: [2, 5], los: true, target: 'enemy', dmg: [12, 15], text: '' }),
    S({ id: 'e_a_colapso', name: 'Colapso', route: 'enemy', ap: 4, cd: 0, range: [0, 0], los: false, target: 'enemy', dmg: [20, 24], text: '' }),
    S({ id: 'e_a_espejo', name: 'Espejo abisal', route: 'enemy', ap: 4, cd: 0, range: [0, 0], los: false, target: 'enemy', text: '' }),
    S({ id: 'e_a_imitar', name: 'Imitación', route: 'enemy', ap: 3, cd: 0, range: [0, 0], los: false, target: 'enemy', text: '' }),
    S({ id: 'e_vacio', name: 'Rayo del vacío', route: 'enemy', ap: 3, cd: 0, range: [2, 6], los: true, target: 'enemy', dmg: [10, 13], status: { kind: 'slow', turns: 1, stacks: 1 }, text: '' }),
    S({ id: 'e_mirada', name: 'Mirada abisal', route: 'enemy', ap: 3, cd: 0, range: [2, 7], los: true, target: 'enemy', dmg: [7, 9], status: { kind: 'mark', turns: 2 }, text: '' }),
    S({ id: 'e_mordaza', name: 'Mordaza del abismo', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [12, 15], lifesteal: 0.4, text: '' }),
    S({ id: 'e_devorar', name: 'Devorar runas', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', area: 1, dmg: [19, 24], drainAp: 1, text: '' }),
    S({ id: 'e_eco', name: 'Eco de los caídos', route: 'enemy', ap: 3, cd: 0, range: [2, 7], los: true, target: 'enemy', area: 1, dmg: [12, 16], status: { kind: 'mark', turns: 1 }, text: '' }),
    S({ id: 'e_zarpazo', name: 'Zarpazo pútrido', route: 'enemy', ap: 3, cd: 0, range: [1, 1], los: false, target: 'enemy', dmg: [6, 8], status: { kind: 'poison', turns: 3, stacks: 1 }, text: '' }),
  ].map((d) => [d.id, d]),
);

// Elemento del daño según la ruta (o el hechizo, en los enemigos).
const ROUTE_ELEMENT: Record<string, Element> = { fuego: 'fire', hielo: 'ice', veneno: 'poison', luz: 'holy', penitencia: 'holy', juicio: 'holy',  };
const SPELL_ELEMENT: Record<string, Element> = {
  chispa: 'fire', castigo: 'holy', c_fuego: 'fire', m_meteoro: 'fire', m_glaciar: 'ice', c_martillo: 'holy', c_sacrificio: 'holy', p_frasco: 'poison', p_debilidad: 'shadow',
  e_maldicion: 'shadow', e_toque: 'shadow', e_zarpazo: 'poison', e_llama: 'fire', e_mordisco: 'shadow', e_espora: 'poison', e_latigo: 'poison',
  e_dentellada: 'fire', e_bola: 'fire', e_pira: 'fire', e_cataclismo: 'fire',
  e_espinas: 'poison', e_zarpa: 'shadow', e_ascua: 'fire', e_lamento: 'shadow', e_fundir: 'fire', e_vacio: 'shadow', e_mirada: 'shadow', e_mordaza: 'shadow', e_devorar: 'shadow', e_eco: 'shadow',
};
for (const d of Object.values(SPELLS)) d.element = SPELL_ELEMENT[d.id] ?? ROUTE_ELEMENT[d.route];
SPELLS.flecha_hielo!.element = 'ice';

// ---------------------------------------------------------------------------
// v12: daño plano. Sin dados: cada hechizo hace un daño fijo (la media de su antiguo rango).
// Los hechizos de los héroes (y aliados) hacen el doble; los de los enemigos se quedan igual.
// El potenciado pasa de % a daño plano (+1 por cada 10% antiguo).
// ---------------------------------------------------------------------------
export const HERO_DMG_MULT = 2;
/**
 * Textos de las clases rediseñadas: «{6}» o «{8-10}» es un daño del diseño y se muestra en la escala de héroe (fijo: la
 * media por HERO_DMG_MULT), igual que el daño de los hechizos. Así el texto coincide con lo que hace el motor.
 */
export const heroText = (t: string): string => t.replace(/\{(\d+)(?:-(\d+))?\}/g, (_, a: string, b?: string) => String(Math.max(1, Math.round((b ? (+a + +b) / 2 : +a) * HERO_DMG_MULT))));
const fixed = (r: readonly [number, number], m: number): [number, number] => { const v = Math.max(1, Math.round(((r[0] + r[1]) / 2) * m)); return [v, v]; };
const flatEmpower = (b: SpellDef['buff']): SpellDef['buff'] => (b?.kind === 'empower' && b.stacks ? { ...b, stacks: Math.max(1, Math.round(b.stacks / 10)) } : b);
for (const d of Object.values(SPELLS)) {
  const m = d.route === 'enemy' ? 1 : HERO_DMG_MULT;
  if (d.dmg) d.dmg = fixed(d.dmg, m);
  if (d.followUp) d.followUp = { ...d.followUp, dmg: fixed(d.followUp.dmg, m) };
  if (d.detonate) d.detonate = { ...d.detonate, dmg: fixed(d.detonate.dmg, m) };
  if (d.sphereHit) d.sphereHit = { ...d.sphereHit, dmg: fixed(d.sphereHit.dmg, m) };
  if (d.consume) d.consume = { ...d.consume, per: d.consume.per * m };
  if (d.furyScale) d.furyScale *= m;
  if (d.snare) d.snare = { ...d.snare, dmg: d.snare.dmg * m };
  d.buff = flatEmpower(d.buff);
  if (d.text.includes('{')) d.text = heroText(d.text);
  d.selfBuff2 = flatEmpower(d.selfBuff2);
}

/** Texto de un daño fijo («12») o de un rango si alguna mejora lo deja desigual («10-12»). */
export const dmgText = (r: readonly [number, number]): string => (r[0] === r[1] ? `${r[0]}` : `${r[0]}-${r[1]}`);
