// Fase 1.2: ritmo de juego experimental (mapa compacto y tiempos ágiles).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCombat, current } from '../src/core/combat/engine';
import { SPELLS } from '../src/core/classes/spells';
import type { CombatState } from '../src/core/state';
import { COMPACT_MAP, OFFICIAL_MAP, makeActMap, mapOk, pathRange } from '../src/game/map';
import { COMPACT, DAILY_RHYTHM_FROM, OFFICIAL_TEMPO, RHYTHM, TEMPO, aiDelayFor, deployLimited, earlyRuneFlag, earlyUpFlag, hasValidAction, paceOf, rewardDelayFor, zoneDepth } from '../src/game/pace';
import { advanceZone, buildFight, dropChance, dropChanceOf, finishFight, loadable, newRun, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import { CombatTelemetry, COMBAT_CSV_HEAD, combatsCsv, hash32 } from '../src/game/telemetry';
import { newRunExperiment, selectExperiment } from '../src/game/telemetryStore';
import { newRunClassic } from './helpers';
import type { Peer, Transport } from '../src/net/transport';

const two = [{ owner: 'h', name: 'Ana', cls: 'zorro' as const, routes: ['base'] }, { owner: 'c', name: 'Bea', cls: 'barbaro' as const, routes: ['base'] }];
const exp = (o: { map?: boolean; tempo?: boolean; id?: 'A' | 'B' | 'C' } = {}): RunState['exp'] => ({ id: o.id ?? 'A', flatHp: 2.75, ...(o.map ? { map: true } : {}), ...(o.tempo ? { tempo: true } : {}) });

/** Gana el combate actual (sin jugarlo) y cierra la sala. */
function winFight(run: RunState, kind: 'combat' | 'elite' = 'combat'): void {
  run.kind = kind;
  run.omen = null;
  run.combat = createCombat(buildFight(run)).state;
  run.phase = 'combat';
  run.combat.over = 'win';
  finishFight(run);
}

afterEach(() => { selectExperiment('A'); });

describe('mapas', () => {
  it('el perfil oficial genera exactamente los mismos mapas que antes de la Fase 1.2', () => {
    let a = '';
    for (let s = 1; s <= 500; s++) a += hash32(JSON.stringify(makeActMap({ rng: s })));
    // la expedición clásica usa ese mismo generador con su semilla. Se compara el mapa entero y no una huella del azar
    // restante, que cambia cuando `newRun` tira algo más después (jefes, ofertas) sin que el mapa varíe
    for (let s = 1; s <= 100; s++) {
      const r = newRunClassic('FP', s * 31, [{ owner: 'a', name: 'a', cls: 'zorro', routes: ['base'] }]), m = makeActMap({ rng: s * 31 });
      expect([r.map, r.links]).toEqual([m.layers, m.links]);
    }
    // huella tomada con el generador anterior a la Fase 1.2
    expect(hash32(a)).toBe('c8281314');
  });

  it('los mapas compactos son válidos, variados y sin mapa de reserva', () => {
    const seen = new Set<string>();
    const fb = JSON.stringify(COMPACT_MAP.fallback);
    for (let s = 1; s <= 300; s++) {
      const m = makeActMap({ rng: s }, COMPACT_MAP);
      expect(m.layers).toHaveLength(9);
      expect(m.layers.at(-1)).toEqual(['boss']);
      expect(m.layers[7]!.every((k) => k === 'rest')).toBe(true);
      expect(mapOk(m, COMPACT_MAP)).toBe(true);
      expect(JSON.stringify(m.layers)).not.toBe(fb);
      const { min, max } = pathRange(m);
      expect(min.shops).toBeGreaterThanOrEqual(1);
      expect(min.treasures).toBeGreaterThanOrEqual(1);
      expect(min.elites).toBe(1); expect(max.elites).toBe(1);
      expect(min.fights).toBeGreaterThanOrEqual(2); expect(max.fights).toBeLessThanOrEqual(5);
      expect(max.streak).toBeLessThanOrEqual(2);
      seen.add(m.layers.map((r) => r.join('')).join('|'));
    }
    expect(seen.size).toBe(300);
  });

  it('una expedición compacta histórica conserva su mapa en todas sus zonas (también tras reanudarla)', () => {
    const run = newRun('M', 3, two, { legacyMap: true });
    expect(run.rhythm).toBe(RHYTHM);
    expect(paceOf(run)).toEqual({ map: true, tempo: true });
    expect(run.map).toHaveLength(9);
    expect(run.map.flat()).not.toContain('altar');
    const saved = JSON.parse(JSON.stringify(run)) as RunState;
    expect(loadable(saved)).toBe(true);
    saved.zoneClear = true;
    advanceZone(saved);
    expect(saved.zone).toBe(1);
    expect(saved.map).toHaveLength(9);
    expect(mapOk({ layers: saved.map, links: saved.links }, COMPACT_MAP)).toBe(true);
    // El ritmo clásico conserva sus 15 salas.
    expect(newRunClassic('M', 3, two).map).toHaveLength(OFFICIAL_MAP.rooms + 1);
  });
});

describe('economía, escalado y recompensas del mapa compacto', () => {
  it('oro ×1,5 y probabilidad de objeto +25 puntos (tope 0,95); la oficial no cambia', () => {
    const off = newRunClassic('G', 8, two), cmp = newRun('G', 8, two);
    winFight(off); winFight(cmp);
    // oro del combate (el resumen); el botín aparte (Fase 2.0: sin equipamiento, el botín también se cobra en oro)
    const g0 = off.report!.gold, g1 = cmp.report!.gold;
    // primer combate: (25 + 0 × 8) × 1,2 = 30 de oro; compacto: × 1,5 = 45
    expect(g0).toBe(30);
    expect(g1).toBe(45);
    for (const zone of [0, 1, 2, 3]) {
      off.zone = cmp.zone = zone;
      expect(dropChanceOf(off, 'combat')).toBe(dropChance(zone, 'combat'));
      expect(dropChanceOf(cmp, 'combat')).toBeCloseTo(Math.min(0.95, dropChance(zone, 'combat') + 0.25));
      expect(dropChanceOf(cmp, 'elite')).toBe(1);
    }
  });

  it('profundidad ×1,5 con el mismo tope; la oficial no cambia', () => {
    const off = newRunClassic('D', 1, two), cmp = newRun('D', 1, two);
    const at = (r: RunState, cap?: number) => [0, 1, 2, 3, 4, 5, 6].map((f) => { r.zoneFight = f; return zoneDepth(r, cap); });
    expect(at(off)).toEqual([0, 1, 2, 3, 4, 5, 5]);
    expect(at(cmp)).toEqual([0, 1, 3, 4, 5, 5, 5]);
    expect(at(cmp, 2)).toEqual([0, 1, 2, 2, 2, 2, 2]);
    expect(at(off, 4)).toEqual([0, 1, 2, 3, 4, 4, 4]);
  });

  it('runa tras el 1.er combate y mejora (2 opciones) tras el 2.º de cada zona, una sola vez', () => {
    const run = newRun('E', 21, two, { legacyMap: true });
    const runes = () => run.heroes.map((h) => h.runeOffers?.length ?? 0);
    const before = runes();
    winFight(run);
    expect(runes()).toEqual(before.map((n) => n + 1));
    // Fase 3.0: oferta del Sistema Rúnico 2.0 (runas por habilidad), con la fuente del combate
    expect(run.heroes.every((h) => h.runeOffers!.at(-1)!.src === 'combat' && h.runeOffers!.at(-1)!.sys === 2)).toBe(true);
    expect(run.flags).toContain(earlyRuneFlag(0));
    expect(run.heroes.every((h) => h.bossOffer === null)).toBe(true);
    winFight(run);
    for (const h of run.heroes) {
      expect(h.bossOffer).not.toBeNull();
      const ups = h.bossOffer!.filter((o) => o.kind === 'up');
      if (ups.length >= COMPACT.upgradeChoices) expect(h.bossOffer).toHaveLength(2);
    }
    expect(run.flags).toContain(earlyUpFlag(0));
    // el 3.º no da nada extra
    for (const h of run.heroes) h.bossOffer = null;
    const r3 = runes();
    winFight(run);
    expect(runes()).toEqual(r3);
    expect(run.heroes.every((h) => h.bossOffer === null)).toBe(true);
    // zona nueva: otra vez
    run.zone = 1; run.zoneFight = 0;
    const r4 = runes();
    winFight(run);
    expect(runes()).toEqual(r4.map((n) => n + 1));
    expect(run.flags.filter((f) => f === earlyRuneFlag(1))).toHaveLength(1);
  });

  it('las recompensas tempranas no se repiten al recargar, reconectar o reanudar', () => {
    const run = newRun('R', 22, two, { legacyMap: true });
    winFight(run);
    const after = JSON.stringify(run.heroes.map((h) => h.runeOffers));
    // recarga/reanudación tras el cierre: el combate ya no existe y finishFight no hace nada
    const saved = JSON.parse(JSON.stringify(run)) as RunState;
    finishFight(saved);
    expect(JSON.stringify(saved.heroes.map((h) => h.runeOffers))).toBe(after);
    // aunque se repitiera el cierre de un 1.er combate (estado anterior con la bandera ya puesta), no hay segunda runa
    saved.zoneFight = 0;
    const r = saved.heroes.map((h) => h.runeOffers?.length ?? 0);
    winFight(saved);
    expect(saved.heroes.map((h) => h.runeOffers?.length ?? 0)).toEqual(r);
    expect(saved.flags.filter((f) => f === earlyRuneFlag(0))).toHaveLength(1);
  });

  it('sin mapa compacto (ritmo clásico, o un experimento antiguo solo de tiempos o de vida) no hay recompensas tempranas', () => {
    for (const e of [undefined, exp({ tempo: true }), exp({ id: 'B' })]) {
      const run = newRunClassic('O', 23, two, { exp: e });
      const before = run.heroes.map((h) => h.runeOffers?.length ?? 0);
      winFight(run); winFight(run);
      expect(run.heroes.map((h) => h.runeOffers?.length ?? 0)).toEqual(before);
      expect(run.flags.some((f) => f.startsWith('p12_'))).toBe(false);
    }
  });
});

describe('configuraciones independientes y compatibilidad', () => {
  it('el ritmo nuevo no depende de interruptores; A/B/C siguen siendo experimentos independientes', () => {
    const who = { creator: true, host: true };
    expect(newRunExperiment(who)).toBeUndefined();
    selectExperiment('C');
    expect(newRunExperiment(who)).toEqual({ id: 'C', flatHp: 1.925 });
    expect(newRunExperiment(who, { daily: '2026-12-05' })).toBeUndefined();
    expect(newRunExperiment({ creator: false, host: true })).toBeUndefined();
    const c = newRun('X', 2, two, { exp: newRunExperiment(who) });
    expect(c.exp!.id).toBe('C');
    expect(paceOf(c)).toEqual({ map: true, tempo: true });
    // nunca en duelos
    expect(paceOf({ ...newRun('X', 2, two), arena: { a: 'x', b: null, nameA: 'x', nameB: 'y' } })).toEqual({ map: false, tempo: false });
  });

  it('retos diarios: los anteriores a la fecha de corte conservan el ritmo clásico (sin cambios retroactivos)', () => {
    const before = newRun('D', 1, two, { daily: '2026-11-30' }), after = newRun('D', 1, two, { daily: DAILY_RHYTHM_FROM });
    expect(before.rhythm).toBeUndefined();
    expect(paceOf(before)).toEqual({ map: false, tempo: false });
    expect(before.map).toHaveLength(OFFICIAL_MAP.rooms + 1);
    // mismo reto, mismo mapa que antes de esta versión
    expect(JSON.stringify(before.map)).toBe(JSON.stringify(newRunClassic('D', 1, two, { daily: '2026-11-30' }).map));
    expect(after.rhythm).toBe(RHYTHM);
    expect(paceOf(after)).toEqual({ map: true, tempo: true });
    expect(after.map).toHaveLength(COMPACT_MAP.rooms + 1);
  });

  it('una expedición guardada antes de la Fase 1.3 termina con su ritmo original y no se regenera su mapa', () => {
    const old = JSON.parse(JSON.stringify(newRunClassic('OLD', 7, two))) as RunState;
    delete old.seed0;
    const map0 = JSON.stringify(old.map);
    expect(loadable(old)).toBe(true);
    expect(JSON.stringify(old.map)).toBe(map0);
    expect(paceOf(old)).toEqual({ map: false, tempo: false });
    old.zoneClear = true;
    advanceZone(old);
    expect(old.map).toHaveLength(OFFICIAL_MAP.rooms + 1);
    expect(mapOk({ layers: old.map, links: old.links })).toBe(true);
    // las de la Fase 1.2 con experimento de ritmo siguen con él
    const p12 = JSON.parse(JSON.stringify(newRunClassic('P12', 7, two, { exp: exp({ map: true }) }))) as RunState;
    expect(paceOf(p12)).toEqual({ map: true, tempo: false });
  });

  it('partidas antiguas (sin exp, o con el exp de la Fase 1.1) se juegan con el ritmo clásico', () => {
    const run = newRun('V', 4, two);
    const old = JSON.parse(JSON.stringify(run)) as RunState;
    delete old.exp; delete old.seed0; delete old.rhythm;
    expect(loadable(old)).toBe(true);
    expect(paceOf(old)).toEqual({ map: false, tempo: false });
    old.exp = { id: 'B', flatHp: 2.2 };
    expect(paceOf(old)).toEqual({ map: false, tempo: false });
    old.zoneFight = 3;
    expect(zoneDepth(old)).toBe(3);
    expect(aiDelayFor(old, undefined)).toBe(OFFICIAL_TEMPO.aiDelay);
    expect(rewardDelayFor(old)).toBe(OFFICIAL_TEMPO.rewardDelay);
  });

  it('la telemetría identifica el perfil usado', () => {
    const run = newRun('T', 5, two);
    const c = createCombat(buildFight(run)).state;
    const rec = CombatTelemetry.begin(run, c, { mode: 'run' }, null).record;
    expect(rec.pace).toBe('map+tempo');
    expect(COMBAT_CSV_HEAD).toContain('pace');
    expect(combatsCsv([rec]).split('\n')[1]).toContain(',map+tempo,');
    expect(CombatTelemetry.begin(newRunClassic('T', 5, two), c, { mode: 'run' }, null).record.pace).toBe('');
  });
});

describe('tiempos ágiles', () => {
  it('pausas de IA, pilares pasivos y transición a recompensas', () => {
    const t = { exp: exp({ tempo: true }) };
    expect(aiDelayFor(t, { ai: 'melee' })).toBe(300);
    expect(aiDelayFor(t, { ai: 'pillar' })).toBe(100);
    // los objetivos de jefe (mecánicas) conservan la pausa normal
    expect(aiDelayFor(t, { ai: 'pillar', objective: { mech: 'seal', role: 'required' } })).toBe(300);
    expect(aiDelayFor({ exp: undefined }, { ai: 'pillar' })).toBe(420);
    expect(aiDelayFor(newRun('N', 1, two), { ai: 'melee' })).toBe(300);
    expect(rewardDelayFor({ ...t, kind: 'combat' })).toBe(1000);
    expect(rewardDelayFor({ ...t, kind: 'boss' })).toBe(1600);
    expect(TEMPO.auxStepMs).toBe(240);
  });

  it('fin automático: solo si no queda ninguna acción (habilidades gratis, consumibles o movimiento)', () => {
    const run = newRun('A', 6, two);
    const c = createCombat(buildFight(run)).state;
    const u = c.units.find((x) => x.owner === 'h')!;
    u.mp = 0; u.ap = 0;
    for (const sp of u.spells) if (sp.charges !== undefined) sp.charges = 0;
    expect(hasValidAction(c, u)).toBe(false);
    // un consumible con cargas
    const cons = u.spells.find((sp) => sp.charges !== undefined);
    if (cons) { cons.charges = 1; expect(hasValidAction(c, u)).toBe(true); cons.charges = 0; }
    // un lanzamiento gratis sobre uno mismo (Impulso espiritual tras rematar u otro de alcance 0): ya hay acción
    const self = u.spells.find((sp) => sp.charges === undefined && SPELLS[sp.id]?.range[1] === 0);
    if (self) { self.free = true; self.cd = 0; expect(hasValidAction(c, u)).toBe(true); self.free = false; }
    // movimiento
    u.mp = 3;
    expect(hasValidAction(c, u)).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------------------
// Sesiones reales (anfitrión y cliente) sobre un transporte en memoria
// ---------------------------------------------------------------------------------------------------------

class MemBus { list: MemTransport[] = []; }
class MemTransport implements Transport {
  readonly kind = 'local' as const;
  private handlers = new Map<string, Array<(p: unknown, from: string) => void>>();
  constructor(readonly id: string, private bus: MemBus) { bus.list.push(this); }
  send(event: string, payload: unknown): void { for (const o of this.bus.list) if (o !== this) o.emit(event, structuredClone(payload), this.id); }
  emit(event: string, payload: unknown, from: string): void { for (const cb of this.handlers.get(event) ?? []) cb(payload, from); }
  on(event: string, cb: (p: unknown, from: string) => void): void { this.handlers.set(event, [...(this.handlers.get(event) ?? []), cb]); }
  setPresence(): void { /* nada */ }
  peers(): Peer[] { return this.bus.list.filter((o) => o !== this).map((o) => ({ id: o.id, data: {} })); }
  onPeers(): void { /* nada */ }
  leave(): void { this.bus.list = this.bus.list.filter((o) => o !== this); }
  connected(): boolean { return true; }
}

function deployRun(e: RunState['exp'], heroes = two, classic = false): RunState {
  const run = (classic ? newRunClassic : newRun)('ROOM', 31, heroes, { exp: e });
  run.kind = 'combat';
  run.combat = createCombat({ ...buildFight(run), deploy: true }).state;
  run.phase = 'combat';
  return run;
}
function heroesPlacedOk(c: CombatState): boolean {
  const hs = c.units.filter((u) => u.team === 'hero' && u.hp > 0);
  const cells = hs.map((u) => `${u.pos.x},${u.pos.y}`);
  return new Set(cells).size === cells.length && hs.every((u) => u.pos.x >= 0 && u.pos.y >= 0 && u.pos.x < c.w && u.pos.y < c.h && !c.obstacles.includes(`${u.pos.x},${u.pos.y}`));
}

describe('cooperativo: despliegue, sincronización y reanudación', () => {
  let host: Session, cli: Session;
  beforeEach(() => {
    vi.useFakeTimers();
    const bus = new MemBus();
    host = new Session(new MemTransport('h', bus), 'h', 'ROOM', true, 'secreto');
    cli = new Session(new MemTransport('c', bus), 'c', 'ROOM', false, 'secreto');
  });
  afterEach(() => { host.leave(); cli.leave(); vi.useRealTimers(); });

  it('el perfil viaja al cliente y el despliegue empieza solo a los 30 s con todos bien colocados', () => {
    host.resume(deployRun(exp({ tempo: true, map: true })));
    expect(paceOf(cli.run)).toEqual({ map: true, tempo: true });
    expect(cli.run!.combat!.deploy).toBeTruthy();
    expect(deployLimited(host.run, host.run!.combat)).toBe(true);
    expect(host.deployCountdown()).toBe(true);
    expect(cli.deployCountdown()).toBe(true);
    expect(host.turnEndsAt - Date.now()).toBe(30_000);
    vi.advanceTimersByTime(29_000);
    expect(host.run!.combat!.deploy).toBeTruthy();
    vi.advanceTimersByTime(1_100);
    expect(host.run!.combat!.deploy).toBeFalsy();
    expect(cli.run!.combat!.deploy).toBeFalsy();
    expect(heroesPlacedOk(host.run!.combat!)).toBe(true);
    expect(host.deployCountdown()).toBe(false);
  });

  it('todos listos: empieza al momento; el anfitrión puede empezar ya', () => {
    host.resume(deployRun(exp({ tempo: true })));
    cli.act({ a: 'deployready' });
    expect(host.run!.combat!.deploy).toBeTruthy();
    host.act({ a: 'deployready' });
    expect(host.run!.combat!.deploy).toBeFalsy();
    host.resume(deployRun(exp({ tempo: true })));
    host.act({ a: 'deployready', force: true });
    expect(host.run!.combat!.deploy).toBeFalsy();
  });

  it('con el ritmo clásico (partidas antiguas) o en solitario no hay límite de despliegue', () => {
    host.resume(deployRun(undefined, two, true));
    vi.advanceTimersByTime(90_000);
    expect(host.run!.combat!.deploy).toBeTruthy();
    host.resume(deployRun(undefined, [two[0]!]));
    expect(deployLimited(host.run, host.run!.combat)).toBe(false);
    vi.advanceTimersByTime(90_000);
    expect(host.run!.combat!.deploy).toBeTruthy();
  });

  it('reanudar una expedición experimental conserva sus perfiles y su mapa', () => {
    const run = newRun('ROOM', 41, two, { exp: { id: 'B', flatHp: 2.2 } });
    host.resume(JSON.parse(JSON.stringify(run)) as RunState);
    expect(paceOf(host.run)).toEqual({ map: true, tempo: true });
    expect(host.run!.exp!.id).toBe('B');
    expect(host.run!.map).toHaveLength(9);
    expect(cli.run!.map).toEqual(host.run!.map);
  });

  it('una expedición nueva empieza con el nuevo ritmo en solitario y en cooperativo, sin interruptores', () => {
    const me = { name: 'Ana', cls: 'zorro', routes: ['base'], host: true };
    // solitario
    host.announce(me);
    cli.leave();
    host.startRun();
    expect(host.run!.heroes).toHaveLength(1);
    expect(host.run!.rhythm).toBe(RHYTHM);
    expect(host.run!.map).toHaveLength(COMPACT_MAP.rooms + 1);
    expect(host.run!.exp).toBeUndefined();
    host.backToLobby();
  });

  it('cooperativo: el cliente recibe la expedición con el nuevo ritmo', () => {
    host.announce({ name: 'Ana', cls: 'zorro', routes: ['base'], host: true });
    cli.announce({ name: 'Bea', cls: 'barbaro', routes: ['base'] });
    host.startRun();
    expect(host.run!.heroes).toHaveLength(2);
    expect(cli.run!.rhythm).toBe(RHYTHM);
    expect(paceOf(cli.run)).toEqual({ map: true, tempo: true });
    expect(cli.run!.map).toEqual(host.run!.map);
    expect(cli.run!.map).toHaveLength(COMPACT_MAP.rooms + 1);
  });

  it('fin de turno automático: solo con la preferencia activa y sin ninguna acción válida', () => {
    const run = newRun('ROOM', 51, [two[0]!]);
    run.kind = 'combat';
    run.combat = createCombat(buildFight(run)).state;
    run.phase = 'combat';
    host.resume(run);
    for (let i = 0; i < 80 && !host.isMyTurn(); i++) vi.advanceTimersByTime(400);
    expect(host.isMyTurn()).toBe(true);
    const c = host.run!.combat!, u = current(c)!;
    const turnKey = (): string => `${c.round}:${c.turn}`;
    u.ap = 0; u.mp = 0;
    for (const sp of u.spells) if (sp.charges !== undefined) sp.charges = 0;
    const k0 = turnKey();
    // preferencia apagada (por defecto): no termina solo
    host.resume(host.run!);
    vi.advanceTimersByTime(2000);
    expect(turnKey()).toBe(k0);
    // activada: termina a los 1,2 s
    host.autoEnd = true;
    host.resume(host.run!);
    vi.advanceTimersByTime(1100);
    expect(turnKey()).toBe(k0);
    vi.advanceTimersByTime(200);
    expect(turnKey()).not.toBe(k0);
  });
});
