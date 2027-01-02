// Estado de una partida (run): mapa, combates, botín, tienda y eventos de grupo.
// Es lo que se sincroniza entre jugadores y lo que se guarda.
import { ENEMY_SCALING, FEATURES, schoolOf, expeditionCurve } from '../core/tuning';
import { AFFIXES, CAGE_ALLY, ENEMIES, makeEnemy, type EnemyOpts } from '../content/enemies';
import { DAILY_ASC, DAILY_POOL, OMENS, cleanMods } from '../content/modes';
import { BASE_ZONES, ZONES, type BossDef, type ZoneDef } from '../content/zones';
import { runAiTurn, type BossInfo } from '../core/combat/ai';
import { RELIC_EVENTS } from '../content/relics';
import { RELIC_CATALOG, relicText } from '../core/relicCatalog';
import { relicStats } from '../core/combat/relicEffects';
import { grantRelic, makeRelicOffer, queueRelicOffer, relicAction, relicBox, relicExtra, relicProgress, relicPrice, relicHealing, type RelicOffer, type RelicProgress } from './relicLoot';
import {
  CATACOMB_STARTERS, catacombEventDisplay, catacombEvents, nextCatacombEvent, settleCatacombDebts,
  type CatacombAlly, type CatacombTactic,
} from '../content/zona1/redesignedEvents';
import { decideEvent, openEvent, selectNarrativeEvent, type Event2State, type EventDecision } from './events2';
import { narrativeEvent } from '../content/narrativeEvents';
import { closeChains, completeChain, continuationReady, reservedChain, type NarrativeChain } from './narrativeChains';
import { afterBossPick, applyAll, applyEventCombatFx, settleEventFx, type EventPick, type FightSpec, type MarkKey, type TempFx, type TriggerId } from './eventEffects';
import { COMMON_EVENTS } from '../content/commonEvents';
import { CONSUMABLES, MAX_CONSUMABLE, patronBonus, patronOf, patronsOf } from '../content/boons';
import { BLESSINGS, BOON_MODS } from '../core/boonmods';
import { CLASSES, MAX_LEVEL, PLAYABLE, canPickRoute } from '../core/classes/classes';
import { SPELLS } from '../core/classes/spells';
import { MAX_SPELL_UPS, UPGRADES, canUpgrade, tuned } from '../core/upgrades';
import { RARITY2_CSS, RUNE2_LIST, RUNES2, cleanSkillRunes, migrateSkillRunes, placeProblem, resolveSkill, runeEligible, skillRuneIds, type Rarity2, type SkillRunes } from '../core/runes2';
import { EVOLUTIONS, EVOLUTIONS_PER_RUN, cleanEvolutions, evolutionsOf } from '../core/evolutions';
import { REDESIGNS, learnablePool, learnedOf, redesignOf, skillsFull } from '../core/classes/redesign';
import { fitsSkills, makeOffer2, offerKey2, rejectGold, runeAction2, type Rune2Action, type SkillView } from './runes2Loot';
import { makeHero } from '../core/classes/factory';
import { SOULS_PER_ARMOR, SOUL_ARMOR, createCombat, current, endTurn, summon as engineSummon, type CombatSetup, type UnitSpec } from '../core/combat/engine';
import { reachable } from '../core/combat/grid';
import { ATTRITION_ROUNDS, MIN_HOSTILES, bossKit } from '../core/combat/bosskits';
import { BAG_SIZE, PRICE, SLOTS, STAT_NAME, genItem, itemPassive, rollRarity, sumStats, type DropKind, type Item, type Rarity, type Slot, type StatKey, type Stats } from '../core/items/items';
import { pick, rand, randInt, seedFrom, shuffle, type RngBox } from '../core/rng';
import { COMPACT_MAP, makeActMap, type ActMap, type MapProfile } from './map';
import { STAGES, stageOf, stageRoom } from './stages';
import { relocateCombat, roomUnits, stageCandidates, stageFor, stagedRoom, stageHash, stageLayout, stageOpenCells, type StageLayout, type StageRole } from './stageAssign';
import { expeditionNodeId, generateExpeditionMap, resolveUnknown, resolveEventRarity, OPENING_SPELL_OPTIONS, type EventRarity } from './expeditionMap';
import { COMPACT, earlyRuneFlag, earlyUpFlag, mapProfileOf, paceOf, rhythmFor, zoneDepth } from './pace';
import { cleanRoom, roomSetup, type RoomDef } from './salas';
import BUILTIN_ROOMS from '../content/salas.json';
import { buyMerchant, openMerchant, usesMerchant, type MerchantPurchase, type MerchantVisit } from './merchant';
import type { ClassId, CombatState, EncounterWave, GameEvent, Pos, Unit } from '../core/state';
import { enterRoom, roomAction, roomDone, roomPending, type RoomOp, type RoomState } from './rooms';
import { pactEnemyHp, pactEnemyPower } from '../content/pacts';
import { SPECIAL_CHANCE, SPECIAL_EVENTS, specialCandidates, specialWeight } from '../content/specialEvents';
import { validEmblem, validFrame, validTitle } from './cosmetics';
import { catalogSpells, kitProblem } from '../content/spellCatalog';
import { BRANCH_EVENTS, branchStarters, followUps, keyFlag, optionOpen, secretOpen, weakBossFlag } from '../content/branching';
import { RUNES, RUNE_LIST, RUNE_SLOTS, runeUnitBonus, type RuneRarity } from '../core/runes';
import { SOURCE_NAME, guaranteedOffer, makeOffer, migrateRunes, queueOffer, runeAction, type RuneOffer, type RuneOp, type RuneSource } from './runeLoot';
export type { RuneOffer, RuneSource } from './runeLoot';

/** Una opción de la recompensa del jefe. */
export type BossOption =
  /** VS.MAP.02.08: `more` niveles extra, `chain` mejoras pendientes en otros hechizos y `rune` runa asociada. */
  | { kind: 'up'; spell: string; up: string; more?: number | 'max'; chain?: { count: number; exclude: string[] }; rune?: import('../core/runes2').Rarity2 }
  /** VS.MAP.02.08: `lv` niveles iniciales, `swap` sustitución obligatoria y `keepLv` conserva el nivel sustituido. */
  | { kind: 'spell'; id: string; lv?: number; swap?: true; keepLv?: true }
  | { kind: 'gold'; amount: number }
  | { kind: 'heal' };

/** Resumen del último combate ganado (lo muestra el modal de victoria). */
export interface FightReport {
  stamp: number;
  kind: NodeKind;
  turns: number;
  gold: number;
  /** daño infligido por cada héroe en este combate */
  damage: Array<{ owner: string; name: string; dmg: number }>;
  /** objetos que ha soltado el combate, por jugador */
  items: Array<{ owner: string; item: Item }>;
  /** otro botín: reliquias y consumibles */
  loot: Array<{ owner: string; icon: string; name: string; text: string; rare?: boolean }>;
  /** salas creadas: texto al ganar */
  outro?: string;
  title?: string;
}

export interface HeroSave {
  /** VS.REL.02: marcador que separa inventarios nuevos de los históricos migrados a runas. */
  relicV?: 1;
  relicOffers?: RelicOffer[];
  relicProgress?: RelicProgress;
  relicExhausted?: string[];
  catacombTactic?: CatacombTactic;
  catacombDebt?: number;
  owner: string;
  name: string;
  cls: ClassId;
  routes: string[];
  hp: number;
  level: number;
  gold: number;
  equip: Partial<Record<Slot, Item>>;
  bag: Item[];
  /** bendiciones y maldiciones de eventos */
  boon: Stats;
  stats: HeroStats;
  /** mejoras de hechizo elegidas: id de hechizo → ids de mejora */
  ups: Record<string, string[]>;
  /** Carcelero: almas cosechadas en toda la partida (cada 5, +1 de armadura) */
  souls?: number;
  /** Carcelero: almas sin gastar (Explosión de almas) */
  soulBank?: number;
  /** recompensa del jefe pendiente: mejora, mejora, hechizo nuevo (en ese orden) */
  bossOffer: BossOption[] | null;
  /** Ofertas ya sorteadas que cedieron su hueco durante una ausencia. */
  offerHeld?: boolean;
  heldOffers?: BossOption[][];
  /** nivel de maestría de la clase al empezar */
  mastery: number;
  /** Runas equipadas en la expedición (máx. 4 espacios; ver core/runes). Se pierden al acabar la expedición. */
  runes?: string[];
  /** Runas de reserva (sin equipar, máx. 3) para cambiar de configuración */
  runeBag?: string[];
  /** Ofertas de runas pendientes de elegir, en orden (la inicial, élites, jefes, cofres…) */
  runeOffers?: RuneOffer[];
  /** Información comprada antes de ART.UI.00, conservada para los guardados antiguos. */
  merchantIntel?: string[];
  /**
   * Sistema Rúnico 2.0: runas de cada habilidad (id → ranura de modificación y de transformación). Su presencia marca
   * al héroe como del 2.0 (en ese caso `runes` y `runeBag` quedan vacíos).
   */
  skillRunes?: Record<string, SkillRunes>;
  /** Evoluciones mayores obtenidas (ids de core/evolutions.ts) */
  evolutions?: string[];
  /** Evoluciones que puede elegir ahora (tras los jefes de zona 1 y 2) */
  evoOffer?: string[] | null;
  /**
   * Versión de la clase: 2 = rediseño (core/classes/redesign.ts; Arquitecto Rúnico 2.0). Sin ella, el kit de siempre:
   * así las expediciones antiguas conservan su personaje.
   */
  classV?: 2;
  /** reliquias personales: sistema retirado. Las partidas antiguas las migran a runas al cargar (queda vacía). */
  relics: string[];
  /** habilidades extra de bendición (ids de SPELLS) y la oferta pendiente */
  boons: string[];
  boonOffer: { patron: string; spells: string[] } | null;
  /** consumibles: id → cantidad */
  bag2: Record<string, number>;
  /** Escofinas de Eco (Forja): 3 = una mejora de hechizo a elegir */
  escofinas?: number;
  /** H3: las 4 habilidades equipadas al empezar (fijas toda la partida). Sin él, el kit de ruta (partidas antiguas). */
  kit?: string[];
  /** recalibrados hechos (cada uno encarece el siguiente) */
  forgeUses?: number;
  /** VS.MAP.02.05-08: efectos temporales entre combates, disparadores, marcas internas y selecciones pendientes. */
  eventFx?: TempFx[];
  eventFxFight?: number;
  eventTriggers?: TriggerId[];
  eventMarks?: MarkKey[];
  eventPicks?: EventPick[];
}

/** Héroe guardado en el Salón: lo justo para reconstruirlo. */
export interface Champion {
  id: string;
  name: string;
  /** jugador que lo guardó */
  by: string;
  cls: ClassId;
  routes: string[];
  level: number;
  equip: Partial<Record<Slot, Item>>;
  ups: Record<string, string[]>;
  asc: number;
  won: boolean;
  date: string;
  /** H3: sus 4 habilidades equipadas (opcional: los campeones antiguos usan su kit de ruta) */
  kit?: string[];
  /** título y marco del jugador al guardarlo (solo visuales; opcionales) */
  title?: string;
  frame?: string;
  emblem?: string;
}

export interface HeroStats {
  dmg: number;
  kills: number;
  falls: number;
  heal: number;
  maxGold: number;
}

export interface GroupEvent {
  interlude?: true;
  v2?: Event2State;
  id: string;
  votes: Record<string, number>;
  /** texto del desenlace; mientras no exista, se está votando */
  result?: string;
}

export type NodeKind = 'combat' | 'elite' | 'event' | 'rest' | 'shop' | 'boss' | 'cage' | 'shrine' | 'treasure' | 'forge' | 'altar' | 'sangre' | 'vault';
export const NODE_NAME: Record<NodeKind, string> = { forge: '⚒️ Forja', altar: '🕯️ Altar histórico', combat: '⚔️ Enemigo', elite: '☠️ Élite', event: '❓ Desconocido', rest: '🔥 Descanso', shop: '💰 Comerciante', boss: '👑 Jefe', cage: '⛓️ Jaula', shrine: '✨ Santuario', treasure: '🎁 Tesoro', sangre: '🩸 Senda de sangre', vault: '🗝️ Pasaje secreto' };
/** G4: Senda de sangre. */
export const SANGRE_HP = 0.25, SANGRE_POWER = 2;
/** G4: el sello de la Fuente quita este % de vida al jefe de la zona. */
export const WEAK_BOSS = 0.15;
export const NODE_HINT: Record<NodeKind, string> = {
  treasure: 'Un tesoro para el grupo: un cofre (botín para todos… o una maldición) o un santuario donde cada uno mejora un hechizo.',
  forge: 'Recalibra afijos, desguaza objetos en Escofinas de Eco y mejora hechizos. Cuidado con el calor: endurece el siguiente combate.',
  altar: 'Entrada de una expedición anterior.',
  combat: 'Enemigos normales. Oro y, a veces, un objeto.', elite: 'El campeón de la zona, con modificadores. Oro y objetos mejores.',
  event: 'Puede haber un encuentro con decisiones personales o de grupo, un combate, una jaula, la Senda de sangre o una forja.', rest: 'Cada uno elige: descansar (30% de vida) o meditar (2 Escofinas de Eco).',
  shop: 'El comerciante: gastad vuestro oro en objetos y pociones.', boss: 'El guardián de la zona. Dos fases. Objetos, una reliquia y una mejora o un hechizo nuevo.',
  cage: 'Un prisionero vigilado: venced a sus captores y luchará con vosotros hasta el final de la zona.',
  shrine: 'Cada uno elige una mejora para uno de sus hechizos.',
  sangre: `Riesgo: combate endurecido (enemigos con +${Math.round(SANGRE_HP * 100)}% de vida y +${SANGRE_POWER} de daño). Recompensa: +50% de oro y una reliquia para cada uno.`,
  vault: 'Pasaje sellado: se abre con una llave rúnica (decisiones de eventos) o si el jefe anterior cayó sin bajas. Lleva a la Cámara Rúnica: reliquias raras, hechizos o descanso.',
};

export interface ShopSlot {
  item?: Item;
  /** Fase 2.0: mejora de habilidad (cada jugador la compra una vez por visita; abre la elección de dos mejoras) */
  upgrade?: boolean;
  /** quién ha comprado ya la mejora en esta visita */
  boughtBy?: string[];
  /** heredado: tiendas antiguas con reliquia (ya no se generan) */
  relic?: string;
  /** runa a la venta (con el oro de siempre) */
  rune?: string;
  consumable?: string;
  price: number;
  sold: boolean;
}

export interface RunState extends RngBox {
  /** Sólo para salas. El código corto puede volver a usarse en otra expedición. */
  coop?: { id: string; host: string; excluded: string[]; order: Record<string,number>; abandoned?: boolean };
  /** VS.MAP: sólo expediciones nuevas; los grafos históricos no se regeneran. */
  mapV?: 1;
  /** RDA 1.0.06. Ausente en expediciones iniciadas con la curva anterior. */
  balanceV?: 1;
  /** VS.MAP.02.04: no modifica los perfiles ni migra reservas inexistentes. */
  chainV?: 1;
  /** VS.MAP.02.11: catálogo exclusivo en las nuevas expediciones de Catacumbas. */
  catacombCatalogV?: 1;
  /**
   * MAP.SIN_TESORO (06/12/2026): expedición creada sin salas del tesoro. Su cuota en el mapa y en la resolución de
   * las desconocidas pasa a salas desconocidas/acontecimientos. Las partidas guardadas sin la marca conservan sus reglas.
   */
  noTreasure?: 1;
  /**
   * ART.MAP.POC.03: marca histórica de las expediciones de prueba con escenarios (`?escenarios`). Desde ART.MAP.POC.04
   * todos los combates se juegan en los escenarios ilustrados y la marca ya no decide nada; se conserva para que las
   * partidas guardadas con ella sigan cargando igual.
   */
  stages?: 1;
  narrativeChains?: NarrativeChain[];
  mapSeed?: number;
  mapResolved?: Record<string,NodeKind>;
  /** VS.MAP.02.06: salas desconocidas reveladas por acontecimientos (EVR.002, EVR.011). */
  mapRevealed?: Record<string,true>;
  /** VS.MAP.02.08: combate especial lanzado por un acontecimiento (no añade salas). */
  eventFight?: { source: string; spec: FightSpec; wave: number; owners: string[] };
  /** Metadatos de acontecimientos revelados (no sustituyen el resultado de mapResolved). */
  mapUnknownEvents?: Record<string,{rarity?:EventRarity;eventId?:string;encounter?:'combat';resolution?:Event2State;empty?:true}>;
  mapRewards?: Record<string,true>;
  /** Grafo y recorrido de zonas ya terminadas, sin duplicar la zona actual. */
  mapPast?: Record<number,{seed:number;map:NodeKind[][];links:number[][][];trail:number[]}>;
  relicRng?: number;
  version: 9;
  code: string;
  /**
   * Semilla con la que empezó la expedición (el campo rng cambia con cada tirada). Opcional: las partidas
   * guardadas antes de existir no la tienen y no se inventa.
   */
  seed0?: number;
  /**
   * Fase 1.1: experimento de equilibrio fijado para toda la expedición (solo lo crea el creador como anfitrión).
   * Sin él, la partida usa el equilibrio oficial. Ver game/telemetry.ts (applyRunExperiment).
   */
  /**
   * Fase 1.3: versión de ritmo (2 = mapa compacto y tiempos ágiles, el predeterminado de las expediciones nuevas).
   * Sin ella (partidas anteriores), la expedición termina con su configuración original. Ver game/pace.ts.
   */
  rhythm?: number;
  /**
   * Fase 2.0: expedición SIN equipamiento tradicional (armas, armaduras y accesorios). Es el caso de todas las nuevas; las
   * guardadas antes no tienen la marca y conservan su equipo hasta terminar. Ver gearless().
   */
  noGear?: boolean;
  /**
   * Fase 3.0: versión del sistema rúnico. 2 = runas por habilidad (dos ranuras: Modificación y Transformación), sin
   * sinergias de familia ni reserva. Sin ella, la expedición usa el sistema anterior (runas globales) hasta terminar.
   */
  runeSys?: 2;
  exp?: {
    id: 'A' | 'B' | 'C'; flatHp: number; lab?: boolean;
    /** Fase 1.2: mapa compacto (9 salas por zona con el jefe) y tiempos ágiles; independientes del multiplicador. Ver game/pace.ts */
    map?: boolean; tempo?: boolean;
  };
  /** nivel de ascensión (0 = normal) */
  asc: number;
  /** fecha del reto diario (AAAA-MM-DD) o null */
  daily: string | null;
  /** modificadores del reto diario */
  mods: string[];
  /** reservado (antes: desbloqueos por logros) */
  unlocked: string[];
  /** hitos de la partida, para logros: p. ej. flawless_0 = jefe de la zona 1 sin bajas */
  flags: string[];
  /** Fase 13.2: reglas de las Catacumbas en expediciones nuevas. */
  catacombs?: 1;
  forest?: 1;
  ash?: 1;
  abisal?: 1;
  /** zona actual (0 a 2) */
  zone: number;
  /** combates ganados en esta zona: marca la dificultad de sus enemigos */
  zoneFight: number;
  /** combates ganados en total: marca la calidad del botín */
  fight: number;
  /** sala actual del mapa */
  step: number;
  map: NodeKind[][];
  /** resumen del último combate ganado */
  report?: FightReport | null;
  /** daño acumulado de cada héroe al empezar el combate */
  dmg0?: Record<string, number>;
  /** aristas del mapa: links[capa][nodo] = nodos de la capa siguiente */
  links: number[][][];
  /** nodo elegido en la capa anterior (−1 al empezar el acto) */
  at: number;
  /** nodo elegido en cada capa ya recorrida */
  trail: number[];
  phase: 'map' | 'combat' | 'event' | 'shop' | 'room' | 'won' | 'lost';
  /** votos del grupo sobre a qué sala ir: dueño → índice en la capa actual */
  mapVotes?: Record<string, number>;
  /** sala especial en curso (altar, forja, cofre o descanso) */
  room?: RoomState | null;
  /** Marca de las expediciones sin altar. Ausente en snapshots históricos. */
  pactless?: 1;
  /** Pacto Mayor histórico. Sus bonos de héroe ya están en boon. */
  pact?: string | null;
  /** maldiciones de cofre que duran varios combates */
  hexes?: Array<{ id: string; fights: number }>;
  /** calor de la forja: el próximo combate sale Ardiente o en Sobrecarga de fuego */
  overload?: 'hot' | 'overload' | null;
  /** tipo del combate en curso */
  kind: NodeKind;
  heroes: HeroSave[];
  combat: CombatState | null;
  /** botín a elegir por jugador (uno de la lista) */
  offers: Record<string, Item[]>;
  /** Alijo: objetos encontrados que no cabían en la mochila (cada uno es de su dueño) */
  stash?: Item[];
  /** Identidad persistente de las expediciones con el protocolo de Eventos 2.0. */
  eventV?: string;
  /** Las expediciones nuevas del Sistema Rúnico 2.0 esperan a todos los héroes antes del mapa. */
  initialRuneGate?: true;
  /** VS.03.9.3 se activa únicamente al crear una expedición compatible. */
  catacombEventV?: 1;
  catacombFollow?: string[];
  catacombAlly?: CatacombAlly;
  catacombBossShield?: number;
  event: GroupEvent | null;
  eventsSeen: string[];
  shop: ShopSlot[] | null;
  merchantV?: 1;
  merchant?: MerchantVisit;
  /** la próxima sala de combate es una emboscada: más enemigos y mejor botín */
  ambush: boolean;
  /** lo último que pasó, para mostrarlo en el mapa */
  note: string;
  /** héroes guardados por los jugadores: pueden volver como élites */
  nemesis: Champion[];
  nemesisUsed: string[];
  /** jefe elegido en cada zona (índice en ZoneDef.bosses) */
  bossPick: number[];
  /** se juega también la zona 4 */
  abyss: boolean;
  /** aliados que acompañan al grupo hasta el final de la zona */
  allies: string[];
  /** presagio del combate actual y el forzado para el próximo */
  omen: string | null;
  nextOmen: string | null;
  /** aliado que se libera al ganar el combate de la jaula */
  cage: string | null;
  /** «Listo»: cada jugador marca el paso de sala en el que está listo (ver stamp) */
  ready: Record<string, number>;
  stamp: number;
  /**
   * Jefe de zona vencido: el grupo elige primero sus recompensas (bendición y runa) y, cuando todos están listos,
   * el anfitrión desciende a la zona siguiente (con fundido). Mientras tanto la partida sigue en la zona vencida.
   */
  zoneClear?: boolean;
  /** azar propio de las runas (separado del de la partida: añadir runas no cambia mapas, botín ni combates) */
  runeRng?: number;
  /** duelo 3 contra 3: dueños de cada bando (null = IA) y sus nombres */
  arena?: { a: string; b: string | null; nameA: string; nameB: string };
}

/** Dificultad base de los enemigos: ajuste de vida y daño en la zona 1 y cuánto sube por zona. */
export const DIFF = { base: -0.4, perZone: 0.45 };
export const POTION_PRICE = 25;
export const POTION_HEAL = 0.3;
/** Objetos de equipo que el mercader pone a la venta en cada visita (las runas ya no se venden). */
export const SHOP_ITEMS = 6;

const CATACOMB_MAP: MapProfile = {
  ...COMPACT_MAP,
  openingFights: 2,
  plan: ['combat', 'combat', 'event', 'elite', 'treasure', 'shop', 'combat'],
  rhythmFallback: ['combat', 'combat', 'event', 'elite', 'shop', 'treasure', 'combat'],
  fallback: [
    ['combat', 'combat', 'combat'], ['combat', 'combat', 'combat'], ['event', 'event', 'event'],
    ['elite', 'elite', 'elite'], ['shop', 'shop', 'shop'], ['treasure', 'treasure', 'treasure'],
    ['combat', 'event', 'combat'], ['rest', 'rest', 'rest'], ['boss'],
  ],
};

function makeMap(run: RunState, mods: string[] = []): ActMap {
  // Fase 1.2: el perfil (oficial o compacto) lo marca la partida
  const m = makeActMap(run, catacombEvents(run) ? CATACOMB_MAP : mapProfileOf(run));
  if (mods.includes('sin_descanso')) m.layers = m.layers.map((n) => n.map((k) => (k === 'rest' ? 'combat' : k)));
  return m;
}

