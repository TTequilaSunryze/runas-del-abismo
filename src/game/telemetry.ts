// Telemetría de combate (Fase 1.1): diagnóstico de ritmo y equilibrio para el creador.
//
// Este módulo es PURO: no toca el almacenamiento, ni la red, ni el RNG, ni modifica el estado del combate.
// Solo lee el estado y los eventos que el motor ya emite y construye un registro por combate:
//  - `CombatTelemetry`: registro del ANFITRIÓN (único y autoritativo; los clientes no lo escriben).
//  - `PerspectiveTelemetry`: lo que ve cada jugador con su reloj local (esperas, sus turnos, animaciones).
// Los registros no llevan datos personales: los héroes son puestos (P1…P4) y clase; la partida, un hash.
//
// El reloj se inyecta (`Clock`, monotónico: performance.now en el navegador). Con `null` (simulaciones)
// todos los tiempos quedan a null: el tiempo de CPU de una simulación no es la duración de una partida humana.

import { SPELLS } from '../core/classes/spells';
import { apCost, castProblem, spellOf } from '../core/combat/engine';
import type { CombatState, GameEvent, Unit } from '../core/state';
import { ENEMY_SCALING } from '../core/tuning';
import type { RunState } from './run';
import { paceLabel, paceOf } from './pace';

export const TELEMETRY_VERSION = 1;
/** Reloj monotónico en milisegundos (null = sin tiempos: simulación). */
export type Clock = () => number;
/** Un hueco mayor que este entre dos observaciones se trata como juego suspendido/cerrado: no cuenta como tiempo activo. */
export const GAP_MAX_MS = 5 * 60 * 1000;
/** Tope de muestras por lista (los registros viven en localStorage: deben ser pequeños). */
const MAX_SAMPLES = 80;

// ---------------------------------------------------------------------------------------------------------
// Experimentos de equilibrio (multiplicador plano de vida de los enemigos)
// ---------------------------------------------------------------------------------------------------------

export type ExperimentId = 'A' | 'B' | 'C';
/** A es la configuración oficial (y siempre la predeterminada). */
export const EXPERIMENTS: Readonly<Record<ExperimentId, { flatHp: number; label: string }>> = {
  A: { flatHp: 2.75, label: 'A · oficial (×2,75)' },
  B: { flatHp: 2.2, label: 'B · ×2,20 (−20 %)' },
  C: { flatHp: 1.925, label: 'C · ×1,925 (−30 %)' },
};
export const isExperimentId = (x: unknown): x is ExperimentId => x === 'A' || x === 'B' || x === 'C';
/** Valor oficial, capturado al cargar el módulo (antes de cualquier experimento). */
export const OFFICIAL_FLAT_HP: number = ENEMY_SCALING.flatHp;

/** Experimento fijado en una expedición (vive en RunState.exp: viaja con la partida y sobrevive a la reanudación). */
export interface RunExperiment { id: ExperimentId; flatHp: number; lab?: boolean }

/** Lee el experimento guardado en una partida. Un id desconocido o un valor que no cuadra con el catálogo se normaliza al catálogo. */
export function experimentOf(run: Pick<RunState, 'exp'> | null | undefined): RunExperiment | null {
  const e = run?.exp as Partial<RunExperiment> | undefined;
  if (!e || !isExperimentId(e.id) || e.id === 'A') return null;
  return { id: e.id, flatHp: EXPERIMENTS[e.id].flatHp, ...(e.lab ? { lab: true } : {}) };
}

/**
 * Pone ENEMY_SCALING.flatHp según la partida: el de su experimento, o el oficial si no tiene.
 * Es idempotente y se llama en cada cambio de estado; así una partida experimental nunca se construye con otro
 * valor (ni al reanudarla) y cualquier partida sin experimento vuelve al oficial. Devuelve el valor aplicado.
 */
export function applyRunExperiment(run: Pick<RunState, 'exp'> | null | undefined): number {
  const v = experimentOf(run)?.flatHp ?? OFFICIAL_FLAT_HP;
  if (ENEMY_SCALING.flatHp !== v) ENEMY_SCALING.flatHp = v;
  return v;
}
/** Vuelve al valor oficial (al salir de una partida o del entorno experimental). */
export function restoreOfficialScaling(): void { ENEMY_SCALING.flatHp = OFFICIAL_FLAT_HP; }

// ---------------------------------------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------------------------------------

