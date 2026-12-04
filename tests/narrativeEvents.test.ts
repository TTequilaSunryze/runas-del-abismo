import {describe,it,expect} from 'vitest';
import {NARRATIVE_EVENTS} from '../src/content/narrativeEvents';
import type {PersonalOption} from '../src/content/eventPilots';
import {PLAYABLE} from '../src/core/classes/classes';
import {allPaths} from '../src/game/map';
import {expeditionNodeId,resolveUnknown,resolveEventRarity,type EventRarity} from '../src/game/expeditionMap';
import {chooseNode,eventDef,heroMaxHp,leaveNode,migrateRun,newRun,type RunState} from '../src/game/run';
import {decideEvent,narrativeControls,selectNarrativeEvent,settleEvent2,type EventDecision} from '../src/game/events2';
import {EVENT_SCENES} from '../src/render/eventScenes';
import { isolateNarrativeCatalog } from './helpers';
isolateNarrativeCatalog();

const clone=(r:RunState):RunState=>JSON.parse(JSON.stringify(r));
function seedFor(rarity:EventRarity):number {
  for(let rng=0;rng<10000;rng++){
    const box={rng};
    if(resolveUnknown(box)==='event'&&resolveEventRarity(box)===rarity)return rng;
  }
  throw Error('Sin semilla de prueba');
}
function fixture(classes=[PLAYABLE[0]!],rarity:EventRarity='common'){
  const run=newRun('EVC',496,classes.map((cls,i)=>({cls,owner:'p'+i,name:'Héroe '+i,routes:['base']})));
  for(const h of run.heroes){h.relicOffers=[];h.runeOffers=[];h.relics=[];}
  const path=allPaths({layers:run.map,links:run.links})[0]!;
  const depth=path.findIndex((i,l)=>run.map[l]![i]==='event'),index=path[depth]!;
  run.step=depth;run.at=path[depth-1]!;run.trail=path.slice(0,depth);run.rng=seedFor(rarity);
  const id=expeditionNodeId(run.zone,depth,index);chooseNode(run,index);
  return {run,id,depth,index};
}
function action(run:RunState,op:EventDecision['op'],option:string):EventDecision{
  return {a:'event2',instance:run.event!.v2!.instance,op,option};
}
const choose=(run:RunState,owner:string,option:string)=>decideEvent(run,owner,action(run,'choose',option));
function continueWith(run:RunState,owner:string){
  const receipt=run.event!.v2!.participants.find(p=>p.owner===owner)!.receipt!;
  return decideEvent(run,owner,action(run,'continue',receipt.id));
}