export function initialRunePending(run: RunState): HeroSave[] {
  if(run.mapV===1)return run.phase==='map'&&run.zone===0&&run.step===2&&!run.arena
    ? run.heroes.filter(h=>h.runeOffers?.[0]?.src==='start') : [];
  if (!run.initialRuneGate || run.arena || run.phase !== 'map' || run.zone !== 0 || run.step !== 0 || run.fight !== 0) return [];
  return run.heroes.filter((h) => h.runeOffers?.[0]?.src === 'start');
}
export function initialRelicPending(run:RunState):HeroSave[] {
  if(run.phase!=='map'||run.zone!==0||run.step!==0||run.fight!==0||run.arena)return [];
  return run.heroes.filter(h=>h.relicOffers?.[0]?.source==='start');
}

/** Nodos de la sala actual a los que se puede ir desde el último elegido (índices en `map[step]`). */
export function availableNodes(run: Pick<RunState, 'map' | 'links' | 'at' | 'step'> & Partial<Pick<RunState, 'flags' | 'zone'|'mapV'>>): number[] {
  const row = run.map[run.step] ?? [];
  // G4: el pasaje secreto solo se puede elegir si está abierto (nunca es la única salida: su nodo de origen conserva sus caminos)
  const open = (i: number): boolean => row[i] !== 'vault' || secretOpen({ flags: run.flags ?? [], zone: run.zone ?? 0 });
  const from = run.step > 0 && run.at >= 0 ? run.links?.[run.step - 1]?.[run.at] : undefined;
  const ok = (from ?? []).filter((i) => i < row.length && open(i));
  if(run.mapV===1&&run.step>0&&run.at>=0)return ok;
  return ok.length ? ok : row.map((_, i) => i).filter(open);
}

function setMap(run: RunState): void {
  if(run.mapV===1&&run.zone>0&&run.map.length&&run.mapSeed!==undefined){
    (run.mapPast??={})[run.zone-1]={seed:run.mapSeed,map:run.map,links:run.links,trail:run.trail};
  }
  const m = run.mapV===1
    ? generateExpeditionMap({rng:run.mapSeed=seedFrom(`vs-map:${run.seed0??run.rng}:${run.zone}`)},run.zone,run.mods.includes('sin_descanso'),run.noTreasure===1)
    : makeMap(run, run.mods);
  run.map = m.layers; run.links = m.links; run.at = -1; run.trail = [];
}

export interface RunOpts {
  asc?: number;
  /** fecha AAAA-MM-DD para el reto diario */
  daily?: string | null;
  unlocked?: string[];
  nemesis?: unknown[];
  /** modificadores elegidos por el anfitrión (no en el reto diario) */
  mods?: string[];
  /** incluir la zona 4 */
  abyss?: boolean;
  /** Fase 1.2: experimento fijado para toda la expedición (se ignora en el reto diario) */
  exp?: RunState['exp'];
  /** Fase 1.3: 'classic' crea la expedición con el ritmo anterior (pruebas y simulaciones de comparación) */
  rhythm?: 'classic';
  /** El laboratorio no participa en las recompensas de expedición. */
  relics?: false;
  /** Compatibilidad: crear una partida de referencia con el mapa moderno anterior a VS.MAP. */
  legacyMap?: true;
}

export type NewHero = Pick<HeroSave, 'owner' | 'name' | 'cls' | 'routes'> & { mastery?: number; kit?: unknown };
/** H3: configuración de 4 habilidades recibida de la sala, si es válida para la clase. */
export const cleanKit = (cls: ClassId, kit: unknown): string[] | undefined => (Array.isArray(kit) && kit.length === 4 && kitProblem(cls, kit.map(String)) === null ? kit.map(String) : undefined);

/** Niveles en los que se elige una mejora de hechizo. */
/** Kit inicial válido de la clase (uno solo; el Clásico por defecto). */
export const kitOf = (cls: ClassId, routes: readonly string[]): string[] => { const r = routes.find((x) => CLASSES[cls].routes.some((k) => k.id === x)); return [r ?? 'base']; };

/** Semilla y modificadores del reto diario de una fecha: iguales para todo el mundo. */
export function dailyOf(date: string): { seed: number; mods: string[] } {
  const box = { rng: seedFrom(`rda-diario-${date}`) };
  return { seed: box.rng, mods: shuffle(box, [...DAILY_POOL]).slice(0, 2) };
}

export function newRun(code: string, seed: number, players: NewHero[], opts: RunOpts = {}): RunState {
  const daily = opts.daily ? dailyOf(opts.daily) : null;
  const run: RunState = {
    version: 9, eventV: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, pactless: 1, catacombs: 1, forest: 1, ash: 1, abisal: 1, code, asc: daily ? DAILY_ASC : Math.max(0, Math.min(10, opts.asc ?? 0)), daily: opts.daily ?? null, mods: daily?.mods ?? cleanMods(opts.mods ?? []),
    bossPick: [], abyss: !daily && !!opts.abyss, allies: [], omen: null, nextOmen: null, cage: null, ready: {}, stamp: 0,
    unlocked: [...new Set(opts.unlocked ?? [])], flags: [],
    zone: 0, zoneFight: 0, rng: (daily?.seed ?? seed) >>> 0, seed0: (daily?.seed ?? seed) >>> 0, fight: 0, step: 0, map: [], links: [], at: -1, trail: [], phase: 'map', kind: 'combat', combat: null,
    offers: {}, event: null, eventsSeen: [], shop: null, ambush: false, note: ZONES[0]!.intro,
    nemesis: (opts.nemesis ?? []).map(cleanChampion).filter((c): c is Champion => !!c).slice(0, 8), nemesisUsed: [],
    heroes: players.map((p) => ({
      owner: p.owner, name: p.name, cls: p.cls, routes: kitOf(p.cls, p.routes), ...(cleanKit(p.cls, p.kit) ? { kit: cleanKit(p.cls, p.kit) } : {}), hp: 0, level: 1, gold: 0, equip: {}, bag: [], boon: {},
      stats: { dmg: 0, kills: 0, falls: 0, heal: 0, maxGold: 0 },
      relics: [], runes: [], runeBag: [], runeOffers: [], boons: [], boonOffer: null, bag2: { c_vida: 1 }, ups: {}, bossOffer: null, mastery: Math.max(0, Math.min(5, Math.floor(Number(p.mastery) || 0))),
    })),
  };
  // Fase 1.3: el nuevo ritmo es el predeterminado (los diarios anteriores a su fecha conservan el clásico).
  // Fase 1.2: el experimento se fija antes de generar el primer mapa (nunca en el reto diario).
  const rhythm = rhythmFor({ daily: opts.daily, classic: opts.rhythm === 'classic' });
  // Fase 2.0: las expediciones con el ritmo nuevo tampoco usan equipamiento (mismo criterio, también en los diarios)
  if (rhythm) { run.rhythm = rhythm; run.noGear = true; run.runeSys = 2; run.initialRuneGate = true; }
  if(rhythm&&!opts.legacyMap){run.mapV=1;run.balanceV=1;run.chainV=1;run.catacombCatalogV=1;run.noTreasure=1;run.abyss=true;run.mapResolved={};run.mapRewards={};delete run.initialRuneGate;}
  if (rhythm && !daily) {
    if(!run.catacombCatalogV)run.catacombEventV = 1; // Sólo el perfil histórico conserva ese catálogo.
    run.merchantV = 1;
  }
  if (opts.exp && !daily) run.exp = { ...opts.exp };
  setMap(run);
  run.bossPick = ZONES.map((z) => randInt(run, 0, z.bosses.length - 1));
  for (const h of run.heroes) {
    if (rhythm&&opts.relics!==false) { h.relicV=1; h.relicProgress={kills:0}; h.relicOffers=[]; }
    const base = heroMaxHp(h);
    h.boon.hp = run.mods.includes('cristal') ? Math.round(base * -0.25) : run.mods.includes('maldicion') ? Math.round(base * -0.1) : 0;
    if (run.mods.includes('cristal')) h.boon.power = 3;
    // maestría: los niveles que no abren un kit dan oro inicial
    const noKit = Array.from({ length: Math.min(4, h.mastery) }, (_, i) => i + 1).filter((i) => !CLASSES[h.cls].routes[i]).length;
    h.gold = noKit * 25;
    // runa inicial: tres comunes a elegir (2.0: compatibles con las habilidades del héroe; si no, universales)
    if (run.runeSys === 2) {
      h.skillRunes = {}; h.evolutions = [];
      // Fase 4.0: las clases rediseñadas usan su versión nueva en las expediciones del Sistema Rúnico 2.0
      if (REDESIGNS[h.cls]) h.classV = 2;
      // después de fijar la versión de la clase: decide qué reliquias podría usar el héroe
      if (h.relicV === 1) queueRelicOffer(run, h, 'start');
      if(run.mapV!==1)queueOffer(h, makeOffer2(runeBox(run), h, runeSkills(h), 'start'));
    }
    else queueOffer(h, makeOffer(runeBox(run), h, 'start'));
    // Maldición persistente: a cambio de la vida, una runa más para empezar
    if (run.mods.includes('maldicion')) giveRuneOffer(run, h, 'event');
    h.hp = Math.round(heroMaxHp(h) * (run.asc >= 8 ? 0.75 : 1));
  }
  return run;
}

export const zoneOf = (run: RunState): ZoneDef => ZONES[run.zone] ?? ZONES[0]!;
/** Jefe de la zona actual en esta partida. */
export const bossOf = (run: RunState): BossDef => { const z = zoneOf(run); return z.bosses[run.bossPick?.[run.zone] ?? 0] ?? z.bosses[0]!; };
/** Última zona de la partida (2, o 3 con el Abismo). */
export const lastZone = (run: RunState): number => (run.abyss ? ZONES.length : BASE_ZONES) - 1;

/** Azar de las runas de la partida: un flujo propio guardado en `run.runeRng` (sembrado con la semilla de la partida). */
export function runeBox(run: RunState): RngBox {
  if (run.runeRng === undefined) run.runeRng = (seedFrom(`${run.code}:runas`) ^ run.rng) >>> 0;
  return { get rng() { return run.runeRng!; }, set rng(v: number) { run.runeRng = v; } };
}
/**
 * Pone en la cola del héroe una oferta de runas de esta fuente. `rare`: true = rara o mejor, false = común o infrecuente.
 * Sustituye a las antiguas reliquias en eventos y recompensas. Devuelve la oferta (o null si no había runas que ofrecer).
 */
/** Sistema Rúnico 2.0: ¿usa el héroe runas por habilidad? */
export const runes2 = (h: Pick<HeroSave, 'skillRunes'>): boolean => h.skillRunes !== undefined;
/** Habilidades permanentes del héroe que admiten runas, con sus mejoras aplicadas (base de la compatibilidad). */
export function runeSkills(h: HeroSave): SkillView[] {
  return heroSpec(h).spells.filter((sp) => runeEligible(SPELLS[sp.id], sp)).map((sp) => ({ id: sp.id, def: tuned(SPELLS[sp.id]!, sp) }));
}
/** Oferta del 2.0. Si no hay ninguna runa compatible, la recompensa no se pierde: se paga en oro. */
function offer2(run: RunState, h: HeroSave, src: RuneSource, opts: { min?: 'rare' | 'legendary' } = {}): RuneOffer | null {
  const size=src==='shop'?1:3+(h.relicV===1?relicExtra(h,run.zone,'rune'):0);
  const o = makeOffer2(runeBox(run), h, runeSkills(h), src, { zone: run.zone, ...opts, size });
  if (o.runes.length) return queueOffer(h, o);
  h.gold += rejectGold(run.zone);
  return null;
}
/** Runa garantizada de élites, jefes y del primer combate de la zona, en el sistema de la expedición. */
function runeReward(run: RunState, h: HeroSave, src: 'elite' | 'boss' | 'final' | 'combat'): RuneOffer | null {
  if (runes2(h)) return offer2(run, h, src, src === 'final' ? { min: 'legendary' } : src === 'boss' ? { min: 'rare' } : {});
  return src === 'combat' || src === 'elite' ? guaranteedOffer(runeBox(run), h, 'elite', run.zone) : guaranteedOffer(runeBox(run), h, src, run.zone, bossOf(run).id);
}

export function giveRuneOffer(run: RunState, h: HeroSave, src: RuneSource = 'event', rare?: boolean): RuneOffer | null {
  if (runes2(h)) return offer2(run, h, src, rare ? { min: 'rare' } : {});
  const offer = makeOffer(runeBox(run), h, src, { zone: run.zone, ...(rare ? { min: 3 as RuneRarity } : {}) });
  if (rare === false) offer.runes = offer.runes.map((id) => (RUNES[id]!.rarity <= 2 ? id : null)).filter((x): x is string => !!x);
  return queueOffer(h, offer.runes.length ? offer : makeOffer(runeBox(run), h, 'combat'));
}
/**
 * Eventos rúnicos: transforma la primera runa equipada del héroe en otra de la misma familia y rareza superior
 * (si ya es legendaria, en otra legendaria). Devuelve el texto del cambio o null si no lleva runas.
 */
export function transformRune(run: RunState, h: HeroSave): string | null {
  if (h.skillRunes) return transformRune2(run, h);
  const eq = h.runes ?? [];
  if (!eq.length) return null;
  const old = RUNES[eq[0]!]!;
  const pool = RUNE_LIST.filter((r) => r.family === old.family && r.id !== old.id && !r.final && !r.boss && r.rarity === Math.min(4, old.rarity + 1) && (r.stackable || !eq.includes(r.id)));
  const alt = pool.length ? pool : RUNE_LIST.filter((r) => r.family === old.family && r.id !== old.id && !r.final && !r.boss && r.rarity >= Math.min(4, old.rarity) && !eq.includes(r.id));
  if (!alt.length) return null;
  const nu = pick(runeBox(run), alt);
  const before = heroMaxHp(h);
  eq[0] = nu.id;
  h.hp = Math.max(1, Math.min(heroMaxHp(h), h.hp + Math.max(0, heroMaxHp(h) - before)));
  return `${h.name}: ${old.name} → ${nu.name}`;
}
/** ¿Lleva alguna runa que los acontecimientos rúnicos puedan transformar o fundir? */
export const hasRunes = (h: HeroSave): boolean => h.skillRunes ? Object.values(h.skillRunes).some((x) => skillRuneIds(x).length) : !!h.runes?.length;
/**
 * Reforjar en el Sistema Rúnico 2.0: la primera runa engarzada se cambia por otra que encaje, con las demás, en su misma
 * habilidad. Una común pasa a rara; una rara o legendaria, a otra de su rareza. Se prefiere la misma familia; si la
 * habilidad no admite ninguna, la nueva va a otra habilidad del héroe. Nunca baja la rareza ni toca las demás runas.
 */
function transformRune2(run: RunState, h: HeroSave): string | null {
  const skills = runeSkills(h), order: Rarity2[] = ['common', 'rare', 'legendary'];
  for (const from of skills) {
    const ids = skillRuneIds(h.skillRunes?.[from.id]), old = RUNES2[ids[0] ?? ''];
    if (!old) continue;
    const rest = ids.slice(1), floor = order.indexOf(old.rarity), want = order[Math.max(1, floor)]!;
    for (const to of [from, ...skills.filter((x) => x !== from)]) {
      const worn = to === from ? rest : skillRuneIds(h.skillRunes?.[to.id]);
      const fits = RUNE2_LIST.filter((r) => !r.hidden && r.id !== old.id && order.indexOf(r.rarity) >= floor && !placeProblem(r, to.def, h.cls, worn));
      const tiers = [fits.filter((r) => r.rarity === want && r.family === old.family), fits.filter((r) => r.rarity === want), fits.filter((r) => r.rarity === old.rarity), fits];
      const pool = tiers.find((x) => x.length);
      if (!pool) continue;
      const nu = pick(runeBox(run), pool), map = h.skillRunes!;
      if (rest.length) map[from.id] = rest; else delete map[from.id];
      map[to.id] = [...worn, nu.id];
      return `${h.name}: ${old.name} → ${nu.name} (${to.def.name})`;
    }
  }
  return null;
}
/** Eventos rúnicos: sacrifica la última runa equipada (la pierde). Devuelve su nombre o null. */
export function sacrificeRune(h: HeroSave): string | null {
  // 2.0: la última runa engarzada de la última habilidad con runas, primero las de modificación (ninguna otra runa
  // depende de una modificación; así el sacrificio no deja sin efecto a las demás). La habilidad conserva el resto.
  if (h.skillRunes) {
    const sk = Object.keys(h.skillRunes).reverse().find((k) => skillRuneIds(h.skillRunes![k]).length);
    if (!sk) return null;
    const ids = skillRuneIds(h.skillRunes[sk]);
    const id = [...ids].reverse().find((x) => RUNES2[x]?.slot !== 'tf') ?? ids.at(-1)!;
    const rest = ids.filter((x) => x !== id);
    if (rest.length) h.skillRunes[sk] = rest; else delete h.skillRunes[sk];
    return RUNES2[id]?.name ?? id;
  }
  const id = h.runes?.pop();
  if (!id) return null;
  const before = heroMaxHp(h);
  h.hp = Math.max(1, Math.min(heroMaxHp(h), h.hp - Math.max(0, before - heroMaxHp(h))));
  return RUNES[id]?.name ?? id;
}
/** Línea del botín para una oferta de runas. */
const runeLoot = (h: HeroSave, o: RuneOffer | null): FightReport['loot'][number] | null => {
  if (!o) return null;
  // nombres y rareza del catálogo que corresponda (2.0 o anterior)
  const name = (id: string): string => RUNES2[id]?.name ?? RUNES[id]?.name ?? id;
  const rare = o.runes.some((id) => (RUNES2[id] ? RUNES2[id]!.rarity !== 'common' : (RUNES[id]?.rarity ?? 0) >= 3));
  return { owner: h.owner, icon: '✧', name: SOURCE_NAME[o.src], text: `Elige entre ${o.runes.map(name).join(', ')}`, rare };
};
/** Un aliado se une al grupo hasta el final de la zona. */
export function addAlly(run: RunState, id: string): void { if (run.allies.length < 2) run.allies.push(id); }

/** Mejoras de bendición que ya lleva un hechizo. */
const modsOn = (h: Pick<HeroSave, 'boons'>, spell: string): string[] => h.boons.filter((b) => BOON_MODS[b]?.target === spell);
/** Veces que ya se ha mejorado un hechizo en esta partida (bendiciones y mejoras). */
export const upCount = (h: Pick<HeroSave, 'boons' | 'ups'>, spell: string): number => modsOn(h, spell).length + (h.ups[spell]?.length ?? 0);
/** Hechizos únicos de la clase del héroe (el pool del que aprende) que aún no tiene. */
export function newSpellPool(h: Pick<HeroSave, 'cls' | 'boons' | 'routes' | 'level' | 'classV'>): string[] {
  if (redesignOf(h)) return learnablePool(h);
  const owned = new Set(heroSpec({ ...h, owner: '', name: '', equip: {} } as Build).spells.map((sp) => sp.id));
  return [...new Set(patronsOf(h.cls).flatMap((p) => p.spells))].filter((id) => !!SPELLS[id] && SPELLS[id]!.route === 'boon' && !BOON_MODS[id] && !BLESSINGS[id] && !h.boons.includes(id) && !owned.has(id));
}

/** Mejoras que aún puede recibir un hechizo del héroe (genéricas y propias de la clase), respetando el tope. */
export function upgradeChoices(h: HeroSave, id: string): string[] {
  const def = SPELLS[id];
  if (!def) return [];
  const have = [...modsOn(h, id), ...(h.ups[id] ?? [])];
  if (upCount(h, id) >= MAX_SPELL_UPS) return [];
  const generic = Object.keys(UPGRADES).filter((up) => canUpgrade(def, have, up));
  return generic;
}

/** Fase 4.0: probabilidad de que un tesoro ofrezca una habilidad a una clase rediseñada (provisional). */
export const TREASURE_SKILL_CHANCE = 0.35;

/** Opciones que ve cada jugador en las ofertas de hechizos y bendiciones: siempre 3 como máximo, en todas las salas. */
export const OFFER_BASE = 3;
export const OFFER_MASTER = 3;
export const MASTER_LEVEL = 5;
export const offerSize = (h: Pick<HeroSave, 'mastery'>): number => ((h.mastery ?? 0) >= MASTER_LEVEL ? OFFER_MASTER : OFFER_BASE);

/**
 * Santuario: bendiciones pasivas de la clase (hasta 3 en total). Elige una o rechaza.
 */
export function offerBoon(run: RunState, h: HeroSave, size = offerSize(h)): boolean {
  if (h.boonOffer) return true;
  const left = blessingPool(h);
  if (!left.length) return false;
  h.boonOffer = { patron: patronOf(left[0]!)?.id ?? patronsOf(h.cls)[0]!.id, spells: shuffle(run, left).slice(0, Math.max(2, size)) };
  return true;
}

/**
 * H4: bendiciones de clase que puede recibir el héroe: las pasivas de su clase y, en el Arquero, sus mejoras de hechizo
 * (`am_*`). Solo las que encajan con lo que lleva: las que modifican una habilidad concreta exigen tenerla.
 */
export function blessingPool(h: HeroSave): string[] {
  // las clases rediseñadas no usan las bendiciones de su versión anterior (sus jefes dan evoluciones)
  if (redesignOf(h)) return [];
  const have = new Set(heroSpec(h).spells.map((sp) => sp.id));
  const ok = (id: string): boolean => {
    if (h.boons.includes(id)) return false;
    const bl = BLESSINGS[id];
    if (bl) return (!bl.mod || have.has(bl.mod.target)) && (!bl.needs || bl.needs.some((s) => have.has(s)));
    const mod = BOON_MODS[id];
    return !!mod && have.has(mod.target) && upCount(h, mod.target) < MAX_SPELL_UPS;
  };
  return [...new Set(patronsOf(h.cls).flatMap((p) => p.spells))].filter(ok);
}

/** H4: opciones del Santuario (una menos con el modificador Santuario agrietado; mínimo 2). */
export const shrineSize = (run: RunState, h: HeroSave): number => Math.max(2, offerSize(h) - (run.mods.includes('agrietado') ? 1 : 0));

/** H4: recompensa de jefe (y de los eventos que la imitan): una bendición de clase; si no queda ninguna, una mejora de hechizo. */
export function offerBossReward(run: RunState, h: HeroSave): void {
  if (redesignOf(h)) { if (!offerEvolution(h)) h.bossOffer = skillOffer(run, h); return; }
  if (!offerBoon(run, h)) h.bossOffer = buildBossOffer(run, h);
}

/** Fase 4.0: elección de evolución (tras los jefes de zona; como mucho EVOLUTIONS_PER_RUN por expedición). */
export function offerEvolution(h: HeroSave): boolean {
  if (h.evoOffer?.length) return true;
  const have = h.evolutions ?? [];
  if (!redesignOf(h) || have.length >= EVOLUTIONS_PER_RUN) return false;
  const left = evolutionsOf(h.cls).map((e) => e.id).filter((id) => !have.includes(id));
  if (!left.length) return false;
  h.evoOffer = left;
  return true;
}

/**
 * Fase 4.0: oferta de «habilidad nueva o mejora» de las clases rediseñadas (segundo combate, tienda, tesoros y jefes sin
 * evolución): hasta 2 habilidades avanzadas por aprender y el resto, mejoras de las que tiene.
 */
export function skillOffer(run: RunState, h: HeroSave, size = OFFER_BASE): BossOption[] {
  if(h.relicV===1)size+=relicExtra(h,run.zone,'spell');
  const spells: BossOption[] = shuffle(run, learnablePool(h)).slice(0, Math.min(2, size - 1)).map((id) => ({ kind: 'spell', id }));
  const ups = buildBossOffer(run, h, { size }).filter((o) => o.kind === 'up');
  const out = [...spells, ...ups.slice(0, size - spells.length)];
  return out.length ? out : buildBossOffer(run, h, { size });
}

/**
 * Fase 4.0: qué pasa con las runas al sustituir `from` por `to` (sin cambiar nada): las compatibles se trasladan a la
 * habilidad nueva y las demás se pierden. La usan la interfaz (aviso) y la acción (traslado), con el mismo cálculo.
 */
export function replaceRunes(h: HeroSave, from: string, to: string): { kept: string[]; lost: string[]; runes: SkillRunes } {
  const out: SkillRunes = [], lost: string[] = [];
  const def = SPELLS[to];
  // en orden de engarce, con la misma validación que un engarce nuevo (sin repetidos, choques ni runas anuladas)
  for (const id of skillRuneIds(h.skillRunes?.[from])) {
    if (def && !placeProblem(RUNES2[id], def, h.cls, out)) out.push(id); else lost.push(id);
  }
  return { kept: [...out], lost, runes: out };
}

/** Mejoras elegibles en las recompensas y en el comercio. */
export function rewardUpgradeChoices(h: HeroSave, id: string): string[] {
  return upCount(h, id) >= MAX_SPELL_UPS ? [] : [...upgradeChoices(h, id), ...Object.keys(BOON_MODS).filter((m) => BOON_MODS[m]!.target === id && !h.boons.includes(m) && !(h.ups[id] ?? []).includes(m))];
}

