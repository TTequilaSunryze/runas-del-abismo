// Sesión de juego: el anfitrión ejecuta el motor y reparte el estado; los demás envían acciones.
import { cleanLook, type Look } from '../render/looks';
import { PLAYABLE, canPickRoute } from '../core/classes/classes';
import { runAiTurn } from '../core/combat/ai';
import { cast, current, deployMove, endTurn, move, startCombat, type ActionResult } from '../core/combat/engine';
import { isJailer, prisonOf } from '../core/combat/prison';
import { cleanTacticalOpts } from '../core/combat/tactical';
import type { TacticalOpts } from '../core/combat/tacticalTypes';
import { isRegion } from '../core/combat/metamorphosis';
import { cleanCastOpts } from '../core/combat/drum';
import type { ClassId, GameEvent, Pos } from '../core/state';
import { activeEvent2, settleEvent2 } from './events2';
import { narrativeEvent } from '../content/narrativeEvents';
import { type Peer, type Transport } from '../net/transport';
import { actionScope, decision, DECISION_MS, holdOffers, identify, restoreOffers, terminal } from './cooperation';
import { persistRoom } from './roomSave';
import { clearSnapshot, forgetRoom, isClosed, pendingFinal, readHost, saveSnapshot } from './snapshot';
import { canTest, isCreatorAccount, profileSlot } from './meta';
import { appliedBalanceInfo } from '../net/balance';
import { applyRunExperiment, restoreOfficialScaling } from './telemetry';
import { TelemetryHub, newRunExperiment } from './telemetryStore';
import { TEMPO, aiDelayFor, deployLimited, hasValidAction, paceOf, rewardDelayFor } from './pace';
import { cancel, every, later, type Timer } from '../net/clock';
import { initialRunePending, initialRelicPending, pendingOf, waitingFor, type HeroSave } from './run';
import { mapChoice } from './run';
import { expeditionNodeId } from './expeditionMap';
import { bossInfo, chooseNode, recordEvents, finishFight, isSoloRun, isTraining, labAction, labOn, labTick, leaveNode, metaAction, migrateRun, newArena, newRun, newTraining, resolveEvent, type LabScene, type LabSetup, type MetaAction, type RunState } from './run';

export type Action = { a: 'soulmercy'; enabled: boolean } | { a: 'move'; to: Pos } | ({ a: 'cast'; spell: string; at: Pos; ammo?: string[]; slot?: number; shadowId?: number; region?: import('../core/state').MutationRegion } & TacticalOpts) | { a: 'end' } | { a: 'deploy'; to: Pos } | { a: 'deployready'; force?: boolean } | MetaAction;

export interface LobbyPlayer {
  id: string;
  name: string;
  cls: ClassId;
  routes: string[];
  /** H3: sus 4 habilidades equipadas */
  kit?: string[];
  host: boolean;
  /** apariencia (cosméticos) del jugador: solo visual, no entra en la partida */
  look: Look;
  /** reservado */
  unlocked: string[];
  /** solo del anfitrión: ascensión elegida y si es el reto diario */
  asc: number;
  daily: string | null;
  /** maestría con la clase elegida */
  mastery: number;
  /** ha pulsado «Estoy listo» en la sala */
  ready?: boolean;
  /** su mejor héroe del Salón (puede volver como némesis) */
  nem: unknown;
  /** tiene equipo de duelo */
  hasTeam: boolean;
  /** solo del anfitrión: modificadores elegidos y si incluye el Abismo */
  mods: string[];
  abyss: boolean;
}

export const TURN_SECONDS = 60;
/** pausa antes de cada turno de la IA (antes 750 ms: los turnos enemigos se hacían lentos) */
const AI_DELAY = 420;
const HEARTBEAT = 3000;
const BEACON = 2000;
const BEACON_TTL = 8000;

export class Session {
  run: RunState | null = null;
  /** se llama cuando cambia el estado; `events` trae lo ocurrido para animarlo */
  onChange: (events: GameEvent[], animate?: boolean) => void = () => { };
  onError: (text: string) => void = () => { };
  /** señal táctica (tecla G): casilla marcada por un jugador */
  onPing: (p: { x: number; y: number; from: string }) => void = () => { };

  /** Marca una casilla para todo el grupo. */
  ping(x: number, y: number): void {
    this.t.send('ping', { x, y });
    this.onPing({ x, y, from: this.myId });
  }
  /** cambió la lista de jugadores de la sala */
  onLobby: () => void = () => { };
  /** fin del turno en curso; 0 = sin límite (solitario, laboratorio o turno de la IA) */
  turnEndsAt = 0;
  /** la partida venía de una copia guardada (no se repite la entrada al Abismo) */
  resumed = false;
  private mine: Record<string, unknown> = {};
  private beacons = new Map<string, { data: Record<string, unknown>; at: number }>();
  private beaconTimer: Timer;
  private lobbyKey = '';
  private aiTimer: Timer | null = null;
  private turnTimer: Timer | null = null;
  /** última vez que llegó el estado del anfitrión (para pedirlo si deja de llegar) */
  private lastSync = Date.now();
  private departed = false;
  private beat: Timer | null = null;
  /** Revisión efímera de la presentación. Los snapshots conservan el esquema guardado. */
  visualEpoch = 0;
  private syncRevision = 0;
  private eventRevision = 0;
  private visualRecovery = true;
  private lastTurnKey = '';
  private savedAt = 0;
  private lastRoomSave = 0;
  private seen = new Map<string, number>();
  private timers = new Map<string, { key: string; since: number; token: number }>();
  private skipped = new Map<string, string>();
  private serial = 0;
  private waitKey = '';
  private seats: string[] = [];
  private announceOrder = 0;
  private order = 0;
  private authority = '';
  private expected = '';
  private previousRoom = '';
  private pausedAt = 0;
  issue = '';
  returned = false;
  private rejected = false;


