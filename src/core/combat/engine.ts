// Motor de combate por iniciativa: una unidad juega, las demás esperan.
// Todas las funciones modifican el estado y devuelven los eventos ocurridos.
import { eventEndTurn, eventLethal, eventThreshold } from './eventMechanics';
import { FEATURES, schoolOf, bombDamage, BOMB_CAP } from '../tuning';
import { hasRelic, relicBattle, relicOnce, relicShield, relicSpellShield, relicThreshold, relicCombatStart, relicTurnStart, relicTurnEnd, relicWalk, relicMoved, relicCast, relicDirectAttack, relicCritical, relicEnemyDeath, relicKill, relicStatus } from './relicEffects';
import { SPELLS, type SpellDef } from '../classes/spells';
import { rand, randInt } from '../rng';
import { tuned } from '../upgrades';
import { applyRunes } from '../runes';
import { castTactical, tacticalProblem } from './tactical';
import { alchemyDeath, foxVisual } from './alchemy';
import { ballisticVisual, ballisticsTurn, intercept, isBallistic } from './ballistics';
import { capturePrisonVisual, prisonDeath, soulMercy, soulShieldBreak } from './prison';
import type { TacticalContext, TacticalOpts } from './tacticalTypes';
import { captureMutationVisual, castMutation, healsOnHit, isMetamorph, META as MUTATION_META, mutationDamage, mutationKill, mutationLevel, mutationProblem, mutationRetaliate, mutationSpell, mutationSurvive, mutationTurnStart, type MutationContext, type MutationOpts } from './metamorphosis';
import { captureShadowVisual, shadowVisual, castEcho, clearEchoes, echoProblem, echoTurnStart, echoesOf, isEchoUnit, type ShadowContext, type ShadowOpts } from './shadowEchoes';
import { castDrum, drumAfterHit, drumDef, drumProblem, CLASSIC_GUN_SHOTS, type CastOpts, type DrumCtx } from './drum';
import { captureAstralVisual, astralProblem, astralStep, astralTurnStart, castAstral, isAstralUnit, orbsOfOwner, pulseSpawn, type AstralCtx } from './astral';
import { castCircuit, circuitStep, circuitTurnStart, isCircuitUnit, moveNodeTo, nodeAt, nodesOf, onShieldAbsorb, ownNodeAt, relocationStamp, captureRuneResults, type CircuitCtx } from './circuits';
import { resolveSkill } from '../runes2';
import { CORRUPT_HEAL, DOOM_PCT, DOT, FREEZE_AT, NEGATIVE_STATUSES, REGEN_PER, STATUSES, THERMAL_DMG, WEAK_PCT } from '../statuses';
import { afterRuneCast, onRuneCare, onRuneHit, runEchoes, type FxCtx } from './runefx';
import { key, type BoardMark, type CombatGoal, type CombatState, type Element, type EncounterState, type EncounterWave, type GameEvent, type Pos, type StatusKind, type Unit } from '../state';
import { encounterTurnStart, objectiveExposes, onObjectiveDown, recordHit, wardApplies, wardOf, type EncounterCtx } from './encounter';
import { alive, dist, hasLineOfSight, isFree, lineCells, pathTo, reachable, same, unitAt } from './grid';
import { abyssBonus, abyssCast, abyssDeath, abyssExit, abyssInfect, abyssPending, abyssPortals, abyssResistance, abyssRound, abyssStep } from './abyss';
import { ashBonus, ashBurnBonus, ashDeath, ashHasCore, ashLeave, ashRound, ashStep, ashTakeWeapon, ashTurnStart, ashWounded } from './ash';
import { forestDamage, forestDeath, forestExit, forestRoot, forestRound, forestTurnStart, forestWounded } from './forest';
import { announceCrypt, clearCryptIntent, cryptArea, cryptDamageBonus, cryptProtected } from './catacombs';
import { addMark, clearMarksOf, coneCells, dirOf, marksAt, marksOf, removeMark, tickMarks } from './marks';

export type UnitSpec = Omit<Unit, 'id'>;

/** Contexto efímero del lanzamiento, igual que casting/castOpts; nunca se usa en previsualizaciones. */
let relicCasting: {s:CombatState;caster:Unit;at:Pos;primary?:number;isSpell:boolean;spell:string;repeat?:{target:number;raw:number;resolved?:boolean;pierce?:boolean;armorFlat?:number;armorPen?:number}}|undefined;
function directRelicHit(u:Unit,t:Unit,base:number,roll:(bonus:number)=>boolean,primary:boolean,cast=true) {
  const hit=relicDirectAttack(u,t,base,roll,primary,cast&&relicCasting?.isSpell!==false,critFlat(u));
  if(hit.repeat&&relicCasting?.caster===u)relicCasting.repeat={target:t.id,raw:hit.raw};
  return hit;
}
/** Las especialidades de clase conservan su golpe habitual; sólo la rama explícitamente directa activa reliquias. */
function specialRelicHit(s:CombatState,t:Unit,raw:number,ev:GameEvent[],source:string,direct:boolean,opts:{pierce?:boolean;armorFlat?:number}={}):number {
  const u=relicCasting?.caster;
  if(direct&&u&&u.team!==t.team&&u.relics?.length){
    const hit=directRelicHit(u,t,raw,b=>rand(s)*100<u.crit+b,t.id===relicCasting?.primary);
    return hurt(s,t,hit.raw,ev,source,{...opts,crit:hit.crit,relicDirect:true});
  }
  return hurt(s,t,raw,ev,source,{...opts,relicDirect:direct});
}

export interface CombatSetup {
  seed: number;
  w: number;
  h: number;
  obstacles: Pos[];
  traps?: Pos[];
  puddles?: Pos[];
  abyss?: Pos[];
  braziers?: Pos[];
  roots?: Pos[];
  biome?: string;
  units: UnitSpec[];
  /** empieza con una fase de colocación de los héroes */
  deploy?: boolean;
  /** casillas de inicio elegibles (si no, las 3 primeras columnas) */
  deployCells?: Pos[];
  /** salas creadas: forma, objetivo y oleadas */
  voids?: Pos[];
  /** ART.MAP.POC.03: escenario ilustrado del tablero (sólo lo lee el dibujo) */
  stage?: string;
  goal?: CombatGoal | null;
  waves?: Array<Omit<EncounterWave, 'units'> & { units: UnitSpec[] }>;
  /** Q1: encuentro de jefe (formato, presión) y su presentación en el registro */
  encounter?: EncounterState;
  intro?: string;
  story?: CombatState['story'];
  reward?: CombatState['reward'];
}

export type ActionResult = { ok: true; events: GameEvent[] } | { ok: false; reason: string };

const BURN_DMG = DOT.burn;
/** Encantado: +2 de daño de cada golpe recibido */
const CHARM_FLAT = 2;
/** Estados perjudiciales (para la inmunidad de la Ciudadela de cristal). */
const NEGATIVE: ReadonlySet<StatusKind> = NEGATIVE_STATUSES;
/** Pistolero Arcano: cargas del cargador y daño elemental del disparo con el cargador lleno. */
export const MAG_MAX = 4;
const MAG_FULL_FLAT = 6;
/** Arquitecto Rúnico: escudo y daño extra de Geometría Bélica; glifos a la vez. */
const GEO_SHIELD = 4;
const GEO_FLAT = 2;
const GLYPH_MAX = 6;
const ANCHOR_FLAT = 4;
const POISON_DMG = DOT.poison;
/** v12 daño plano: Marcado y crítico suman daño fijo. */
const MARK_FLAT = 2;
export const CRIT_FLAT = 5;
const PUSH_CRASH_DMG = 4;
const TRAP_DMG = 6;
const GUARD_SHIELD = 0.15;
const GUARD_CAP = 24;
export const LATE_ROUND = 20;
export const SUDDEN_ROUND = 30;
const PACK_BONUS = 1;
const EXECUTE_FLAT = 10;
const MENDER_MULT = 1.3;
const REGEN = 0.08;
const THORNS = 0.3;
const ENRAGE_POWER = 3;
/** Cosecha de almas: cada tantas almas de la partida, +1 de armadura permanente. */
export const SOULS_PER_ARMOR = 5;
/** Armadura que da cada tanda de almas (se redondea hacia abajo al recibir daño). */
export const SOUL_ARMOR = 0.5;
/** Cosecha (hechizo): tope de escudo. */
const SOUL_SHIELD_CAP = 20;
/** Élites y jefes: cada punto de PA/PM (o casilla de empuje) se tira dos veces y solo entra si salen las dos. */
export const RANK_ROLL = 0.7;
export const hasTrait = (u: Unit, t: string): boolean => !!u.traits?.includes(t);

/** Furia del Bárbaro: +1 de daño cada 40 puntos (máx. +2) y +6% de crítico cada 20. */
export const furyPower = (u: Unit): number => Math.floor((u.fury ?? 0) / 40);
export const furyCrit = (u: Unit): number => Math.floor((u.fury ?? 0) / 20) * 6;
export const FURY_MAX = 100;
/** Esencia necesaria para que la siguiente habilidad de daño cure (Esencia desbordante: 2). */
export const essenceNeed = (u: Unit): number => (hasTrait(u, 'esencia2') ? 2 : 3);
const VULN_FLAT = 2;
const FRENZY_FLAT = 1;
const BLEED_DMG = DOT.bleed;
const DEATHMARK_PCT = 0.5;
/** Cadenas vinculantes: parte del daño que pasa al otro encadenado */
const CHAIN_SHARE = 0.5;
/** Pacto de sangre: daño que suma cada vez */
const PACT_POWER = 3;
/** Semillas oscuras: vida, daño base de la Implosión, crecimiento por turno, máximo de crecimiento y de semillas */
export const SEED_HP = 20, SEED_DMG = 14, SEED_GROW = 2, SEED_MAX = 10, SEED_CAP = 6;
/** Red de implosión: daño de cada conexión si la Implosión no trae el suyo (`link`). PROVISIONAL: ajustable en Equilibrio. */
export const SEED_LINK_DMG = 8;
const GUARD_SHARE = 0.4;
/** G3.3: Sed de batalla cura 2 + 20 por cada 100 de Furia. */
export const THIRST_PER_FURY = 0.2;
/** G3.1: derribar un pilar deja al jefe Expuesto. */
export const PILLAR_EXPOSE = { stacks: 2, turns: 2 };
/** G3.2: matar un eco del Eco de los Caídos le hace este % de su vida máxima. */
export const ECHO_BACKLASH = 0.04;
/** G3.3: Distancia letal del Arquero: +1 de daño por casilla más allá de 3 (máx. +3). */
export const ARCHER_RANGE_FROM = 3;
export const ARCHER_RANGE_MAX = 3;
/** ¿Es un héroe Arquero (no el Arquero óseo enemigo)? */
const isArcher = (u: Unit): boolean => u.kind === 'arquero' && (u.ai === null || u.ai === 'champ');
export const archerBonus = (u: Unit, t: Unit): number => (isArcher(u) ? Math.max(0, Math.min(hasTrait(u, 'viento') ? ARCHER_WIND_MAX : ARCHER_RANGE_MAX, dist(u.pos, t.pos) - ARCHER_RANGE_FROM)) : 0);
/** H5: Lectura del viento sube el tope de Distancia letal. */
export const ARCHER_WIND_MAX = 5;
/** H5: Acecho de la presa: daño extra contra enemigos frenados. */
export const PREY_BONUS = 3;
const slowed = (t: Unit): boolean => !!(t.statuses.slow || t.statuses.rooted || t.statuses.stun);
/** quién está lanzando el hechizo en curso (para la Marca de la muerte) */
let casting: number | null = null;
/** escuela del hechizo en curso: lo mágico usa el % de daño mágico del equipo y lo demás el físico */
let castingSchool: 'phys' | 'magic' | null = null;
/** Pistolero 2.0: elección de munición que acompaña al lanzamiento en curso (core/combat/drum.ts). */
let castOpts: CastOpts & ShadowOpts & MutationOpts & TacticalOpts = {};


/**
 * Daño plano extra de `u` contra `t` (v12: sin porcentajes): daño del personaje y de su tipo (físico/mágico),
 * potenciado, Furia, Marcado, Vulnerable, Frenesí y Desprecio. Se suma al daño fijo del hechizo; luego resta la armadura.
 */
export function dmgFlat(u: Unit, t: Unit, extra = 0): number {
  const school = castingSchool === 'magic' ? (u.powerMagic ?? 0) : castingSchool === 'phys' ? (u.powerPhys ?? 0) : 0;
  return u.power + school + extra + (u.statuses.empower?.stacks ?? 0) + furyPower(u)
    + (t.statuses.mark ? MARK_FLAT : 0) + (t.statuses.charm ? CHARM_FLAT : 0) + (t.statuses.vuln ? VULN_FLAT : 0) + (t.statuses.frenzy ? FRENZY_FLAT : 0)
    + (hasTrait(u, 'desprecio') && t.hp < t.maxHp / 2 ? 3 : 0)
    // Sello de anclaje: +4 de daño de los hechizos de quien lo selló
    + (t.statuses.anchor && t.statuses.anchor.from === u.id ? ANCHOR_FLAT : 0);
}
/** Daño extra de un crítico (Ejecutor: el doble). */
export const critFlat = (u: Unit): number => (hasTrait(u, 'execute') ? EXECUTE_FLAT : CRIT_FLAT);

/** Suma Furia (0 a 100). */
export function addFury(u: Unit, n: number, ev: GameEvent[]): void {
  if (u.fury === undefined || !n) return;
  const v = Math.max(0, Math.min(FURY_MAX, u.fury + n));
  if (v !== u.fury) { u.fury = v; ev.push({ t: 'fury', unit: u.id, value: v }); }
}
const fail = (reason: string): ActionResult => ({ ok: false, reason });

/**
 * Cola de turnos intercalada (v13): cada bando ordenado de mayor a menor iniciativa; empieza la iniciativa más alta
 * de todas y después se alterna estrictamente un aliado y un enemigo. Si un bando se queda sin unidades, el otro
 * termina la ronda en su orden.
 */
export function interleave(units: Array<Pick<Unit, 'id' | 'team' | 'initiative'>>): number[] {
  const byInit = (a: Pick<Unit, 'id' | 'initiative'>, b: Pick<Unit, 'id' | 'initiative'>): number => b.initiative - a.initiative || a.id - b.id;
  const heroes = units.filter((u) => u.team === 'hero').sort(byInit);
  const foes = units.filter((u) => u.team !== 'hero').sort(byInit);
  let turnHero = (heroes[0]?.initiative ?? -Infinity) >= (foes[0]?.initiative ?? -Infinity);
  const out: number[] = [];
  while (heroes.length || foes.length) {
    const from = (turnHero && heroes.length) || !foes.length ? heroes : foes;
    out.push(from.shift()!.id);
    turnHero = from !== heroes;
  }
  return out;
}

/**
 * Copia una unidad con todo su estado propio (contadores de zona, runas, resistencias, hechizos…). Toda unidad que entra
 * en un combate pasa por aquí: una copia superficial dejaría a dos unidades escribiendo sobre los mismos objetos.
 */
const ownState = <T extends UnitSpec>(u: T): T => structuredClone(u);

export function createCombat(setup: CombatSetup): { state: CombatState; events: GameEvent[] } {
  const units: Unit[] = setup.units.map((u, i) => ({ ...ownState(u), id: i + 1 }));
  for(const u of units){
    delete u.relicBattle; // los límites de combate nunca se heredan de una unidad reutilizada
    if(u.relics)u.relics=[...new Set(u.relics)];
  }
  const order = interleave(units);
  const state: CombatState = {
    version: 1, rng: setup.seed >>> 0, seed0: setup.seed >>> 0, w: setup.w, h: setup.h, obstacles: [...setup.obstacles, ...(setup.braziers ?? [])].map(key), abyss: (setup.abyss ?? []).map(key), braziers: (setup.braziers ?? []).map(key), roots: (setup.roots ?? []).map(key), fire: {}, biome: setup.biome, traps: (setup.traps ?? []).map(key), puddles: (setup.puddles ?? []).map(key),
    units, order, turn: -1, round: 1, over: null, nextId: units.length + 1,
  };
  if (setup.stage) state.stage = setup.stage;
  if (setup.voids?.length) { state.voids = setup.voids.map(key); state.obstacles.push(...state.voids.filter((k) => !state.obstacles.includes(k))); }
  if (setup.goal) state.goal = { ...setup.goal };
  if (setup.story) state.story = { ...setup.story };
  if (setup.reward) state.reward = { ...setup.reward };
  if (setup.waves?.length) state.waves = setup.waves.filter((w) => w.units.length).map((w) => ({ ...w, round: Math.max(2, Math.floor(w.round)), units: w.units.map(ownState) })).sort((a, b) => a.round - b.round);
  if (setup.encounter) state.encounter = { ...setup.encounter };
  const events: GameEvent[] = [];
  if (setup.intro) events.push({ t: 'note', text: setup.intro });
  if (setup.deploy) {
    // zona de despliegue: las 3 primeras columnas, sin obstáculos, trampas ni enemigos
    const cells: string[] = [];
    const only = setup.deployCells?.length ? new Set(setup.deployCells.map(key)) : null;
    for (let x = 0; x < (only ? state.w : Math.min(3, state.w)); x++) for (let y = 0; y < state.h; y++) {
      if (only && !only.has(key({ x, y }))) continue;
      const k = key({ x, y });
      if (state.obstacles.includes(k) || state.traps.includes(k) || state.puddles.includes(k) || state.abyss!.includes(k)) continue;
      if (units.some((u) => u.team !== 'hero' && same(u.pos, { x, y }))) continue;
      cells.push(k);
    }
    abyssPortals(state, cells, events);
    state.deploy = { cells, ready: [] };
    return { state, events };
  }
  abyssPortals(state, [], events);
  for(const u of state.units)relicCombatStart(u,events,heal);
  beginNext(state, events);
  return { state, events };
}

/** Coloca a un héroe en una casilla de la zona de despliegue (si hay un aliado, se intercambian). */
export function deployMove(s: CombatState, unitId: number, to: Pos): ActionResult {
  const d = s.deploy;
  const u = getUnit(s, unitId);
  if (!d || !u || u.team !== 'hero') return fail('No es momento de colocarse');
  if (!d.cells.includes(key(to))) return fail('Elige una casilla verde de tu zona');
  const other = s.units.find((o) => o !== u && alive(o) && same(o.pos, to));
  if (other && other.team !== 'hero') return fail('Casilla ocupada');
  const from = { ...u.pos };
  if (other) other.pos = from;
  u.pos = { ...to };
  return { ok: true, events: [{ t: 'move', unit: u.id, path: [{ ...to }] }] };
}

/** Termina la colocación y empieza el primer turno. */
export function startCombat(s: CombatState): GameEvent[] {
  if (!s.deploy) return [];
  s.deploy = null;
  const events: GameEvent[] = [];
  for(const u of s.units)relicCombatStart(u,events,heal);
  beginNext(s, events);
  return events;
}

export function getUnit(s: CombatState, id: number): Unit | undefined {
  return s.units.find((u) => u.id === id);
}

/** Unidad a la que le toca jugar (undefined si el combate terminó). */
export function current(s: CombatState): Unit | undefined {
  return s.over ? undefined : getUnit(s, s.order[s.turn]!);
}

function checkOver(s: CombatState, ev: GameEvent[]): void {
  if (s.over) return;
  // los invocados no sostienen el combate por sí solos
  const heroes = s.units.some((u) => u.team === 'hero' && alive(u) && u.summoner === undefined);
  // los pilares del jefe no cuentan: basta con vencer al resto
  const enemies = s.units.some((u) => u.team === 'enemy' && alive(u) && u.ai !== 'pillar');
  if (!heroes) s.over = 'lose';
  // sala con objetivo marcado: basta con acabar con los marcados
  else if (s.goal?.kind === 'targets' && s.units.some((u) => u.goal)) { if (!s.units.some((u) => u.goal && alive(u))) s.over = 'win'; else if (!enemies && s.waves?.length) spawnWave(s, ev, true); }
  // sin enemigos: si quedan refuerzos, entran ya (los anunciados se adelantan a la ronda siguiente, con aviso)
  else if (!enemies && !ashHasCore(s) && !abyssPending(s)) { if (s.waves?.[0]?.warn) hastenWave(s, ev); else if (s.waves?.length) spawnWave(s, ev, true); else s.over = 'win'; }
  if (s.over) { clearEchoes(s); ev.push({ t: 'over', result: s.over }); }
}

/** Q1: primitivas del motor para las mecánicas de encuentro (encounter.ts). */
const ENC: EncounterCtx = {
  hurt: (s, u, raw, ev, source, opts) => hurt(s, u, raw, ev, source, opts),
  addStatus: (u, kind, turns, stacks, ev) => addStatus(u, kind, turns, stacks, ev),
  heal: (u, amount, ev) => heal(u, amount, ev),
  summon: (s, spec, near, ev) => summon(s, spec, near, ev),
};

/**
 * Q1: casillas de llegada de una oleada: libres, accesibles, lejos de los héroes (≥3, si no ≥2, si no ≥1) y, a ser
 * posible, en la mitad del tablero de los enemigos y sin trampas ni fuego. Nunca encima de un héroe ni de un obstáculo.
 */
export function arrivalCells(s: CombatState, n: number, avoid: Pos[] = []): Pos[] {
  const heroes = s.units.filter((u) => u.team === 'hero' && alive(u));
  const from = heroes[0]?.pos;
  const walk = from ? reachable(s, from, 99, true).cost : null;
  const bad = new Set([...s.traps, ...s.puddles, ...(s.roots ?? []), ...Object.keys(s.fire ?? {}), ...(s.snares ?? []).map((t) => t.k)]);
  const taken = new Set(avoid.map(key));
  const all: Pos[] = [];
  for (let x = 0; x < s.w; x++) for (let y = 0; y < s.h; y++) {
    const p = { x, y };
    if (!isFree(s, p) || taken.has(key(p)) || (walk && !walk.has(key(p)))) continue;
    all.push(p);
  }
  const gap = (p: Pos): number => Math.min(99, ...heroes.map((h) => dist(h.pos, p)));
  const out: Pos[] = [];
  for (const [minGap, half, clean] of [[3, true, true], [3, false, true], [2, false, false], [1, false, false]] as const) {
    const pool = all.filter((p) => !out.some((q) => same(p, q)) && gap(p) >= minGap && (!half || p.x >= Math.floor(s.w / 2)) && (!clean || !bad.has(key(p))));
    while (out.length < n && pool.length) out.push(pool.splice(randInt(s, 0, pool.length - 1), 1)[0]!);
    if (out.length >= n) break;
  }
  return out;
}

/** Q1: anuncia una oleada (una ronda antes): reserva y marca sus casillas de llegada. */
function announceWave(s: CombatState, w: EncounterWave, ev: GameEvent[], early = false): void {
  if (w.announced) return;
  w.announced = true;
  w.cells = arrivalCells(s, w.units.length);
  for (const p of w.cells) addMark(s, { kind: 'arrival', pos: p, team: 'enemy', turns: 2 }, ev);
  const boss = w.units.find((u) => u.ai === 'boss');
  const n = w.units.length;
  ev.push({ t: 'note', text: boss ? `⚠ ${early ? 'Las voces se impacientan: ' : ''}¡${boss.name} irrumpirá la próxima ronda con ${n - 1} acompañantes!` : `⚠ ${early ? 'Habéis despejado la sala: ' : ''}llegan ${n} refuerzos la próxima ronda (casillas marcadas).` });
}

/** Q1: el tablero se ha quedado sin enemigos: la siguiente oleada anunciada se adelanta a la ronda siguiente. */
function hastenWave(s: CombatState, ev: GameEvent[]): void {
  const w = s.waves?.[0];
  if (!w || w.round <= s.round + 1 && w.announced) return;
  w.round = Math.min(w.round, s.round + 1);
  announceWave(s, w, ev, true);
}

/**
 * Entran los refuerzos de esta ronda (o, si `early`, la siguiente oleada pendiente).
 * Q1: las oleadas anunciadas entran en sus casillas reservadas (o en otras válidas si alguien las ocupa); si no cabe
 * alguien, entra en la ronda siguiente (nunca se pierde una unidad). Como entran al empezar la ronda, el orden de la
 * ronda se rehace por iniciativa: nadie juega dos veces y el jefe respeta su iniciativa.
 */
function spawnWave(s: CombatState, ev: GameEvent[], early = false): void {
  if (!s.waves?.length) return;
  const round = early ? s.waves[0]!.round : s.round;
  const now = s.waves.filter((w) => w.round <= round);
  if (!now.length) return;
  s.waves = s.waves.filter((w) => w.round > round);
  if (!s.waves.length) delete s.waves;
  let reorder = false;
  for (const w of now) {
    if (!w.warn) {
      ev.push({ t: 'note', text: '¡Llegan refuerzos!' });
      for (const spec of w.units) summon(s, spec, spec.pos, ev);
      continue;
    }
    reorder = true;
    for (const m of marksOf(s, 'arrival')) removeMark(s, m, ev);
    const used: Pos[] = [];
    const left: UnitSpec[] = [];
    for (const [i, spec] of w.units.entries()) {
      const want = w.cells?.[i];
      const at = want && isFree(s, want) && !used.some((p) => same(p, want)) ? want : arrivalCells(s, 1, used)[0];
      const u = at ? summon(s, spec, at, ev) : null;
      if (!u) { left.push(spec); continue; }
      used.push(u.pos);
      if (u.ai === 'boss') {
        ev.push({ t: 'bossEnter', unit: u.id });
        ev.push({ t: 'note', text: `👑 ¡${u.name} irrumpe en la sala!` });
        if (s.encounter) s.encounter.bossIn = true;
      }
    }
    if (used.length) ev.push({ t: 'note', text: w.label ?? `¡Llegan ${used.length} refuerzos!` });
    if (left.length) {
      // no caben: entran en la ronda siguiente por la entrada de refuerzos
      (s.waves ??= []).unshift({ ...w, round: s.round + 1, units: left, announced: false, cells: undefined, label: 'Entran los refuerzos que faltaban.' });
      ev.push({ t: 'note', text: `${left.length} refuerzos esperan en la entrada: llegarán la próxima ronda.` });
    }
  }
  if (reorder && !early) { s.order = interleave(s.units); s.turn = 0; }
}

