// Tipos del estado del juego. Todo es JSON plano: guardar = JSON.stringify.
import type { RngBox } from './rng';

export interface Pos {
  x: number;
  y: number;
}

export type Team = 'hero' | 'enemy';
/** empower: +daño (stacks = %); reach: +alcance; invis: no se le puede apuntar; exposed: -armadura (stacks). */
export type StatusKind = 'abyssInfection' | 'burn' | 'poison' | 'slow' | 'stun' | 'mark' | 'empower' | 'reach' | 'invis' | 'exposed' | 'charm'
  | 'vuln' | 'bleed' | 'hobble' | 'guarded' | 'deathmark' | 'verdugo' | 'frenzy' | 'orbita' | 'chained'
  // v15: Arquitecto Rúnico y Pistolero Arcano
  | 'rooted' | 'anchor' | 'silver' | 'smoke' | 'immune' | 'kinetic' | 'prism'
  // G3.2: manifestaciones que se desvanecen solas al acabarse
  | 'fading'
  // Runas: estados nuevos (ver core/statuses.ts)
  | 'chill' | 'frozen' | 'weak' | 'corrupt' | 'doom' | 'resonance' | 'regen' | 'haste' | 'ward'
  // Arquitecto 2.0: Ciudadela reduce el siguiente impacto
  | 'brace';
export type ClassId = 'guerrero' | 'mago' | 'clerigo' | 'picaro' | 'arquero' | 'zorro' | 'esferas' | 'carcelero' | 'acechador' | 'barbaro' | 'arquitecto' | 'pistolero';

export interface StatusState {
  /** Estado residual de Dualidad espiritual, excluido de nuevas transmutaciones. */
  alchemyResidual?: boolean;
  turns: number;
  stacks: number;
  /** unidad que aplicó el estado (Encantado, Marca de la muerte, Guardián, Verdugo…) */
  from?: number;
  /** Cadenas vinculantes: la otra unidad encadenada */
  link?: number;
}

export type Element = 'fire' | 'ice' | 'poison' | 'shadow' | 'holy';

export interface SpellSlot {
  id: string;
  cd: number;
  /** runa engarzada */
  imbue?: 'fuego' | 'vampiro' | 'veneno';
  /** mejoras elegidas al subir de nivel (ids de UPGRADES) */
  ups?: string[];
  /** consumibles: usos que quedan (sin definir = hechizo normal) */
  charges?: number;
  /** acción temporal (Recorrer la cadena, Tomar la linterna): desaparece cuando deja de servir */
  temp?: boolean;
  /** veces que se ha lanzado en este turno */
  uses?: number;
  /** el próximo lanzamiento no cuesta PA (Impulso espiritual tras rematar) */
  free?: boolean;
}

export interface ShadowAttack {
  spell: string;
  offset: Pos;
  damage: [number, number];
  bleed: number;
  double: boolean;
  armorIgnore?: number;
  crit?: number;
  critMul?: number;
}

export interface ShadowEcho {
  id: number;
  pos: Pos;
  turns: number;
  decoy?: boolean;
  attack?: ShadowAttack;
}

export type MutationRegion = 'brazos' | 'piernas' | 'torso' | 'corazon';

export interface MetamorphosisState {
  levels: Partial<Record<MutationRegion, 1 | 2>>;
  regen?: number;
  blood?: boolean;
  thorns?: boolean;
  titan?: boolean;
  heartAp?: boolean;
  /** VS.HERO.01: Avatar del Abismo ya despertado en este combate (sus +2 PA máximos se aplican una sola vez) */
  avatar?: boolean;
  /** VS.HERO.01: ya se devolvieron los 2 PA por sacrificar las cuatro partes en un mismo turno */
  fullSacrifice?: boolean;
  retaliation?: { round: number; count: number };
  /** Estado del turno en curso. `sacrificed`: partes sacrificadas este turno; `melee` es de guardados anteriores. */
  turn?: { stamp: string; melee?: boolean; hunger?: boolean; devour?: boolean; hunter?: number; sacrificed?: MutationRegion[] };
}