describe('VS.MAP.02.03 · EVC.001 La fuente olvidada',()=>{
  it('el catálogo sólo contiene el piloto y se selecciona exclusivamente para común de Catacumbas sin repetir',()=>{
    expect(Object.keys(NARRATIVE_EVENTS)).toEqual(['EVC.001']);
    const {run,id}=fixture();
    expect(run.event?.id).toBe('EVC.001');expect(eventDef(run)?.title).toBe('La fuente olvidada');
    expect(run.mapUnknownEvents?.[id]).toMatchObject({rarity:'common',eventId:'EVC.001'});
    expect(selectNarrativeEvent(run,'common')).toBeUndefined();
    for(const rarity of ['rare','legendary'] as const){
      const other=fixture([PLAYABLE[0]!],rarity);
      expect(other.run.event?.id).not.toBe('EVC.001');
      expect(other.run.mapUnknownEvents?.[other.id]?.rarity).toBe(rarity);
    }
    const other=fixture().run;other.eventsSeen=[];other.zone=1;
    expect(selectNarrativeEvent(other,'common')).toBeUndefined();
    expect(EVENT_SCENES['EVC.001']).toMatchObject({width:640,height:360});
  });
  for(const cls of PLAYABLE)it(`las tres decisiones son personales, deterministas y compatibles con ${cls}`,()=>{
    const {run}=fixture([cls]);
    expect(narrativeControls(run,'p0')).toEqual([
      {id:'beber',label:'Beber de la fuente',disabled:false},
      {id:'minerales',label:'Extraer los minerales',disabled:false},
      {id:'abandonar',label:'Abandonar la fuente',disabled:false},
    ]);
    for(const option of ['beber','minerales','abandonar']){
      const r=clone(run),h=r.heroes[0]!;
      h.hp=1;const max=heroMaxHp(h),gold=h.gold,ore=h.escofinas??0,rng=r.rng;
      expect(choose(r,'p0',option)).toBeNull();
      const p=r.event!.v2!.participants[0]!;
      expect(p.choice).toBe(option);expect(p.result).toBeTruthy();expect(p.receipt?.outcome).toBe(option);
      expect(h.hp).toBe(option==='beber'?Math.min(max,1+Math.ceil(max*.15)):1);
      expect(h.escofinas??0).toBe(ore+(option==='minerales'?2:0));expect(h.gold).toBe(gold);expect(r.rng).toBe(rng);
      const stable=clone(r);expect(choose(r,'p0',option)).not.toBeNull();expect(r).toEqual(stable);
    }
  });
  it('cura limitada, recibo real y segunda confirmación de continuación imposible',()=>{
    const {run,id}=fixture(),h=run.heroes[0]!;
    h.hp=heroMaxHp(h)-1;
    expect(choose(run,'p0','beber')).toBeNull();
    expect(h.hp).toBe(heroMaxHp(h));
    const p=run.event!.v2!.participants[0]!;
    expect(p.receipt?.consequences).toEqual([{kind:'hp',amount:1}]);
    expect(settleEvent2(run,'p0',['p0'],true)).toBe(false);leaveNode(run);expect(run.phase).toBe('event');
    const saved=clone(run);migrateRun(saved);expect(saved.event).toEqual(run.event);
    expect(continueWith(saved,'p0')).toBeNull();expect(continueWith(saved,'p0')).not.toBeNull();
    expect(settleEvent2(saved,'p0',['p0'])).toBe(true);leaveNode(saved);
    expect(saved.phase).toBe('map');expect(saved.mapRewards?.[id]).toBe(true);
    expect(saved.mapUnknownEvents?.[id]?.resolution?.participants[0]?.receipt).toMatchObject({continued:true,outcome:'beber'});
  });
  it('tres jugadores con resultados distintos, sin avance por ausencia ni cierre forzado',()=>{
    const {run,id}=fixture(PLAYABLE.slice(0,3));
    const h=run.heroes;
    h[0]!.hp=1;const hp=h.map(x=>x.hp),ore=h.map(x=>x.escofinas??0);
    expect(choose(run,'p0','beber')).toBeNull();
    expect(choose(run,'p1','minerales')).toBeNull();
    expect(continueWith(run,'p0')).toBeNull();expect(continueWith(run,'p1')).toBeNull();
    expect(settleEvent2(run,'p0',['p0','p1'],true)).toBe(false);
    expect(run.event?.result).toBeUndefined();leaveNode(run);expect(run.phase).toBe('event');
    const saved=clone(run);migrateRun(saved);
    expect(choose(saved,'p2','abandonar')).toBeNull();expect(continueWith(saved,'p2')).toBeNull();
    expect(settleEvent2(saved,'p0',['p0','p1'])).toBe(true);
    expect(saved.heroes.map(x=>x.hp)).toEqual([1+Math.ceil(heroMaxHp(h[0]!)*.15),hp[1],hp[2]]);
    expect(saved.heroes.map(x=>x.escofinas??0)).toEqual([ore[0],ore[1]!+2,ore[2]]);
    leaveNode(saved);expect(saved.mapUnknownEvents?.[id]?.resolution?.participants.map(x=>x.receipt?.outcome).sort()).toEqual(['abandonar','beber','minerales']);
  });
  it('requisito oculto: texto y disponibilidad sin mecanismo ni detalle en el rechazo',()=>{
    const {run}=fixture();
    const opt=NARRATIVE_EVENTS['EVC.001']!.options[0]! as PersonalOption;
    const original=opt.problem;
    try {
      opt.problem=()=> 'Requisito mecánico secreto';
      expect(narrativeControls(run,'p0')[0]).toEqual({id:'beber',label:'Beber de la fuente',disabled:true});
      expect(choose(run,'p0','beber')).toBe('Esta decisión no está disponible');
      expect(run.event!.v2!.participants[0]!.choice).toBeUndefined();
    } finally {opt.problem=original;}
  });
  it('variante ponderada preparada: sólo una tirada, narrativa y efecto del mismo resultado',()=>{
    const {run}=fixture();
    const opt=NARRATIVE_EVENTS['EVC.001']!.options[2]! as PersonalOption;
    const original=opt.outcomes;
    try {
      opt.outcomes=[{id:'a',weight:50,result:'A',effects:[{kind:'gold',amount:1}]},{id:'b',weight:50,result:'B',effects:[{kind:'gold',amount:2}]}];
      const gold=run.heroes[0]!.gold,rng=run.rng;
      expect(choose(run,'p0','abandonar')).toBeNull();expect(run.rng).not.toBe(rng);
      const p=run.event!.v2!.participants[0]!;
      expect(p.result).toBe(p.receipt!.outcome.toUpperCase());
      expect(run.heroes[0]!.gold).toBe(gold+(p.receipt!.outcome==='a'?1:2));
      const saved=clone(run);migrateRun(saved);const before=clone(saved);
      expect(choose(saved,'p0','abandonar')).not.toBeNull();expect(saved).toEqual(before);
    } finally {opt.outcomes=original;}
  });
});