/** Aplica daño ya calculado (antes de armadura). Devuelve la vida perdida. */
function hurt(s: CombatState, u: Unit, raw: number, ev: GameEvent[], source: string, opts: { pierce?: boolean; crit?: boolean; element?: Element; armorPen?: number; armorFlat?: number; origin?: Pos; secondary?: boolean; area?: boolean; relicDirect?:boolean } = {}): number {
  if (!alive(u)) return 0;
  const hpBefore=u.hp;
  const relicAttacker=opts.relicDirect&&!opts.secondary&&casting!==null?getUnit(s,casting):undefined;
  const attacker = casting !== null && SPELLS[source] ? getUnit(s, casting) : undefined;
  const replay=relicCasting?.repeat;
  if(replay&&relicAttacker===relicCasting?.caster&&u.id===replay.target&&!replay.resolved){
    // Guarda el impacto original completo, no reconstruye el hechizo ni repite sus estados.
    replay.raw=raw*(attacker?.statuses.weak?1-WEAK_PCT:1);
    replay.pierce=opts.pierce;replay.armorFlat=opts.armorFlat;replay.armorPen=opts.armorPen;replay.resolved=true;
  }
  // Cortina de humo: dentro de la nube se esquivan los ataques a distancia
  if (attacker && attacker.team !== u.team && dist(opts.origin ?? attacker.pos, u.pos) > 1 && (u.statuses.smoke || (s.marks ?? []).some((m) => m.kind === 'smoke' && m.team === u.team && same(m.pos, u.pos)))) {
    ev.push({ t: 'resist', unit: u.id, what: '¡Esquiva en el humo!' });
    duelShot(s, u, attacker, ev);
    return 0;
  }
  const spell = SPELLS[source];
  const direct = attacker && attacker.team !== u.team && !opts.secondary && !opts.area &&
    !spell?.area && !spell?.line && !spell?.cone && !spell?.bounce && !spell?.fullArea;
  const abyssReduction = direct && attacker && u.abisal && u.kind === 'guardian' ? abyssResistance(u, opts.origin ?? attacker.pos) : 1;
  const protector = direct ? s.units.find((g) => alive(g) && cryptProtected(s, g) === u) : undefined;
  if (protector) {
    protector.catacomb!.guardRound = s.round;
    hurt(s, protector, raw * 0.4, ev, 'guardia funeraria', { ...opts, secondary: true, crit: false });
    raw *= 0.6;
  }
  // Sacrificio del guardián: parte del daño lo recibe el Carcelero (con su armadura)
  const spiritual = u.soulGuard;
  if (attacker && !opts.secondary && spiritual && s.round <= spiritual.until) {
    const guardian = getUnit(s,spiritual.owner);
    if (guardian && guardian !== u && alive(guardian)) {
      hurt(s,guardian,raw*.4,ev,'pacto espiritual',{...opts,crit:false,secondary:true});
      raw *= .6;
    } else if (guardian === u) raw *= .6; // en solitario, el alma absorbe la parte que protegería el Carcelero
  }
  const gd = u.statuses.guarded;
  if (gd && source !== 'guardian') {
    const g = gd.from === undefined ? undefined : s.units.find((x) => x.id === gd.from);
    if (g && alive(g) && g !== u) { hurt(s, g, raw * GUARD_SHARE * (hasTrait(g, 'custodia') ? 0.85 : 1), ev, 'guardian', { ...opts, crit: false }); raw *= 1 - GUARD_SHARE; }
  }
  // Debilitado: quien golpea hace menos daño
  if (attacker?.statuses.weak) raw *= 1 - WEAK_PCT;
  // Q1: protección del jefe por sus objetivos estructurales en pie (sellos, raíces, almas): nunca inmunidad
  const ward = wardOf(s, u);
  if (ward > 0 && wardApplies(source)) raw *= 1 - ward;
  // Choque térmico: el fuego rompe la Escarcha y la Congelación con daño extra
  if (opts.element === 'fire' && (u.statuses.chill || u.statuses.frozen) && source !== 'termico') {
    delete u.statuses.chill; delete u.statuses.frozen;
    ev.push({ t: 'resist', unit: u.id, what: '¡Choque térmico!' });
    raw += THERMAL_DMG;
  }
  // GANCHO DAÑOS CON EFECTO (FEATURES.effectDamage): el tipo de daño llegará en opts.element; las resistencias se reactivan con FEATURES.resistances
  const res = FEATURES.resistances && opts.element ? Math.min(75, u.resist[opts.element] ?? 0) : 0;
  raw *= 1 - res / 100;
  // Resiliencia salvaje: cada 20 de Furia, −2% de daño físico (máx. 10%)
  if (hasTrait(u, 'resiliencia') && !opts.element) raw = Math.max(0, raw - Math.min(2, Math.floor((u.fury ?? 0) / 40)));
  // Armadura de los condenados: +1 de armadura cada 2 almas sin gastar (máx. +6)
  const souls = hasTrait(u, 'condenados') ? Math.min(6, Math.floor((u.soulBank ?? 0) / 2)) : 0;
  // Cimientos sólidos: +2 de armadura sobre o junto a un glifo propio
  const found = hasTrait(u, 'cimientos') && nearOwnGlyph(s, u) ? 2 : 0;
  const armor = Math.max(0, Math.floor(Math.max(0, u.armor + souls + found - (u.statuses.exposed?.stacks ?? 0)) * (1 - (opts.armorPen ?? 0))) - (opts.armorFlat ?? 0));
  let dmg = opts.pierce ? Math.max(1, Math.round(raw)) : Math.max(1, Math.round(raw) - armor);
  if (source === 'bomb') dmg = Math.min(dmg, BOMB_CAP);
  if (abyssReduction < 1) dmg = Math.round(dmg * abyssReduction);
  if (u.catacomb?.petrified) dmg = Math.floor(dmg / 2);
  if(dmg>0&&relicOnce(u,'C19','combat'))dmg=Math.max(0,dmg-2);
  // Ciudadela (Arquitecto 2.0): el siguiente impacto se reduce
  const brace = u.statuses.brace;
  if (brace && dmg > 0) { dmg = Math.max(0, dmg - brace.stacks); delete u.statuses.brace; ev.push({ t: 'resist', unit: u.id, what: 'Ciudadela' }); }
  const absorbed = Math.min(u.shield, dmg);
  u.shield -= absorbed;
  if (absorbed && !u.shield && u.forest?.bark) {
    delete u.forest.bark;
    if (attacker && attacker.team !== u.team) u.forest.barkBonus = true;
  }
  if (absorbed > 0 && u.shield === 0 && u.soulShield !== undefined) soulShieldBreak(s,u,ev);
  // Fortaleza: lo que absorbe un escudo de Bastión potencia la siguiente Lanza de quien lo dio
  if (absorbed > 0 && u.bastionLeft) onShieldAbsorb(s, u, absorbed);
  dmg -= absorbed;
  // Égida de Obsidiana: el primer golpe de cada ronda, a la mitad
  if (dmg > 0 && hasTrait(u, 'egida') && u.egidaRound !== s.round && source !== 'burn' && source !== 'poison' && source !== 'bleed') { u.egidaRound = s.round; dmg = Math.max(0, dmg - 6); }
  // Reflejo oscuro: una vez por combate, la Sombra recibe el golpe letal y estalla en humo
  if (dmg >= u.hp && hasTrait(u, 'reflejoscuro') && !u.shadowSaved) {
    const sh = marksOf(s, 'shadow', u.id).at(-1);
    if (sh) {
      u.shadowSaved = true;
      removeMark(s, sh, ev);
      dmg = 0;
      ev.push({ t: 'resist', unit: u.id, what: '¡Reflejo oscuro!' });
      const atk = casting !== null ? getUnit(s, casting) : undefined;
      if (atk && alive(atk) && atk.team !== u.team) { addStatus(atk, 'vuln', 1, 1, ev); atk.ap = Math.max(0, atk.ap - 1); ev.push({ t: 'drain', unit: atk.id, ap: -1, mp: 0 }); }
    }
  }
  // Negarse a morir: con 60 de Furia o más, sobrevive una vez con 1 de vida
  if (dmg >= u.hp && hasTrait(u, 'negarse') && !u.undying && (u.fury ?? 0) >= 60) {
    dmg = Math.max(0, u.hp - 1);
    u.undying = true;
    addFury(u, -60, ev);
    ev.push({ t: 'resist', unit: u.id, what: '¡Se niega a morir!' });
  }
  if (attacker && attacker.team !== u.team && isMetamorph(u)) dmg = mutationSurvive(s, u, dmg, ev);
  if (attacker && !opts.secondary) dmg = soulMercy(s,u,dmg,TCTX,ev);
  // laboratorio del creador: vida infinita
  if (hasTrait(u, 'labgod')) dmg = Math.min(dmg, Math.max(0, u.hp - 1));
  dmg = eventLethal(s, u, dmg, ev);
  const rescued=dmg>=u.hp&&relicOnce(u,'L11','combat');
  if(rescued)dmg=Math.max(0,u.hp-1);
  u.hp = Math.max(0, u.hp - dmg);
  const launch = ev[0];
  const at = launch?.t === 'cast' && launch.runeVisual ? { ...u.pos } : undefined;
  ev.push({ t: 'damage', unit: u.id, amount: dmg, absorbed, crit: !!opts.crit, source, ...(at && { at }) });
  if(rescued)relicShield(u,10,ev);
  relicThreshold(u,hpBefore,ev);
  eventThreshold(s, u, hpBefore, ev);
  const relicSource=casting!==null?getUnit(s,casting):undefined;
  if(relicSource&&relicSource.team!==u.team&&dmg+absorbed>0){const st=relicBattle(relicSource);if(st)st.dealt=true;}
  let relicPoison=false,relicBurn=false,relicSlow=false;
  if(relicAttacker&&relicAttacker.team!==u.team&&alive(relicAttacker)){
    if(opts.crit){relicCritical(relicAttacker,ev,heal);relicPoison=relicOnce(relicAttacker,'R11','turn');}
    relicBurn=relicOnce(relicAttacker,'R34','turn');
    relicSlow=relicOnce(relicAttacker,'R35','turn');
    if(dmg+absorbed>0){
      let reflect=hasRelic(u,'L10')?4:0;
      if(hasRelic(u,'R15')&&dist(u.pos,relicAttacker.pos)<=1){
        const st=relicBattle(u)!;
        if(st.reflectStamp!==s.relicTurnSerial){st.reflectStamp=s.relicTurnSerial;st.reflectCount=0;}
        if((st.reflectCount??0)<3){st.reflectCount=(st.reflectCount??0)+1;reflect+=3;}
      }
      if(reflect){const prev=casting;casting=u.id;try{hurt(s,relicAttacker,reflect,ev,'reliquia_reflejo',{secondary:true});}finally{casting=prev;}}
    }
  }
  recordHit(s, attacker, u, dmg + absorbed, source);
  const bond = u.soulBond;
  if (dmg > 0 && attacker && !opts.secondary && bond && s.round <= bond.until) {
    const other = getUnit(s,bond.other);
    if (other && alive(other) && other.soulBond?.other === u.id && other.soulBond.owner === bond.owner) {
      hurt(s,other,dmg*.3,ev,'cadenas del destino',{pierce:true,secondary:true});
    }
  }
  // Cadenas vinculantes: el otro encadenado recibe la mitad del daño
  const chn = u.statuses.chained;
  if (chn && source !== 'cadenas' && dmg + absorbed > 0) {
    const o = chn.link === undefined ? undefined : getUnit(s, chn.link);
    if (o && alive(o) && o.statuses.chained?.link === u.id) hurt(s, o, Math.max(1, Math.round((dmg + absorbed) * CHAIN_SHARE)), ev, 'cadenas', { pierce: true, element: 'shadow' });
  }
  if (attacker && attacker.team !== u.team && alive(attacker)) {
    // Baluarte prismático: devuelve el 15% de todo el daño recibido
    if (u.statuses.prism && dmg + absorbed > 0) hurt(s, attacker, Math.max(1, (dmg + absorbed) * 0.15), ev, 'prism', { pierce: true });
    // Barrera cinética: un golpe cuerpo a cuerpo contra el escudo hace retroceder al agresor
    if (u.statuses.kinetic && absorbed > 0 && dist(attacker.pos, u.pos) <= 1 && alive(attacker)) { delete u.statuses.kinetic; push(s, u.pos, attacker, 1, ev); }
    // Reflejos de duelo: al recibir un ataque a distancia, tiro rápido de vuelta
    if (dist(attacker.pos, u.pos) > 1 && alive(u)) duelShot(s, u, attacker, ev);
  }
  if (attacker && attacker.team !== u.team && alive(u) && dmg + absorbed > 0 && isMetamorph(u)) {
    mutationRetaliate(s, u, attacker, opts.origin ?? attacker.pos, MCTX, ev);
  }
  if (dmg > 0 && u.fury !== undefined) { u.furyHot = true; addFury(u, 10, ev); }
  // Lágrima del Eco: una vez por combate, al bajar del 30% se cura el 25%
  if (alive(u) && hasTrait(u, 'lagrima') && !u.tearUsed && u.hp < u.maxHp * 0.3) { u.tearUsed = true; heal(u, u.maxHp * 0.25, ev); }
  // Reacción visceral: un crítico recibido da +15 de Furia
  if (opts.crit && u.fury !== undefined && hasTrait(u, 'visceral')) addFury(u, 15, ev);
  // Marca de la muerte: guarda el 50% del daño que le hacen el Acechador y sus sombras
  const dm = u.statuses.deathmark;
  if (dm && dmg > 0 && casting !== null && dm.from === casting && source !== 'marca') dm.stacks += Math.round(dmg * DEATHMARK_PCT);
  // Condena: guarda parte de todo el daño recibido (salvo el suyo propio)
  const doom = u.statuses.doom;
  if (doom && dmg > 0 && source !== 'condena') doom.stacks += Math.round(dmg * DOOM_PCT);
  if (attacker && direct && u.catacomb?.counter && dist(opts.origin ?? attacker.pos, u.pos) === 1) {
    delete u.catacomb.counter;
    if (alive(u) && alive(attacker)) {
      ev.push({ t: 'note', text: `${u.name} contraataca con Guardia del condenado.` });
      hurt(s, attacker, 6, ev, 'guardia del condenado', { pierce: true, secondary: true });
    }
  }
  if (alive(u) && u.kind === 'abominacion' && u.catacomb && !u.catacomb.smashed && u.hp <= u.maxHp * 0.3) {
    u.catacomb.smashed = true;
    announceCrypt(s, u, 'e_monstruoso', cryptArea(s, u.pos, 2), ev);
  }
  if (direct && attacker.owner !== null && u.forest && u.kind === 'zarzal' &&
      alive(attacker) && dist(opts.origin ?? attacker.pos, u.pos) === 1 && (spell?.range[1] ?? 0) <= 2) {
    if (u.forest.thorns?.round !== s.round) u.forest.thorns = { round: s.round, heroes: [] };
    const heroes = u.forest.thorns.heroes;
    if (!heroes.includes(attacker.id)) {
      heroes.push(attacker.id);
      hurt(s, attacker, 3, ev, 'espinas del zarzal', { pierce: true, secondary: true });
    }
  }
  forestWounded(s, u, ev);
  ashWounded(s, u, ev);
  if (!alive(u)) {
    forestDeath(s, u, ev);
    ashDeath(s, u, ev);
    abyssDeath(s, u, ev);
    clearCryptIntent(s, u, ev);
    ev.push({ t: 'death', unit: u.id });
    if (source !== 'onda del purgatorio') prisonDeath(s,u,ev,casting ?? undefined,castOpts.soul);
    alchemyDeath(s,u,TCTX,ev);
    clearMarksOf(s, u.id, ev);
    // Hechicera: si un enemigo muere por cualquier daño suyo, su próximo Impulso espiritual cuesta 0 PA
    const zKiller = casting !== null ? getUnit(s, casting) : undefined;
    const imp = zKiller && zKiller.team !== u.team && alive(zKiller) ? zKiller.spells.find((sp) => sp.id === 'z_impulso') : undefined;
    if (imp && !imp.free) { imp.free = true; ev.push({ t: 'reset', unit: zKiller!.id, spell: 'z_impulso' }); }
    // Cosecha de almas: cada enemigo de verdad (no invocaciones ni pilares) que muere con el Carcelero vivo
    if (u.summoner === undefined && u.ai !== 'pillar') {
      for (const k of s.units) {
        if (k.souls === undefined || !alive(k) || k.team === u.team) continue;
        gainSoul(s, k, u.pos, ev);
        // Eco de los caídos: por debajo de la mitad, el alma de un enemigo cercano te cura el 8%
        if (hasTrait(k, 'ecocaidos') && k.hp < k.maxHp / 2 && dist(k.pos, u.pos) <= 3) heal(k, k.maxHp * 0.08, ev);
      }
    }
    const killer = casting !== null ? getUnit(s, casting) : undefined;
    if(u.team==='enemy'&&u.ai!=='pillar'){
      for(const h of s.units)if(h.team==='hero'&&h.owner!==null&&h.summoner===undefined&&alive(h))relicEnemyDeath(h,ev,heal);
      if(killer&&killer.team==='hero'&&killer.owner!==null&&killer.summoner===undefined&&alive(killer))relicKill(killer,ev,heal);
    }
    if (killer && alive(killer) && killer.team !== u.team) {
      if (isMetamorph(killer) && source !== 'hambre insaciable') mutationKill(s, killer, u, MCTX, ev);
      // Piel del Devorador: rematar cura el 5%
      if (hasTrait(killer, 'devorador')) heal(killer, killer.maxHp * 0.05, ev);
      // Ojo del Volcán: el rematado estalla
      if (hasTrait(killer, 'volcan')) for (const o of s.units.filter((x) => alive(x) && x.team === u.team && dist(x.pos, u.pos) <= 1)) hurt(s, o, 5, ev, 'volcan', { pierce: true });
    }
    // Alianza de la Viuda Eterna: si cae un aliado, +20% de daño
    if (u.summoner === undefined) for (const a of s.units) if (a !== u && alive(a) && a.team === u.team && hasTrait(a, 'viuda')) a.power += 2;
    // Corrupción: al morir contagia Corrupción y Veneno a sus vecinos
    if (u.statuses.corrupt) for (const o of s.units.filter((x) => x !== u && alive(x) && x.team === u.team && dist(x.pos, u.pos) <= 1)) { addStatus(o, 'corrupt', 2, 1, ev); addStatus(o, 'poison', 2, 1, ev); }
    if (u.kind === 'limo' && u.catacomb && isFree(s, u.pos)) {
      const hazards = (s.catacombHazards ??= []);
      const pool = hazards.find((h) => h.kind === 'pool' && same(h.pos, u.pos));
      if (pool) pool.until = s.round + 2;
      else hazards.push({ pos: { ...u.pos }, kind: 'pool', until: s.round + 2 });
    }
    if (hasTrait(u, 'puddle') && !s.puddles.includes(key(u.pos))) s.puddles.push(key(u.pos));
    if (hasTrait(u, 'split') && u.maxHp >= 16) splitUnit(s, u, ev);
    if (hasTrait(u, 'bomb')) {
      // explota: daña a todo lo que tenga pegado, de cualquier bando (puede encadenar otras explosiones)
      u.traits = u.traits!.filter((t) => t !== 'bomb');
      ev.push({ t: 'explode', unit: u.id });
      for (const o of s.units.filter((x) => x !== u && alive(x) && dist(x.pos, u.pos) <= 1)) hurt(s, o, bombDamage(u.maxHp), ev, 'bomb', { pierce: true, element: 'fire' });
    }
    // Pacto del Vacío Hambriento: estalla y daña a sus aliados pegados
    if (hasTrait(u, 'hambriento')) {
      u.traits = u.traits!.filter((t) => t !== 'hambriento');
      ev.push({ t: 'explode', unit: u.id });
      for (const o of s.units.filter((x) => x !== u && alive(x) && x.team === u.team && dist(x.pos, u.pos) <= 1)) hurt(s, o, Math.ceil(u.maxHp * 0.2), ev, 'vacio', { pierce: true });
    }
    // G3.1: derribar un pilar deja al jefe Expuesto (−2 de armadura) 2 rondas
    if (u.ai === 'pillar') {
      u.used = true;
      const boss = s.units.find((b) => alive(b) && b.team === u.team && b.ai === 'boss');
      if (boss && objectiveExposes(u)) { addStatus(boss, 'exposed', PILLAR_EXPOSE.turns, PILLAR_EXPOSE.stacks, ev); ev.push({ t: 'note', text: `${u.objective ? u.name : 'El pilar'} cae: ${boss.name} queda Expuesto.` }); }
      // Q1: objetivos estructurales (sellos, raíces, válvulas…): su efecto propio
      if (u.objective) onObjectiveDown(s, u, casting !== null ? getUnit(s, casting) : undefined, ENC, ev);
    }
    // G3.2: matar una invocación da ventaja contra quien la creó
    const maker = u.summoner === undefined ? undefined : s.units.find((x) => x.id === u.summoner && alive(x) && x.team === u.team);
    if (maker && hasTrait(u, 'wail')) { maker.apMod -= 1; ev.push({ t: 'note', text: `El lamento se quiebra: ${maker.name} pierde 1 PA en su próximo turno.` }); }
    if (maker && hasTrait(u, 'echo')) { ev.push({ t: 'note', text: `El eco vuelve a ${maker.name} y lo hiere.` }); hurt(s, maker, maker.maxHp * ECHO_BACKLASH, ev, 'eco', { pierce: true }); }
    // Las esporas se desprenden al morir el hongo y maduran por su cuenta.
    for (const m of s.units.filter((x) => alive(x) && x.summoner === u.id && x.forest?.growth?.kind !== 'spore' && !x.abisal?.summon)) {
      m.hp = 0; m.shield = 0;
      forestDeath(s, m, ev);
      ev.push({ t: 'death', unit: m.id });
      ev.push({ t: 'note', text: `${m.name} se desvanece con su invocador.` });
      clearMarksOf(s, m.id, ev);
    }
    checkOver(s, ev);
  }
  // Después de resolver el impacto: una quemadura inducida puede matar y no debe notificar la muerte dos veces.
  const relicOrigin=relicAttacker&&{s,caster:relicAttacker};
  if(alive(u)&&relicPoison)addStatus(u,'poison',2,2,ev,relicOrigin);
  if(alive(u)&&relicBurn)addStatus(u,'burn',2,1,ev,relicOrigin);
  if(alive(u)&&relicSlow)addStatus(u,'slow',1,1,ev,relicOrigin);
  return dmg;
}

/** G3.1: daño de una mecánica de jefe (ataques anunciados): pasa por armadura, escudo y resistencias como cualquier golpe. */
export function strike(s: CombatState, u: Unit, raw: number, ev: GameEvent[], source: string, opts: { pierce?: boolean; element?: Element } = {}): number {
  return hurt(s, u, raw, ev, source, opts);
}
/** Ejecuta un ataque anunciado conservando la atribución normal de daño del motor. */
export function cryptStrike(s: CombatState, u: Unit, spell: string, at: Pos, targets: Unit[], cells: Pos[], ev: GameEvent[]): void {
  announcedStrike(s, u, spell, at, targets, cells, ev);
}

export function announcedStrike(s: CombatState, u: Unit, spell: string, at: Pos, targets: Unit[], cells: Pos[], ev: GameEvent[]): Unit[] {
  const hit: Unit[] = [];
  const weapon = targets.length > 0 && ashTakeWeapon(u);
  const def = SPELLS[spell]!;
  ev.push({ t: 'cast', unit: u.id, spell, at, cells, element: def.element });
  const previous = casting, school = castingSchool;
  casting = u.id;
  castingSchool = null;
  try {
    for (const target of targets) {
      if (s.over || !alive(u)) break;
      const [low, high] = def.dmg!;
      const raw = low === high ? low : randInt(s, low, high) + dmgFlat(u, target) + cryptDamageBonus(s, u, target) + forestDamage(s, u, target, spell) + ashBonus(u, target) + abyssBonus(u, spell) + (weapon ? 4 : 0);
      const shield = target.shield;
      if (hurt(s, target, raw, ev, spell, { pierce: low === high, area: spell !== 'e_preparado', element: def.element,relicDirect:true }) > 0) hit.push(target);
      if (weapon && alive(target) && (hit.includes(target) || target.shield < shield)) addStatus(target, 'burn', 2, 1, ev);
    }
  } finally { casting = previous; castingSchool = school; }
  return hit;
}

/** G3.1: aplica un estado desde la IA (respeta inmunidades). */
export function applyStatus(u: Unit, kind: StatusKind, turns: number, stacks: number, ev: GameEvent[]): void {
  addStatus(u, kind, turns, stacks, ev);
}

/** El Carcelero cosecha un alma: cuenta para la armadura, se puede gastar y deja un eco en el suelo. */
function gainSoul(s: CombatState, k: Unit, at: Pos, ev: GameEvent[]): void {
  k.souls = (k.souls ?? 0) + 1;
  k.soulBank = (k.soulBank ?? 0) + 1;
  k.soulsFight = (k.soulsFight ?? 0) + 1;
  const gain = k.souls % SOULS_PER_ARMOR === 0 ? SOUL_ARMOR : 0;
  k.armor += gain;
  ev.push({ t: 'soul', unit: k.id, armor: gain });
  if (!marksAt(s, 'soul', at).length) addMark(s, { kind: 'soul', pos: at, team: k.team, turns: 99 }, ev);
}

/**
 * Lo que hereda cada copia de su estado de zona: acumulaciones y contadores, pero no lo que el original dejó pendiente.
 * Los anuncios (cuyas marcas son del original) y el núcleo inestable mueren con él; las copias no vuelven a detonarlo.
 */
function splitState(u: Unit): Pick<Unit, 'catacomb' | 'forest' | 'ash' | 'abisal'> {
  const { catacomb, forest, ash, abisal } = structuredClone({ catacomb: u.catacomb, forest: u.forest, ash: u.ash, abisal: u.abisal });
  if (catacomb) delete catacomb.intent;
  if (forest) delete forest.intent;
  if (ash) {
    delete ash.intent;
    if (ash.core) { delete ash.core; ash.spentCore = true; }
  }
  if (abisal) { delete abisal.intent; delete abisal.watch; delete abisal.imitation; }
  return { ...(catacomb && { catacomb }), ...(forest && { forest }), ...(ash && { ash }), ...(abisal && { abisal }) };
}

/** Se divide en dos copias más pequeñas que no vuelven a dividirse. */
function splitUnit(s: CombatState, u: Unit, ev: GameEvent[]): void {
  ev.push({ t: 'split', unit: u.id });
  const hp = Math.ceil(u.maxHp * 0.4);
  for (let i = 0; i < 2; i++) {
    summon(s, { ...u, ...splitState(u), name: `${u.name.split(' · ')[0]} menor`, hp, maxHp: hp, shield: 0, statuses: {}, traits: (u.traits ?? []).filter((t) => t !== 'split' && t !== 'bomb'), spells: u.spells.map((sp) => ({ ...sp, cd: 0 })), used: false, summoner: u.summoner }, u.pos, ev);
  }
}

/** Cura a `u` (la Corrupción la reduce). Devuelve la vida recuperada de verdad. */
export function heal(u: Unit, amount: number, ev: GameEvent[], mutationRegen?: true): number {
  if (!alive(u)) return 0;
  if(amount>0&&hasRelic(u,'C24'))amount++;
  if (u.statuses.corrupt) amount *= 1 - CORRUPT_HEAL;
  const real = Math.min(u.maxHp - u.hp, Math.round(amount));
  if (real > 0) {
    u.hp += real;
    ev.push({ t: 'heal', unit: u.id, amount: real, ...(mutationRegen && { mutationRegen: { ...u.pos } }) });
  }
  return Math.max(0, real);
}

