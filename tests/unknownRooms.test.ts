import {describe,it,expect} from 'vitest';
import {PLAYABLE} from '../src/core/classes/classes';
import {UNKNOWN_ROOM_WEIGHTS,UNKNOWN_ROOM_WEIGHTS_NO_TREASURE,EVENT_RARITY_WEIGHTS,resolveUnknown,resolveEventRarity,expeditionNodeId,type UnknownRoomKind} from '../src/game/expeditionMap';
import {allPaths} from '../src/game/map';
import {chooseNode,finishFight,leaveNode,metaAction,migrateRun,newRun,revealedMapKind,setRoomSource,type RunState} from '../src/game/run';
import {type RoomDef} from '../src/game/salas';
import {ENEMIES} from '../src/content/enemies';

/** MAP.SIN_TESORO: las expediciones nuevas resuelven con la tabla sin tesoro; `legacy` simula una partida anterior. */
function seedFor(kind:UnknownRoomKind,noTreasure=true):number {
  for(let rng=0;rng<10000;rng++)if(resolveUnknown({rng},noTreasure)===kind)return rng;
  throw Error('Resultado no encontrado');
}
function fixture(cls=PLAYABLE[0]!,kind:UnknownRoomKind='rest',legacy=false){
  const run=newRun('UNKNOWN',496,[{owner:'h',name:'Hero',cls,routes:['base']}]);
  if(legacy)delete run.noTreasure;
  // Escenario focalizado: las dos recompensas iniciales ya se han seleccionado.
  const h=run.heroes[0]!;h.relicOffers=[];h.runeOffers=[];
  const path=allPaths({layers:run.map,links:run.links})[0]!;
  const depth=path.findIndex((i,l)=>run.map[l]![i]==='event'),index=path[depth]!;
  run.step=depth;run.at=path[depth-1]!;run.trail=path.slice(0,depth);run.rng=seedFor(kind,!legacy);
  return {run,h,depth,index,id:expeditionNodeId(run.zone,depth,index)};
}
const clone=(r:RunState):RunState=>JSON.parse(JSON.stringify(r));