/** Hash FNV-1a de 32 bits en hexadecimal (identificadores anónimos y estables). */
export function hash32(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
const push = (list: number[], v: number): void => { if (list.length < MAX_SAMPLES) list.push(Math.round(v)); };
const inc = (r: Record<string, number>, k: string, n = 1): void => { r[k] = (r[k] ?? 0) + n; };

/** Fuentes de daño de estados (sin dueño en el evento: no se pueden atribuir con fiabilidad). */
const STATUS_SOURCES = new Set(['burn', 'poison', 'bleed', 'condena']);
/** Fuentes del entorno o del propio combate (muerte súbita, trampas, presagios). */
const ENV_SOURCES = new Set(['abismo', 'trap', 'omen']);
/** Réplicas (ecos rúnicos, Sombra). */
const ECHO_SOURCES = new Set(['eco', 'eco_runa', 'sombra']);

// ---------------------------------------------------------------------------------------------------------
// Registros
// ---------------------------------------------------------------------------------------------------------

/** Por qué se acabó un turno (lo dice la sesión; sin etiqueta = el jugador o la IA terminaron normalmente). */
export type EndTag = 'timeout' | 'skip';

export interface HeroTelemetry {
  /** puesto anónimo (P1…P4) y clase */
  seat: string;
  cls: string;
  /** turnos jugados (no cuenta los saltados por aturdimiento ni el turno cortado por el final del combate) */
  turns: number;
  /** turnos sin ninguna acción (ni mover ni lanzar) */
  noAction: number;
  /** turnos con acciones pero sin efecto observable (daño, cura, escudo, estado, empuje, invocación…); incluye moveOnly */
  noImpact: number;
  /** turnos en los que solo se movió */
  moveOnly: number;
  /** turnos terminados por el reloj (60 s) o pasados por el anfitrión */
  autoEnded: number;
  /** turnos perdidos por aturdimiento u otro estado */
  skipped: number;
  /** tiempos (ms, reloj del anfitrión). null en simulaciones. */
  turnMs: number[] | null;
  firstActionMs: number[] | null;
  /** espera entre el final de un turno propio y el comienzo del siguiente (reloj del anfitrión) */
  waitMs: number[] | null;
  /** recursos que quedaban al terminar el turno (suma de todos los turnos medidos) */
  apLeft: number;
  mpLeft: number;
  /** turnos medidos para apLeft/mpLeft/habilidades */
  endSamples: number;
  turnsWithApLeft: number;
  /** habilidades pagables (PA, espera, usos) y realmente utilizables (con objetivo válido, alcance y visión) al terminar */
  affordableAtEnd: number;
  usableAtEnd: number;
  turnsWithUsable: number;
  /** daño infligido a enemigos: efectivo (vida quitada), por invocaciones y por réplicas; exceso (rematar de más) */
  dmgDirect: number;
  dmgSummon: number;
  dmgEcho: number;
  overkill: number;
  /** daño que se comió el escudo de los enemigos */
  dmgIntoShield: number;
  /** daño a objetivos de jefe y pilares (ya incluido en los totales) */
  dmgObjectives: number;
  /** daño a su propio bando */
  friendlyFire: number;
  /** daño recibido (vida) y absorbido por su escudo */
  dmgTaken: number;
  absorbedTaken: number;
  /** curación efectiva dada y recibida (los eventos ya vienen sin exceso) */
  healDone: number;
  healReceived: number;
  /** escudo generado (dado a cualquiera) y recibido */
  shieldGiven: number;
  shieldReceived: number;
  kills: number;
  falls: number;
  /** usos de cada habilidad (id estable) */
  casts: Record<string, number>;
}

export interface CombatRecord {
  v: number;
  /** id estable: partida + sala + semilla del combate (o huella si no hay semilla) */
  id: string;
  source: 'host' | 'sim';
  mode: 'run' | 'daily' | 'lab' | 'arena' | 'sim';
  /** hash anónimo de la expedición */
  run: string;
  /** día (AAAA-MM-DD) en que empezó el combate */
  day: string;
  status: 'open' | 'win' | 'lose' | 'abandon';
  players: number;
  zone: number;
  step: number;
  fight: number;
  kind: string;
  asc: number;
  mods: string[];
  abyss: boolean;
  /** semilla original del combate y de la partida (null si la partida es anterior a seed0: no se inventan) */
  seed: number | null;
  runSeed: number | null;
  exp: ExperimentId;
  /** Fase 1.2: perfil de ritmo ('' oficial, 'map', 'tempo' o 'map+tempo') */
  pace?: string;
  flatHp: number;
  balance: { src: string; t: number; size: number; hash: string } | null;
  rounds: number;
  /** tiempos (ms, reloj monotónico del anfitrión; null = no medible) */
  deployMs: number | null;
  activeMs: number | null;
  roundMs: number[] | null;
  /** veces que se reanudó (recarga, reconexión del anfitrión) y huecos largos descartados */
  resumed: number;
  gaps: number;
  enemies: number;
  enemiesKilled: number;
  objectivesBroken: number;
  heroes: HeroTelemetry[];
  enemyTurns: number;
  enemyTurnMs: number[] | null;
  /** turnos de unidades de la IA del bando de los héroes (aliados, invocaciones) */
  allyTurns: number;
  allyTurnMs: number[] | null;
  /** daño sin atribuir a un héroe concreto */
  unattributed: { statusToEnemies: number; statusToHeroes: number; env: number; allies: number };
  /** daño de los enemigos a los héroes (directo, incluye el absorbido) */
  enemyDmg: number;
  enemyCasts: number;
}

export interface PerspectiveRecord {
  v: number;
  /** id del combate + «:p:» + papel (h = anfitrión, c = cliente) */
  id: string;
  combat: string;
  role: 'host' | 'client';
  day: string;
  status: 'open' | 'win' | 'lose' | 'abandon';
  seat: string;
  cls: string;
  players: number;
  zone: number;
  kind: string;
  exp: ExperimentId;
  pace?: string;
  myTurns: number;
  myTurnMs: number[];
  firstActionMs: number[];
  waitMs: number[];
  /** animaciones (estimación del tablero): tandas, ms totales y máximo, y solapes con la tanda siguiente */
  anim: { batches: number; estMs: number; maxMs: number; overlaps: number; overlapMs: number };
  resumed: number;
  gaps: number;
}

function newHero(seat: string, cls: string, timed: boolean): HeroTelemetry {
  return {
    seat, cls, turns: 0, noAction: 0, noImpact: 0, moveOnly: 0, autoEnded: 0, skipped: 0,
    turnMs: timed ? [] : null, firstActionMs: timed ? [] : null, waitMs: timed ? [] : null,
    apLeft: 0, mpLeft: 0, endSamples: 0, turnsWithApLeft: 0, affordableAtEnd: 0, usableAtEnd: 0, turnsWithUsable: 0,
    dmgDirect: 0, dmgSummon: 0, dmgEcho: 0, overkill: 0, dmgIntoShield: 0, dmgObjectives: 0, friendlyFire: 0,
    dmgTaken: 0, absorbedTaken: 0, healDone: 0, healReceived: 0, shieldGiven: 0, shieldReceived: 0, kills: 0, falls: 0, casts: {},
  };
}

// ---------------------------------------------------------------------------------------------------------
// Contexto e identificadores
// ---------------------------------------------------------------------------------------------------------

/** Héroes «de verdad» (con dueño y sin invocador), en el orden de c.units: así el puesto es el mismo en todos los equipos. */
export function heroUnits(c: CombatState): Unit[] {
  return c.units.filter((u) => u.team === 'hero' && u.owner !== null && u.summoner === undefined);
}
/** Puesto (P1…) de cada unidad de héroe y de sus invocaciones. */
export function seatMap(c: CombatState): Map<number, string> {
  const m = new Map<number, string>();
  heroUnits(c).forEach((u, i) => m.set(u.id, `P${i + 1}`));
  for (const u of c.units) if (u.summoner !== undefined && m.has(u.summoner)) m.set(u.id, m.get(u.summoner)!);
  return m;
}

/** Id estable de un combate: no cambia al recargar, reconectar o reanudar. */
export function combatId(run: Pick<RunState, 'code' | 'seed0' | 'zone' | 'step' | 'fight' | 'kind'> | null, c: CombatState): string {
  const base = run ? `${run.code}|${run.seed0 ?? 'x'}|${run.zone}|${run.step}|${run.fight}|${run.kind}` : 'solo';
  // sin semilla guardada (partidas de antes de seed0) se usa una huella fija del montaje (unidades y obstáculos iniciales)
  const fp = c.seed0 !== undefined ? `s${c.seed0}` : `f${hash32(`${c.w}x${c.h}|${c.obstacles.join(';')}|${c.units.map((u) => `${u.kind}@${u.id}`).join(';')}`)}`;
  return `c_${hash32(base)}_${fp}`;
}

export interface TelemetryContext {
  mode: CombatRecord['mode'];
  balance?: CombatRecord['balance'];
  /** fecha (para el campo day); por defecto, hoy */
  day?: string;
}

const today = (): string => new Date().toISOString().slice(0, 10);

function modeOf(run: RunState | null): CombatRecord['mode'] {
  if (!run) return 'sim';
  if (run.flags.includes('training')) return 'lab';
  if (run.arena) return 'arena';
  return run.daily ? 'daily' : 'run';
}

// ---------------------------------------------------------------------------------------------------------
// Disponibilidad de habilidades al terminar el turno
// ---------------------------------------------------------------------------------------------------------

/**
 * Habilidades pagables (no en espera, con usos y PA/Furia suficientes) y utilizables (además, con al menos una
 * casilla del tablero sobre la que `castProblem` no pone pegas: alcance, objetivo, línea de visión y restricciones),
 * desde la casilla actual y sin moverse. Los consumibles (con cargas) no cuentan: no gastan PA.
 * Solo lee el estado (castProblem y apCost son consultas puras).
 */
export function spellAvailability(s: CombatState, u: Unit): { affordable: string[]; usable: string[] } {
  const affordable: string[] = [], usable: string[] = [];
  for (const slot of u.spells) {
    const base = SPELLS[slot.id];
    if (!base || slot.charges !== undefined) continue;
    const def = spellOf(u, slot.id) ?? base;
    if (slot.cd > 0) continue;
    if (def.perTurn && (slot.uses ?? 0) >= def.perTurn) continue;
    if (u.ap < apCost(u, slot.id, s)) continue;
    if (def.furyCost && (u.fury ?? 0) < def.furyCost) continue;
    affordable.push(slot.id);
    let ok = false;
    for (let y = 0; y < s.h && !ok; y++) for (let x = 0; x < s.w && !ok; x++) if (castProblem(s, u, base, { x, y }) === null) ok = true;
    if (ok) usable.push(slot.id);
  }
  return { affordable, usable };
}

// ---------------------------------------------------------------------------------------------------------
// Registro del anfitrión
// ---------------------------------------------------------------------------------------------------------

interface OpenTurn {
  unit: number;
  key: string;
  start: number | null;
  actions: number;
  casts: number;
  moves: number;
  impact: boolean;
  firstAction: number | null;
  skipped: boolean;
  tag?: EndTag;
  /** recursos y habilidades guardados justo antes de terminar (si la sesión avisó) */
  end?: { ap: number; mp: number; affordable: number; usable: number };
  /** turno abierto al empezar o reanudar el registro (sin evento «turn» visto): si llega su evento, se sustituye */
  implicit?: boolean;
}

/**
 * Registro de un combate, alimentado con cada tanda de eventos en el orden en que el motor los produce.
 * Lleva el actor del turno y el último lanzador para atribuir el daño, la cura y el escudo; los cambios de turno
 * dentro de una misma tanda se procesan en orden (la IA juega un turno entero y empieza el siguiente en una tanda).
 */
export class CombatTelemetry {
  readonly record: CombatRecord;
  private clock: Clock | null;
  private seats: Map<number, string>;
  private hp = new Map<number, number>();
  private lastT: number | null = null;
  private turn: OpenTurn | null = null;
  private actor: number | null = null;
  private caster: number | null = null;
  private echo = false;
  private lastHit = new Map<number, string | null>();
  private turnEndAt = new Map<string, number>();
  private roundStart: number | null = null;
  private roundNow = 0;
  private deployStart: number | null = null;
  private done = false;

  private constructor(record: CombatRecord, c: CombatState, clock: Clock | null, fresh: boolean) {
    this.record = record;
    this.clock = clock;
    this.seats = seatMap(c);
    this.syncHp(c);
    const now = this.now();
    this.lastT = now;
    if (fresh && c.deploy && now !== null) this.deployStart = now;
    this.roundNow = c.round;
    // el turno en curso al empezar o reanudar no se cronometra (no sabemos cuándo empezó)
    if (!c.deploy && !c.over) this.openTurnFrom(c, null);
  }

  /** Empieza el registro de un combate nuevo. */
  static begin(run: RunState | null, c: CombatState, ctx: TelemetryContext, clock: Clock | null): CombatTelemetry {
    const heroes = heroUnits(c);
    const exp = experimentOf(run);
    const rec: CombatRecord = {
      v: TELEMETRY_VERSION, id: combatId(run, c), source: clock ? 'host' : 'sim', mode: ctx.mode === 'sim' ? 'sim' : modeOf(run),
      run: run ? `r_${hash32(`${run.code}|${run.seed0 ?? ''}`)}` : 'sim', day: ctx.day ?? today(), status: 'open',
      players: heroes.length, zone: run?.zone ?? 0, step: run?.step ?? 0, fight: run?.fight ?? 0, kind: run?.kind ?? 'combat', asc: run?.asc ?? 0,
      mods: [...(run?.mods ?? [])], abyss: !!run?.abyss, seed: c.seed0 ?? null, runSeed: run?.seed0 ?? null,
      exp: exp?.id ?? 'A', pace: paceLabel(paceOf(run)), flatHp: ENEMY_SCALING.flatHp, balance: ctx.balance ?? null,
      rounds: c.round, deployMs: null, activeMs: clock ? 0 : null, roundMs: clock ? [] : null, resumed: 0, gaps: 0,
      enemies: c.units.filter((u) => u.team === 'enemy' && u.ai !== 'pillar').length, enemiesKilled: 0, objectivesBroken: 0,
      heroes: heroes.map((u, i) => newHero(`P${i + 1}`, u.kind, !!clock)),
      enemyTurns: 0, enemyTurnMs: clock ? [] : null, allyTurns: 0, allyTurnMs: clock ? [] : null,
      unattributed: { statusToEnemies: 0, statusToHeroes: 0, env: 0, allies: 0 }, enemyDmg: 0, enemyCasts: 0,
    };
    return new CombatTelemetry(rec, c, clock, true);
  }

  /** Continúa un registro guardado (reanudación o reconexión del anfitrión): no duplica nada, solo sigue sumando. */
  static resume(record: CombatRecord, c: CombatState, clock: Clock | null): CombatTelemetry {
    record.resumed++;
    if (record.status !== 'open') record.status = 'open';
    return new CombatTelemetry(record, c, clock, false);
  }

  get finished(): boolean { return this.done; }

  private now(): number | null { return this.clock ? this.clock() : null; }
  private hero(unitId: number | null): HeroTelemetry | undefined {
    const seat = unitId === null ? undefined : this.seats.get(unitId);
    return seat ? this.record.heroes.find((h) => h.seat === seat) : undefined;
  }
  private syncHp(c: CombatState): void { for (const u of c.units) this.hp.set(u.id, u.hp); }
  private unit(c: CombatState, id: number | null): Unit | undefined { return id === null ? undefined : c.units.find((u) => u.id === id); }

  /** La sesión avisa justo antes de terminar un turno: recursos y habilidades con el tablero tal como está. */
  beforeEnd(c: CombatState, unitId: number, tag?: EndTag): void {
    if (this.done) return;
    const u = this.unit(c, unitId);
    if (!u || !this.turn || this.turn.unit !== unitId) return;
    const av = spellAvailability(c, u);
    this.turn.end = { ap: u.ap, mp: u.mp, affordable: av.affordable.length, usable: av.usable.length };
    if (tag) this.turn.tag = tag;
  }

  /** Procesa una tanda de eventos ya aplicada al estado `c`. */
  observe(c: CombatState, events: readonly GameEvent[]): void {
    if (this.done) return;
    const t = this.tick();
    for (const u of c.units) if (!this.seats.has(u.id) && u.summoner !== undefined && this.seats.has(u.summoner)) this.seats.set(u.id, this.seats.get(u.summoner)!);
    for (const e of events) this.event(c, e, t);
    this.syncHp(c);
    this.record.rounds = c.round;
    if (c.over && !this.done) this.finish(c.over, c);
  }

  /** Avanza el reloj: suma tiempo activo y detecta huecos largos (juego suspendido o cerrado). */
  private tick(): number | null {
    const t = this.now();
    if (t === null || this.lastT === null) { this.lastT = t; return t; }
    const dt = t - this.lastT;
    this.lastT = t;
    if (dt > GAP_MAX_MS || dt < 0) {
      // no cuenta: invalida el cronometraje del turno y la ronda en curso
      this.record.gaps++;
      if (this.turn) this.turn.start = null;
      this.roundStart = null;
      for (const k of this.turnEndAt.keys()) this.turnEndAt.delete(k);
      return t;
    }
    if (this.record.activeMs !== null) this.record.activeMs += dt;
    return t;
  }

  private openTurnFrom(c: CombatState, t: number | null): void {
    const u = c.units.find((x) => x.id === c.order[c.turn]);
    if (!u) return;
    this.turn = { unit: u.id, key: `${c.round}:${c.turn}:${u.id}`, start: t, actions: 0, casts: 0, moves: 0, impact: false, firstAction: null, skipped: false, implicit: true };
    this.actor = u.id;
  }

  private event(c: CombatState, e: GameEvent, t: number | null): void {
    const r = this.record;
    switch (e.t) {
      case 'turn': {
        if (this.deployStart !== null && t !== null && r.deployMs === null) r.deployMs = Math.round(t - this.deployStart);
        this.deployStart = null;
        // el turno supuesto al empezar el registro es este mismo (su evento venía en la tanda): no se cuenta dos veces
        if (this.turn?.implicit && this.turn.unit === e.unit && this.turn.actions === 0) this.turn = null;
        this.closeTurn(c, t, false);
        if (e.round !== this.roundNow) {
          if (this.roundStart !== null && t !== null && r.roundMs) push(r.roundMs, t - this.roundStart);
          this.roundNow = e.round;
          this.roundStart = t;
        } else if (this.roundStart === null) this.roundStart = t;
        this.turn = { unit: e.unit, key: `${e.round}:${e.unit}`, start: t, actions: 0, casts: 0, moves: 0, impact: false, firstAction: null, skipped: false };
        this.actor = e.unit;
        this.caster = null;
        this.echo = false;
        // espera de este héroe desde que terminó su turno anterior
        const h = this.hero(e.unit), u = this.unit(c, e.unit);
        if (h && u && u.summoner === undefined && t !== null && h.waitMs) {
          const since = this.turnEndAt.get(h.seat);
          if (since !== undefined) push(h.waitMs, t - since);
        }
        return;
      }
      case 'skip': if (this.turn && this.turn.unit === e.unit) this.turn.skipped = true; return;
      case 'cast': {
        this.caster = e.unit;
        this.echo = !!e.echo;
        if (e.echo) return;
        const u = this.unit(c, e.unit), h = this.hero(e.unit);
        if (h && u && u.summoner === undefined) inc(h.casts, e.spell);
        else if (u?.team === 'enemy') r.enemyCasts++;
        if (this.turn && this.turn.unit === e.unit) this.action(t, 'cast');
        return;
      }
      case 'move': if (e.walk && this.turn && this.turn.unit === e.unit) this.action(t, 'move'); return;
      case 'echo': this.echo = true; this.impact(); return;
      case 'damage': this.damage(c, e); return;
      case 'heal': {
        const by = this.dealer(), giver = this.hero(by), recv = this.hero(e.unit);
        if (giver) giver.healDone += e.amount;
        if (recv && this.unit(c, e.unit)?.summoner === undefined) recv.healReceived += e.amount;
        this.hp.set(e.unit, (this.hp.get(e.unit) ?? 0) + e.amount);
        if (by !== null && by === this.actor) this.impact();
        return;
      }
      case 'shield': {
        const by = this.dealer(), giver = this.hero(by), recv = this.hero(e.unit);
        if (giver) giver.shieldGiven += e.amount;
        if (recv && this.unit(c, e.unit)?.summoner === undefined) recv.shieldReceived += e.amount;
        if (by !== null && by === this.actor) this.impact();
        return;
      }
      case 'death': {
        const u = this.unit(c, e.unit);
        if (!u) return;
        if (u.team === 'hero' && u.owner !== null && u.summoner === undefined) { const h = this.hero(u.id); if (h) h.falls++; }
        else if (u.team === 'enemy' && u.ai === 'pillar') r.objectivesBroken++;
        else if (u.team === 'enemy') {
          r.enemiesKilled++;
          const seat = this.lastHit.get(u.id);
          const h = seat ? r.heroes.find((x) => x.seat === seat) : undefined;
          if (h) h.kills++;
        }
        this.impact();
        return;
      }
      case 'status': case 'push': case 'drain': case 'summon': case 'markAdd': case 'detonate': case 'raise': case 'revive': this.impact(); return;
      case 'over': return;
      default: return;
    }
  }

  /** Quién causa lo que está pasando: el último lanzador de esta acción o, si no hay, el que tiene el turno. */
  private dealer(): number | null { return this.caster ?? this.actor; }

  private action(t: number | null, kind: 'cast' | 'move'): void {
    const tr = this.turn!;
    tr.actions++;
    if (kind === 'cast') tr.casts++; else tr.moves++;
    if (tr.firstAction === null && t !== null && tr.start !== null) tr.firstAction = t - tr.start;
  }
  /** Efecto observable del actor: solo cuenta después de su primera acción (no los efectos automáticos al empezar el turno). */
  private impact(): void { if (this.turn && this.turn.actions > 0) this.turn.impact = true; }

  private damage(c: CombatState, e: Extract<GameEvent, { t: 'damage' }>): void {
    const r = this.record, target = this.unit(c, e.unit);
    const before = this.hp.get(e.unit) ?? target?.hp ?? 0;
    const eff = Math.max(0, Math.min(e.amount, before)), over = Math.max(0, e.amount - eff);
    this.hp.set(e.unit, before - eff);
    if (!target) return;
    const tHero = target.team === 'hero' && target.owner !== null && target.summoner === undefined ? this.hero(target.id) : undefined;
    if (tHero) { tHero.dmgTaken += eff; tHero.absorbedTaken += e.absorbed; }
    // estados y entorno: sin dueño fiable
    if (STATUS_SOURCES.has(e.source) || (ENV_SOURCES.has(e.source) && this.caster === null)) {
      if (ENV_SOURCES.has(e.source)) r.unattributed.env += eff;
      else if (target.team === 'enemy') r.unattributed.statusToEnemies += eff;
      else r.unattributed.statusToHeroes += eff;
      if (target.team === 'enemy') this.lastHit.set(target.id, null);
      return;
    }
    const byId = this.dealer(), by = this.unit(c, byId);
    if (!by) return;
    if (by.team === target.team) {
      const h = this.hero(by.id);
      if (h && by.id !== target.id) h.friendlyFire += eff;
      return;
    }
    if (target.team === 'hero') { if (by.team === 'enemy') r.enemyDmg += eff + e.absorbed; return; }
    // daño a los enemigos
    const h = this.hero(by.id);
    if (!h) { r.unattributed.allies += eff; this.lastHit.set(target.id, null); return; }
    const echo = this.echo || ECHO_SOURCES.has(e.source);
    if (echo) h.dmgEcho += eff;
    else if (by.summoner !== undefined) h.dmgSummon += eff;
    else h.dmgDirect += eff;
    h.overkill += over;
    h.dmgIntoShield += e.absorbed;
    if (target.ai === 'pillar') h.dmgObjectives += eff;
    this.lastHit.set(target.id, h.seat);
    if (byId === this.actor || by.summoner === this.actor) this.impact();
  }

  /** Cierra el turno abierto: tiempos, recursos sobrantes, habilidades disponibles y tipo de turno. */
  private closeTurn(c: CombatState, t: number | null, byEnd: boolean): void {
    const tr = this.turn;
    this.turn = null;
    if (!tr) return;
    const u = this.unit(c, tr.unit);
    if (!u) return;
    const ms = tr.start !== null && t !== null ? t - tr.start : null;
    const h = u.summoner === undefined && u.team === 'hero' && u.owner !== null ? this.hero(u.id) : undefined;
    const r = this.record;
    if (!h) {
      if (tr.skipped) return;
      if (u.team === 'enemy') { r.enemyTurns++; if (ms !== null && r.enemyTurnMs) push(r.enemyTurnMs, ms); }
      else { r.allyTurns++; if (ms !== null && r.allyTurnMs) push(r.allyTurnMs, ms); }
      return;
    }
    if (tr.skipped) { h.skipped++; return; }
    // el turno que corta el final del combate no se cuenta como turno completo
    if (byEnd) return;
    h.turns++;
    if (tr.tag) h.autoEnded++;
    if (tr.actions === 0) h.noAction++;
    else if (!tr.impact) { h.noImpact++; if (tr.casts === 0) h.moveOnly++; }
    if (ms !== null && h.turnMs) push(h.turnMs, ms);
    if (tr.firstAction !== null && h.firstActionMs) push(h.firstActionMs, tr.firstAction);
    if (t !== null) this.turnEndAt.set(h.seat, t);
    // recursos al terminar: lo guardado justo antes de endTurn o, si no, el estado tras la tanda
    // (el que acaba no recupera PA/PM hasta su siguiente turno, así que siguen siendo los suyos)
    const end = tr.end ?? (() => { const av = spellAvailability(c, u); return { ap: u.ap, mp: u.mp, affordable: av.affordable.length, usable: av.usable.length }; })();
    h.endSamples++;
    h.apLeft += end.ap;
    h.mpLeft += end.mp;
    if (end.ap > 0) h.turnsWithApLeft++;
    h.affordableAtEnd += end.affordable;
    h.usableAtEnd += end.usable;
    if (end.usable > 0) h.turnsWithUsable++;
  }

  /** Cierra el registro con el resultado del combate. Idempotente. */
  finish(result: 'win' | 'lose' | 'abandon', c?: CombatState): void {
    if (this.done) return;
    this.done = true;
    const t = this.now();
    if (c) {
      this.closeTurn(c, t, true);
      this.record.rounds = c.round;
      if (this.roundStart !== null && t !== null && this.record.roundMs) push(this.record.roundMs, t - this.roundStart);
    }
    this.record.status = result;
  }
}

// ---------------------------------------------------------------------------------------------------------
// Perspectiva local de un jugador
// ---------------------------------------------------------------------------------------------------------

/**
 * Lo que vive un jugador con su propio reloj: cuándo le llega su turno, cuánto espera y cuánto tarda en actuar.
 * Se deriva del ESTADO (de quién es el turno), no de los eventos: un estado repetido por sincronización o
 * reconexión no cuenta dos veces.
 */
export class PerspectiveTelemetry {
  readonly record: PerspectiveRecord;
  private clock: Clock;
  private lastT: number;
  private turnKey = '';
  private mineSince: number | null = null;
  private acted = false;
  private waitSince: number | null = null;
  private animEnd = 0;
  private done = false;

  private constructor(record: PerspectiveRecord, clock: Clock) {
    this.record = record;
    this.clock = clock;
    this.lastT = clock();
  }

  static begin(run: RunState | null, c: CombatState, myId: string, role: 'host' | 'client', clock: Clock, day = today()): PerspectiveTelemetry | null {
    const heroes = heroUnits(c), idx = heroes.findIndex((u) => u.owner === myId);
    if (idx < 0) return null;
    const rec: PerspectiveRecord = {
      v: TELEMETRY_VERSION, id: `${combatId(run, c)}:p:${role === 'host' ? 'h' : 'c'}`, combat: combatId(run, c), role, day, status: 'open', seat: `P${idx + 1}`, cls: heroes[idx]!.kind,
      players: heroes.length, zone: run?.zone ?? 0, kind: run?.kind ?? 'combat', exp: experimentOf(run)?.id ?? 'A', pace: paceLabel(paceOf(run)),
      myTurns: 0, myTurnMs: [], firstActionMs: [], waitMs: [], anim: { batches: 0, estMs: 0, maxMs: 0, overlaps: 0, overlapMs: 0 }, resumed: 0, gaps: 0,
    };
    return new PerspectiveTelemetry(rec, clock);
  }
  static resume(record: PerspectiveRecord, clock: Clock): PerspectiveTelemetry {
    record.resumed++;
    record.status = 'open';
    return new PerspectiveTelemetry(record, clock);
  }

  get finished(): boolean { return this.done; }

  /** Nuevo estado visto por este jugador. */
  observe(c: CombatState, events: readonly GameEvent[], myId: string): void {
    if (this.done) return;
    const t = this.clock(), dt = t - this.lastT;
    this.lastT = t;
    if (dt > GAP_MAX_MS || dt < 0) { this.record.gaps++; this.mineSince = null; this.waitSince = null; }
    const cur = c.over || c.deploy ? undefined : c.units.find((u) => u.id === c.order[c.turn]);
    const key = cur ? `${c.round}:${c.turn}:${cur.id}` : '';
    const mine = !!cur && cur.owner === myId && cur.summoner === undefined;
    if (key !== this.turnKey) {
      // terminó mi turno
      if (this.mineSince !== null) { this.record.myTurns++; push(this.record.myTurnMs, t - this.mineSince); this.waitSince = t; }
      this.mineSince = null;
      if (mine) {
        if (this.waitSince !== null) push(this.record.waitMs, t - this.waitSince);
        this.waitSince = null;
        this.mineSince = t;
        this.acted = false;
      }
      this.turnKey = key;
    }
    if (this.mineSince !== null && !this.acted && cur && events.some((e) => (e.t === 'cast' && e.unit === cur.id && !e.echo) || (e.t === 'move' && e.walk && e.unit === cur.id))) {
      this.acted = true;
      push(this.record.firstActionMs, t - this.mineSince);
    }
    if (c.over) this.finish(c.over);
  }

  /** El tablero terminó de programar las animaciones de una tanda: `ms` es su duración estimada. */
  noteAnimation(ms: number): void {
    if (this.done || !(ms > 0)) return;
    const t = this.clock(), a = this.record.anim;
    a.batches++;
    a.estMs += Math.round(ms);
    a.maxMs = Math.max(a.maxMs, Math.round(ms));
    // solape: llega una tanda nueva mientras aún se ven las animaciones de la anterior
    if (t < this.animEnd) { a.overlaps++; a.overlapMs += Math.round(this.animEnd - t); }
    this.animEnd = Math.max(this.animEnd, t + ms);
  }

  finish(result: 'win' | 'lose' | 'abandon'): void {
    if (this.done) return;
    this.done = true;
    if (this.mineSince !== null && result === 'abandon') this.mineSince = null;
    this.record.status = result;
  }
}

// ---------------------------------------------------------------------------------------------------------
// Exportación (JSON y CSV), siempre anónima
// ---------------------------------------------------------------------------------------------------------

export interface TelemetryExport {
  format: 'rda-telemetria';
  v: number;
  exported: string;
  notes: string[];
  combats: CombatRecord[];
  perspectives: PerspectiveRecord[];
}

export const EXPORT_NOTES = [
  'Tiempos en milisegundos con reloj monotónico. Los del anfitrión incluyen la latencia de red de los turnos de otros jugadores.',
  'Los turnos de la IA duran la pausa fija de la sesión (~420 ms) más el cálculo: no esperan a las animaciones.',
  'Animaciones: estimación del tablero (lo que programa cada tanda), no una medición del dibujo real.',
  'Curación: los eventos ya vienen sin exceso; el exceso de curación no es medible y no se registra.',
  'Daño de estados (quemadura, veneno, sangrado, condena) y del entorno: sin atribuir a un héroe.',
  'Habilidades utilizables: desde la casilla en la que acaba el turno, sin moverse; no cuenta los consumibles.',
  'Simulaciones (source=sim): no tienen tiempos; el tiempo de CPU no es la duración de una partida humana.',
];

/** Copia limpia y sin campos ajenos (los registros ya son anónimos; esto evita filtrar algo añadido por error). */
const ALLOWED_PERSP = new Set(['v', 'id', 'combat', 'role', 'day', 'status', 'seat', 'cls', 'players', 'zone', 'kind', 'exp', 'pace', 'myTurns', 'myTurnMs', 'firstActionMs', 'waitMs', 'anim', 'resumed', 'gaps']);
export function exportJson(combats: readonly CombatRecord[], perspectives: readonly PerspectiveRecord[]): TelemetryExport {
  const clean = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
  return {
    format: 'rda-telemetria', v: TELEMETRY_VERSION, exported: new Date().toISOString(), notes: EXPORT_NOTES,
    combats: combats.map((c) => clean(c)),
    perspectives: perspectives.map((p) => Object.fromEntries(Object.entries(clean(p)).filter(([k]) => ALLOWED_PERSP.has(k))) as unknown as PerspectiveRecord),
  };
}

const avg = (l: number[] | null): number | null => (l && l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null);
const med = (l: number[] | null): number | null => { if (!l || !l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2); };
const ratio = (a: number, b: number): number | null => (b ? Math.round((a / b) * 100) / 100 : null);
function csvCell(v: unknown): string {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'number' ? String(v) : String(v);
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
const csv = (rows: unknown[][]): string => rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';

export const COMBAT_CSV_HEAD = ['combat', 'run', 'source', 'mode', 'day', 'status', 'exp', 'pace', 'flat_hp', 'balance_hash', 'players', 'zone', 'step', 'kind', 'asc', 'seed', 'rounds',
  'active_ms', 'deploy_ms', 'round_ms_avg', 'enemy_turn_ms_med', 'resumed', 'gaps', 'enemies', 'enemies_killed', 'objectives_broken',
  'seat', 'cls', 'turns', 'turn_ms_med', 'first_action_ms_med', 'wait_ms_med', 'no_action', 'no_impact', 'move_only', 'auto_ended', 'skipped',
  'ap_left_avg', 'mp_left_avg', 'affordable_avg', 'usable_avg', 'turns_with_usable', 'dmg_direct', 'dmg_summon', 'dmg_echo', 'overkill', 'dmg_into_shield',
  'dmg_taken', 'absorbed_taken', 'heal_done', 'heal_received', 'shield_given', 'shield_received', 'kills', 'falls', 'casts'];

/** CSV de combates: una fila por héroe y combate. */
export function combatsCsv(combats: readonly CombatRecord[]): string {
  const rows: unknown[][] = [COMBAT_CSV_HEAD];
  for (const c of combats) for (const h of c.heroes) rows.push([
    c.id, c.run, c.source, c.mode, c.day, c.status, c.exp, c.pace ?? '', c.flatHp, c.balance?.hash ?? null, c.players, c.zone, c.step, c.kind, c.asc, c.seed, c.rounds,
    c.activeMs === null ? null : Math.round(c.activeMs), c.deployMs, avg(c.roundMs), med(c.enemyTurnMs), c.resumed, c.gaps, c.enemies, c.enemiesKilled, c.objectivesBroken,
    h.seat, h.cls, h.turns, med(h.turnMs), med(h.firstActionMs), med(h.waitMs), h.noAction, h.noImpact, h.moveOnly, h.autoEnded, h.skipped,
    ratio(h.apLeft, h.endSamples), ratio(h.mpLeft, h.endSamples), ratio(h.affordableAtEnd, h.endSamples), ratio(h.usableAtEnd, h.endSamples), h.turnsWithUsable,
    h.dmgDirect, h.dmgSummon, h.dmgEcho, h.overkill, h.dmgIntoShield, h.dmgTaken, h.absorbedTaken, h.healDone, h.healReceived, h.shieldGiven, h.shieldReceived, h.kills, h.falls,
    Object.entries(h.casts).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}:${n}`).join(' '),
  ]);
  return csv(rows);
}

export const PERSP_CSV_HEAD = ['perspective', 'combat', 'role', 'day', 'status', 'seat', 'cls', 'players', 'zone', 'kind', 'exp', 'pace', 'my_turns', 'my_turn_ms_med', 'first_action_ms_med',
  'wait_ms_med', 'wait_ms_max', 'anim_batches', 'anim_est_ms', 'anim_max_ms', 'anim_overlaps', 'anim_overlap_ms', 'resumed', 'gaps'];
/** CSV de perspectivas: una fila por jugador y combate (solo lo de este dispositivo). */
export function perspectivesCsv(list: readonly PerspectiveRecord[]): string {
  const rows: unknown[][] = [PERSP_CSV_HEAD];
  for (const p of list) rows.push([p.id, p.combat, p.role, p.day, p.status, p.seat, p.cls, p.players, p.zone, p.kind, p.exp, p.pace ?? '', p.myTurns, med(p.myTurnMs), med(p.firstActionMs),
    med(p.waitMs), p.waitMs.length ? Math.max(...p.waitMs) : null, p.anim.batches, p.anim.estMs, p.anim.maxMs, p.anim.overlaps, p.anim.overlapMs, p.resumed, p.gaps]);
  return csv(rows);
}

/** Resumen por configuración (para el panel y las simulaciones). */
export interface ExpSummary { exp: string; combats: number; wins: number; losses: number; abandons: number; roundsAvg: number | null; heroTurns: number; apLeftAvg: number | null; usableAvg: number | null; noImpactPct: number | null }
export function summarize(combats: readonly CombatRecord[]): ExpSummary[] {
  const by = new Map<string, CombatRecord[]>();
  for (const c of combats) { if (c.status === 'open') continue; const k = c.pace ? `${c.exp} · ${c.pace}` : c.exp; (by.get(k) ?? by.set(k, []).get(k)!).push(c); }
  return [...by.entries()].sort().map(([exp, list]) => {
    const hs = list.flatMap((c) => c.heroes), turns = hs.reduce((a, h) => a + h.turns, 0), ends = hs.reduce((a, h) => a + h.endSamples, 0);
    return {
      exp, combats: list.length, wins: list.filter((c) => c.status === 'win').length, losses: list.filter((c) => c.status === 'lose').length, abandons: list.filter((c) => c.status === 'abandon').length,
      roundsAvg: ratio(list.reduce((a, c) => a + c.rounds, 0), list.length), heroTurns: turns,
      apLeftAvg: ratio(hs.reduce((a, h) => a + h.apLeft, 0), ends), usableAvg: ratio(hs.reduce((a, h) => a + h.usableAtEnd, 0), ends),
      noImpactPct: turns ? Math.round((100 * hs.reduce((a, h) => a + h.noImpact + h.noAction, 0)) / turns) : null,
    };
  });
}