function addStatus(u: Unit, kind: StatusKind, turns: number, stacks: number, ev: GameEvent[],origin?:{s:CombatState;caster:Unit}): void {
  if (!alive(u)) return;
  // Sobrecarga de la forja: enemigos inmunes a las quemaduras
  if (kind === 'burn' && hasTrait(u, 'ignifugo')) return;
  // Ciudadela de cristal: inmune a estados alterados
  if (u.statuses.immune && NEGATIVE.has(kind)) { ev.push({ t: 'resist', unit: u.id, what: 'Inmune' }); return; }
  const info = STATUSES[kind];
  // Barrera rúnica: cada carga bloquea un estado negativo
  const ward = u.statuses.ward;
  if (ward && info?.negative) { if (--ward.stacks <= 0) delete u.statuses.ward; ev.push({ t: 'resist', unit: u.id, what: 'Barrera rúnica' }); return; }
  // élites y jefes: versiones reducidas del control (nunca inmunidad total)
  const big = !!u.rank || u.ai === 'boss';
  if (big && (kind === 'stun' || kind === 'frozen')) {
    const ap = kind === 'stun' ? 2 : 1, mp = kind === 'frozen' ? 2 : 0;
    u.apMod -= ap; u.mpMod -= mp;
    ev.push({ t: 'resist', unit: u.id, what: kind === 'stun' ? 'Aturdimiento parcial: −2 PA' : 'Congelación parcial: −1 PA y −2 PM' });
    ev.push({ t: 'drain', unit: u.id, ap: -ap, mp: -mp });
    return;
  }
  if (u.ai === 'boss' && kind === 'rooted') { u.mpMod -= 2; ev.push({ t: 'resist', unit: u.id, what: 'Raíces: −2 PM' }); return; }
  const rc=origin??relicCasting;
  const modifier=rc&&casting===rc.caster.id&&rc.caster.team!==u.team?relicStatus(rc.caster,kind,turns,stacks):undefined;
  if(modifier){turns=modifier.turns;stacks=modifier.stacks;}
  const previous = u.statuses[kind];
  const cur = previous?.alchemyResidual ? undefined : previous;
  const add = info?.stack === 'add';
  const cap = info?.max ?? 99;
  const next = add ? (cur?.stacks ?? 0) + stacks : Math.max(stacks, cur?.stacks ?? 0);
  u.statuses[kind] = { ...(cur ?? {}), turns: Math.max(turns, cur?.turns ?? 0), stacks: Math.min(cap, next) };
  ev.push({ t: 'status', unit: u.id, kind, turns });
  if(modifier?.burn&&rc&&alive(u))hurt(rc.s,u,1,ev,'reliquia_ascua',{pierce:true,secondary:true});
  // Escarcha: al llegar al tope, congela
  if (kind === 'chill' && (u.statuses.chill?.stacks ?? 0) >= FREEZE_AT) { delete u.statuses.chill; addStatus(u, 'frozen', 1, 1, ev); }
}

function tick(u: Unit, kind: StatusKind): void {
  const st = u.statuses[kind];
  if (st && --st.turns <= 0) delete u.statuses[kind];
}

/** Pasa a la siguiente unidad viva y prepara su turno. Salta muertos y aturdidos. */
export function upcomingAp(u: Unit): number {
  return Math.max(0, u.maxAp + u.apMod + (u.abyssHaste ? 2 : 0) - (u.abyssDrain && u.apMod >= 0 ? 1 : 0));
}

function beginNext(s: CombatState, ev: GameEvent[]): void {
  for (let guard = 0; guard < s.order.length * 4 && !s.over; guard++) {
    s.turn++;
    if (s.turn >= s.order.length) {
      s.turn = 0;
      s.round++;
      if (s.catacombHazards) s.catacombHazards = s.catacombHazards.filter((h) => s.round < h.until);
      // salas creadas: sobrevivir N rondas, y refuerzos
      if (s.goal?.kind === 'survive' && s.round > s.goal.rounds) { s.over = 'win'; clearEchoes(s); ev.push({ t: 'over', result: 'win' }); return; }
      if (s.waves?.length) spawnWave(s, ev);
      delete s.abyssEntryHits;
      if (s.units.some((x) => x.abisal)) {
        abyssRound(s, ev);
        checkOver(s, ev);
        if (s.over) return;
      }
      tickMarks(s, undefined, ev);
      forestRound(s, ev);
      if (ashHasCore(s)) {
        ashRound(s, ev);
        checkOver(s, ev);
        if (s.over) return;
      }
      // Q1: las oleadas anunciadas avisan una ronda antes de llegar
      for (const w of s.waves ?? []) if (w.warn && w.round === s.round + 1) announceWave(s, w, ev);
      for (const k of Object.keys(s.fire ?? {})) if (--s.fire![k]! <= 0) delete s.fire![k];
    }
    const u = getUnit(s, s.order[s.turn]!)!;
    if (!alive(u)) continue;
    if(s.units.some(x=>x.relics?.length))s.relicTurnSerial=(s.relicTurnSerial??0)+1;
    delete s.catacombPoolHits;
    delete s.abyssEntryHits;
    if (u.catacomb) {
      u.catacomb.turns = (u.catacomb.turns ?? 0) + 1;
      delete u.catacomb.counter;
      if (u.kind === 'gargola') u.catacomb.petrified = u.catacomb.turns % 2 === 0;
    }
    ev.push({ t: 'turn', unit: u.id, round: s.round });
    forestTurnStart(s, u, ev);
    ashTurnStart(s, u, ev);
    tickMarks(s, u.id, ev);
    // acciones temporales: la cadena dura un turno; la linterna, mientras siga en el suelo
    delete u.hooked;
    u.discount = 0;
    u.reaper = false;
    u.syncHit = false;
    u.gravHit = false; u.twinBlades = false; u.huntUsed = false; u.bloodUsed = false; u.behindNow = false; u.firstCast = false;
    // el señuelo dura hasta su turno
    if (u.ai === 'decoy') { u.hp = 0; ev.push({ t: 'death', unit: u.id }); continue; }
    // G3.2: las manifestaciones se desvanecen solas al agotarse (sin cadáver que alzar ni devorar)
    const fd = u.statuses.fading;
    if (fd && --fd.turns <= 0) {
      u.hp = 0; u.shield = 0; u.used = true;
      ev.push({ t: 'death', unit: u.id });
      ev.push({ t: 'note', text: `${u.name} se desvanece.` });
      clearMarksOf(s, u.id, ev);
      checkOver(s, ev);
      continue;
    }
    // Furia: si pasa un turno entero sin atacar ni recibir daño, pierde 20
    if (u.fury !== undefined) { if (!u.furyHot) addFury(u, -20, ev); u.furyHot = false; }
    if (u.spells.some((sp) => sp.temp)) u.spells = u.spells.filter((sp) => !sp.temp || (sp.id === 'k_farol' && marksOf(s, 'lantern').some((m) => m.team === u.team)) || (sp.id === 's_cambio' && marksOf(s, 'shadow', u.id).length > 0));
    if(!(hasRelic(u,'C17')&&u.relicBattle?.turns===0))u.shield = 0;
    delete u.soulShield;
    for (const t of s.units) {
      if (t.soulGuard?.owner===u.id) delete t.soulGuard;
      if (t.soulBond?.owner===u.id) delete t.soulBond;
    }
    if (u.soulGuard && s.round > u.soulGuard.until) delete u.soulGuard;
    if (u.soulBond && s.round > u.soulBond.until) delete u.soulBond;
    if (u.soulSnare && s.round > u.soulSnare.until) delete u.soulSnare;
    u.bastionLeft = 0;
    // Arquitecto 2.0: caducan sus nodos y sellos, Geometría Bélica y Fortaleza viviente (orden en circuits.ts)
    if (isCircuitUnit(u) || nodesOf(s, u.id).length || s.circuitSeals?.some((x) => x.owner === u.id)) circuitTurnStart(s, u, CCTX, ev);
    // Tejedora 2.0: caducan sus esferas, su órbita golpea y evolución Orbital (orden en astral.ts)
    if (isAstralUnit(u) || orbsOfOwner(s, u.id).length) astralTurnStart(s, u, ACTX, ev);
    // a partir de la ronda 20 se acaban los escudos y curas automáticos: ningún combate dura para siempre
    const late = s.round >= LATE_ROUND;
    if (hasTrait(u, 'guard') && !late) {
      u.shield = Math.min(GUARD_CAP, Math.round(u.maxHp * GUARD_SHIELD));
      ev.push({ t: 'shield', unit: u.id, amount: u.shield });
    }
    for (const sp of u.spells) { if (sp.cd > 0) sp.cd--; delete sp.uses; delete sp.free; }
    if (hasTrait(u, 'regen') && !late) heal(u, u.maxHp * REGEN, ev);
    // muerte súbita: desde la ronda 30 el Abismo consume a todos, cada vez más
    if (s.round >= SUDDEN_ROUND && u.ai !== 'pillar') hurt(s, u, u.maxHp * 0.05 * (s.round - SUDDEN_ROUND + 1), ev, 'abismo', { pierce: true });
    if (!alive(u) || s.over) continue;
    if (u.statuses.burn) hurt(s, u, BURN_DMG + DOT.burnPerStack * Math.max(0, u.statuses.burn.stacks - 1) + ashBurnBonus(s, u), ev, 'burn', { pierce: true, element: 'fire' });
    if (alive(u) && u.statuses.poison) hurt(s, u, POISON_DMG * u.statuses.poison.stacks * (u.statuses.corrupt ? 1.5 : 1), ev, 'poison', { pierce: true, element: 'poison' });
    if (alive(u) && u.statuses.bleed) hurt(s, u, BLEED_DMG * u.statuses.bleed.stacks, ev, 'bleed', { pierce: true });
    if (alive(u) && u.statuses.regen && !late) heal(u, REGEN_PER * u.statuses.regen.stacks, ev);
    tick(u, 'burn');
    if (!u.statuses.burn) delete u.foxBurn;
    tick(u, 'poison');
    tick(u, 'bleed');
    tick(u, 'regen');
    // Condena: al acabarse, recibe de golpe lo que guardó
    const dm0 = u.statuses.doom;
    if (dm0 && alive(u) && --dm0.turns <= 0) {
      delete u.statuses.doom;
      if (dm0.stacks > 0) { ev.push({ t: 'note', text: `La Condena de ${u.name} se cumple.` }); hurt(s, u, dm0.stacks, ev, 'condena', { pierce: true }); }
    }
    if (!alive(u) || s.over) continue;
    // Runas: los ecos pendientes de este héroe golpean al empezar su turno
    u.runeKillAp = false;
    if (u.runeEchoes?.length) {
      const prev = casting; casting = u.id;
      try { runEchoes(s, u, (id) => spellOf(u, id), (t) => dmgFlat(u, t), (a, b) => randInt(s, a, b), FX, ev); } finally { casting = prev; }
      if (!alive(u) || s.over) continue;
    }
    // Marca de la muerte: si quien la puso ya no está, se pierde (estalla al final del turno de su dueño, en endTurn)
    const dmk = u.statuses.deathmark;
    if (dmk && !s.units.some((x) => x.id === dmk.from && alive(x))) delete u.statuses.deathmark;
    // Semillas oscuras: cada turno de su dueña sin detonarlas crecen (+2, máx. +10)
    for (const sd of s.units) if (sd.seed !== undefined && sd.summoner === u.id && alive(sd)) sd.seed = Math.min(SEED_MAX, sd.seed + SEED_GROW);
    // Red de implosión: empezar el turno dentro de una conexión enemiga hace su daño
    netHit(s, u, ev);
    if (!alive(u) || s.over) continue;
    u.ap = upcomingAp(u);
    delete u.abyssDrain;
    delete u.abyssHaste;
    tick(u, 'abyssInfection');
    u.mp = Math.max(0, u.maxMp + u.mpMod - (u.statuses.slow?.stacks ?? 0));
    if (u.statuses.haste) { const n = u.statuses.haste.stacks; u.ap += 1; u.mp += n; ev.push({ t: 'drain', unit: u.id, ap: 1, mp: n }); }
    u.apMod = 0;
    u.mpMod = 0;
    relicTurnStart(u,ev,heal);
    u.gunKill = false;
    if (isBallistic(u)) ballisticsTurn(u,ev);
    if (isMetamorph(u)) mutationTurnStart(u, MCTX, ev);
    if (isEchoUnit(u)) {
      const previous = casting, school = castingSchool;
      casting = u.id;
      castingSchool = u.team === 'hero' ? schoolOf(u.kind) : null;
      try { echoTurnStart(s, u, ECTX, ev); } finally { casting = previous; castingSchool = school; }
      if (!alive(u) || s.over) continue;
    }
    // Inmovilizado: sin PM este turno
    if (u.statuses.rooted) { u.mp = 0; ev.push({ t: 'resist', unit: u.id, what: 'Inmovilizado' }); }
    zoneTurnStart(s, u, ev);
    encounterTurnStart(s, u, ENC, ev);
    if (!alive(u) || s.over) continue;
    tick(u, 'slow');
    tick(u, 'mark');
    tick(u, 'empower');
    tick(u, 'reach');
    tick(u, 'invis');
    tick(u, 'exposed');
    for (const k of ['charm', 'vuln', 'hobble', 'guarded', 'verdugo', 'frenzy', 'orbita', 'chained', 'rooted', 'anchor', 'silver', 'smoke', 'immune', 'kinetic', 'prism', 'chill', 'weak', 'corrupt', 'resonance', 'haste', 'ward'] as const) tick(u, k);
    // Mirada del verdugo: si su presa sigue marcada, el Bárbaro gana 1 PM para ir a por ella
    if (s.units.some((x) => alive(x) && x.statuses.verdugo?.from === u.id)) { u.mp++; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 1 }); }
    turnStartBlessings(s, u, ev);
    // Corte de Guadaña: se carga en cada turno propio en que no se usó el anterior
    if (u.spells.some((sp) => sp.id === 'k_guadana')) {
      if (u.scytheCharge === undefined) u.scytheCharge = 0;
      else if (!u.scytheUsed) u.scytheCharge = Math.min(3, u.scytheCharge + 1);
      u.scytheUsed = false;
    }
    if (u.catacomb?.petrified) { u.ap = 0; u.mp = 0; }
    if (u.statuses.stun || u.statuses.frozen) {
      clearCryptIntent(s, u, ev);
      tick(u, 'stun');
      tick(u, 'frozen');
      delete u.provokedBy;
      ev.push({ t: 'skip', unit: u.id, reason: 'stun' });
      continue;
    }
    return;
  }
}

function actor(s: CombatState, unitId: number): Unit | string {
  if (s.over) return 'El combate ha terminado';
  const u = current(s);
  if (!u || u.id !== unitId) return 'No es tu turno';
  return u;
}

export function move(s: CombatState, unitId: number, to: Pos, retreat = false): ActionResult {
  const u = actor(s, unitId);
  if (typeof u === 'string') return fail(u);
  const phasing = !!u.catacomb && u.kind === 'espectro';
  if (retreat && (!u.catacomb || u.kind !== 'murcielago')) return fail('Retirada no disponible');
  const reach = reachable(s, u.pos, retreat ? 2 : u.mp, phasing, hasTrait(u, 'ghost'));
  const cost = reach.cost.get(key(to));
  if (!cost || !isFree(s, to)) return fail('Casilla fuera de alcance');
  const path = pathTo(reach, u.pos, to);
  const ev: GameEvent[] = [];
  const from = { ...u.pos };
  const walked: Pos[] = [];
  if (u.soulSnare && s.round <= u.soulSnare.until) {
    const lost = Math.min(2,u.mp);
    delete u.soulSnare;
    u.mp -= lost;
    ev.push({t:'drain',unit:u.id,ap:0,mp:-lost});
  }
  for (const p of path) {
    if (!retreat && u.mp <= 0) break;
    if (!retreat) {
      const thorns = !u.forestThornStep && forestExit(s, u, u.pos, p);
      if (u.mp <= Number(thorns)) break;
      u.mp -= 1 + Number(thorns);
      if (thorns) {
        u.forestThornStep = true;
        ev.push({ t: 'drain', unit: u.id, ap: 0, mp: -1 });
      }
    }
    walked.push(p);
    relicWalk(u,1);
    // El espectro paga el paso intermedio, pero solo ocupa casillas válidas.
    if (phasing && !isFree(s, p)) continue;
    ashLeave(s, u, p, ev);
    u.pos = { ...p };
    stepBlessings(s, u, ev);
    // Arquitecto 2.0: Sello de inercia y Protectora
    if (s.marks?.some((m) => m.kind === 'node')) { circuitStep(s, u, p, CCTX, ev, walked.length - 1); if (!alive(u)) break; }
    // Tejedora 2.0: la esfera en órbita la acompaña
    if (s.marks?.some((m) => m.kind === 'orb')) astralStep(s, u, p);
    if (s.traps.includes(key(p))) {
      ev.push({ t: 'trap', unit: u.id });
      hurt(s, u, TRAP_DMG, ev, 'trap', { pierce: true });
      if (!alive(u)) break;
    }
    if (springSnare(s, u, ev)) { u.mp = 0; break; }
    if (stepOn(s, u, ev)) { u.mp = 0; break; }
    const exit = abyssExit(s, p);
    if (exit) { relocateAbyss(s, u, exit, ev); break; }
    // los héroes se quedan pegados en los charcos: pierden el resto de PM
    if (u.team === 'hero' && s.puddles.includes(key(p)) && !s.obstacles.includes(key(p))) {
      u.mp = 0;
      ev.push({ t: 'stuck', unit: u.id });
      break;
    }
  }
  if (phasing && !ev.some((e) => e.t === 'move' && e.unit === u.id)) while (walked.length && !same(walked.at(-1)!, u.pos)) walked.pop();
  ev.unshift({ t: 'move', unit: u.id, path: walked, walk: true, from });
  if (!alive(u) && !s.over) beginNext(s, ev);
  return { ok: true, events: ev };
}

/** Camino previsto y punto de parada por terreno. */
export function movePreview(s: CombatState, u: Unit, to: Pos): { path: Pos[]; stop: number; portal?: Pos } | null {
  const phasing = !!u.catacomb && u.kind === 'espectro';
  const reach = reachable(s, u.pos, u.mp, phasing, hasTrait(u, 'ghost'));
  if (!isFree(s, to) || !reach.cost.get(key(to))) return null;
  const path = pathTo(reach, u.pos, to);
  let mp = u.mp, pos = u.pos, stop = path.length, thornStep = u.forestThornStep;
  for (let i = 0; i < path.length; i++) {
    const next = path[i]!;
    const thorns = !thornStep && forestExit(s, u, pos, next);
    if (mp <= Number(thorns)) { stop = i; break; }
    thornStep ||= thorns;
    mp -= 1 + Number(thorns);
    if (!phasing || isFree(s, next)) {
      pos = next;
      if (s.catacombHazards?.some((h) => h.kind === 'pit' && same(h.pos, pos))) mp--;
      if (u.owner !== null && !u.forestRoot && (s.marks ?? []).some((m) => m.kind === 'forest-web' && m.team !== u.team && same(m.pos, pos))) mp = 0;
    }
    const portal = same(pos, next) && mp >= 0 ? abyssExit(s, next) : undefined;
    if (portal) return { path: path.slice(0, i + 1), stop: i + 1, portal };
    if (mp <= 0 && i < path.length - 1) { stop = i + 1; break; }
  }
  return { path, stop };
}

/** Desplazamiento de un ataque anunciado, sujeto a los efectos de entrada. */
export function forestAdvance(s: CombatState, u: Unit, path: Pos[], ev: GameEvent[]): boolean {
  const walked: Pos[] = [];
  ev.push({ t: 'move', unit: u.id, path: walked, walk: path.length > 1 });
  for (const p of path) {
    if (!isFree(s, p)) return false;
    u.pos = { ...p };
    walked.push(p);
    if (s.traps.includes(key(p))) {
      ev.push({ t: 'trap', unit: u.id });
      hurt(s, u, TRAP_DMG, ev, 'trap', { pierce: true });
      if (!alive(u) || s.over) return false;
    }
    if (springSnare(s, u, ev) || stepOn(s, u, ev) || !alive(u) || s.over) return false;
  }
  return true;
}

/** Efectos compartidos de entrada. Devuelve true si debe detenerse. */
function stepOn(s: CombatState, u: Unit, ev: GameEvent[]): boolean {
  intercept(s,u,TCTX,ev);
  if (!alive(u) || s.over) return true;
  let stop = false;
  ashStep(s, u, ev);
  if (alive(u) && !s.over) abyssStep(s, u, ev);
  if (!alive(u) || s.over) return true;
  // terreno: raíces venenosas y casillas en llamas
  const here = key(u.pos);
  // Desplazar a la calavera interrumpe la mecha antes de que alcance la zona anunciada.
  if (u.catacomb?.intent?.spell === 'e_detonacion') clearCryptIntent(s, u, ev);
  for (const h of s.catacombHazards ?? []) {
    if (!same(h.pos, u.pos) || !alive(u)) continue;
    if (h.kind === 'pool') {
      const hit = (s.catacombPoolHits ??= []);
      if (hit.includes(u.id)) continue;
      hit.push(u.id);
      hurt(s, u, 3, ev, 'residuo pútrido', { pierce: true, element: 'poison' });
    } else {
      s.catacombHazards = s.catacombHazards!.filter((x) => x !== h);
      ev.push({ t: 'snare', unit: u.id });
      hurt(s, u, 5, ev, 'fosa funeraria', { pierce: true });
      if (current(s) === u) u.mp = Math.max(0, u.mp - 1);
      else u.mpMod--;
      ev.push({ t: 'drain', unit: u.id, ap: 0, mp: -1 });
    }
  }
  if (!alive(u) || s.over) return true;
  for (const m of s.marks ?? []) {
    if (m.team === u.team || !same(m.pos, u.pos)) continue;
    if (m.kind !== 'forest-pool' && m.kind !== 'forest-brush') continue;
    const hits = (s.forestEntryHits ??= []);
    if (hits.includes(u.id)) continue;
    hits.push(u.id);
    const pool = m.kind === 'forest-pool';
    hurt(s, u, 3, ev, pool ? 'charco tóxico' : 'maleza del nido', { pierce: true });
    if (!alive(u) || s.over) return true;
    if (pool) addStatus(u, 'poison', 1, 1, ev);
  }
  const web = u.owner !== null && (s.marks ?? []).find((m) => m.kind === 'forest-web' && m.team !== u.team && same(m.pos, u.pos));
  if (web) {
    removeMark(s, web, ev);
    if (forestRoot(s, u, ev)) { ev.push({ t: 'snare', unit: u.id }); stop ||= current(s) === u; }
  }
  // Red de implosión: entrar en una casilla de una conexión enemiga hace su daño (cada casilla nueva)
  netHit(s, u, ev);
  if (alive(u) && (s.roots ?? []).includes(here)) addStatus(u, 'poison', 2, 1, ev);
  if (alive(u) && (s.fire?.[here] ?? 0) > 0) addStatus(u, 'burn', 2, 1, ev);
  // glifos del Arquitecto: el fulminante explota (y se gasta); la matriz quita PA y sigue ahí
  for (const g of (s.marks ?? []).filter((m) => m.kind === 'glyph' && m.team !== u.team && same(m.pos, u.pos) && (m.sub === 'fulminante' || m.sub === 'matriz'))) {
    if (!alive(u)) break;
    triggerGlyph(s, g, u, ev, true);
    if (g.sub === 'fulminante') stop = true;
  }
  const cage = (s.marks ?? []).find((m) => m.kind === 'cage' && m.team !== u.team && same(m.pos, u.pos));
  if (cage && alive(u)) {
    // La caja: tocar sus muros duele y deja sin PM
    const src = cage.owner === undefined ? undefined : getUnit(s, cage.owner);
    ev.push({ t: 'caged', unit: u.id });
    hurt(s, u, 14 + (src ? dmgFlat(src, u) : 0), ev, 'caja', { element: 'shadow' });
    u.mp = 0;
    stop = true;
  }
  return stop;
}

/** Para élites y jefes: cuántos de `n` puntos entran (dos tiradas por punto). */
function landed(s: CombatState, t: Unit, n: number): number {
  if (!t.rank) return n;
  let ok = 0;
  for (let i = 0; i < n; i++) if (rand(s) < RANK_ROLL && rand(s) < RANK_ROLL) ok++;
  return ok;
}

/** Si `u` pisa un cepo rival, salta: daño y se queda sin moverse. Devuelve true si saltó. */
function springSnare(s: CombatState, u: Unit, ev: GameEvent[]): boolean {
  const i = (s.snares ?? []).findIndex((t) => t.k === key(u.pos) && t.team !== u.team);
  if (i < 0 || !alive(u)) return false;
  const t = s.snares!.splice(i, 1)[0]!;
  const index = ev.length;
  const event: Extract<GameEvent, { t: 'snare' }> = { t: 'snare', unit: u.id };
  if (t.archer) event.archerAt = { ...u.pos };
  ev.push(event);
  hurt(s, u, t.dmg, ev, t.burn ? 'mina' : 'snare', { pierce: true, element: t.burn ? 'fire' : undefined });
  if (t.burn && alive(u)) addStatus(u, 'burn', t.burn, 1, ev);
  if (t.bleed && alive(u)) addStatus(u, 'bleed', t.bleed, 1, ev);
  if (event.archerAt) {
    const visual = ballisticVisual();
    captureRuneResults(visual, ev.slice(index), 1, event.archerAt, s);
    event.results = visual.results;
  }
  return true;
}

/** El hechizo tal como lo lanza `u`: con sus mejoras y su runa aplicadas. */
export function spellOf<T extends Pick<Unit, 'spells' | 'runes'> & Partial<Pick<Unit, 'runeSlots' | 'kind' | 'evolutions'>>>(u: T, id: string): SpellDef | undefined {
  const def = SPELLS[id];
  if (!def) return undefined;
  const slot = u.spells.find((x) => x.id === id);
  // Sistema Rúnico 2.0: runas por habilidad (resolución central en core/runes2.ts); si no, el sistema anterior
  if (u.runeSlots) return resolveSkill(tuned(def, slot), slot?.charges !== undefined || slot?.temp ? undefined : u.runeSlots[id], u.kind ?? '', u.evolutions ?? []);
  return applyRunes(tuned(def, slot), u.runes ?? []);
}

/**
 * Arquitecto 2.0: comprobaciones de los nodos. undefined = no es asunto de los circuitos (sigue la comprobación normal);
 * null = se puede; texto = el motivo.
 */
function circuitProblem(s: CombatState, u: Unit, def: SpellDef, at: Pos): string | null | undefined {
  const sp = def.special;
  if (!sp?.startsWith('a2')) return undefined;
  if (sp === 'a2node') return nodeAt(s, at) ? 'Ya hay un nodo en esa casilla' : undefined;
  const own = ownNodeAt(s, u, at);
  if (def.netMode) return own ? null : undefined;
  if (def.needNode) {
    if (!own) return 'Elige uno de tus nodos';
    if (sp === 'a2swap' && unitAt(s, at)) return 'Hay alguien sobre ese nodo';
    if (sp === 'a2prism' && own.sub === 'prism') return 'Ese nodo ya es un prisma';
    return null;
  }
  return undefined;
}

