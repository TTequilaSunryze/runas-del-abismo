import { afterEach, describe, expect, it, vi } from 'vitest';
import { EVENT_PILOTS } from '../src/content/eventPilots';
import { followUps, hasMark, secretOpen } from '../src/content/branching';
import { decideEvent, openEvent, settleEvent2, type EventDecision } from '../src/game/events2';
import { chooseNode, eventDef, heroMaxHp, leaveNode, loadable, newRun, resolveEvent, type RunState } from '../src/game/run';
import { Session } from '../src/game/session';
import { readSolo } from '../src/game/snapshot';
import type { Peer, Transport } from '../src/net/transport';
import { allPaths } from '../src/game/map';
import { expeditionNodeId, resolveUnknown, resolveEventRarity } from '../src/game/expeditionMap';
import { isolateNarrativeCatalog, takeOpening } from './helpers';
isolateNarrativeCatalog();

/** Copia guardada de la partida; el transporte de estas pruebas es local. */
const solo = (): RunState => { const s = readSolo(); if (s.state !== 'ok') throw new Error(`guardado: ${s.state}`); return s.snap.run; };

function setup(id: string, owners = ['h']): RunState {
  const run = newRun('EVENTS', 19, owners.map((owner) => ({ owner, name: owner,
    cls: owner === 'c' ? 'clerigo' : 'arquero', routes: ['base'] })));
  delete run.catacombEventV; // Simula un guardado anterior a VS.03.9.3.
  run.event = openEvent(run, id);
  run.phase = 'event';
  return run;
}

function action(run: RunState, op: EventDecision['op'], option: string): EventDecision {
  return { a: 'event2', instance: run.event!.v2!.instance, op, option };
}

