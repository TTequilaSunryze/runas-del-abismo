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
import { saveRun, type Peer, type Transport } from '../net/transport';
import { clearSnapshot, saveSnapshot } from './snapshot';
import { canTest, isCreatorAccount } from './meta';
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
  onChange: (events: GameEvent[], animate?: boolean) => void = () => {};
  onError: (text: string) => void = () => {};
  /** señal táctica (tecla G): casilla marcada por un jugador */
  onPing: (p: { x: number; y: number; from: string }) => void = () => {};

  /** Marca una casilla para todo el grupo. */
  ping(x: number, y: number): void {
    this.t.send('ping', { x, y });
    this.onPing({ x, y, from: this.myId });
  }
  /** cambió la lista de jugadores de la sala */
  onLobby: () => void = () => {};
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
  private beat: Timer | null = null;
  /** Revisión efímera de la presentación. Los snapshots conservan el esquema guardado. */
  visualEpoch = 0;
  private syncRevision = 0;
  private eventRevision = 0;
  private visualRecovery = true;
  private lastTurnKey = '';
  private savedAt = 0;
  private eventPresenceGrace = 0;
  private cloudSaving = false;
  private cloudPending?: RunState;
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
    t.on('sync', (p) => {
      if (this.isHost) return;
      const m = p as { run: RunState; ev: GameEvent[]; revision?: number };
      if (!m?.run || m.run.version !== 9) return;
      const revision = m.revision, previous = this.syncRevision;
      const recovery = this.visualRecovery || (revision !== undefined && revision > previous + 1);
      const freshEvents = Array.isArray(m.ev) && m.ev.length > 0 &&
        (revision === undefined || revision >= previous && revision > this.eventRevision);
      const ev = freshEvents ? m.ev : [];
      if (revision !== undefined) {
        if (revision < previous) return;
        if (revision === previous && !recovery && !freshEvents) { this.lastSync = Date.now(); return; }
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
      this.telemetry.onState(this.run, ev);
      this.onChange(ev, !recovery && (revision === undefined || revision > previous));
      this.checkAutoEnd();
    });
    t.on('act', (p, from) => {
      if (this.isHost) this.apply(from, p as Action);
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
    t.on('reset', () => {
      if (this.isHost) return;
      this.telemetry.close();
      restoreOfficialScaling();
      this.run = null;
      this.visualRecovery = true;
      this.visualEpoch++;
      this.onChange([]);
    });
    t.on('err', (p) => {
      const m = p as { to: string; text: string };
      if (m && m.to === this.myId) this.onError(String(m.text).slice(0, 80));
    });
    if (isHost) this.beat = every(() => {
      if (!this.run) return;
      this.broadcast([]);
      if (!this.savedKey && activeEvent2(this.run) && this.t.kind === 'online') this.persistCloud(this.run);
    }, HEARTBEAT);
    // al recuperar la conexión: el anfitrión reenvía el estado y los demás lo piden
    t.onReconnect?.(() => { if (this.isHost) { if (this.run) this.broadcast([]); } else { this.visualRecovery = true; this.visualEpoch++; this.t.send('syncreq', null); } this.t.send('here', this.mine); });
    t.on('syncreq', () => { if (this.isHost && this.run) this.broadcast([]); });
    // Cada jugador se anuncia también por mensaje: la lista no depende solo de la presencia del servidor.
    t.on('ping', (p, from) => { const q = p as { x: number; y: number }; if (typeof q?.x === 'number' && typeof q?.y === 'number') this.onPing({ x: q.x, y: q.y, from }); });
    t.on('here', (p, from) => {
      if (p && typeof p === 'object') this.beacons.set(from, { data: p as Record<string, unknown>, at: Date.now() });
      this.checkLobby();
    });
    t.on('bye', (_p, from) => { this.beacons.delete(from); this.checkLobby(); });
    t.onPeers(() => this.checkLobby());
    this.beaconTimer = every(() => {
      this.t.send('here', this.mine);
      this.checkLobby();
      this.checkEventPresence();
      // si el estado del anfitrión deja de llegar, se pide de nuevo
      if (!this.isHost && this.run && Date.now() - this.lastSync > HEARTBEAT * 3) { this.lastSync = Date.now(); this.t.send('syncreq', null); }
    }, BEACON);
  }

  /** Publica mis datos de sala (nombre, clase, rutas). */
  announce(data: Record<string, unknown>): void {
    this.mine = data;
    // en la presencia solo lo mínimo (Supabase limita su frecuencia); el resto viaja en los avisos «here»
    this.t.setPresence({ name: data.name, cls: data.cls, routes: data.routes, host: data.host });
    this.t.send('here', data);
    this.checkLobby();
  }

  private checkLobby(): void {
    const k = JSON.stringify(this.lobby());
    if (k === this.lobbyKey) return;
    this.lobbyKey = k;
    this.onLobby();
    this.checkEventPresence();
  }

  private eventPresent(): string[] { return this.everyone().map((p) => p.id); }

  private checkEventPresence(): void {
    if (this.isHost && this.run && Date.now() >= this.eventPresenceGrace &&
      settleEvent2(this.run, this.myId, this.eventPresent())) this.afterChange([]);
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
      .filter((p: Peer) => typeof p.data.name === 'string')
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
    return this.isHost || this.everyone().some((p) => p.data.host);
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
    if (!this.isHost) return;
    const all = this.lobby().slice(0, 4);
    const players = all.filter((p) => {
      const chosen: string[] = [];
      return p.routes.length > 0 && p.routes.every((r) => canPickRoute(p.cls, chosen, r) && chosen.push(r));
    });
    if (!players.length) return;
    const host = all.find((p) => p.id === this.myId);
    this.run = newRun(this.code, (Date.now() ^ (Math.random() * 2 ** 31)) >>> 0,
      players.map((p) => ({ owner: p.id, name: p.name, cls: p.cls, routes: p.routes, kit: p.kit, mastery: p.mastery })),
      { asc: host?.asc ?? 0, daily: host?.daily ?? null,
        unlocked: players.flatMap((p) => p.unlocked), nemesis: all.map((p) => p.nem).filter(Boolean), mods: host?.mods ?? [], abyss: host?.abyss ?? false,
        // Fases 1.1 y 1.2: experimentos (vida A/B/C, mapa compacto, tiempos ágiles). Solo el creador como anfitrión;
        // quedan fijos para toda la expedición. Sin elegir nada (o fuera de esos casos), la expedición es la oficial.
        exp: newRunExperiment({ creator: isCreatorAccount(), host: this.isHost }, { daily: host?.daily ?? null }) });
    // se guarda ya: hasta aquí sigue intacta la expedición anterior, si la había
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
    migrateRun(run);
    this.resumed = true;
    this.eventPresenceGrace = activeEvent2(run) ? Date.now() + BEACON_TTL : 0;
    this.run = run;
    this.afterChange([]);
  }

  /** Al terminar: todos vuelven a la sala para jugar otra partida. */
  backToLobby(): void {
    if (!this.isHost) return;
    this.telemetry.close();
    restoreOfficialScaling();
    // un duelo o el laboratorio no tienen copia propia: no deben llevarse la expedición guardada
    if (this.run && !this.run.arena) clearSnapshot(this.local);
    this.run = null;
    this.resumed = false;
    cancel(this.aiTimer);
    for (let i = 0; i < 3; i++) setTimeout(() => this.t.send('reset', null), i * 700);
    this.onChange([]);
  }

  /** Vota un nodo del mapa (en solitario, se va directamente). */
  choose(idx: number): void {
    if (this.run?.phase !== 'map') return;
    const run=this.run;
    this.act({ a:'mapvote',idx,...(run.mapV===1?{nodeId:expeditionNodeId(run.zone,run.step,idx)}:{}) });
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
    if (initialRunePending(run).length||initialRelicPending(run).length) {
        if (force) this.onError('El grupo aún tiene recompensas iniciales que elegir');
      return false;
    }
    const present = [this.myId, ...this.lobby().map((p) => p.id)];
    const heroes = run.heroes.filter((h) => present.includes(h.owner));
    const all = heroes.every((h) => run.mapVotes?.[h.owner] !== undefined);
    if (!all && !force) return false;
    if (this.waiting().some((h) => pendingOf(run, h).length)) { if (force) this.onError('Alguien aún tiene botín o una elección pendiente'); return false; }
    const idx = mapChoice(run, this.myId);
    if (idx < 0) return false;
    const unknown=run.mapV===1&&run.map[run.step]?.[idx]==='event';
    const events = chooseNode(run, idx);
    this.eventPresenceGrace = 0;
    settleEvent2(run, this.myId, this.eventPresent());
    this.afterChange(events,unknown);
    return true;
  }

  /** Jugadores conectados por los que hay que esperar (botín sin elegir o sin pulsar «Listo»). */
  waiting(): HeroSave[] {
    if (!this.run) return [];
    const present = [this.myId, ...this.lobby().map((p) => p.id)];
    return waitingFor(this.run, present, this.myId);
  }

  /** El anfitrión da por listos a los que solo faltaba que pulsaran «Listo» (sin nada pendiente que elegir). */
  forceReady(): void {
    const run = this.run;
    if (!this.isHost || !run) return;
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
    if (this.blocked()) return;
    const merchant = !!this.run.merchant;
    const unknown=this.run.mapV===1&&this.run.map[this.run.step]?.[this.run.trail[this.run.step]??-1]==='event';
    leaveNode(this.run);
    this.afterChange([], merchant||unknown);
  }

  /** Cierra la votación del evento con los votos que haya. */
  resolve(): void {
    if (!this.isHost || !this.run || this.run.phase !== 'event') return;
    if (activeEvent2(this.run)) settleEvent2(this.run, this.myId, this.eventPresent(), true);
    else resolveEvent(this.run, this.myId);
    this.afterChange([]);
  }

  /** El anfitrión puede pasar el turno de un jugador ausente. */
  skipTurn(): void {
    const c = this.run?.combat;
    const u = c && current(c);
    if (this.isHost && c && u && !u.ai) {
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
    if (!run || !a || typeof a.a !== 'string') return;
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
      const unit=run.combat?.units.find((u)=>u.owner===from && u.hp>0 && isJailer(u));
      if (run.phase==='combat' && !run.combat?.over && unit?.evolutions?.includes('k2_segunda') && typeof a.enabled==='boolean') {
        prisonOf(unit).mercyDisabled=!a.enabled;
        this.afterChange([]);
      }
      return;
    }
    if (a.a !== 'move' && a.a !== 'cast' && a.a !== 'end') {
      const err = metaAction(run, from, a);
      if (err) return this.reject(from, err);
      if (run.phase === 'map' && this.tryMove()) return;
      const active = activeEvent2(run);
      if (active && a.a === 'event2') {
        const present = Date.now() < this.eventPresenceGrace ? active.state.participants.map((p) => p.owner) : [...this.eventPresent(), from];
        settleEvent2(run, this.myId, present);
        if(a.op==='continue'&&narrativeEvent(active.event.id)&&active.event.result){
          leaveNode(run);this.afterChange([],true);return;
        }
      } else if (run.phase === 'event' && run.event && !run.event.v2 && !run.event.result && run.heroes.every((h) => Object.hasOwn(run.event!.votes, h.owner))) {
        resolveEvent(run, this.myId);
      }
      this.afterChange([]);
      return;
    }
    const c = run.combat;
    if (!c || c.over) return;
    const u = current(c);
    if (!u || (u.owner !== from && !(from === this.myId && this.puppet()))) return;
    let r: ActionResult;
    if (a.a === 'move' && a.to) r = move(c, u.id, { x: a.to.x | 0, y: a.to.y | 0 });
    // Pistolero 2.0: la munición elegida llega con el lanzamiento y el anfitrión la limpia (cleanCastOpts) y la valida
    else if (a.a === 'cast' && a.at) r = cast(c, u.id, String(a.spell), { x: a.at.x | 0, y: a.at.y | 0 }, { ...cleanCastOpts(a), ...cleanTacticalOpts(a),
      ...(typeof a.shadowId === 'number' && Number.isSafeInteger(a.shadowId) && a.shadowId > 0 ? { shadowId: a.shadowId } : {}), ...(isRegion(a.region) ? { region: a.region } : {}) });
    else if (a.a === 'end') { this.telemetry.beforeEnd(c, u.id); r = endTurn(c, u.id); }
    else return;
    if (!r.ok) return this.reject(from, r.reason);
    this.afterChange(r.events);
  }

  private afterChange(events: GameEvent[], saveNow = false): void {
    const run = this.run!;
    // Fase 1.1: el multiplicador de vida de los enemigos lo marca la partida (oficial si no tiene experimento)
    applyRunExperiment(run);
    if (this.isHost) recordEvents(run, events, this.track);
    this.telemetry.onState(run, events);
    if (this.isHost && isTraining(run)) labTick(run);
    // Guarda el inventario y los pagos juntos antes de confirmar el cambio a los clientes.
    const unknown=run.mapV===1&&run.map[run.step]?.[run.trail[run.step]??-1]==='event';
    const unknownService=unknown&&(run.phase==='room'||run.phase==='event'||run.phase==='shop');
    const immediate = this.isHost && !run.arena && (saveNow || !!run.merchant||unknownService);
    if (immediate) saveSnapshot({ code: run.code, host: true, local: this.local, run }, true);
    this.syncRevision++;
    this.broadcast(events);
    this.noteTurn();
    this.onChange(events);
    this.checkAutoEnd();
    // guardado ante desconexiones: copia local en cada cambio y copia en la nube en cada sala, ronda o cada 5 s
    const event = activeEvent2(run);
    const ended = run.phase === 'won' || run.phase === 'lost';
    if (this.isHost && !run.arena) {
      if (ended) clearSnapshot(this.local);
      else if (!immediate) saveSnapshot({ code: run.code, host: true, local: this.local, run }, !!event);
      const previousUnknown=run.mapV===1&&run.phase==='map'&&run.step>0&&run.map[run.step-1]?.[run.trail[run.step-1]??-1]==='event';
      if (!ended && this.t.kind === 'online') this.persistCloud(run,unknownService||(saveNow&&(unknown||previousUnknown)));
    } else if (!this.isHost && !run.arena) {
      if (ended) clearSnapshot(false);
      else saveSnapshot({ code: run.code, host: false, local: false });
    }
    const c = run.combat;
    cancel(this.aiTimer);
    this.aiTimer = null;
    if (!c || run.phase !== 'combat') return;
    // en el laboratorio el combate se queda en pantalla al acabar (para repetirlo o seguir probando)
    if (c.over && isTraining(run)) return;
    if (c.over) {
      this.aiTimer = later(() => {
        const unknownFight=run.mapV===1&&run.map[run.step]?.[run.trail[run.step]??-1]==='event';
        finishFight(run);
        this.afterChange([],unknownFight);
      }, rewardDelayFor(run));
    } else if (current(c)?.ai && !(isTraining(run) && (labOn(run, 'puppet') || labOn(run, 'still')))) {
      // Fase 1.2: con tiempos ágiles, pausa más corta (y casi nula para los pilares que no hacen nada visible)
      const delay = paceOf(run).tempo ? aiDelayFor(run, current(c)) : AI_DELAY;
      this.aiTimer = later(() => { if (this.run?.combat === c && !c.over && current(c)?.ai) this.afterChange(runAiTurn(c, bossInfo(run))); }, delay);
    }
  }

  private persistCloud(run: RunState,force=false): void {
    const event = activeEvent2(run);
    const visit = run.merchant;
    const stock = visit ? JSON.stringify([visit.nonce, Object.values(visit.offers).map((offers) => offers.map((offer) => offer.left))]) : '';
    const key = `${run.zone}:${run.step}:${run.phase}:${run.combat?.round ?? 0}:${event ? JSON.stringify([event.state, event.event.result]) : ''}:${stock}`;
    if (!force&&key === this.savedKey && Date.now() - this.savedAt <= 5000) return;
    this.savedKey = key;
    this.savedAt = Date.now();
    this.cloudPending = structuredClone(run);
    void this.flushCloud();
  }

  /** La última copia espera a que termine el envío anterior. */
  private async flushCloud(): Promise<void> {
    if (this.cloudSaving) return;
    this.cloudSaving = true;
    try {
      while (this.cloudPending) {
        const state = this.cloudPending;
        this.cloudPending = undefined;
        if (!(await saveRun(state.code, this.secret, state))) this.savedKey = '';
      }
    } finally {
      this.cloudSaving = false;
    }
  }

  private broadcast(ev: GameEvent[]): void {
    if (this.run) this.t.send('sync', { run: this.run, ev, revision: this.syncRevision });
  }

  /**
   * Fase 1.2: despliegue cooperativo con límite (solo con tiempos ágiles y 2+ jugadores). Cada equipo cuenta su
   * propio reloj desde que ve el despliegue; el del anfitrión es el que manda: al acabar empieza el combate con los
   * héroes donde estén (siempre en casillas válidas: empiezan colocados y solo se mueven a casillas de inicio).
   * Siguen igual: «Listo» de cada jugador, inicio inmediato cuando todos lo están y «Empezar ya» del anfitrión.
   */
  private noteDeploy(): void {
    const run = this.run, c = run?.combat;
    if (!run || !c || !deployLimited(run, c)) {
      if (this.deployKey) { cancel(this.deployTimer); this.deployTimer = null; this.deployKey = ''; this.deployEndsAt = 0; }
      return;
    }
    const k = `${run.zone}:${run.step}:${c.seed0 ?? ''}`;
    if (k === this.deployKey) return;
    this.deployKey = k;
    this.deployEndsAt = Date.now() + TEMPO.deploySeconds * 1000;
    // el reloj de la barra muestra la cuenta atrás (el del turno no cambia: durante el despliegue no hay turno)
    this.turnEndsAt = this.deployEndsAt;
    cancel(this.deployTimer);
    if (this.isHost) this.deployTimer = later(() => {
      this.deployTimer = null;
      if (this.run?.combat === c && c.deploy) this.afterChange(startCombat(c));
    }, TEMPO.deploySeconds * 1000);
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
  private noteTurn(): void {
    this.noteDeploy();
    const c = this.run?.combat;
    const u = c && !c.over ? current(c) : undefined;
    const k = c && u ? `${this.run!.step}:${c.round}:${c.turn}:${u.id}` : '';
    if (k === this.lastTurnKey) return;
    this.lastTurnKey = k;
    cancel(this.turnTimer);
    // en solitario se piensa sin límite: el reloj solo existe cuando hay otro jugador esperando
    const timed = !isTraining(this.run) && !isSoloRun(this.run);
    this.turnEndsAt = u && !u.ai && timed ? Date.now() + TURN_SECONDS * 1000 : c?.deploy && this.deployEndsAt ? this.deployEndsAt : 0;
    if (this.isHost && c && u && !u.ai && timed) {
      this.turnTimer = later(() => {
        if (this.run?.combat !== c || current(c)?.id !== u.id) return;
        this.telemetry.beforeEnd(c, u.id, 'timeout');
        const r = endTurn(c, u.id);
        if (r.ok) this.afterChange(r.events);
      }, TURN_SECONDS * 1000);
    }
  }

  // ---------- todos ----------
  act(a: Action): void {
    if (this.isHost) this.apply(this.myId, a);
    else this.t.send('act', a);
  }

  leave(): void {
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