/** Motivo por el que `u` no puede lanzar el hechizo sobre `at`, o null si puede. */
export function castProblem(s: CombatState, u: Unit, base: SpellDef, at: Pos, opts: ShadowOpts & MutationOpts & TacticalOpts = {}): string | null {
  const slot = u.spells.find((x) => x.id === base.id);
  if (!slot) return 'No conoces ese hechizo';
  const def = spellOf(u, base.id) ?? tuned(SPELLS[base.id] ?? base, slot);
  if (slot.cd > 0) return 'Hechizo en enfriamiento';
  if (def.special === 'a2move') {
    const inscription = spellOf(u, 'a2_inscripcion');
    if (inscription?.grantAux !== def.id) return 'Necesitas Arquitectura viviente';
    if ((slot.uses ?? 0) >= (def.perTurn ?? 0)) return 'No te quedan reposicionamientos';
    if (!opts.anchor || !ownNodeAt(s, u, opts.anchor)) return 'Elige uno de tus nodos';
    const distance = dist(u.pos, at);
    const reach = inscription.range[1] + (inscription.range[1] > 1 ? u.statuses.reach?.stacks ?? 0 : 0);
    if (distance < inscription.range[0] || distance > reach) return 'Fuera de alcance';
    if (inscription.straight && u.pos.x !== at.x && u.pos.y !== at.y) return 'Solo en línea recta';
    if (inscription.los && distance > 1 && !hasLineOfSight(s, u.pos, at)) return 'Sin línea de visión';
    return isFree(s, at) && !nodeAt(s, at) ? null : 'Necesitas una casilla libre de unidades y nodos';
  }
  if (slot.charges !== undefined && slot.charges <= 0) return 'No te quedan';
  if (def.perTurn && (slot.uses ?? 0) >= def.perTurn) return def.perTurn === 1 ? 'Ya lo usaste este turno' : `Máximo ${def.perTurn} veces por turno`;
  if (u.ap < apCost(u, base.id, s)) return 'No tienes PA suficientes';
  if (def.furyCost && (u.fury ?? 0) < def.furyCost) return `Necesitas ${def.furyCost} de Furia`;
  if (def.needSphere && !marksOf(s, 'sphere', u.id).length) return 'Necesitas una esfera en el tablero';
  if (def.special === 'soulburst' && !(u.soulBank ?? 0)) return 'No tienes almas que gastar';
  if (def.special === 'reap' && !u.syncHit) return 'Tu Sombra y tú no habéis golpeado al mismo enemigo este turno';
  if (def.special === 'converge' && !marksOf(s, 'shadow', u.id).length) return 'No tienes Sombra';
  if (def.special === 'absorb' && !marksOf(s, 'soul').length) return 'No hay almas en el tablero';
  if (def.special === 'seed' && seedsOf(s, u).length >= SEED_CAP) return `Máximo ${SEED_CAP} semillas`;
  if (def.special === 'implode' && !seedsOf(s, u).length) return 'No tienes Semillas oscuras';
  // Implosión: se elige qué Semilla oscura detonar (cualquiera de las tuyas, sin alcance ni visión)
  if (def.special === 'implode') { const sd = unitAt(s, at); return sd && sd.seed !== undefined && sd.summoner === u.id && alive(sd) ? null : 'Elige una de tus Semillas oscuras'; }
  if (def.swapShadow) {
    const sh = marksOf(s, 'shadow', u.id).at(-1);
    if (!sh) return 'No tienes Sombra';
    return isFree(s, sh.pos) ? null : 'Hay alguien sobre tu Sombra';
  }
  if (def.lanternJump) {
    const l = lanternNear(s, u);
    if (!l) return 'Necesitas una linterna aliada a tu lado';
    const o = l.owner === undefined ? undefined : getUnit(s, l.owner);
    if (!o || !alive(o)) return 'Su dueño ha caído';
    return dashCell(s, u, o.pos) ? null : 'No hay hueco junto al Carcelero';
  }
  if (u.provokedBy !== undefined && def.target === 'enemy' && def.range[1] > 0) {
    const provoker = getUnit(s, u.provokedBy);
    if (provoker && alive(provoker) && provoker.team !== u.team && !same(provoker.pos, at)) return 'Provocado: solo puedes atacar a quien te provocó';
  }
  if (/^[krz]2_/.test(def.id)) return tacticalProblem(s,u,def,at,opts);
  if (def.special?.startsWith('b2')) {
    return mutationProblem(s, u, mutationSpell(u, def), at, opts) ?? null;
  }
  const ep = echoProblem(s, u, def, at, opts);
  if (ep !== undefined) return ep;
  const d = dist(u.pos, at);
  const extra = def.range[1] > 1 ? u.statuses.reach?.stacks ?? 0 : 0;
  if (d < def.range[0] || d > def.range[1] + extra) return 'Fuera de alcance';
  if (def.straight && d > 0 && at.x !== u.pos.x && at.y !== u.pos.y) return 'Solo en línea recta';
  if (def.los && d > 1 && !hasLineOfSight(s, u.pos, at)) return 'Sin línea de visión';
  // Arquitecto 2.0: nodos (colocar, activar la red o habilidades que solo van sobre un nodo propio)
  const cp = circuitProblem(s, u, def, at);
  if (cp !== undefined) return cp;
  // Tejedora 2.0: esferas
  const ap = astralProblem(s, u, def, at);
  if (ap !== undefined) return ap;
  // Pistolero 2.0: tambor
  const dp = drumProblem(s, u, def, at, DCTX);
  if (dp !== undefined) return dp;
  const t = unitAt(s, at);
  const around = def.range[1] === 0;
  if ((def.target === 'self' || around) && !same(at, u.pos)) return 'Solo sobre ti';
  if (around) return null;
  if (def.revive) {
    if (t) return 'La casilla está ocupada';
    const dead = s.units.find((x) => !alive(x) && !x.cryptConsumed && same(x.pos, at) && x.team === u.team && x.summoner === undefined);
    return dead ? null : 'Necesitas un aliado caído';
  }
  if (def.atSphere) return marksAt(s, 'sphere', at).some((m) => m.owner === u.id) ? null : 'Apunta a una de tus esferas';
  if (def.special === 'grapple') return grappleTarget(s, at) && !same(at, u.pos) ? null : 'Apunta a un muro, un brasero o un enemigo';
  if (def.target === 'ground') return s.obstacles.includes(key(at)) ? 'Hay un obstáculo' : at.x < 0 || at.y < 0 || at.x >= s.w || at.y >= s.h ? 'Fuera del tablero' : null;
  if (t && t.team !== u.team && t.statuses.invis) return 'No puedes ver al objetivo';
  if (def.target === 'cell') {
    if (!isFree(s, at)) return 'Necesitas una casilla libre';
    if (def.summon && s.units.some((x) => alive(x) && x.summoner === u.id)) return 'Ya tienes un compañero invocado';
    return null;
  }
  if (def.target === 'enemy' && (!t || t.team === u.team) && !(def.dmg && (s.braziers ?? []).includes(key(at)))) return 'Necesitas un enemigo como objetivo';
  if (def.target === 'ally' && (!t || t.team !== u.team)) return 'Necesitas un aliado como objetivo';
  if (def.hookOnly && t?.id !== u.hooked) return 'Solo sobre el enemigo enganchado';
  if (def.behind && t && !behindCell(s, u, t)) return 'No hay hueco a su espalda';
  if (def.special === 'chainlink' && t && !chainPartner(s, u, t)) return 'Necesitas otro enemigo a 3 casillas del objetivo';
  if (def.dash && !dashCell(s, u, at)) return 'No hay hueco junto al objetivo';
  return null;
}

/** PA que le cuesta ahora a `u` lanzar el hechizo (0 si lo tiene gratis tras rematar; con descuento de Danza de las nueve colas). */
export function apCost(u: Unit, id: string, s?: CombatState): number {
  const cost = fullCost(u, id, s);
  return pactLife(u, id, cost) ? cost - 1 : cost;
}
/**
 * Runa Sacrificio: vida que cobra este lanzamiento a cambio de 1 PA (0 = no actúa). Solo en el primer uso de la habilidad
 * en el turno, nunca por debajo de 1 PA y solo si el héroe puede pagarla sin morir (`cost` es el coste sin la runa).
 */
function pactLife(u: Unit, id: string, cost: number): number {
  if (cost <= 1 || u.spells.find((x) => x.id === id)?.uses) return 0;
  const life = spellOf(u, id)?.lifePact ?? 0;
  return u.hp > life ? life : 0;
}
function fullCost(u: Unit, id: string, s?: CombatState): number {
  const slot = u.spells.find((x) => x.id === id);
  if (slot?.free) return 0;
  // los consumibles (objetos con cargas) no gastan PA
  if (slot?.charges !== undefined) return 0;
  if(hasRelic(u,'L20')&&!u.relicBattle?.turnSpells&&SPELLS[id]?.route!=='aux')return 0;
  const d = spellOf(u, id);
  const base = d?.ap ?? 99;
  // Sinfonía mística: el próximo hechizo de 3 PA o más cuesta 1 menos
  const sym = u.symphony && base >= 3 ? 1 : 0;
  // Dominio esférico: hechizos de esferas a 2 casillas o menos de una esfera tuya
  const dom = s && d && hasTrait(u, 'dominio') && isSphereSpell(d) && orbsOf(s, u).some((p) => dist(p, u.pos) <= 2) ? 1 : 0;
  // Marca de la muerte: 1 PA menos si ya tienes una Sombra en el tablero
  const shade = s && d?.special === 'deathmark' && marksOf(s, 'shadow', u.id).length ? 1 : 0;
  // Primera Runa: el primer hechizo del turno cuesta 1 PA menos
  const first = hasTrait(u, 'primera') && !u.firstCast ? 1 : 0;
  const cost = Math.max(0, base - Math.max(u.discount ?? 0, sym) - dom - first - shade);
  // Pacto de la Magia Desatada: 1 PA menos (mínimo 1)
  return hasTrait(u, 'desatada') && cost > 1 ? cost - 1 : cost;
}

/** Hechizos que crean, mueven, consumen o usan esferas. */
const isSphereSpell = (d: SpellDef): boolean => !!(d.sphere || d.consume || d.detonate || d.needSphere || d.atSphere || d.sphereHit || d.sphereShield) || ['throwsphere', 'gravity', 'orbit', 'transfuse', 'singularity', 'seed', 'implode'].includes(d.special ?? '');

/** Casilla a la espalda de `t` vista desde `u` (libre), o null. */
function behindCell(s: CombatState, u: Unit, t: Unit): Pos | null {
  const [dx, dy] = dirOf(u.pos, t.pos);
  const p = { x: t.pos.x + dx, y: t.pos.y + dy };
  return isFree(s, p) ? p : null;
}

/** Otro enemigo a 2 casillas o menos de `t` (el más cercano), para Cadenas vinculantes. */
function chainPartner(s: CombatState, u: Unit, t: Unit): Unit | undefined {
  return s.units.filter((x) => x !== t && alive(x) && x.team === t.team && x.team !== u.team && x.ai !== 'pillar' && dist(x.pos, t.pos) <= 3).sort((a, b) => dist(a.pos, t.pos) - dist(b.pos, t.pos))[0];
}

/** Un paso de `t` hacia `to` (si la casilla está libre). */
export function stepToward(s: CombatState, t: Unit, to: Pos, ev: GameEvent[]): void {
  if (!alive(t) || dist(t.pos, to) === 0) return;
  const [dx, dy] = dirOf(t.pos, to);
  const p = { x: t.pos.x + dx, y: t.pos.y + dy };
  if (!isFree(s, p)) return;
  ashLeave(s, t, p, ev);
  t.pos = p;
  ev.push({ t: 'push', unit: t.id, to: { ...p } });
  springSnare(s, t, ev);
  stepOn(s, t, ev);
}

export function relocateAbyss(s: CombatState, u: Unit, to: Pos, ev: GameEvent[]): void {
  u.pos = { ...to };
  ev.push({ t: 'move', unit: u.id, path: [{ ...to }] });
  if (s.traps.includes(key(to))) { ev.push({ t: 'trap', unit: u.id }); hurt(s, u, TRAP_DMG, ev, 'trap', { pierce: true }); }
  if (!alive(u) || s.over) return;
  if (s.marks?.some((m) => m.kind === 'node')) circuitStep(s, u, to, CCTX, ev);
  if (!alive(u) || s.over) return;
  if (s.marks?.some((m) => m.kind === 'orb')) astralStep(s, u, to);
  stepBlessings(s, u, ev);
  if (!springSnare(s, u, ev)) stepOn(s, u, ev);
}

/** Linterna de tu bando pegada a ti (también en diagonal). */
function lanternNear(s: CombatState, u: Unit) {
  return marksOf(s, 'lantern').find((m) => m.team === u.team && Math.max(Math.abs(m.pos.x - u.pos.x), Math.abs(m.pos.y - u.pos.y)) <= 1);
}

function dashCell(s: CombatState, u: Unit, target: Pos): Pos | null {
  let best: Pos | null = null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const p = { x: target.x + dx, y: target.y + dy };
    if (!same(p, u.pos) && !isFree(s, p)) continue;
    if (!best || dist(p, u.pos) < dist(best, u.pos)) best = p;
  }
  return best;
}

function push(s: CombatState, from: Pos, u: Unit, cells: number, ev: GameEvent[]): boolean {
  const dx = Math.abs(u.pos.x - from.x) >= Math.abs(u.pos.y - from.y) ? Math.sign(u.pos.x - from.x) : 0;
  const dy = dx === 0 ? Math.sign(u.pos.y - from.y) : 0;
  return pushDir(s, u, dx, dy, cells, ev);
}

/** Empuja `u` en una dirección fija; si choca, recibe daño y se detiene. Devuelve true si chocó. */
function pushDir(s: CombatState, u: Unit, dx: number, dy: number, cells: number, ev: GameEvent[]): boolean {
  for (let i = 0; i < cells && alive(u); i++) {
    const n = { x: u.pos.x + dx, y: u.pos.y + dy };
    if ((s.abyss ?? []).includes(key(n)) && !unitAt(s, n)) { fallInto(s, u, n, ev); return false; }
    if (!isFree(s, n)) {
      hurt(s, u, PUSH_CRASH_DMG, ev, 'push', { pierce: true });
      return true;
    }
    ashLeave(s, u, n, ev);
    u.pos = n;
    ev.push({ t: 'push', unit: u.id, to: { ...n } });
    springSnare(s, u, ev);
    if (stepOn(s, u, ev)) return false;
    if (s.traps.includes(key(n))) {
      ev.push({ t: 'trap', unit: u.id });
      hurt(s, u, TRAP_DMG, ev, 'trap', { pierce: true });
    }
  }
  return false;
}

export function cast(s: CombatState, unitId: number, spellId: string, at: Pos, opts: CastOpts & ShadowOpts & MutationOpts & TacticalOpts = {}): ActionResult {
  casting = unitId;
  castOpts = opts;
  // el tipo de daño lo marca la clase: las mágicas escalan con daño mágico y las físicas con daño físico
  const caster = getUnit(s, unitId);
  relicCasting=caster?{s,caster,at,primary:s.units.find(t=>alive(t)&&t.team!==caster.team&&same(t.pos,at))?.id,isSpell:caster.spells.find(sp=>sp.id===spellId)?.charges===undefined&&SPELLS[spellId]?.route!=='aux',spell:spellId}:undefined;
  castingSchool = caster && caster.team === 'hero' ? schoolOf(caster.kind) : null;
  try {
    const result = castInner(s, unitId, spellId, at);
    if(result.ok&&caster&&result.events.some(e=>(e.t==='move'||e.t==='blink'||e.t==='push')&&e.unit===caster.id))relicMoved(caster);
    const repetition=relicCasting?.repeat;
    if(result.ok&&repetition?.resolved&&!s.over){
      const target=getUnit(s,repetition.target);
      if(target&&alive(target))hurt(s,target,repetition.raw,result.events,'reliquia_espejo',{secondary:true,pierce:repetition.pierce,armorFlat:repetition.armorFlat,armorPen:repetition.armorPen});
    }
    const launch = result.ok ? result.events[0] : undefined;
    if (result.ok && launch?.t === 'cast' && launch.runeVisual?.drum
      && launch.spell !== 'p2_paso' && launch.spell !== 'p2_fantasma') {
      captureRuneResults(launch.runeVisual, result.events, 1, launch.at, s);
      for (const [index, event] of result.events.entries()) if (event.t === 'push' && event.unit === launch.unit && launch.from) {
        launch.runeVisual.results.push({ index, at: event.to, from: launch.from });
      }
    }
    if (result.ok && launch?.t === 'cast' && launch.runeVisual?.astral) captureAstralVisual(s, launch, result.events);
    if (result.ok && launch?.t === 'cast' && launch.runeVisual?.ballistic && !launch.spell.startsWith('r2_')) {
      captureRuneResults(launch.runeVisual, result.events, 1, launch.at, s);
    }
    if (result.ok && launch?.t === 'cast' && launch.runeVisual?.fox && launch.spell !== 'z2_transmutacion' && launch.spell !== 'z2_eclipse') {
      captureRuneResults(launch.runeVisual, result.events, 1, launch.at, s);
      for (const [index, event] of result.events.entries()) if (event.t === 'blink' && event.unit === launch.unit && launch.from) {
        launch.runeVisual.results.push({ index, at: event.to, from: launch.from });
        break;
      }
    }
    return result;
  } finally { casting = null; castingSchool = null; castOpts = {}; relicCasting=undefined; }
}

