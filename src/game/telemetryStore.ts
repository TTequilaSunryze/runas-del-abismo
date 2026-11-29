// Telemetría (Fase 1.1): almacenamiento local y enganche con la sesión.
//
// - Clave propia en localStorage («rda_telemetria»), separada de la Meta y de la partida: no viaja en la
//   sincronización ni en el guardado en la nube, y no necesita migraciones de la Meta.
// - Escrituras agrupadas (como mucho una cada 2 s, más al cerrar la pestaña o al acabar un combate).
// - Registros por id estable (upsert): recargar, reconectar o reanudar nunca duplica un combate.
// - Cualquier fallo (almacenamiento lleno, bloqueado o corrupto) se traga: la telemetría nunca corta una partida.

import type { CombatState, GameEvent } from '../core/state';
import type { RunState } from './run';
import type { Pace } from './pace';
import {
  CombatTelemetry, PerspectiveTelemetry, applyRunExperiment, combatId, isExperimentId, combatsCsv, exportJson, perspectivesCsv,
  type Clock, type CombatRecord, type EndTag, type ExperimentId, type PerspectiveRecord, type TelemetryContext, EXPERIMENTS,
} from './telemetry';

export const TELEMETRY_KEY = 'rda_telemetria';
/** Combates y perspectivas que se guardan como mucho (se descartan los más antiguos ya cerrados). */
export const MAX_COMBATS = 200;
export const MAX_PERSPECTIVES = 200;
const WRITE_DELAY = 2000;

interface Stored { v: 1; combats: CombatRecord[]; persp: PerspectiveRecord[] }
/** Lo mínimo de localStorage que se usa (inyectable en las pruebas). */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const browserStorage = (): StorageLike | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
let storage: StorageLike | null | undefined;
let data: Stored | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let dirty = false;
/** Errores de escritura seguidos: a partir de 3 se deja de intentar en esta sesión (el juego sigue igual). */
let failures = 0;

/** Pruebas: cambia el almacenamiento (null = sin almacenamiento) y vacía la caché en memoria. */
export function setTelemetryStorage(s: StorageLike | null): void { storage = s; data = null; dirty = false; failures = 0; if (timer) clearTimeout(timer); timer = null; }
const store = (): StorageLike | null => (storage === undefined ? (storage = browserStorage()) : storage);

function load(): Stored {
  if (data) return data;
  data = { v: 1, combats: [], persp: [] };
  try {
    const raw = store()?.getItem(TELEMETRY_KEY);
    if (raw) {
      const x = JSON.parse(raw) as Partial<Stored>;
      if (x && x.v === 1 && Array.isArray(x.combats) && Array.isArray(x.persp)) data = { v: 1, combats: x.combats.filter((c) => c && typeof c.id === 'string'), persp: x.persp.filter((p) => p && typeof p.id === 'string') };
    }
  } catch {
    // datos corruptos: se guarda una copia aparte (una vez) y se empieza de cero; nada más se toca
    try { const raw = store()?.getItem(TELEMETRY_KEY); if (raw && !store()?.getItem(`${TELEMETRY_KEY}_corrupto`)) store()?.setItem(`${TELEMETRY_KEY}_corrupto`, raw); } catch { /* sin almacenamiento */ }
  }
  return data;
}

function trim(d: Stored): void {
  const cut = <T extends { status: string }>(list: T[], max: number): T[] => {
    if (list.length <= max) return list;
    const extra = list.length - max;
    let removed = 0;
    // primero los más antiguos cerrados; los abiertos (combates en curso) se conservan
    return list.filter((x) => (removed < extra && x.status !== 'open' ? (removed++, false) : true)).slice(-max);
  };
  d.combats = cut(d.combats, MAX_COMBATS);
  d.persp = cut(d.persp, MAX_PERSPECTIVES);
}

/** Escribe ya lo pendiente. */
export function flushTelemetry(): void {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!dirty || !data || failures >= 3) return;
  const s = store();
  if (!s) { dirty = false; return; }
  try {
    s.setItem(TELEMETRY_KEY, JSON.stringify(data));
    dirty = false;
    failures = 0;
  } catch {
    // lleno: se queda con la mitad más reciente y lo intenta una vez más
    failures++;
    try {
      data.combats = data.combats.slice(-Math.floor(data.combats.length / 2));
      data.persp = data.persp.slice(-Math.floor(data.persp.length / 2));
      s.setItem(TELEMETRY_KEY, JSON.stringify(data));
      dirty = false;
    } catch { failures++; }
  }
}
function schedule(immediate = false): void {
  dirty = true;
  if (immediate) { flushTelemetry(); return; }
  if (timer) return;
  try { timer = setTimeout(() => { timer = null; flushTelemetry(); }, WRITE_DELAY); } catch { flushTelemetry(); }
}