export type SoulKind = 'vital' | 'atormentada' | 'protectora';
export type AlchemyKind = 'burn' | 'slow' | 'poison' | 'vuln';

export interface PrisonState {
  souls: SoulKind[];
  marks: number[];
  extracted: Record<number, number>;
  initial?: boolean;
  firstChain?: boolean;
  converted?: string;
  mercyDisabled?: boolean;
  mercyUsed?: boolean;
  doorRound?: number;
  doorCount?: number;
  consumed?: number;
}

export interface WatchedLine { cells: Pos[]; remaining: number; seen: number[]; damage: number; drain: number }

/** Estado propio de los enemigos de las Catacumbas 2.0. Su ausencia conserva las reglas clásicas. */
export interface CatacombEnemy {
  version: 1;
  turns?: number;
  guardRound?: number;
  counter?: boolean;
  petrified?: boolean;
  hunger?: boolean;
  bones?: number;
  challenged?: { id: number; until: number };
  intent?: { spell: string; corpse?: number; turn: number };
  smashed?: boolean;
}

export interface ForestEnemy {
  turns?: number;
  intent?: { spell: string; target?: number };
  cooldown?: number;
  prey?: { id: number; until: number };
  preyRound?: number;
  howlTurn?: number;
  linked?: { id: number; until: number };
  bark?: boolean;
  barkBonus?: boolean;
  called?: boolean;
  thorns?: { round: number; heroes: number[] };
  growth?: { kind: 'spore' | 'nest'; at: number };
}

export interface AbyssAttack {
  from: Pos;
  at: Pos;
  damage: [number, number];
  element?: Element;
}

export interface AbyssEnemy {
  turns?: number;
  ready?: number;
  opened?: boolean;
  intent?: { spell: string; at: Pos; target?: number };
  watch?: { target: number; until: number };
  charges?: number;
  fed?: number;
  fedNext?: number;
  adaptation?: { category: 'melee' | 'ranged'; count: number };
  attack?: AbyssAttack;
  imitation?: AbyssAttack & { pattern: string };
  summon?: 'egg' | 'minor' | 'echo' | 'reflection';
  expires?: number;
}

export interface AshEnemy {
  stacks?: number;
  weapon?: boolean;
  execution?: boolean;
  intent?: string;
  core?: { at: Pos; round: number };
  spentCore?: boolean;
}