function castInner(s: CombatState, unitId: number, spellId: string, at: Pos): ActionResult {
  const u = actor(s, unitId);
  if (typeof u === 'string') return fail(u);
  const base = SPELLS[spellId];
  if (!base) return fail('Hechizo desconocido');
  const problem = castProblem(s, u, base, at, castOpts);
  if (problem) return fail(problem);
  // Pistolero 2.0: con el tambor vacío, Disparo arcano es un disparo básico
  const def = mutationSpell(u, drumDef(u, spellOf(u, spellId)!));

  const launch: Extract<GameEvent, { t: 'cast' }> = { t: 'cast', unit: u.id, spell: def.id, at: { ...at }, from: { ...u.pos }, element: def.element };
  if (def.id.startsWith('z2_') || (u.kind === 'zorro' && def.id === 'z_impulso')) launch.runeVisual = foxVisual();
  if (u.kind === 'arquero' && ['flecha', 'certero', 'marca_caza', 'perforante', 'rapido', 'andanada', 'flecha_hielo', 'salto_atras'].includes(def.id)) {
    launch.runeVisual = ballisticVisual(def.id === 'andanada' ? [] : [{
      points: [{ ...u.pos }, ...lineCells(u.pos, at)], deflections: [], hits: [],
    }]);
    if (def.id === 'andanada') launch.runeVisual.ballistic!.rain = true;
  }
  if (def.special?.startsWith('a2')) {
    launch.runeVisual = { mode: 'direct', cells: [{ ...at }], links: [], results: [],
      penetration: def.id === 'a2_lanza' && !!def.armorIgnore };
  }
  if (def.special?.startsWith('o2')) launch.runeVisual = { mode: 'direct', cells: [{ ...at }], links: [], results: [], astral: true };
  const classicGun = u.kind === 'pistolero' && (def.id === 'g_recarga' || CLASSIC_GUN_SHOTS.some((id) => id === def.id));
  if (def.special?.startsWith('p2') || classicGun) {
    launch.runeVisual = { mode: 'direct', cells: [{ ...at }], links: [], results: [], drum: classicGun && def.element === 'fire' ? { bullet: 'fire' } : {},
      penetration: !!def.armorIgnore || !!def.catalyst };
  }
  const ev: GameEvent[] = [launch];
  // runas: quién estaba vivo antes del lanzamiento (para los efectos de remate)
  const foesBefore = def.runeFx?.length ? s.units.filter((x) => alive(x) && x.team !== u.team) : [];
  const slotUsed = u.spells.find((x) => x.id === def.id)!;
  if (def.special === 'a2move') {
    if (castOpts.relocation !== relocationStamp(s, u)) return fail('La carga de reposicionamiento ya no está disponible');
    slotUsed.uses = (slotUsed.uses ?? 0) + 1;
    moveNodeTo(ownNodeAt(s, u, castOpts.anchor!)!, at, ev);
    const moved = ev.at(-1);
    if (moved?.t === 'markMove') launch.runeVisual!.results.push({ index: ev.length - 1, at: moved.to, from: moved.from, node: moved.node });
    return { ok: true, events: ev };
  }
  if (def.id === 'z2_nueve_caminos') {
    slotUsed.uses = (slotUsed.uses ?? 0) + 1;
    castTactical(s, u, def, at, castOpts, TCTX, ev);
    if (!alive(u) && !s.over) beginNext(s, ev);
    return { ok: true, events: ev };
  }
  abyssCast(s, u, base, at, ev);
  const charges = def.id === 'e_a_rayo' ? u.abisal?.charges ?? 0 : 0;
  if (charges && u.abisal) delete u.abisal.charges;
  const cost = apCost(u, def.id, s), pact = pactLife(u, def.id, fullCost(u, def.id, s));
  relicCast(u,slotUsed.charges===undefined&&def.route!=='aux',ev);
  if (!slotUsed.free && (u.discount ?? 0) > 0) u.discount = 0;
  if (slotUsed.charges === undefined) u.firstCast = true;
  if (!slotUsed.free && u.symphony && def.ap >= 3 && slotUsed.charges === undefined) u.symphony = false;
  u.ap -= cost;
  delete slotUsed.free;
  // Sacrificio: la vida se paga aquí, antes de resolver nada, para que la cobren los ocho héroes por igual
  if (pact) {
    const before = u.hp;
    u.hp -= pact;
    ev.push({ t: 'damage', unit: u.id, amount: pact, absorbed: 0, crit: false, source: 'sacrificio voluntario' });
    relicThreshold(u, before, ev);
  }
  // Danza de las nueve colas: tras Impulso espiritual, el siguiente hechizo cuesta 1 PA menos
  if (def.id === 'z_impulso' && hasTrait(u, 'danza')) u.discount = 1;
  slotUsed.uses = (slotUsed.uses ?? 0) + 1;
  slotUsed.cd = def.cd > 0 ? def.cd + 1 : 0;
  // Recarga táctica: la Recarga acrobática no tiene espera
  if (def.special === 'reload' && hasTrait(u, 'recargatac')) slotUsed.cd = 0;
  if (slotUsed.charges !== undefined) slotUsed.charges--;
  const defender = def.target === 'enemy' && def.range[1] > 0 && def.dmg && !def.area && !def.cone
    && !def.line && !def.bounce && !def.firstHit && !def.behind && !def.dash ? unitAt(s, at) : undefined;
  if (defender && defender.team !== u.team) {
    const decoy = echoesOf(defender).find((e) => e.decoy && dist(u.pos, e.pos) >= def.range[0]
      && dist(u.pos, e.pos) <= def.range[1] && (!def.straight || u.pos.x === e.pos.x || u.pos.y === e.pos.y)
      && (!def.los || hasLineOfSight(s, u.pos, e.pos)));
    if (decoy) {
      delete decoy.decoy;
      ev[0] = { t: 'cast', unit: u.id, spell: def.id, at: { ...decoy.pos }, element: def.element };
      delete u.statuses.invis;
      ev.push({ t: 'note', text: 'El señuelo intercepta el ataque.' });
      return { ok: true, events: ev };
    }
  }
  if (/^[krz]2_/.test(def.id)) {
    if (def.dmg) delete u.statuses.invis;
    if (def.id.startsWith('k2_')) launch.runeVisual = { mode: 'direct', cells: [], links: [], results: [], prison: true };
    const settled = classStrike(s,u,def,at,u.pos,ev,()=>castTactical(s,u,def,at,castOpts,TCTX,ev));
    if (launch.runeVisual?.ballistic && ev.length > settled) captureRuneResults(launch.runeVisual, ev, settled, at, s);
    if (launch.runeVisual?.prison) capturePrisonVisual(s, launch, ev);
    if (!alive(u) && !s.over) beginNext(s,ev);
    return {ok:true,events:ev};
  }
  if (def.special?.startsWith('b2')) {
    if (def.dmg || def.special === 'b2leap') delete u.statuses.invis;
    launch.runeVisual = { mode: 'direct', cells: [], links: [], results: [], mutation: { claws: mutationLevel(u, 'brazos') > 0 } };
    classStrike(s, u, def, at, u.pos, ev, () => castMutation(s, u, def, at, castOpts, cost, MCTX, ev));
    captureMutationVisual(s, launch, ev, castOpts.region);
    if (!alive(u) && !s.over) beginNext(s, ev);
    return { ok: true, events: ev };
  }
  // atacar rompe la invisibilidad (Ejecución silenciosa: el crítico se decide con la invisibilidad de antes)
  const wasInvis = !!u.statuses.invis;
  if (def.dmg && u.statuses.invis) delete u.statuses.invis;
  if (def.dmg && u.fury !== undefined) u.furyHot = true;
  // Robo de esencia: con 3 cargas (2 con Esencia desbordante), la siguiente habilidad de daño te cura el 15% y reinicia el contador
  const dealsDmg = !!def.dmg || !!def.followUp || def.special === 'fatuo';
  let essenceSpent = false;
  if (u.essence !== undefined && dealsDmg && u.essence >= essenceNeed(u)) {
    essenceHeal(u, ev);
    u.essence = 0;
    essenceSpent = true;
  }
  if (def.furyCost) addFury(u, -def.furyCost, ev);
  if (def.special?.startsWith('s2')) {
    launch.runeVisual = shadowVisual();
    classStrike(s, u, def, at, u.pos, ev, () => castEcho(s, u, def, at, castOpts, ECTX, ev));
    captureShadowVisual(s, launch, ev, 0, !!def.echoDouble);
    return { ok: true, events: ev };
  }
  // golpe a un brasero (sin enemigo en la casilla): solo lo rompe
  if (def.target === 'enemy' && !unitAt(s, at) && (s.braziers ?? []).includes(key(at))) {
    breakBrazier(s, at, dirOf(u.pos, at), ev);
    return { ok: true, events: ev };
  }
  // Vínculo etéreo y Paso sombrío: apareces a su espalda
  if (def.behind) {
    const t0 = unitAt(s, at)!;
    const cell = behindCell(s, u, t0)!;
    u.pos = cell;
    ev.push({ t: 'blink', unit: u.id, to: { ...cell } });
    abyssStep(s, u, ev);
    if (!alive(u) || s.over) { if (!s.over) beginNext(s, ev); return { ok: true, events: ev }; }
    u.behindNow = true;
    // Cuchillas gemelas: el siguiente ataque cuerpo a cuerpo de este turno hace sangrar
    if (hasTrait(u, 'gemelas')) u.twinBlades = true;
  }
  // Paso de medianoche: volverte invisible te cura el 5%
  if (hasTrait(u, 'medianoche') && def.buff?.kind === 'invis') heal(u, u.maxHp * 0.05, ev);
  if (def.dash) {
    const cell = dashCell(s, u, at)!;
    if (!same(cell, u.pos)) {
      relicWalk(u,dist(u.pos,cell));
      u.pos = cell;
      ev.push({ t: 'move', unit: u.id, path: [{ ...cell }] });
      abyssStep(s, u, ev);
      if (!alive(u) || s.over) { if (!s.over) beginNext(s, ev); return { ok: true, events: ev }; }
    }
  }
  const hpBeforeCost=u.hp;
  if (def.selfDmg) u.hp = Math.max(1, u.hp - def.selfDmg);
  if (def.selfDmgPct) { const lost = Math.min(u.hp - 1, Math.round(u.hp * def.selfDmgPct)); u.hp -= lost; ev.push({ t: 'damage', unit: u.id, amount: lost, absorbed: 0, crit: false, source: def.id }); }
  if(u.hp<hpBeforeCost)relicThreshold(u,hpBeforeCost,ev);
  if (def.buff) addStatus(u, def.buff.kind, def.buff.turns, def.buff.stacks ?? 1, ev);
  if (def.selfBuff2) addStatus(u, def.selfBuff2.kind, def.selfBuff2.turns, def.selfBuff2.stacks ?? 1, ev);
  if (def.selfMp) { u.mp += def.selfMp; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: def.selfMp }); }
  if (def.hookOnly) { delete u.hooked; u.spells = u.spells.filter((sp) => sp.id !== def.id); }
  if (def.soulShield) { const sh = relicSpellShield(u,u,Math.min(SOUL_SHIELD_CAP, def.soulShield * (u.souls ?? 0))); if (sh > 0) { u.shield += sh; ev.push({ t: 'shield', unit: u.id, amount: sh }); } }
  // Arquitecto 2.0: circuitos (la modalidad directa de Lanza y Bastión sigue el camino normal)
  if (def.special?.startsWith('a2')) {
    const r = castCircuit(s, u, def, at, CCTX, ev);
    if (r.handled) {
      // las runas de la habilidad también actúan en las activaciones (sin volver a activar la red)
      const foes = r.targets.filter((t) => t.team !== u.team);
      for (const t of foes) {
        const index = ev.length;
        onRuneHit(s, u, t, def, r.got.get(t.id) ?? 0, FX, ev, r.shieldBefore.get(t.id) ?? 0);
        if (launch.runeVisual && ev.length > index) captureRuneResults(launch.runeVisual, ev, index, { ...t.pos }, s, def.netEcho ? true : undefined);
      }
      if (def.runeFx?.length && !s.over) {
        const index = ev.length;
        const { reset } = afterRuneCast(s, u, def, at, undefined, foes, 0, r.killed, FX, ev);
        if (launch.runeVisual && ev.length > index) captureRuneResults(launch.runeVisual, ev, index, { ...(foes[0]?.pos ?? at) }, s);
        if (reset && !slotUsed.free && alive(u)) { slotUsed.uses = 0; slotUsed.free = true; slotUsed.cd = 0; ev.push({ t: 'reset', unit: u.id, spell: def.id }); }
      }
      return { ok: true, events: ev };
    }
  }
  // Tejedora 2.0: esferas (Pulso astral sigue el camino normal y genera su esfera al final)
  if (def.special?.startsWith('o2')) {
    const r = castAstral(s, u, def, at, ACTX, ev);
    if (r.handled) {
      for (const t of r.targets) onRuneHit(s, u, t, def, 0, FX, ev, 0);
      if (def.runeFx?.length && !s.over) {
        const { reset } = afterRuneCast(s, u, def, at, undefined, r.targets, 0, r.killed, FX, ev);
        if (reset && !slotUsed.free && alive(u)) { slotUsed.uses = 0; slotUsed.free = true; slotUsed.cd = 0; ev.push({ t: 'reset', unit: u.id, spell: def.id }); }
      }
      return { ok: true, events: ev };
    }
  }
  // Pistolero 2.0: tambor (Disparo arcano y de ruptura siguen el camino normal y consumen su bala al final)
  // Disparo de ruptura parte el escudo antes del impacto: la runa Ruptura debe saber cuánto había
  const brokenShield = def.special === 'p2break' ? unitAt(s, at)?.shield ?? 0 : 0;
  if (def.special?.startsWith('p2')) {
    const r = castDrum(s, u, def, at, castOpts, DCTX, ev);
    if (r.handled) {
      for (const t of r.targets) onRuneHit(s, u, t, def, 0, FX, ev, 0);
      if (def.runeFx?.length && !s.over) {
        const { reset } = afterRuneCast(s, u, def, at, undefined, r.targets, 0, r.killed, FX, ev);
        if (reset && !slotUsed.free && alive(u)) { slotUsed.uses = 0; slotUsed.free = true; slotUsed.cd = 0; ev.push({ t: 'reset', unit: u.id, spell: def.id }); }
      }
      return { ok: true, events: ev };
    }
  }
  if (def.special && SELF_SPECIALS[def.special]) { SELF_SPECIALS[def.special]!(s, u, def, at, ev); return { ok: true, events: ev }; }
  if (def.swapShadow) {
    // intercambio con la Sombra: Sombra persistente da +2 PM
    launch.runeVisual = shadowVisual();
    const sh = marksOf(s, 'shadow', u.id).at(-1)!;
    if (hasTrait(u, 'persistente')) { u.mp += 2; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 2 }); }
    const from = { ...u.pos };
    u.pos = { ...sh.pos };
    sh.pos = from;
    ev.push({ t: 'blink', unit: u.id, to: { ...u.pos } }, { t: 'markMove', kind: 'shadow', from: { ...u.pos }, to: { ...from }, node: sh.id });
    springSnare(s, u, ev);
    abyssStep(s, u, ev);
    captureShadowVisual(s, launch, ev, 0, false);
    if (!alive(u) && !s.over) beginNext(s, ev);
    return { ok: true, events: ev };
  }
  if (def.lanternJump) {
    const o = getUnit(s, lanternNear(s, u)!.owner!)!;
    const cell = dashCell(s, u, o.pos)!;
    u.pos = { ...cell };
    ev.push({ t: 'blink', unit: u.id, to: { ...cell } });
    u.spells = u.spells.filter((sp) => sp.id !== def.id);
    abyssStep(s, u, ev);
    if (!alive(u) || s.over) { if (!s.over) beginNext(s, ev); return { ok: true, events: ev }; }
    // Faro de las sombras: quien toma la linterna se cura
    if (hasTrait(o, 'faro')) heal(u, 10, ev);
    return { ok: true, events: ev };
  }
  if (def.revive) {
    const dead = s.units.find((x) => !alive(x) && !x.cryptConsumed && same(x.pos, at) && x.team === u.team && x.summoner === undefined)!;
    dead.hp = Math.max(1, Math.round(dead.maxHp * def.revive));
    dead.statuses = {};
    dead.shield = 0;
    dead.used = true;
    ev.push({ t: 'revive', unit: dead.id });
    return { ok: true, events: ev };
  }

  if (def.target === 'cell') {
    if (def.teleport) {
      u.pos = { ...at }; ev.push({ t: 'blink', unit: u.id, to: { ...at } });
      intercept(s,u,TCTX,ev);
      if (alive(u) && !s.over) abyssStep(s, u, ev);
      if (!alive(u) || s.over) { if (!s.over) beginNext(s,ev); return {ok:true,events:ev}; }
    }
    if (def.followUp) {
      // tras aterrizar, el proyectil busca al enemigo visible más cercano
      const fu = def.followUp;
      const foe = s.units.filter((t) => alive(t) && t.team !== u.team && !t.statuses.invis && dist(t.pos, u.pos) <= fu.radius).sort((a, b) => dist(a.pos, u.pos) - dist(b.pos, u.pos))[0];
      if (foe) {
        const raw = randInt(s, fu.dmg[0], fu.dmg[1]) + dmgFlat(u, foe);
        if (launch.runeVisual?.fox) launch.runeVisual.fox.push({ kind: 'flight', from: { ...u.pos }, at: { ...foe.pos } });
        hurt(s, foe, raw, ev, def.id, { element: fu.element });
        if (u.essence !== undefined && !essenceSpent) gainEssence(u, 1, ev);
        // remate: se puede volver a usar gratis este turno
        if (def.resetOnKill && !alive(foe) && !s.over) { slotUsed.uses = 0; slotUsed.free = true; ev.push({ t: 'reset', unit: u.id, spell: def.id }); }
      }
    }
    if (def.shadow) placeShadow(s, u, at, def.shadow.turns, ev);
    if (def.special === 'charge') charge(s, u, def, at, ev);
    if (def.special === 'seed') plantSeed(s, u, at, ev);
    if (def.lantern) {
      const ln = def.lantern;
      addMark(s, { kind: 'lantern', pos: at, team: u.team, turns: ln.turns, owner: u.id, max: 1 }, ev);
      const mend = hasTrait(u, 'mender') ? MENDER_MULT : 1;
      for (const a of s.units.filter((x) => alive(x) && x.team === u.team && Math.max(Math.abs(x.pos.x - at.x), Math.abs(x.pos.y - at.y)) <= 1)) {
        const sh = Math.round(ln.shield * mend);
        a.shield += sh;
        ev.push({ t: 'shield', unit: a.id, amount: sh });
        if (ln.heal) heal(a, ln.heal * mend, ev);
      }
      // los aliados (no invocaciones) ganan la acción Tomar la linterna mientras siga en el suelo
      for (const a of s.units.filter((x) => alive(x) && x.team === u.team && x !== u && x.summoner === undefined && x.ai !== 'pillar')) {
        if (!a.spells.some((sp) => sp.id === 'k_farol')) a.spells.push({ id: 'k_farol', cd: 0, temp: true });
      }
    }
    // H5 · Cepos afilados: +6 de daño y sangrado
    if (def.snare) (s.snares ??= []).push({ k: key(at), team: u.team, dmg: Math.round(def.snare.dmg * (1 + u.power / 100)) + (hasTrait(u, 'cepos') ? 6 : 0), ...(def.snare.burn ? { burn: def.snare.burn } : {}), ...(hasTrait(u, 'cepos') ? { bleed: 2 } : {}), ...(def.id === 'cepo' || def.id === 'a_campo' ? { archer: true } : {}) });
    if (def.summon) {
      const m = def.summon, hp = Math.round(u.maxHp * m.hpPct);
      const pet = summon(s, { team: u.team, kind: m.kind, name: m.name, owner: null, pos: at, hp, maxHp: hp, shield: 0, armor: m.armor, power: u.power, crit: 5,
        ap: m.ap, maxAp: m.ap, mp: m.mp, maxMp: m.mp, initiative: m.initiative, apMod: 0, mpMod: 0, resist: {}, statusBonus: 0, statuses: {}, spells: [{ id: m.spell, cd: 0 }], ai: 'melee', summoner: u.id }, at, ev);
      if (pet) {
        pet.summoner = u.id;
        // H5 · Vínculo del cetrero: el compañero es más duro y pega más
        if (hasTrait(u, 'cetrero')) { pet.maxHp = pet.hp = Math.round(pet.maxHp * 1.5); pet.power += 2; }
      }
    }
    return { ok: true, events: ev };
  }
  const wantTeam = def.target === 'enemy' || def.target === 'ground' ? (u.team === 'hero' ? 'enemy' : 'hero') : u.team;
  // gancho: se lleva al primer enemigo que encuentre la cadena
  const main = def.cone ? undefined : def.hook || def.firstHit || def.pull ? firstFoeTo(s, u, at) : unitAt(s, at);
  // Fuerza de voluntad: la esfera más antigua vuela a la casilla
  if (def.special === 'throwsphere') {
    const m = marksOf(s, 'sphere', u.id)[0]!;
    const from = { ...m.pos };
    m.pos = { ...at };
    ev.push({ t: 'markMove', kind: 'sphere', from, to: { ...at } });
  }
  // Gravedad inversa: atrae hacia la esfera a los enemigos a 2 casillas (antes de dañarlos)
  if (def.special === 'gravity') for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && dist(x.pos, at) <= 2 && dist(x.pos, at) > 0).sort((a, b) => dist(a.pos, at) - dist(b.pos, at))) stepToward(s, t, at, ev);
  // Singularidad perfecta: atrae hacia el centro a los enemigos a 2 casillas antes del daño
  if (def.special === 'singularity' && hasTrait(u, 'singperfecta')) for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && x.ai !== 'pillar' && dist(x.pos, at) <= 2 && dist(x.pos, at) > 0).sort((a, b) => dist(a.pos, at) - dist(b.pos, at))) stepToward(s, t, at, ev);
  // Singularidad: cuadrado de 2×2
  const square2 = def.special === 'singularity' ? [at, { x: at.x + 1, y: at.y }, { x: at.x, y: at.y + 1 }, { x: at.x + 1, y: at.y + 1 }] : [];
  const lane = def.line ? lineCells(u.pos, at) : def.cone ? coneCells(u.pos, at, def.cone) : [];
  const inArea = (p: Pos): boolean => def.id === 'e_a_impacto' ? dist(p, u.pos) === 1 : !!def.area && (def.square ? Math.max(Math.abs(p.x - at.x), Math.abs(p.y - at.y)) : dist(p, at)) <= def.area;
  const targets = s.units.filter((t) => alive(t) && t.team === wantTeam && (t === main || inArea(t.pos) || lane.some((p) => same(p, t.pos)) || square2.some((p) => same(p, t.pos)) || (def.special === 'gravity' && dist(t.pos, at) <= 2)));
  // Convergencia letal: la Sombra se lanza junto al objetivo; si lo flanqueáis por lados opuestos, críticos
  let flank = false;
  if (def.special === 'converge' && main) {
    const sh = marksOf(s, 'shadow', u.id).at(-1)!;
    const [dx, dy] = dirOf(main.pos, sh.pos);
    const cell = { x: main.pos.x + dx, y: main.pos.y + dy };
    if (!same(cell, sh.pos) && (isFree(s, cell) || same(cell, u.pos))) { const from = { ...sh.pos }; sh.pos = cell; ev.push({ t: 'markMove', kind: 'shadow', from, to: { ...cell } }); }
    const [ax, ay] = dirOf(main.pos, u.pos), [bx, by] = dirOf(main.pos, sh.pos);
    flank = ax === -bx && ay === -by;
  }
  // Guadaña segadora: tras Sentencia o Corte de Guadaña, el siguiente ataque pega más por las almas del combate
  let reapBonus = 0;
  if (u.reaper && def.dmg) { reapBonus = Math.min(20, 2 * (u.soulsFight ?? 0)); u.reaper = false; }
  // Explosión de almas: gasta hasta 3 almas
  let spent = 0;
  if (def.special === 'soulburst') { spent = Math.min(3, u.soulBank ?? 0); u.soulBank = (u.soulBank ?? 0) - spent; u.spentSouls = spent; }
  // Siega del condenado: gasta hasta 2 almas (+6 cada una); si mata, las recupera y gana 1 más
  if (def.special === 'soulreap') { spent = Math.min(2, u.soulBank ?? 0); u.soulBank = (u.soulBank ?? 0) - spent; u.spentSouls = spent; }
  // Descarga desatada: consume todas tus esferas, +daño por cada una
  let flat = reapBonus + (def.furyScale ? Math.round((u.fury ?? 0) * def.furyScale) : 0);
  // Corte de Guadaña Espectral: +3 por turno sin usarlo (máx. 3) y +1 cada 5 almas del combate (máx. +3)
  const scythe = def.special === 'scythe' ? scytheBonus(u) : 0;
  if (def.special === 'scythe') { u.scytheCharge = 0; u.scytheUsed = true; }
  // Pistolero: con el cargador lleno, crítico seguro y daño elemental extra (y se vacía al final)
  const fullMag = !!def.gun && (u.magazine ?? 0) >= MAG_MAX;
  // Sobrecarga de tambor: 10 por carga y vacía el cargador
  const drum = def.special === 'drum' ? (u.magazine ?? 0) * 10 : 0;
  if (def.special === 'drum') u.magazine = 0;
  // Arquitecto: Geometría Bélica (+2 al siguiente hechizo de daño) y Resonancia geométrica (+3 con 2+ glifos)
  let geo = 0;
  if (def.dmg && u.glyphBonus) { geo = u.glyphBonus; u.glyphBonus = 0; }
  if (def.dmg && hasTrait(u, 'resonanciag') && marksOf(s, 'glyph', u.id).length >= 2) geo += 3;
  const flatAll = spent * 6 + scythe + drum + geo + (fullMag ? MAG_FULL_FLAT + (hasTrait(u, 'cargaench') ? 4 : 0) : 0);
  if (def.consume) {
    const mine = marksOf(s, 'sphere', u.id);
    flat = mine.length * def.consume.per;
    for (const m of mine) { removeMark(s, m, ev); sphereBurst(s, u, m.pos, ev); }
  }
  // Implosión: cada esfera daña a los enemigos pegados a ella
  if (def.detonate) {
    const dn = def.detonate;
    for (const m of marksOf(s, 'sphere', u.id)) {
      for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && (dn.square ? Math.max(Math.abs(x.pos.x - m.pos.x), Math.abs(x.pos.y - m.pos.y)) : dist(x.pos, m.pos)) <= dn.area)) {
        if (s.over) break;
        hurt(s, t, randInt(s, dn.dmg[0], dn.dmg[1]) + dmgFlat(u, t), ev, def.id, { element: def.element });
      }
      if (!def.keepSpheres) removeMark(s, m, ev);
      else ev.push({ t: 'markAdd', kind: 'pulse', at: { ...m.pos } });
    }
  }
  const mend = hasTrait(u, 'mender') ? MENDER_MULT : 1;
  let dealt = 0;
  let hits = 0;
  let mainRaw = 0;
  const cared = new Set<number>();
  const ashWeapon = !!def.dmg && targets.some((t) => alive(t) && t.team !== u.team) && ashTakeWeapon(u);
  // el orbe rebota: recorre la línea dos veces
  for (let pass = 0; pass < (def.bounce ?? 1); pass++)
  for (const t of pass ? [...targets].reverse() : targets) {
    if (s.over || !alive(t)) continue;
    if (def.dmg) {
      // Aura de astucia: los enemigos pegados a quien la tiene pierden un 10% de crítico
      const astute = s.units.some((z) => alive(z) && z.team !== u.team && hasTrait(z, 'astucia') && dist(z.pos, u.pos) <= 1) ? 10 : 0;
      // Tirador nato: a más de 4 casillas, +15% de crítico; Tiro certero: probabilidad doble
      const far = (hasTrait(u, 'tiradornato') && dist(u.pos, t.pos) > 4 ? 15 : 0) + (hasTrait(u, 'ojocert') && u.statuses.reach ? 15 : 0);
      const guaranteed=flank || fullMag || (!!def.invisCrit && wasInvis);
      const roll=guaranteed?0:rand(s)*100, chance=(u.crit+furyCrit(u)+(def.crit??0)+far)*(def.critMul??1)-astute;
      let crit=guaranteed||roll<chance;
      const melee = dist(u.pos, t.pos) <= 1;
      const furyBefore = u.fury ?? 0;
      // Doble filo letal: con una Sombra al otro lado, los críticos ignoran la armadura
      const opposite = hasTrait(u, 'doblefilo') && marksOf(s, 'shadow', u.id).some((m) => { const [ax, ay] = dirOf(t.pos, u.pos), [bx, by] = dirOf(t.pos, m.pos); return ax === -bx && ay === -by && (ax || ay); });
      const pen = hasTrait(u, 'titanico') && furyBefore > 80 && melee ? 0.2 : 0;
      const pack = hasTrait(u, 'pack') ? s.units.filter((o) => o !== u && o.team === u.team && alive(o) && hasTrait(o, 'pack')).length * PACK_BONUS : 0;
      const fury = hasTrait(u, 'enrage') && u.hp < u.maxHp / 2 ? ENRAGE_POWER : 0;
      const baseRaw=randInt(s, def.dmg[0], def.dmg[1]) + (t === main ? flat : 0) + flatAll + dmgFlat(u, t, pack + fury + cryptDamageBonus(s, u, t) + forestDamage(s, u, t, def.id) + ashBonus(u, t) + abyssBonus(u, def.id, charges) + (ashWeapon ? 4 : 0));
      const relicHit=u.relics?.length&&t.team!==u.team?directRelicHit(u,t,baseRaw,b=>guaranteed||roll<chance+b,t===main):undefined;
      if(relicHit)crit=relicHit.crit;
      const raw = (relicHit?.raw??(baseRaw+(crit?critFlat(u):0))) * (t === main || def.range[1] === 0 || def.line || def.cone || square2.length ? 1 : def.areaPct ?? (def.fullArea ? 1 : 0.5)) * (pass ? 0.5 : 1);
      // Lanza resonante: +4 contra enemigos sobre o junto a un glifo tuyo
      const lres = def.id === 'r_lanza' && hasTrait(u, 'lanzares') && marksOf(s, 'glyph', u.id).some((m) => dist(m.pos, t.pos) <= 1) ? 4 : 0;
      // G3.4: daño extra contra objetivos con un estado concreto (Flecha ígnea contra quemados…); G3.3: Distancia letal
      const vs = (def.bonusVs && t.statuses[def.bonusVs.kind] ? def.bonusVs.dmg : 0) + (def.runeBonusVs ?? []).reduce((n, b) => n + (t.statuses[b.kind] ? b.dmg : 0), 0);
      if (!pass && (t === main || !mainRaw)) mainRaw = raw + vs;
      const prey = hasTrait(u, 'presa') && slowed(t) ? PREY_BONUS : 0;
      const pool = def.id === 'e_b_colmillos' && u.forest && u.summoner === undefined && !!t.statuses.poison;
      const shieldBefore = t.shield;
      const impactIndex = ev.length, impactAt = launch.runeVisual && !launch.runeVisual.drum && !launch.runeVisual.astral && { ...t.pos };
      const got = hurt(s, t, raw + lres + vs + prey + archerBonus(u, t), ev, def.id, { crit, element: fullMag ? 'fire' : def.element, pierce: def.pierce || (crit && opposite) || (!!def.gun && !!u.statuses.silver), armorPen: pen, armorFlat: def.armorIgnore, relicDirect:true });
      if (pool && !pass && (got > 0 || t.shield < shieldBefore)) {
        const existing = marksOf(s, 'forest-pool').find((m) => same(m.pos, t.pos));
        if (existing) existing.turns = 2;
        else addMark(s, { kind: 'forest-pool', pos: t.pos, team: u.team, turns: 2 }, ev);
      }
      if (ashWeapon && def.status?.kind !== 'burn' && !pass && alive(t) && (got > 0 || t.shield < shieldBefore)) addStatus(t, 'burn', 2, 1, ev);
      if (u.catacomb?.hunger) delete u.catacomb.hunger;
      if (!pass && def.id === 'e_a_mordisco' && (got > 0 || t.shield < shieldBefore)) abyssInfect(s, t, ev);
      // Runas: efectos sobre cada objetivo del golpe principal (una vez por objetivo)
      if (!pass) onRuneHit(s, u, t, def, got, FX, ev, (t === main && brokenShield) || shieldBefore);
      if (impactAt) captureRuneResults(launch.runeVisual!, ev, impactIndex, impactAt, s);
      // Munición incendiaria: el disparo con el cargador lleno quema
      if (fullMag && hasTrait(u, 'incendiaria') && alive(t) && !pass) addStatus(t, 'burn', 2, 1, ev);
      if (!pass) {
        // H5 · Puntas de escarcha: los disparos a 4 casillas o más ralentizan
        if (hasTrait(u, 'escarcha') && alive(t) && t.team !== u.team && dist(u.pos, t.pos) >= 4) addStatus(t, 'slow', 1, 1, ev);
        // H5 · Paso del cazador: rematar a distancia da +2 PM (una vez por turno)
        if (hasTrait(u, 'pasocaz') && !alive(t) && t.team !== u.team && !melee && !u.huntUsed) { u.huntUsed = true; u.mp += 2; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 2 }); }
        // Zorro de fuego: lo que golpea en línea recta quema 2 turnos
        if (hasTrait(u, 'zfuego') && alive(t) && (def.line || def.straight || def.firstHit)) addStatus(t, 'burn', 2, 1, ev);
        // Espina de la Madre Raíz: los golpes envenenan
        if (hasTrait(u, 'espina') && alive(t)) addStatus(t, 'poison', 2, 1, ev);
        // Velo de Mil Esporas: quien te golpea cuerpo a cuerpo queda ralentizado
        if (hasTrait(t, 'esporas') && melee && alive(u) && alive(t)) addStatus(u, 'slow', 1, 1, ev);
        // Zarpas del Alfa: los críticos curan 4
        if (crit && got > 0 && hasTrait(u, 'alfa')) heal(u, 4, ev);
        // Cuchillas gemelas: tras aparecer a su espalda, el golpe cuerpo a cuerpo hace sangrar
        if (u.twinBlades && melee && alive(t)) addStatus(t, 'bleed', 2, 1, ev);
        // Reflejo ilusorio: golpe cuerpo a cuerpo recibido → señuelo y empujón (1 vez por ronda)
        if (alive(t) && melee && hasTrait(t, 'reflejo') && t.reflexRound !== s.round && alive(u)) { t.reflexRound = s.round; illusion(s, t, u, ev); }
        if (!alive(t) && melee) {
          // Ejecución sigilosa: remate cuerpo a cuerpo siendo invisible o tras aparecer a su espalda
          if (hasTrait(u, 'ejecsig') && (u.statuses.invis || u.behindNow)) { u.mp++; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 1 }); }
          // Matasangre: remate cuerpo a cuerpo con la Furia al máximo
          if (hasTrait(u, 'matasangre') && furyBefore >= FURY_MAX && !u.bloodUsed) { u.bloodUsed = true; u.ap += 2; ev.push({ t: 'drain', unit: u.id, ap: 2, mp: 0 }); }
        }
      }
      dealt += got;
      hits++;
      // Órbita defensiva: el primer enemigo que la golpea cuerpo a cuerpo sale despedido
      if (t.statuses.orbita && alive(u) && dist(u.pos, t.pos) <= 1 && u.team !== t.team) { delete t.statuses.orbita; push(s, t.pos, u, 1, ev); }
      // espinas: devuelven parte del daño cuerpo a cuerpo
      if (got > 0 && hasTrait(t, 'thorns') && dist(t.pos, u.pos) <= 1 && alive(u)) hurt(s, u, got * THORNS, ev, 'thorns', { pierce: true });
      if (hasTrait(u, 'ignite') && alive(t) && !pass) addStatus(t, 'burn', 2, 1, ev);
    }
    // a la vuelta del orbe solo se repite el daño: los efectos se aplican una vez
    if (pass) continue;
    let healed = 0, over = 0;
    const relicCare=(slotUsed.charges===undefined&&hasRelic(t,'R22')?3:0)+(slotUsed.charges!==undefined&&hasRelic(u,'C27')?3:0);
    if (def.heal) { const amount=def.heal*mend+relicCare;const want = Math.round(amount * (t.statuses.corrupt ? 0.5 : 1)); const got = heal(t, amount, ev); healed += got; over += Math.max(0, want - got); }
    if (def.healPct) { const amount=t.maxHp*def.healPct*mend+relicCare;const want = Math.round(amount * (t.statuses.corrupt ? 0.5 : 1)); const got = heal(t, amount, ev); healed += got; over += Math.max(0, want - got); }
    if (def.shield && alive(t)) {
      const sh = relicSpellShield(u,t,Math.round(def.shield*mend));
      t.shield += sh;
      const index = ev.length;
      ev.push({ t: 'shield', unit: t.id, amount: sh });
      if (launch.runeVisual && !launch.runeVisual.drum && !launch.runeVisual.astral) captureRuneResults(launch.runeVisual, ev, index, { ...t.pos }, s);
    }
    if ((def.heal || def.healPct || def.shield) && t.team === u.team && !cared.has(t.id)) { cared.add(t.id); onRuneCare(s, u, t, def, healed, over, FX, ev); }
    applyStatuses(s, u, t, def, ev);
    if (def.drainAp && alive(t)) {
      const n = t.team !== u.team ? landed(s, t, def.drainAp) : def.drainAp;
      if (n < def.drainAp) ev.push({ t: 'resist', unit: t.id, what: `Resiste ${def.drainAp - n} PA` });
      if (n) { t.apMod -= n; ev.push({ t: 'drain', unit: t.id, ap: -n, mp: 0 }); }
    }
    if (def.drainMp && alive(t)) {
      const n = t.team !== u.team ? landed(s, t, def.drainMp) : def.drainMp;
      if (n < def.drainMp) ev.push({ t: 'resist', unit: t.id, what: `Resiste ${def.drainMp - n} PM` });
      if (n) { t.mpMod -= n; ev.push({ t: 'drain', unit: t.id, ap: 0, mp: -n }); }
    }
    if (def.giveAp) t.apMod += def.giveAp;
    if (def.giveMp) t.mpMod += def.giveMp;
    if (def.push && def.pushAll && t !== main && alive(t)) {
      const n = landed(s, t, def.push);
      if (n < def.push) ev.push({ t: 'resist', unit: t.id, what: n ? 'Resiste parte del empujón' : 'Resiste el empujón' });
      if (n) push(s, u.pos, t, n, ev);
    }
    if (def.push && t === main) {
      const n = landed(s, t, def.push);
      if (n < def.push) ev.push({ t: 'resist', unit: t.id, what: n ? 'Resiste parte del empujón' : 'Resiste el empujón' });
      if (n) push(s, u.pos, t, n, ev);
    }
  }
  hitBraziers(s, u, def, at, ev);
  // H5: remate con un golpe directo (Decapitar): se puede repetir gratis este turno
  if (def.resetOnKill && def.target === 'enemy' && main && !alive(main) && main.team !== u.team && !s.over) { slotUsed.uses = 0; slotUsed.free = true; ev.push({ t: 'reset', unit: u.id, spell: def.id }); }
  if (u.twinBlades && def.dmg && targets.some((t) => dist(t.pos, u.pos) <= 1)) u.twinBlades = false;
  // Juicio del inframundo: tu hechizo más caro da 1 alma extra si alcanza a un élite o jefe
  if (hasTrait(u, 'juicio') && u.souls !== undefined && hits > 0 && def.ap >= Math.max(...u.spells.filter((sp) => !sp.temp && sp.charges === undefined).map((sp) => SPELLS[sp.id]?.ap ?? 0))) {
    const big = targets.find((t) => t.rank && t.team !== u.team);
    if (big) gainSoul(s, u, big.pos, ev);
  }
  if (def.dmg && slotUsed.charges === undefined && alive(u) && !def.noEcho) shadowEcho(s, u, def, main, targets, ev);
  // Convergencia: la Sombra golpea con todo su daño (crítico si flanquea)
  if (def.special === 'converge' && main && alive(main) && def.dmg) { hurt(s, main, randInt(s, def.dmg[0], def.dmg[1]) + dmgFlat(u, main) + (flank ? critFlat(u) : 0), ev, 'sombra', { crit: flank, element: def.element, pierce: flank && hasTrait(u, 'doblefilo') }); if (!alive(main)) huntKill(u, ev); }
  if (def.special && TARGET_SPECIALS[def.special]) TARGET_SPECIALS[def.special]!(s, u, def, at, main, targets, hits, ev);
  if (def.gun) gunAfter(s, u, def, main, targets, fullMag, ev);
  // Furia: +20 por lanzamiento que golpea (o por enemigo); el doble contra la presa de Mirada del verdugo
  if (u.fury !== undefined && hits > 0) {
    const prey = targets.some((t) => t.statuses.verdugo?.from === u.id) ? 2 : 1;
    addFury(u, furyGain(u, (def.furyPer ? def.furyPer * targets.length : 20) * prey), ev);
  }
  // Condenación eterna: los enemigos controlados pueden soltar un alma sin morir
  if (hasTrait(u, 'condena') && u.souls !== undefined && (def.hook || def.push || def.pull || def.status?.kind === 'stun'))
    for (const t of targets) if (alive(t) && t.team !== u.team && rand(s) < 0.5) gainSoul(s, u, t.pos, ev);
  if ((def.id === 'k_sentencia' || def.id === 'k_guadana' || def.id === 'k_despellejar') && hasTrait(u, 'guadana')) u.reaper = true;
  if (def.cone && def.push) coneBlast(s, u, def, at, targets, ev);
  const pullN = def.hook?.pull ?? def.pull ?? 0;
  if (pullN && main && alive(main) && alive(u) && main.team !== u.team) {
    // arrastra al enganchado hacia ti (élites y jefes: dos tiradas por casilla)
    const n = landed(s, main, pullN);
    if (n < pullN) ev.push({ t: 'resist', unit: main.id, what: n ? 'Resiste parte del arrastre' : 'Resiste el arrastre' });
    for (let i = 0; i < n && dist(main.pos, u.pos) > 1; i++) {
      // el arrastre sigue a quien tira, aunque no esté en línea recta
      const [dx, dy] = dirOf(main.pos, u.pos);
      const p = { x: main.pos.x + dx, y: main.pos.y + dy };
      if (!isFree(s, p)) break;
      ashLeave(s, main, p, ev);
      main.pos = p;
      ev.push({ t: 'push', unit: main.id, to: { ...p } });
      springSnare(s, main, ev);
      if (stepOn(s, main, ev)) break;
    }
    if (def.hook) {
      u.hooked = main.id;
      if (!u.spells.some((sp) => sp.id === 'k_viaje')) u.spells.push({ id: 'k_viaje', cd: 0, temp: true });
    }
  }
  if (def.sphereShield && alive(u)) {
    const sh = def.sphereShield * marksOf(s, 'sphere', u.id).length;
    if (sh > 0) { u.shield += sh; ev.push({ t: 'shield', unit: u.id, amount: sh }); }
  }
  if (def.sphere && alive(u)) addSphere(s, u, at, def.sphere.turns, def.sphere.max, ev);
  if (def.special === 'o2pulse' && alive(u)) pulseSpawn(s, u, def, at, ev);
  if ((def.special === 'p2shot' || def.special === 'p2break') && alive(u)) drumAfterHit(s, u, def, main, dealt, DCTX, ev);
  if (def.special === 'singularity' && alive(u)) for (const p of [at, square2[3]!]) if (p.x < s.w && p.y < s.h && !s.obstacles.includes(key(p))) addSphere(s, u, p, 2, 4, ev);
  if (u.essence !== undefined && hits > 0 && !essenceSpent) gainEssence(u, 1, ev);
  if (u.essence !== undefined && def.pull && hasTrait(u, 'mirada') && main && !essenceSpent) gainEssence(u, 1, ev);
  if (def.lifesteal && dealt > 0) {
    const want = Math.round(dealt * def.lifesteal * (u.statuses.corrupt ? 0.5 : 1)), got = heal(u, dealt * def.lifesteal, ev);
    if (want > got && !cared.has(u.id)) { cared.add(u.id); onRuneCare(s, u, u, { ...def, runeFx: def.runeFx?.filter((x) => x.t === 'overheal') }, 0, want - got, FX, ev); }
  }
  // Runas: golpes secundarios, ecos y remates (después de todos los golpes; no vuelven a disparar runas)
  if (def.runeFx?.length && !s.over) {
    const killed = foesBefore.filter((x) => !alive(x));
    const index = ev.length;
    const { reset } = afterRuneCast(s, u, def, at, main, targets, mainRaw, killed, FX, ev);
    if (launch.runeVisual && !launch.runeVisual.drum && ev.length > index) captureRuneResults(launch.runeVisual, ev, index, { ...at }, s);
    if (reset && !slotUsed.free && alive(u)) { slotUsed.uses = 0; slotUsed.free = true; slotUsed.cd = 0; ev.push({ t: 'reset', unit: u.id, spell: def.id }); }
  }
  if (def.retreat && main && alive(u)) {
    const dx = Math.abs(u.pos.x - main.pos.x) >= Math.abs(u.pos.y - main.pos.y) ? Math.sign(u.pos.x - main.pos.x) || 1 : 0;
    const dy = dx === 0 ? Math.sign(u.pos.y - main.pos.y) || 1 : 0;
    for (let i = 0; i < def.retreat; i++) {
      const n = { x: u.pos.x + dx, y: u.pos.y + dy };
      if (!isFree(s, n)) break;
      u.pos = n;
      ev.push({ t: 'push', unit: u.id, to: { ...n } });
      abyssStep(s, u, ev);
      if (!alive(u) || s.over) { if (!s.over) beginNext(s, ev); return { ok: true, events: ev }; }
    }
  }
  if (def.selfShield && alive(u)) {
    const sh=relicSpellShield(u,u,def.selfShield);
    u.shield += sh;
    ev.push({ t: 'shield', unit: u.id, amount: sh });
    if (!cared.has(u.id)) { cared.add(u.id); onRuneCare(s, u, u, def, 0, 0, FX, ev); }
  }
  return { ok: true, events: ev };
}