  private savedKey = '';
  private track = { caster: null as number | null };
  /** mi equipo de duelo, cuando el anfitrión lo pide */
  teamProvider: () => unknown[] = () => [];
  /** Fase 1.1: telemetría de combate (solo registra en cuentas de creador y testers; nunca corta la partida) */
  readonly telemetry: TelemetryHub;
  /** Fase 1.2: fin de turno automático (preferencia de este jugador; solo en expediciones con tiempos ágiles) */
  autoEnd = false;
  private autoTimer: Timer | null = null;
  /** Fase 1.2: despliegue cooperativo con límite: combate al que corresponde, fin local y temporizador del anfitrión */
  private deployKey = '';
  private deployEndsAt = 0;
  private deployTimer: Timer | null = null;
  private duelWith = '';

  constructor(
    readonly t: Transport,
    readonly myId: string,
    readonly code: string,
    readonly isHost: boolean,
    private secret: string,
  ) {
    if (isHost) this.syncRevision = Date.now();
    this.telemetry = new TelemetryHub(myId, isHost, { enabled: canTest, balance: appliedBalanceInfo });
    t.on('sync', (p, from) => {
      if (this.departed) return;
      if (this.isHost) {
        if (!this.local && !this.run && from !== this.myId && (p as { run?: RunState })?.run?.code === this.code)
          this.deny('Código ocupado. Crea otra sala.');
        return;
      }
      const m = p as { run: RunState; ev: GameEvent[]; revision?: number; left?: number };
      if (!m?.run || m.run.version !== 9 || !Array.isArray(m.run.heroes)) return;
      if (m.revision !== undefined && m.revision < this.syncRevision) return;
      if (!m.run.arena && !this.local) {
        const r = m.run, id = r.coop?.id;
        if (this.rejected || r.code !== this.code || (this.authority && from !== this.authority) ||
          (r.coop && r.coop.host !== from)) return;
        if (id && id === this.previousRoom) return;
        if (this.expected && id !== this.expected) {
          this.deny('Esta expedición terminó. El código pertenece a otra sala.');
          return;
        }
        if (!r.heroes.some(h => h.owner === this.myId)) {
          this.deny(r.heroes.length >= 4 ? 'Sala llena. Ya hay cuatro héroes.' : 'La expedición ya empezó.');
          return;
        }
        if (r.coop?.excluded.includes(this.myId)) { this.deny('El anfitrión te expulsó. Conservas lo ya obtenido.'); return; }
        if (r.coop?.abandoned) { this.deny('El anfitrión abandonó definitivamente la expedición.'); return; }
        if (isClosed(id) && !terminal(r)) return;
        this.authority = from;
        this.expected = id ?? '';
        this.order = Math.max(this.order, r.coop?.order[this.myId] ?? 0);
      }
      const revision = m.revision, previous = this.syncRevision;
      const recovery = this.visualRecovery || (revision !== undefined && revision > previous + 1);
      const freshEvents = Array.isArray(m.ev) && m.ev.length > 0 &&
        (revision === undefined || revision >= previous && revision > this.eventRevision);
      const ev = freshEvents ? m.ev : [];
      if (revision !== undefined) {
        if (this.run && terminal(this.run) && !terminal(m.run)) return;
        if (!this.local && !m.run.arena) {
          if (terminal(m.run)) forgetRoom(this.code, m.run.coop?.id, true);
          else saveSnapshot({ code: this.code, host: false, local: false, expedition: m.run.coop?.id, owner: this.myId }, true);
          if (this.paused() || (this.visualRecovery && !!this.run)) this.returned = true;
        }
        if (revision === previous && !recovery && !freshEvents && !this.paused()) { this.lastSync = Date.now(); return; }
        this.syncRevision = revision;
        if (freshEvents) this.eventRevision = revision;
      }
      this.visualRecovery = false;
      if (recovery) this.visualEpoch++;
      this.run = m.run;
      this.lastSync = Date.now();
      // La recuperación aplica el snapshot y conserva los eventos para el registro y el progreso.
      applyRunExperiment(this.run);
      this.noteTurn();
      if (m.run.coop && this.turnEndsAt && typeof m.left === 'number') this.turnEndsAt = Date.now() + m.left;
      this.telemetry.onState(this.run, ev);
      this.onChange(ev, !recovery && (revision === undefined || revision > previous));
      this.checkAutoEnd();
    });
    t.on('act', (p, from) => {
      if (this.departed || !this.isHost || from === this.myId || !this.run || this.paused()) return;
      const r = this.run, a = p as Action & { scope?: string; order?: number };
      if (r.coop) {
        if (!a || !r.heroes.some(h => h.owner === from) || r.coop.excluded.includes(from) ||
          a.scope !== actionScope(r, from) || !Number.isSafeInteger(a.order) ||
          a.order! <= (r.coop.order[from] ?? 0) || this.isSkipped(from)) return;
        const before = this.syncRevision, last = r.coop.order[from];
        r.coop.order[from] = a.order!;
        this.seen.set(from, Date.now());
        this.apply(from, a);
        // Un rechazo no genera revisión. Tampoco debe modificar el estado sincronizado.
        if (this.syncRevision === before) {
          if (last === undefined) delete r.coop.order[from];
          else r.coop.order[from] = last;
        }
        return;
      }
      this.apply(from, a);
    });
    t.on('teamreq', (p) => {
      const m = p as { to: string };
      if (!this.isHost && m?.to === this.myId) this.t.send('team', { team: this.teamProvider() });
    });
    t.on('team', (p, from) => {
      const m = p as { team: unknown[] };
      if (!this.isHost || from !== this.duelWith || this.run || !Array.isArray(m?.team)) return;
      this.duelWith = '';
      const me = this.lobby().find((x) => x.id === this.myId), foe = this.lobby().find((x) => x.id === from);
      this.startArena(me?.name ?? 'Anfitrión', this.teamProvider(), { owner: from, name: foe?.name ?? 'Rival', team: m.team });
    });
    t.on('reset', (p, from) => {
      if (this.isHost || this.rejected || (this.authority && this.authority !== from) ||
        (this.expected && (p as { id?: string })?.id !== this.expected)) return;
      if (this.expected && (!this.run || !terminal(this.run))) return;
      this.previousRoom = this.expected;
      this.expected = '';
      this.order = 0;
      this.telemetry.close();
      restoreOfficialScaling();
      this.run = null;
      this.visualRecovery = true;
      this.visualEpoch++;
      this.onChange([]);
    });
    t.on('admission', (p, from) => {
      const m = p as { to: string; issue: string };
      if (this.isHost || m?.to !== this.myId || this.run || this.expected || (this.authority && this.authority !== from)) return;
      this.authority = from;
      if (m.issue) this.deny(m.issue);
    });
    t.on('err', (p) => {
      const m = p as { to: string; text: string };
      if (m && m.to === this.myId) this.onError(String(m.text).slice(0, 80));
    });
    if (isHost) this.beat = every(() => {
      if (!this.run || this.paused()) return;
      this.broadcast([]);
      if (this.run.coop && !terminal(this.run) && Date.now() - this.lastRoomSave > 30000) {
        this.lastRoomSave = Date.now();
        saveSnapshot({ code: this.code, host: true, local: false, run: this.run }, true);
      }
      if (!this.savedKey && !this.run.arena && this.t.kind === 'online') this.persistCloud(this.run);
    }, HEARTBEAT);
    // al recuperar la conexión: el anfitrión reenvía el estado y los demás lo piden
    t.onReconnect?.(() => { if (this.isHost) { if (this.run) this.broadcast([]); } else { this.visualRecovery = true; this.visualEpoch++; this.t.send('syncreq', null); } this.t.send('here', this.mine); });
    t.on('syncreq', () => { if (this.isHost && this.run) this.broadcast([]); });
    // Cada jugador se anuncia también por mensaje: la lista no depende solo de la presencia del servidor.
    t.on('ping', (p, from) => { const q = p as { x: number; y: number }; if (typeof q?.x === 'number' && typeof q?.y === 'number') this.onPing({ x: q.x, y: q.y, from }); });
    t.on('here', (p, from) => {
      if (p && typeof p === 'object') {
        const data = p as Record<string, unknown>, old = this.beacons.get(from);
        if (old && Number(data.announcement ?? 0) < Number(old.data.announcement ?? 0)) return;
        this.beacons.set(from, { data, at: Date.now() });
        this.seen.set(from, Date.now());
        if (!this.local && this.isHost && data.host && from !== this.myId && !this.run) {
          this.deny('Código ocupado. Vuelve al menú y crea otra sala.');
        } else if (!this.local && this.isHost && !this.run && !data.host && data.name) {
          if (!this.seats.includes(from) && this.seats.length < 3) this.seats.push(from);
          this.t.send('admission', { to: from, issue: this.seats.includes(from) ? '' : 'Sala llena. Ya hay cuatro héroes.' });
        }
      }
      this.checkLobby();
    });
    t.on('bye', (_p, from) => { this.seen.set(from, Date.now()); this.beacons.delete(from); this.checkLobby(); });
    t.onPeers(() => { this.checkLobby(); this.checkEventPresence(); });
    this.beaconTimer = every(() => {
      this.t.send('here', this.mine);
      this.checkLobby();
      this.checkEventPresence();
      // si el estado del anfitrión deja de llegar, se pide de nuevo
      if (!this.isHost && this.run && Date.now() - this.lastSync > HEARTBEAT * 3) { this.t.send('syncreq', null); }
    }, BEACON);
  }