export interface Unit {
  /** VS.MAP.02.08: disparadores de acontecimientos ya usados en este combate y acumulaciones (ver eventMechanics). */
  evUsed?: string[];
  evStacks?: number;
  /** VS.REL.02: inventario personal y contadores serializables. */
  relics?: string[];
  relicKills?: number;
  relicBattle?: import('./combat/relicEffects').RelicBattle;
  catacomb?: CatacombEnemy;
  forest?: ForestEnemy;
  ash?: AshEnemy;
  abisal?: AbyssEnemy;
  abyssDrain?: boolean;
  abyssHaste?: boolean;
  ashCondemnedUntil?: number;
  /** Queda pendiente de pasar un turno con el efecto y otro de recuperación. */
  forestRoot?: 1 | 2;
  forestThornStep?: boolean;
  /** El cadáver fue consumido por una mecánica de Catacumbas 2.0. */
  cryptConsumed?: boolean;
  prison2?: PrisonState;
  soulGuard?: { owner: number; until: number };
  soulBond?: { owner: number; other: number; until: number };
  soulSnare?: { until: number };
  soulShield?: number;
  ballistics2?: { lines: WatchedLine[]; tactical?: boolean; nextAp?: boolean; reach?: boolean; bonus?: number; magic?: boolean };
  alchemy2?: { count: number; bonus?: boolean; refunded?: string; spread?: string; kitsuneStep?: string; kitsuneReady?: string };
  foxBurn?: { owner: number; spreads: boolean };
  metamorphosis?: MetamorphosisState;
  provokedBy?: number;
  id: number;
  team: Team;
  /** id de clase (héroes) o de enemigo (ver content/) */
  kind: string;
  name: string;
  /** jugador que lo controla; null = IA */
  owner: string | null;
  pos: Pos;
  hp: number;
  maxHp: number;
  shield: number;
  armor: number;
  /** % de daño extra */
  power: number;
  /** % de daño extra con hechizos físicos o mágicos (equipo) */
  powerPhys?: number;
  powerMagic?: number;
  /** % de crítico */
  crit: number;
  ap: number;
  maxAp: number;
  mp: number;
  maxMp: number;
  initiative: number;
  /** PA/PM extra (o de menos, si es negativo) que se aplican al empezar su próximo turno */
  apMod: number;
  mpMod: number;
  /** % de daño que resiste de cada elemento (negativo = debilidad) */
  resist: Partial<Record<Element, number>>;
  /** turnos extra de los estados que aplica */
  statusBonus: number;
  statuses: Partial<Record<StatusKind, StatusState>>;
  spells: SpellSlot[];
  /** Runas universales que transforman las habilidades de esta unidad (máx. 4, ver core/runes). */
  runes?: string[];
  /** Runas: golpes diferidos (Eco diferido, Bucle) que se repiten al empezar su próximo turno */
  runeEchoes?: Array<{ spell: string; shotDamage?: [number, number]; at: Pos; pct: number; cells?: Pos[] }>;
  /** Runas: ya ganó el PA de Impulso temporal este turno */
  runeKillAp?: boolean;
  /**
   * Sistema Rúnico 2.0: runas de cada habilidad (id de habilidad → ids de runa que se aplican, en orden de engarce).
   * Si existe, sustituye a `runes` (las runas globales del sistema anterior). Ver core/runes2.ts. Los combates
   * guardados con la forma anterior ({ mod, tf }) se migran en migrateRun.
   */
  runeSlots?: Record<string, string[]>;
  /** Sistema Rúnico 2.0: activaciones de efectos con límite (clave runa:efecto → periodo y veces) */
  runeUses?: Record<string, { at: string; n: number }>;
  /** Evoluciones mayores activas (ids; ver core/evolutions.ts). */
  evolutions?: string[];
  /** Arquitecto 2.0 (core/combat/circuits.ts): turno en que ya usó el +2 de Geometría Bélica */
  netBonusAt?: string;
  /** Arquitecto 2.0, Fortaleza: daño extra acumulado para su siguiente Lanza conductora */
  fortBank?: number;
  /** escudo de Bastión con Fortaleza que le queda y quién se lo dio */
  bastionLeft?: number;
  bastionBy?: number;
  /** Pistolero 2.0 (core/combat/drum.ts): tambor (balas 'fire' | 'ice' | 'volt'; la primera se dispara antes) */
  drum?: string[];
  shadowEchoes?: ShadowEcho[];
  shadowCreated?: boolean;
  shadowMarkedBy?: number[];
  shadowTurn?: { stamp: string; ambush?: boolean; execution?: boolean };
  /** efectos de una vez por turno ya usados (sello «ronda:turno») */
  drumTurn?: { at: string; used: string[] };
  /** Cámara ardiente: la siguiente fusión se amplía */
  drumWide?: boolean;
  /** ya eligió sus balas iniciales en este combate */
  drumInit?: boolean;
  /** Alquimia pura ya usada en este combate */
  drumPure?: boolean;
  ai: 'melee' | 'ranged' | 'boss' | 'pillar' | 'champ' | 'decoy' | null;
  /**
   * Rasgos especiales: puddle (al morir deja una casilla pegajosa), guard (empieza su turno con escudo),
   * devour (se cura comiendo cadáveres), raise (alza muertos), ghost (atraviesa obstáculos),
   * hunter (persigue al héroe más frágil), pack (más daño por cada compañero de manada vivo).
   * De sets de equipo: venom (+1 carga a sus venenos), ignite (su daño quema), execute (críticos x2),
   * mender (+30% a curas y escudos que da).
   * Más rasgos: bomb (explota al morir), split (se divide al morir), regen (se cura cada turno),
   * thorns (devuelve daño cuerpo a cuerpo), enrage (más daño por debajo de la mitad), trapper (pone cepos),
   * blink (aparece junto a su presa).
   */
  traits?: string[];
  /** cadáver ya usado (devorado o alzado) */
  used?: boolean;
  /** fase del jefe (1 o 2) */
  phase?: number;
  /** unidad que lo invocó */
  summoner?: number;
  /** objetivo de la sala creada: hay que acabar con todos los marcados para ganar */
  goal?: boolean;
  /** Robo de esencia (Hechicera Zorro): 0 a 3 cargas */
  essence?: number;
  /** Cosecha de almas (Carcelero): almas de toda la partida (dan armadura) */
  souls?: number;
  /** almas que puede gastar (Explosión de almas) */
  soulBank?: number;
  /** almas gastadas en el lanzamiento en curso */
  spentSouls?: number;
  /** almas cosechadas en este combate (Guadaña segadora) */
  soulsFight?: number;
  /** Guadaña segadora: el próximo ataque de este turno pega más */
  reaper?: boolean;
  /** v11 bendiciones: banderas de turno o de combate */
  reflexRound?: number;
  symphony?: boolean;
  gravHit?: boolean;
  twinBlades?: boolean;
  huntUsed?: boolean;
  shadowSaved?: boolean;
  bloodUsed?: boolean;
  behindNow?: boolean;
  egidaRound?: number;
  /** Corte de Guadaña: turnos seguidos sin usarlo (0-3) y si se usó en este turno */
  scytheCharge?: number;
  /** Pistolero Arcano: cargas del cargador (0-4) */
  magazine?: number;
  /** Arquitecto Rúnico: daño plano extra para su siguiente hechizo de daño (Geometría Bélica) */
  glyphBonus?: number;
  /** ya ganó el PA de Gatillo fácil este turno */
  gunKill?: boolean;
  /** ronda del último contraataque de Reflejos de duelo */
  duelRound?: number;
  scytheUsed?: boolean;
  firstCast?: boolean;
  tearUsed?: boolean;
  /** Furia del Bárbaro (0 a 100) */
  fury?: number;
  /** Semilla oscura de la Tejedora: daño extra acumulado de su Implosión (0 a 10) */
  seed?: number;
  /** ha atacado o recibido daño desde su último turno (si no, pierde Furia) */
  furyHot?: boolean;
  /** Negarse a morir ya usado en este combate */
  undying?: boolean;
  /** PA de descuento en su próximo hechizo de este turno (Danza de las nueve colas) */
  discount?: number;
  /** este turno su Sombra y él golpearon al mismo enemigo (Cosecha oscura) */
  syncHit?: boolean;
  /** enemigo enganchado este turno por Sentencia de muerte */
  hooked?: number;
  /** élites y jefes: inmunes a aturdir y resisten la pérdida de PA/PM y los empujones */
  rank?: 'elite' | 'boss';
  /** Campos históricos que pueden seguir presentes en snapshots antiguos. */
  tackle?: number;
  dodge?: number;
  /**
   * Q1: objetivo estructural de un encuentro de jefe (sello, raíz, brasero, válvula…). Es una unidad inmóvil
   * (ai 'pillar') con vida propia que se puede golpear; no cuenta para ganar ni perder. `ward` es la fracción de
   * daño que le quita al jefe mientras siga en pie (se suman, con tope: nunca es inmunidad).
   */
  objective?: { mech: ObjectiveMech; role: 'required' | 'optional'; ward?: number };
}