/**
 * Onda en cono: primero salen las esferas del cono y luego se empuja a los enemigos, todo en la dirección del lanzamiento.
 * Una esfera que atraviesa a un enemigo lo daña y lo aturde (élites y jefes son inmunes a aturdir).
 */
function coneBlast(s: CombatState, u: Unit, def: SpellDef, at: Pos, targets: Unit[], ev: GameEvent[]): void {
  const [dx, dy] = dirOf(u.pos, at);
  const far = (p: Pos): number => -(dx * (p.x - u.pos.x) + dy * (p.y - u.pos.y));
  // 1) las esferas salen disparadas y atraviesan a los enemigos que encuentran (incluido el que tengan encima)
  const cone = coneCells(u.pos, at, def.cone!);
  const stunned = new Set<number>();
  const strike = (m: { pos: Pos }, hitBy: Set<number>): void => {
    const foe = s.units.find((x) => alive(x) && x.team !== u.team && same(x.pos, m.pos) && !hitBy.has(x.id));
    if (!foe || !def.sphereHit || s.over) return;
    hitBy.add(foe.id);
    const sh = def.sphereHit;
    hurt(s, foe, randInt(s, sh.dmg[0], sh.dmg[1]) + dmgFlat(u, foe), ev, 'esfera', { element: def.element });
    if (!alive(foe) || stunned.has(foe.id)) return;
    stunned.add(foe.id);
    addStatus(foe, 'stun', sh.stun, 1, ev);
  };
  for (const m of marksOf(s, 'sphere', u.id).filter((m) => cone.some((p) => same(p, m.pos))).sort((a, b) => far(a.pos) - far(b.pos))) {
    const from = { ...m.pos }, hitBy = new Set<number>();
    strike(m, hitBy);
    for (let i = 0; i < def.push! && !s.over; i++) {
      const n = { x: m.pos.x + dx, y: m.pos.y + dy };
      if (n.x < 0 || n.y < 0 || n.x >= s.w || n.y >= s.h || s.obstacles.includes(key(n))) break;
      m.pos = n;
      strike(m, hitBy);
    }
    if (!same(from, m.pos)) { ev.push({ t: 'markMove', kind: m.kind, from, to: { ...m.pos } }); if (hasTrait(u, 'resonante') && orbsOf(s, u).some((o) => o !== m.pos && !same(o, m.pos) && dist(o, m.pos) <= 1)) resonate(s, u, m.pos, ev); }
  }
  // 2) la onda empuja a los enemigos alcanzados y también a los aliados del cono (para recolocarlos), primero los más lejanos
  //    para que no se bloqueen. Los aliados no resisten ni reciben daño.
  const allies = s.units.filter((x) => alive(x) && x !== u && x.team === u.team && x.ai !== 'pillar' && cone.some((p) => same(p, x.pos)));
  for (const t of [...targets, ...allies].sort((a, b) => far(a.pos) - far(b.pos))) {
    if (!alive(t) || s.over) continue;
    const n = t.team === u.team ? def.push! : landed(s, t, def.push!);
    if (n < def.push!) ev.push({ t: 'resist', unit: t.id, what: n ? 'Resiste parte del empujón' : 'Resiste el empujón' });
    if (n) pushDir(s, t, dx, dy, n, ev);
  }
}

/** Aplica los estados de un hechizo a `t` (resistencias de élites y jefes incluidas). */
function applyStatuses(s: CombatState, u: Unit, t: Unit, def: SpellDef, ev: GameEvent[]): void {
  for (const st of [def.status, def.extraStatus, ...(t.team !== u.team ? def.runeStatus ?? [] : [])]) {
    if (!st || !alive(t)) continue;
    // el encanto de élites y jefes exige las dos tiradas
    if (st.kind === 'charm' && t.rank && !landed(s, t, 1)) { ev.push({ t: 'resist', unit: t.id, what: 'Resiste el encanto' }); continue; }
    // élites y jefes: inmunes a aturdir y resisten la ralentización punto a punto
    // (élites y jefes reciben un aturdimiento parcial: ver addStatus)
    if ((st.kind === 'stun' || st.kind === 'frozen') && t.statuses.frenzy) { ev.push({ t: 'resist', unit: t.id, what: 'Inmune a aturdir' }); continue; }
    let stacks = (st.stacks ?? 1) + (st.kind === 'poison' && hasTrait(u, 'venom') ? 1 : 0);
    if (st.kind === 'slow' && t.team !== u.team) {
      const want = stacks;
      stacks = landed(s, t, want);
      if (stacks < want) ev.push({ t: 'resist', unit: t.id, what: `Resiste ${want - stacks} PM` });
      if (!stacks) continue;
      ev.push({ t: 'drain', unit: t.id, ap: 0, mp: -stacks });
    }
    const extra = st.kind === 'charm' && hasTrait(u, 'mirada') && !t.rank ? 1 : 0;
    addStatus(t, st.kind, st.turns + extra + (st.kind === 'stun' || st.kind === 'deathmark' ? 0 : u.statusBonus), st.kind === 'deathmark' ? 0 : stacks, ev);
    const now = t.statuses[st.kind];
    if (now && (st.kind === 'charm' || st.kind === 'deathmark' || st.kind === 'guarded' || st.kind === 'verdugo' || st.kind === 'chained' || st.kind === 'anchor')) now.from = u.id;
  }
}

/**
 * La Sombra replica un hechizo de daño desde su casilla, al porcentaje de daño de Sombra viviente (50%).
 * Hechizos a tu alrededor: golpea a los pegados a la Sombra. El resto: al mismo objetivo, si lo ve y le llega.
 * Los estados solo se aplican a quien no los recibió ya del golpe principal (sin control doble).
 */
function shadowEcho(s: CombatState, u: Unit, def: SpellDef, main: Unit | undefined, already: Unit[], ev: GameEvent[]): void {
  for (const sh of marksOf(s, 'shadow', u.id)) echoFrom(s, u, def, main, already, sh, ev);
}

function echoFrom(s: CombatState, u: Unit, def: SpellDef, main: Unit | undefined, already: Unit[], sh: { pos: Pos }, ev: GameEvent[]): void {
  const pct = spellOf(u, 's_sombra')?.shadow?.echo ?? 0.5;
  let foes: Unit[] = [];
  if (def.range[1] === 0 && def.area) foes = s.units.filter((t) => alive(t) && t.team !== u.team && !t.statuses.invis && dist(t.pos, sh.pos) <= def.area!);
  else if (main && alive(main) && main.team !== u.team && dist(sh.pos, main.pos) <= def.range[1] + 1 && hasLineOfSight(s, sh.pos, main.pos)) foes = [main];
  for (const t of foes) {
    if (s.over || !alive(t)) continue;
    ev.push({ t: 'echo', unit: u.id, from: { ...sh.pos }, at: { ...t.pos }, element: def.element });
    if (t === main) u.syncHit = true;
    const raw = (randInt(s, def.dmg![0], def.dmg![1]) + dmgFlat(u, t)) * pct;
    hurt(s, t, raw, ev, 'sombra', { element: def.element });
    if (!alive(t)) huntKill(u, ev);
    if (!already.includes(t)) applyStatuses(s, u, t, def, ev);
  }
}

/** Primer enemigo visible en la línea recta de `u` hacia `at`. */
function firstFoeTo(s: CombatState, u: Unit, at: Pos): Unit | undefined {
  const [dx, dy] = dirOf(u.pos, at);
  for (let i = 1; i <= dist(u.pos, at); i++) {
    const t = unitAt(s, { x: u.pos.x + dx * i, y: u.pos.y + dy * i });
    if (t && alive(t) && t.team !== u.team && !t.statuses.invis) return t;
  }
  return unitAt(s, at);
}

export function endTurn(s: CombatState, unitId: number): ActionResult {
  const u = actor(s, unitId);
  if (typeof u === 'string') return fail(u);
  const ev: GameEvent[] = [];
  delete u.provokedBy;
  flamesFly(s, u, ev);
  // Marca de la muerte: estalla al final del turno de quien la puso, con todo el daño guardado
  for (const t of s.units) {
    const dmk = t.statuses.deathmark;
    if (!dmk || dmk.from !== u.id || !alive(t) || s.over) continue;
    delete t.statuses.deathmark;
    ev.push({ t: 'detonate', unit: t.id, amount: dmk.stacks });
    if (dmk.stacks > 0) hurt(s, t, dmk.stacks, ev, 'marca', { pierce: true });
  }
  eventEndTurn(s, u, ev);
  if(!s.over){if(relicTurnEnd(u,ev,heal))s.turn--;beginNext(s,ev);}
  return { ok: true, events: ev };
}

/** Añade una unidad en la casilla libre más cercana a `near`. Juega al final del orden. */
export function summon(s: CombatState, spec: UnitSpec, near: Pos, ev: GameEvent[]): Unit | null {
  const cells = [...reachable(s, near, 4, true).cost.entries()].sort((a, b) => a[1] - b[1]);
  for (const [k] of cells) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    if (!isFree(s, { x, y })) continue;
    const u: Unit = { ...ownState(spec), pos: { x, y }, statuses: {}, id: s.nextId++ };
    // Los señuelos y otras copias de un héroe nunca adquieren ni comparten su inventario personal.
    delete u.relics;delete u.relicBattle;delete u.relicKills;
    s.units.push(u);
    s.order.push(u.id);
    ev.push({ t: 'summon', unit: u.id });
    return u;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Mecánicas propias de las clases nuevas
// ---------------------------------------------------------------------------

/** Robo de esencia: cura el 15% (con Esencia desbordante, lo que sobra se vuelve escudo). */
function essenceHeal(u: Unit, ev: GameEvent[]): void {
  const amount = Math.round(u.maxHp * 0.15);
  const real = Math.min(u.maxHp - u.hp, amount);
  heal(u, amount, ev);
  if (hasTrait(u, 'esencia2') && amount - real > 0) { u.shield += amount - real; ev.push({ t: 'shield', unit: u.id, amount: amount - real }); }
}

/** Pone una esfera (Poder ilimitado: hasta 5 y 1 turno más). */
function addSphere(s: CombatState, u: Unit, at: Pos, turns: number, max: number, ev: GameEvent[]): void {
  // el máximo sale de la mejor versión que tengas de un hechizo de esferas (las bendiciones lo suben)
  let cap = Math.max(max, ...u.spells.map((sp) => spellOf(u, sp.id)?.sphere?.max ?? 0));
  if (hasTrait(u, 'poder')) { cap = Math.max(cap, 5); turns++; }
  const touching = hasTrait(u, 'resonante') && orbsOf(s, u).some((p) => !same(p, at) && dist(p, at) <= 1);
  addMark(s, { kind: 'sphere', pos: at, team: u.team, turns, owner: u.id, max: cap }, ev);
  if (touching) resonate(s, u, at, ev);
}

/** Semillas oscuras vivas de `u`. */
export const seedsOf = (s: CombatState, u: Unit): Unit[] => s.units.filter((x) => x.seed !== undefined && x.summoner === u.id && alive(x));
/**
 * Esferas y Semillas oscuras son lo mismo para las bendiciones de la Tejedora (Vórtice resonante, Órbita protectora,
 * Gravedad alterada, Núcleo inestable, Dominio esférico): casillas de todos los «orbes» de `u`.
 */
export const orbsOf = (s: CombatState, u: Unit): Pos[] => [...marksOf(s, 'sphere', u.id).map((m) => m.pos), ...seedsOf(s, u).map((x) => x.pos)];

/** Red de implosión (pasiva): activa si `u` tiene a la vez Semilla oscura e Implosión. */
export const implosionNet = (u: Unit): boolean => u.spells.some((sp) => sp.id === 't_semilla') && u.spells.some((sp) => sp.id === 't_implosion');

/** Conexión entre dos semillas consecutivas de una fila o columna; `cells` son las casillas de entre medias. */
export interface SeedLink { a: number; b: number; cells: Pos[] }

/**
 * Conexiones de la Red de implosión de `u`: cada semilla se une a la siguiente de su fila y de su columna
 * (nunca en diagonal), si entre las dos no hay obstáculos. Se calcula siempre sobre las posiciones actuales,
 * así que aparecer, moverse, consumirse o destruirse una semilla cambia las conexiones al momento.
 */
export function seedLinks(s: CombatState, u: Unit): SeedLink[] {
  if (!implosionNet(u)) return [];
  const seeds = seedsOf(s, u), out: SeedLink[] = [];
  const blocked = new Set(s.obstacles);
  for (const sd of seeds) {
    for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
      // la semilla más cercana en esa dirección (la de en medio corta la conexión con las de más allá)
      const next = seeds.filter((o) => o !== sd && (dx ? o.pos.y === sd.pos.y && o.pos.x > sd.pos.x : o.pos.x === sd.pos.x && o.pos.y > sd.pos.y))
        .sort((p, q) => (dx ? p.pos.x - q.pos.x : p.pos.y - q.pos.y))[0];
      if (!next) continue;
      const cells: Pos[] = [];
      let ok = true;
      for (let k = 1; ; k++) {
        const p = { x: sd.pos.x + dx * k, y: sd.pos.y + dy * k };
        if (p.x === next.pos.x && p.y === next.pos.y) break;
        if (blocked.has(key(p))) { ok = false; break; }
        cells.push(p);
      }
      if (ok) out.push({ a: sd.id, b: next.id, cells });
    }
  }
  return out;
}

/** Semillas de la misma red que `seedId` (incluidas las conectadas a través de otras). Sin conexiones: solo ella. */
export function seedNetwork(s: CombatState, u: Unit, seedId: number): { seeds: number[]; links: SeedLink[] } {
  const links = seedLinks(s, u), seen = new Set([seedId]), q = [seedId];
  while (q.length) { const id = q.shift()!; for (const l of links) for (const [x, y] of [[l.a, l.b], [l.b, l.a]] as const) if (x === id && !seen.has(y)) { seen.add(y); q.push(y); } }
  return { seeds: [...seen], links: links.filter((l) => seen.has(l.a)) };
}

/** Casillas que alcanzaría una Implosión sobre `seedId`: alrededor de cada semilla de la red y el interior de sus conexiones. */
export function implodePreview(s: CombatState, u: Unit, seedId: number): { seeds: Pos[]; blast: Pos[]; lines: Pos[] } {
  const net = seedNetwork(s, u, seedId), seeds = net.seeds.map((id) => getUnit(s, id)).filter((x): x is Unit => !!x).map((x) => ({ ...x.pos }));
  const blast: Pos[] = [];
  for (const p of seeds) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const q = { x: p.x + dx, y: p.y + dy }; if (q.x >= 0 && q.y >= 0 && q.x < s.w && q.y < s.h && !blast.some((b) => same(b, q))) blast.push(q); }
  return { seeds, blast, lines: net.links.flatMap((l) => l.cells) };
}

/**
 * Daño de una conexión de la Red de implosión: el de la Implosión (`link`, ajustable en Equilibrio) más lo que haya
 * crecido la más joven de sus dos semillas (+2 por turno de vida, máx. +10).
 */
export function linkDamage(s: CombatState, owner: Unit, l: SeedLink): number {
  const a = getUnit(s, l.a), b = getUnit(s, l.b);
  return (spellOf(owner, 't_implosion')?.link ?? SEED_LINK_DMG) + Math.min(a?.seed ?? 0, b?.seed ?? 0);
}

/** Red de implosión: daña a `t` una vez por cada conexión enemiga que pase por su casilla. */
function netHit(s: CombatState, t: Unit, ev: GameEvent[], only?: Set<string>): void {
  if (!alive(t) || t.seed !== undefined) return;
  for (const owner of s.units.filter((o) => alive(o) && o.team !== t.team && implosionNet(o))) {
    for (const l of seedLinks(s, owner)) {
      if (only && !only.has(`${l.a}-${l.b}`)) continue;
      if (!l.cells.some((p) => same(p, t.pos)) || !alive(t) || s.over) continue;
      ev.push({ t: 'markAdd', kind: 'pulse', at: { ...t.pos } });
      hurt(s, t, linkDamage(s, owner, l) + dmgFlat(owner, t), ev, 't_implosion', { element: 'shadow' });
    }
  }
}

/** Semilla oscura: una unidad quieta de 20 de vida que ocupa la casilla (no juega turnos). */
function plantSeed(s: CombatState, u: Unit, at: Pos, ev: GameEvent[]): void {
  const before = new Set(seedLinks(s, u).map((l) => `${l.a}-${l.b}`));
  const sd = summon(s, { team: u.team, kind: 'semilla', name: 'Semilla oscura', owner: null, pos: at, hp: SEED_HP, maxHp: SEED_HP, shield: 0, armor: 0, power: 0, crit: 0,
    ap: 0, maxAp: 0, mp: 0, maxMp: 0, initiative: 0, apMod: 0, mpMod: 0, resist: {}, statusBonus: 0, statuses: {}, spells: [], ai: 'pillar', summoner: u.id, traits: ['semilla'] }, at, ev);
  if (!sd) return;
  sd.seed = 0;
  // Vórtice resonante: una semilla que nace pegada a otra semilla o a una esfera estalla como ellas
  if (hasTrait(u, 'resonante') && orbsOf(s, u).some((p) => !same(p, at) && dist(p, at) <= 1)) resonate(s, u, at, ev);
  // no juega turnos: fuera del orden
  s.order = s.order.filter((id) => id !== sd.id);
  // Red de implosión: al crearse una conexión nueva, daña a los enemigos que ya estén en ella
  const fresh = new Set(seedLinks(s, u).map((l) => `${l.a}-${l.b}`).filter((k) => !before.has(k)));
  if (fresh.size) for (const t of s.units.filter((x) => alive(x) && x.team !== u.team)) netHit(s, t, ev, fresh);
}

/** Pone una Sombra del Acechador (Maestro de las sombras: hasta 2; Sombra persistente: 1 turno más). */
function placeShadow(s: CombatState, u: Unit, at: Pos, turns: number, ev: GameEvent[]): void {
  addMark(s, { kind: 'shadow', pos: at, team: u.team, turns: turns + (hasTrait(u, 'persistente') ? 1 : 0), owner: u.id, max: hasTrait(u, 'maestro') ? 2 : 1 }, ev);
  if (!u.spells.some((sp) => sp.id === 's_cambio')) u.spells.push({ id: 's_cambio', cd: 0, temp: true });
}

/** Casillas vecinas (8) dentro del tablero y sin obstáculo. */
function around(s: CombatState, p: Pos): Pos[] {
  const out: Pos[] = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] as const) {
    const q = { x: p.x + dx, y: p.y + dy };
    if (q.x >= 0 && q.y >= 0 && q.x < s.w && q.y < s.h && !s.obstacles.includes(key(q))) out.push(q);
  }
  return out;
}

