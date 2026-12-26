import {afterEach,describe,expect,it,vi} from 'vitest';
import {NARRATIVE_EVENTS,type NarrativeEvent} from '../src/content/narrativeEvents';
import {CATACOMB_CHAINS,chainJournal,futureUnknowns,chainCanAppear} from '../src/game/narrativeChains';
import {EXPEDITION_PROFILES,profileWithoutTreasure,validateExpeditionMap,resolveUnknown,resolveEventRarity,type EventRarity} from '../src/game/expeditionMap';
import {allPaths} from '../src/game/map';
import {chooseNode,leaveNode,advanceZone,newRun,migrateRun,revealedMapKind,type RunState} from '../src/game/run';
import {decideEvent,settleEvent2,selectNarrativeEvent,type EventDecision} from '../src/game/events2';
import {Session} from '../src/game/session';
import {readSolo} from '../src/game/snapshot';
import type {Peer,Transport} from '../src/net/transport';
import {EVENT_SCENE_CATALOG,EVENT_SCENES} from '../src/render/eventScenes';

const catalog=NARRATIVE_EVENTS as Record<string,NarrativeEvent>;
import { isolateNarrativeCatalog } from './helpers';
isolateNarrativeCatalog();
/** Copia guardada de la partida; el transporte de estas pruebas es local. */
const solo=():RunState=>{const s=readSolo();if(s.state!=='ok')throw new Error(`guardado: ${s.state}`);return s.snap.run;};
const fixtures=new Set<string>();
const ids=Object.keys(CATACOMB_CHAINS) as (keyof typeof CATACOMB_CHAINS)[];
const rarityOf=(id:string):EventRarity=>id.startsWith('EVC')?'common':id.startsWith('EVR')?'rare':'legendary';
function define(id:typeof ids[number],mode:'individual'|'group'='individual'){
  const next=CATACOMB_CHAINS[id],rarity=rarityOf(id);
  const start={id:'aceptar',label:'Aceptar (prueba)',hint:'',result:'Resultado de inicio controlado.',startsChain:{hint:'Pista de prueba: un símbolo.',lostText:'Desenlace perdido de prueba.'}};
  const decline={id:'pasar',label:'Pasar (prueba)',hint:'',result:'Sin aceptación.'};
  const reward={id:'resolver',label:'Resolver (prueba)',hint:'',result:'Desenlace controlado.'};
  const base=(eventId:string)=>({id:eventId,zone:0,rarity,title:eventId,sceneId:eventId,intro:'Escenario exclusivo de pruebas.'});
  catalog[id]=mode==='individual'?{...base(id),mode,options:[start,decline]}:{...base(id),mode,options:[start,decline]};
  catalog[next]=mode==='individual'
    ?{...base(next),mode,options:[{...reward,effects:[{kind:'escofinas',amount:7}]}]}
    :{...base(next),mode,options:[{...reward,effects:[{kind:'party',effect:{kind:'escofinas',amount:7}}]}]};
  fixtures.add(id); fixtures.add(next);
}
afterEach(()=>{for(const id of fixtures)delete catalog[id];fixtures.clear();vi.useRealTimers();vi.unstubAllGlobals();});
const clone=(run:RunState):RunState=>JSON.parse(JSON.stringify(run));
const players=[{owner:'h',name:'H',cls:'arquero' as const,routes:['base']},{owner:'c',name:'C',cls:'clerigo' as const,routes:['base']}];
function runAt(minUnknown=2){
  for(let seed=496;seed<1500;seed++){
    const run=newRun('CHAIN',seed,players);
    const paths=allPaths({layers:run.map,links:run.links});
    const path=paths.find(p=>p.filter((i,d)=>run.map[d]?.[i]==='event').length>=minUnknown);
    if(!path)continue;
    for(const h of run.heroes){h.relicOffers=[];h.runeOffers=[];h.relics=[];h.bossOffer=null;}
    run.eventsSeen=['EVC.001'];
    const depth=path.findIndex((i,d)=>run.map[d]?.[i]==='event');
    position(run,path,depth);
    return {run,path,paths,depth};
  }
  throw Error('Sin ruta de prueba');
}
function position(run:RunState,path:number[],depth:number){
  run.step=depth;run.at=path[depth-1]??-1;run.trail=path.slice(0,depth);run.phase='map';
}
function rngFor(rarity:EventRarity){
  for(let rng=0;rng<10000;rng++){const box={rng};if(resolveUnknown(box)==='event'&&resolveEventRarity(box)===rarity)return rng;}
  throw Error('Semilla no encontrada');
}
function action(run:RunState,op:EventDecision['op'],option:string):EventDecision{return {a:'event2',instance:run.event!.v2!.instance,op,option};}
function openOrigin(run:RunState,index:number,id:string){
  run.rng=rngFor(rarityOf(id));chooseNode(run,index);expect(run.event?.id).toBe(id);
}
function choose(run:RunState,owner:string,option:string,op:EventDecision['op']='choose'){
  return decideEvent(run,owner,action(run,op,option));
}
function finish(run:RunState){
  const participants=run.event!.v2!.participants;
  for(const p of participants)expect(choose(run,p.owner,p.receipt!.id,'continue')).toBeNull();
  expect(settleEvent2(run,'h',['h','c'])).toBe(true);
  leaveNode(run);expect(run.phase).toBe('map');
}
function goReserved(run:RunState,paths:number[][],id:string){
  const chain=run.narrativeChains!.find(c=>c.id===id)!;
  const {depth,index}=chain.reserved;
  const path=paths.find(p=>p[depth]===index&&run.trail.every((i,d)=>p[d]===i))!;
  expect(path).toBeDefined();position(run,path,depth);
  const rng=run.rng;chooseNode(run,index);
  expect(run.rng).toBe(rng);expect(run.event?.id).toBe(chain.continuation);
  expect(run.mapUnknownEvents?.[chain.reserved.id]).toMatchObject({eventId:chain.continuation,rarity:chain.rarity});
}