export function applySpellUpgrade(h: HeroSave, spell: string, up: string): void {
  if (BOON_MODS[up]) h.boons.push(up);
  else (h.ups[spell] ??= []).push(up);
}

export function applyLearnedSpell(h: HeroSave, id: string, replace?: string): void {
  if (!skillsFull(h) || !replace) {
    h.boons.push(id);
    return;
  }
  const moved = replaceRunes(h, replace, id);
  h.boons = h.boons.map((b) => (b === replace ? id : b));
  if (h.skillRunes) {
    delete h.skillRunes[replace];
    if (moved.runes.length) h.skillRunes[id] = moved.runes;
  }
  delete h.ups[replace];
}

/**
 * Recompensa del jefe, siempre en este orden: 1) mejora de un hechizo que tienes, 2) mejora de otro hechizo que tienes,
 * 3) hechizo nuevo del pool de tu clase. Si no hay mejoras posibles se sustituyen por hechizos nuevos, oro o curación.
 */
export function buildBossOffer(run: RunState, h: HeroSave, opts: { spells?: boolean; size?: number } = {}): BossOption[] {
  const spells = heroSpec(h).spells.filter((sp) => sp.charges === undefined).map((sp) => sp.id);
  const choices = (id: string): string[] => rewardUpgradeChoices(h, id);
  // el jefe ofrece hasta 3 opciones. Si ya no quedan hechizos, mejoras de los que tienes;
  // y si tampoco, oro o curación hasta las 3 de base:
  // si no hay un hechizo o una mejora distintos que ofrecer, la oferta se queda en 3 (así no hay duplicados ni relleno).
  const n = opts.size ?? offerSize(h);
  // H4: las habilidades nuevas ya no salen de recompensas (se desbloquean en la tienda); solo si se pide expresamente
  const out: BossOption[] = opts.spells ? shuffle(run, newSpellPool(h)).slice(0, n).map((id) => ({ kind: 'spell', id })) : [];
  for (const id of shuffle(run, spells.filter((id) => choices(id).length))) { if (out.length >= n) break; out.push({ kind: 'up', spell: id, up: pick(run, choices(id)) }); }
  if (out.length < OFFER_BASE) out.push({ kind: 'gold', amount: 60 + 40 * run.zone });
  if (out.length < OFFER_BASE) out.push({ kind: 'heal' });
  while (out.length < OFFER_BASE) out.push({ kind: 'gold', amount: 30 + 20 * run.zone });
  return out;
}

/** Qué le falta a un jugador para poder seguir (botín, mejoras o bendiciones sin elegir). */
export function pendingOf(run: RunState, h: HeroSave): string[] {
  const out: string[] = [];
  if(h.relicOffers?.length)out.push('reliquia');
  if (run.offers[h.owner]) out.push('botín');
  if (h.bossOffer || h.heldOffers?.length) out.push(run.room?.kind === 'shrine' ? 'mejora del santuario' : 'recompensa');
  if (h.boonOffer) out.push('bendición');
  if (h.evoOffer?.length) out.push('evolución');
  if (h.runeOffers?.length) out.push(h.runeOffers[0]!.src === 'start' ? 'runa inicial' : 'runa');
  out.push(...roomPending(run, h));
  return out;
}
/** Jugadores (presentes) por los que hay que esperar antes de cambiar de sala. */
export function waitingFor(run: RunState, present: readonly string[], hostId: string): HeroSave[] {
  // al empezar la partida no hay nada que reclamar: no hace falta pulsar «Listo»
  return run.heroes.filter((h) => present.includes(h.owner) && (pendingOf(run, h).length > 0 || (run.stamp > 0 && h.owner !== hostId && run.ready[h.owner] !== run.stamp)));
}

/** Desglose de estadísticas de un héroe: clase y nivel, equipo, reliquias, bendiciones y eventos. */
export function statBreakdown(h: HeroSave): Array<{ key: string; name: string; base: number; parts: Array<[string, number]>; total: number }> {
  const spec = heroSpec(h);
  const sum = (list: Array<Stats | undefined>) => sumStats(list);
  const equip = sum(Object.values(h.equip).map((i) => i.stats));
  const rel = sum(runeUnitBonus(h.runes ?? []).stats);
  const pat = sum(patronBonus(h.boons).stats);
  const boon = sum([h.boon]);
  const base = makeHero({ cls: h.cls, name: h.name, owner: h.owner, routes: h.routes, pos: { x: 0, y: 0 }, level: h.level });
  const rows: Array<[string, string, number, number]> = [
    ['hp', 'Vida', base.maxHp, spec.maxHp], ['ap', 'PA', base.maxAp, spec.maxAp], ['mp', 'PM', base.maxMp, spec.maxMp],
    ['power', 'Daño (físico y mágico)', base.power, spec.power], [schoolOf(h.cls) === 'magic' ? 'powerMagic' : 'powerPhys', schoolOf(h.cls) === 'magic' ? 'Daño mágico' : 'Daño físico', 0, (schoolOf(h.cls) === 'magic' ? spec.powerMagic : spec.powerPhys) ?? 0], ['crit', '% Crítico', base.crit, spec.crit], ['armor', 'Armadura', base.armor, spec.armor],
    ['initiative', 'Iniciativa', base.initiative, spec.initiative],
    ...(FEATURES.resistances ? [['resFire', '% Res. fuego', 0, spec.resist.fire ?? 0], ['resIce', '% Res. hielo', 0, spec.resist.ice ?? 0], ['resPoison', '% Res. veneno', 0, spec.resist.poison ?? 0], ['resShadow', '% Res. sombra', 0, spec.resist.shadow ?? 0]] as Array<[string, string, number, number]> : []),
  ];
  return rows.map(([key, name, b, total]) => {
    const k = key as StatKey;
    const parts: Array<[string, number]> = ([['Equipo', equip[k]], ['Runas', rel[k]], ['Bendiciones', pat[k]], ['Eventos y pacto', boon[k]], ['Almas', k === 'armor' && spec.souls !== undefined ? Math.floor(spec.souls / SOULS_PER_ARMOR) * SOUL_ARMOR : 0]] as Array<[string, number]>).filter(([, v]) => v);
    return { key, name, base: b, parts, total };
  });
}

/** Precio con los recargos de la ascensión y del reto diario. */
/** Curación de jefe y hogueras: base + 8% por nivel de Primeros auxilios, −30% desde la ascensión 3. */
export const healOf = (run: RunState, _h: HeroSave, base: number): number => base * (run.asc >= 3 ? 0.7 : 1);

export const priceOf = (run: RunState, base: number): number => Math.round(base * (run.asc >= 4 ? 1.25 : 1) * (run.mods.includes('codicia') ? 2 : 1));

type Build = Pick<HeroSave, 'cls' | 'name' | 'owner' | 'routes' | 'level' | 'equip'> & { classV?: 2; kit?: string[]; boon?: Stats; ups?: Record<string, string[]>; runes?: string[]; relics?: string[]; relicV?:1; relicProgress?:RelicProgress; boons?: string[]; bag2?: Record<string, number>; souls?: number; soulBank?: number; skillRunes?: Record<string, SkillRunes>; evolutions?: string[] };

/** El héroe listo para combatir: clase, nivel, equipo y mejoras. */
export function heroSpec(h: Build, pos: Pos = { x: 0, y: 0 }): UnitSpec {
  const traits: string[] = [];
  // Sistema Rúnico 2.0: sin runas globales (ni sus estadísticas, rasgos o sinergias); van en cada habilidad
  const runes = h.skillRunes ? [] : (h.runes ?? []).filter((id) => !!RUNES[id]).slice(0, RUNE_SLOTS);
  const rb = runeUnitBonus(runes);
  const pat = patronBonus(h.boons ?? []);
  const u = makeHero({ cls: h.cls, name: h.name, owner: h.owner, routes: h.routes, kit: h.kit, pos, level: h.level, bonus: [...Object.values(h.equip).map((i) => i.stats), h.boon, ...rb.stats, ...pat.stats] });
  u.runes = runes;
  // Fase 4.0: clase rediseñada: sus 3 habilidades básicas (las aprendidas llegan con `boons`) y el rasgo de su mecánica
  const rd = redesignOf(h);
  if (rd) {
    u.spells = [...rd.start, ...(rd.aux ?? [])].map((id) => ({ id, cd: 0 }));
    traits.push(rd.trait);
    // el Cargador arcano es del Pistolero anterior: el 2.0 usa su tambor (core/combat/drum.ts)
    delete u.magazine;
    if (h.cls === 'barbaro') delete u.fury;
    if (h.cls === 'carcelero') { delete u.souls; delete u.soulBank; delete u.soulsFight; }
    if (h.cls === 'zorro') delete u.essence;
  }
  for (const t of rb.traits) if (!traits.includes(t)) traits.push(t);
  for (const t of pat.traits) if (!traits.includes(t)) traits.push(t);
  // Carcelero: las almas de toda la partida dan armadura (+1 cada 5)
  if (u.souls !== undefined) { u.souls = Math.max(0, Math.floor(h.souls ?? 0)); u.soulBank = Math.max(0, Math.floor(h.soulBank ?? 0)); u.armor += Math.floor(u.souls / SOULS_PER_ARMOR) * SOUL_ARMOR; }
  // habilidades de bendición y consumibles (con sus usos)
  for (const b of h.boons ?? []) {
    // bendiciones pasivas: un rasgo y, si la tiene, un cambio en un hechizo
    const bl = BLESSINGS[b];
    if (bl) {
      if (bl.trait && !traits.includes(bl.trait)) traits.push(bl.trait);
      if (bl.mod) { const sp = u.spells.find((x) => x.id === bl.mod!.target); if (sp) sp.ups = [b, ...(sp.ups ?? [])]; }
      continue;
    }
    const mod = BOON_MODS[b];
    if (mod) { const sp = u.spells.find((x) => x.id === mod.target); if (sp) sp.ups = [b, ...(sp.ups ?? [])]; }
    else if (SPELLS[b] && !u.spells.some((x) => x.id === b)) u.spells.push({ id: b, cd: 0 });
  }
  for (const [id, n] of Object.entries(h.bag2 ?? {})) if (n > 0 && SPELLS[id]) u.spells.push({ id, cd: 0, charges: n });
  // pasivas de los legendarios equipados
  for (const it of Object.values(h.equip)) {
    const passive = itemPassive(it);
    if (passive && !traits.includes(passive.trait)) traits.push(passive.trait);
  }
  for (const sp of u.spells) {
    if (h.ups?.[sp.id]?.length) sp.ups = [...(sp.ups ?? []), ...h.ups[sp.id]!];
  }
  if (traits.length) u.traits = traits;
  // Sistema Rúnico 2.0: runas de cada habilidad permanente, validadas (lo incompatible o inexistente no se aplica, pero
  // tampoco se borra de la partida guardada) y evoluciones activas
  if (h.skillRunes) {
    u.runeSlots = {};
    for (const sp of u.spells) {
      if (!runeEligible(SPELLS[sp.id], sp)) continue;
      const c = cleanSkillRunes(h.skillRunes[sp.id], tuned(SPELLS[sp.id]!, sp), h.cls);
      if (c) u.runeSlots[sp.id] = c;
    }
    const evo = cleanEvolutions(h.evolutions, h.cls);
    if (evo.length) { u.evolutions = evo; for (const id of evo) EVOLUTIONS[id]?.unit?.(u); }
    // runas que dan una acción auxiliar: se añade una vez, sin ranuras propias
    for (const sp of [...u.spells]) {
      const c: SkillRunes | undefined = u.runeSlots[sp.id];
      const aux = c ? resolveSkill(tuned(SPELLS[sp.id]!, sp), c, h.cls, evo).grantAux : undefined;
      if (aux && SPELLS[aux] && !u.spells.some((x) => x.id === aux)) u.spells.push({ id: aux, cd: 0 });
    }
  }
  if(h.relicV===1) {
    u.relics=[...new Set((h.relics??[]).filter(id=>RELIC_CATALOG[id]))];
    u.relicKills=h.relicProgress?.kills??0;
    const r=relicStats(u.relics);
    u.maxHp=Math.max(1,u.maxHp+r.hp);u.hp=Math.min(u.maxHp,Math.max(1,u.hp+r.hp));
    u.armor+=r.armor;u.crit+=r.crit;u.maxAp+=r.ap;u.ap+=r.ap;u.maxMp+=r.mp;u.mp+=r.mp;
  }
  return u;
}

const STAT_LIMIT: Partial<Record<StatKey, number>> = { ap: 1, mp: 1, status: 1, armor: 8 };

/** Valida un héroe guardado que llega de otro jugador: nada fuera de las reglas del juego. */
export function cleanChampion(x: unknown): Champion | null {
  try {
    const c = x as Champion;
    if (!c || typeof c !== 'object' || !CLASSES[c.cls] || !Array.isArray(c.routes)) return null;
    const routes: string[] = [];
    for (const r of c.routes.slice(0, 2)) if (canPickRoute(c.cls, routes, String(r))) routes.push(String(r));
    if (!routes.length) return null;
    const equip: Partial<Record<Slot, Item>> = {};
    for (const sl of SLOTS) {
      const it = (c.equip ?? {})[sl];
      if (!it || typeof it !== 'object') continue;
      const stats: Stats = {};
      for (const k of Object.keys(STAT_NAME) as StatKey[]) {
        const v = Math.round(Number(it.stats?.[k]) || 0);
        if (v) stats[k] = Math.max(-40, Math.min(STAT_LIMIT[k] ?? 60, v));
      }
      equip[sl] = { slot: sl, name: String(it.name ?? '?').slice(0, 40), rarity: Math.max(0, Math.min(3, Math.floor(Number(it.rarity) || 0))) as Rarity, stats };
    }
    const level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(c.level) || 1)));
    const kit = Array.isArray(c.kit) && kitProblem(c.cls, c.kit.map(String)) === null ? c.kit.map(String) : undefined;
    const known = makeHero({ cls: c.cls, name: 'x', owner: 'x', routes, kit, pos: { x: 0, y: 0 }, level }).spells.map((sp) => sp.id);
    const ups: Record<string, string[]> = {};
    let total = 0;
    for (const id of known) {
      const list: string[] = [];
      for (const up of Array.isArray(c.ups?.[id]) ? c.ups[id]! : []) if (total < 7 && canUpgrade(SPELLS[id]!, list, String(up))) { list.push(String(up)); total++; }
      if (list.length) ups[id] = list;
    }
    return { id: String(c.id ?? '').slice(0, 40) || 'x', name: String(c.name ?? 'Héroe').slice(0, 14), by: String(c.by ?? '').slice(0, 14), cls: c.cls, routes, ...(kit ? { kit } : {}), level, equip, ups,
      asc: Math.max(0, Math.min(10, Math.floor(Number(c.asc) || 0))), won: !!c.won, date: String(c.date ?? '').slice(0, 10), ...(validTitle(c.title) ? { title: validTitle(c.title) } : {}), ...(validFrame(c.frame) ? { frame: validFrame(c.frame) } : {}), ...(validEmblem(c.emblem) ? { emblem: validEmblem(c.emblem) } : {}) };
  } catch {
    return null;
  }
}

/** Foto de un héroe de la partida para guardarlo en el Salón. */
export function championOf(run: RunState, h: HeroSave): Champion {
  return { id: `${run.code}-${run.rng >>> 0}-${h.owner.slice(0, 6)}`, name: h.name, by: h.name, cls: h.cls, routes: [...h.routes], ...(h.kit ? { kit: [...h.kit] } : {}), level: h.level, equip: structuredClone(h.equip), ups: structuredClone(h.ups),
    asc: run.asc, won: run.phase === 'won', date: new Date().toISOString().slice(0, 10) };
}

/** Un héroe guardado como unidad de combate. `owner` null = lo lleva la IA. */
export function championUnit(c: Champion, pos: Pos, team: 'hero' | 'enemy', owner: string | null, o: { hpMul?: number; powerMul?: number; level?: number; name?: string } = {}): UnitSpec {
  const u = heroSpec({ ...c, owner: owner ?? '', level: 1, name: o.name ?? c.name }, pos);
  u.team = team;
  u.owner = owner;
  u.ai = owner ? null : 'champ';
  u.hp = u.maxHp = Math.round(u.maxHp * (o.hpMul ?? 1));
  // Némesis: sus hechizos de héroe hacen el doble de daño; los rebaja con daño negativo
  if ((o.powerMul ?? 1) < 1) u.power -= 4;
  return u;
}

export const heroMaxHp = (h: HeroSave): number => heroSpec(h).maxHp;
const clampHp = (h: HeroSave): void => { h.hp = Math.max(1, Math.min(heroMaxHp(h), h.hp)); };

/** El tablero crece con el grupo: 12×7, 14×8, 16×9, 16×10. */
export function boardSize(players: number): { w: number; h: number } {
  return { w: Math.min(16, 10 + players * 2), h: 6 + players };
}

function enemyList(run: RunState): string[] {
  const n = run.heroes.length;
  const d = run.zoneFight;
  const z = zoneOf(run);
  const b = bossOf(run);
  // Q1: el jefe nunca está solo: mínimo 4 hostiles con él, con papeles distintos (no depende solo de los jugadores).
  // En el desgaste el jefe no está al principio: la primera oleada son 4 enemigos de la zona.
  if (run.kind === 'boss') {
    const enc = bossKit(b.id)?.encounter;
    if (enc?.format === 'attrition' && enc.waves) return [...enc.waves.first];
    return [b.id, ...bossEscortList(run)];
  }
  const pool = z.pools[d < 1 ? 0 : d < 3 ? 1 : 2];
  const elite = run.kind === 'elite';
  const count = n + (d >= 1 ? 1 : 0) + (d >= 3 && n >= 3 ? 1 : 0) - (elite ? 1 : 0) + (run.ambush ? 2 : 0) + (run.asc >= 7 ? 1 : 0) + (run.mods.includes('horda') ? 1 : 0);
  // Las primeras salas enseñan colocación, anticipación y control antes de mezclar los roles.
  const choices = run.zone === 0 && run.catacombs === 1
    ? d === 0 ? z.pools[0].filter((id) => id !== 'calavera')
      : d === 1 ? ['esqueleto', 'arquero', 'calavera', 'murcielago']
      : d === 2 ? ['momia', 'sepulturero', 'espectro', 'gargola', 'arquero']
      : [...z.pools[2], 'limo']
    : undefined;
  const list: string[] = [];
  const forest = run.zone === 1 && run.forest === 1;
  const abisal = run.zone === 3 && run.abisal === 1;
  const control = ['tejedora', 'ent'];
  while (list.length < Math.max(1, count)) {
    const candidates = forest ? pool.filter((id) => !control.includes(id) ||
      list.filter((other) => control.includes(other)).length < (n === 1 ? 1 : 2))
      : abisal ? pool.filter((id) => id !== 'heraldo' || !list.includes(id)) : choices;
    const fresh = candidates?.filter((id) => !list.includes(id));
    list.push(pick(run, fresh?.length ? fresh : candidates ?? pool));
  }
  if (elite) {
    // a partir de la zona 2, un héroe del Salón puede ocupar el lugar del élite
    const pool = run.nemesis.filter((c) => !run.nemesisUsed.includes(c.id));
    if (run.zone >= 1 && pool.length && rand(run) < 0.65) {
      const c = pick(run, pool);
      run.nemesisUsed.push(c.id);
      list.unshift(`nemesis:${c.id}`);
    } else list.unshift(pick(run, z.elites));
  }
  // en grupo, desde el segundo combate siempre hay un tirador que obliga a moverse
  if (n >= 2 && d >= 1 && !list.includes(z.shooter)) list[list.length - 1] = z.shooter;
  if (run.zone === 2 && run.ash === 1 && list.length >= 2) {
    const pair = list[0] === 'verdugo' ? 'forjador' : list[0] === 'inquisidor' ? 'escoria' : undefined;
    const slot = list.findIndex((id, i) => i > 0 && (id !== z.shooter || n === 1));
    if (pair && slot > 0 && !list.includes(pair)) list[slot] = pair;
  }
  if (forest && list[0] === 'alfa' && list.length >= 2 && !list.includes('lobo')) {
    const escort = list.findIndex((id, i) => i > 0 && (id !== z.shooter || n === 1));
    if (escort > 0) list[escort] = 'lobo';
  }
  return list;
}

/** ART.MAP.POC.04: tipo de escenario que pide el encuentro actual (las emboscadas y los acontecimientos, por su tipo). */
const stageRole = (run: RunState): StageRole => (run.kind === 'boss' || run.kind === 'elite' ? run.kind : 'combat');
/** Clave determinista del combate actual para elegir sala (semilla, zona, paso, combate y tipo; no gasta azar). */
const stageKey = (run: RunState): string => `${run.seed0 ?? 0}:${run.zone}:${run.step}:${run.fight}:${run.kind}`;

/**
 * ART.MAP.POC.04: escenarios ilustrados para el combate actual, en orden de preferencia. Todos los combates se juegan
 * en uno de los cinco (normales, élites, jefes, emboscadas, acontecimientos, salas creadas, reto diario, individual y
 * cooperativo); los siguientes de la lista sólo se usan si el reparto no cabe en el primero.
 */
function stagesForFight(run: RunState, units: number): StageLayout[] {
  return stageCandidates(run.zone, stageRole(run), stageKey(run), units).map(stageLayout);
}

