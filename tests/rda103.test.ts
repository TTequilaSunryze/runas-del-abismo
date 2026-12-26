import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openEvent, type EventDecision } from '../src/game/events2';
import { availableNodes, newRun, genLoot, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import { current } from '../src/core/combat/engine';
import { saveRun } from '../src/net/transport';
import { persistRoom, retryFinal } from '../src/game/roomSave';
import { readRoom, pendingFinal, readHost } from '../src/game/snapshot';
import { meta, settle } from '../src/game/meta';
import type { Peer, Transport } from '../src/net/transport';

vi.mock('../src/net/transport', () => ({ saveRun: vi.fn(async () => true) }));

class MemoryLink implements Transport {
  readonly kind = 'online';
  private handlers = new Map<string, (payload: unknown, from: string) => void>();
  private onPeerChange = () => { };
  private onConnection = () => { };
  private online = true;
  constructor(readonly id: string, private links: MemoryLink[]) { links.push(this); }
  copies = 1;
  last = new Map<string, unknown>();
  replay(event: string, p: unknown) { this.send(event, p); }
  send(event: string, payload: unknown): void {
    this.last.set(event, structuredClone(payload));
    for (let i = 0; i < this.copies; i++) if (this.online) for (const link of this.links) {
      if (link !== this && link.online) link.handlers.get(event)?.(structuredClone(payload), this.id);
    }
  }
  on(event: string, handler: (payload: unknown, from: string) => void): void { this.handlers.set(event, handler); }
  setPresence(): void { }
  peers(): Peer[] { return this.links.filter((x) => x !== this && x.online).map((x) => ({ id: x.id, data: {} })); }
  onPeers(fn: () => void): void { this.onPeerChange = fn; }
  onReconnect(fn: () => void): void { this.onConnection = fn; }
  leave(): void { this.connect(false); }
  connected(): boolean { return this.online; }
  connect(online: boolean): void {
    this.online = online;
    if (online) this.onConnection();
    for (const link of this.links) if (link.online) link.onPeerChange();
  }
}


const sessions: Session[] = [];
const data = new Map<string, string>();
beforeEach(() => {
  vi.useFakeTimers();
  data.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v), removeItem: (k: string) => data.delete(k) });
});
afterEach(() => {
  for (const s of sessions.splice(0)) s.leave();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
function join(bus: MemoryLink[], id: string, host = false, ready = true) {
  const s = new Session(new MemoryLink(id, bus), id, 'TEST', host, '');
  sessions.push(s);
  s.announce({ name: id, host, ready, cls: 'zorro', routes: ['base'] });
  return s;
}
function room(n = 2, event = '') {
  const bus: MemoryLink[] = [];
  const ss = Array.from({ length: n }, (_, i) => join(bus, i ? 'c' + i : 'h', !i));
  const run = newRun('TEST', 496, ss.map(s => ({ owner: s.myId, name: s.myId, cls: 'zorro', routes: ['base'] })));
  for (const hero of run.heroes) { hero.relicOffers = []; hero.runeOffers = []; }
  if (event) { run.phase = 'event'; run.event = openEvent(run, event); }
  const h = ss[0], guest = ss[n - 1];
  h.resume(run);
  return { ss, h, guest, run, bus, link: bus[n - 1] };
}
function eventAct(s: Session, op: EventDecision['op'], option = '') {
  const state = s.run!.event!.v2!;
  s.act({ a: 'event2', instance: state.instance, op, option: option || state.participants.find(p => p.owner === s.myId)!.receipt!.id });
}

it('400 · sin recibo ajeno tras el margen', () => {
  const { h, run, link } = room(2, 'EVC.001');
  link.connect(false);
  eventAct(h, 'choose', 'minerales');
  eventAct(h, 'continue');
  vi.advanceTimersByTime(7999);
  expect(run.phase).toBe('event');
  vi.advanceTimersByTime(1);
  expect(run.phase).toBe('map');
});
it('400 · Catacumbas sala 2', () => {
  const { h, run, link } = room();
  run.step = 1; run.at = 0; run.trail = [0];
  run.heroes[1].bossOffer = [{ kind: 'spell', id: 'p' }];
  link.connect(false);
  vi.advanceTimersByTime(10000);
  h.choose(availableNodes(run)[0]);
  expect(run.phase).toBe('combat');
});
it('408 · el sync escribe la referencia del invitado', () => {
  const { h } = room();
  data.clear();
  vi.advanceTimersByTime(3100);
  expect(readRoom()).toMatchObject({ code: h.code, host: false, local: false });
});
it('414 · el anfitrión debe verificar Listo', () => {
  const bus: MemoryLink[] = [];
  const host = join(bus, 'h', true);
  join(bus, 'c', false, false);
  host.startRun();
  expect(host.run).toBeNull();
});
it('413 · recalcular el daño no vuelve a pagar', () => {
  const { run } = room();
  run.phase = 'won';
  const before = meta().stats.runs;
  settle(run, 'h'); run.heroes[0].stats.dmg++;
  settle(run, 'h');
  expect(meta().stats.runs).toBe(before + 1);
});

// Auditoría D/coop2 y coop3. Sin tocar una cuenta ni el transporte remoto.
for (const n of [2, 3, 4]) for (const offline of [true, false]) {
  const title = n + 'J · ' + (offline ? 'desconectado' : 'inactivo');
  function advance(h: Session, link: MemoryLink) {
    if (offline) {
      link.connect(false);
      vi.advanceTimersByTime(8000);
    } else {
      const w = h.waits().find(x => x.id === link.id)!;
      expect(w.left).toBe(60);
      vi.advanceTimersByTime(59999);
      h.continueWithout(link.id, w.token!);
      expect(h.waits().find(x => x.id === link.id)?.left).toBe(1);
      vi.advanceTimersByTime(1);
      h.continueWithout(link.id, w.token!);
    }
  }
  for (const id of ['EVC.001', 'EVC.020', 'EVC.030']) for (const stage of ['elegir', 'continuar']) {
    it(title + ' · ' + id + ' · ' + stage, () => {
      const { ss, run, h, link, guest } = room(n, id);
      const all = stage === 'continuar' ? ss : ss.slice(0, -1);
      const before = run.heroes.map(x => [x.hp, x.gold, x.escofinas ?? 0]);
      const state = run.event!.v2!;
      for (const s of all) {
        if (id === 'EVC.001') eventAct(s, 'choose', 'minerales');
        else eventAct(s, 'vote', id === 'EVC.020' ? 'contra' : 'voluntario');
      }
      if (stage === 'elegir' && id !== 'EVC.001') advance(h, link);
      if (id === 'EVC.030') {
        for (const s of all) eventAct(s, 'pass', 'voluntario');
        if (stage === 'elegir' && !offline) advance(h, link);
      }
      for (const s of ss.slice(0, -1)) eventAct(s, 'continue');
      if (stage === 'continuar' || id === 'EVC.001' || !offline) advance(h, link);
      expect(run.phase).toBe('map');
      expect(run.step).toBe(1);
      expect(state.participants.find(x => x.owner === guest.myId)?.receipt?.continued).toBeFalsy();
      const last = run.heroes[n - 1];
      if (stage === 'elegir') expect(last.hp).toBe(before[n - 1][0]);
      expect(last.gold).toBe(before[n - 1][1]);
      expect(last.escofinas ?? 0).toBe(before[n - 1][2] + (id === 'EVC.020' ? 3 : id === 'EVC.001' && stage === 'continuar' ? 2 : 0));
      link.connect(true);
      vi.advanceTimersByTime(3100);
      for (const s of ss) expect(s.run).toEqual(run);
    });
  }
  for (const type of ['reliquia', 'runa inicial', 'hechizo', 'botín', 'elección', 'tienda', 'descanso', 'mapa']) {
    it(title + ' · ' + type, () => {
      const { h, ss, run, link } = room(n);
      const x = run.heroes[n - 1];
      if (type === 'hechizo' || type === 'runa inicial') {
        run.step = type === 'hechizo' ? 1 : 2; run.at = 0; run.trail = Array(run.step).fill(0);
      }
      if (type === 'reliquia') x.relicOffers = newRun('TEST', 496, [x]).heroes[0].relicOffers;
      if (type === 'runa inicial') x.runeOffers = [{ src: 'start', sys: 2, runes: ['prueba'] }];
      if (type === 'hechizo' || type === 'elección') x.bossOffer = [{ kind: 'gold', amount: 17 }];
      if (type === 'botín') run.offers[x.owner] = [genLoot(run)];
      if (type === 'tienda') { run.phase = 'shop'; run.stamp = 1; }
      if (type === 'descanso') {
        run.phase = 'room'; run.stamp = 1;
        run.room = { kind: 'rest', zone: 0, picks: {}, lines: [] };
        for (const other of ss.slice(0, -1)) run.room.picks[other.myId] = 0;
      }
      h.resume(run);
      const offers = structuredClone([x.runeOffers, x.relicOffers, x.bossOffer, run.offers[x.owner]]);
      const idx = availableNodes(run)[0], step = run.step;
      if (run.phase === 'map') for (const s of ss.slice(0, -1)) s.choose(idx);
      else for (const s of ss.slice(1, -1)) s.act({ a: 'ready', value: true });
      advance(h, link);
      if (type === 'tienda' || type === 'descanso') h.leaveNode();
      expect(run.step > step || run.phase !== 'map' && run.phase !== 'room' && run.phase !== 'shop' || run.trail[step] === idx).toBe(true);
      expect([x.runeOffers, x.relicOffers, x.bossOffer ?? x.heldOffers?.[0] ?? null, run.offers[x.owner]]).toEqual(offers);
      link.connect(true);
      vi.advanceTimersByTime(3000);
      for (const s of ss) expect(s.run).toEqual(run);
    });
  }
  it(title + ' · despliegue y turno', () => {
    const { h, ss, run, link } = room(n);
    for (const s of ss) s.choose(availableNodes(run)[0]);
    const c = run.combat!;
    if (offline) link.connect(false);
    expect(c.deploy).toBeTruthy();
    vi.advanceTimersByTime(30000);
    expect(c.deploy).toBeFalsy();
    for (let i = 0; i < 60 && current(c)?.owner !== link.id; i++) {
      if (current(c)?.ai) vi.advanceTimersByTime(1000);
      else h.skipTurn();
    }
    expect(current(c)?.owner).toBe(link.id);
    const left = h.turnEndsAt - Date.now();
    expect(left).toBeGreaterThan(58000);
    vi.advanceTimersByTime(left - 1);
    expect(current(c)?.owner).toBe(link.id);
    vi.advanceTimersByTime(1);
    expect(current(c)?.owner).not.toBe(link.id);
  });
}


it('protagonista ausente, dos bajas, regreso antes de vencer y después de avanzar', () => {
  const { h, ss, run, bus } = room(3);
  run.heroes[2].hp = 100;
  run.phase = 'event'; run.event = openEvent(run, 'juicio'); h.resume(run);
  for (const l of bus.slice(1)) l.connect(false);
  vi.advanceTimersByTime(7999);
  expect(run.event.v2?.protagonist).toBe('c2');
  bus[2].connect(true);
  vi.advanceTimersByTime(2001);
  expect(run.event.v2?.protagonist).toBe('c2');
  bus[2].connect(false);
  vi.advanceTimersByTime(10000);
  expect(run.event.v2?.protagonist).toBe('h');
  eventAct(h, 'choose', 'cargar');
  h.leaveNode();
  expect(run.phase).toBe('map');
  bus[1].connect(true);
  expect(ss[1].run).toEqual(run);
});
it('el mensaje anterior no salta el recibo siguiente, tampoco un cliente', () => {
  const { h, guest, run, link } = room(2, 'EVC.001');
  const w = h.waits()[0];
  vi.advanceTimersByTime(60000);
  guest.continueWithout(w.id, w.token!); guest.expel('h', w.scope);
  eventAct(guest, 'choose', 'minerales');
  const ore = run.heroes[1].escofinas;
  h.continueWithout(w.id, w.token!);
  expect(h.waits()[0].left).toBe(60);
  link.replay('act', link.last.get('act'));
  expect(run.heroes[1].escofinas).toBe(ore);
  expect(run.coop!.excluded).toEqual([]);
  const next = h.waits()[0];
  h.expel(next.id, next.scope);
  expect(guest.issue).toMatch(/expuls/);
  eventAct(guest, 'continue');
  expect(run.event!.v2!.participants.find(x => x.owner === 'c1')!.receipt?.continued).toBeFalsy();
  eventAct(h, 'choose', 'minerales'); eventAct(h, 'continue');
  expect(run.phase).toBe('map');
  expect(run.heroes).toHaveLength(2);
});
it('el primero en resolver conserva la decisión frente a una entrega tardía', () => {
  const { h, guest, run, link } = room(2, 'EVC.001');
  const w = h.waits()[0];
  link.copies = 0;
  eventAct(guest, 'choose', 'minerales');
  const prev = run.heroes[1].escofinas;
  link.copies = 1;
  vi.advanceTimersByTime(60001);
  h.continueWithout(w.id, w.token!);
  link.replay('act', link.last.get('act'));
  expect(run.heroes[1].escofinas).toBe(prev);
  eventAct(h, 'choose', 'minerales'); eventAct(h, 'continue');
  expect(run.step).toBe(1);
});
it('pausa real de la sesión, recarga del anfitrión y convergencia', () => {
  const { h, run, guest, bus } = room(2, 'EVC.001');
  eventAct(h, 'choose', 'minerales');
  const copy = structuredClone(run);
  h.leave();
  vi.advanceTimersByTime(90000);
  expect(guest.paused()).toBe(true);
  eventAct(guest, 'choose', 'minerales');
  expect(guest.run).toEqual(copy);
  const resumed = join(bus, 'h', true);
  resumed.resume(copy);
  expect(guest.paused()).toBe(false);
  expect(resumed.waits()[0].left).toBe(60);
  expect(guest.run).toEqual(copy);
  eventAct(guest, 'choose', 'minerales'); eventAct(guest, 'continue'); eventAct(resumed, 'continue');
  expect(guest.run?.phase).toBe('map');
});
it('sala de cuatro, quinto rechazado, mismo invitado tras recargar, ID y plazo de sala', () => {
  const { run, guest, bus } = room(4);
  const extra = join(bus, 'e');
  vi.advanceTimersByTime(3000);
  expect(extra.issue).toMatch(/llena/);
  guest.leave();
  const next = join(bus, 'c3'); next.expectRoom(run.coop!.id);
  vi.advanceTimersByTime(3000);
  expect(next.run).toEqual(run);
  expect(readRoom()?.run).toBeUndefined();
  expect(readRoom()?.expedition).toBe(run.coop!.id);
  vi.setSystemTime(Date.now() + 1800001); expect(readRoom()).toBeNull();
});
it('dos creaciones simultáneas y anuncio Listo desordenado', () => {
  const bus: MemoryLink[] = [];
  const h = join(bus, 'h', true), c = join(bus, 'c', false, false);
  const delayed = bus[1].last.get('here');
  c.announce({ name: 'c', cls: 'zorro', routes: ['base'], ready: true });
  bus[1].replay('here', delayed);
  expect(h.lobby()[1].ready).toBe(true);
  const h2 = join(bus, 'otro', true);
  vi.advanceTimersByTime(2000);
  h.startRun(); h2.startRun();
  expect(h.run).toBeNull(); expect(h2.run).toBeNull();
  expect(h.issue).toMatch(/ocupado/);
});
it('duplicados y desorden de Listo y de sync. La pérdida se recupera por latido', () => {
  const { h, run, guest, bus, link } = room();
  run.phase = 'shop'; run.stamp = 2; h.resume(run);
  const old = bus[0].last.get('sync');
  link.copies = 2;
  guest.act({ a: 'ready', value: true });
  const first = link.last.get('act');
  expect(run.ready.c1).toBe(2);
  guest.act({ a: 'ready', value: false });
  link.replay('act', first);
  expect(run.ready.c1).toBe(-1);
  bus[0].replay('sync', old);
  expect(guest.run).toEqual(run);
  bus[0].copies = 0;
  guest.act({ a: 'ready', value: true });
  expect(guest.run).not.toEqual(run);
  bus[0].copies = 2;
  vi.advanceTimersByTime(3000);
  expect(guest.run).toEqual(run);
});
it('varias recompensas exactas, mismo héroe y cobro único', () => {
  const { h, run, link, guest } = room();
  const x = run.heroes[1], before = x.gold;
  run.step = 1; run.trail = [0]; run.at = 0;
  x.bossOffer = [{ kind: 'gold', amount: 17 }];
  link.connect(false); vi.advanceTimersByTime(8000);
  h.choose(availableNodes(run)[0]);
  expect(x.heldOffers?.[0]).toEqual([{ kind: 'gold', amount: 17 }]);
  run.combat!.over = 'win';
  h.resume(run);
  vi.advanceTimersByTime(4000);
  expect(x.gold).toBeGreaterThan(before);
  const bank = x.gold, options = structuredClone(x.runeOffers);
  expect(options?.length).toBeGreaterThan(0);
  link.connect(true); link.copies = 2;
  guest.act({ a: 'bossreward', idx: 0 });
  expect(x.gold).toBe(bank + 17);
  expect(x.runeOffers).toEqual(options);
  expect(guest.run).toEqual(run);
});
it('dos expediciones con el mismo código, varios beneficiarios, cierre repetido y copia antigua', async () => {
  const bus: MemoryLink[] = [];
  const h = join(bus, 'h', true); join(bus, 'c');
  h.startRun();
  const old = structuredClone(h.run!), r = h.run!;
  const before = meta().stats.runs;
  r.phase = 'lost';
  settle(r, 'h'); settle(r, 'c'); settle(r, 'h');
  persistRoom(r, '', () => { });
  await vi.advanceTimersByTimeAsync(1);
  expect(readRoom()).toBeNull();
  expect(readHost()).toBeNull();
  h.backToLobby(); h.resume(old); expect(h.run).toBeNull();
  h.startRun(); expect(h.run!.coop!.id).not.toBe(r.coop!.id);
  h.run!.phase = 'won';
  settle(h.run!, 'h');
  expect(meta().stats.runs).toBe(before + 3);
  const s = join([], 'c'); s.expectRoom(r.coop!.id);
  expect(s.recoverFinal(h.run!)).toBe(false);
  expect(s.recoverFinal(r)).toBe(true);
  expect(s.recoverFinal(r)).toBe(false);
  expect(meta().stats.runs).toBe(before + 3);
});
it('escritura en vuelo, cierre fallido, reintento tras salir. Sin resucitar ni tocar otra sala', async () => {
  const save = vi.mocked(saveRun);
  const { run, h } = room();
  await vi.advanceTimersByTimeAsync(1);
  const writes: string[] = [];
  let release!: (v: boolean) => void;
  save.mockImplementationOnce(async (_c, _s, r) => { writes.push((r as RunState).phase); return new Promise<boolean>(done => { release = done; }); });
  save.mockImplementationOnce(async (_c, _s, r) => { writes.push((r as RunState).phase); return false; });
  data.set('rda_host', JSON.stringify({ code: run.code, secret: 'local' }));
  data.set('rda_snap', 'solo');
  const before = structuredClone(run);
  persistRoom(run, 'local', () => { });
  run.phase = 'lost';
  persistRoom(run, 'local', () => { });
  h.leave(); release(true); await vi.advanceTimersByTimeAsync(1);
  expect(writes).toEqual(['map', 'lost']);
  expect(pendingFinal('TEST')?.phase).toBe('lost');
  expect(readRoom()).toBeNull();
  expect(readHost()?.code).toBe('TEST');
  const newer = JSON.stringify({ code: 'OTRA', expedition: 'otra', at: Date.now(), local: false });
  data.set('rda_room', newer);
  retryFinal(); await vi.advanceTimersByTimeAsync(1);
  persistRoom(before, 'local', () => { });
  expect((save.mock.calls.at(-1)![2] as RunState).phase).toBe('lost');
  expect(pendingFinal('TEST')).toBeUndefined();
  expect(data.get('rda_snap')).toBe('solo'); expect(data.get('rda_room')).toBe(newer);
});

it('votación histórica con coste, la abstención no cobra ni entrega una compra', () => {
  const { h, run, link } = room(2, 'c_mercader_ciego');
  for (const x of run.heroes) x.gold = 100;
  const before = structuredClone(run.heroes[1]);
  link.connect(false); h.act({ a: 'vote', idx: 0 });
  vi.advanceTimersByTime(8000);
  expect(run.event?.result).toBeTruthy();
  expect(run.heroes[0].gold).toBe(50);
  expect(run.heroes[1]).toEqual(before);
});
it('host desconectado en despliegue no consume el reloj', () => {
  const { ss, bus, run, h } = room();
  for (const s of ss) s.choose(availableNodes(run)[0]);
  vi.advanceTimersByTime(4000);
  bus[0].connect(false);
  vi.advanceTimersByTime(90000);
  expect(run.combat!.deploy).toBeTruthy();
  bus[0].connect(true);
  expect(h.turnEndsAt - Date.now()).toBeGreaterThanOrEqual(24000);
  vi.advanceTimersByTime(26000);
  expect(run.combat!.deploy).toBeFalsy();
});
it('derrota real del motor, dos recibos, final reenviado y retorno sin anfitrión', async () => {
  const { h, run, guest, link } = room();
  run.coop!.id = 'terminal-496';
  const restored = join([], 'c1');
  restored.expectRoom(run.coop!.id);
  link.connect(false);
  h.choose(availableNodes(run)[0]); h.goNow();
  run.combat!.over = 'lose'; h.resume(run);
  await vi.advanceTimersByTimeAsync(5000);
  expect(run.phase).toBe('lost');
  const end = vi.mocked(saveRun).mock.calls.at(-1)![2] as RunState;
  expect(end.phase).toBe('lost');
  expect(restored.recoverFinal(end)).toBe(true);
  const runs = meta().stats.runs;
  settle(end, h.myId); settle(end, guest.myId); settle(structuredClone(end), guest.myId);
  expect(meta().stats.runs).toBe(runs + 2);
  h.leave();
  expect(restored.run).toEqual(run);
});
it('abandonar definitivamente no paga, salir al menú y recargar no cierran', async () => {
  const { run, h } = room();
  h.leave();
  expect(run.phase).toBe('map');
  const before = meta().stats.runs;
  run.phase = 'lost'; run.coop!.abandoned = true;
  const guest = join([], 'c1'); guest.expectRoom(run.coop!.id);
  expect(guest.recoverFinal(run)).toBe(true);
  expect(guest.issue).toMatch(/cerró/);
  expect(settle(run, 'h')).toBeNull();
  expect(meta().stats.runs).toBe(before);
});
it('las dos etapas del aporte tienen plazos independientes y el voluntario paga una vez', () => {
  const { h, guest, link, run } = room(2, 'EVC.030');
  const old = h.waits()[0];
  vi.advanceTimersByTime(60000);
  eventAct(h, 'vote', 'voluntario'); eventAct(guest, 'vote', 'voluntario');
  h.continueWithout(old.id, old.token!);
  expect(h.waits()[0].left).toBe(60);
  link.copies = 2;
  eventAct(guest, 'pay', 'voluntario');
  const hp = run.heroes[1].hp;
  expect(run.event!.v2!.narrativeResolved).toBe(true);
  expect(h.waits()[0].left).toBe(60);
  eventAct(guest, 'continue'); eventAct(h, 'continue');
  expect(run.heroes[1].hp).toBe(hp);
  expect(run.phase).toBe('map');
});
it('la sesión de sala con un héroe conserva el límite de turno', () => {
  const h = join([], 'h', true); h.startRun();
  const r = h.run!; r.heroes[0].relicOffers = [];
  h.choose(availableNodes(r)[0]);
  if (r.combat?.deploy) h.act({ a: 'deployready', force: true });
  for (let i = 0; i < 30 && current(r.combat!)?.ai; i++) vi.advanceTimersByTime(100);
  expect(h.turnEndsAt - Date.now()).toBeGreaterThan(59000);
});
it('las claves históricas se conservan al migrar un cobro', () => {
  const { run } = room();
  run.phase = 'lost'; run.coop!.id = 'legacy-prueba';
  const m = meta(), before = m.stats.runs;
  m.claimed.push([run.code, run.zone, run.step, run.fight, run.heroes.map(x => x.stats.dmg).join('.')].join(':'));
  expect(settle(run, 'h')).toBeNull();
  run.heroes[0].stats.dmg++;
  expect(settle(run, 'h')).toBeNull();
  expect(m.stats.runs).toBe(before);
});