  /** Publica mis datos de sala (nombre, clase, rutas). */
  announce(data: Record<string, unknown>): void {
    this.announceOrder = Math.max(Date.now(), this.announceOrder + 1);
    this.mine = { ...data, announcement: this.announceOrder };
    // en la presencia solo lo mínimo (Supabase limita su frecuencia); el resto viaja en los avisos «here»
    this.t.setPresence({ name: data.name, cls: data.cls, routes: data.routes, host: data.host });
    this.t.send('here', this.mine);
    this.checkLobby();
  }

  private checkLobby(): void {
    if (this.departed) return;
    if (!this.local && this.isHost && !this.run) {
      const peers = this.everyone();
      this.seats = this.seats.filter(id => peers.some(p => p.id === id));
      for (const p of peers) if (p.id !== this.myId && !p.data.host && p.data.name && this.seats.length < 3 && !this.seats.includes(p.id)) this.seats.push(p.id);
      if (!this.rejected && peers.some(p => p.id !== this.myId && p.data.host)) this.deny('Código ocupado. Crea otra sala.');
    }
    const k = JSON.stringify([this.lobby(), this.paused()]);
    if (k === this.lobbyKey) return;
    this.lobbyKey = k;
    this.onLobby();
    this.checkEventPresence();
  }

  expectRoom(id?: string): void {
    this.expected = id ?? '';
    this.resumed = true;
    this.returned = true;
  }
  private deny(text: string): void {
    if (this.rejected) return;
    this.rejected = true;
    this.issue = text;
    if (this.expected) forgetRoom(this.code, this.expected);
    this.onLobby();
  }
  /** Sólo el estado terminal de la misma expedición se puede recuperar sin el anfitrión. */
  recoverFinal(r: RunState): boolean {
    if (this.departed || this.isHost || this.rejected || (this.run && !this.paused()) || !this.expected || r.code !== this.code || r.coop?.id !== this.expected ||
      !terminal(r) || !r.heroes.some(h => h.owner === this.myId)) return false;
    forgetRoom(this.code, this.expected, true);
    if (r.coop.abandoned || r.coop.excluded.includes(this.myId)) this.deny('La expedición se cerró sin una recompensa final para ti.');
    else { this.run = r; this.onChange([], false); }
    return true;
  }
  paused(): boolean {
    if (this.local || this.run?.arena || (this.run && terminal(this.run))) return false;
    return !this.t.connected() || (!this.isHost && (!!this.run || !!this.expected) && Date.now() - this.lastSync >= HEARTBEAT * 3);
  }
  private beginPresence(r: RunState) {
    this.timers.clear();
    this.skipped.clear();
    this.waitKey = '';
    this.seen.clear();
    for (const h of r.heroes) this.seen.set(h.owner, Date.now());
  }
  private connectedIds(): string[] {
    const ids = this.everyone().map(p => p.id);
    const live = new Set(this.t.peers().map(p => p.id));
    for (const id of ids) {
      // Un latido almacenado ya lleva su propia fecha de caducidad.
      const last = this.beacons.get(id)?.at;
      if (last === undefined || live.has(id)) this.seen.set(id, Date.now());
    }
    return ids;
  }
  private isSkipped(id: string): boolean {
    const r = this.run, h = r?.heroes.find(x => x.owner === id);
    const key = this.skipped.get(id);
    return !!key && !!r && !!h && decision(r, h)?.key === key;
  }
  private eventPresent(): string[] {
    const r = this.run;
    if (!r) return [];
    const connected = this.connectedIds();
    return r.heroes.map(h => h.owner).filter(id => !r.coop?.excluded.includes(id) && !this.isSkipped(id) &&
      (connected.includes(id) || Date.now() - (this.seen.get(id) ?? 0) < BEACON_TTL));
  }
  private trackWaits(): void {
    const r = this.run;
    if (!this.isHost || !r || r.arena || this.paused() || this.pausedAt) return;
    const ids = this.connectedIds();
    for (const h of r.heroes) {
      const id = h.owner;
      if (id === this.myId) continue;
      const d = decision(r, h);
      if (!this.isSkipped(id)) this.skipped.delete(id);
      if (!d || !ids.includes(id) || r.coop?.excluded.includes(id) || this.isSkipped(id)) this.timers.delete(id);
      else if (this.timers.get(id)?.key !== d.key) this.timers.set(id, { key: d.key, since: Date.now(), token: ++this.serial });
    }
  }
  waits() {
    this.trackWaits();
    const r = this.run;
    if (!this.isHost || !r || terminal(r) || r.arena) return [];
    const ids = this.eventPresent();
    return r.heroes.filter(h => h.owner !== this.myId && !r.coop?.excluded.includes(h.owner)).map(h => {
      const t = this.timers.get(h.owner);
      const reason = this.isSkipped(h.owner) ? 'aplazado' : !ids.includes(h.owner) ? 'ausente' :
        t ? decision(r, h)?.reason : !this.connectedIds().includes(h.owner) ? 'reconectando' : '';
      return {
        id: h.owner, name: h.name, reason, token: t?.token, scope: actionScope(r, h.owner),
        left: t ? Math.max(0, Math.ceil((t.since + DECISION_MS - Date.now()) / 1000)) : undefined
      };
    });
  }
  continueWithout(id: string, token: number): void {
    const r = this.run;
    if (!this.isHost || !r || this.paused() || this.departed) return;
    const target = this.waits().find(w => w.id === id && w.token === token && w.left === 0);
    if (!target) return;
    this.skipped.set(id, target.scope);
    this.timers.delete(id);
    if (!this.checkEventPresence()) this.afterChange([]);
  }
  expel(id: string, key: string): void {
    const r = this.run;
    if (!this.isHost || !r?.coop || this.departed || this.paused() || !this.waits().some(w => w.id === id && w.scope === key)) return;
    r.coop.excluded.push(id);
    if (!this.checkEventPresence()) this.afterChange([], true);
  }
  private settlePresent(): boolean {
    const r = this.run;
    if (!r || r.phase !== 'event' || !r.event || r.event.result) return false;
    const ids = this.eventPresent();
    if (!r.event.v2) {
      if (!ids.every(id => Object.hasOwn(r.event!.votes, id))) return false;
      resolveEvent(r, this.myId, ids);
      return !!r.event.result;
    }
    const changed = settleEvent2(r, this.myId, ids);
    if (r.event.result && narrativeEvent(r.event.id)) leaveNode(r, ids);
    return changed;
  }
  private checkEventPresence(): boolean {
    if (this.departed) return false;
    const r = this.run;
    if (!this.isHost || !r || r.arena || terminal(r) || (this.local && r.heroes.length === 1)) return false;
    if (this.paused()) {
      if (!this.pausedAt) {
        this.pausedAt = Date.now();
        cancel(this.turnTimer);
        cancel(this.deployTimer);
        cancel(this.autoTimer);
        cancel(this.aiTimer);
      }
      return false;
    }
    if (this.pausedAt) {
      for (const t of this.timers.values()) t.since += Date.now() - this.pausedAt;
      const remaining = this.turnEndsAt ? Math.max(1, this.turnEndsAt - this.pausedAt) : undefined;
      this.pausedAt = 0;
      for (const h of r.heroes) this.seen.set(h.owner, Date.now());
      if (r.phase === 'combat') {
        this.deployKey = this.lastTurnKey = '';
        this.noteTurn(remaining);
        this.afterChange([]);
        return true;
      }
    }
    this.trackWaits();
    const key = JSON.stringify(this.eventPresent());
    if (key !== this.waitKey) { this.waitKey = key; this.onLobby(); }
    if (this.settlePresent()) { this.afterChange([], true); return true; }
    return r.phase === 'map' && !r.zoneClear && this.tryMove();
  }
  private everyone(): Peer[] {
    const all = new Map<string, Record<string, unknown>>();
    for (const p of this.t.peers()) all.set(p.id, p.data);
    const now = Date.now();
    for (const [id, b] of this.beacons) if (now - b.at < BEACON_TTL) all.set(id, b.data);
    all.set(this.myId, this.mine);
    return [...all].map(([id, data]) => ({ id, data }));
  }