/** Fuego zorruno: al acabar el turno, cada llama vuela al enemigo más cercano (a 3); empate: menos vida y luego menos resistencias. */
function flamesFly(s: CombatState, u: Unit, ev: GameEvent[]): void {
  const flames = marksOf(s, 'flame', u.id);
  if (!flames.length) return;
  const def = spellOf(u, 'z_fuego');
  const dmg = def?.dmg ?? [3, 4];
  const resSum = (t: Unit): number => !FEATURES.resistances ? 0 : Object.values(t.resist ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  const prev = casting;
  casting = u.id;
  try {
  for (const f of flames) {
    removeMark(s, f, ev);
    if (s.over || !alive(u)) continue;
    const t = s.units.filter((x) => alive(x) && x.team !== u.team && !x.statuses.invis && x.ai !== 'pillar' && dist(x.pos, u.pos) <= 3)
      .sort((a, b) => dist(a.pos, u.pos) - dist(b.pos, u.pos) || a.hp - b.hp || resSum(a) - resSum(b))[0];
    if (!t) continue;
    ev.push({ t: 'flame', unit: u.id, from: { ...f.pos }, at: { ...t.pos } });
    hurt(s, t, randInt(s, dmg[0], dmg[1]) + dmgFlat(u, t), ev, 'z_fuego', { element: def?.element ?? 'fire' });
    if (def?.status && alive(t)) applyStatuses(s, u, t, def, ev);
    if (u.essence !== undefined) u.essence = Math.min(essenceNeed(u), u.essence + 1);
  }
  } finally { casting = prev; }
}

/** Embiste giratorio: carga en línea recta; daña a quien atraviesa y a los pegados al aterrizar. */
function charge(s: CombatState, u: Unit, def: SpellDef, at: Pos, ev: GameEvent[]): void {
  const [dx, dy] = dirOf(u.pos, at);
  const path: Pos[] = [];
  for (let p = { ...u.pos }; !same(p, at);) { p = { x: p.x + dx, y: p.y + dy }; path.push({ ...p }); }
  const passed = s.units.filter((t) => alive(t) && t.team !== u.team && path.some((p) => same(p, t.pos)));
  relicWalk(u,path.length);
  u.pos = { ...at };
  ev.push({ t: 'move', unit: u.id, path });
  springSnare(s, u, ev);
  const hit = [...new Set([...passed, ...s.units.filter((t) => alive(t) && t.team !== u.team && t.ai !== 'pillar' && dist(t.pos, u.pos) === 1)])];
  // +2 de daño por cada 20 de Furia que tengas al lanzarlo
  const furyBonus = Math.floor((u.fury ?? 0) / 20) * 2;
  const damaged: Unit[] = [];
  for (const t of hit) {
    if (s.over || !alive(t) || !def.dmg) continue;
    const roll=rand(s)*100,chance=u.crit+furyCrit(u)+(def.crit??0);
    const base=randInt(s,def.dmg[0],def.dmg[1])+furyBonus+dmgFlat(u,t);
    const hit=u.relics?.length?directRelicHit(u,t,base,b=>roll<chance+b,same(t.pos,at)):undefined;
    const crit=hit?.crit??roll<chance;
    const got=hurt(s,t,hit?.raw??(base+(crit?critFlat(u):0)),ev,def.id,{crit,relicDirect:true});
    if (got > 0) damaged.push(t);
  }
  if (damaged.length) { u.furyHot = true; addFury(u, furyGain(u, damaged.reduce((n, t) => n + 20 * (t.statuses.verdugo?.from === u.id ? 2 : 1), 0)), ev); }
  // Torbellino sangriento: si golpea a 2 o más, cuesta 1 PA menos
  if (hit.length >= 2 && hasTrait(u, 'torbellino')) { u.ap++; ev.push({ t: 'drain', unit: u.id, ap: 1, mp: 0 }); }
}

type SelfSpecial = (s: CombatState, u: Unit, def: SpellDef, at: Pos, ev: GameEvent[]) => void;
type TargetSpecial = (s: CombatState, u: Unit, def: SpellDef, at: Pos, main: Unit | undefined, targets: Unit[], hits: number, ev: GameEvent[]) => void;

/** Hechizos sin objetivo de daño: todo su efecto está aquí. */
const SELF_SPECIALS: Record<string, SelfSpecial> = {
  // Fuego zorruno: 3 llamas azules a su alrededor; vuelan al acabar el turno
  fatuo: (s, u, _d, _at, ev) => {
    const cells = around(s, u.pos).slice(0, 3);
    for (const p of cells) addMark(s, { kind: 'flame', pos: p, team: u.team, turns: 99, owner: u.id }, ev);
  },
  // Espejismo ilusorio: deja un señuelo y retrocede 2 casillas
  decoy: (s, u, _d, _at, ev) => {
    const from = { ...u.pos };
    const foe = s.units.filter((x) => alive(x) && x.team !== u.team).sort((a, b) => dist(a.pos, u.pos) - dist(b.pos, u.pos))[0];
    const [dx, dy] = foe ? dirOf(foe.pos, u.pos) : [-1, 0];
    const dirs = [[dx || 0, dy || 0], [dy, dx], [-dy, -dx]].filter(([a, b]) => a || b) as [number, number][];
    for (const [ax, ay] of dirs) {
      let p = { ...u.pos };
      for (let i = 0; i < 2; i++) { const n = { x: p.x + ax, y: p.y + ay }; if (!isFree(s, n)) break; p = n; }
      if (!same(p, u.pos)) { u.pos = p; ev.push({ t: 'blink', unit: u.id, to: { ...p } }); break; }
    }
    summon(s, { ...u, name: 'Señuelo', owner: null, hp: 1, maxHp: 1, shield: 0, armor: 0, statuses: {}, spells: [], ai: 'decoy', summoner: u.id, traits: ['taunt'], essence: undefined, initiative: 0 }, from, ev);
    // G3.4: el engaño alimenta el Robo de esencia
    gainEssence(u, 1, ev);
  },
  // Órbita defensiva: consume la esfera más cercana: escudo y repele al primero que te golpee cuerpo a cuerpo
  orbit: (s, u, d, _at, ev) => {
    const m = marksOf(s, 'sphere', u.id).sort((a, b) => dist(a.pos, u.pos) - dist(b.pos, u.pos))[0]!;
    removeMark(s, m, ev);
    sphereBurst(s, u, m.pos, ev);
    const sh = relicSpellShield(u,u,Math.round((d.shield ?? 10) * (hasTrait(u, 'mender') ? MENDER_MULT : 1)));
    u.shield += sh;
    ev.push({ t: 'shield', unit: u.id, amount: sh });
    addStatus(u, 'orbita', 2, 1, ev);
  },
  // Transfusión de vacío: consume la esfera más antigua y recupera 2 PA
  transfuse: (s, u, _d, _at, ev) => {
    const m = marksOf(s, 'sphere', u.id)[0]!;
    const at = { ...m.pos };
    removeMark(s, m, ev);
    sphereBurst(s, u, at, ev);
    // Tracción astral: atrae hacia allí al enemigo más cercano
    if (hasTrait(u, 'traccion')) { const t = s.units.filter((x) => alive(x) && x.team !== u.team && x.ai !== 'pillar').sort((a, b) => dist(a.pos, at) - dist(b.pos, at))[0]; if (t && dist(t.pos, at) > 0) stepToward(s, t, at, ev); }
    u.ap += 2;
    ev.push({ t: 'drain', unit: u.id, ap: 2, mp: 0 });
  },
  // Implosión: detona la Semilla oscura elegida y, con la Red de implosión, toda su red. Cada semilla hace 14 (+ lo que
  // haya crecido) a los enemigos de las 8 casillas de alrededor y cada conexión hace su daño a los enemigos de su interior.
  // Todo se decide antes de aplicar nada (resolución simultánea) y las semillas desaparecen al final.
  implode: (s, u, d, at, ev) => {
    let hitAny = false;
    const chosen = unitAt(s, at);
    if (!chosen || chosen.seed === undefined || chosen.summoner !== u.id) return;
    const net = seedNetwork(s, u, chosen.id), seeds = net.seeds.map((id) => getUnit(s, id)).filter((x): x is Unit => !!x && alive(x));
    const linkDmg = d.link ?? SEED_LINK_DMG;
    const enemies = s.units.filter((x) => alive(x) && x.team !== u.team);
    const hits: Array<{ t: Unit; dmg: number }> = [];
    for (const sd of seeds) for (const t of enemies) if (Math.max(Math.abs(t.pos.x - sd.pos.x), Math.abs(t.pos.y - sd.pos.y)) <= 1) hits.push({ t, dmg: SEED_DMG + (sd.seed ?? 0) });
    for (const l of net.links) for (const t of enemies) if (l.cells.some((p) => same(p, t.pos))) hits.push({ t, dmg: linkDmg + Math.min(getUnit(s, l.a)?.seed ?? 0, getUnit(s, l.b)?.seed ?? 0) });
    for (const sd of seeds) ev.push({ t: 'markAdd', kind: 'pulse', at: { ...sd.pos } }, { t: 'explode', unit: sd.id });
    for (const l of net.links) for (const p of l.cells) ev.push({ t: 'markAdd', kind: 'pulse', at: { ...p } });
    for (const h of hits) {
      if (s.over) break;
      if (alive(h.t) && hurt(s, h.t, h.dmg + dmgFlat(u, h.t), ev, d.id, { element: d.element ?? 'shadow' }) > 0) hitAny = true;
    }
    for (const sd of seeds) if (alive(sd)) { sd.hp = 0; ev.push({ t: 'death', unit: sd.id }); }
    // Núcleo inestable: detonar semillas cuenta como consumir esferas
    for (const sd of seeds) if (!s.over) sphereBurst(s, u, sd.pos, ev);
    if (hitAny && alive(u)) { u.ap += 1; ev.push({ t: 'drain', unit: u.id, ap: 1, mp: 0 }); }
    checkOver(s, ev);
  },
  // Cosecha oscura: +2 PA si la Sombra y él golpearon al mismo enemigo este turno
  reap: (_s, u, _d, _at, ev) => { u.ap += 2; u.syncHit = false; ev.push({ t: 'drain', unit: u.id, ap: 2, mp: 0 }); },
  // Atracción del abismo: absorbe las almas del suelo; escudo por cada una
  absorb: (s, u, _d, _at, ev) => {
    const list = marksOf(s, 'soul');
    for (const m of list) { removeMark(s, m, ev); ev.push({ t: 'flame', unit: u.id, from: { ...m.pos }, at: { ...u.pos } }); }
    const sh = Math.round(5 * list.length * (hasTrait(u, 'mender') ? MENDER_MULT : 1));
    if (sh) { u.shield += sh; ev.push({ t: 'shield', unit: u.id, amount: sh }); }
    // Cosecha voraz: +5% de daño por alma absorbida, hasta el final del combate
    if (hasTrait(u, 'voraz') && list.length) u.power += list.length;
  },
  // Sed de batalla: consume la Furia (la mitad con Furia inagotable) para curarse
  thirst: (_s, u, _d, _at, ev) => {
    const f = u.fury ?? 0;
    // G3.3: la Furia se convierte en una curación que compensa gastarla (antes 12 por cada 100)
    heal(u, 2 + f * THIRST_PER_FURY, ev);
    addFury(u, -(hasTrait(u, 'inagotable') ? Math.ceil(f / 2) : f), ev);
  },
  // Pacto de sangre: (la vida ya se pagó) +3 de daño hasta el final del combate
  pact: (_s, u, _d, _at, ev) => { u.power += PACT_POWER; ev.push({ t: 'resist', unit: u.id, what: `+${PACT_POWER} de daño` }); },
  // Velo de penumbra: (ya es invisible) deja una Sombra en su casilla
  veil: (s, u, _d, _at, ev) => placeShadow(s, u, u.pos, 1, ev),
  // La caja: muros espectrales en el anillo alrededor de la casilla, hasta su próximo turno
  cage: (s, u, _d, at, ev) => {
    for (const p of [at, ...around(s, at)].slice(1)) addMark(s, { kind: 'cage', pos: p, team: u.team, turns: 1, owner: u.id }, ev);
  },
  // Sacrificio del guardián: el 40% del daño que reciba el aliado lo recibe el Carcelero
  guardian: (s, u, _d, at, ev) => {
    const a = unitAt(s, at)!;
    addStatus(a, 'guarded', 1, 1, ev);
    a.statuses.guarded!.from = u.id;
  },
  // Grito desmoralizador: 3×3 a su alrededor: Desmoralizado (−5 de armadura 2 turnos) y +15 de Furia por enemigo
  roar: (s, u, _d, _at, ev) => {
    for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && x.ai !== 'pillar' && Math.max(Math.abs(x.pos.x - u.pos.x), Math.abs(x.pos.y - u.pos.y)) <= 1)) {
      addStatus(t, 'exposed', 2, 5, ev);
      ev.push({ t: 'resist', unit: t.id, what: 'Desmoralizado' });
      addFury(u, furyGain(u, 15 * (t.statuses.verdugo?.from === u.id ? 2 : 1)), ev);
    }
  },
};

/** Efectos que van después del daño. */
const TARGET_SPECIALS: Record<string, TargetSpecial> = {
  // Vórtice espiritual: atrae 1 casilla hacia el centro a los enemigos de alrededor
  vortex: (s, u, _d, at, _m, _t, _h, ev) => {
    for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && dist(x.pos, at) >= 1 && dist(x.pos, at) <= 2).sort((a, b) => dist(a.pos, at) - dist(b.pos, at))) stepToward(s, t, at, ev);
  },
  // Seducción arcana: si está Encantado o por debajo de la mitad, le roba 1 PA y 1 PM
  seduce: (s, u, _d, _at, main, _t, _h, ev) => {
    if (!main || !alive(main) || !(main.statuses.charm || main.hp < main.maxHp / 2)) return;
    const a = landed(s, main, 1), m = landed(s, main, 1);
    if (a) { main.apMod -= 1; u.ap += 1; }
    if (m) { main.mpMod -= 1; u.mp += 1; }
    ev.push({ t: 'drain', unit: main.id, ap: -a, mp: -m }, { t: 'drain', unit: u.id, ap: a, mp: m });
  },
  // Estallido de colas: si alcanza a 2 o más, se cura al instante como el Robo de esencia
  tails: (_s, u, _d, _at, _m, targets, _h, ev) => { if (targets.length >= 2) essenceHeal(u, ev); },
  // Marca de la muerte: además, una Sombra a la espalda del objetivo
  deathmark: (s, u, _d, _at, main, _t, _h, ev) => {
    if (!main || !alive(main)) return;
    const [dx, dy] = dirOf(u.pos, main.pos);
    const back = { x: main.pos.x + dx, y: main.pos.y + dy };
    const cell = isFree(s, back) ? back : around(s, main.pos).find((p) => isFree(s, p));
    if (cell) placeShadow(s, u, cell, 2, ev);
  },
  // Cadenas vinculantes: une al objetivo con otro enemigo cercano
  chainlink: (s, u, _d, _at, main, _t, _h, ev) => {
    if (!main || !alive(main)) return;
    const o = chainPartner(s, u, main);
    if (!o) return;
    for (const [a, b] of [[main, o], [o, main]] as const) { addStatus(a, 'chained', 2, 1, ev); a.statuses.chained!.link = b.id; a.statuses.chained!.from = u.id; }
  },
  // Golpe colosal: con 100 de Furia, empuja 2; si choca, aturde
  colossal: (s, u, _d, _at, main, _t, _h, ev) => {
    if (!main || !alive(main) || (u.fury ?? 0) < FURY_MAX) return;
    const n = landed(s, main, 2);
    if (n < 2) ev.push({ t: 'resist', unit: main.id, what: n ? 'Resiste parte del empujón' : 'Resiste el empujón' });
    const crashed = n ? push(s, u.pos, main, n, ev) : false;
    if (crashed && alive(main)) { if (main.rank || main.statuses.frenzy) ev.push({ t: 'resist', unit: main.id, what: 'Inmune a aturdir' }); else addStatus(main, 'stun', 1, 1, ev); }
  },
  // Paso sombrío: +1 PM si el objetivo está aislado
  isolated: (s, u, _d, _at, main, _t, _h, ev) => {
    if (main && !s.units.some((x) => x !== main && alive(x) && x.team === main.team && dist(x.pos, main.pos) <= 2)) { u.mp++; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 1 }); }
  },
  // Descarga desatada con Eco oscuro: si mata, deja caer 2 esferas
  descarga: (s, u, _d, _at, main, _t, _h, ev) => {
    if (!main || alive(main) || !hasTrait(u, 'eco_oscuro')) return;
    addSphere(s, u, main.pos, 2, 4, ev);
    const p = around(s, main.pos).find((q) => !marksAt(s, 'sphere', q).length);
    if (p) addSphere(s, u, p, 2, 4, ev);
  },
  // Explosión de almas: se cura por cada alma gastada (el daño extra ya se sumó)
  soulburst: (_s, u, _d, _at, _m, _t, _h, ev) => { const n = u.spentSouls ?? 0; if (n) heal(u, 5 * n, ev); delete u.spentSouls; },
  soulreap: (_s, u, _d, _at, main, _t, _h, ev) => {
    const n = u.spentSouls ?? 0; delete u.spentSouls;
    if (main && !alive(main)) { u.soulBank = (u.soulBank ?? 0) + n + 1; ev.push({ t: 'note', text: `Siega del condenado: ${u.name} recupera ${n + 1} alma(s).` }); }
  },
};

// ---------------------------------------------------------------------------
// Bendiciones v11
// ---------------------------------------------------------------------------

/** Furia ganada por habilidades (Sangre caliente: el doble por debajo de la mitad de vida). */
function furyGain(u: Unit, n: number): number {
  return hasTrait(u, 'sangrecal') && u.hp < u.maxHp / 2 ? n * 2 : n;
}

/** Suma cargas de Esencia (Sinfonía mística: al llenarla, el próximo hechizo caro cuesta 1 PA menos). */
function gainEssence(u: Unit, n: number, _ev: GameEvent[]): void {
  if (u.essence === undefined) return;
  const before = u.essence;
  u.essence = Math.min(essenceNeed(u), u.essence + n);
  if (hasTrait(u, 'sinfonia') && before < essenceNeed(u) && u.essence >= essenceNeed(u)) u.symphony = true;
}

/** Núcleo inestable: una esfera consumida estalla contra los enemigos pegados a ella. */
function sphereBurst(s: CombatState, u: Unit, at: Pos, ev: GameEvent[]): void {
  if (!hasTrait(u, 'nucleo')) return;
  ev.push({ t: 'markAdd', kind: 'pulse', at: { ...at } });
  for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && dist(x.pos, at) <= 1)) {
    if (s.over) break;
    hurt(s, t, 7 + dmgFlat(u, t), ev, 'nucleo');
  }
}

/** Vórtice resonante: dos esferas pegadas estallan (radio 1). */
function resonate(s: CombatState, u: Unit, at: Pos, ev: GameEvent[]): void {
  ev.push({ t: 'markAdd', kind: 'pulse', at: { ...at } });
  for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && dist(x.pos, at) <= 1)) {
    if (s.over) break;
    hurt(s, t, 10 + dmgFlat(u, t), ev, 'resonancia');
  }
}

/** Cacería coordinada: una Sombra remata → +2 PA (1 vez por turno). */
function huntKill(u: Unit, ev: GameEvent[]): void {
  if (!hasTrait(u, 'caceria') || u.huntUsed) return;
  u.huntUsed = true;
  u.ap += 2;
  ev.push({ t: 'drain', unit: u.id, ap: 2, mp: 0 });
}

/** Reflejo ilusorio: deja un señuelo junto a la Zorra y empuja 1 casilla al atacante. */
function illusion(s: CombatState, z: Unit, atk: Unit, ev: GameEvent[]): void {
  const cell = around(s, z.pos).find((p) => isFree(s, p));
  if (cell) summon(s, { ...z, name: 'Reflejo', owner: null, hp: 1, maxHp: 1, shield: 0, armor: 0, statuses: {}, spells: [], ai: 'decoy', summoner: z.id, traits: ['taunt'], essence: undefined, initiative: 0 }, cell, ev);
  if (!atk.rank) push(s, z.pos, atk, 1, ev);
}

/** Efectos de bendición al empezar el turno (después de reponer PA y PM). */
function turnStartBlessings(s: CombatState, u: Unit, ev: GameEvent[]): void {
  // Geometría Bélica (Arquitecto Rúnico): sobre o junto a un glifo propio → escudo y daño extra
  if (u.kind === 'arquitecto' && u.team === 'hero' && nearOwnGlyph(s, u)) {
    const sh = Math.round((hasTrait(u, 'geomperf') ? 6 : GEO_SHIELD) * (hasTrait(u, 'mender') ? MENDER_MULT : 1));
    u.shield += sh;
    ev.push({ t: 'shield', unit: u.id, amount: sh });
    u.glyphBonus = GEO_FLAT;
  }
  // Pies ligeros (Pistolero): +1 PM en el primer turno de cada combate
  if (hasTrait(u, 'piesligeros') && s.round === 1) { u.mp++; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 1 }); }
  // H5 · Retirada táctica: +1 PM si empieza junto a un enemigo
  if (hasTrait(u, 'retirada') && s.units.some((t) => alive(t) && t.team !== u.team && t.ai !== 'pillar' && dist(t.pos, u.pos) === 1)) { u.mp++; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 1 }); }
  // Voluntad indómita: por debajo del 25%, +1 carga de Esencia
  if (hasTrait(u, 'indomita') && u.hp < u.maxHp * 0.25) gainEssence(u, 1, ev);
  // Órbita protectora: con 2+ esferas, escudo del 10% de la vida máxima
  if (hasTrait(u, 'orbitaprot') && orbsOf(s, u).length >= 2) { const sh = Math.round(u.maxHp * 0.1); u.shield += sh; ev.push({ t: 'shield', unit: u.id, amount: sh }); }
  // Pasos del Que No Descansa: pegado a un enemigo → +1 PM
  if (hasTrait(u, 'incansable') && s.units.some((t) => alive(t) && t.team !== u.team && t.ai !== 'pillar' && dist(t.pos, u.pos) === 1)) { u.mp++; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 1 }); }
  // Huellas de Pavesa: los enemigos pegados se queman
  if (hasTrait(u, 'pavesa')) for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && dist(x.pos, u.pos) === 1)) addStatus(t, 'burn', 1, 1, ev);
  // Carga berserker: enemigo visible en línea recta → +1 PM
  if (hasTrait(u, 'carga') && s.units.some((t) => alive(t) && t.team !== u.team && !t.statuses.invis && (t.pos.x === u.pos.x || t.pos.y === u.pos.y) && hasLineOfSight(s, u.pos, t.pos))) { u.mp++; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 1 }); }
}

/** Efectos al dar un paso: Gravedad alterada (enemigos junto a una esfera) e Imparable (Bárbaro en Frenesí). */
function stepBlessings(s: CombatState, u: Unit, ev: GameEvent[]): void {
  if (!u.gravHit && u.mp > 0 && s.units.some((w) => alive(w) && w.team !== u.team && hasTrait(w, 'gravedad') && orbsOf(s, w).some((p) => dist(p, u.pos) <= 1))) {
    u.gravHit = true;
    u.mp--;
    ev.push({ t: 'drain', unit: u.id, ap: 0, mp: -1 });
  }
  if (u.statuses.frenzy && hasTrait(u, 'imparable'))
    for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && !x.rank && x.ai !== 'pillar' && dist(x.pos, u.pos) === 1 && !x.statuses.slow)) addStatus(t, 'slow', 1, 1, ev);
}

// ---------------------------------------------------------------------------
// v15: Arquitecto Rúnico (glifos, escudos) y Pistolero Arcano (cargador, disparos)
// ---------------------------------------------------------------------------

/** Daño plano de `owner` contra `t` fuera de su lanzamiento (glifos que explotan en otro turno). */
function ownerFlat(owner: Unit | undefined, t: Unit): number {
  if (!owner) return 0;
  const prev = castingSchool;
  castingSchool = owner.team === 'hero' ? schoolOf(owner.kind) : null;
  try { return dmgFlat(owner, t); } finally { castingSchool = prev; }
}

/** ¿Está `u` sobre o junto (también en diagonal) a uno de sus glifos? */
function nearOwnGlyph(s: CombatState, u: Unit): boolean {
  return (s.marks ?? []).some((m) => (m.kind === 'glyph' || m.kind === 'gravglyph') && m.owner === u.id && Math.max(Math.abs(m.pos.x - u.pos.x), Math.abs(m.pos.y - u.pos.y)) <= 1);
}

/** Pone un glifo del Arquitecto. Si ya hay un enemigo encima, se activa al momento. */
function placeGlyph(s: CombatState, u: Unit, at: Pos, sub: 'fulminante' | 'matriz', turns: number, dmg: number, ev: GameEvent[]): void {
  if (s.obstacles.includes(key(at)) || at.x < 0 || at.y < 0 || at.x >= s.w || at.y >= s.h) return;
  for (const old of marksAt(s, 'glyph', at).filter((m) => m.owner === u.id)) removeMark(s, old, ev);
  const g = addMark(s, { kind: 'glyph', sub, pos: at, team: u.team, turns: turns + (hasTrait(u, 'persistente2') ? 1 : 0), owner: u.id, max: GLYPH_MAX, dmg }, ev);
  const t = unitAt(s, at);
  if (t && alive(t) && t.team !== u.team) triggerGlyph(s, g, t, ev, false);
}

/** Activa un glifo sobre `t`: el fulminante explota (−1 PM y se gasta), la matriz quita 2 PA (y sigue). */
function triggerGlyph(s: CombatState, g: BoardMark, t: Unit, ev: GameEvent[], byEnemy: boolean, keep = false): void {
  const owner = g.owner === undefined ? undefined : getUnit(s, g.owner);
  ev.push({ t: 'markAdd', kind: 'pulse', at: { ...g.pos } });
  hurt(s, t, (g.dmg ?? 8) + ownerFlat(owner, t), ev, g.sub === 'matriz' ? 'matriz' : 'glifo');
  if (alive(t) && g.sub === 'fulminante') addStatus(t, 'slow', 1, owner && hasTrait(owner, 'gelidos') ? 2 : 1, ev);
  if (alive(t) && g.sub === 'matriz') { const n = landed(s, t, 2); if (n) { t.apMod -= n; ev.push({ t: 'drain', unit: t.id, ap: -n, mp: 0 }); } }
  // Blindaje rúnico: el Arquitecto gana 5 de escudo
  if (owner && alive(owner) && hasTrait(owner, 'blindaje') && (byEnemy || g.sub === 'fulminante')) { owner.shield += 5; ev.push({ t: 'shield', unit: owner.id, amount: 5 }); }
  if (g.sub === 'fulminante' && !keep) removeMark(s, g, ev);
}

/** Al empezar el turno de `u`: campo de inercia, glifo de gravedad y cercado de púas. */
function zoneTurnStart(s: CombatState, u: Unit, ev: GameEvent[]): void {
  const marks = s.marks ?? [];
  const inertia = marks.find((m) => m.kind === 'inertia' && same(m.pos, u.pos));
  if (inertia && u.ai !== 'pillar') {
    if (inertia.team === u.team) { u.mp++; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 1 }); }
    else if (u.mp > 0) { u.mp--; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: -1 }); }
  }
  const grav = marks.find((m) => m.kind === 'gravglyph' && m.team !== u.team && same(m.pos, u.pos));
  if (grav) {
    const owner = grav.owner === undefined ? undefined : getUnit(s, grav.owner);
    if (grav.c) stepToward(s, u, grav.c, ev);
    if (alive(u)) hurt(s, u, (grav.dmg ?? 10) + ownerFlat(owner, u), ev, 'gravedad');
  }
  const fence = alive(u) ? marks.find((m) => m.kind === 'fence' && m.team !== u.team && dist(m.pos, u.pos) === 1) : undefined;
  if (fence) { const owner = fence.owner === undefined ? undefined : getUnit(s, fence.owner); hurt(s, u, (fence.dmg ?? 12) + ownerFlat(owner, u), ev, 'cercado'); }
}