class MemoryLink implements Transport {
  readonly kind = 'local';
  private handlers = new Map<string, (payload: unknown, from: string) => void>();
  private onPeerChange = () => {};
  private onConnection = () => {};
  private online = true;
  constructor(readonly id: string, private links: MemoryLink[]) { links.push(this); }
  send(event: string, payload: unknown): void {
    if (this.online) for (const link of this.links) {
      if (link !== this && link.online) link.handlers.get(event)?.(structuredClone(payload), this.id);
    }
  }
  on(event: string, handler: (payload: unknown, from: string) => void): void { this.handlers.set(event, handler); }
  setPresence(): void {}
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

describe('VS.03.9.2', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it('VS.MAP.02.03: decisiones distintas, recibos personales, reconexión y avance después de ambos Continuar',()=>{
    vi.useFakeTimers();
    const entries=new Map<string,string>();
    vi.stubGlobal('localStorage',{getItem:(k:string)=>entries.get(k)??null,setItem:(k:string,v:string)=>entries.set(k,v),removeItem:(k:string)=>entries.delete(k)});
    const run=newRun('EVC',496,[{owner:'h',name:'H',cls:'arquero',routes:['base']},{owner:'c',name:'C',cls:'clerigo',routes:['base']}]);
    for(const h of run.heroes){h.relicOffers=[];h.runeOffers=[];h.relics=[];h.hp=1;}
    const path=allPaths({layers:run.map,links:run.links})[0]!;
    const depth=path.findIndex((i,l)=>run.map[l]![i]==='event'),idx=path[depth]!;
    run.step=depth;run.at=path[depth-1]!;run.trail=path.slice(0,depth);
    for(let rng=0;;rng++){const box={rng};if(resolveUnknown(box)==='event'&&resolveEventRarity(box)==='common'){run.rng=rng;break;}}
    const id=expeditionNodeId(run.zone,depth,idx);
    const links:MemoryLink[]=[];
    const hostLink=new MemoryLink('h',links),guestLink=new MemoryLink('c',links);
    const host=new Session(hostLink,'h',run.code,true,'');
    const guest=new Session(guestLink,'c',run.code,false,'');
    try {
      host.resume(run);guest.choose(idx);host.choose(idx);
      expect(guest.run!.event?.id).toBe('EVC.001');
      const ore=guest.run!.heroes[1]!.escofinas??0;
      const pay=action(guest.run!,'choose','minerales');
      guest.act(pay);guest.act(pay);
      expect(host.run!.heroes[1]!.escofinas).toBe(ore+2);
      const snapshot=solo();
      expect(snapshot.event!.v2!.participants.find(p=>p.owner==='c')!.receipt?.outcome).toBe('minerales');
      guestLink.connect(false);host.resume(snapshot);
      host.act(action(snapshot,'choose','beber'));
      const hostReceipt=host.run!.event!.v2!.participants.find(p=>p.owner==='h')!.receipt!;
      host.act(action(host.run!,'continue',hostReceipt.id));
      host.resolve();host.leaveNode();
      expect(host.run!.phase).toBe('event');
      guestLink.connect(true);
      expect(guest.run!.event!.v2!.participants.find(p=>p.owner==='c')!.receipt).toEqual(snapshot.event!.v2!.participants.find(p=>p.owner==='c')!.receipt);
      expect(guest.run!.heroes[0]!.hp).toBe(1+Math.ceil(heroMaxHp(guest.run!.heroes[0]!)*.15));
      guest.act(pay);expect(host.run!.heroes[1]!.escofinas).toBe(ore+2);
      const guestReceipt=guest.run!.event!.v2!.participants.find(p=>p.owner==='c')!.receipt!;
      const next=action(guest.run!,'continue',guestReceipt.id);
      guest.act(next);guest.act(next);
      expect(host.run!.phase).toBe('map');expect(guest.run!.phase).toBe('map');
      expect(host.run!.mapRewards?.[id]).toBe(true);
      expect(host.run!.mapUnknownEvents?.[id]?.resolution?.participants.every(p=>p.receipt?.continued)).toBe(true);
      expect(host.run!.heroes[1]!.escofinas).toBe(ore+2);
      expect(solo().mapUnknownEvents?.[id]?.resolution).toEqual(host.run!.mapUnknownEvents?.[id]?.resolution);
    } finally {host.leave();guest.leave();}
  });
  it('VS.MAP.02.02: desconexión del cliente y restauración del anfitrión tras revelar un acontecimiento',()=>{
    vi.useFakeTimers();
    const entries=new Map<string,string>();
    vi.stubGlobal('localStorage',{getItem:(k:string)=>entries.get(k)??null,setItem:(k:string,v:string)=>entries.set(k,v),removeItem:(k:string)=>entries.delete(k)});
    const run=newRun('UNKNOWN',496,[{owner:'h',name:'H',cls:'arquero',routes:['base']},{owner:'c',name:'C',cls:'clerigo',routes:['base']}]);
    for(const h of run.heroes){h.relicOffers=[];h.runeOffers=[];}
    const path=allPaths({layers:run.map,links:run.links})[0]!;
    const depth=path.findIndex((i,l)=>run.map[l]![i]==='event'),idx=path[depth]!;
    run.step=depth;run.at=path[depth-1]!;run.trail=path.slice(0,depth);
    for(let rng=0;;rng++)if(resolveUnknown({rng})==='event'){run.rng=rng;break;}
    const id=expeditionNodeId(run.zone,depth,idx);
    const links:MemoryLink[]=[];
    const hostLink=new MemoryLink('h',links),guestLink=new MemoryLink('c',links);
    const host=new Session(hostLink,'h',run.code,true,'');
    const guest=new Session(guestLink,'c',run.code,false,'');
    try {
      host.resume(run);guest.choose(idx);host.choose(idx);
      expect(guest.run!.phase).toBe('event');
      expect(guest.run!.mapResolved?.[id]).toBe('event');
      const saved=solo();
      expect(saved.mapUnknownEvents?.[id]?.eventId).toBe(guest.run!.event!.id);
      guestLink.connect(false);host.resume(saved);
      guestLink.connect(true);
      expect(guest.run!.mapResolved).toEqual(saved.mapResolved);
      expect(guest.run!.mapUnknownEvents).toEqual(saved.mapUnknownEvents);
      expect(guest.run!.event).toEqual(saved.event);
      expect(guest.run!.rng).toBe(saved.rng);
      guest.choose(idx);
      expect(host.run!.event).toEqual(saved.event);
    } finally {host.leave();guest.leave();}
  });

  it('conserva los cinco IDs en el catálogo, las expediciones anteriores y la votación abierta legada', () => {
    for (const id of Object.keys(EVENT_PILOTS)) expect(eventDef(setup(id))?.id).toBe(id);
    const run = setup('ofrendas');
    run.event = { id: 'ofrendas', votes: { h: 0 } };
    delete run.eventV;
    expect(loadable(run)).toBe(true);
    expect(openEvent(run, 'ofrendas').v2).toBeUndefined();
    resolveEvent(run, 'h');
    expect(run.heroes[0]!.boon.armor).toBe(2);
  });

  it('ofrendas en solo valida vida e instancia y aplica coste y recompensa una sola vez', () => {
    const run = setup('ofrendas');
    const hero = run.heroes[0]!;
    const cmd = action(run, 'choose', 'sangre');
    const initial = hero.hp;
    hero.hp = 1;
    expect(decideEvent(run, 'h', cmd)).toBe('Vida insuficiente');
    hero.hp = initial;
    expect(decideEvent(run, 'otro', cmd)).toBeTruthy();
    expect(decideEvent(run, 'h', { ...cmd, instance: 'otra' })).toBeTruthy();
    expect(decideEvent(run, 'h', cmd)).toBeNull();
    expect(decideEvent(run, 'h', cmd)).toBeTruthy();
    expect(hero.hp).toBe(initial - Math.ceil(initial / 4));
    expect(hero.boon.armor).toBe(2);
    expect(settleEvent2(run, 'h', ['h'])).toBe(true);
    leaveNode(run);
    run.event = openEvent(run, 'ofrendas');
    run.phase = 'event';
    expect(decideEvent(run, 'h', cmd)).toBeTruthy();
  });

  it('juicio reasigna al siguiente presente y valida la exclusividad por clase', () => {
    const run = setup('juicio', ['h', 'c', 'a', 'b']);
    run.heroes.find((h) => h.owner === 'c')!.hp = 100;
    run.event = openEvent(run, 'juicio');
    expect(run.event!.v2!.protagonist).toBe('c');
    const prayer = action(run, 'choose', 'plegaria');
    expect(decideEvent(run, 'h', prayer)).toBe('Decide el protagonista');
    expect(settleEvent2(run, 'h', ['a', 'b', 'h'])).toBe(true);
    expect(run.event!.v2!.protagonist).toBe('a');
    expect(decideEvent(run, 'a', prayer)).toBe('Opción exclusiva del Clérigo');
    expect(decideEvent(run, 'c', prayer)).toBe('Decide el protagonista');
    expect(decideEvent(run, 'a', action(run, 'choose', 'cargar'))).toBeNull();
    settleEvent2(run, 'h', ['a', 'b', 'c', 'h']);
    expect(run.heroes.map((h) => h.boon.initiative)).toEqual([undefined, undefined, 3, undefined]);

    const solo = setup('juicio', ['c']);
    const cleric = solo.heroes[0]!;
    cleric.hp = 1;
    expect(decideEvent(solo, 'c', action(solo, 'choose', 'plegaria'))).toBeNull();
    expect(cleric.hp).toBe(1 + Math.ceil(heroMaxHp(cleric) * 0.1));
  });

  it('cripta desempata por voto del host o por orden y conserva la emboscada en el snapshot', () => {
    for (const hostVotes of [true, false]) {
      const run = setup('cripta', ['h', 'c', 'b', 'a']);
      expect(decideEvent(run, 'c', action(run, 'vote', 'romper'))).toBeNull();
      expect(decideEvent(run, hostVotes ? 'h' : 'b', action(run, 'vote', 'dejar'))).toBeNull();
      expect(decideEvent(run, 'c', action(run, 'vote', 'dejar'))).toBeTruthy();
      const rng = run.rng;
      expect(settleEvent2(run, 'h', ['h', 'c', 'b'], true)).toBe(true);
      const restored = JSON.parse(JSON.stringify(run)) as RunState;
      expect(loadable(restored)).toBe(true);
      expect(restored.rng).toBe(rng);
      expect(restored.ambush).toBe(!hostVotes);
      expect(settleEvent2(restored, 'h', ['h'], true)).toBe(false);
    }
  });

  it('Cartógrafo nunca cobra al votar, rechaza oro insuficiente y permite cerrar sin aportes', () => {
    const run = setup('g4_cartografo', ['h', 'c']);
    const [host, guest] = run.heroes;
    host!.gold = 0;
    guest!.gold = 35;
    for (const owner of ['h', 'c']) expect(decideEvent(run, owner, action(run, 'vote', 'comprar'))).toBeNull();
    expect(decideEvent(run, 'c', action(run, 'pay', 'comprar'))).toBeTruthy();
    settleEvent2(run, 'h', ['h', 'c']);
    expect(guest!.gold).toBe(35);
    expect(decideEvent(run, 'h', action(run, 'pay', 'comprar'))).toBe('Oro insuficiente');
    expect(decideEvent(run, 'c', action(run, 'pass', 'comprar'))).toBeNull();
    settleEvent2(run, 'h', ['h'], true);
    expect(secretOpen(run)).toBe(false);
    expect(guest!.gold).toBe(35);
  });

  it('tres jugadores pueden terminar tras vencer la presencia de quien no votó', () => {
    vi.useFakeTimers();
    const run = setup('cripta', ['h', 'c', 'a']);
    const links: MemoryLink[] = [];
    const host = new Session(new MemoryLink('h', links), 'h', run.code, true, '');
    const guest = new Session(new MemoryLink('c', links), 'c', run.code, false, '');
    const absent = new MemoryLink('a', links);
    try {
      host.resume(run);
      host.act(action(run, 'vote', 'romper'));
      guest.act(action(run, 'vote', 'romper'));
      expect(run.event!.result).toBeUndefined();
      absent.connect(false);
      vi.advanceTimersByTime(12_000);
      expect(run.event!.v2!.winner).toBe('romper');
      expect(guest.run!.ambush).toBe(true);
    } finally {
      host.leave();
      guest.leave();
    }
  });

  it('anfitrión e invitado confirman un aporte, recuperan el recibo y abren la ruta encadenada', () => {
    vi.useFakeTimers();
    const entries = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => entries.set(key, value),
      removeItem: (key: string) => entries.delete(key),
    });
    const run = setup('g4_cartografo', ['h', 'c']);
    const links: MemoryLink[] = [];
    const hostLink = new MemoryLink('h', links);
    const guestLink = new MemoryLink('c', links);
    const host = new Session(hostLink, 'h', run.code, true, '');
    const guest = new Session(guestLink, 'c', run.code, false, '');
    const hp = run.heroes.map((h) => h.hp);
    try {
      host.resume(run);
      const cmd = action(guest.run!, 'vote', 'escoltar');
      host.act(cmd);
      guest.act(cmd);
      expect(guest.run!.event!.v2!.winner).toBe('escoltar');
      expect(run.heroes.map((h) => h.hp)).toEqual(hp);
      const payment = action(guest.run!, 'pay', 'escoltar');
      guest.act(payment);
      guest.act(payment);
      const saved = solo();
      expect(saved.heroes.map((h) => h.hp)).toEqual([hp[0], hp[1]! - Math.ceil(hp[1]! * 0.15)]);
      expect(saved.event!.v2!.participants.find((p) => p.owner === 'c')?.contribution).toBe('pay');
      guestLink.connect(false);
      host.resume(saved);
      host.act(action(saved, 'pass', 'escoltar'));
      expect(secretOpen(saved)).toBe(true);
      guestLink.connect(true);
      expect(guest.run!.event!.result).toBe(saved.event!.result);
      guest.act(payment);
      expect(host.run!.heroes.map((h) => h.hp)).toEqual([hp[0], hp[1]! - Math.ceil(hp[1]! * 0.15)]);
      expect(hasMark(saved, 'g4_carto_amigo')).toBe(true);
      leaveNode(saved);
      saved.zone = 1;
      saved.step = 0;
      saved.at = -1;
      saved.map = [['event']];
      saved.links = [];
      saved.trail = [];
      takeOpening(saved); // obligatoria antes de la primera sala
      // la continuación manda sobre los demás acontecimientos cuando la sala desconocida resulta ser uno
      for (let rng = 0; ; rng++) if (resolveUnknown({ rng }, saved.noTreasure === 1) === 'event') { saved.rng = rng; break; }
      expect(followUps(saved)[0]?.id).toBe('g4_carto_refugio');
      chooseNode(saved, 0);
      expect(saved.event?.id).toBe('g4_carto_refugio');
      expect(decideEvent(saved, 'h', action(saved, 'vote', 'prisionero'))).toBeTruthy();
      const gold = saved.heroes.map((h) => h.gold);
      expect(decideEvent(saved, 'h', action(saved, 'vote', 'mapa'))).toBeNull();
      expect(settleEvent2(saved, 'h', ['h'])).toBe(true);
      expect(secretOpen(saved)).toBe(true);
      expect(hasMark(saved, 'g4_carto_amigo')).toBe(false);
      expect(saved.heroes.map((h) => h.gold)).toEqual(gold.map((n) => n + 25));
    } finally {
      host.leave();
      guest.leave();
    }
  });
});