  lobby(): LobbyPlayer[] {
    return this.everyone()
      .filter((p: Peer) => typeof p.data.name === 'string' &&
        (this.local || !this.isHost || !!this.run || p.id === this.myId || this.seats.includes(p.id)))
      .map((p) => ({
        id: p.id, name: String(p.data.name).slice(0, 14), cls: (PLAYABLE.includes(p.data.cls as ClassId) ? p.data.cls : 'zorro') as ClassId,
        routes: Array.isArray(p.data.routes) ? (p.data.routes as string[]) : [], kit: Array.isArray(p.data.kit) ? (p.data.kit as unknown[]).slice(0, 4).map(String) : undefined, host: !!p.data.host, look: cleanLook(p.data.look),
        unlocked: Array.isArray(p.data.unlocked) ? (p.data.unlocked as string[]).slice(0, 20).map(String) : [],
        asc: Number(p.data.asc) || 0, daily: typeof p.data.daily === 'string' ? p.data.daily : null,
        mastery: Number(p.data.mastery) || 0, nem: p.data.nem ?? null, hasTeam: !!p.data.hasTeam,
        mods: Array.isArray(p.data.mods) ? (p.data.mods as unknown[]).slice(0, 3).map(String) : [], abyss: !!p.data.abyss, ready: !!p.data.ready,
      }))
      .sort((a, b) => Number(b.host) - Number(a.host) || a.id.localeCompare(b.id));
  }