describe('VS.MAP.02.02 · salas desconocidas',()=>{
  it('20.000 resoluciones y 10.000 rarezas: distribución compatible (tolerancia de cinco desviaciones típicas)',()=>{
    const box={rng:20261204};
    function sample<K extends string>(weights:Record<K,number>,draw:()=>K,n:number){
      const observed=Object.fromEntries(Object.keys(weights).map(k=>[k,0])) as Record<K,number>;
      for(let i=0;i<n;i++)observed[draw()]++;
      for(const k of Object.keys(weights) as K[]){
        const p=weights[k]/100;
        expect(Math.abs(observed[k]-n*p)).toBeLessThan(5*Math.sqrt(n*p*(1-p)));
      }
      console.log('VS.MAP.02.02',n,observed);
      return observed;
    }
    expect(UNKNOWN_ROOM_WEIGHTS).toEqual({event:60,combat:12,treasure:8,shop:6,rest:5,shrine:5,forge:4});
    expect(EVENT_RARITY_WEIGHTS).toEqual({common:65,rare:30,legendary:5});
    sample(UNKNOWN_ROOM_WEIGHTS,()=>resolveUnknown(box),20000);
    sample(EVENT_RARITY_WEIGHTS,()=>resolveEventRarity(box),10000);
  });
  it('MAP.SIN_TESORO: la cuota del tesoro pasa a acontecimiento y nunca sale un cofre en expediciones nuevas',()=>{
    expect(UNKNOWN_ROOM_WEIGHTS_NO_TREASURE).toEqual({event:68,combat:12,treasure:0,shop:6,rest:5,shrine:5,forge:4});
    const box={rng:20261206};
    for(let i=0;i<20000;i++)expect(resolveUnknown(box,true)).not.toBe('treasure');
    const run=newRun('SINTESORO',496,[{owner:'h',name:'Hero',cls:PLAYABLE[0]!,routes:['base']}]);
    expect(run.noTreasure).toBe(1);
    expect(run.map.flat()).not.toContain('treasure');
  });
  for(const cls of PLAYABLE)it(`los siete resultados se abren, guardan y recargan con ${cls}`,()=>{
    for(const [kind,legacy] of (Object.keys(UNKNOWN_ROOM_WEIGHTS) as UnknownRoomKind[]).map((k):[UnknownRoomKind,boolean]=>[k,k==='treasure'])){
      const {run,depth,index,id}=fixture(cls,kind,legacy);
      const graph=JSON.stringify([run.map,run.links]);
      const before=run.rng;
      expect(revealedMapKind(run,depth,index)).toBe('event');
      expect(run.rng).toBe(before);
      expect(run.mapResolved?.[id]).toBeUndefined();
      chooseNode(run,index);
      expect(run.mapResolved?.[id]).toBe(kind);
      expect(JSON.stringify([run.map,run.links])).toBe(graph);
      expect(run.kind==='boss'||run.kind==='elite').toBe(false);
      if(kind==='event'){
        expect(run.mapUnknownEvents?.[id]?.rarity).toMatch(/common|rare|legendary/);
        expect(run.mapUnknownEvents?.[id]?.eventId??run.mapUnknownEvents?.[id]?.encounter).toBeTruthy();
        expect(['event','combat']).toContain(run.phase);
      }else{
        expect(revealedMapKind(run,depth,index)).toBe(kind);
        expect(run.mapUnknownEvents?.[id]).toBeUndefined();
        if(kind==='combat')expect(run.phase).toBe('combat');
        else if(kind==='shop')expect(run.phase).toBe('shop');
        else expect(run.room?.kind).toBe(kind==='treasure'?'chest':kind);
      }
      const snapshot=clone(run);migrateRun(snapshot);
      expect(snapshot.mapResolved).toEqual(run.mapResolved);
      expect(snapshot.mapUnknownEvents).toEqual(run.mapUnknownEvents);
      expect(snapshot.rng).toBe(run.rng);
      const stable=clone(snapshot);chooseNode(snapshot,index);
      expect(snapshot).toEqual(stable);
    }
  });
  it('revelación sólo del camino visitado, incluso si hay metadatos de un nodo futuro',()=>{
    const {run,depth,index,id}=fixture();
    run.mapResolved![id]='forge';
    expect(revealedMapKind(run,depth,index)).toBe('event');
    const rng=run.rng;
    chooseNode(run,index);expect(run.mapResolved![id]).toBe('forge');expect(run.rng).toBe(rng);
    expect(revealedMapKind(run,depth,index)).toBe('forge');
    leaveNode(run);expect(revealedMapKind(run,depth,index)).toBe('forge');
    expect(run.mapRewards?.[id]).toBe(true);
  });
  it('cofre, bonificación de entrada y combate no entregan dos veces',()=>{
    // Cofre: sólo en partidas anteriores a MAP.SIN_TESORO, que conservan sus reglas.
    const {run,h,depth,index,id}=fixture(PLAYABLE[0]!, 'treasure', true);
    h.relics=['C46'];const gold=h.gold;
    chooseNode(run,index);expect(h.gold).toBe(gold+3);
    expect(metaAction(run,h.owner,{a:'room',op:'open'})).toBeNull();
    const saved=clone(run);migrateRun(saved);const after=clone(saved);
    expect(metaAction(saved,h.owner,{a:'room',op:'open'})).not.toBeNull();expect(saved).toEqual(after);
    leaveNode(saved);expect(saved.mapRewards?.[id]).toBe(true);
    saved.step=depth;saved.at=run.trail[depth-1]!;const before=clone(saved);
    chooseNode(saved,index);expect(saved).toEqual(before);
    const c=fixture(PLAYABLE[0]!, 'combat');chooseNode(c.run,c.index);
    c.run.combat!.over='win';finishFight(c.run);
    expect(c.run.mapRewards?.[c.id]).toBe(true);
    const done=clone(c.run);finishFight(c.run);expect(c.run).toEqual(done);
  });
  it('la migración de un evento activo anterior no vuelve a tirar ni inventa rareza',()=>{
    const {run,index,id}=fixture(PLAYABLE[0]!, 'event');
    chooseNode(run,index);delete run.mapUnknownEvents;
    const rng=run.rng;const copy=clone(run);migrateRun(copy);
    expect(copy.mapUnknownEvents?.[id]?.rarity).toBeUndefined();
    expect(copy.mapUnknownEvents?.[id]?.eventId??copy.mapUnknownEvents?.[id]?.encounter).toBeTruthy();
    expect(copy.rng).toBe(rng);
    const once=clone(copy);migrateRun(copy);expect(copy).toEqual(once);
  });
  it('una sala creada con élite o jefe no puede colarse en un combate desconocido',()=>{
    const boss=Object.values(ENEMIES).find(e=>e.ai==='boss')!.id;
    const bad:RoomDef={
      id:'qa_no_elite',name:'QA',zone:0,kind:'combat',w:12,h:8,cells:{},starts:[{x:1,y:1}],
      enemies:[{kind:'esqueleto',x:10,y:2,elite:true},{kind:boss,x:10,y:3,wave:2}],
      goal:{kind:'kill'},published:true,chance:100,t:1,
    };
    setRoomSource(()=>[bad,{...bad,kind:'event'}]);
    try {
      for(const kind of ['combat','event'] as const){
        const {run,index}=fixture(PLAYABLE[0]!,kind);
        chooseNode(run,index);
        expect(run.combat?.units.some(u=>u.rank==='elite'||u.rank==='boss')).not.toBe(true);
        expect(run.combat?.waves?.some(w=>w.units.some(u=>u.rank==='elite'||u.rank==='boss'))).not.toBe(true);
      }
    } finally {setRoomSource(()=>[]);}
  });
  it('conserva los modificadores históricos y no migra una expedición anterior al mapa procedural',()=>{
    const modern=fixture(PLAYABLE[0]!,'rest');modern.run.mods.push('sin_descanso');
    chooseNode(modern.run,modern.index);expect(modern.run.mapResolved?.[modern.id]).toBe('combat');
    const old=newRun('OLD',496,[{owner:'h',name:'Hero',cls:PLAYABLE[0]!,routes:['base']}],{legacyMap:true});
    const saved=clone(old);migrateRun(saved);expect(saved.mapV).toBeUndefined();expect(saved.mapUnknownEvents).toBeUndefined();
    expect(saved.map).toEqual(old.map);expect(saved.links).toEqual(old.links);expect(saved.rng).toBe(old.rng);
  });
});