/** Guarda o sustituye un registro por su id. */
export function putCombat(rec: CombatRecord, immediate = false): void {
  try { const d = load(), i = d.combats.findIndex((c) => c.id === rec.id); if (i >= 0) d.combats[i] = rec; else d.combats.push(rec); trim(d); schedule(immediate); } catch { /* nunca corta la partida */ }
}
export function putPerspective(rec: PerspectiveRecord, immediate = false): void {
  try { const d = load(), i = d.persp.findIndex((p) => p.id === rec.id); if (i >= 0) d.persp[i] = rec; else d.persp.push(rec); trim(d); schedule(immediate); } catch { /* nunca corta la partida */ }
}
export const combatRecords = (): CombatRecord[] => { try { return [...load().combats]; } catch { return []; } };
export const perspectiveRecords = (): PerspectiveRecord[] => { try { return [...load().persp]; } catch { return []; } };
const findCombat = (id: string): CombatRecord | undefined => load().combats.find((c) => c.id === id);
const findPersp = (id: string): PerspectiveRecord | undefined => load().persp.find((p) => p.id === id);

// al cerrar u ocultar la pestaña, se escribe lo pendiente
try {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('pagehide', flushTelemetry);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushTelemetry(); });
  }
} catch { /* fuera del navegador */ }

// ---------------------------------------------------------------------------------------------------------
// Exportación
// ---------------------------------------------------------------------------------------------------------

/** Texto a exportar. `own`: solo la perspectiva de este dispositivo (lo que puede exportar un tester). */
export function exportText(format: 'json' | 'csv', scope: 'all' | 'own'): string {
  const combats = scope === 'all' ? combatRecords() : [], persp = perspectiveRecords();
  if (format === 'json') return JSON.stringify(exportJson(combats, persp), null, 1);
  return scope === 'all' ? `${combatsCsv(combats)}\n${perspectivesCsv(persp)}` : perspectivesCsv(persp);
}

// ---------------------------------------------------------------------------------------------------------
// Experimento elegido para la PRÓXIMA expedición (solo en memoria: al recargar vuelve a A)
// ---------------------------------------------------------------------------------------------------------

let nextExp: ExperimentId = 'A';
/** Fase 1.2: perfiles de ritmo para la próxima expedición (independientes del multiplicador; en memoria: al recargar, apagados). */
const nextPace: Pace = { map: false, tempo: false };
export const selectedExperiment = (): ExperimentId => nextExp;
export function selectExperiment(id: string): ExperimentId { nextExp = isExperimentId(id) ? id : 'A'; return nextExp; }
export const selectedPace = (): Pace => ({ ...nextPace });
export function selectPace(key: keyof Pace, on: boolean): Pace { nextPace[key] = on; return selectedPace(); }

/**
 * Experimento para una expedición nueva (se pasa a newRun, que lo fija antes de generar el mapa). Solo el creador y
 * solo como anfitrión (o en solitario); nunca en el reto diario ni en duelos. Sin nada elegido, undefined = oficial.
 */
export function newRunExperiment(who: { creator: boolean; host: boolean }, ctx: { daily?: string | null } = {}): RunState['exp'] {
  if (!who.creator || !who.host || ctx.daily) return undefined;
  const id = nextExp, { map, tempo } = nextPace;
  if (id === 'A' && !map && !tempo) return undefined;
  return { id, flatHp: EXPERIMENTS[id].flatHp, ...(map ? { map: true } : {}), ...(tempo ? { tempo: true } : {}) };
}

/** Laboratorio (entorno experimental identificado): se puede cambiar en cualquier momento; afecta a los combates que se creen después. */
export function setLabExperiment(run: RunState | null, id: string, who: { creator: boolean }): boolean {
  if (!run || !run.flags.includes('training') || !who.creator || !isExperimentId(id)) return false;
  if (id === 'A') delete run.exp; else run.exp = { id, flatHp: EXPERIMENTS[id].flatHp, lab: true };
  applyRunExperiment(run);
  return true;
}

// ---------------------------------------------------------------------------------------------------------
// Enganche con la sesión
// ---------------------------------------------------------------------------------------------------------

