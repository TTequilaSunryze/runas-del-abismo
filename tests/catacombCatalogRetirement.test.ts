import {describe,expect,it,vi} from 'vitest';
import {NARRATIVE_EVENTS} from '../src/content/narrativeEvents';
import {CATACOMB_EVENTS} from '../src/content/zona1/redesignedEvents';
import {COMMON_EVENTS} from '../src/content/commonEvents';
import {BRANCH_EVENTS,keyFlag} from '../src/content/branching';
import {SPECIAL_EVENTS} from '../src/content/specialEvents';
import {ZONES} from '../src/content/zones';
import {CATACOMB_CHAINS} from '../src/game/narrativeChains';
import {decideEvent,openEvent,settleEvent2,type EventDecision} from '../src/game/events2';
import {chooseNode,eventDef,leaveNode,migrateRun,newRun,officialCatacombCatalog,resolveNode,setRoomSource,type RunState} from '../src/game/run';
import {expeditionNodeId,resolveUnknown,type EventRarity} from '../src/game/expeditionMap';
import {EVENT_SCENE_CATALOG} from '../src/render/eventScenes';

const continuations=Object.values<string>(CATACOMB_CHAINS);
const independent=Object.values(NARRATIVE_EVENTS).filter(e=>!e.internal&&!continuations.includes(e.id));
const seenExcept=(id:string)=>independent.filter(e=>e.id!==id).map(e=>e.id);
const players=[{owner:'h',name:'H',cls:'arquero' as const,routes:['base']}];
function fixture(zone=0):RunState {
  const run=newRun('VS0211',496,players);
  for(const h of run.heroes){h.relicOffers=[];h.runeOffers=[];h.relics=[];h.bossOffer=null;}
  run.zone=zone;run.map=[['event'],['event'],['rest'],['boss']];run.links=[[[0]],[[0]],[[0]]];
  return run;
}
function setEventRoll(run:RunState,rarity:EventRarity){
  const id=expeditionNodeId(run.zone,run.step,0);
  (run.mapResolved??={})[id]='event';
  (run.mapUnknownEvents??={})[id]={rarity};
  return id;
}
function act(run:RunState,op:EventDecision['op'],option:string){
  return decideEvent(run,'h',{a:'event2',instance:run.event!.v2!.instance,op,option});
}
function continueEvent(run:RunState){
  expect(act(run,'continue',run.event!.v2!.participants[0]!.receipt!.id)).toBeNull();
  expect(settleEvent2(run,'h',['h'])).toBe(true);leaveNode(run);
}
describe('VS.MAP.02.11 · retirada del catálogo histórico',()=>{
  it('catálogo oficial exacto de 50 entradas y 5 continuaciones, con 55 escenas y oleada interna excluida',()=>{
    const expected=[...Array.from({length:30},(_,i)=>'EVC.'+String(i+1).padStart(3,'0')),
      ...Array.from({length:15},(_,i)=>'EVR.'+String(i+1).padStart(3,'0')),
      ...Array.from({length:5},(_,i)=>'EVL.'+String(i+1).padStart(3,'0'))];
    expect(independent.map(e=>e.id).sort()).toEqual(expected.sort());
    expect(independent.map(e=>e.rarity).filter(r=>r==='common')).toHaveLength(30);
    expect(independent.map(e=>e.rarity).filter(r=>r==='rare')).toHaveLength(15);
    expect(independent.map(e=>e.rarity).filter(r=>r==='legendary')).toHaveLength(5);
    expect(Object.values(NARRATIVE_EVENTS).filter(e=>!e.internal).map(e=>e.id).sort()).toEqual([...expected,...continuations].sort());
    expect(EVENT_SCENE_CATALOG.map(e=>e.id).sort()).toEqual([...expected,...continuations].sort());
  });
  it('expediciones nuevas: sólo el candidato oficial de la rareza, incluso con llave e interludios antiguos',()=>{
    for(const [rarity,id] of [['common','EVC.001'],['rare','EVR.001'],['legendary','EVL.001']] as const){
      const run=fixture();expect(officialCatacombCatalog(run)).toBe(true);expect(run.catacombEventV).toBeUndefined();
      run.flags.push(keyFlag(0),'g4_carto_amigo@-1');run.catacombEventV=1;run.catacombFollow=['cat_restos'];
      run.eventsSeen=seenExcept(id);setEventRoll(run,rarity);
      chooseNode(run,0);expect(run.event?.id).toBe(id);
      expect(run.catacombFollow).toEqual(['cat_restos']);
    }
    const run=fixture();run.flags.push(keyFlag(0));
    for(let rng=0;;rng++)if(resolveUnknown({rng})==='event'){run.rng=rng;break;}
    expect(resolveNode(run,'event')).toBe('event');
    const vault=fixture();vault.eventsSeen=seenExcept('EVC.001');
    const vaultId=setEventRoll(vault,'common');vault.mapResolved![vaultId]='vault';
    chooseNode(vault,0);expect(vault.event?.id).toBe('EVC.001');expect(vault.mapResolved![vaultId]).toBe('event');
    const rest=fixture();rest.catacombEventV=1;rest.catacombFollow=['cat_restos'];
    rest.step=2;rest.at=0;rest.trail=[0,0];chooseNode(rest,0);
    expect(rest.phase).toBe('room');expect(rest.room?.kind).toBe('rest');expect(rest.event).toBeNull();
  });
  it('rareza agotada o cadena sin destino: sala vacía persistente sin volver a tirar ni usar fallback',()=>{
    const source=vi.fn(()=>[]);setRoomSource(source);
    try{
      for(const rarity of ['common','rare','legendary'] as const){
        const run=fixture();run.eventsSeen=independent.map(e=>e.id);
        const id=setEventRoll(run,rarity);const rng=run.rng,heroes=structuredClone(run.heroes),graph=JSON.stringify([run.map,run.links]);
        chooseNode(run,0);expect(run.phase).toBe('map');expect(run.step).toBe(1);expect(run.event).toBeNull();
        expect(run.mapUnknownEvents?.[id]).toEqual({rarity,empty:true});expect(run.mapRewards?.[id]).toBe(true);
        expect(run.rng).toBe(rng);expect(run.heroes).toEqual(heroes);expect(JSON.stringify([run.map,run.links])).toBe(graph);
        const saved=structuredClone(run);migrateRun(saved);expect(saved.mapUnknownEvents?.[id]).toEqual({rarity,empty:true});
      }
      const last=fixture();last.step=1;last.at=0;last.trail=[0];last.eventsSeen=seenExcept('EVC.018');
      const id=setEventRoll(last,'common');chooseNode(last,0);
      expect(last.mapUnknownEvents?.[id]?.empty).toBe(true);expect(last.event).toBeNull();
      expect(source).not.toHaveBeenCalled();
    }finally{setRoomSource(()=>[]);}
  });
  it('continuación oficial reservada conserva rareza y prioridad; no aparece por sorteo independiente',()=>{
    const run=fixture();run.eventsSeen=seenExcept('EVC.018');setEventRoll(run,'common');chooseNode(run,0);
    expect(run.event?.id).toBe('EVC.018');expect(act(run,'choose','aceptar')).toBeNull();continueEvent(run);
    const saved=structuredClone(run);migrateRun(saved);const chain=saved.narrativeChains![0]!;
    expect(chain.reserved).toEqual({id:expeditionNodeId(0,1,0),depth:1,index:0});
    const rng=saved.rng;chooseNode(saved,0);expect(saved.event?.id).toBe('EVC.018.B');expect(saved.rng).toBe(rng);
    expect(act(saved,'choose','conservar')).toBeNull();continueEvent(saved);expect(saved.narrativeChains![0]!.status).toBe('completed');
    const noChain=fixture();noChain.eventsSeen=independent.map(e=>e.id);setEventRoll(noChain,'common');chooseNode(noChain,0);
    expect(noChain.event).toBeNull();
  });
  it('guardado histórico puede finalizar un evento antiguo y abrir su interludio pendiente; zonas 2–4 intactas',()=>{
    const historical=fixture();delete historical.catacombCatalogV;historical.catacombEventV=1;
    historical.at=0;historical.trail=[0];historical.phase='event';historical.event=openEvent(historical,'ofrendas');
    const saved=structuredClone(historical);migrateRun(saved);expect(officialCatacombCatalog(saved)).toBe(false);
    expect(eventDef(saved)?.id).toBe('ofrendas');expect(act(saved,'choose','pasar')).toBeNull();
    expect(settleEvent2(saved,'h',['h'])).toBe(true);leaveNode(saved);expect(saved.phase).toBe('map');
    saved.step=2;saved.at=0;saved.trail=[0,0];saved.catacombFollow=['cat_restos'];chooseNode(saved,0);
    expect(saved.event?.id).toBe('cat_restos');expect(saved.event?.interlude).toBe(true);
    expect(Object.keys(CATACOMB_EVENTS).length).toBeGreaterThan(0);
    for(const zone of [1,2,3]){
      const run=fixture(zone);expect(officialCatacombCatalog(run)).toBe(false);
      setEventRoll(run,'common');
      const pool=[...ZONES[zone]!.events,...COMMON_EVENTS,...BRANCH_EVENTS,...SPECIAL_EVENTS].map(e=>e.id);
      chooseNode(run,0);expect(pool).toContain(run.event?.id);
    }
  });
});