/** Combate de la sala actual. `forced`: una sala creada concreta (salas de evento). */
export function buildFight(run: RunState, forced?: RoomDef): CombatSetup {
  const n = run.heroes.length;
  const { h } = boardSize(n);
  const ys = [0, 1, -1, 2].map((o) => Math.floor(h / 2) + o);
  const omen = run.omen;
  const heroes = run.heroes.map((s, i) => {
    const u = heroSpec(s, { x: 1, y: ys[i]! });
    u.hp = Math.max(1, Math.min(u.maxHp, s.hp));
    if (omen === 'sangre') u.power += 2;
    if (omen === 'bendicion') u.shield = Math.round(u.maxHp * 0.2);
    if (omen === 'calma') { u.ap++; u.maxAp++; }
    // pacto y maldiciones de cofre
    const addTrait = (t: string): void => { if (!(u.traits ?? []).includes(t)) u.traits = [...(u.traits ?? []), t]; };
    if (run.pact === 'desatada') addTrait('desatada');
    if (run.pact === 'espinas') addTrait('thorns');
    if (run.pact === 'ceniza') addTrait('ignite');
    if (run.hexes?.some((x) => x.id === 'grilletes')) { u.mp = Math.max(1, u.mp - 1); u.maxMp = Math.max(1, u.maxMp - 1); }
    if (run.hexes?.some((x) => x.id === 'oxido')) u.power -= 2;
    if (catacombEvents(run)) {
      const prep = s.catacombTactic;
      u.shield = (u.shield ?? 0) + (prep?.shield ?? 0) + (run.kind === 'boss' ? run.catacombBossShield ?? 0 : 0);
      u.initiative += prep?.initiative ?? 0;
      u.mp += prep?.mp ?? 0;
      u.maxMp += prep?.mp ?? 0;
    }
    applyEventCombatFx(s, u, run.eventFight?.wave === 0 ? run.eventFight.spec.ap1 ?? 0 : 0);
    return u;
  });
  // aliados (jaulas, eventos y el espíritu del ciervo en el jefe): no cuentan para ganar ni perder
  const temporary = catacombEvents(run) && run.catacombAlly && run.allies.length < 2 ? [run.catacombAlly] : [];
  const allyIds = [...run.allies, ...temporary, ...(run.kind === 'boss' && run.flags.includes(`espiritu_${run.zone}`) ? ['ciervo'] : [])];
  const allies = allyIds.map((id, i) => {
    const a = makeEnemy(id, { x: 0, y: Math.min(h - 1, i * 2 + 1) }, run.zone * 3 + zoneDepth(run, 4), 1);
    a.team = 'hero';
    a.summoner = -1;
    // los aliados no llevan la vida ×2,75 de los enemigos
    a.hp = a.maxHp = Math.round(a.maxHp / ENEMY_SCALING.flatHp);
    return a;
  });
  // salas creadas y publicadas por el creador (y las del juego)
  const custom = forced ?? (run.eventFight ? null : pickCustomRoom(run));
  if (custom) {
    // ART.MAP.POC.04: la sala creada se juega en un escenario ilustrado (el primero de la lista en el que se llegue a todo)
    for (const def of stageCandidates(run.zone, stageRole(run), `${stageKey(run)}:${custom.id}`, roomUnits(custom, n) + allies.length)) {
      const setup = customFight(run, stagedRoom(custom, def), heroes, allies);
      if (setup) return { ...setup, stage: def.id };
    }
  }
  const ids = enemyList(run);
  // la tirada del antiguo pasillo estrecho se conserva para no cambiar el orden de las tiradas de la expedición
  if (run.kind === 'combat' && !run.ambush) rand(run);
  // ART.MAP.POC.04: el tablero es siempre un escenario ilustrado; los encuentros no cambian, sólo el tablero
  const stages = stagesForFight(run, heroes.length + allies.length + ids.length + (run.kind === 'boss' ? 4 : 0));
  for (let attempt = 0; ; attempt++) {
    // si el reparto no cabe en una sala tras varios intentos, se prueba en la siguiente (nunca en un tablero generado)
    const lay: StageLayout = stages[Math.min(stages.length - 1, Math.floor(attempt / 12))]!;
    const w = lay.w, H = lay.h;
    const blocked = new Set([...lay.obstacles, ...lay.voids].map((p) => `${p.x},${p.y}`));
    // casillas de inicio: las del escenario
    const starts = lay.starts.slice(0, Math.max(4, n + 2));
    heroes.forEach((u, i) => { u.pos = { ...starts[i]! }; });
    allies.forEach((a) => { const p = [...starts, ...heroes.map((x) => x.pos)].flatMap((q) => [{ x: q.x + 1, y: q.y }, { x: q.x - 1, y: q.y }, { x: q.x, y: q.y + 1 }, { x: q.x, y: q.y - 1 }]).find((q) => q.x >= 0 && q.y >= 0 && q.x < w && q.y < H && !blocked.has(`${q.x},${q.y}`) && ![...heroes, ...allies].some((o) => o !== a && o.pos.x === q.x && o.pos.y === q.y) && !starts.some((st) => st.x === q.x && st.y === q.y)); if (p) a.pos = p; });
    const taken = new Set([...heroes, ...allies].map((u) => `${u.pos.x},${u.pos.y}`));
    for (const k of starts) taken.add(`${k.x},${k.y}`);
    for (const p of [...lay.obstacles, ...lay.voids]) taken.add(`${p.x},${p.y}`);
    const free = (minX: number, maxX: number): Pos => {
      for (let tries = 0; ; tries++) {
        const p = { x: randInt(run, minX, maxX), y: randInt(run, 0, H - 1) };
        if (!taken.has(`${p.x},${p.y}`)) { taken.add(`${p.x},${p.y}`); return p; }
        // en un escenario las últimas columnas pueden no tener suelo: la casilla libre más alejada de los inicios
        if (tries > 200) {
          let best: Pos | null = null, bd = -1;
          for (let x = 0; x < w; x++) for (let y = 0; y < H; y++) {
            if (taken.has(`${x},${y}`)) continue;
            const d = Math.min(...starts.map((s0) => manh(s0, { x, y })));
            if (d > bd) { bd = d; best = { x, y }; }
          }
          if (best) { taken.add(`${best.x},${best.y}`); return best; }
        }
      }
    };
    // v13: el terreno lo pone el bioma; las púas solo con el presagio de púas
    const traps = Array.from({ length: omen === 'puas' ? 6 : 0 }, () => free(3, w - 4));
    const puddles = omen === 'pantano' ? Array.from({ length: 4 + n * 2 }, () => free(2, w - 4)) : [];
    // el jefe no crece indefinidamente con los combates previos
    const attrition = run.kind === 'boss' && bossKit(bossOf(run).id)?.encounter.format === 'attrition';
    const enemies = ids.map((id, i) => {
      if (id.startsWith('nemesis:')) return nemesisUnit(run, id.slice(8), free(w - 4, w - 1));
      const o = enemyOpts(run, id, i === 0);
      // Q1: la primera oleada del desgaste son comunes de la zona a su profundidad, con el ajuste de oleada
      if (attrition) return makeEnemy(id, free(w - 4, w - 1), zoneDepth(run), n, { ...o, hpMul: o.hpMul * ATTRITION_UNIT.hp, power: wavePower(run, o.power) });
      return makeEnemy(id, free(w - 4, w - 1), zoneDepth(run, run.kind === 'boss' || (run.kind === 'elite' && i === 0) ? 2 : 5), n, o);
    });
    if (run.kind === 'elite' && enemies[0]) enemies[0].rank = 'elite';
    if (run.eventFight) eventFightUnits(run, enemies, heroes, free, w);
    // los enemigos salen repartidos a 5 casillas como mucho de alguna casilla de inicio; los que placan o se mueven poco, más cerca
    for (const e of enemies) taken.delete(`${e.pos.x},${e.pos.y}`);
    for (const e of enemies) { const p = enemyCell(run, e, starts, taken, w, H); if (p) { e.pos = p; taken.add(`${p.x},${p.y}`); } else taken.add(`${e.pos.x},${e.pos.y}`); }
    for (const e of enemies) runEnemyMods(run, e);
    // Q1: objetivos estructurales del jefe (sellos, raíces, puestos, braseros, válvulas, fragmentos) y oleadas del desgaste
    const objectives = placeObjectives(run, taken, starts, w, H);
    const enc = bossEncounterSetup(run);
    const setup: CombatSetup = { seed: randInt(run, 1, 2 ** 31 - 1), w, h: H, obstacles: lay.obstacles, traps, puddles, biome: lay.def.name, units: [...heroes, ...allies, ...enemies, ...objectives], deployCells: starts, ...(enc ?? {}),
      voids: lay.voids, stage: lay.def.id };
    // todo el mundo debe poder llegar a todo el mundo
    const probe = createCombat(setup).state;
    const walk = reachable(probe, heroes[0]!.pos, 99, true).cost;
    if (setup.units.every((u) => walk.has(`${u.pos.x},${u.pos.y}`))) return setup;
  }
}

/** Oleada vigente de un combate especial de acontecimiento (0 = el combate principal). */
export function eventFightWave(run: RunState): Pick<FightSpec, 'kind' | 'extra' | 'boss' | 'rewards'> | undefined {
  const f = run.eventFight;
  return f ? (f.wave === 0 ? f.spec : f.spec.waves?.[f.wave - 1]) : undefined;
}

/**
 * VS.MAP.02.08: composición de los combates especiales sobre el combate normal de la zona. Reutiliza enemigos, sellos
 * y sprites existentes; los jefes especiales sólo añaden rasgos `ev_*` (core/combat/eventMechanics.ts).
 * PROVISIONAL: estadísticas y composición pendientes de balance.
 */
function eventFightUnits(run: RunState, enemies: UnitSpec[], heroes: UnitSpec[], free: (minX: number, maxX: number) => Pos, w: number): void {
  const spec = eventFightWave(run);
  if (!spec) return;
  const n = run.heroes.length, pool = zoneOf(run).pools[1] ?? zoneOf(run).pools[0]!;
  for (let i = 0; i < (spec.extra ?? 0); i++) {
    const id = pick(run, pool);
    enemies.push(makeEnemy(id, free(w - 4, w - 1), zoneDepth(run, 5), n, enemyOpts(run, id, false)));
  }
  const lead = enemies[0];
  const tag = (u: UnitSpec, t: string) => { u.traits = [...(u.traits ?? []), t]; };
  if (spec.boss === 'verdugo' && lead) { lead.name = 'El verdugo arrepentido'; lead.ai = 'melee'; tag(lead, 'ev_verdugo'); }
  if (spec.boss === 'comandante' && lead) {
    lead.name = 'Comandante de la legión'; tag(lead, 'ev_comandante');
    for (let i = 0; i < 2; i++) enemies.push(makeEnemy('esqueleto', free(w - 4, w - 1), zoneDepth(run, 5), n, enemyOpts(run, 'esqueleto', false)));
  }
  if (spec.boss === 'monarca' && lead) {
    lead.name = 'El Monarca Inmortal'; lead.hp = lead.maxHp = Math.round(lead.maxHp * 1.5); tag(lead, 'ev_monarca');
    for (let i = 0; i < 2 + Math.floor(n / 2); i++) enemies.push(objectiveUnit(run, 'sello', free(w - 5, w - 2)));
  }
  if (spec.boss === 'reflejos') {
    const owners = run.eventFight!.owners;
    enemies.length = 0;
    for (const h of run.heroes.filter((x) => owners.includes(x.owner))) {
      // Copia de los hechizos adquiridos al empezar el combate; sin reliquias, runas ni disparadores del héroe.
      const u = heroSpec(h, free(w - 4, w - 1));
      u.team = 'enemy'; u.owner = null; u.ai = 'champ'; u.name = `Reflejo de ${h.name}`;
      u.hp = u.maxHp;
      delete u.relics; delete u.runeSlots; delete u.runes;
      u.traits = (u.traits ?? []).filter((t) => !t.startsWith('ev_'));
      enemies.push(u);
    }
  }
  void heroes;
}

/** Arranca el combate especial (o la oleada siguiente) en la misma sala del acontecimiento. */
export function startEventFight(run: RunState): GameEvent[] {
  const spec = eventFightWave(run);
  if (!spec) return [];
  run.kind = spec.kind;
  run.omen = null;
  run.ambush = false;
  run.event = null;
  const { state, events } = createCombat({ ...buildFight(run), deploy: true });
  run.combat = state;
  run.phase = 'combat';
  run.stamp++;
  return events;
}

/** Presagio, retos, pacto y calor de la forja sobre un enemigo del combate. */
function runEnemyMods(run: RunState, e: UnitSpec): void {
  const omen = run.omen;
  if (omen === 'sangre') e.power += 1;
  if (omen === 'eclipse' && !e.traits?.includes('regen')) e.traits = [...(e.traits ?? []), 'regen'];
  if (omen === 'oro') e.hp = e.maxHp = Math.round(e.maxHp * 1.25);
  if (omen === 'tormenta' || run.mods.includes('veloces')) { e.mp++; e.maxMp++; }
  if (run.mods.includes('veloces')) e.initiative += 4;
  if (omen && run.mods.includes('niebla')) e.hp = e.maxHp = Math.round(e.maxHp * 1.2);
  if (run.mods.includes('reforzados')) e.shield = (e.shield ?? 0) + Math.round(e.maxHp * 0.15);
  const add = (t: string): void => { if (!(e.traits ?? []).includes(t)) e.traits = [...(e.traits ?? []), t]; };
  if (run.pact === 'presteza') { e.mp++; e.maxMp++; }
  if (run.pact === 'cristal') e.crit += 15;
  if (run.pact === 'vacio') add('hambriento');
  // calor de la forja
  if (run.overload) { add('ignifugo'); add('ignite'); }
  if (run.overload === 'overload') { add('pavesa'); e.hp = e.maxHp = Math.round(e.maxHp * 1.2); }
}

/** De dónde salen las salas creadas (la interfaz lo engancha al progreso del creador). Las del juego siempre están. */
let roomSource: () => RoomDef[] = () => [];
export function setRoomSource(fn: () => RoomDef[]): void { roomSource = fn; }
/** Todas las salas creadas disponibles: las del juego y las del creador conectado. */
const builtin = (BUILTIN_ROOMS as unknown[]).map(cleanRoom).filter((r): r is RoomDef => !!r).map((r) => ({ ...r, published: true }));
export const allRooms = (): RoomDef[] => [...builtin, ...roomSource()];

/** ¿Toca una sala creada? Cada sala publicada de esta zona y tipo tiene su probabilidad. */
function pickCustomRoom(run: RunState, kind: string = run.kind, cap = 100): RoomDef | null {
  if (run.arena || run.ambush || run.daily) return null;
  const boss = kind === 'boss' ? bossOf(run).id : null;
  const unknown=run.mapV===1&&run.map[run.step]?.[run.trail[run.step]??-1]==='event';
  const list = allRooms().filter((r) => r.published && r.zone === Math.min(run.zone, 3) && r.kind === kind && (!boss || r.enemies.some((e) => e.kind === boss))
    && (!unknown || !r.enemies.some(e=>e.elite||ENEMIES[e.kind]?.ai==='boss')));
  if (!list.length) return null;
  for (const r of shuffle(run, list)) if (rand(run) * 100 < Math.min(cap, r.chance)) return r;
  return null;
}

/** Combate en una sala creada (ya trasladada a un escenario), escalado como uno normal. Null si no se llega a todo. */
function customFight(run: RunState, r: RoomDef, heroes: UnitSpec[], allies: UnitSpec[]): CombatSetup | null {
  const n = run.heroes.length;
  const flames = run.mods.includes('llamas') || run.pact === 'ceniza';
  const setup = roomSetup(r, heroes, { players: n, depth: zoneDepth(run), opts: (id, first) => { const o = enemyOpts(run, id, first); return { ...o, affixes: flames ? ['ardiente'] : [] }; } }, randInt(run, 1, 2 ** 31 - 1), true);
  const taken = new Set(setup.units.map((u) => `${u.pos.x},${u.pos.y}`));
  const blocked = new Set([...setup.obstacles, ...(setup.voids ?? []), ...(setup.abyss ?? []), ...(setup.braziers ?? [])].map((p) => `${p.x},${p.y}`));
  for (const a of allies) {
    const p = heroes.flatMap((q) => [{ x: q.pos.x + 1, y: q.pos.y }, { x: q.pos.x, y: q.pos.y + 1 }, { x: q.pos.x, y: q.pos.y - 1 }, { x: q.pos.x - 1, y: q.pos.y }])
      .find((q) => q.x >= 0 && q.y >= 0 && q.x < r.w && q.y < r.h && !blocked.has(`${q.x},${q.y}`) && !taken.has(`${q.x},${q.y}`) && !(setup.deployCells ?? []).some((s) => s.x === q.x && s.y === q.y));
    if (!p) continue;
    a.pos = p; taken.add(`${p.x},${p.y}`); setup.units.push(a);
  }
  // Q1: una sala de jefe creada a mano también respeta el mínimo de 4 hostiles (se completa con su escolta)
  if (run.kind === 'boss') {
    const hostiles = setup.units.filter((u) => u.team === 'enemy' && u.ai !== 'pillar').length;
    const blockedAll = new Set([...blocked, ...setup.units.map((u) => `${u.pos.x},${u.pos.y}`), ...(setup.deployCells ?? []).map((p) => `${p.x},${p.y}`)]);
    const bossU = setup.units.find((u) => u.ai === 'boss');
    for (const id of bossEscortList(run).slice(0, Math.max(0, MIN_HOSTILES - hostiles))) {
      const near = bossU?.pos ?? { x: r.w - 2, y: Math.floor(r.h / 2) };
      let at: Pos | null = null;
      for (let d = 1; d <= 6 && !at; d++) for (let dx = -d; dx <= d && !at; dx++) for (let dy = -d; dy <= d && !at; dy++) {
        const p = { x: near.x + dx, y: near.y + dy };
        if (p.x >= 0 && p.y >= 0 && p.x < r.w && p.y < r.h && !blockedAll.has(`${p.x},${p.y}`)) at = p;
      }
      if (!at) break;
      blockedAll.add(`${at.x},${at.y}`);
      setup.units.push(makeEnemy(id, at, zoneDepth(run), n, enemyOpts(run, id, false)));
    }
    setup.encounter = { boss: bossOf(run).id, format: 'classic', players: n, bossIn: !!bossU, pressure: 0, broken: 0 };
  }
  for (const e of setup.units.filter((u) => u.team === 'enemy')) runEnemyMods(run, e);
  for (const w of setup.waves ?? []) for (const e of w.units) runEnemyMods(run, e);
  const probe = createCombat(setup).state;
  const walk = reachable(probe, heroes[0]!.pos, 99, true).cost;
  if (!setup.units.every((u) => u.ai === 'pillar' || walk.has(`${u.pos.x},${u.pos.y}`))) return null;
  return setup;
}

const manh = (a: Pos, b: Pos): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);


/** Casilla de aparición de un enemigo: entre 2 y 5 casillas de alguna casilla de inicio (más cerca si placa o se mueve poco). */
function enemyCell(box: RngBox, e: UnitSpec, starts: Pos[], taken: Set<string>, w: number, h: number): Pos | null {
  const close = e.ai === 'melee';
  const far = e.ai === 'ranged' || e.ai === 'pillar';
  const [lo, hi] = e.ai === 'boss' ? [4, 6] : close ? [2, 3] : far ? [4, 5] : [3, 5];
  const cells: Pos[] = [];
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    if (taken.has(`${x},${y}`)) continue;
    const d = Math.min(...starts.map((s) => manh(s, { x, y })));
    if (d >= lo && d <= hi) cells.push({ x, y });
  }
  if (!cells.length) {
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (!taken.has(`${x},${y}`) && Math.min(...starts.map((s) => manh(s, { x, y }))) >= 2) cells.push({ x, y });
  }
  return cells.length ? pick(box, cells) : null;
}

function nemesisUnit(run: RunState, id: string, pos: Pos): UnitSpec {
  const c = run.nemesis.find((x) => x.id === id)!;
  const n = run.heroes.length;
  const level = 1;
  return championUnit(c, pos, 'enemy', null, { hpMul: 1.9 + 0.7 * (n - 1) + (run.asc >= 1 ? 0.2 : 0), powerMul: 0.5, level, name: `Némesis: ${c.name}` });
}

/**
 * Escoltas del jefe según el número de jugadores. Q1: nunca menos de 3 (4 hostiles contando al jefe);
 * con 4 jugadores, 4. Su vida se ajusta por jugadores (ESCORT_HP) para que el solitario no se ahogue.
 */
export const bossEscorts = (n: number): number => Math.max(MIN_HOSTILES - 1, n);
/** Q1: los comunes de las oleadas del desgaste (son muchos): vida y daño respecto a los de un combate normal. */
export const ATTRITION_UNIT = { hp: 0.7, power: 0.5 } as const;
// Un ajuste de potencia negativo no debe convertirse en una bonificación para la oleada.
const wavePower = (run: RunState, power: number): number =>
  run.balanceV && power < 0 ? power : power * ATTRITION_UNIT.power;
/** Q1: vida de la escolta y de las oleadas del jefe con 1, 2, 3 y 4 jugadores. */
export const ESCORT_HP = [0.6, 0.75, 0.9, 1] as const;
/** Q1: escolta del formato clásico, por papeles (daño, control, apoyo, persecución, protección). */
export function bossEscortList(run: RunState): string[] {
  const b = bossOf(run), n = run.heroes.length;
  const enc = bossKit(b.id)?.encounter;
  const base = [...(enc?.escorts ?? [])];
  if (n >= 4 && enc?.extra) base.push(enc.extra);
  while (base.length < bossEscorts(n)) base.push(pick(run, b.guard));
  return base.slice(0, bossEscorts(n));
}
/** Q1: objetivo estructural de la zona (vida por jugadores y por zona). */
export function objectiveUnit(run: RunState, kind: string, pos: Pos): UnitSpec {
  return makeEnemy(kind, pos, 0, run.heroes.length, { hpMul: (run.balanceV ? 0.45 : 1) * (1 + 0.25 * Math.min(3, run.zone) + (run.asc >= 6 ? 0.1 : 0)) });
}

/** Q1: oleadas del encuentro de desgaste (rondas 3 y 5) y estado del encuentro. */
function bossEncounterSetup(run: RunState): Pick<CombatSetup, 'waves' | 'encounter' | 'intro'> | null {
  if (run.kind !== 'boss') return null;
  const b = bossOf(run), n = run.heroes.length, kit = bossKit(b.id);
  if (!kit) return null;
  const enc = kit.encounter;
  const encounter = { boss: b.id, format: enc.format, players: n, bossIn: enc.format === 'classic', pressure: 0, broken: 0 };
  if (enc.format !== 'attrition' || !enc.waves) return { encounter, intro: `👑 ${enc.intro}` };
  const w = enc.waves, at = { x: 0, y: 0 };
  const reinforcements = run.balanceV && n === 1 && w.solo ? w.solo : w;
  // las oleadas son presión, no un muro: sus comunes llevan algo menos de vida y daño que en un combate normal
  const common = (id: string): UnitSpec => { const o = enemyOpts(run, id, false); return makeEnemy(id, at, zoneDepth(run), n, { ...o, hpMul: o.hpMul * ATTRITION_UNIT.hp, power: wavePower(run, o.power) }); };
  const lt = makeEnemy(w.lieutenant, at, zoneDepth(run), n, enemyOpts(run, w.lieutenant, false));
  lt.rank = 'elite'; lt.name = w.lieutenantName;
  lt.hp = lt.maxHp = Math.round(lt.maxHp * (reinforcements === w ? 0.85 : 0.6));
  const boss = makeEnemy(b.id, at, zoneDepth(run, 2), n, enemyOpts(run, b.id, true));
  const souls = (enc.objectives ?? []).filter((o) => o.with === 'boss').flatMap((o) => Array.from({ length: o.count[n - 1]! }, () => {
    const u = objectiveUnit(run, o.kind, at);
    u.objective = { mech: o.mech, role: o.role, ...(o.ward ? { ward: o.ward } : {}) };
    return u;
  }));
  const waves: Array<Omit<EncounterWave, 'units'> & { units: UnitSpec[] }> = [
    { round: ATTRITION_ROUNDS[0], units: reinforcements.second.map(common), warn: true, label: '¡La segunda oleada entra en la sala!' },
    { round: ATTRITION_ROUNDS[1], units: [boss, lt, ...reinforcements.third.map(common), ...souls], warn: true, boss: true, label: `${boss.name} llega con su séquito.` },
  ];
  for (const wv of waves) for (const e of wv.units) if (e.ai !== 'pillar') runEnemyMods(run, e);
  return { encounter, intro: `👑 ${enc.intro}`, waves };
}

/** Q1: coloca los objetivos estructurales de inicio, repartidos, accesibles y lejos de las casillas de los héroes. */
function placeObjectives(run: RunState, taken: Set<string>, starts: Pos[], w: number, h: number): UnitSpec[] {
  if (run.kind !== 'boss') return [];
  const n = run.heroes.length;
  const out: UnitSpec[] = [];
  for (const o of bossKit(bossOf(run).id)?.encounter.objectives ?? []) {
    if (o.with === 'boss') continue;
    for (let i = 0; i < o.count[n - 1]!; i++) {
      const cells: Pos[] = [];
      for (const gap of [3, 2, 1]) {
        for (let x = 2; x < w; x++) for (let y = 0; y < h; y++) {
          const p = { x, y };
          if (taken.has(`${x},${y}`) || Math.min(...starts.map((s0) => manh(s0, p))) < 3) continue;
          if (out.some((q) => manh(q.pos, p) < gap + 1)) continue;
          cells.push(p);
        }
        if (cells.length) break;
      }
      const at = cells.length ? pick(run, cells) : null;
      if (!at) continue;
      taken.add(`${at.x},${at.y}`);
      const u = objectiveUnit(run, o.kind, at);
      u.objective = { mech: o.mech, role: o.role, ...(o.ward ? { ward: o.ward } : {}) };
      out.push(u);
    }
  }
  return out;
}
/** Refuerzo de zona, ascensión y tamaño del grupo (multiplica la vida y da daño plano). El Abismo es más duro que todo lo anterior. */
export function zoneBoost(run: Pick<RunState, 'asc' | 'zone' | 'heroes'>): number {
  const n = run.heroes.length;
  return (run.asc >= 1 ? 0.1 : 0) + (run.asc >= 9 ? 0.1 : 0) + (run.zone >= 3 ? 0.4 : 0) + run.zone * DIFF.perZone + DIFF.base - Math.max(0, 3 - n) * 0.12;
}
/** G3.0: el jefe recibe el refuerzo de zona algo suavizado (×0.85 cuando es positivo): la subida de vida entre zonas era el mayor pico. */
export const BOSS_BOOST = 0.85;