export interface HubOptions {
  /** ¿Se registra en este dispositivo? (creador y testers autorizados) */
  enabled: () => boolean;
  clock?: Clock;
  /** huella del equilibrio aplicado (fuente, fecha, número de cambios y hash) */
  balance?: () => TelemetryContext['balance'];
}

const monotonic: Clock = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());

/**
 * Una por sesión. El anfitrión escribe el registro del combate (único); todos escriben su perspectiva.
 * Todos los métodos se protegen: un fallo desactiva la telemetría de esta sesión y la partida sigue.
 */
export class TelemetryHub {
  private host: CombatTelemetry | null = null;
  private view: PerspectiveTelemetry | null = null;
  private clock: Clock;
  private broken = false;

  constructor(private myId: string, private isHost: boolean, private opts: HubOptions) {
    this.clock = opts.clock ?? monotonic;
  }

  private on(): boolean { if (this.broken) return false; try { return this.opts.enabled(); } catch { return false; } }
  private guard(fn: () => void): void { if (!this.on()) return; try { fn(); } catch { this.broken = true; } }

  /** Cada estado nuevo de la partida (anfitrión: tras aplicar una acción; cliente: al llegar la sincronización). */
  onState(run: RunState | null, events: readonly GameEvent[]): void {
    this.guard(() => {
      const c = run?.phase === 'combat' ? run.combat : null;
      if (this.isHost) this.hostState(run, c, events);
      this.viewState(run, c, events);
    });
  }

  private hostState(run: RunState | null, c: CombatState | null, events: readonly GameEvent[]): void {
    if (!c) { if (this.host && !this.host.finished) { this.host.finish('abandon'); putCombat(this.host.record, true); } this.host = null; return; }
    const id = combatId(run, c);
    if (this.host?.record.id !== id) {
      // otro combate: el anterior, si seguía abierto, queda como abandonado
      if (this.host && !this.host.finished) { this.host.finish('abandon'); putCombat(this.host.record, true); }
      const saved = findCombat(id);
      this.host = saved ? (saved.status === 'open' ? CombatTelemetry.resume(saved, c, this.clock) : null) : CombatTelemetry.begin(run, c, { mode: 'run', balance: this.opts.balance?.() ?? null }, this.clock);
      if (!this.host) return;
    }
    if (this.host.finished) return;
    this.host.observe(c, events);
    this.save(this.host.finished);
  }

  private viewState(run: RunState | null, c: CombatState | null, events: readonly GameEvent[]): void {
    if (!c) { if (this.view && !this.view.finished) { this.view.finish('abandon'); putPerspective(this.view.record, true); } this.view = null; return; }
    const id = `${combatId(run, c)}:p:${this.isHost ? 'h' : 'c'}`;
    if (this.view?.record.id !== id) {
      if (this.view && !this.view.finished) { this.view.finish('abandon'); putPerspective(this.view.record, true); }
      const saved = findPersp(id);
      this.view = saved ? (saved.status === 'open' ? PerspectiveTelemetry.resume(saved, this.clock) : null) : PerspectiveTelemetry.begin(run, c, this.myId, this.isHost ? 'host' : 'client', this.clock);
      if (!this.view) return;
    }
    if (this.view.finished) return;
    this.view.observe(c, events, this.myId);
    this.save(this.view.finished);
  }

  /** Con cada cambio solo se marca pendiente (el almacenamiento escribe agrupado); al acabar el combate, ya. */
  private save(now: boolean): void {
    if (this.host) putCombat(this.host.record, now && this.host.finished);
    if (this.view) putPerspective(this.view.record, now && this.view.finished);
  }

  /** Antes de terminar un turno humano (o por el reloj / el anfitrión): recursos y habilidades disponibles. */
  beforeEnd(c: CombatState, unitId: number, tag?: EndTag): void {
    if (!this.isHost) return;
    this.guard(() => this.host?.beforeEnd(c, unitId, tag));
  }

  /** El tablero estimó la duración de las animaciones de una tanda. */
  noteAnimation(ms: number): void { this.guard(() => this.view?.noteAnimation(ms)); }

  /** Se sale de la partida (volver a la sala o cerrar la sesión): lo abierto queda como abandonado. */
  close(): void {
    try {
      if (this.host && !this.host.finished) { this.host.finish('abandon'); putCombat(this.host.record); }
      if (this.view && !this.view.finished) { this.view.finish('abandon'); putPerspective(this.view.record); }
      this.host = null; this.view = null;
      flushTelemetry();
    } catch { /* nunca corta la partida */ }
  }
}