/** Reflejos de duelo: tiro rápido automático contra quien le ataca a distancia (una vez por ronda). */
function duelShot(s: CombatState, u: Unit, atk: Unit, ev: GameEvent[]): void {
  if (!hasTrait(u, 'duelo') || u.duelRound === s.round || !alive(u) || !alive(atk)) return;
  u.duelRound = s.round;
  ev.push({ t: 'resist', unit: u.id, what: 'Reflejos de duelo' });
  hurt(s, atk, 8 + ownerFlat(u, atk), ev, 'duelo');
}

/** Tras un disparo: rebote, cargador, Pólvora rápida y Gatillo fácil. */
function gunAfter(s: CombatState, u: Unit, def: SpellDef, main: Unit | undefined, targets: Unit[], fullMag: boolean, ev: GameEvent[]): void {
  if (def.ricochet && main && def.dmg && !s.over) {
    let from: Unit = main;
    const hit = new Set<Unit>([main]);
    for (let k = 0; k < (hasTrait(u, 'doblecanon') ? 2 : 1) && !s.over; k++) {
      const next = s.units.filter((x) => alive(x) && x.team !== u.team && !hit.has(x) && x.ai !== 'pillar' && !x.statuses.invis && dist(x.pos, from.pos) <= def.ricochet!).sort((a, b) => dist(a.pos, from.pos) - dist(b.pos, from.pos))[0];
      if (!next) break;
      ev.push({ t: 'flame', unit: u.id, from: { ...from.pos }, at: { ...next.pos } });
      hurt(s, next, randInt(s, def.dmg[0], def.dmg[1]) + dmgFlat(u, next), ev, def.id, { pierce: !!u.statuses.silver });
      hit.add(next);
      targets.push(next);
      from = next;
    }
  }
  // Bala explosiva: Disparo arcano con el cargador lleno salpica a los pegados al objetivo
  if (fullMag && def.id === 'g_disparo' && hasTrait(u, 'explosiva') && main && def.dmg)
    for (const t of s.units.filter((x) => alive(x) && x !== main && x.team !== u.team && dist(x.pos, main.pos) === 1)) { if (s.over) break; hurt(s, t, (randInt(s, def.dmg[0], def.dmg[1]) + dmgFlat(u, t) + MAG_FULL_FLAT) * 0.5, ev, def.id, { element: 'fire' }); }
  if (fullMag) {
    u.magazine = 0;
    if (hasTrait(u, 'polvora')) { u.mp += 2; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 2 }); }
  } else u.magazine = Math.min(MAG_MAX, (u.magazine ?? 0) + 1);
  // Gatillo fácil: rematar con un disparo devuelve 1 PA (una vez por turno)
  if (hasTrait(u, 'gatillo') && !u.gunKill && targets.some((t) => !alive(t) && t.team !== u.team)) { u.gunKill = true; u.ap++; ev.push({ t: 'drain', unit: u.id, ap: 1, mp: 0 }); }
}

/** Celdas del Glifo de gravedad (2×2 desde la casilla elegida). */
function square2Cells(s: CombatState, at: Pos): Pos[] {
  return [at, { x: at.x + 1, y: at.y }, { x: at.x, y: at.y + 1 }, { x: at.x + 1, y: at.y + 1 }].filter((p) => p.x < s.w && p.y < s.h && !s.obstacles.includes(key(p)));
}

/** Para el Disparo de gancho: hay algo a lo que engancharse en la casilla. */
export function grappleTarget(s: CombatState, at: Pos): boolean {
  return !!unitAt(s, at) || s.obstacles.includes(key(at)) || (s.braziers ?? []).includes(key(at));
}

const V15_SELF: Record<string, SelfSpecial> = {
  // Glifo fulminante
  glyph: (s, u, d, at, ev) => {
    const dmg = randInt(s, d.dmg![0], d.dmg![1]);
    placeGlyph(s, u, at, 'fulminante', 2, dmg, ev);
    // Red de glifos: otro glifo en una casilla libre pegada
    if (hasTrait(u, 'redglifos')) { const p = [{ x: at.x + 1, y: at.y }, { x: at.x - 1, y: at.y }, { x: at.x, y: at.y + 1 }, { x: at.x, y: at.y - 1 }].find((q) => isFree(s, q) && !marksAt(s, 'glyph', q).length); if (p) placeGlyph(s, u, p, 'fulminante', 2, dmg, ev); }
  },
  // Glifo de gravedad (2×2)
  gravglyph: (s, u, d, at, ev) => {
    for (const p of square2Cells(s, at)) addMark(s, { kind: 'gravglyph', sub: 'gravedad', pos: p, team: u.team, turns: 2 + (hasTrait(u, 'persistente2') ? 1 : 0), owner: u.id, dmg: randInt(s, d.dmg![0], d.dmg![1]), c: at }, ev);
  },
  // Pulsar rúnico: detona todos tus glifos
  pulsar: (s, u, d, _at, ev) => {
    const mine = (s.marks ?? []).filter((m) => (m.kind === 'glyph' || m.kind === 'gravglyph') && m.owner === u.id);
    for (const m of mine) {
      ev.push({ t: 'markAdd', kind: 'pulse', at: { ...m.pos } });
      for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && dist(x.pos, m.pos) <= 1)) { if (s.over) break; hurt(s, t, d.dmg![0] + dmgFlat(u, t), ev, d.id); }
      removeMark(s, m, ev);
    }
    const sh = Math.round(3 * mine.length * (hasTrait(u, 'mender') ? MENDER_MULT : 1));
    if (sh) { u.shield += sh; ev.push({ t: 'shield', unit: u.id, amount: sh }); }
  },
  // Cercado de púas: valla de 3 casillas perpendicular a la dirección del lanzador
  fence: (s, u, d, at, ev) => {
    const [dx, dy] = dirOf(u.pos, at);
    const px = dy, py = dx;
    for (const k of [-1, 0, 1]) {
      const p = { x: at.x + px * k, y: at.y + py * k };
      if (p.x < 0 || p.y < 0 || p.x >= s.w || p.y >= s.h || !isFree(s, p)) continue;
      s.obstacles.push(key(p));
      addMark(s, { kind: 'fence', pos: p, team: u.team, turns: 2, owner: u.id, dmg: d.dmg![0] }, ev);
    }
  },
  // Campo de inercia: 3×3 alrededor del lanzador
  inertia: (s, u, _d, at, ev) => {
    // centrado en la casilla elegida (alcance 2-5)
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const p = { x: at.x + dx, y: at.y + dy };
      if (p.x < 0 || p.y < 0 || p.x >= s.w || p.y >= s.h || s.obstacles.includes(key(p))) continue;
      addMark(s, { kind: 'inertia', pos: p, team: u.team, turns: 2, owner: u.id }, ev);
    }
  },
  // Sobrecarga defensiva: el escudo se convierte en daño a los enemigos pegados
  overload: (s, u, _d, _at, ev) => {
    const sh = u.shield;
    if (sh <= 0) { ev.push({ t: 'resist', unit: u.id, what: 'Sin escudo que convertir' }); return; }
    u.shield = 0;
    const dmg = Math.min(50, sh * 4);
    ev.push({ t: 'markAdd', kind: 'pulse', at: { ...u.pos } });
    for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && Math.max(Math.abs(x.pos.x - u.pos.x), Math.abs(x.pos.y - u.pos.y)) <= 1)) { if (s.over) break; hurt(s, t, dmg, ev, 'r_sobrecarga'); }
  },
  // Matriz de distorsión: glifo mayor 3 turnos
  matrix: (s, u, d, at, ev) => placeGlyph(s, u, at, 'matriz', 3, d.dmg![0], ev),
  // Ciudadela de cristal: escudo, inmunidad y glifos alrededor
  citadel: (s, u, d, _at, ev) => {
    const sh = Math.round(25 * (hasTrait(u, 'mender') ? MENDER_MULT : 1));
    u.shield += sh;
    ev.push({ t: 'shield', unit: u.id, amount: sh });
    addStatus(u, 'immune', 1, 1, ev);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const p = { x: u.pos.x + dx, y: u.pos.y + dy };
      if (p.x >= 0 && p.y >= 0 && p.x < s.w && p.y < s.h && !s.obstacles.includes(key(p)) && !(unitAt(s, p)?.team === u.team)) placeGlyph(s, u, p, 'fulminante', 2, randInt(s, d.dmg![0], d.dmg![1]), ev);
    }
  },
  // Recarga acrobática: cargador lleno (el PM ya lo dio selfMp)
  reload: (_s, u, _d, _at, ev) => {
    u.magazine = MAG_MAX;
    ev.push({ t: 'resist', unit: u.id, what: '¡Cargador lleno!' });
    if (hasTrait(u, 'polvora')) { u.mp += 2; ev.push({ t: 'drain', unit: u.id, ap: 0, mp: 2 }); }
  },
  // Cortina de humo: nube en tu casilla y las 4 de alrededor hasta tu próximo turno
  smoke: (s, u, _d, _at, ev) => {
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const p = { x: u.pos.x + dx, y: u.pos.y + dy };
      if (p.x < 0 || p.y < 0 || p.x >= s.w || p.y >= s.h || s.obstacles.includes(key(p))) continue;
      addMark(s, { kind: 'smoke', pos: p, team: u.team, turns: 1, owner: u.id }, ev);
    }
    addStatus(u, 'smoke', 1, 1, ev);
  },
  // Disparo de gancho: atrae al enemigo normal; con muros, braseros o enemigos grandes, te arrastras tú
  grapple: (s, u, _d, at, ev) => {
    const t = unitAt(s, at);
    if (t && t.team !== u.team && !t.rank && t.ai !== 'boss' && t.ai !== 'pillar') {
      for (let i = 0; i < 6 && alive(t) && dist(t.pos, u.pos) > 1; i++) { const before = key(t.pos); stepToward(s, t, u.pos, ev); if (key(t.pos) === before) break; }
      return;
    }
    const cell = dashCell(s, u, at);
    if (!cell) { ev.push({ t: 'resist', unit: u.id, what: 'No hay hueco junto al objetivo' }); return; }
    if (!same(cell, u.pos)) { u.pos = { ...cell }; ev.push({ t: 'move', unit: u.id, path: [{ ...cell }] }); springSnare(s, u, ev); stepOn(s, u, ev); }
  },
};
for (const [k, f] of Object.entries(V15_SELF)) SELF_SPECIALS[k] = f;

// Barrera compartida: el Arquitecto también gana escudo al proteger a un aliado
TARGET_SPECIALS.barrier = (_s, u, _d, _at, main, _t, _h, ev) => {
  if (main && main !== u && hasTrait(u, 'compartida')) { const sh = Math.round(6 * (hasTrait(u, 'mender') ? MENDER_MULT : 1)); u.shield += sh; ev.push({ t: 'shield', unit: u.id, amount: sh }); }
};
TARGET_SPECIALS.archshot = (s, u, _d, at, _m, _t, _h, ev) => {
  // Disparo arquitectónico: activa un glifo tuyo de la casilla (a su alrededor) sin gastarlo
  const g = marksAt(s, 'glyph', at).find((m) => m.owner === u.id);
  if (!g) return;
  for (const t of s.units.filter((x) => alive(x) && x.team !== u.team && dist(x.pos, at) <= 1)) { if (s.over) break; triggerGlyph(s, g, t, ev, false, true); }
};

/** Daño extra del Corte de Guadaña: +3 por turno de carga (máx. 3) y +1 cada 5 almas del combate (máx. +3). */
export function scytheBonus(u: Unit): number {
  return 3 * Math.min(3, u.scytheCharge ?? 0) + Math.min(3, Math.floor((u.soulsFight ?? 0) / 5));
}

// ---------------------------------------------------------------------------
// v13 terreno: abismos y braseros
// ---------------------------------------------------------------------------

/** Cae al abismo: los normales y los héroes mueren; élites y jefes reciben 20 y vuelven a una casilla libre cercana. */
function fallInto(s: CombatState, u: Unit, pit: Pos, ev: GameEvent[]): void {
  ev.push({ t: 'push', unit: u.id, to: { ...pit } });
  ev.push({ t: 'resist', unit: u.id, what: '¡Cae al abismo!' });
  if (u.rank || u.ai === 'boss' || u.ai === 'pillar') {
    hurt(s, u, 20, ev, 'abismo', { pierce: true });
    const back = [...reachable(s, u.pos, 6, true).cost.keys()].map((k) => { const [x, y] = k.split(',').map(Number) as [number, number]; return { x, y }; }).filter((p) => isFree(s, p)).sort((a, b) => dist(a, pit) - dist(b, pit))[0];
    if (back) { u.pos = back; ev.push({ t: 'blink', unit: u.id, to: { ...back } }); }
    return;
  }
  u.shield = 0;
  delete u.undying;
  hurt(s, u, u.hp + 999, ev, 'abismo', { pierce: true });
}

/** Rompe un brasero: deja una línea de fuego de 4 casillas en la dirección del golpe (3 turnos; quema 2 turnos). */
export function breakBrazier(s: CombatState, at: Pos, dir: [number, number], ev: GameEvent[]): void {
  const k = key(at);
  if (!(s.braziers ?? []).includes(k)) return;
  s.braziers = s.braziers!.filter((x) => x !== k);
  s.obstacles = s.obstacles.filter((x) => x !== k);
  ev.push({ t: 'markAdd', kind: 'pulse', at: { ...at } });
  const [dx, dy] = dir[0] || dir[1] ? dir : [1, 0];
  s.fire ??= {};
  for (let i = 0; i <= 4; i++) {
    const p = { x: at.x + dx * i, y: at.y + dy * i };
    if (!inBoundsPos(s, p) || s.obstacles.includes(key(p))) break;
    s.fire[key(p)] = 3;
    const t = unitAt(s, p);
    if (t && alive(t)) addStatus(t, 'burn', 2, 1, ev);
  }
}
const inBoundsPos = (s: CombatState, p: Pos): boolean => p.x >= 0 && p.y >= 0 && p.x < s.w && p.y < s.h;

/** Si un hechizo de daño alcanza un brasero (en su casilla objetivo, su línea o su área), lo rompe. */
function hitBraziers(s: CombatState, u: Unit, def: SpellDef, at: Pos, ev: GameEvent[]): void {
  if (!def.dmg || !(s.braziers ?? []).length) return;
  const cells: Pos[] = [at];
  if (def.line) cells.push(...lineCells(u.pos, at));
  if (def.cone) cells.push(...coneCells(u.pos, at, def.cone));
  if (def.area) for (const k of [...s.braziers!]) { const [x, y] = k.split(',').map(Number) as [number, number]; if (dist({ x, y }, at) <= def.area) cells.push({ x, y }); }
  for (const p of cells) if ((s.braziers ?? []).includes(key(p))) breakBrazier(s, p, dirOf(u.pos, p), ev);
}

/** Primitivas del motor que usan los efectos rúnicos (core/combat/runefx.ts). */
/**
 * RDA 1.0.05 · Golpe directo de una habilidad con resolución propia (Zorro, Carcelero, Arquero, Bárbaro y Acechador).
 * Mientras se resuelve, las primitivas `hit` de esas clases leen de aquí lo que añaden runas y mejoras al golpe (crítico,
 * elemento, armadura ignorada) y anotan a quién alcanzó; al acabar se aplican estados, robo de vida y efectos de runa con
 * las mismas funciones que el resto de héroes. Los golpes secundarios de la clase no cuentan: no disparan runas.
 */
interface ClassStrike { u: Unit; def: SpellDef; hits: Map<Unit, { at: Pos; raw: number; shield: number; got: number }> }
let striking: ClassStrike | null = null;
const strikeDef = (u: Unit, source: string, direct?: boolean): SpellDef | undefined =>
  direct && striking?.u === u && striking.def.id === source ? striking.def : undefined;
function noteStrike(t: Unit, at: Pos, raw: number, shield: number, ev: GameEvent[], start: number): void {
  let got = 0, landedHit = false;
  for (const e of ev.slice(start)) if (e.t === 'damage' && e.unit === t.id && e.source === striking!.def.id && e.amount + e.absorbed > 0) { got += e.amount; landedHit = true; }
  if (landedHit && !striking!.hits.has(t)) striking!.hits.set(t, { at, raw, shield, got });
}
/** Resuelve `run` y después runas, estados y robo de vida de sus golpes. Devuelve el índice del primer evento añadido. */
function classStrike(s: CombatState, u: Unit, def: SpellDef | undefined, at: Pos, from: Pos, ev: GameEvent[], run: () => void): number {
  if (!def?.dmg) { run(); return ev.length; }
  const previous = striking, own: ClassStrike = { u, def, hits: new Map() }, origin = { ...from };
  const foes = s.units.filter((x) => alive(x) && x.team !== u.team);
  striking = own;
  try { run(); } finally { striking = previous; }
  const settled = ev.length, targets = [...own.hits.keys()];
  if (!targets.length || !alive(u)) return settled;
  let dealt = 0;
  for (const [t, hit] of own.hits) {
    dealt += hit.got;
    if (s.over) continue;
    onRuneHit(s, u, t, def, hit.got, FX, ev, hit.shield);
    applyStatuses(s, u, t, def, ev);
  }
  if (def.lifesteal && dealt > 0) heal(u, dealt * def.lifesteal, ev);
  if (def.runeFx?.length && !s.over) {
    const main = targets.find((t) => same(own.hits.get(t)!.at, at)) ?? targets[0]!;
    const { reset } = afterRuneCast(s, u, def, at, main, targets, own.hits.get(main)!.raw, foes.filter((x) => !alive(x)), FX, ev,
      { from: origin, cells: [...own.hits].map(([t, h]) => ({ ...(alive(t) ? t.pos : h.at) })) });
    const slot = u.spells.find((x) => x.id === def.id);
    if (reset && slot && !slot.free && alive(u)) { slot.uses = 0; slot.free = true; slot.cd = 0; ev.push({ t: 'reset', unit: u.id, spell: def.id }); }
  }
  return settled;
}

const FX: FxCtx = {
  hurt: (s, u, raw, ev, source, opts) => hurt(s, u, raw, ev, source, opts),
  addStatus: (u, kind, turns, stacks, ev) => addStatus(u, kind, turns, stacks, ev),
  heal: (u, amount, ev) => heal(u, amount, ev),
};
const TCTX: TacticalContext = {
  hit: (s,u,t,raw,source,ev,opts={}) => {
    const previous=casting, school=castingSchool;
    casting=u.id; castingSchool=u.team==='hero' ? schoolOf(u.kind) : null;
    try {
      const start=ev.length, d=strikeDef(u,source,opts.direct), chance=u.crit+(d?.crit??0), shield=t.shield;
      const base=raw+(opts.direct?dmgFlat(u,t):0);
      const ownCast=relicCasting?.caster===u;
      const hit=opts.direct&&u.team!==t.team&&u.relics?.length?directRelicHit(u,t,base,b=>rand(s)*100<chance+b,ownCast&&t.id===relicCasting?.primary,ownCast):undefined;
      const crit=hit?.crit??(!!opts.direct && chance>0 && rand(s)*100<chance);
      const full=hit?.raw??(base+(crit?critFlat(u):0)), at={...t.pos};
      hurt(s,t,full,ev,source,
        {crit,pierce:opts.pierce,element:d?.element,armorFlat:d?.armorIgnore,secondary:!opts.direct,relicDirect:!!opts.direct});
      if(d)noteStrike(t,at,full,shield,ev,start);
      return ev.slice(start).reduce((sum,e)=>e.t==='damage' && e.unit===t.id && e.source===source ? sum+e.amount+e.absorbed : sum,0);
    } finally { casting=previous; castingSchool=school; }
  },
  status: (u,kind,turns,stacks,ev) => {
    const before=u.statuses[kind];
    addStatus(u,kind,turns,stacks,ev);
    return u.statuses[kind]!==before;
  },
  heal,
  walk: (s, u, to, ev, onFoot) => {
    const index = ev.length;
    if(onFoot&&!same(u.pos,to))relicWalk(u,1);
    MCTX.walk(s, u, to, ev);
    if (onFoot) ev[index] = { t: 'move', unit: u.id, path: [{ ...to }], walk: true };
  },
  shift: (s,u,dx,dy,cells,ev) => {
    for (let i=0;i<cells && alive(u) && !s.over;i++) {
      const to={x:u.pos.x+dx,y:u.pos.y+dy};
      if (!isFree(s,to)) break;
      ashLeave(s, u, to, ev);
      u.pos=to; ev.push({t:'push',unit:u.id,to});
      if (springSnare(s,u,ev) || stepOn(s,u,ev)) break;
    }
  },
};

const MCTX: MutationContext = {
  hit: (s, u, t, source, raw, ev, armor, direct) => {
    const previous = casting, school = castingSchool;
    casting = u.id;
    castingSchool = u.team === 'hero' ? schoolOf(u.kind) : null;
    try {
      // VS.HERO.01: +4 de Brazos y el porcentaje de Avatar (con la vida del momento) en cada golpe a un enemigo
      const base=mutationDamage(u,t,raw+(direct?dmgFlat(u,t):0));
      const d=strikeDef(u,source,direct), chance=u.crit+(d?.crit??0), shield=t.shield, at={...t.pos};
      const ownCast=relicCasting?.caster===u;
      const hit=direct&&u.team!==t.team&&u.relics?.length?directRelicHit(u,t,base,b=>rand(s)*100<chance+b,ownCast&&t.id===relicCasting?.primary,ownCast):undefined;
      const crit = hit?.crit??(!!direct && chance > 0 && rand(s) * 100 < chance);
      const start = ev.length, full = hit?.raw??(base+(crit?critFlat(u):0));
      hurt(s, t, full, ev, source, { crit, armorFlat: armor, element: d?.element,relicDirect:!!direct });
      let landedHit = false;
      for (const e of ev.slice(start)) {
        if (e.t !== 'damage' || e.unit !== t.id || e.source !== source || e.amount + e.absorbed <= 0) continue;
        e.at ??= { ...t.pos };
        landedHit = true;
      }
      if (d) noteStrike(t, at, full, shield, ev, start);
      // Pasiva del Bárbaro: 4 PV por golpe válido a un enemigo (una vez por golpe; curar no golpea, así que no se encadena)
      if (landedHit && alive(u) && healsOnHit(u, t)) heal(u, MUTATION_META.hitHeal, ev);
      return landedHit;
    } finally { casting = previous; castingSchool = school; }
  },
  heal,
  bleed: (u, turns, ev) => addStatus(u, 'bleed', turns, 1, ev),
  walk: (s, u, to, ev) => {
    if(!same(u.pos,to))relicMoved(u);
    u.pos = { ...to };
    ev.push({ t: 'blink', unit: u.id, to: { ...to } });
    stepBlessings(s, u, ev);
    if (s.marks?.some((m) => m.kind === 'node')) circuitStep(s, u, to, CCTX, ev);
    if (!alive(u) || s.over) return;
    if (s.traps.includes(key(to))) { ev.push({ t: 'trap', unit: u.id }); hurt(s, u, TRAP_DMG, ev, 'trap', { pierce: true }); }
    if (alive(u) && !s.over && !springSnare(s, u, ev)) stepOn(s, u, ev);
  },
  slide: (s, u, dx, dy, ev) => { pushDir(s, u, dx, dy, 1, ev); },
};

const ECTX: ShadowContext = {
  defOf: (u, id) => (u.spells.some((x) => x.id === id) ? spellOf(u, id) : undefined),
  strike: (s, u, id, at, from, ev, run) => { classStrike(s, u, u.spells.some((x) => x.id === id) ? spellOf(u, id) : undefined, at, from, ev, run); },
  hit: (s, u, t, origin, attack, bonus, ev) => {
    const isBonus = attack.spell === 'emboscada';
    const threshold = (u.crit + (attack.crit ?? 0)) * (attack.critMul ?? 1);
    const roll=!isBonus&&(threshold>0||u.relics?.length)?rand(s)*100:100;
    const base=isBonus?bonus:randInt(s,attack.damage[0],attack.damage[1])+dmgFlat(u,t,bonus);
    const ownCast=relicCasting?.caster===u;
    const hit=!isBonus&&u.team!==t.team&&u.relics?.length?directRelicHit(u,t,base,b=>roll<threshold+b,ownCast&&t.id===relicCasting?.primary,ownCast):undefined;
    const crit=hit?.crit??(!isBonus&&roll<threshold);
    const raw=hit?.raw??(base+(crit?critFlat(u):0));
    const start = ev.length, d = strikeDef(u, attack.spell, !isBonus), shield = t.shield, cell = { ...t.pos };
    hurt(s, t, raw, ev, attack.spell, { element: d?.element ?? 'shadow', origin, crit, armorFlat: isBonus ? undefined : attack.armorIgnore,relicDirect:!isBonus });
    let hitLanded = false;
    for (const e of ev.slice(start)) {
      if (e.t !== 'damage' || e.unit !== t.id || e.source !== attack.spell) continue;
      e.at ??= { ...t.pos };
      hitLanded = true;
    }
    if (d) noteStrike(t, cell, raw, shield, ev, start);
    if (hitLanded && attack.bleed && alive(t)) addStatus(t, 'bleed', attack.bleed, 1, ev);
    return hitLanded ? 1 : 0;
  },
  walk: (s, u, at, ev) => {
    u.pos = { ...at };
    ev.push({ t: 'blink', unit: u.id, to: { ...at } });
    if (!springSnare(s, u, ev)) stepOn(s, u, ev);
  },
};

/** Primitivas del motor para el tambor del Pistolero 2.0 (core/combat/drum.ts). */
const DCTX: DrumCtx = {
  hurt: (s, u, raw, ev, source, opts) => specialRelicHit(s,u,raw,ev,source,source==='fusion'||source==='ultima',opts),
  addStatus: (u, kind, turns, stacks, ev) => addStatus(u, kind, turns, stacks, ev),
  walk: (s, u, p, ev) => { if(!same(u.pos,p))relicWalk(u,1);ashLeave(s, u, p, ev); u.pos = { ...p }; return springSnare(s, u, ev) || stepOn(s, u, ev); },
  defOf: (u, id) => (u.spells.some((x) => x.id === id) ? spellOf(u, id) : undefined),
};
/** Primitivas del motor para las esferas de la Tejedora 2.0 (core/combat/astral.ts). */
const ACTX: AstralCtx = {
  hurt: (s, u, raw, ev, source) => specialRelicHit(s,u,raw,ev,source,['impulso','colapso','singularidad','fragmentacion'].includes(source)),
  stepToward: (s, t, to, ev) => stepToward(s, t, to, ev),
  defOf: (u, id) => (u.spells.some((x) => x.id === id) ? spellOf(u, id) : undefined),
};
/** Primitivas del motor para los circuitos del Arquitecto 2.0 (core/combat/circuits.ts). */
const CCTX: CircuitCtx = {
  hurt: (s, u, raw, ev, source, opts) => specialRelicHit(s,u,raw,ev,source,!!opts?.relicDirect,opts),
  addStatus: (u, kind, turns, stacks, ev) => addStatus(u, kind, turns, stacks, ev),
  stepToward: (s, t, to, ev) => stepToward(s, t, to, ev),
  defOf: (u, id) => (u.spells.some((x) => x.id === id) ? spellOf(u, id) : undefined),
};