/** Ascensión y reto diario sobre cada enemigo, y modificadores de élite. */
function enemyOpts(run: RunState, id: string, first: boolean) {
  const n = run.heroes.length;
  const z = zoneOf(run);
  const boost = zoneBoost(run);
  const affixes: string[] = [];
  const abisal = run.abisal === 1 && run.zone === 3 && run.kind !== 'boss';
  const all = Object.keys(AFFIXES).filter((a) => !(abisal && a === 'escindido'));
  if (run.kind === 'elite' && first && z.elites.includes(id)) {
    const cursed = run.flags.includes('cursed_elite');
    if (cursed) run.flags = run.flags.filter((f) => f !== 'cursed_elite');
    affixes.push(...shuffle(run, all).slice(0, (run.asc >= 2 ? 2 : 1) + (cursed ? 2 : 0)));
  } else if (id !== bossOf(run).id) {
    // en grupo y más adelante, más variantes con modificador
    const chance = run.zone * 0.12 + (run.zoneFight >= 2 ? 0.1 : 0) + 0.08 * (n - 1) + (run.asc >= 5 ? 0.15 : 0) + (run.mods.includes('elites') ? 0.4 : 0);
    if (rand(run) < chance) affixes.push(pick(run, all));
  }
  if ((run.mods.includes('llamas') || run.pact === 'ceniza') && !affixes.includes('ardiente')) affixes.push('ardiente');
  const strong = id === bossOf(run).id || (run.kind === 'elite' && first);
  // Q1: la escolta y las oleadas del jefe ajustan su vida al tamaño del grupo (el jefe ya escala por jugadores)
  const escort = run.kind === 'boss' && id !== bossOf(run).id ? ESCORT_HP[Math.max(0, Math.min(3, n - 1))]! : 1;
  const boss = id === bossOf(run).id;
  const curve = run.balanceV ? expeditionCurve(run.zone, n, run.asc, boss) : null;
  const bonus = pactEnemyHp(run.pact, strong) + (run.mods.includes('riesgo') ? 0.12 * Math.min(3, run.zone) : 0) + (boss ? (run.asc >= 6 ? 0.2 : 0) + (run.mods.includes('jefes') ? 0.3 : 0) + (run.flags.includes(`g2_carga_${run.zone}`) ? 0.25 : 0) - (run.flags.includes(weakBossFlag(run.zone)) ? WEAK_BOSS : 0) : (run.flags.includes('g4_sangre') ? SANGRE_HP : 0));
  const baseHp = curve ? curve.hpMul * (1 + bonus) : 1 + (boss && boost > 0 ? boost * BOSS_BOOST : boost) + bonus;
  // La Plañidera sigue entrando en la quinta ronda. Las oleadas previas desgastan menos al grupo pequeño.
  const lament = curve && run.kind === 'boss' && !boss && bossOf(run).id === 'planidera' ? Math.max(0, 3 - n) : 0;
  return {
    affixes,
    catacombs: run.catacombs === 1 && run.zone === 0 && run.kind !== 'boss',
    forest: run.forest === 1 && run.zone === 1 && run.kind !== 'boss',
    ash: run.ash === 1 && run.zone === 2 && run.kind !== 'boss',
    abisal,
    laterList: run.kind !== 'boss' && run.zoneFight >= 1,
    hpMul: escort * baseHp * (1 - 0.15 * lament),
    power: (curve?.power ?? boost * 5) - 2 * lament + (run.flags.includes('g4_sangre') && id !== bossOf(run).id ? SANGRE_POWER : 0) + (run.mods.includes('frenesi') ? 1 : 0) + (run.mods.includes('riesgo') ? Math.min(3, run.zone) : 0) + pactEnemyPower(run.pact),
  };
}

/** Lo que invoca el jefe de la zona, sus pilares y su nombre en la segunda fase. */
/** Vida de los esbirros del jefe respecto a un enemigo normal de la zona. */
export const MINION_HP = 0.6;
/** Esbirros del jefe vivos a la vez (1, 1, 2, 2) y, en total por combate, n + 1. */
export const minionCap = (n: number): number => Math.max(1, Math.ceil(n / 2));
export const bossInfo = (run: RunState): BossInfo => {
  const b = bossOf(run), n = run.heroes.length;
  return {
    // G3.0: los esbirros siguen el refuerzo de zona (antes no, y en la zona 1 tenían más vida que un enemigo normal), con un 60% de vida
    minion: (pos: Pos) => {
      const curve = run.balanceV ? expeditionCurve(run.zone, n, run.asc, false) : null;
      const bo = zoneBoost(run);
      return makeEnemy(b.minion, pos, 0, 1, curve
        ? { hpMul: curve.hpMul * MINION_HP, power: curve.power }
        : { hpMul: Math.max(0.3, (1 + bo) * MINION_HP), power: Math.round(bo * 2.5) });
    },
    pillar: (pos: Pos) => makeEnemy(b.pillar, pos, 0, n),
    pillars: (n >= 3 ? 3 : 2) * (run.asc >= 10 ? 2 : 1),
    minionCap: minionCap(n),
    minionTotal: n + 1,
    phase2Name: b.phase2,
    objective: (kind: string, pos: Pos) => objectiveUnit(run, kind, pos),
  };
};

/** Lleva la cuenta de daño, bajas, caídas y curación de cada héroe a partir de lo ocurrido en combate. */
export function recordEvents(run: RunState, events: GameEvent[], track: { caster: number | null }): void {
  const c = run.combat;
  if (!c) return;
  const ownerOf = (id: number | null): HeroSave | undefined => {
    const u = id === null ? undefined : c.units.find((x) => x.id === id);
    return u?.owner ? run.heroes.find((h) => h.owner === u.owner) : undefined;
  };
  for (const e of events) {
    if (e.t === 'turn') track.caster = null;
    else if (e.t === 'cast') track.caster = e.unit;
    else if (e.t === 'damage') { const h = ownerOf(track.caster); const t = c.units.find((x) => x.id === e.unit); if (h && t?.team === 'enemy') h.stats.dmg += e.amount; }
    else if (e.t === 'heal') { const h = ownerOf(track.caster); if (h) h.stats.heal += e.amount; }
    else if (e.t === 'death') {
      const t = c.units.find((x) => x.id === e.unit);
      if (t?.team === 'hero') { const h = ownerOf(t.id); if (h) h.stats.falls++; }
      else if (t && t.ai !== 'pillar') { const h = ownerOf(track.caster); if (h) h.stats.kills++; }
    }
  }
}


/** Tipo de sala del que sale el botín (la jaula vigilada cuenta como élite). */
export const dropKindOf = (run: Pick<RunState, 'kind' | 'ambush'>): DropKind => (run.kind === 'boss' ? 'boss' : run.kind === 'elite' || run.ambush ? 'elite' : 'combat');

/** Probabilidad de que un combate suelte objeto: sube con el acto; élites y jefes siempre. */
export const dropChance = (act: number, kind: DropKind): number => (kind === 'combat' ? Math.min(0.85, 0.5 + 0.1 * act) : 1);

/** Un objeto de botín según el acto y la sala. */
export function genLoot(run: RunState, kind: DropKind = dropKindOf(run), min: Rarity = 0, h?: Pick<HeroSave, 'cls'>): Item {
  return genItem(run, zoneOf(run).items, run.zone, kind, min, undefined, h ? schoolOf(h.cls) : undefined);
}

/**
 * Botín de objetos: 1 objeto por héroe en combate normal y élite, 2 en jefe (más 1 con la lupa en élites
 * y jefes), con el tipo de daño de ese héroe. Es individual: va directo a cada héroe (si no cabe, a su parte del alijo).
 */
/** Probabilidad de objeto en esta partida (Fase 1.2: el mapa compacto suma la de los combates que se quitan). */
export const dropChanceOf = (run: RunState, kind: DropKind): number =>
  (paceOf(run).map && kind === 'combat' ? Math.min(COMPACT.dropCap, dropChance(run.zone, kind) + COMPACT.dropBonus) : dropChance(run.zone, kind));

function dropLoot(run: RunState, h: HeroSave, kind: DropKind, report: Item[]): void {
  if (!(rand(run) < dropChanceOf(run, kind)) && !(kind === 'elite' && run.pact === 'tirano')) return;
  const extra = 0;
  const n = { combat: 1, elite: 1, boss: 2, shop: 1 }[kind] + extra;
  for (let i = 0; i < n; i++) {
    const it = genLoot(run, kind, kind === 'elite' && run.pact === 'tirano' && i === 0 ? 2 : 0, h);
    // botín individual: directo al héroe; si no le cabe, a su parte del alijo (solo él puede cogerlo)
    if (!receive(h, it)) (run.stash ??= []).push({ ...it, owner: h.owner });
    report.push(it);
  }
}

/**
 * Qué hay detrás de un «?» o de un Tesoro (el mapa solo muestra ? Desconocido, Comerciante, Tesoro, Descanso, Enemigo y Élite).
 * - ?: un evento casi siempre; a veces un combate, una jaula, la Senda de sangre (una por zona) o la Forja del Abismo
 *   (una por zona). Si la llave rúnica de la zona está lista, la Cámara Rúnica. Una continuación pendiente manda sobre todo.
 * - Tesoro: el cofre del grupo o un Santuario de bendiciones, a partes iguales.
 * Usa el dado de la partida, así que es igual en todos los clientes. Las partidas guardadas con salas antiguas siguen igual.
 */
export const UNKNOWN_ODDS = { combat: 0.1, cage: 0.05, sangre: 0.06, forge: 0.12 };
/** Probabilidad máxima de que un «?» sea una sala de evento creada (un combate con historia), y como mucho una por zona. */
export const CUSTOM_EVENT_ROOM_CAP = 30;
/** La exclusión se limita a Zona 1 y a expediciones creadas con el catálogo definitivo. */
export const officialCatacombCatalog = (run:RunState):boolean =>
  run.catacombCatalogV===1&&run.mapV===1&&run.zone===0&&!run.arena;
export function resolveNode(run: RunState, node: NodeKind): NodeKind {
  if (run.arena) return node;
  if(run.mapV===1){
    if(node!=='event')return node;
    const result=resolveUnknown(run,run.noTreasure===1);
    // Los acontecimientos que ya concedieron una llave conservan su desenlace histórico.
    if(!officialCatacombCatalog(run)&&result==='event'&&!followUps(run).length&&secretOpen(run)&&!run.flags.includes(`g4_camara_${run.zone}`))return 'vault';
    return result==='rest'&&run.mods.includes('sin_descanso')?'combat':result;
  }
  if (node === 'treasure') return rand(run) < 0.5 ? 'treasure' : 'shrine';
  if (node !== 'event' || followUps(run).length) return node;
  const z = run.zone;
  if (secretOpen({ flags: run.flags, zone: z }) && !run.flags.includes(`g4_camara_${z}`)) return 'vault';
  const r = rand(run), o = UNKNOWN_ODDS;
  if (r < o.combat) return 'combat';
  if (r < o.combat + o.cage) return 'cage';
  if (r < o.combat + o.cage + o.sangre && !run.flags.includes(`sangre_z${z}`)) { run.flags.push(`sangre_z${z}`); return 'sangre'; }
  if (r < o.combat + o.cage + o.sangre + o.forge && !run.flags.includes(`forja_z${z}`)) { run.flags.push(`forja_z${z}`); return 'forge'; }
  return 'event';
}

/** En el mapa sólo se revela lo que el grupo ha visitado, nunca se tira el dado desde la interfaz. */
export function revealedMapKind(run:RunState,depth:number,index:number):NodeKind {
  const shown=run.map[depth]![index]!;
  const early=expeditionNodeId(run.zone,depth,index);
  if(run.mapV===1&&shown==='event'&&depth>run.step&&run.mapRevealed?.[early]&&run.mapResolved?.[early])return run.mapResolved[early]!;
  if(run.mapV!==1||shown!=='event'||run.trail[depth]!==index||depth>run.step||
    (depth===run.step&&(run.phase==='map'||run.event?.interlude)))return shown;
  const id=expeditionNodeId(run.zone,depth,index);
  return run.mapUnknownEvents?.[id]?.encounter??run.mapResolved?.[id]??shown;
}

/** El anfitrión elige uno de los nodos de la sala actual. */
export function chooseNode(run: RunState, idx: number, present?: readonly string[]): GameEvent[] {
  const required = (h: HeroSave) => !present || present.includes(h.owner);
  const shown = run.map[run.step]?.[idx];
  if (run.phase !== 'map' || !shown || shown === 'altar' || !availableNodes(run).includes(idx) || initialRunePending(run).some(required) || initialRelicPending(run).some(required) || run.heroes.some(h=>required(h)&&h.relicOffers?.length)) return [];
  if(run.mapV===1&&run.zone===0&&run.step===1&&run.heroes.some(h=>required(h)&&h.bossOffer))return [];
  if(run.mapV===1&&(run.trail[run.step]!==undefined||run.mapRewards?.[expeditionNodeId(run.zone,run.step,idx)]))return [];
  const nodeId=expeditionNodeId(run.zone,run.step,idx);
  const official=officialCatacombCatalog(run);
  const chain=shown==='event'?reservedChain(run,nodeId):undefined;
  // Una reserva válida precede tanto al dado normal como a los interludios históricos.
  // Si faltan definición o participantes, no se paga ni se sustituye arbitrariamente.
  // Provisional seguro: una continuación sin participantes vivos se pierde y la sala se resuelve con normalidad,
  // sin recompensas adicionales ni repetir tiradas, para que la expedición nunca quede bloqueada.
  if(chain&&continuationReady(chain)&&!run.mapResolved?.[nodeId]&&!run.heroes.some(h=>h.hp>0&&Object.hasOwn(chain.accepted,h.owner)))chain.status='lost';
  if(chain&&chain.status==='active'&&(!continuationReady(chain)||run.mapResolved?.[nodeId]||
    run.mapUnknownEvents?.[nodeId])){
    run.note='El encuentro no está disponible en este momento.';return [];
  }
  const followId = official||chain?.status==='active'?undefined:nextCatacombEvent(run);
  if (followId) {
    run.catacombFollow!.shift();
    run.eventsSeen.push(followId);
    run.event = { ...openEvent(run, followId), interlude: true };
    run.mapVotes = {};
    run.phase = 'event';
    run.stamp++;
    return [];
  }
  const unseenCatacomb = !official&&catacombEvents(run) ? CATACOMB_STARTERS.filter((id) => !run.eventsSeen.includes(id)) : [];
  const firstCatacomb = run.mapV!==1 && shown === 'event' && unseenCatacomb.length === CATACOMB_STARTERS.length && catacombEvents(run);
  let node = run.mapV===1&&shown==='event'
    ? ((run.mapResolved??={})[nodeId]??=chain?.status==='active'?'event':resolveNode(run,shown))
    : firstCatacomb ? 'event' : resolveNode(run, shown);
  // Defensa ante un resultado histórico prefijado: no se abre la Cámara Rúnica
  // ni se vuelve a tirar el tipo de la desconocida en el catálogo oficial.
  if(official&&node==='vault'){
    node='event';
    if(shown==='event')(run.mapResolved??={})[nodeId]=node;
  }
  // Una sola tirada de rareza objetivo por acontecimiento, con el mismo RNG de expedición.
  // Las continuaciones conservan la rareza reservada y las partidas históricas conservan su selector.
  const unknownEvent=run.mapV===1&&shown==='event'&&(node==='event'||node==='vault')
    ? ((run.mapUnknownEvents??={})[nodeId]??={rarity:chain?.status==='active'?chain.rarity:resolveEventRarity(run)}) : undefined;
  for(const h of run.heroes) if(h.relicV===1) {
    if(shown==='event'){if(h.relics.includes('C46'))h.gold+=3;if(h.relics.includes('C50'))h.hp=Math.min(heroMaxHp(h),h.hp+relicHealing(h,2));}
    if(node==='rest'&&h.relics.includes('C25'))h.hp=Math.min(heroMaxHp(h),h.hp+relicHealing(h,4));
  }
  run.at = idx;
  run.trail[run.step] = idx;
  run.mapVotes = {};
  run.report = null;
  run.dmg0 = Object.fromEntries(run.heroes.map((h) => [h.owner, h.stats.dmg]));
  // El botín antiguo se consume en metaAction. Un cambio de sala no es un cobro.
  if (!present) run.offers = {};
  run.note = '';
  run.stamp++;
  if(chain?.status==='active'){
    unknownEvent!.eventId=chain.continuation;
    run.eventsSeen.push(chain.continuation);
    run.event=openEvent(run,chain.continuation);run.phase='event';
    return [];
  }
  if (node === 'cage') {
    // la jaula está vigilada: hay que ganar el combate para liberar al prisionero
    run.cage = CAGE_ALLY[run.zone] ?? 'mercenario';
    run.ambush = true;
  }
  // G4: la Senda de sangre es un combate endurecido con recompensa conocida
  if (node === 'sangre' && !run.flags.includes('g4_sangre')) run.flags.push('g4_sangre');
  if (node === 'combat' || node === 'elite' || node === 'boss' || node === 'cage' || node === 'sangre') {
    run.kind = node === 'cage' || node === 'sangre' ? 'combat' : node;
    // presagio: a veces (siempre con el modificador), nunca en el jefe
    run.omen = node === 'boss' ? null : run.nextOmen ?? (run.mods.includes('presagios') || rand(run) < 0.3 ? pick(run, OMENS).id : null);
    run.nextOmen = null;
    const { state, events } = createCombat({ ...buildFight(run), deploy: true });
    run.combat = state;
    run.phase = 'combat';
    return events;
  }
  if (node === 'vault') {
    // G4: la Cámara Rúnica tras el pasaje secreto (gasta la llave de la zona)
    run.flags = run.flags.filter((f) => f !== keyFlag(run.zone));
    run.flags.push(`g4_camara_${run.zone}`);
    run.event = { id: 'g4_camara', votes: {} };
    if(unknownEvent)unknownEvent.eventId=run.event.id;
    run.phase = 'event';
    return [];
  }
  // G4: si una decisión anterior tiene continuación pendiente, el evento es esa continuación
  const follow = node === 'event' && !run.arena && !official ? followUps(run) : [];
  if (follow.length) {
    const e = follow[0]!;
    run.eventsSeen.push(e.id);
    run.event = openEvent(run, e.id);
    if(unknownEvent)unknownEvent.eventId=e.id;
    run.phase = 'event';
    return [];
  }
  const narrativeId=node==='event'&&unknownEvent?selectNarrativeEvent(run,unknownEvent.rarity):undefined;
  if(narrativeId&&unknownEvent){
    unknownEvent.eventId=narrativeId;
    run.eventsSeen.push(narrativeId);run.event=openEvent(run,narrativeId);run.phase='event';
    return [];
  }
  if(official&&node==='event'){
    // Se mantiene la tirada de evento y su rareza. Sin candidato válido no hay
    // repetición, cambio de rareza, recompensa, combate creado ni catálogo antiguo.
    if(unknownEvent)unknownEvent.empty=true;
    completeMapNode(run);
    run.event=null;run.step++;run.phase='map';
    run.note='La cámara está vacía. Continuáis la expedición.';
    return [];
  }
  // salas de evento creadas: un combate con su historia y su recompensa
  // como mucho una por zona y nunca con más del 30%: el «?» debe ser casi siempre un evento
  const evRoom = !firstCatacomb && node === 'event' && !run.flags.includes(`evroom_z${run.zone}`) ? pickCustomRoom(run, 'event', CUSTOM_EVENT_ROOM_CAP) : null;
  if (evRoom) {
    if(unknownEvent)unknownEvent.encounter='combat';
    run.flags.push(`evroom_z${run.zone}`);
    run.kind = 'combat';
    run.omen = null;
    const { state, events } = createCombat({ ...buildFight(run, evRoom), deploy: true });
    run.combat = state;
    run.phase = 'combat';
    return events;
  }
  if (node === 'event') {
    const zonal = catacombEvents(run) ? unseenCatacomb.map((id) => ({ id })) : zoneOf(run).events;
    const all = [...zonal, ...(run.arena ? [] : [...COMMON_EVENTS, ...branchStarters(run)])];
    const options = all.filter((e) => !run.eventsSeen.includes(e.id));
    // Fase G2: a veces la sala esconde un evento especial (como mucho uno por zona y sin repetir en la expedición)
    const sp = run.arena || run.flags.includes(`g2z${run.zone}`) ? [] : specialCandidates(run);
    let e: { id: string } = pick(run, firstCatacomb ? zonal : options.length ? options : all);
    if (!firstCatacomb && sp.length && rand(run) < SPECIAL_CHANCE) {
      const total = sp.reduce((n, x) => n + specialWeight(run, x), 0);
      let r = rand(run) * total;
      e = sp.find((x) => (r -= specialWeight(run, x)) < 0) ?? sp[0]!;
      run.flags.push(`g2z${run.zone}`);
    }
    run.eventsSeen.push(e.id);
    run.event = openEvent(run, e.id);
    if(unknownEvent)unknownEvent.eventId=e.id;
    run.phase = 'event';
  } else if (node === 'shop') {
    if (usesMerchant(run)) {
      run.shop = null;
      run.merchant = openMerchant(run);
      run.phase = 'shop';
      return [];
    }
    // Catálogo histórico para partidas y zonas anteriores.
    run.shop = gearless(run) ? gearlessShop(run) : Array.from({ length: SHOP_ITEMS }, (): ShopSlot => {
      const item = genLoot(run, 'shop', 0, pick(run, run.heroes));
      return { item, price: priceOf(run, PRICE[item.rarity]), sold: false };
    });
    // El mercader NO vende runas: son el premio de vencer a un élite o a un jefe de zona (y la runa inicial).
    // consumibles: no se agotan (cada uno compra los suyos)
    if (run.pact !== 'ayuno') for (const id of ['c_vida', 'c_fuego', 'c_humo', 'c_resu']) run.shop!.push({ consumable: id, price: priceOf(run, CONSUMABLES[id]!.price), sold: false });
    run.phase = 'shop';
  } else if (node === 'rest') {
    enterRoom(run, 'rest');
  } else if (node === 'treasure') {
    enterRoom(run, 'chest');
    // Fase 4.0: en los tesoros, las clases rediseñadas pueden encontrar una habilidad (azar de las runas: no altera el mapa)
    for (const h of run.heroes) if (redesignOf(h) && !h.bossOffer && learnablePool(h).length && rand(runeBox(run)) < TREASURE_SKILL_CHANCE) h.bossOffer = skillOffer(run, h);
  } else if (node === 'forge') {
    enterRoom(run, 'forge');
  } else if (node === 'shrine') {
    // H4: el Santuario mejora uno de tus hechizos (las bendiciones de clase pasan a ser la recompensa de los jefes)
    for (const h of run.heroes) h.bossOffer ??= buildBossOffer(run, h, { size: shrineSize(run, h)+(h.relicV===1?relicExtra(h,run.zone,'spell'):0) });
    // El santuario ya no reparte runas: solo templa hechizos. Las runas vienen de élites, jefes y la runa inicial.
    enterRoom(run, 'shrine');
  }
  return [];
}

/** Sala más votada (en empate, la del anfitrión; si no votó, la primera empatada). -1 si nadie ha votado. */
export function mapChoice(run: RunState, hostId: string): number {
  const votes = Object.values(run.mapVotes ?? {}).filter((i) => availableNodes(run).includes(i));
  if (!votes.length) return -1;
  const count = new Map<number, number>();
  for (const v of votes) count.set(v, (count.get(v) ?? 0) + 1);
  const max = Math.max(...count.values());
  const tied = [...count].filter(([, n]) => n === max).map(([i]) => i);
  const hv = run.mapVotes?.[hostId];
  return hv !== undefined && tied.includes(hv) ? hv : tied.sort((a, b) => a - b)[0]!;
}

/** Salir de la tienda o de un evento ya resuelto y volver al mapa. */
function completeMapNode(run:RunState):void {
  const index=run.trail[run.step];
  if(run.mapV===1&&index!==undefined)(run.mapRewards??={})[expeditionNodeId(run.zone,run.step,index)]=true;
}
export function leaveNode(run: RunState, present?: readonly string[]): void {
  if (run.phase === 'map' && run.zoneClear) { advanceZone(run); return; }
  if (run.phase === 'room') {
    if (!roomDone(run)) return;
    const r = run.room!;
    // Sala de recompensas: no es una sala del mapa (no cuenta como paso); después, la reliquia de grupo si la hay
    if (r.kind === 'blessing') {
      run.room = null;
      run.phase = 'map';
      run.note = 'El grupo recoge las recompensas del guardián.';
      if (r.relic && RELIC_EVENTS.some((e) => e.id === r.relic)) { run.event = { id: r.relic, votes: {} }; run.phase = 'event'; }
      return;
    }
    run.note = r.kind === 'forge' ? (run.overload === 'overload' ? '¡El crisol se desborda! El próximo combate será una Sobrecarga de fuego.' : run.overload === 'hot' ? 'El crisol arde: el próximo combate será Ardiente.' : 'Dejáis la forja con el metal aún tibio.')
      : r.kind === 'shrine' ? 'La luz del santuario se apaga tras vosotros.' : r.kind === 'rest' ? r.lines.join(' ') : r.kind === 'chest' ? (r.cursed ? 'El cofre maldito queda atrás.' : 'Repartís el botín del cofre.') : (r.kind === 'altar' ? r.result ?? 'El grupo deja atrás el altar.' : '');
    completeMapNode(run);
    run.room = null;
    run.step++;
    run.phase = 'map';
    return;
  }
  if (run.phase === 'shop' || (run.phase === 'event' && run.event?.result)) {
    // el «Listo» dado en la tienda o el evento vale también para el mapa que sigue
    run.note = run.phase === 'event' ? (run.event?.result ?? '') : run.merchant ? 'Dejáis atrás al Mercader Errante.' : 'Dejáis atrás al mercader de reliquias.';
    const relic = !!run.event?.id.startsWith('reliquia_');
    const interlude = run.event?.interlude;
    const narrative=narrativeEvent(run.event?.id);
    if(run.mapV===1&&run.event?.v2&&narrative&&run.event.id!==EVENT_WAVE_ID){
      // No se pierde el recibo una vez que la instancia activa deja de existir.
      if((narrative.mode==='individual'||narrative.mode==='group'||narrative.mode==='mixed')&&run.event.v2.participants.some(p=>(!present||present.includes(p.owner))&&!p.receipt?.continued))return;
      const id=expeditionNodeId(run.zone,run.step,run.trail[run.step]??run.at);
      const details=(run.mapUnknownEvents??={})[id]??={eventId:run.event.id};
      (run.mapUnknownEvents!)[id]=details;
      details.resolution=run.event.v2;
      completeChain(run,run.event.id,run.event.v2);
    }
    run.shop = null;
    delete run.merchant;
    // VS.MAP.02.08: la decisión lanzó un combate en esta misma sala; la sala se completa al terminarlo.
    if (run.event?.id === EVENT_WAVE_ID) {
      const go = run.event.v2?.winner === 'seguir';
      run.event = null;
      if (go && run.eventFight) { run.eventFight.wave++; startEventFight(run); return; }
      delete run.eventFight;
    } else if (run.eventFight && run.eventFight.wave === 0 && !run.combat) { startEventFight(run); return; }
    run.event = null;
    if (!relic && !interlude) {completeMapNode(run);run.step++;}
    run.phase = 'map';
  }
}