/** Q1: qué hace un objetivo estructural de jefe (ver core/combat/encounter.ts). */
export type ObjectiveMech = 'seal' | 'wail' | 'root' | 'post' | 'pyre' | 'valve' | 'shard' | 'soul';

/**
 * Q1: estado de un encuentro de jefe (solo existe en los combates de jefe de una partida).
 * Contadores de presión que crecen si se ignoran las mecánicas. Todo JSON plano.
 */
export interface EncounterState {
  /** id del jefe (clave de BOSS_KITS) */
  boss: string;
  /** formato: clásico o desgaste por oleadas */
  format: 'classic' | 'attrition';
  /** jugadores del grupo (para el escalado de las mecánicas) */
  players: number;
  /** el jefe ya está en el tablero (en el desgaste entra en la 3.ª oleada) */
  bossIn: boolean;
  /** presión acumulada (Fundidora: crisol; Rey: avivado de la pira; Devorador: runas absorbidas) */
  pressure: number;
  /** ronda en la que empezó la segunda fase */
  p2Round?: number;
  /** última ronda en que se avivó la pira (una vez por ronda) */
  pyreRound?: number;
  /** objetivos destruidos en todo el combate */
  broken: number;
  /** daño del último golpe de cada héroe a un enemigo (las almas del Coro lo repiten) */
  lastHit?: Record<number, number>;
}