  /** Sin sala en línea: la copia de la partida vive solo en este navegador. */
  private get local(): boolean { return this.t.kind !== 'online'; }

  hostPresent(): boolean {
    return this.isHost || (this.run ? !this.paused() : this.everyone().some((p) => p.data.host && (!this.authority || p.id === this.authority)));
  }

  /** Mi unidad en el combate actual. */
  myUnit() {
    const c = this.run?.combat;
    if (!c) return undefined;
    // en los duelos llevo varias unidades: la que juega ahora, o la primera que siga en pie
    const cur = current(c);
    if (cur?.owner === this.myId || (cur && this.puppet())) return cur;
    return c.units.find((u) => u.owner === this.myId && u.hp > 0) ?? c.units.find((u) => u.owner === this.myId);
  }

  isMyTurn(): boolean {
    const c = this.run?.combat;
    return !!c && (current(c)?.owner === this.myId || (!!current(c) && this.puppet()));
  }

  /** Laboratorio con «Controlar a todos»: el anfitrión juega también los turnos de la IA. */
  puppet(): boolean { return this.isHost && isTraining(this.run) && labOn(this.run, 'puppet'); }

  // ---------- anfitrión ----------
  startRun(): void {
    if (!this.isHost || this.run || this.rejected || this.paused() || this.departed) return;
    if (!this.local && pendingFinal(readHost()?.code ?? this.code)) return this.onError('El cierre anterior aún se está guardando.');
    this.checkLobby();
    if (this.rejected) return;
    if (!this.local && this.seats.some(id => !this.beacons.get(id)?.data.ready))
      return this.onError('Falta que todos estén listos.');
    const all = this.lobby().slice(0, 4);
    const players = all.filter((p) => {
      const chosen: string[] = [];
      return p.routes.length > 0 && p.routes.every((r) => canPickRoute(p.cls, chosen, r) && chosen.push(r));
    });
    if (!players.length || players.length !== all.length || !players.some(p => p.id === this.myId) ||
      (!this.local && players.some(p => p.id !== this.myId && !p.ready))) return this.onError('Falta que todos estén listos.');
    const host = all.find((p) => p.id === this.myId);
    this.run = newRun(this.code, (Date.now() ^ (Math.random() * 2 ** 31)) >>> 0,
      players.map((p) => ({ owner: p.id, name: p.name, cls: p.cls, routes: p.routes, kit: p.kit, mastery: p.mastery })),
      {
        asc: host?.asc ?? 0, daily: host?.daily ?? null,
        unlocked: players.flatMap((p) => p.unlocked), nemesis: all.map((p) => p.nem).filter(Boolean), mods: host?.mods ?? [], abyss: host?.abyss ?? false,
        // Fases 1.1 y 1.2: experimentos (vida A/B/C, mapa compacto, tiempos ágiles). Solo el creador como anfitrión;
        // quedan fijos para toda la expedición. Sin elegir nada (o fuera de esos casos), la expedición es la oficial.
        exp: newRunExperiment({ creator: isCreatorAccount(), host: this.isHost }, { daily: host?.daily ?? null })
      });
    // se guarda ya: hasta aquí sigue intacta la expedición anterior, si la había
    if (!this.local) identify(this.run, this.myId, crypto.randomUUID());
    if (!this.local) {
      try { localStorage.setItem(profileSlot('rda_host'), JSON.stringify({ code: this.code, secret: this.secret })); }
      catch { this.onError('El navegador no permite guardar la sala.'); }
    }
    this.beginPresence(this.run);
    this.afterChange([], true);
  }

  /** Duelo 3 contra 3. Si el rival no tiene dueño, lo lleva la IA. */
  startArena(myName: string, mine: unknown[], foe: { owner: string | null; name: string; team: unknown[] }): boolean {
    if (!this.isHost) return false;
    const run = newArena(this.code, (Date.now() ^ (Math.random() * 2 ** 31)) >>> 0, { owner: this.myId, name: myName, team: mine }, foe);
    if (!run) { this.onError('Hace falta al menos un héroe en cada equipo'); return false; }
    this.run = run;
    this.afterChange([]);
    return true;
  }

  /** Sala de pruebas (solo en local): tu héroe con todas sus habilidades y muñecos de daño infinito. */
  startTraining(myName: string, cls: ClassId, setup?: Partial<LabSetup>, scene?: LabScene): void {
    if (!this.isHost) return;
    this.run = newTraining(this.code, (Date.now() ^ (Math.random() * 2 ** 31)) >>> 0, this.myId, myName, cls, setup, scene);
    this.afterChange([]);
  }

  /** Reta a otro jugador de la sala: le pide su equipo y empieza el duelo en vivo. */
  challenge(id: string): void {
    if (!this.isHost || this.run) return;
    this.duelWith = id;
    this.t.send('teamreq', { to: id });
  }

