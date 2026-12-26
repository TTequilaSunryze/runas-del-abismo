// RDA 1.0.02: guardado de la expedición en solitario (RDA-SAVE-402, RDA-SAVE-416 y RDA-UX-601).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { current, startCombat } from '../src/core/combat/engine';
import { isSoloRun, loadable, newRun, newTraining, type RunState } from '../src/game/run';
import { Session, TURN_SECONDS } from '../src/game/session';
import { ROOM_TTL, clearSnapshot, onSnapshotFail, readHost, readRoom, readSolo, saveSnapshot } from '../src/game/snapshot';
import type { Peer, Transport } from '../src/net/transport';
import { enterNode, newRunClassic } from './helpers';

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const META = '{"v":1,"ecos":321}';
let store: Map<string, string>;
let full = false;
const P = (owner = 'h', cls: 'arquero' | 'zorro' = 'arquero') => ({ owner, name: owner, cls, routes: ['base'] });

class Link implements Transport {
  private hs = new Map<string, (p: unknown, from: string) => void>();
  private peersCb = (): void => {};
  constructor(readonly id: string, private bus: Link[], readonly kind: 'online' | 'local' = 'local') { bus.push(this); }
  send(e: string, p: unknown): void { for (const l of this.bus) if (l !== this) l.hs.get(e)?.(structuredClone(p), this.id); }
  on(e: string, h: (p: unknown, from: string) => void): void { this.hs.set(e, h); }
  setPresence(): void { /* nada */ }
  peers(): Peer[] { return this.bus.filter((l) => l !== this).map((l) => ({ id: l.id, data: {} })); }
  onPeers(cb: () => void): void { this.peersCb = cb; }
  leave(): void { const i = this.bus.indexOf(this); if (i >= 0) this.bus.splice(i, 1); for (const l of this.bus) l.peersCb(); }
  connected(): boolean { return true; }
}
const solo = (): RunState => { const s = readSolo(); if (s.state !== 'ok') throw new Error(s.state); return s.snap.run; };
const open: Session[] = [];
const session = (id = 'h', bus: Link[] = [], host = true, kind: 'online' | 'local' = 'local'): Session => { const s = new Session(new Link(id, bus, kind), id, 'SAVE', host, 's'); open.push(s); return s; };

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse('2026-12-01T10:00:00Z') });
  store = new Map([['rda_meta', META]]); full = false;
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => store.delete(k),
    setItem: (k: string, v: string) => { if (full) throw new Error('QuotaExceededError'); store.set(k, v); } });
});
afterEach(() => { for (const s of open.splice(0)) s.leave(); clearSnapshot(true); clearSnapshot(false); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('RDA-SAVE-402 · la expedición en solitario no caduca', () => {
  it.each([['al momento', 0], ['31 minutos', 31 * MIN], ['24 horas', DAY], ['7 días', 7 * DAY], ['30 días', 30 * DAY]])('se continúa tras %s, idéntica', (_, wait) => {
    const a = session(), run = enterNode(newRun('SAVE', 5, [P()]), 'combat');
    startCombat(run.combat!);
    a.resume(run);
    vi.advanceTimersByTime(3000);
    const before = JSON.stringify(a.run);
    a.leave();
    vi.setSystemTime(Date.now() + wait);
    const b = session();
    b.resume(solo());
    expect(JSON.stringify(b.run)).toBe(before);
    expect(b.run!.phase).toBe('combat');
    expect(store.get('rda_meta')).toBe(META);
  });
  it('una partida de una versión anterior (sin los campos nuevos) se completa, se migra y se continúa', () => {
    const run = JSON.parse(JSON.stringify(newRunClassic('OLD', 7, [P('h', 'zorro')]))) as Record<string, unknown> & RunState;
    for (const k of ['flags', 'nemesis', 'nemesisUsed', 'mods', 'ready', 'stamp', 'unlocked', 'asc', 'daily', 'omen', 'cage', 'pactless', 'eventV', 'seed0']) delete run[k];
    for (const k of ['ups', 'bag2', 'boons', 'mastery', 'relics']) delete (run.heroes[0] as unknown as Record<string, unknown>)[k];
    store.set('rda_snap', JSON.stringify({ code: 'OLDD', host: true, local: true, run, at: Date.now() - 90 * DAY }));
    const r = solo(), once = JSON.stringify(r);
    expect(r.heroes[0]!).toMatchObject({ cls: 'zorro', relics: expect.any(Array), bag2: expect.any(Object), ups: expect.any(Object) });
    // idempotente: volver a cargarla no la cambia
    expect(loadable(r)).toBe(true);
    expect(JSON.stringify(r)).toBe(once);
    const s = session();
    s.resume(r);
    enterNode(s.run!, 'combat');
    expect(s.run!.combat!.units.some((u) => u.team === 'enemy')).toBe(true);
  });
  it('terminada o abandonada, no queda nada que continuar', () => {
    const a = session(), run = newRun('SAVE', 5, [P()]);
    a.resume(run);
    vi.advanceTimersByTime(2000);
    expect(readSolo().state).toBe('ok');
    a.run!.phase = 'lost';
    a.resume(a.run!);
    expect(readSolo().state).toBe('none');
    a.resume(newRun('SAVE', 6, [P()]));
    vi.advanceTimersByTime(2000);
    a.backToLobby(); // «Volver a la sala» con una partida en curso es abandonarla
    expect(readSolo().state).toBe('none');
    // una copia de una partida ya acabada (de una versión anterior) tampoco se ofrece
    store.set('rda_snap', JSON.stringify({ code: 'FINI', host: true, local: true, run: { ...newRun('FINI', 5, [P()]), phase: 'won' }, at: Date.now() }));
    expect(readSolo().state).toBe('none');
  });
  it('un duelo o el laboratorio no se llevan la expedición guardada', () => {
    saveSnapshot({ code: 'KEEP', host: true, local: true, run: newRun('KEEP', 5, [P()]) }, true);
    const before = store.get('rda_snap');
    const s = session();
    s.resume(newTraining('LAB', 1, 'h', 'H', 'zorro'));
    s.backToLobby();
    expect(store.get('rda_snap')).toBe(before);
  });
  it('la sala en línea va aparte: no pisa la partida en solitario y conserva su límite de 30 minutos', () => {
    saveSnapshot({ code: 'SOLO', host: true, local: true, run: newRun('SOLO', 5, [P()]) }, true);
    const before = store.get('rda_snap');
    saveSnapshot({ code: 'ROOM', host: true, local: false, run: newRun('ROOM', 6, [P(), P('c')]) }, true);
    expect(store.get('rda_snap')).toBe(before);
    expect(readRoom()?.code).toBe('ROOM');
    vi.setSystemTime(Date.now() + ROOM_TTL - 1000);
    expect(readRoom()?.code).toBe('ROOM');
    vi.setSystemTime(Date.now() + 2000);
    expect(readRoom()).toBeNull();
    expect(solo().code).toBe('SOLO');
    clearSnapshot(false);
    expect(store.get('rda_snap')).toBe(before);
  });
  it('una sala guardada por la versión anterior en la clave común se reconoce como sala', () => {
    store.set('rda_snap', JSON.stringify({ code: 'ROOM', host: false, local: false, at: Date.now() - MIN }));
    expect(readSolo().state).toBe('none');
    expect(readRoom()).toMatchObject({ code: 'ROOM', host: false });
    clearSnapshot(false);
    expect(store.has('rda_snap')).toBe(false);
  });
});

describe('RDA-SAVE-416 · sustituir la partida y guardados que no se pueden abrir', () => {
  it('la partida anterior sigue guardada hasta que la nueva empieza; entonces la sustituye al instante', () => {
    saveSnapshot({ code: 'PREV', host: true, local: true, run: newRun('PREV', 5, [P()]) }, true);
    const before = store.get('rda_snap'), s = session();
    vi.advanceTimersByTime(5000); // en el Refugio, preparando la nueva
    expect(store.get('rda_snap')).toBe(before);
    s.leave();
    expect(store.get('rda_snap')).toBe(before);
    const next = session();
    next.announce({ name: 'Z', cls: 'zorro', routes: ['base'], host: true });
    next.startRun();
    expect(next.run).not.toBeNull();
    expect(solo().code).toBe('SAVE');
    expect(solo().heroes[0]!.owner).toBe('h');
  });
  it('si la nueva no cabe en el almacenamiento, la anterior no se toca y se avisa una vez', () => {
    saveSnapshot({ code: 'PREV', host: true, local: true, run: newRun('PREV', 5, [P()]) }, true);
    const before = store.get('rda_snap'), warned = vi.fn();
    onSnapshotFail(warned);
    full = true;
    const next = session();
    next.announce({ name: 'Z', cls: 'zorro', routes: ['base'], host: true });
    next.startRun();
    vi.advanceTimersByTime(3000);
    saveSnapshot({ code: 'SAVE', host: true, local: true, run: next.run! }, true);
    expect(store.get('rda_snap')).toBe(before);
    expect(warned).toHaveBeenCalledTimes(1);
    onSnapshotFail(() => {});
  });
  const good = (): Record<string, unknown> => JSON.parse(JSON.stringify(enterNode(newRun('GOOD', 5, [P()]), 'combat')));
  const cut = (f: (r: Record<string, never>) => void): string => { const r = good(); f(r as never); return JSON.stringify({ code: 'GOOD', host: true, local: true, run: r, at: 1 }); };
  it.each<[string, () => string]>([
    ['JSON cortado', () => cut(() => {}).slice(0, 900)],
    ['JSON que no es un objeto', () => '"hola"'],
    ['sin partida', () => '{"code":"GOOD","host":true,"local":true,"at":1}'],
    ['partida vacía', () => '{"code":"GOOD","host":true,"local":true,"run":{"version":9},"at":1}'],
    ['otra versión', () => cut((r) => { (r as Record<string, unknown>).version = 8; })],
    ['clase retirada', () => cut((r) => { (r.heroes as { cls: string }[])[0]!.cls = 'nigromante'; })],
    ['héroe sin vida', () => cut((r) => { delete (r.heroes as { hp?: number }[])[0]!.hp; })],
    ['sin mapa', () => cut((r) => { delete r.map; })],
    ['en combate sin combate', () => cut((r) => { (r as Record<string, unknown>).combat = null; })],
    ['unidades rotas', () => cut((r) => { ((r as Record<string, unknown>).combat as { units: unknown[] }).units = [null]; })],
  ])('%s: se detecta, no se borra y no toca la Meta', (_, make) => {
    const text = make();
    store.set('rda_snap', text);
    expect(readSolo().state).toBe('broken');
    expect(readSolo().state).toBe('broken');
    expect(store.get('rda_snap')).toBe(text);
    expect(store.get('rda_meta')).toBe(META);
  });
  it('cada campo que falte se completa o se detecta: cargar nunca lanza una excepción', () => {
    for (const key of Object.keys(good())) {
      store.set('rda_snap', cut((r) => { delete r[key]; }));
      const s = readSolo();
      if (s.state === 'ok') { const ses = session(); ses.resume(s.snap.run); if (ses.run!.combat?.deploy) startCombat(ses.run!.combat); expect(current(ses.run!.combat!), key).toBeDefined(); ses.leave(); }
      else expect(s.state, key).toBe('broken');
    }
    for (const key of Object.keys((good().heroes as object[])[0]!)) {
      store.set('rda_snap', cut((r) => { delete (r.heroes as Record<string, unknown>[])[0]![key]; }));
      expect(['ok', 'broken'], key).toContain(readSolo().state);
    }
  });
  it('las referencias a contenido retirado se quitan y la partida sigue', () => {
    store.set('rda_snap', cut((r) => {
      const h = (r.heroes as unknown as { boons: string[]; relics: string[]; evolutions: string[]; skillRunes: Record<string, string[]> }[])[0]!;
      h.boons = ['hechizo_retirado']; h.relics = ['reliquia_retirada', 'C46']; h.evolutions = ['evo_retirada']; h.skillRunes = { r2_perforante: ['r2_retirada'] };
      (r as unknown as RunState).combat!.units[0]!.spells.push({ id: 'hechizo_retirado', cd: 0 });
    }));
    const r = solo();
    expect(r.heroes[0]).toMatchObject({ boons: [], relics: ['C46'], evolutions: [] });
    expect(r.combat!.units[0]!.spells.some((x) => x.id === 'hechizo_retirado')).toBe(false);
  });
  it('la clave de la sala alojada tolera datos rotos', () => {
    for (const bad of ['{', 'null', '7', '{"code":4}']) { store.set('rda_host', bad); expect(readHost()).toBeNull(); }
    store.set('rda_host', '{"code":"ABCD","secret":"x"}');
    expect(readHost()).toEqual({ code: 'ABCD', secret: 'x' });
  });
});

describe('RDA-UX-601 · sin límite de turno en solitario', () => {
  const fight = (owners: string[]): RunState => {
    const run = enterNode(newRun('TIME', 5, owners.map((o) => P(o))), 'combat');
    startCombat(run.combat!);
    // el primer turno es del anfitrión
    const c = run.combat!;
    c.turn = c.order.indexOf(c.units.find((u) => u.owner === owners[0])!.id);
    return run;
  };
  it('el turno no termina solo ni tras horas; se termina a mano y el siguiente tampoco lleva reloj', () => {
    const s = session();
    s.resume(fight(['h']));
    const c = s.run!.combat!, before = JSON.stringify(c);
    expect(s.turnEndsAt).toBe(0);
    vi.advanceTimersByTime(TURN_SECONDS * 1000 + 5000);
    vi.advanceTimersByTime(3 * HOUR);
    expect(JSON.stringify(c)).toBe(before);
    s.act({ a: 'end' });
    expect(JSON.stringify(c)).not.toBe(before);
    vi.advanceTimersByTime(MIN); // turnos de los enemigos
    if (!c.over) { expect(current(c)!.owner).toBe('h'); expect(s.turnEndsAt).toBe(0); }
  });
  it('al reanudar tampoco hay reloj', () => {
    const a = session();
    a.resume(fight(['h']));
    vi.advanceTimersByTime(2000);
    a.leave();
    vi.setSystemTime(Date.now() + DAY);
    const b = session();
    b.resume(solo());
    expect(b.turnEndsAt).toBe(0);
    vi.advanceTimersByTime(5 * MIN);
    expect(current(b.run!.combat!)!.owner).toBe('h');
  });
  it('en cooperativo el turno sigue durando 60 s y pasa solo', () => {
    const bus: Link[] = [], host = session('h', bus), guest = session('c', bus, false);
    host.resume(fight(['h', 'c']));
    const c = host.run!.combat!, id = current(c)!.id;
    expect(host.turnEndsAt).toBe(Date.now() + TURN_SECONDS * 1000);
    expect(guest.turnEndsAt).toBe(Date.now() + TURN_SECONDS * 1000);
    vi.advanceTimersByTime(TURN_SECONDS * 1000 - 100);
    expect(current(c)!.id).toBe(id);
    vi.advanceTimersByTime(200);
    expect(current(c)!.id).not.toBe(id);
  });
  it('un grupo con compañeros desconectados sigue siendo un grupo', () => {
    const bus: Link[] = [], host = session('h', bus), guest = session('c', bus, false);
    guest.leave();
    host.resume(fight(['h', 'c']));
    const c = host.run!.combat!, id = current(c)!.id;
    expect(isSoloRun(host.run)).toBe(false);
    expect(host.turnEndsAt).toBeGreaterThan(Date.now());
    vi.advanceTimersByTime(TURN_SECONDS * 1000 + 100);
    expect(current(c)!.id).not.toBe(id);
  });
});