describe('VS.MAP.02.04 · infraestructura sin contenido nuevo',()=>{
  it('sin definiciones aprobadas no hay nuevas entradas ni continuaciones jugables',()=>{
    expect(Object.keys(catalog)).toEqual(['EVC.001']);
    const {run}=runAt();for(const id of ids){
      expect(chainCanAppear(run,id)).toBe(false);
      expect(EVENT_SCENES[id]).toBeDefined();
      expect(EVENT_SCENE_CATALOG.find(e=>e.id===CATACOMB_CHAINS[id])?.continuationOf).toBe(id);
    }
    expect(run.narrativeChains).toBeUndefined();
  });
  for(const id of ids)it(`${id}: reserva alcanzable, recibo personal, restauración y final único`,()=>{
    define(id);const {run,path,paths,depth}=runAt();
    const graph=JSON.stringify([run.map,run.links]),ore=run.heroes.map(h=>h.escofinas??0);
    openOrigin(run,path[depth]!,id);
    const before=run.rng,eligible=futureUnknowns(run);
    expect(choose(run,'h','aceptar')).toBeNull();
    const chain=run.narrativeChains![0]!;
    expect(chain.reserved).toEqual(eligible.at(-1));expect(run.rng).toBe(before);
    expect(revealedMapKind(run,chain.reserved.depth,chain.reserved.index)).toBe('event');
    expect(run.mapResolved?.[chain.reserved.id]).toBeUndefined();
    expect(chainJournal(run,'h')).toEqual([{title:id,status:'active',text:'Pista de prueba: un símbolo.'}]);
    expect(chainJournal(run,'c')).toEqual([]);
    expect(JSON.stringify(chainJournal(run,'h'))).not.toContain(chain.reserved.id);
    const stable=clone(run);expect(choose(run,'h','aceptar')).not.toBeNull();expect(run).toEqual(stable);
    expect(choose(run,'c','pasar')).toBeNull();finish(run);
    const restored=clone(run);migrateRun(restored);expect(restored.narrativeChains).toEqual(run.narrativeChains);
    goReserved(restored,paths,id);
    expect(restored.event!.v2!.participants.map(p=>p.owner)).toEqual(['h']);
    expect(choose(restored,'c','resolver')).not.toBeNull();
    expect(choose(restored,'h','resolver')).toBeNull();
    const paid=clone(restored);expect(choose(restored,'h','resolver')).not.toBeNull();expect(restored).toEqual(paid);
    migrateRun(paid);finish(paid);
    expect(paid.narrativeChains![0]!.status).toBe('completed');
    expect(paid.narrativeChains![0]!.resolution?.participants[0]!.receipt?.consequences).toEqual([{kind:'escofinas',amount:7}]);
    expect(paid.heroes.map(h=>h.escofinas??0)).toEqual([ore[0]!+7,ore[1]]);
    expect(paid.mapRewards?.[chain.reserved.id]).toBe(true);
    expect(JSON.stringify([paid.map,paid.links])).toBe(graph);
    expect(validateExpeditionMap({layers:paid.map,links:paid.links},paid.noTreasure?profileWithoutTreasure(EXPEDITION_PROFILES[0]!):EXPEDITION_PROFILES[0]!)).toEqual([]);
    expect(chainJournal(paid,'h')[0]?.status).toBe('completed');
    expect(selectNarrativeEvent(paid,rarityOf(id))).toBeUndefined();
  });
  it('dos aceptaciones individuales comparten una única reserva y mantienen recibos propios',()=>{
    define('EVC.018');const {run,path,paths,depth}=runAt();openOrigin(run,path[depth]!,'EVC.018');
    expect(choose(run,'h','aceptar')).toBeNull();expect(choose(run,'c','aceptar')).toBeNull();
    expect(run.narrativeChains).toHaveLength(1);expect(Object.keys(run.narrativeChains![0]!.accepted).sort()).toEqual(['c','h']);
    finish(run);goReserved(run,paths,'EVC.018');
    for(const p of run.event!.v2!.participants)expect(choose(run,p.owner,'resolver')).toBeNull();
    finish(run);expect(run.narrativeChains![0]!.resolution?.participants).toHaveLength(2);
  });
  it('un aceptante incapacitado no recibe el premio o desenlace de otro héroe',()=>{
    define('EVC.018');const {run,path,paths,depth}=runAt();openOrigin(run,path[depth]!,'EVC.018');
    choose(run,'h','aceptar');choose(run,'c','aceptar');finish(run);run.heroes[1]!.hp=0;
    const ore=run.heroes[1]!.escofinas??0;goReserved(run,paths,'EVC.018');
    expect(choose(run,'c','resolver')).not.toBeNull();choose(run,'h','resolver');finish(run);
    expect(run.heroes[1]!.escofinas??0).toBe(ore);
    expect(chainJournal(run,'h')[0]?.status).toBe('completed');expect(chainJournal(run,'c')[0]?.status).toBe('lost');
  });
  // VS.MAP.02.08 (directiva §9): sin elegibles vivos la historia se pierde y la sala se resuelve con normalidad.
  it('una reserva sin definición se bloquea sin tirar ni pagar; sin elegibles vivos se pierde sin premio',()=>{
    define('EVC.018');const {run,path,paths,depth}=runAt();openOrigin(run,path[depth]!,'EVC.018');
    choose(run,'h','aceptar');choose(run,'c','pasar');finish(run);
    const chain=run.narrativeChains![0]!,reserved=chain.reserved;
    const route=paths.find(p=>p[reserved.depth]===reserved.index&&run.trail.every((i,d)=>p[d]===i))!;
    position(run,route,reserved.depth);
    const before=clone(run);
    delete catalog[chain.continuation];chooseNode(run,reserved.index);
    expect(run.phase).toBe('map');expect(run.mapResolved).toEqual(before.mapResolved);expect(run.rng).toBe(before.rng);
    define('EVC.018');run.heroes[0]!.hp=0;chooseNode(run,reserved.index);
    expect(run.narrativeChains![0]!.status).toBe('lost');expect(run.event?.id).not.toBe(chain.continuation);
    expect(run.heroes[0]!.escofinas??0).toBe(before.heroes[0]!.escofinas??0);
  });
  it('colectiva: usa exclusivamente el voto de Event2, aplica una vez y espera Continuar',()=>{
    define('EVR.005','group');const {run,path,paths,depth}=runAt();openOrigin(run,path[depth]!,'EVR.005');
    expect(choose(run,'h','aceptar','vote')).toBeNull();expect(settleEvent2(run,'h',['h','c'])).toBe(false);
    expect(choose(run,'c','aceptar','vote')).toBeNull();expect(settleEvent2(run,'h',['h','c'])).toBe(true);
    expect(Object.keys(run.narrativeChains![0]!.accepted).sort()).toEqual(['c','h']);
    finish(run);goReserved(run,paths,'EVR.005');
    const ore=run.heroes.map(h=>h.escofinas??0);
    expect(choose(run,'h','resolver','vote')).toBeNull();expect(choose(run,'c','resolver','vote')).toBeNull();
    expect(settleEvent2(run,'h',['h','c'])).toBe(true);
    expect(choose(run,'h','resolver','vote')).not.toBeNull();expect(settleEvent2(run,'h',['h','c'],true)).toBe(false);
    const snapshot=clone(run);migrateRun(snapshot);finish(snapshot);
    expect(snapshot.heroes.map(h=>h.escofinas??0)).toEqual(ore.map(n=>n+7));
    expect(snapshot.narrativeChains![0]!.status).toBe('completed');
  });
  it('puede tener dos reservas distintas simultáneas sin alterar el grafo',()=>{
    define('EVC.018');define('EVR.005');const {run,path,depth}=runAt(4);
    openOrigin(run,path[depth]!,'EVC.018');choose(run,'h','aceptar');choose(run,'c','pasar');finish(run);
    const next=path.findIndex((i,d)=>d>depth&&run.map[d]?.[i]==='event');
    position(run,path,next);openOrigin(run,path[next]!,'EVR.005');choose(run,'h','aceptar');choose(run,'c','pasar');finish(run);
    expect(run.narrativeChains).toHaveLength(2);expect(new Set(run.narrativeChains!.map(c=>c.reserved.id)).size).toBe(2);
    expect(run.narrativeChains!.every(c=>c.status==='active')).toBe(true);
  });
  it('ruta alternativa: historia perdida al dejar zona, sin recompensa ni traslado',()=>{
    define('EVC.028');
    let found=false;
    for(let seed=496;seed<1000&&!found;seed++){
      const run=newRun('BYPASS',seed,players);for(const h of run.heroes){h.relicOffers=[];h.runeOffers=[];h.relics=[];}
      run.eventsSeen=['EVC.001'];const paths=allPaths({layers:run.map,links:run.links});
      for(const path of paths){
        const depth=path.findIndex((i,d)=>run.map[d]?.[i]==='event');if(depth<0)continue;
        const r=clone(run);position(r,path,depth);r.at=path[depth]!;
        const reserved=futureUnknowns(r).at(-1);if(!reserved)continue;
        const alternative=paths.find(p=>p.slice(0,depth+1).every((i,d)=>i===path[d])&&p[reserved.depth]!==reserved.index);
        if(!alternative)continue;
        position(r,path,depth);openOrigin(r,path[depth]!,'EVC.028');choose(r,'h','aceptar');choose(r,'c','pasar');finish(r);
        const ore=r.heroes.map(h=>h.escofinas??0);position(r,alternative,r.map.length-1);r.zoneClear=true;advanceZone(r);
        expect(r.zone).toBe(1);expect(r.narrativeChains![0]!.status).toBe('lost');
        expect(r.heroes.map(h=>h.escofinas??0)).toEqual(ore);expect(chainJournal(r,'h')[0]?.text).toBe('Desenlace perdido de prueba.');
        expect(r.mapResolved?.[reserved.id]).toBeUndefined();found=true;break;
      }
    }
    expect(found).toBe(true);
  });
  it('última desconocida, sala no alcanzable, definiciones incompletas y partidas antiguas no habilitan cadena',()=>{
    define('EVC.018');const {run,path}=runAt();const last=path.map((i,d)=>run.map[d]?.[i]==='event'?d:-1).filter(d=>d>=0).at(-1)!;
    position(run,path,last);run.at=path[last]!;run.trail[last]=run.at;
    // Grafo controlado para comprobar que una desconocida desconectada no se reserva.
    run.links[last]=run.map[last]!.map(()=>[]);expect(futureUnknowns(run)).toEqual([]);
    expect(chainCanAppear(run,'EVC.018')).toBe(false);expect(selectNarrativeEvent(run,'common')).toBeUndefined();
    delete catalog['EVC.018.B'];expect(chainCanAppear(run,'EVC.018')).toBe(false);
    define('EVC.018');delete run.chainV;const old=clone(run);migrateRun(old);expect(old.chainV).toBeUndefined();expect(old.narrativeChains).toBeUndefined();
  });
});