/** Decisión tras cada oleada superada de EVR.013 (acontecimiento interno, no sorteable). */
export const EVENT_WAVE_ID = 'EVR.013.W';

/**
 * Victoria en un combate especial: vida y consumibles se conservan, sin curación gratuita ni recompensas normales.
 * Cada héroe participante recibe la recompensa personal indicada. Con oleadas pendientes, el grupo decide si sigue.
 */
/**
 * Reliquias que actúan al acabar un combate ganado, sea normal o de un acontecimiento (RDA-BUG-305): bajas de L02, curación
 * de C22 y R23, y oro de C11, C43, R37 y L21 (`gold` es el oro del combate que duplica Mano de Midas). `left` es la vida con
 * la que terminó, antes de cualquier recuperación.
 */
function closeRelics(h: HeroSave, u: Unit | undefined, left: number, gold: number, loot: FightReport['loot']): void {
  if(h.relicV!==1)return;
  const max=heroMaxHp(h);
  if(u)relicProgress(h).kills=u.relicKills??relicProgress(h).kills;
  h.hp=Math.min(max,h.hp+(h.relics.includes('C22')?relicHealing(h,3):0)+(h.relics.includes('R23')&&left<max*.4?relicHealing(h,10):0));
  const bonus=(u?.relicBattle?.gold??0)+(h.relics.includes('C43')?5:0)+(h.relics.includes('R37')?15:0)+(h.relics.includes('L21')?gold:0);
  h.gold+=bonus;
  if(bonus)loot.push({owner:h.owner,icon:'💰',name:`+${bonus} de oro`,text:'Bonificaciones de reliquias personales'});
}

function finishEventFight(run: RunState): void {
  const c = run.combat!, f = run.eventFight!, wave = eventFightWave(run)!;
  const loot: FightReport['loot'] = [];
  for (const h of run.heroes) {
    const u = c.units.find((x) => x.owner === h.owner && x.summoner === undefined);
    if (u) for (const sp of u.spells) if (sp.charges !== undefined) h.bag2[sp.id] = Math.max(0, sp.charges);
    const max = heroMaxHp(h);
    h.hp = !u || u.hp <= 0 ? Math.ceil(max * 0.3) : Math.min(max, u.hp);
    for (const t of settleEventFx(run, h, u?.evUsed ?? [], 0)) loot.push({ owner: h.owner, icon: '', name: t, text: 'Acontecimiento' });
    const purse = h.gold, relics = (): void => closeRelics(h, u, u?.hp ?? 0, Math.max(0, h.gold - purse), loot);
    if (!f.owners.includes(h.owner)) { relics(); continue; }
    const ctx = { notes: [] as string[], src: f.source };
    applyAll(run, h, wave.rewards, ctx);
    for (const t of ctx.notes) loot.push({ owner: h.owner, icon: '', name: t, text: 'Recompensa del combate especial' });
    relics();
  }
  run.stamp++;
  run.report = { stamp: run.stamp, kind: run.kind, turns: c.round, gold: 0, loot, items: [], damage: [] };
  run.combat = null;
  run.fight++;
  run.zoneFight++;
  const more = (f.spec.waves?.length ?? 0) > f.wave;
  if (more) {
    run.event = openEvent(run, EVENT_WAVE_ID);
    run.phase = 'event';
    run.note = `Oleada ${f.wave + 1} superada.`;
    return;
  }
  delete run.eventFight;
  completeMapNode(run);
  run.step++;
  run.phase = 'map';
  run.note = 'El combate termina. Cada superviviente recoge su recompensa.';
}

export const eventDef = (run: RunState): import('../content/zona1/events').EventDef|undefined => {
  const narrative=narrativeEvent(run.event?.id);
  if(narrative)return {id:narrative.id,title:narrative.title,text:narrative.intro,options:[]};
  return (catacombEvents(run) && run.event?.v2 ? catacombEventDisplay(run.event.id) : undefined) ?? [...RELIC_EVENTS, ...ZONES.flatMap((z) => z.events), ...COMMON_EVENTS, ...SPECIAL_EVENTS, ...BRANCH_EVENTS].find((e) => e.id === run.event?.id);
};

export function vote(run: RunState, owner: string, idx: number): void {
  const def = eventDef(run);
  if (!def || !run.event || run.event.v2 || run.event.result || !run.heroes.some((h) => h.owner === owner)) return;
  if (Number.isInteger(idx) && idx >= 0 && idx < def.options.length && optionOpen(run, def.options[idx]!)) run.event.votes[owner] = idx;
}

/** Decide por mayoría; en empate manda el voto del anfitrión (o la primera opción empatada). */
export function resolveEvent(run: RunState, hostId: string, present?: readonly string[]): void {
  const ev = run.event;
  const def = eventDef(run);
  if (!ev || !def || ev.v2 || ev.result) return;
  // G4: las opciones bloqueadas no cuentan (ni pueden ganar por empate)
  const count = def.options.map((o, i) => (optionOpen(run, o) ? Object.values(ev.votes).filter((v) => v === i).length : -1));
  const max = Math.max(...count);
  const tied = count.map((c, i) => (c === max ? i : -1)).filter((i) => i >= 0);
  const hostVote = ev.votes[hostId];
  const winner = tied.length > 1 && hostVote !== undefined && tied.includes(hostVote) ? hostVote : tied[0]!;
  const opt = def.options[winner]!;
  // El catálogo histórico combina precio y entrega en una única función.
  // Se ejecuta una sola vez. Un ausente se abstiene del intercambio completo.
  const absent=run.coop && present ? run.heroes.filter(h=>!present.includes(h.owner)) : [];
  const original=absent.map(h=>structuredClone(h));
  const result=opt.apply(run);
  const abstained:string[]=[];
  absent.forEach((h,i)=>{
    const old=original[i]!;
    if (h.gold<old.gold || h.hp<old.hp || (h.escofinas??0)<(old.escofinas??0) ||
        Object.keys(old.bag2).some(k=>(h.bag2[k]??0)<old.bag2[k]!) ||
        old.boons.some(b=>!h.boons.includes(b)) || JSON.stringify(old.equip)!==JSON.stringify(h.equip)) {
      run.heroes[run.heroes.indexOf(h)]=old;
      abstained.push(old.name);
    }
  });
  ev.result = `El grupo elige: ${opt.label}. ${abstained.length ? 'Sin intercambio para '+abstained.join(', ')+'.' : result}`;
  run.heroes.forEach(clampHp);
}

/** Cierra el combate terminado: vida, nivel, oro y botín. */
/**
 * ¿Se puede continuar esta partida guardada? Completa los campos que aún no existían cuando se guardó y la migra.
 * Lo guardado viene de fuera (puede estar cortado o ser de otra versión): si le falta algo esencial, devuelve false.
 */
export function loadable(run: RunState | null): run is RunState {
  if (!run || run.version !== 9 || !sound(run)) return false;
  try {
    completeRun(run);
    migrateRun(run);
    // última comprobación: el motor sabe construir a todos los héroes con lo que llevan
    for (const h of run.heroes) heroSpec(h);
    return true;
  } catch {
    return false;
  }
}

/** Lo que no se puede reconstruir: héroes, mapa, sala actual y el contenido de la fase en la que se guardó. */
function sound(run: RunState): boolean {
  const { heroes, map, zone, step, phase, combat: c } = run;
  if (!Array.isArray(heroes) || !heroes.length || !heroes.every((h) => h && typeof h.owner === 'string' && Object.hasOwn(CLASSES, h.cls) && Number.isFinite(h.hp))) return false;
  if (!ZONES[zone] || !Number.isInteger(step) || step < 0 || !Array.isArray(map) || !map.every(Array.isArray)) return false;
  if (!run.arena && (!map.length || !Array.isArray(run.links) || (!Array.isArray(run.trail) && step > 0))) return false;
  if (phase === 'combat') return !!c && Array.isArray(c.units) && c.units.every((u) => u?.pos && u.statuses && Array.isArray(u.spells)) && Array.isArray(c.order) && Array.isArray(c.obstacles) && Number.isInteger(c.turn);
  if (phase === 'event') return !!run.event;
  if (phase === 'shop') return !!run.shop || !!run.merchant;
  if (phase === 'room') return !!run.room;
  return phase === 'map' || phase === 'won' || phase === 'lost';
}

/** Rellena los campos que faltan en guardados antiguos y retira las referencias a contenido que ya no existe. */
function completeRun(run: RunState): void {
  const base: Partial<RunState> = {
    links: [], trail: [], flags: [], eventsSeen: [], nemesis: [], nemesisUsed: [], allies: [], unlocked: [], mods: [], bossPick: [],
    offers: {}, ready: {}, zoneFight: 0, fight: 0, stamp: 0, asc: 0, daily: null, note: '', kind: 'combat', combat: null, event: null, shop: null,
    ambush: false, abyss: false, omen: null, nextOmen: null, cage: null,
  };
  for (const [k, v] of Object.entries(base)) (run as unknown as Record<string, unknown>)[k] ??= v;
  run.at ??= run.trail.at(-1) ?? -1;
  if (!Number.isFinite(run.rng)) run.rng = run.seed0 ?? seedFrom(run.code);
  for (const h of run.heroes) {
    const hero: Partial<HeroSave> = {
      name: CLASSES[h.cls].name, routes: ['base'], level: 1, gold: 0, equip: {}, bag: [], boon: {}, ups: {}, mastery: 0,
      stats: { dmg: 0, kills: 0, falls: 0, heal: 0, maxGold: 0 }, bossOffer: null, relics: [], boons: [], boonOffer: null, bag2: {},
    };
    for (const [k, v] of Object.entries(hero)) (h as unknown as Record<string, unknown>)[k] ??= v;
    if (h.kit) h.kit = h.kit.filter((id) => SPELLS[id]);
    h.boons = h.boons.filter((id) => SPELLS[id] || BLESSINGS[id] || BOON_MODS[id]);
    if (h.relicV === 1) h.relics = h.relics.filter((id) => RELIC_CATALOG[id]);
    if (h.evolutions) h.evolutions = h.evolutions.filter((id) => EVOLUTIONS[id]);
  }
  for (const u of run.combat?.units ?? []) u.spells = u.spells.filter((sp) => SPELLS[sp.id]);
}

/**
 * ¿La juega una sola persona? Se decide por los héroes de la expedición, no por quién está conectado: un grupo con
 * jugadores ausentes sigue siendo un grupo. En los duelos cuentan también los dueños de las unidades.
 */
export function isSoloRun(run: RunState | null | undefined): boolean {
  if (!run || run.coop) return false;
  const owners = [...run.heroes, ...(run.arena ? run.combat?.units ?? [] : [])].flatMap((x) => (x.owner ? [x.owner] : []));
  return new Set(owners).size <= 1;
}

/** Migra en el sitio una partida guardada a las runas (idempotente: volver a llamarla no cambia nada). */
export function migrateRun(run: RunState): boolean {
  let changed = false;
  // VS.MAP.02.01 ya guardaba el tipo y el estado de la sala. Reconstruir sólo
  // metadatos comprobables de la sala activa, sin volver a tirar ni inventar rareza.
  const index=run.trail[run.step];
  if(run.mapV===1&&index!==undefined){
    const id=expeditionNodeId(run.zone,run.step,index);
    if(run.map[run.step]?.[index]==='event'&&!run.mapUnknownEvents?.[id]){
      const kind=run.mapResolved?.[id];
      if((kind==='event'||kind==='vault')&&run.phase==='event'&&run.event&&!run.event.interlude){
        (run.mapUnknownEvents??={})[id]={eventId:run.event.id};changed=true;
      }else if(kind==='event'&&run.phase==='combat'){
        (run.mapUnknownEvents??={})[id]={encounter:'combat'};changed=true;
      }
    }
  }
  // Se conservan la fila histórica y sus enlaces para no mover el rastro ni alterar el azar.
  if (run.phase === 'room' && run.room?.kind === 'altar') {
    leaveNode(run);
    changed = true;
  }
  for (const h of run.heroes) {
    // Sistema Rúnico 2.0 sin límite: { mod, tf } → colección ordenada (sin perder ninguna runa)
    if (h.skillRunes && migrateSkillRunes(h.skillRunes as Record<string, unknown>)) changed = true;
    const hp=heroMaxHp(h);
    if(migrateRunes(h)){changed=true;h.hp=Math.max(1,Math.min(heroMaxHp(h),h.hp+Math.max(0,heroMaxHp(h)-hp)));}
    if(h.relicV===1&&!h.relicProgress){h.relicProgress={kills:0};changed=true;}
  }
  // Fase 4.0: versión de clase y evoluciones pendientes (sin borrar progreso: solo se descarta lo que no existe)
  for (const h of run.heroes) {
    if (h.classV !== undefined && (h.classV !== 2 || !REDESIGNS[h.cls] || !h.skillRunes)) { delete h.classV; changed = true; }
    if (h.evoOffer) { const ok = h.evoOffer.filter((id) => EVOLUTIONS[id]?.cls === h.cls && !(h.evolutions ?? []).includes(id)); if (ok.length !== h.evoOffer.length) { h.evoOffer = ok.length ? ok : null; changed = true; } }
  }
  // Las ofertas antiguas conservan opciones válidas sin consumir el azar de la partida.
  for (const h of run.heroes) if (h.boonOffer) {
    const offer = h.boonOffer;
    const valid = offer.spells.filter((id) => BLESSINGS[id] || BOON_MODS[id] || SPELLS[id]);
    if (valid.length === offer.spells.length) continue;
    const spells = [...new Set([...valid, ...blessingPool(h)])].slice(0, offer.spells.length);
    h.boonOffer = spells.length ? { ...offer, spells } : null;
    if (!spells.length) h.bossOffer ??= buildBossOffer({ ...run }, h);
    changed = true;
  }
  for (const u of run.combat?.units ?? []) if (u.runeSlots && migrateSkillRunes(u.runeSlots as Record<string, unknown>)) changed = true;
  for (const u of run.combat?.units ?? []) if (u.statuses.hobble) {
    delete u.statuses.hobble;
    changed = true;
  }
  // tiendas guardadas con una reliquia a la venta: se retira la oferta
  if (run.shop?.some((sl) => sl.relic)) { run.shop = run.shop.filter((sl) => !sl.relic); changed = true; }
  if (stageMigration(run)) changed = true;
  return changed;
}

/**
 * ART.MAP.POC.04: un combate guardado en el tablero clásico (sin escenario) pasa a un escenario ilustrado sin perder
 * nada: misma vida, estados, turno, ronda, oleadas y marcas; sólo cambian las casillas (stageAssign.relocateCombat).
 * Idempotente: un combate con escenario no se toca. No gasta el azar de la expedición.
 */
export function stageMigration(run: RunState): boolean {
  const c = run.combat;
  if (!c || c.stage) return false;
  const alive = c.units.filter((u) => u.hp > 0).length;
  const role: StageRole = run.arena ? 'combat' : stageRole(run);
  relocateCombat(c, stageFor(run.zone, role, `${stageKey(run)}:migrate:${c.seed0 ?? stageHash(JSON.stringify(c.order))}`, alive));
  return true;
}

export function finishFight(run: RunState): void {
  const c = run.combat;
  if (!c?.over) return;
  if (run.arena) { run.phase = c.over === 'win' ? 'won' : 'lost'; run.note = `Gana el equipo de ${c.over === 'win' ? run.arena.nameA : run.arena.nameB}.`; return; }
  if (c.over === 'lose') { closeChains(run); delete run.eventFight; run.phase = 'lost'; return; }
  if (run.eventFight && !run.eventFight.spec.normal) { finishEventFight(run); return; }
  if (c.units.some((u) => u.name.startsWith('Némesis: '))) run.flags.push('nemesis');
  // ×1.2 en combates normales y de élite: con zonas más cortas hay menos combates (y menos oro) hasta el jefe
  const gold = Math.round((25 + run.fight * 8 + (run.kind === 'elite' ? 20 : run.kind === 'boss' ? 40 : 0)) * (run.kind === 'boss' ? 1 : 1.2) * (run.mods.includes('codicia') ? 2 : 1) * (run.omen === 'oro' ? 2 : 1) * (run.mods.includes('pobreza') ? 0.5 : 1) * (run.pact === 'avaricia' ? 2 : 1) * (run.mods.includes('ecos_inestables') ? (run.kind === 'combat' ? 0.7 : 1.5) : 1) * (run.flags.includes('g4_sangre') ? 1.5 : 1) * (paceOf(run).map ? COMPACT.goldMul : 1));
  // las maldiciones de cofre y el calor de la forja se gastan con el combate
  run.hexes = (run.hexes ?? []).map((x) => ({ ...x, fights: x.fights - 1 })).filter((x) => x.fights > 0);
  run.overload = null;
  const flawless = c.units.every((u) => u.team !== 'hero' || u.summoner !== undefined || u.hp > 0);
  // Fase G2: el Desafío del Campeón se cobra al ganar la emboscada que provocó
  if (run.flags.includes('g2_desafio')) {
    run.flags = run.flags.filter((f) => f !== 'g2_desafio');
    for (const h of run.heroes) giveRuneOffer(run, h, 'event', true);
    run.note = 'El campeón cae. Su estandarte os deja una runa rara a cada uno.';
  }
  const extra: string[] = [];
  const loot: FightReport['loot'] = [];
  const midasOwners=new Set(run.heroes.filter(h=>h.relicV===1&&h.relics.includes('L21')).map(h=>h.owner));
  // G4: la Senda de sangre paga lo prometido: una reliquia a cada uno
  if (run.flags.includes('g4_sangre')) {
    run.flags = run.flags.filter((f) => f !== 'g4_sangre');
    for (const h of run.heroes) { const l = runeLoot(h, giveRuneOffer(run, h, 'event')); if (l) loot.push(l); }
    run.note = (run.note ? `${run.note} ` : '') + 'La Senda de sangre paga su precio: una runa para cada uno.';
  }
  const found: Record<string, Item[]> = {};
  // Fase 1.2 (mapa compacto): tras el 1.er combate ganado de la zona, una runa; tras el 2.º, una mejora de habilidad
  const opening=run.mapV===1&&run.zone===0&&run.kind==='combat'&&run.map[run.step]?.[run.trail[run.step]??-1]==='combat' ? run.step : -1;
  const early: 'rune' | 'up' | null = run.mapV===1 || !paceOf(run).map || run.kind === 'boss' ? null
    : run.zoneFight === 0 && !run.flags.includes(earlyRuneFlag(run.zone)) ? 'rune'
      : run.zoneFight === 1 && !run.flags.includes(earlyUpFlag(run.zone)) ? 'up' : null;
  if (run.kind === 'boss' && flawless) run.flags.push(`flawless_${run.zone}`);
  if (run.kind === 'boss') run.flags.push(`boss_${run.zone}`);
  for (const h of run.heroes) {
    const u = c.units.find((x) => x.owner === h.owner && x.summoner === undefined);
    const left = u ? u.hp : h.hp;
    // los consumibles gastados no vuelven
    if (u) for (const sp of u.spells) if (sp.charges !== undefined) h.bag2[sp.id] = Math.max(0, sp.charges);
    // botín variado: consumibles (seguros tras élite o jefe)
    if (run.pact !== 'ayuno' && (run.kind !== 'combat' || rand(run) < 0.4)) {
      const r = rand(run), id = r < 0.4 ? 'c_vida' : r < 0.65 ? 'c_fuego' : r < 0.9 ? 'c_humo' : 'c_resu';
      if ((h.bag2[id] ?? 0) < MAX_CONSUMABLE) { h.bag2[id] = (h.bag2[id] ?? 0) + 1; extra.push(`${h.name}: ${CONSUMABLES[id]!.icon} ${CONSUMABLES[id]!.name}`); loot.push({ owner: h.owner, icon: CONSUMABLES[id]!.icon, name: CONSUMABLES[id]!.name, text: 'Consumible de combate' }); }
    }
    // Cosecha de almas del Carcelero: cuentan en toda la partida (cada 5, +0,5 de armadura)
    if (u?.souls !== undefined) {
      const before = Math.floor((h.souls ?? 0) / SOULS_PER_ARMOR);
      h.souls = u.souls;
      h.soulBank = u.soulBank ?? 0;
      const gained = Math.floor(h.souls / SOULS_PER_ARMOR) - before;
      if (gained > 0) extra.push(`${h.name}: ${h.souls} almas, +${gained * SOUL_ARMOR} de armadura`);
    }
    // objetos según la sala; los hechizos solo llegan al vencer al jefe de la zona
    // Fase 2.0: sin equipamiento, el botín de objetos se cobra en oro
    if (gearless(run)) { const g = dropGold(run, dropKindOf(run))*(midasOwners.has(h.owner)?2:1); if (g) { h.gold += g; loot.push({ owner: h.owner, icon: '💰', name: `+${g} de oro`, text: 'Botín del combate' }); } }
    else dropLoot(run, h, dropKindOf(run), (found[h.owner] ??= []));
    // la bendición del jefe ya no se elige aquí: se recibe al empezar la zona siguiente, en la Sala de recompensas (advanceZone)
    const max = heroMaxHp(h);
    // no hay curación gratis tras un combate: solo tras vencer al jefe (o en hogueras, eventos y habilidades).
    // Los caídos se levantan con el 30% de la vida para poder seguir jugando.
    const healPct = run.kind === 'boss' && run.pact !== 'desatada' ? healOf(run, h, 0.5) : 0;
    h.hp = left <= 0 ? Math.max(Math.ceil(max * 0.3), Math.ceil(max * healPct)) : Math.min(max, left + relicHealing(h,Math.ceil(max * healPct)));
    if(h.relicV===1){
      closeRelics(h,u,left,gold,loot);
      if(run.kind==='boss'){
        const o=makeRelicOffer(relicBox(run),h.relics,'boss');
        if(o.exhausted.length){(h.relicExhausted??=[]).push(...o.exhausted);loot.push({owner:h.owner,icon:'',name:'Catálogo legendario agotado',text:'Sin sustitución de recompensa; pendiente de decisión de diseño.'});}
        const id=o.ids[0];if(id){const before=heroMaxHp(h);if(grantRelic(h,id)) {
          h.hp=Math.min(heroMaxHp(h),h.hp+Math.max(0,heroMaxHp(h)-before));
          const r=RELIC_CATALOG[id]!;extra.push(`${h.name}: ${r.name}`);loot.push({owner:h.owner,icon:'',name:r.name,text:relicText(r)});
        }}
      }else if(run.kind==='elite')queueRelicOffer(run,h,'elite');
    }
    h.gold += gold;
    for (const t of settleEventFx(run, h, u?.evUsed ?? [], gold)) extra.push(`${h.name}: ${t}`);
    h.stats.maxGold = Math.max(h.stats.maxGold, h.gold);
    // Runas: solo las sueltan los enemigos con nombre, y entonces SIEMPRE. Un élite (o una emboscada), un jefe de zona
    // y el jefe final garantizan su oferta; un combate normal ya no deja ninguna (la tienda tampoco las vende).
    // Ojo: la runa exclusiva del jefe solo se pasa en jefe y jefe final; un élite nunca debe ofrecerla.
    const rk = runeKindOf(run);
    const ro = rk === 'combat' ? null : runeReward(run, h, rk);
    const rl = runeLoot(h, ro);
    if (rl) { extra.push(`${h.name}: ${rl.name}`); loot.push(rl); }
    if (run.kind === 'boss' && flawless && run.flags.includes(`promesa_${run.zone}`)) { const l = runeLoot(h, giveRuneOffer(run, h, 'event', true)); if (l) { extra.push(`${h.name} (promesa): ${l.name}`); loot.push(l); } }
    // Fase 1.2 (mapa compacto): progresión temprana con las recompensas que ya existen. Una vez por zona (banderas).
    if (early === 'rune' && rk === 'combat') { const el = runeLoot(h, runeReward(run, h, 'combat')); if (el) { extra.push(`${h.name}: ${el.name}`); loot.push(el); } }
    if(opening===0&&!run.flags.includes('vs_map_open_spell')){
      const size=OPENING_SPELL_OPTIONS+(h.relicV===1?relicExtra(h,run.zone,'spell'):0);
      h.bossOffer=shuffle(runeBox(run),learnablePool(h)).slice(0,size).map(id=>({kind:'spell',id}));
      extra.push(`${h.name}: elige un hechizo nuevo`);
    }
    if(opening===1&&!run.flags.includes('vs_map_open_rune')){
      const l=runeLoot(h,offer2(run,h,'start'));if(l)loot.push(l);
    }
    if (early === 'up' && !h.bossOffer && redesignOf(h)) { h.bossOffer = skillOffer(run, h, COMPACT.upgradeChoices + 1); extra.push(`${h.name}: elige una habilidad nueva o una mejora`); }
    else if (early === 'up' && !h.bossOffer) {
      const all = buildBossOffer(run, h, { size: COMPACT.upgradeChoices }), ups = all.filter((o) => o.kind === 'up');
      h.bossOffer = ups.length >= COMPACT.upgradeChoices ? ups.slice(0, COMPACT.upgradeChoices) : all;
      extra.push(`${h.name}: elige una mejora de habilidad`);
    }
  }
  if (early) run.flags.push(early === 'rune' ? earlyRuneFlag(run.zone) : earlyUpFlag(run.zone));
  if(opening===0&&!run.flags.includes('vs_map_open_spell'))run.flags.push('vs_map_open_spell');
  if(opening===1&&!run.flags.includes('vs_map_open_rune'))run.flags.push('vs_map_open_rune');
  completeMapNode(run);
  // recompensa de las salas creadas
  const rw = c.reward;
  if (rw) for (const h of run.heroes) {
    if (rw.gold) { h.gold += rw.gold*(midasOwners.has(h.owner)?2:1); h.stats.maxGold = Math.max(h.stats.maxGold, h.gold); }
    if (rw.item !== undefined) {
      const min = Math.max(0, Math.min(3, rw.item)) as Rarity;
      if (gearless(run)) {const before=h.gold;loot.push(grantBounty(run,h,min>=2?2:1));if(midasOwners.has(h.owner))h.gold+=h.gold-before;}
      else (found[h.owner] ??= []).push(giveItem(run, h, 'elite', min));
    }
    if (rw.relic) { const l = runeLoot(h, giveRuneOffer(run, h, 'event', rw.relic >= 2 ? true : undefined)); if (l) loot.push(l); }
    if (rw.escofinas) { h.escofinas = (h.escofinas ?? 0) + rw.escofinas; loot.push({ owner: h.owner, icon: '🔔', name: `${rw.escofinas} Escofina${rw.escofinas > 1 ? 's' : ''} de Eco`, text: 'Para templar hechizos en la Forja' }); }
  }
  if (rw?.gold) extra.push(`+${rw.gold} de oro de recompensa para cada uno`);
  if (run.cage) { addAlly(run, run.cage); extra.push(`Liberáis al prisionero: ${makeEnemy(run.cage, { x: 0, y: 0 }).name} os acompaña hasta el final de la zona`); run.cage = null; }
  run.stamp++;
  run.note = `Victoria: cada uno gana ${gold} de oro.${extra.length ? ` También: ${extra.join(' · ')}.` : ''}`;
  run.report = { stamp: run.stamp, kind: run.kind, turns: c.round, gold, loot, ...(c.story?.outro ? { outro: c.story.outro, title: c.story.title } : {}), items: Object.entries(found).flatMap(([owner, list]) => list.map((item) => ({ owner, item }))), damage: run.heroes.map((h) => ({ owner: h.owner, name: h.name, dmg: Math.max(0, h.stats.dmg - (run.dmg0?.[h.owner] ?? h.stats.dmg)) })) };
  let debtNote = '';
  if (catacombEvents(run)) {
    for (const h of run.heroes) delete h.catacombTactic;
    delete run.catacombAlly;
    if (run.kind === 'boss') {
      delete run.catacombBossShield;
      const debts = settleCatacombDebts(run);
      if (debts.length) debtNote = ` ${debts.join(' · ')}.`;
    }
  }
  run.omen = null;
  run.ambush = false;
  delete run.eventFight;
  run.fight++;
  run.zoneFight++;
  run.step++;
  run.combat = null;
  run.phase = 'map';
  if (run.kind === 'boss') {
    closeChains(run);
    const won = bossOf(run).win;
    if (run.zone >= lastZone(run)) { run.phase = 'won'; run.note = won; if (run.abyss) run.flags.push('abyss_won'); return; }
    // primero las recompensas del jefe (bendición y runa); el descenso a la zona siguiente lo hace advanceZone
    run.zoneClear = true;
    run.note = `${won}${debtNote} Elegid vuestras recompensas y descended a la siguiente zona cuando estéis listos.`;
  }
}