  resume(run: RunState): void {
    if (!this.isHost) return;
    if (!this.local && !run.arena) {
      if (run.code !== this.code || this.rejected || run.coop && run.coop.host !== this.myId) return;
      identify(run, this.myId);
      if (terminal(run) || isClosed(run.coop?.id) || pendingFinal(run.code)) return this.onError('Expedición cerrada.');
    }
    migrateRun(run);
    this.resumed = true;
    this.beginPresence(run);
    this.run = run;
    this.afterChange([]);
  }

  /** Al terminar: todos vuelven a la sala para jugar otra partida. */
  backToLobby(): void {
    if (this.run?.coop && !terminal(this.run)) return;
    if (!this.isHost) return;
    this.telemetry.close();
    restoreOfficialScaling();
    // un duelo o el laboratorio no tienen copia propia: no deben llevarse la expedición guardada
    const id = this.run?.coop?.id;
    if (this.run && !this.run.arena && this.local) clearSnapshot(true);

    this.run = null;
    this.resumed = false;
    cancel(this.aiTimer);
    this.t.send('reset', { id });
    for (let i = 1; i < 3; i++) setTimeout(() => { if (!this.run) this.t.send('reset', { id }); }, i * 700);
    this.onChange([]);
  }

  /** Vota un nodo del mapa (en solitario, se va directamente). */
  choose(idx: number): void {
    if (this.run?.phase !== 'map') return;
    const run = this.run;
    this.act({ a: 'mapvote', idx, ...(run.mapV === 1 ? { nodeId: expeditionNodeId(run.zone, run.step, idx) } : {}) });
  }

  /** El anfitrión decide ya con los votos que haya. */
  goNow(): void {
    if (!this.isHost || this.run?.phase !== 'map') return;
    this.tryMove(true);
  }

  /** Cuando todos los presentes han votado (y nadie tiene nada pendiente), el grupo va a la sala más votada. */
  private tryMove(force = false): boolean {
    const run = this.run;
    if (!this.isHost || !run || run.phase !== 'map') return false;
    if (this.paused() || run.zoneClear) return false;
    const present = this.eventPresent();
    if ([...initialRunePending(run), ...initialRelicPending(run)].some(h => present.includes(h.owner))) {
      if (force) this.onError('El grupo aún tiene recompensas iniciales que elegir');
      return false;
    }
    const heroes = run.heroes.filter((h) => present.includes(h.owner));
    const all = heroes.every((h) => run.mapVotes?.[h.owner] !== undefined);
    if (!all && !force) return false;
    if (this.waiting().some((h) => pendingOf(run, h).length)) { if (force) this.onError('Alguien aún tiene botín o una elección pendiente'); return false; }
    const idx = mapChoice(run, this.myId);
    if (idx < 0) return false;
    const unknown = run.mapV === 1 && run.map[run.step]?.[idx] === 'event';
    holdOffers(run, present);
    const events = chooseNode(run, idx, present);
    this.settlePresent();
    this.afterChange(events, unknown);
    return true;
  }

  /** Jugadores conectados por los que hay que esperar (botín sin elegir o sin pulsar «Listo»). */
  waiting(): HeroSave[] {
    if (!this.run) return [];
    return waitingFor(this.run, this.eventPresent(), this.myId);
  }

  /** El anfitrión da por listos a los que solo faltaba que pulsaran «Listo» (sin nada pendiente que elegir). */
  forceReady(): void {
    const run = this.run;
    if (!this.isHost || !run || this.paused()) return;
    for (const h of this.waiting()) if (!pendingOf(run, h).length) run.ready[h.owner] = run.stamp;
    this.afterChange([]);
  }

  private blocked(): boolean {
    const w = this.waiting();
    if (!w.length) return false;
    this.onError(`Esperando a: ${w.map((h) => h.name).join(', ')}`);
    return true;
  }

  /** Vuelve al mapa desde la tienda o desde un evento resuelto. */
  leaveNode(): void {
    if (!this.isHost || !this.run) return;
    if (this.paused() || this.blocked()) return;
    const merchant = !!this.run.merchant;
    const unknown = this.run.mapV === 1 && this.run.map[this.run.step]?.[this.run.trail[this.run.step] ?? -1] === 'event';
    const present = this.eventPresent();
    if (this.run.zoneClear) holdOffers(this.run, present);
    leaveNode(this.run, present);
    this.afterChange([], merchant || unknown);
  }

  /** Cierra la votación del evento con los votos que haya. */
  resolve(): void {
    if (!this.isHost || !this.run || this.run.phase !== 'event') return;
    if (this.paused()) return;
    if (this.run.coop) { if (!this.settlePresent()) return this.onError('Quedan decisiones pendientes en el grupo.'); }
    else if (activeEvent2(this.run)) settleEvent2(this.run, this.myId, this.eventPresent(), true);
    else resolveEvent(this.run, this.myId);
    this.afterChange([]);
  }

  /** El anfitrión puede pasar el turno de un jugador ausente. */
  skipTurn(): void {
    const c = this.run?.combat;
    const u = c && current(c);
    if (!this.paused() && this.isHost && c && u && !u.ai) {
      this.telemetry.beforeEnd(c, u.id, 'skip');
      const r = endTurn(c, u.id);
      if (r.ok) this.afterChange(r.events);
    }
  }

  private reject(to: string, text: string): void {
    if (to === this.myId) this.onError(text);
    else this.t.send('err', { to, text });
  }