/** Cepo colocado por una unidad: daña y detiene al primer rival que lo pisa. */
export interface Snare {
  k: string;
  team: Team;
  dmg: number;
  archer?: true;
  /** turnos de quemadura que deja (Mina de proximidad) */
  burn?: number;
  /** H5: turnos de sangrado que deja (Cepos afilados del Arquero) */
  bleed?: number;
}

/**
 * Marcador en el suelo vinculado a una unidad (Esferas oscuras, Almas, Linternas…).
 * No bloquea el paso ni la visión y no tiene turno. Caduca al empezar los turnos de su dueño
 * (o al empezar cada ronda si no tiene dueño) y desaparece si su dueño muere.
 */
export interface BoardMark {
  id: number;
  kind: string;
  pos: Pos;
  team: Team;
  /** Origen destructible de una marca que caduca por rondas. */
  source?: number;
  /** unidad dueña; sin dueño = caduca por rondas */
  owner?: number;
  /** turnos que le quedan */
  turns: number;
  /** variante (glifos: fulminante, gravedad, matriz) */
  sub?: string;
  /** daño que hace al activarse (ya escalado) */
  dmg?: number;
  /** casilla central (glifo de gravedad 2×2) */
  c?: Pos;
}

export interface CombatState extends RngBox {
  relicTurnSerial?:number;
  version: 1;
  /**
   * Semilla con la que se creó el combate (telemetría: identifica el combate y permite reproducirlo).
   * Opcional: los combates guardados antes de existir no la tienen y no se inventa.
   */
  seed0?: number;
  /** fase de colocación inicial: casillas de despliegue ("x,y") y jugadores listos; mientras exista, no hay turno */
  deploy?: { cells: string[]; ready: string[] } | null;
  w: number;
  h: number;
  /**
   * ART.MAP.POC.01: escenario ilustrado a pantalla completa (id de src/game/stages.ts). Sólo lo lee el renderizador;
   * el motor no cambia de reglas. Opcional: los combates sin él se dibujan como siempre.
   */
  stage?: string;
  /** casillas bloqueadas, como "x,y" */
  obstacles: string[];
  /** v13 terreno: abismos (no se pisan; quien cae, muere), braseros (obstáculos que se rompen),
   *  raíces venenosas, casillas en llamas (turnos que les quedan) y el bioma del mapa */
  abyss?: string[];
  braziers?: string[];
  roots?: string[];
  fire?: Record<string, number>;
  biome?: string;
  /** casillas con púas: dañan a quien las pisa */
  traps: string[];
  /** casillas pegajosas: detienen al héroe que entra */
  puddles: string[];
  snares?: Snare[];
  /** Fosas y residuos temporales sin dueño, que afectan a ambos bandos. */
  catacombHazards?: Array<{ pos: Pos; kind: 'pool' | 'pit'; until: number }>;
  /** Una sola resurrección ritual entre todos los acólitos. */
  catacombRaised?: boolean;
  /** Unidades ya dañadas por un charco durante el turno en curso. */
  catacombPoolHits?: number[];
  forestEntryHits?: number[];
  ashEntryHits?: number[];
  abyssEntryHits?: number[];
  /** marcadores en el suelo (ver BoardMark) */
  marks?: BoardMark[];
  units: Unit[];
  /** ids de unidad en orden de iniciativa */
  order: number[];
  turn: number;
  round: number;
  over: null | 'win' | 'lose';
  nextId: number;
  /** salas creadas: casillas fuera de la sala (bloquean como un muro y no se dibujan) */
  voids?: string[];
  /** salas creadas: objetivo (sin él, se gana acabando con todos los enemigos) */
  goal?: CombatGoal | null;
  /** salas creadas: refuerzos que entran al empezar la ronda indicada (o en cuanto no quede ningún enemigo) */
  waves?: Array<EncounterWave>;
  /** Q1: encuentro de jefe (presión, formato, objetivos) */
  encounter?: EncounterState;
  /** Arquitecto 2.0: Sellos de inercia activos (casillas de la red sellada; se gasta con el primer enemigo que la cruza) */
  circuitSeals?: Array<{ owner: number; team: Team; cells: string[]; dmg: number; mp: number; used: boolean }>;
  /** Arquitecto 2.0: usos por ronda de efectos de conductor (Protectora): clave → ronda */
  circuitUses?: Record<string, number>;
  /** salas creadas: texto al entrar y al ganar, y recompensa extra para cada héroe */
  story?: { title: string; intro?: string; outro?: string };
  reward?: { gold?: number; item?: number; relic?: number; escofinas?: number };
}