/** Desciende a la zona siguiente tras vencer a su jefe (lo llama el anfitrión cuando todos han elegido). */
export function advanceZone(run: RunState): void {
  if (!run.zoneClear) return;
  closeChains(run);
  delete run.zoneClear;
  {
    const won = bossOf(run).win;
    // siguiente zona: mapa nuevo y un respiro
    run.zone++;
    run.zoneFight = 0;
    run.step = 0;
    setMap(run);
    run.allies = [];
    for (const h of run.heroes) { h.hp = Math.min(heroMaxHp(h), h.hp + relicHealing(h,run.pact === 'desatada' ? 0 : Math.ceil(heroMaxHp(h) * 0.5))); }
    run.note = `${won} ${zoneOf(run).intro}${run.pact === 'desatada' ? ' El pacto os niega el descanso.' : ' Recuperáis el 50% de la vida.'}`;
    // el prestamista cobra al llegar a la zona siguiente
    if (run.flags.includes(`deuda_${run.zone}`)) {
      run.flags = run.flags.filter((f) => f !== `deuda_${run.zone}`);
      for (const h of run.heroes) { if (h.gold >= 100) h.gold -= 100; else { h.gold = 0; h.boon.hp = (h.boon.hp ?? 0) - 15; clampHp(h); } }
      run.note += ' El prestamista de huesos cobra su deuda.';
    }
    // la recompensa del jefe vencido: cada uno elige su bendición de clase en la Sala de recompensas, al empezar la zona
    // (si ya no le queda ninguna, una mejora de hechizo). La reliquia de grupo se vota al salir de la sala.
    const relic = run.heroes.some(h=>h.relicV===1) ? undefined : RELIC_EVENTS[run.zone - 1];
    for (const h of run.heroes) if (!h.boonOffer && !h.bossOffer && !h.evoOffer?.length) offerBossReward(run, h);
    if (run.heroes.some((h) => h.boonOffer || h.bossOffer || h.evoOffer?.length)) {
      run.room = { kind: 'blessing', zone: run.zone, ...(relic ? { relic: relic.id } : {}) };
      run.phase = 'room';
      run.stamp++;
      return;
    }
    // reliquia de grupo: se vota antes de seguir
    if (relic) { run.event = { id: relic.id, votes: {} }; run.phase = 'event'; }
  }
}

/**
 * Qué recompensa rúnica toca al ganar este combate: élite (también emboscadas), jefe, jefe final o combate normal.
 * Los élites y jefes tienen recompensa garantizada (ver guaranteedOffer).
 */
export function runeKindOf(run: Pick<RunState, 'kind' | 'ambush' | 'zone' | 'abyss'>): 'combat' | 'elite' | 'boss' | 'final' {
  if (run.kind === 'boss') return run.zone >= lastZone(run as RunState) ? 'final' : 'boss';
  return run.kind === 'elite' || run.ambush ? 'elite' : 'combat';
}
/** Mete un objeto en el equipo si la ranura está libre; si no, en la mochila. Devuelve false si no cabe. */
/** Da un objeto nuevo a un héroe (a la ranura libre o a la mochila; si no cabe, se pierde). */
export function giveItem(run: RunState, h: HeroSave, kind: DropKind = 'combat', min: Rarity = 0): Item {
  const it = genLoot(run, kind, min, h);
  // si no le cabe, va a su parte del alijo (nunca se pierde ni se lo lleva otro)
  if (!receive(h, it)) (run.stash ??= []).push({ ...it, owner: h.owner });
  return it;
}

/** Fase 2.0: ¿expedición sin equipamiento? (todas las nuevas; las guardadas antes conservan el suyo). */
export const gearless = (run: Pick<RunState, 'noGear'> | null | undefined): boolean => run?.noGear === true;

/** Fase 2.0: lo que recibe un héroe en lugar de un objeto (para el texto de eventos, salas y el resumen del combate). */
export type Bounty = FightReport['loot'][number];

/**
 * Recompensa de eventos, tesoros y salas que antes daban un objeto. Con equipamiento (partidas anteriores), el objeto de
 * siempre. Sin él, con los sistemas que ya existen y según lo bueno que era el objeto:
 *  - «objeto» corriente → un consumible de combate (si lleva el máximo, oro);
 *  - Uncommon o de élite → una oferta de runa (normal);
 *  - Rare o mejor, o de jefe → una oferta de runa rara.
 */
export function giveReward(run: RunState, h: HeroSave, kind: DropKind = 'combat', min: Rarity = 0): { name: string } {
  if (!gearless(run)) return giveItem(run, h, kind, min);
  return grantBounty(run, h, min >= 2 || kind === 'boss' ? 2 : min >= 1 || kind === 'elite' ? 1 : 0);
}
/**
 * Texto de las pistas de eventos y salas: en las expediciones sin equipamiento dice lo que se recibe de verdad (mismos
 * escalones que giveReward). Las partidas anteriores ven el texto de siempre.
 */
export function rewardHint(run: Pick<RunState, 'noGear'> | null | undefined, text: string): string {
  if (!gearless(run)) return text;
  return text
    .replace(/un objeto (Rare|épico)( o mejor)?/g, 'una runa rara')
    .replace(/un objeto (Uncommon|raro)( o mejor)?/g, 'una runa')
    .replace(/un objeto aleatorio/g, 'un consumible')
    .replace(/un objeto/g, 'un consumible');
}
function grantBounty(run: RunState, h: HeroSave, tier: 0 | 1 | 2): Bounty {
  if (tier > 0) { const l = runeLoot(h, giveRuneOffer(run, h, 'event', tier >= 2 ? true : undefined)); if (l) return l; }
  const r = rand(run), id = r < 0.4 ? 'c_vida' : r < 0.65 ? 'c_fuego' : r < 0.9 ? 'c_humo' : 'c_resu';
  if ((h.bag2[id] ?? 0) < MAX_CONSUMABLE) { h.bag2[id] = (h.bag2[id] ?? 0) + 1; return { owner: h.owner, icon: CONSUMABLES[id]!.icon, name: CONSUMABLES[id]!.name, text: 'Consumible de combate' }; }
  const gold = 30 + 15 * run.zone;
  h.gold += gold;
  h.stats.maxGold = Math.max(h.stats.maxGold, h.gold);
  return { owner: h.owner, icon: '💰', name: `${gold} de oro`, text: 'Llevas el máximo de consumibles' };
}
/**
 * Fase 2.0: el botín de objetos de un combate se paga en oro (lo que valía venderlo), sin decisiones extra. Misma
 * probabilidad y misma tirada de rareza que el objeto al que sustituye. Devuelve el oro ganado.
 */
function dropGold(run: RunState, kind: DropKind): number {
  if (!(rand(run) < dropChanceOf(run, kind)) && !(kind === 'elite' && run.pact === 'tirano')) return 0;
  const n = { combat: 1, elite: 1, boss: 2, shop: 1 }[kind];
  let gold = 0;
  for (let i = 0; i < n; i++) gold += Math.floor(PRICE[rollRarity(run, run.zone, kind, kind === 'elite' && run.pact === 'tirano' && i === 0 ? 2 : 0)] / 2);
  return gold;
}
/** Acciones de equipo que no existen en las expediciones sin equipamiento. */
const GEAR_ACTIONS: ReadonlySet<MetaAction['a']> = new Set(['pick', 'equip', 'unequip', 'give', 'sell', 'stash', 'drop']);

/** Fase 2.0: precio provisional de las runas a la venta (por rareza) y de la mejora de habilidad del mercader. */
export const RUNE_SHOP_PRICE: Record<number, number> = { 1: 60, 2: 90, 3: 140, 4: 200, 5: 280 };
export const UPGRADE_SHOP_PRICE = (zone: number): number => 70 + 20 * zone;
/** Runas que pone a la venta el mercader en una expedición sin equipamiento. */
export const SHOP_RUNES = 3;
function shopRunes2(run: RunState): string[] {
  const out: string[] = [];
  for (let i = 0; out.length < SHOP_RUNES && i < SHOP_RUNES * Math.max(1, run.heroes.length) * 2; i++) {
    const h = run.heroes[i % run.heroes.length]!;
    if (!runes2(h)) continue;
    const id = makeOffer2(runeBox(run), h, runeSkills(h), 'shop', { zone: run.zone, size: 1, exclude: out }).runes[0];
    if (id) out.push(id);
  }
  return out;
}
/**
 * Fase 2.0: catálogo del mercader sin equipamiento: tres runas (cada una la compra un solo jugador y entra como oferta
 * de runa, con el flujo de siempre) y una mejora de habilidad (una por jugador y visita). Las runas salen del azar
 * propio de las runas, así que no cambian mapas, botín ni combates.
 */
function gearlessShop(run: RunState): ShopSlot[] {
  // 2.0: runas que encajan en las habilidades de alguien del grupo (una por héroe, por turnos, sin repetir)
  const runes = run.runeSys === 2 ? shopRunes2(run) : makeOffer(runeBox(run), { runes: [], runeBag: [] }, 'event', { zone: run.zone, size: SHOP_RUNES }).runes;
  const rar = (id: string): number => (RUNES2[id] ? RARITY2_CSS[RUNES2[id]!.rarity] : RUNES[id]!.rarity);
  const out: ShopSlot[] = runes.map((id) => ({ rune: id, price: priceOf(run, RUNE_SHOP_PRICE[rar(id)] ?? 120), sold: false }));
  out.push({ upgrade: true, boughtBy: [], price: priceOf(run, UPGRADE_SHOP_PRICE(run.zone)), sold: false });
  return out;
}

function receive(h: HeroSave, item: Item): boolean {
  if (!h.equip[item.slot]) h.equip[item.slot] = item;
  else if (h.bag.length < BAG_SIZE) h.bag.push(item);
  else return false;
  return true;
}

export type MetaAction =
  | { a: 'pick'; idx: number }
  | { a: 'vote'; idx: number }
  | EventDecision
  | { a: 'equip'; idx: number }
  | { a: 'unequip'; slot: Slot }
  | { a: 'give'; idx: number; to: string }
  | { a: 'sell'; idx: number }
  | { a: 'stash'; idx: number; op: 'equip' | 'bag' | 'split' }
  | { a: 'drop'; idx: number }
  | { a: 'buy'; idx: number }
  | MerchantPurchase
  | { a: 'potion' }
  | { a: 'bossreward'; idx: number; replace?: string }
  | { a: 'evolve'; idx: number }
  | { a: 'boon'; idx: number }
  | ({ a: 'rune' } & RuneOp)
  | {a:'relic';op:'take'|'reroll';key:string;id?:string}
  | {a:'rune-reroll';key:string}
  | { a: 'ready'; value?: boolean }
  | { a: 'mapvote'; idx: number; nodeId?:string }
  | { a: 'train'; op: string }
  | ({ a: 'room' } & RoomOp);

/** Acciones de un jugador fuera del combate. Devuelve un mensaje de error o null si se aplicó. */
export function metaAction(run: RunState, owner: string, a: MetaAction, present?: readonly string[]): string | null {
  // Fase 2.0: las expediciones nuevas no tienen equipo (ni mochila, ni alijo, ni venta)
  if (gearless(run) && GEAR_ACTIONS.has(a.a)) return 'Esta expedición no usa equipamiento';
  if (a.a === 'train') return trainingAction(run, owner, a.op);
  const h = run.heroes.find((x) => x.owner === owner);
  if (!h) return 'No formas parte de esta partida';
  if (run.phase === 'combat') return 'No se puede en combate';
  switch (a.a) {
    case 'rune-reroll': {
      const offer=h.runeOffers?.[0];
      if(h.relicV!==1||!h.relics.includes('C49')||h.relicProgress?.runeRerollZone===run.zone)return 'Renovación no disponible';
      if(!offer||offer.sys!==2||a.key!==offerKey2(offer,h.runeOffers!.length))return 'La recompensa ha cambiado';
      if(offer.src==='shop')return 'Una runa comprada no admite renovación';
      const source=runeBox(run),box={rng:source.rng};
      const replacement=makeOffer2(box,h,runeSkills(h),offer.src,{zone:run.zone,size:offer.runes.length,exclude:offer.runes,min:offer.min??(offer.src==='final'?'legendary':offer.src==='boss'?'rare':undefined)});
      if(!replacement.runes.length)return 'No hay runas disponibles para renovar';
      source.rng=box.rng;h.runeOffers![0]=replacement;relicProgress(h).runeRerollZone=run.zone;break;
    }
    case 'relic': {
      if(h.relicV!==1)return 'Esta expedición no tiene reliquias personales';
      const before=heroMaxHp(h),err=relicAction(run,h,a.op,a.key,a.id);
      if(err)return err;
      h.hp=Math.max(1,Math.min(heroMaxHp(h),h.hp+Math.max(0,heroMaxHp(h)-before)));
      // La recompensa rúnica inicial se muestra después de elegir la reliquia.
      if(a.op==='take'&&(a.id==='C47'||a.id==='R38')){
        const opening=h.runeOffers?.[0];
        if(opening?.src==='start'&&opening.sys===2){
          const extra=relicExtra(h,run.zone,'rune');
          if(extra){const generated=makeOffer2(runeBox(run),h,runeSkills(h),'start',{size:extra,exclude:opening.runes});
            opening.runes.push(...generated.runes);opening.nonce=generated.nonce;}
        }
      }
      break;
    }
    case 'room': return roomAction(run, h, a);
    case 'rune': {
      // Sistema Rúnico 2.0: el anfitrión valida aquí propiedad, compatibilidad, repetidos y choques (sin sustituciones)
      if (runes2(h)) {
        const action = a as unknown as Rune2Action;
        if (initialRunePending(run).includes(h) && (action.op !== 'apply' || !action.offer)) return 'Engarza tu runa inicial para continuar';
        const err = runeAction2(h, action, runeSkills(h), run.zone);
        if (err) return err;
        break;
      }
      const before = heroMaxHp(h);
      const err = runeAction(h, a);
      if (err) return err;
      // la vida que dan (o quitan) las runas se ajusta como con el equipo
      h.hp = Math.max(1, Math.min(heroMaxHp(h), h.hp + Math.max(0, heroMaxHp(h) - before)));
      break;
    }
    case 'pick': {
      const list = run.offers[owner];
      if (!list) return 'No tienes botín pendiente';
      const item = list[a.idx];
      const before = heroMaxHp(h);
      if (item && !receive(h, item)) return 'Mochila llena: tira, da o vende algo antes';
      h.hp += Math.max(0, heroMaxHp(h) - before);
      delete run.offers[owner];
      break;
    }
    case 'stash': {
      const item = run.stash?.[a.idx];
      if (!item) return 'Ese objeto ya no está en el alijo';
      if (item.owner && item.owner !== owner) return 'Ese objeto es de otro jugador';
      delete item.owner;
      const before = heroMaxHp(h);
      if (a.op === 'equip') {
        const old = h.equip[item.slot];
        if (old && h.bag.length >= BAG_SIZE) return 'Mochila llena: no cabe lo que llevas puesto';
        if (old) h.bag.push(old);
        h.equip[item.slot] = item;
      } else if (a.op === 'bag') {
        if (h.bag.length >= BAG_SIZE) return `Mochila llena (${BAG_SIZE})`;
        h.bag.push(item);
      } else {
        // vender: al 50%, para quien lo encontró
        h.gold += Math.floor(PRICE[item.rarity] / 2);
      }
      run.stash!.splice(a.idx, 1);
      h.hp = Math.max(1, Math.min(heroMaxHp(h), h.hp + Math.max(0, heroMaxHp(h) - before)));
      break;
    }
    case 'event2': return decideEvent(run, owner, a);
    case 'vote':
      if (run.event?.v2 || run.phase !== 'event') return 'No hay votación';
      vote(run, owner, a.idx);
      break;
    case 'equip': {
      const item = h.bag[a.idx];
      if (!item) return 'Objeto no encontrado';
      const old = h.equip[item.slot];
      const before = heroMaxHp(h);
      h.bag.splice(a.idx, 1);
      if (old) h.bag.push(old);
      h.equip[item.slot] = item;
      // la vida que da el objeto nuevo se suma también a la vida actual
      h.hp = Math.max(1, Math.min(heroMaxHp(h), h.hp + heroMaxHp(h) - before));
      break;
    }
    case 'unequip': {
      const item = h.equip[a.slot];
      if (!item) return 'Ranura vacía';
      if (h.bag.length >= BAG_SIZE) return 'Mochila llena';
      delete h.equip[a.slot];
      h.bag.push(item);
      clampHp(h);
      break;
    }
    case 'give': {
      const item = h.bag[a.idx];
      const to = run.heroes.find((x) => x.owner === a.to && x !== h);
      if (!item || !to) return 'No se puede dar';
      if (!receive(to, item)) return `${to.name} tiene la mochila llena`;
      h.bag.splice(a.idx, 1);
      clampHp(to);
      break;
    }
    case 'drop':
      if (!h.bag[a.idx]) return 'Objeto no encontrado';
      h.bag.splice(a.idx, 1);
      break;
    case 'sell': {
      const item = h.bag[a.idx];
      if (run.phase !== 'shop' || !item) return 'Solo se vende en la tienda';
      h.bag.splice(a.idx, 1);
      h.gold += Math.floor(PRICE[item.rarity] / 2);
      break;
    }
    case 'merchantbuy': return buyMerchant(run, h, a);
    case 'buy': {
      const slot = run.shop?.[a.idx];
      if (run.phase !== 'shop' || !slot || slot.sold) return 'Ya no está a la venta';
      const price=relicPrice(h,slot.price);
      if (h.gold < price) return 'No tienes oro suficiente';
      if (slot.consumable) { if ((h.bag2[slot.consumable] ?? 0) >= MAX_CONSUMABLE) return `Llevas el máximo (${MAX_CONSUMABLE})`; h.bag2[slot.consumable] = (h.bag2[slot.consumable] ?? 0) + 1; h.gold -= price; break; }
      if (slot.relic) return 'Las reliquias ya no se venden';
      if (slot.upgrade) {
        if (slot.boughtBy?.includes(owner)) return 'Ya compraste tu mejora en esta visita';
        if (h.bossOffer) return 'Elige antes la recompensa que tienes pendiente';
        // Fase 4.0: las clases rediseñadas también encuentran aquí habilidades nuevas
        const ups = redesignOf(h) ? skillOffer(run, h, 3).filter((o) => o.kind === 'up' || o.kind === 'spell') : buildBossOffer(run, h, { size: 2 }).filter((o) => o.kind === 'up');
        if (!ups.length) return 'No te quedan mejoras para tus habilidades';
        h.bossOffer = ups;
        h.gold -= price;
        (slot.boughtBy ??= []).push(owner);
        break;
      }
      if (slot.rune && runes2(h)) { const r = RUNES2[slot.rune]; if (!r || !fitsSkills(h, runeSkills(h), r)) return 'No encaja en ninguna de tus habilidades'; queueOffer(h, { src: 'shop', runes: [slot.rune], sys: 2 }); }
      else if (slot.rune) { if (!RUNES[slot.rune] || !queueOffer(h, { src: 'shop', runes: [slot.rune] })) return 'Esa runa ya no está'; }
      else if (!slot.item || !receive(h, slot.item)) return 'Mochila llena';
      h.gold -= price;
      slot.sold = true;
      break;
    }
    case 'bossreward': {
      const o = h.bossOffer?.[a.idx];
      if (!o) return 'No tienes recompensa del jefe pendiente';
      if (o.kind === 'up') {
        applySpellUpgrade(h, o.spell, o.up);
      } else if (o.kind === 'spell' && redesignOf(h)) {
        // Fase 4.0: aprender una habilidad avanzada; con el máximo, sustituyendo una aprendida (todo o nada)
        if (!learnablePool(h).includes(o.id)) return 'Ya conoces esa habilidad';
        if (skillsFull(h)) {
          if (!a.replace) return 'Tienes el máximo de habilidades: elige cuál sustituir';
          if (!learnedOf(h).includes(a.replace)) return 'Solo se pueden sustituir las habilidades aprendidas';
        }
        if (o.swap && (!a.replace || !learnedOf(h).includes(a.replace))) return 'Elige el hechizo que sustituye';
        const replaced = a.replace ? { id: a.replace, ups: h.ups[a.replace]?.length ?? 0 } : undefined;
        if (o.swap && !skillsFull(h)) {
          // Sustitución obligatoria con huecos libres: el total de hechizos permanece igual.
          h.boons = h.boons.filter((b) => b !== a.replace); delete h.ups[a.replace!];
          if (h.skillRunes) delete h.skillRunes[a.replace!];
          h.boons.push(o.id);
        } else applyLearnedSpell(h, o.id, a.replace);
        h.bossOffer = null;
        afterBossPick(run, h, o, replaced);
        break;
      } else if (o.kind === 'spell') { if (!h.boons.includes(o.id)) h.boons.push(o.id); }
      else if (o.kind === 'gold') h.gold += o.amount;
      else h.hp = Math.min(heroMaxHp(h), h.hp + relicHealing(h,Math.ceil(heroMaxHp(h) * 0.5)));
      h.bossOffer = null;
      afterBossPick(run, h, o);
      break;
    }
    case 'evolve': {
      const o = h.evoOffer;
      if (!o?.length) return 'No tienes ninguna evolución pendiente';
      const id = o[a.idx];
      if (!id || !EVOLUTIONS[id] || EVOLUTIONS[id]!.cls !== h.cls) return 'Opción no válida';
      const have = (h.evolutions ??= []);
      if (have.includes(id)) return 'Ya tienes esa evolución';
      if (have.length >= EVOLUTIONS_PER_RUN) return 'Ya tienes todas las evoluciones de la expedición';
      have.push(id);
      h.evoOffer = null;
      break;
    }
    case 'boon': {
      const o = h.boonOffer;
      if (!o) return 'No tienes ninguna bendición pendiente';
      if (a.idx >= 0) { const sp = o.spells[a.idx]; if (!sp || !(BLESSINGS[sp] || BOON_MODS[sp] || SPELLS[sp])) return 'Opción no válida'; if (!h.boons.includes(sp)) h.boons.push(sp); }
      h.boonOffer = null;
      break;
    }
    case 'mapvote': {
      if (run.phase !== 'map') return 'Ahora no se elige camino';
      if(run.mapV===1&&a.nodeId!==expeditionNodeId(run.zone,run.step,a.idx))return 'La sala ha cambiado. Vuelve a elegir el camino.';
      if (initialRunePending(run).some(x=>!present||present.includes(x.owner))) return 'El grupo aún tiene runas iniciales que elegir';
      if (!availableNodes(run).includes(a.idx)) return 'No se puede ir ahí';
      const p = pendingOf(run, h);
      if (p.length) return `Antes elige: ${p.join(', ')}`;
      (run.mapVotes ??= {})[owner] = a.idx;
      // votar cuenta como «Estoy listo»
      run.ready[owner] = run.stamp;
      break;
    }
    case 'ready': {
      const p = pendingOf(run, h);
      if (p.length) return `Antes elige: ${p.join(', ')}`;
      run.ready[owner] = a.value === false ? -1 : run.stamp;
      break;
    }
    case 'potion': {
      if (run.merchant) return 'Usa los servicios del Mercader Errante';
      const cost = relicPrice(h,priceOf(run, POTION_PRICE));
      if (run.phase !== 'shop') return 'Solo en la tienda';
      if (run.pact === 'desatada') return 'El Pacto de la Magia Desatada no deja curarse entre combates';
      if (h.gold < cost) return 'No tienes oro suficiente';
      if (h.hp >= heroMaxHp(h)) return 'Ya tienes la vida al máximo';
      h.gold -= cost;
      h.hp = Math.min(heroMaxHp(h),h.hp+relicHealing(h,Math.ceil(heroMaxHp(h)*POTION_HEAL)));
      break;
    }
    default:
      return 'Acción desconocida';
  }
  clampHp(h);
  h.stats.maxGold = Math.max(h.stats.maxGold, h.gold);
  return null;
}