  private apply(from: string, a: Action): void {
    const run = this.run;
    if (!run || !a || typeof a.a !== 'string' || terminal(run) || this.paused()) return;
    // fase de colocación: cada jugador mueve su héroe dentro de su zona y marca «listo»
    if (a.a === 'deploy' || a.a === 'deployready') {
      const c = run.combat;
      if (!c?.deploy || run.phase !== 'combat') return;
      const mine = c.units.find((u) => u.owner === from && u.team === 'hero' && u.hp > 0 && u.summoner === undefined);
      if (a.a === 'deploy') {
        if (!mine || !a.to) return;
        const r = deployMove(c, mine.id, { x: a.to.x | 0, y: a.to.y | 0 });
        if (!r.ok) return this.reject(from, r.reason);
        return this.afterChange(r.events);
      }
      if (!c.deploy.ready.includes(from)) c.deploy.ready.push(from);
      const owners = [...new Set(c.units.filter((u) => u.team === 'hero' && u.owner && u.hp > 0).map((u) => u.owner!))];
      const ev = (a.force && from === this.myId && this.isHost) || owners.every((o) => c.deploy!.ready.includes(o)) ? startCombat(c) : [];
      return this.afterChange(ev);
    }
    // laboratorio: herramientas con animación (solo el anfitrión, que es el creador en su sala local)
    if (a.a === 'train') {
      if (from !== this.myId) return;
      const r = labAction(run, from, String(a.op));
      if (r.err) return this.reject(from, r.err);
      return this.afterChange(r.ev);
    }
    if (a.a === 'soulmercy') {
      const unit = run.combat?.units.find((u) => u.owner === from && u.hp > 0 && isJailer(u));
      if (run.phase === 'combat' && !run.combat?.over && unit?.evolutions?.includes('k2_segunda') && typeof a.enabled === 'boolean') {
        prisonOf(unit).mercyDisabled = !a.enabled;
        this.afterChange([]);
      }
      return;
    }
    if (a.a !== 'move' && a.a !== 'cast' && a.a !== 'end') {
      const err = metaAction(run, from, a, run.coop ? [from] : undefined);
      if (err) return this.reject(from, err);
      if (run.phase === 'map' && this.tryMove()) return;
      const settled = run.phase === 'event' && this.settlePresent();
      this.afterChange([], settled);
      return;
    }
    const c = run.combat;
    if (!c || c.over) return;
    const u = current(c);
    if (!u || (u.owner !== from && !(from === this.myId && this.puppet()))) return;
    let r: ActionResult;
    if (a.a === 'move' && a.to) r = move(c, u.id, { x: a.to.x | 0, y: a.to.y | 0 });
    // Pistolero 2.0: la munición elegida llega con el lanzamiento y el anfitrión la limpia (cleanCastOpts) y la valida
    else if (a.a === 'cast' && a.at) r = cast(c, u.id, String(a.spell), { x: a.at.x | 0, y: a.at.y | 0 }, {
      ...cleanCastOpts(a), ...cleanTacticalOpts(a),
      ...(typeof a.shadowId === 'number' && Number.isSafeInteger(a.shadowId) && a.shadowId > 0 ? { shadowId: a.shadowId } : {}), ...(isRegion(a.region) ? { region: a.region } : {})
    });
    else if (a.a === 'end') { this.telemetry.beforeEnd(c, u.id); r = endTurn(c, u.id); }
    else return;
    if (!r.ok) return this.reject(from, r.reason);
    this.afterChange(r.events);
  }

  private afterChange(events: GameEvent[], saveNow = false): void {
    const run = this.run!;
    // Fase 1.1: el multiplicador de vida de los enemigos lo marca la partida (oficial si no tiene experimento)
    restoreOffers(run);
    this.trackWaits();
    applyRunExperiment(run);
    if (this.isHost) recordEvents(run, events, this.track);
    this.telemetry.onState(run, events);
    if (this.isHost && isTraining(run)) labTick(run);
    // Guarda el inventario y los pagos juntos antes de confirmar el cambio a los clientes.
    const unknown = run.mapV === 1 && run.map[run.step]?.[run.trail[run.step] ?? -1] === 'event';
    const unknownService = unknown && (run.phase === 'room' || run.phase === 'event' || run.phase === 'shop');
    const immediate = this.isHost && !run.arena && !terminal(run) && (!this.local || saveNow || !!run.merchant || unknownService);
    if (immediate) {
      this.lastRoomSave = Date.now();
      saveSnapshot({ code: run.code, host: true, local: this.local, run }, true);
    }
    if (!this.local && !run.arena && terminal(run)) this.persistCloud(run, true);
    this.syncRevision++;
    this.noteTurn();
    this.broadcast(events);
    this.onChange(events);
    this.checkAutoEnd();
    // guardado ante desconexiones: copia local en cada cambio y copia en la nube en cada sala, ronda o cada 5 s
    const event = activeEvent2(run);
    const ended = terminal(run);
    if (this.isHost && !run.arena) {
      if (ended && this.local) clearSnapshot(true);
      else if (!ended && !immediate) saveSnapshot({ code: run.code, host: true, local: this.local, run }, !!event);
      const previousUnknown = run.mapV === 1 && run.phase === 'map' && run.step > 0 && run.map[run.step - 1]?.[run.trail[run.step - 1] ?? -1] === 'event';
      if (!this.local && !ended) this.persistCloud(run, saveNow || unknownService || previousUnknown);
    }
    const c = run.combat;
    cancel(this.aiTimer);
    this.aiTimer = null;
    if (!c || run.phase !== 'combat') return;
    // en el laboratorio el combate se queda en pantalla al acabar (para repetirlo o seguir probando)
    if (c.over && isTraining(run)) return;
    if (c.over) {
      this.aiTimer = later(() => {
        const unknownFight = run.mapV === 1 && run.map[run.step]?.[run.trail[run.step] ?? -1] === 'event';
        finishFight(run);
        this.afterChange([], unknownFight);
      }, rewardDelayFor(run));
    } else if (current(c)?.ai && !(isTraining(run) && (labOn(run, 'puppet') || labOn(run, 'still')))) {
      // Fase 1.2: con tiempos ágiles, pausa más corta (y casi nula para los pilares que no hacen nada visible)
      const delay = paceOf(run).tempo ? aiDelayFor(run, current(c)) : AI_DELAY;
      this.aiTimer = later(() => { if (this.run?.combat === c && !c.over && current(c)?.ai) this.afterChange(runAiTurn(c, bossInfo(run))); }, delay);
    }
  }