/**
 * Refuerzos que entran al empezar la ronda indicada. `warn`: se anuncian una ronda antes (con las casillas de llegada
 * marcadas) y, si el tablero se vacía, se adelantan a la ronda siguiente en vez de entrar de golpe.
 * `boss`: en esta oleada llega el jefe (entrada propia). `cells`: casillas reservadas al anunciarla.
 */
export interface EncounterWave {
  round: number;
  units: Array<Omit<Unit, 'id'>>;
  warn?: boolean;
  boss?: boolean;
  label?: string;
  cells?: Pos[];
  announced?: boolean;
}

/** Objetivo de una sala creada: sobrevivir N rondas o acabar con los enemigos marcados. */
export type CombatGoal = { kind: 'survive'; rounds: number } | { kind: 'targets' };

/** Lo que pasó al ejecutar una acción; el render lo anima y la red lo reenvía. */
export interface BallisticRoute {
  points: Pos[];
  deflections: number[];
  fork?: number;
  hits: { unit: number; point: number }[];
}

export type FoxEffect =
  | { kind: 'transmute'; at: Pos; state: AlchemyKind; residual: boolean }
  | { kind: 'transfer'; from: Pos; at: Pos; state: AlchemyKind }
  | { kind: 'flight'; from: Pos; at: Pos }
  | { kind: 'purify' | 'prolong'; at: Pos; state: AlchemyKind }
  | { kind: 'inferno'; at: Pos; spread: Pos[] }
  | { kind: 'resonance' | 'paths'; at: Pos };

export interface RuneCastVisual {
  mode: 'place' | 'direct' | 'network';
  node?: number;
  /** Confirmaciones del tambor para la presentación. Los índices son relativos al lanzamiento. */
  drum?: {
    bullet?: 'fire' | 'ice' | 'volt';
    reaction?: string;
    volley?: { index: number; bullet: 'fire' | 'ice' | 'volt' }[];
    powder?: Pos[];
    returned?: boolean;
  };
  astral?: boolean;
  ballistic?: { routes: BallisticRoute[]; rain?: true; crossing?: number };
  fox?: FoxEffect[];
  prison?: true;
  mutation?: { claws: boolean; region?: MutationRegion };
  shadow?: { id?: number; double?: boolean; teleported?: boolean; programmed?: boolean };
  penetration?: boolean;
  empowered?: boolean;
  cells: Pos[];
  links: { a: number; b: number; from: Pos; to: Pos; cells: Pos[] }[];
  results: { index: number; at: Pos; from?: Pos; node?: number; echo?: boolean; delay?: number }[];
}