class Link implements Transport {
  readonly kind='local';private handlers=new Map<string,(data:unknown,from:string)=>void>();
  private peerChange=()=>{};private reconnect=()=>{};private online=true;
  constructor(readonly id:string,private links:Link[]){links.push(this);}
  send(event:string,data:unknown){if(this.online)for(const link of this.links)if(link!==this&&link.online)link.handlers.get(event)?.(structuredClone(data),this.id);}
  on(event:string,handler:(data:unknown,from:string)=>void){this.handlers.set(event,handler);}
  setPresence(){}
  peers():Peer[]{return this.links.filter(l=>l!==this&&l.online).map(l=>({id:l.id,data:{}}));}
  onPeers(fn:()=>void){this.peerChange=fn;} onReconnect(fn:()=>void){this.reconnect=fn;}
  connected(){return this.online;}leave(){this.connect(false);}
  connect(online:boolean){this.online=online;if(online)this.reconnect();for(const l of this.links)if(l.online)l.peerChange();}
}
it('Session: anfitrión guarda la reserva y recupera recibo tras reconexión, sin duplicados',()=>{
  vi.useFakeTimers();const data=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v),removeItem:(k:string)=>data.delete(k)});
  define('EVC.018');const {run,path,paths,depth}=runAt();openOrigin(run,path[depth]!,'EVC.018');
  const links:Link[]=[];const hl=new Link('h',links),cl=new Link('c',links);
  const host=new Session(hl,'h',run.code,true,''),guest=new Session(cl,'c',run.code,false,'');
  try{
    host.resume(run);const start=action(guest.run!,'choose','aceptar');guest.act(start);guest.act(start);
    const saved=solo();expect(saved.narrativeChains).toHaveLength(1);
    expect(saved.narrativeChains![0]!.accepted.c!.receipt.outcome).toBe('aceptar');
    cl.connect(false);host.resume(saved);host.act(action(saved,'choose','pasar'));
    cl.connect(true);expect(guest.run!.narrativeChains).toEqual(saved.narrativeChains);
    host.act(action(saved,'continue',saved.event!.v2!.participants.find(p=>p.owner==='h')!.receipt!.id));
    guest.act(action(guest.run!,'continue',guest.run!.event!.v2!.participants.find(p=>p.owner==='c')!.receipt!.id));
    expect(host.run!.phase).toBe('map');goReserved(host.run!,paths,'EVC.018');host.resume(host.run!);
    const ore=host.run!.heroes[1]!.escofinas??0,resolve=action(guest.run!,'choose','resolver');guest.act(resolve);guest.act(resolve);
    const pending=solo();cl.connect(false);host.resume(pending);cl.connect(true);
    expect(guest.run!.heroes[1]!.escofinas).toBe(ore+7);
    guest.act(resolve);expect(host.run!.heroes[1]!.escofinas).toBe(ore+7);
    guest.act(action(guest.run!,'continue',guest.run!.event!.v2!.participants[0]!.receipt!.id));
    expect(host.run!.narrativeChains![0]!.status).toBe('completed');expect(guest.run!.narrativeChains).toEqual(host.run!.narrativeChains);
  }finally{host.leave();guest.leave();}
});