  private persistCloud(run: RunState, force = false): void {
    const event = activeEvent2(run);
    const visit = run.merchant;
    const stock = visit ? JSON.stringify([visit.nonce, Object.values(visit.offers).map((offers) => offers.map((offer) => offer.left))]) : '';
    const key = `${run.zone}:${run.step}:${run.phase}:${run.combat?.round ?? 0}:${event ? JSON.stringify([event.state, event.event.result]) : ''}:${stock}`;
    if (!force && key === this.savedKey && Date.now() - this.savedAt <= 5000) return;
    this.savedKey = key;
    this.savedAt = Date.now();
    persistRoom(run, this.secret, () => {
      this.savedKey = '';
      if (terminal(run)) this.onError('Cierre guardado en este dispositivo. Reintentando el envío.');
    });
  }

  private broadcast(ev: GameEvent[]): void {
    if (this.run && !this.paused()) this.t.send('sync', {
      run: this.run, ev, revision: this.syncRevision,
      ...(this.run.coop && this.turnEndsAt ? { left: Math.max(0, this.turnEndsAt - Date.now()) } : {})
    });
  }

  /**
   * Fase 1.2: despliegue cooperativo con límite (solo con tiempos ágiles y 2+ jugadores). Cada equipo cuenta su
   * propio reloj desde que ve el despliegue; el del anfitrión es el que manda: al acabar empieza el combate con los
   * héroes donde estén (siempre en casillas válidas: empiezan colocados y solo se mueven a casillas de inicio).
   * Siguen igual: «Listo» de cada jugador, inicio inmediato cuando todos lo están y «Empezar ya» del anfitrión.
   */
  private noteDeploy(remaining?: number): void {
    const run = this.run, c = run?.combat;
    if (!run || !c || !deployLimited(run, c)) {
      if (this.deployKey) { cancel(this.deployTimer); this.deployTimer = null; this.deployKey = ''; this.deployEndsAt = 0; }
      return;
    }
    const k = `${run.zone}:${run.step}:${c.seed0 ?? ''}`;
    if (k === this.deployKey) return;
    this.deployKey = k;
    this.deployEndsAt = Date.now() + (remaining ?? TEMPO.deploySeconds * 1000);
    // el reloj de la barra muestra la cuenta atrás (el del turno no cambia: durante el despliegue no hay turno)
    this.turnEndsAt = this.deployEndsAt;
    cancel(this.deployTimer);
    if (this.isHost) this.deployTimer = later(() => {
      this.deployTimer = null;
      if (this.run?.combat === c && c.deploy) this.afterChange(startCombat(c));
    }, remaining ?? TEMPO.deploySeconds * 1000);
  }
  /** ¿Está en marcha el límite del despliegue? (para el aviso de los últimos segundos) */
  deployCountdown(): boolean { return !!this.run?.combat?.deploy && this.deployEndsAt > 0; }

  /**
   * Fase 1.2: fin de turno automático. Solo si este jugador lo activó, la expedición tiene tiempos ágiles, es su turno
   * y su héroe no tiene ninguna acción válida (ni habilidades —también gratis o consumibles— ni movimiento).
   * Espera 1,2 s y lo vuelve a comprobar antes de terminar.
   */
  private checkAutoEnd(): void {
    cancel(this.autoTimer);
    this.autoTimer = null;
    const run = this.run, c = run?.combat;
    if (!this.autoEnd || !run || !c || c.over || c.deploy || !paceOf(run).tempo || isTraining(run) || !this.isMyTurn()) return;
    const u = current(c);
    if (!u || u.owner !== this.myId || hasValidAction(c, u)) return;
    const key = `${c.round}:${c.turn}:${u.id}`;
    this.autoTimer = later(() => {
      this.autoTimer = null;
      const c2 = this.run?.combat, u2 = c2 && current(c2);
      if (!c2 || !u2 || c2 !== c || `${c2.round}:${c2.turn}:${u2.id}` !== key || u2.owner !== this.myId || hasValidAction(c2, u2)) return;
      this.act({ a: 'end' });
    }, TEMPO.autoEndMs);
  }

  /** Reinicia el reloj cuando cambia de quién es el turno. */
  private noteTurn(remaining?: number): void {
    this.noteDeploy(remaining);
    const c = this.run?.combat;
    const u = c && !c.over ? current(c) : undefined;
    const k = c && u ? `${this.run!.step}:${c.round}:${c.turn}:${u.id}` : '';
    if (k === this.lastTurnKey) return;
    this.lastTurnKey = k;
    cancel(this.turnTimer);
    // en solitario se piensa sin límite: el reloj solo existe cuando hay otro jugador esperando
    const timed = !isTraining(this.run) && !isSoloRun(this.run);
    this.turnEndsAt = u && !u.ai && timed ? Date.now() + (remaining ?? TURN_SECONDS * 1000) : c?.deploy && this.deployEndsAt ? this.deployEndsAt : 0;
    if (this.isHost && c && u && !u.ai && timed) {
      this.turnTimer = later(() => {
        if (this.run?.combat !== c || current(c)?.id !== u.id) return;
        this.telemetry.beforeEnd(c, u.id, 'timeout');
        const r = endTurn(c, u.id);
        if (r.ok) this.afterChange(r.events);
      }, remaining ?? TURN_SECONDS * 1000);
    }
  }

  // ---------- todos ----------
  act(a: Action): void {
    if (this.isHost) this.apply(this.myId, a);
    else if (!this.paused() && !this.rejected) {
      this.t.send('act', this.run?.coop ? { ...a, scope: actionScope(this.run, this.myId), order: ++this.order } : a);
    }
  }

  leave(): void {
    this.departed = true;
    this.telemetry.close();
    restoreOfficialScaling();
    cancel(this.deployTimer);
    cancel(this.autoTimer);
    cancel(this.aiTimer);
    cancel(this.turnTimer);
    cancel(this.beat);
    cancel(this.beaconTimer);
    this.t.send('bye', null);
    this.t.leave();
  }
}