export type PrisonEffect =
  | { kind: 'capture' | 'procession' | 'echo'; soul: SoulKind }
  | { kind: 'release'; souls: SoulKind[] }
  | { kind: 'convert'; before: SoulKind; soul: SoulKind }
  | { kind: 'chain' | 'condemn' | 'exorcism' | 'cleanse' };

export type GameEvent =
  | { t: 'prisonFx'; unit: number; at: Pos; from?: Pos; effect: PrisonEffect }
  | { t: 'runeContact'; kind: 'burst' | 'seal' | 'fade' | 'geometry' | 'living' | 'astralTouch' | 'foxSpread'; at: Pos; results: RuneCastVisual['results']; node?: number; step?: { unit: number; index?: number } }
  | { t: 'turn'; unit: number; round: number }
  | { t: 'move'; unit: number; path: Pos[]; walk?: boolean; from?: Pos }
  /** echo: réplica rúnica (eco) de un lanzamiento anterior: se anima como un lanzamiento pero no cuenta como uno */
  | { t: 'cast'; unit: number; spell: string; at: Pos; element?: Element; echo?: boolean; cells?: Pos[]; from?: Pos; runeVisual?: RuneCastVisual }
  | { t: 'damage'; unit: number; amount: number; absorbed: number; crit: boolean; source: string; at?: Pos }
  | { t: 'heal'; unit: number; amount: number; mutationRegen?: Pos }
  | { t: 'shield'; unit: number; amount: number; step?: { at: Pos; owner: number; link: [number, number]; index?: number } }
  | { t: 'status'; unit: number; kind: StatusKind; turns: number }
  | { t: 'push'; unit: number; to: Pos; astralFrom?: Pos }
  | { t: 'skip'; unit: number; reason: StatusKind }
  | { t: 'death'; unit: number }
  | { t: 'summon'; unit: number }
  | { t: 'phase'; unit: number; phase: number }
  /** Q1: el jefe irrumpe en la sala (encuentro de desgaste) */
  | { t: 'bossEnter'; unit: number }
  | { t: 'trap'; unit: number }
  | { t: 'stuck'; unit: number }
  | { t: 'snare'; unit: number; archerAt?: Pos; results?: RuneCastVisual['results'] }
  | { t: 'drain'; unit: number; ap: number; mp: number }
  | { t: 'resist'; unit: number; what: string; shieldLost?: number }
  | { t: 'revive'; unit: number }
  | { t: 'explode'; unit: number; astral?: { at: Pos; kind: 'collision' | 'nova'; delay: number; end: number } }
  | { t: 'split'; unit: number }
  | { t: 'blink'; unit: number; to: Pos }
  | { t: 'devour'; unit: number; corpse: number }
  | { t: 'raise'; unit: number; corpse: number }
  | { t: 'soul'; unit: number; armor: number }
  /** la Sombra replica un hechizo desde su casilla */
  | { t: 'echo'; unit: number; from: Pos; at: Pos; element?: Element }
  | { t: 'reset'; unit: number; spell: string }
  | { t: 'fury'; unit: number; value: number }
  | { t: 'flame'; unit: number; from: Pos; at: Pos }
  | { t: 'detonate'; unit: number; amount: number }
  | { t: 'caged'; unit: number }
  | { t: 'markAdd'; kind: string; at: Pos; node?: number }
  | { t: 'markGone'; kind: string; at: Pos; node?: number; reason?: 'expire' | 'replace' | 'destroy' }
  | { t: 'markMove'; kind: string; from: Pos; to: Pos; node?: number; path?: Pos[] }
  | { t: 'note'; text: string }
  | { t: 'over'; result: 'win' | 'lose' };

export const key = (p: Pos): string => `${p.x},${p.y}`;

export function serialize(state: CombatState): string {
  return JSON.stringify(state);
}

export function deserialize(text: string): CombatState {
  const s = JSON.parse(text) as CombatState;
  if (s.version !== 1) throw new Error('Versión de guardado no compatible');
  return s;
}