/** Zona que se envía al ranking del reto diario: la tabla exige 1 a 3 (run.zone empieza en 0 y el Abismo pasa de 2). */
export const dailyZone = (run: RunState): number => Math.max(1, Math.min(3, run.zone + 1));

/** Puntuación del reto diario. */
export function dailyScore(run: RunState): number {
  const kills = run.heroes.reduce((a, h) => a + h.stats.kills, 0);
  return Math.min(100000, run.zone * 1000 + run.step * 120 + kills * 10 + (run.phase === 'won' ? 5000 : 0));
}

// ---------- sala de pruebas ----------
/** Marca de la partida de pruebas (en run.flags; usa el modo arena: no cuenta para el Archivo, los ecos ni los contratos). */
export const TRAINING = 'training';
/** Vida del muñeco: se recupera entera al empezar cada uno de sus turnos (daño infinito en la práctica). */
export const DUMMY_HP = 99999;
export const MAX_DUMMIES = 6;
export const isTraining = (run: RunState | null | undefined): boolean => !!run?.flags.includes(TRAINING);

/** Muñeco de prueba: no se mueve ni ataca, sin armadura ni resistencias. */
export function trainingDummy(pos: Pos): UnitSpec {
  const d = makeEnemy('pilar', pos);
  return { ...d, name: 'Muñeco de prueba', hp: DUMMY_HP, maxHp: DUMMY_HP, armor: 0, resist: {}, traits: ['dummy'], initiative: 0 };
}

/** Laboratorio: héroes, nivel, zona, ascensión, objetos (−1 = ninguno; 0 a 3 = rareza mínima) y profundidad de los enemigos (0 a 5). */
export interface LabSetup { heroes: ClassId[]; level: number; zone: number; asc: number; gear: number; depth: number }
/** Lo que hay montado en el laboratorio (para «Repetir»): muñecos, una sala creada o un combate real de la zona. */
export type LabScene = { kind: 'dummies' } | { kind: 'room'; id: string } | { kind: 'fight'; fight: 'combat' | 'elite' | 'boss'; boss?: number }
  /** ART.MAP.POC.01: escenario ilustrado a pantalla completa (prototipo). */
  | { kind: 'stage'; id: string };
export const labDefault = (cls: ClassId): LabSetup => ({ heroes: [cls], level: 1, zone: 0, asc: 0, gear: -1, depth: 0 });
/** Trucos del laboratorio (en run.flags como «lab:…»). */
export const LAB_CHEATS = ['god', 'ap', 'cd', 'puppet', 'still'] as const;
export type LabCheat = (typeof LAB_CHEATS)[number];
export const labOn = (run: RunState | null | undefined, k: LabCheat): boolean => !!run?.flags.includes(`lab:${k}`);
const readFlag = <T,>(run: RunState, name: string): T | null => { const f = run.flags.find((x) => x.startsWith(`lab${name}:`)); try { return f ? JSON.parse(f.slice(name.length + 4)) as T : null; } catch { return null; } };
const writeFlag = (run: RunState, name: string, v: unknown): void => { run.flags = [...run.flags.filter((x) => !x.startsWith(`lab${name}:`)), `lab${name}:${JSON.stringify(v)}`]; };
export const labSetupOf = (run: RunState): LabSetup => readFlag<LabSetup>(run, 'setup') ?? labDefault(run.heroes[0]?.cls ?? 'guerrero');
export const labSceneOf = (run: RunState): LabScene => readFlag<LabScene>(run, 'scene') ?? { kind: 'dummies' };

function cleanSetup(x: Partial<LabSetup>, cls: ClassId): LabSetup {
  const heroes = (Array.isArray(x.heroes) ? x.heroes : []).filter((c) => (PLAYABLE as string[]).includes(c)).slice(0, 4) as ClassId[];
  const n = (v: unknown, lo: number, hi: number, d: number): number => { const k = Math.round(Number(v)); return Number.isFinite(k) ? Math.max(lo, Math.min(hi, k)) : d; };
  return { heroes: heroes.length ? heroes : [cls], level: n(x.level, 1, MAX_LEVEL, 1), zone: n(x.zone, 0, 3, 0), asc: n(x.asc, 0, 10, 0), gear: n(x.gear, -1, 3, -1), depth: n(x.depth, 0, 5, 0) };
}

/**
 * Laboratorio del creador: sus héroes con todas las habilidades de su clase (sin coste de ecos), contra muñecos,
 * una sala creada o un combate real de cualquier zona o jefe. Nada de aquí cuenta para el progreso.
 */
export function newTraining(code: string, seed: number, owner: string, name: string, cls: ClassId, setup?: Partial<LabSetup>, scene: LabScene = { kind: 'dummies' }): RunState {
  const st = cleanSetup(setup ?? labDefault(cls), cls);
  const run = newRun(code, seed, st.heroes.map((c, i) => ({ owner, name: i ? `${name.slice(0, 11)} ${i + 1}` : name, cls: c, routes: ['base'] })), { asc: st.asc, abyss: true,relics:false,legacyMap:true });
  run.flags.push(TRAINING);
  writeFlag(run, 'setup', st);
  run.arena = { a: owner, b: null, nameA: name.slice(0, 14), nameB: 'Laboratorio' };
  run.note = 'Laboratorio: nada de aquí cuenta para tu progreso.';
  run.zone = st.zone;
  for (const h of run.heroes) {
    h.level = st.level;
    if (st.gear >= 0 && !gearless(run)) for (const slot of SLOTS) h.equip[slot] = genItem(run, ZONES[st.zone]!.items, st.zone, 'boss', st.gear as Rarity, slot, schoolOf(h.cls));
    h.hp = heroMaxHp(h);
  }
  labScene(run, scene);
  return run;
}

/** Héroes del laboratorio listos para combatir (todas las habilidades de su clase). */
function labHeroes(run: RunState): UnitSpec[] {
  return run.heroes.map((h) => {
    const u = heroSpec(h, { x: 2, y: 4 });
    u.hp = u.maxHp;
    const rd = redesignOf(h);
    u.spells = (rd ? [...rd.start, ...rd.learnable, ...(rd.aux ?? [])] : catalogSpells(h.cls)).map((id) => ({ id, cd: 0 }));
    if (labOn(run, 'god')) u.traits = [...(u.traits ?? []), 'labgod'];
    return u;
  });
}

/** Vida y daño base de un enemigo en una expedición (zona, ascensión y jugadores), sin retos ni pactos. */
export function zoneOpts(zone: number, asc: number, players: number, id: string): EnemyOpts {
  const boss = ENEMIES[id]?.ai === 'boss';
  return { catacombs: zone === 0, forest: zone === 1, ash: zone === 2, abisal: zone === 3 && !boss, ...expeditionCurve(zone, players, asc, boss) };
}
/** Vida y daño de los enemigos invocados en el laboratorio según la zona y la ascensión elegidas. */
const labOpts = (run: RunState, id: string): EnemyOpts => zoneOpts(run.zone, run.asc, run.heroes.length, id);

/** Monta el combate del laboratorio. */
function labScene(run: RunState, scene: LabScene): string | null {
  const st = labSetupOf(run), seed = randInt(run, 1, 2 ** 31 - 1), heroes = labHeroes(run);
  run.zone = st.zone; run.zoneFight = st.depth; run.kind = 'combat'; run.omen = null; run.ambush = false;
  if (scene.kind === 'room') {
    const r = allRooms().find((x) => x.id === scene.id);
    if (!r) return 'No se encuentra esa sala';
    run.zone = r.zone; run.kind = r.kind === 'event' ? 'combat' : r.kind;
    const boss = r.enemies.find((e) => ENEMIES[e.kind]?.ai === 'boss');
    if (boss) setBossOf(run, boss.kind);
    // ART.MAP.POC.04: también en el laboratorio, la sala creada se prueba sobre un escenario ilustrado
    const def = stageFor(run.zone, stageRole(run), `lab:${r.id}`, roomUnits(r, heroes.length));
    const setup = roomSetup(stagedRoom(r, def), heroes, { players: heroes.length, depth: st.depth, opts: (id) => labOpts(run, id) }, seed, false);
    run.combat = createCombat({ ...setup, stage: def.id }).state;
  } else if (scene.kind === 'stage') {
    const def = stageOf(scene.id);
    if (!def) return 'No se encuentra ese escenario';
    // ART.MAP.07: la guarnición de prueba es la de la zona del escenario
    run.zone = def.zone; run.kind = 'combat';
    const setup = roomSetup(stageRoom(def), heroes, { players: heroes.length, depth: st.depth, opts: (id) => labOpts(run, id) }, seed, false);
    run.combat = createCombat(setup).state;
    run.combat.stage = def.id;
  } else if (scene.kind === 'fight') {
    run.kind = scene.fight;
    if (scene.boss !== undefined) run.bossPick[run.zone] = Math.max(0, Math.min(zoneOf(run).bosses.length - 1, scene.boss));
    const setup = buildFight(run);
    // los héroes del laboratorio llevan todas sus habilidades
    const mine = labHeroes(run);
    setup.units.filter((u) => u.team === 'hero' && u.owner).forEach((u, i) => { const m = mine[i]; if (m) { u.spells = m.spells; u.traits = m.traits; u.hp = u.maxHp; } });
    run.combat = createCombat({ ...setup, deploy: false }).state;
  } else {
    // ART.MAP.POC.04: el muñeco de prueba, en El Osario (sus columnas sirven para probar la línea de visión)
    const lay = stageLayout(STAGES.osario!);
    heroes.forEach((u, i) => { u.pos = { ...lay.starts[i % lay.starts.length]! }; });
    const busy = new Set(heroes.map((u) => `${u.pos.x},${u.pos.y}`));
    const hero0 = heroes[0]!.pos, open = stageOpenCells(lay.def).filter((p) => !busy.has(`${p.x},${p.y}`));
    // a 4 casillas del primer héroe (o lo más cerca posible de esa distancia)
    const dummyAt = open.reduce((a, b) => (Math.abs(Math.abs(b.x - hero0.x) + Math.abs(b.y - hero0.y) - 4) < Math.abs(Math.abs(a.x - hero0.x) + Math.abs(a.y - hero0.y) - 4) ? b : a));
    run.combat = createCombat({ seed, w: lay.w, h: lay.h, obstacles: lay.obstacles, voids: lay.voids, biome: lay.def.name, stage: lay.def.id, units: [...heroes, trainingDummy(dummyAt)] }).state;
  }
  writeFlag(run, 'scene', scene);
  run.phase = 'combat';
  return null;
}

/** El jefe de esa zona en la partida pasa a ser `id` (sus esbirros y pilares dependen de ello). */
function setBossOf(run: RunState, id: string): void {
  const z = ZONES.findIndex((x) => x.bosses.some((b) => b.id === id));
  if (z < 0) return;
  run.zone = z;
  run.bossPick[z] = ZONES[z]!.bosses.findIndex((b) => b.id === id);
}

/** Trucos activos después de cada cambio: vida, PA y PM y esperas de los héroes. */
export function labTick(run: RunState): void {
  const c = run.combat;
  if (!isTraining(run) || !c) return;
  for (const u of c.units) {
    if (u.team !== 'hero' || u.summoner !== undefined || u.hp <= 0) continue;
    const god = labOn(run, 'god');
    if (god !== !!u.traits?.includes('labgod')) u.traits = god ? [...(u.traits ?? []), 'labgod'] : (u.traits ?? []).filter((t) => t !== 'labgod');
    if (god) u.hp = u.maxHp;
    if (labOn(run, 'ap')) { u.ap = Math.max(u.ap, u.maxAp); u.mp = Math.max(u.mp, u.maxMp); }
    if (labOn(run, 'cd')) for (const sp of u.spells) { sp.cd = 0; delete sp.uses; }
  }
}

/** Herramientas del laboratorio (las que devuelven sucesos para animarlos). */
export function labAction(run: RunState, owner: string, op: string): { err: string | null; ev: GameEvent[] } {
  const ev: GameEvent[] = [];
  if (!isTraining(run) || !run.combat) return { err: 'Solo en el laboratorio', ev };
  const c = run.combat, heroes = c.units.filter((u) => u.owner === owner && u.team === 'hero' && u.summoner === undefined);
  const me = heroes.find((u) => u.hp > 0) ?? heroes[0];
  if (!me) return { err: 'No tienes héroe aquí', ev };
  const dummies = c.units.filter((u) => u.hp > 0 && hasDummy(u));
  const i = op.indexOf(':'), kind = i < 0 ? op : op.slice(0, i), arg = i < 0 ? '' : op.slice(i + 1);
  const ok = (): { err: null; ev: GameEvent[] } => ({ err: null, ev });
  const fail = (err: string): { err: string; ev: GameEvent[] } => ({ err, ev });
  const rebuild = (st: Partial<LabSetup>, scene = labSceneOf(run)): string | null => {
    const h = run.heroes[0]!;
    const next = newTraining(run.code, run.rng, owner, h.name, h.cls, { ...labSetupOf(run), ...st }, { kind: 'dummies' });
    next.flags = [...next.flags.filter((f) => !f.startsWith('lab:')), ...run.flags.filter((f) => f.startsWith('lab:'))];
    Object.assign(run, next);
    return labScene(run, scene);
  };
  switch (kind) {
    case 'dummy': {
      // muñeco a N casillas en tu misma fila (o lo más cerca posible)
      if (dummies.length >= MAX_DUMMIES) return fail(`Máximo ${MAX_DUMMIES} muñecos`);
      const n = Math.max(1, Math.min(12, Number(arg) || 4));
      const x = me.pos.x + n < c.w ? me.pos.x + n : Math.max(0, me.pos.x - n);
      if (!engineSummon(c, trainingDummy({ x, y: me.pos.y }), { x, y: me.pos.y }, ev)) return fail('No hay sitio para otro muñeco');
      return ok();
    }
    case 'refill': for (const u of heroes) { u.ap = u.maxAp; u.mp = u.maxMp; } return ok();
    case 'cd': for (const u of heroes) for (const sp of u.spells) { sp.cd = 0; sp.uses = 0; } return ok();
    case 'heal':
      for (const d of dummies) { d.hp = d.maxHp; d.shield = 0; d.statuses = {}; }
      for (const u of heroes) if (u.hp > 0) { u.hp = u.maxHp; u.statuses = {}; }
      return ok();
    case 'level': return { err: rebuild({ level: Number(arg) || 1 }), ev };
    case 'cls': return { err: rebuild({ heroes: [(PLAYABLE as string[]).includes(arg) ? arg as ClassId : me.kind as ClassId] }, { kind: 'dummies' }), ev };
    case 'setup': { let st: Partial<LabSetup>; try { st = JSON.parse(arg) as Partial<LabSetup>; } catch { return fail('Configuración no válida'); } return { err: rebuild(st), ev }; }
    case 'scene': { let sc: LabScene; try { sc = JSON.parse(arg) as LabScene; } catch { return fail('Escena no válida'); } return { err: rebuild({}, sc), ev }; }
    case 'replay': return { err: rebuild({}), ev };
    case 'aimode': {
      run.flags = run.flags.filter((x) => x !== 'lab:puppet' && x !== 'lab:still');
      if (arg === 'puppet' || arg === 'still') run.flags.push(`lab:${arg}`);
      return ok();
    }
    case 'flag': {
      if (!(LAB_CHEATS as readonly string[]).includes(arg)) return fail('Truco desconocido');
      const f = `lab:${arg}`;
      run.flags = run.flags.includes(f) ? run.flags.filter((x) => x !== f) : [...run.flags, f];
      return ok();
    }
    case 'spawn': {
      // spawn:tipo:x:y:bando
      const [id, sx, sy, team] = arg.split(':');
      const def = ENEMIES[id ?? ''];
      if (!def) return fail('Enemigo desconocido');
      const pos = { x: Number(sx) | 0, y: Number(sy) | 0 };
      if (def.ai === 'boss') setBossOf(run, def.id);
      const e = makeEnemy(def.id, pos, def.ai === 'boss' ? Math.min(2, run.zoneFight) : run.zoneFight, heroes.length, labOpts(run, def.id));
      if (team === 'hero') { e.team = 'hero'; e.summoner = -1; }
      if (!engineSummon(c, e, pos, ev)) return fail('No hay sitio libre cerca de esa casilla');
      if (c.over) c.over = null;
      return ok();
    }
    case 'remove': {
      const [sx, sy] = arg.split(':').map(Number);
      const u = c.units.find((x) => x.hp > 0 && x.pos.x === sx && x.pos.y === sy);
      if (!u) return fail('No hay nadie en esa casilla');
      if (current(c)?.id === u.id && !c.over) { const r = endTurn(c, u.id); if (r.ok) ev.push(...r.events); }
      u.hp = 0; u.shield = 0;
      ev.push({ t: 'death', unit: u.id });
      return ok();
    }
    case 'kill':
      for (const u of c.units) if (u.hp > 0 && u.team === 'enemy' && !hasDummy(u)) { u.hp = 0; ev.push({ t: 'death', unit: u.id }); }
      return ok();
    case 'skip': {
      const cur = current(c);
      if (!cur || c.over) return fail('No hay turno que pasar');
      const r = endTurn(c, cur.id);
      return r.ok ? { err: null, ev: r.events } : fail(r.reason);
    }
    case 'ai': {
      const cur = current(c);
      if (!cur?.ai || c.over) return fail('No le toca a un personaje con IA');
      return { err: null, ev: runAiTurn(c, bossInfo(run)) };
    }
  }
  return fail('Herramienta desconocida');
}

/** Herramientas del laboratorio desde metaAction (sin animaciones). */
function trainingAction(run: RunState, owner: string, op: string): string | null {
  return labAction(run, owner, op).err;
}
const hasDummy = (u: { traits?: string[] }): boolean => !!u.traits?.includes('dummy');

/** Duelo de 3 contra 3 con héroes del Salón. Si `b.owner` es null, ese bando lo lleva la IA. */
export function newArena(code: string, seed: number, a: { owner: string; name: string; team: unknown[] }, b: { owner: string | null; name: string; team: unknown[] }): RunState | null {
  const ta = a.team.map(cleanChampion).filter((c): c is Champion => !!c).slice(0, 3);
  const tb = b.team.map(cleanChampion).filter((c): c is Champion => !!c).slice(0, 3);
  if (!ta.length || !tb.length) return null;
  const run = newRun(code, seed, []);
  run.arena = { a: a.owner, b: b.owner, nameA: a.name.slice(0, 14), nameB: b.name.slice(0, 14) };
  // igualados al nivel máximo y con más vida, para que el duelo dure
  const opts = { hpMul: 2.2, level: 1 };
  // ART.MAP.POC.04: el duelo se juega en un escenario ilustrado. Un bando sale de las casillas de inicio del escenario y el
  // otro de las casillas más alejadas de ellas (sin obstáculos añadidos: el terreno es el de la ilustración, igual para los dos)
  const lay = stageLayout(stageFor(run.zone, 'combat', `arena:${seed}`, ta.length + tb.length));
  const sideA = lay.starts.slice(0, ta.length);
  const far = (p: Pos): number => Math.min(...lay.starts.map((q) => manh(p, q)));
  const pool = stageOpenCells(lay.def).filter((p) => !lay.starts.some((q) => q.x === p.x && q.y === p.y)).sort((p, q) => far(q) - far(p) || p.y - q.y || p.x - q.x);
  const sideB: Pos[] = [];
  for (const gap of [2, 1]) { for (const p of pool) if (sideB.length < tb.length && sideB.every((q) => manh(p, q) >= gap)) sideB.push(p); if (sideB.length >= tb.length) break; }
  const units = [...ta.map((c, i) => championUnit(c, sideA[i]!, 'hero', a.owner, opts)), ...tb.map((c, i) => championUnit(c, sideB[i]!, 'enemy', b.owner, opts))];
  const setup: CombatSetup = { seed: randInt(run, 1, 2 ** 31 - 1), w: lay.w, h: lay.h, obstacles: lay.obstacles, voids: lay.voids, biome: lay.def.name, stage: lay.def.id, units };
  run.combat = createCombat(setup).state;
  run.phase = 'combat';
  run.kind = 'combat';
  return run;
}
