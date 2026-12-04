import {describe,it,expect} from 'vitest';
import {allPaths} from '../src/game/map';
import {EXPEDITION_PROFILES,generateExpeditionMap,validateExpeditionMap,expeditionNodeId,resolveUnknown,UNKNOWN_ROOM_WEIGHTS,EVENT_RARITY_WEIGHTS} from '../src/game/expeditionMap';
import {newRun,chooseNode,finishFight,metaAction,migrateRun,advanceZone,heroMaxHp,initialRunePending,runeSkills,upCount} from '../src/game/run';
import {relicOfferKey} from '../src/game/relicLoot';
import {offerKey2} from '../src/game/runes2Loot';
import {RUNES2,placeProblem} from '../src/core/runes2';
import {enterRoom,restUpgrades} from '../src/game/rooms';
import {PLAYABLE} from '../src/core/classes/classes';

const players=[{owner:'a',name:'A',cls:'arquero' as const,routes:['base']},{owner:'b',name:'B',cls:'zorro' as const,routes:['base']}];
const start=()=>newRun('MAP',496,players);
function takeRelics(run:ReturnType<typeof start>){
  for(const h of run.heroes){const o=h.relicOffers![0]!;expect(metaAction(run,h.owner,{a:'relic',op:'take',key:relicOfferKey(o,h.relicOffers!.length),id:o.ids[0]})).toBeNull();}
}
function win(run:ReturnType<typeof start>){expect(run.phase).toBe('combat');run.combat!.over='win';finishFight(run);}

describe('VS.MAP.02.01',()=>{
  for(const [zone,p] of EXPEDITION_PROFILES.entries())it(`zona ${zone+1}: 1.000 semillas y todas las rutas válidas`,()=>{
    let paths=0;const unique=new Set<string>();
    for(let n=0;n<1000;n++){
      const m=generateExpeditionMap({rng:n},zone);
      expect(validateExpeditionMap(m,p),`zona ${zone+1}, semilla ${n}`).toEqual([]);
      expect(m.layers.length).toBe(p.rooms);
      const routes=allPaths(m);paths+=routes.length;
      expect(routes.length).toBeGreaterThan(1);
      expect(routes.some(path=>path.every((i,l)=>m.layers[l]![i]!=='elite'))).toBe(true);
      unique.add(JSON.stringify(m));
    }
    console.log(`VS.MAP Z${zone+1}: 1000 mapas, ${unique.size} distintos, ${paths} recorridos validados`);
    expect(unique.size).toBeGreaterThan(100);
  },30000);
  it('determinismo de mapas y validador independiente rechaza una arista inválida',()=>{
    for(let z=0;z<4;z++){
      const a=generateExpeditionMap({rng:887},z),b=generateExpeditionMap({rng:887},z);
      expect(a).toEqual(b);
      a.links[0]![0]=[999];
      expect(validateExpeditionMap(a,EXPEDITION_PROFILES[z]!)).not.toEqual([]);
    }
  });
  it('conserva el mapa exacto al guardar y restaura el progreso; cuatro zonas',()=>{
    const r=start();expect(r.mapV).toBe(1);expect(r.abyss).toBe(true);
    expect(r.map.length).toBe(9);const saved=JSON.parse(JSON.stringify(r)) as typeof r;
    migrateRun(saved);expect(saved.map).toEqual(r.map);expect(saved.links).toEqual(r.links);expect(saved.mapSeed).toBe(r.mapSeed);
    for(let z=1;z<4;z++){r.zoneClear=true;advanceZone(r);expect(r.map.length).toBe(EXPEDITION_PROFILES[z]!.rooms);}
  });
  it('antes de combatir sólo reliquia; primera victoria ofrece hechizo nuevo, segunda runa común',()=>{
    const r=start();expect(r.heroes.every(h=>!h.runeOffers?.length)).toBe(true);
    chooseNode(r,0);expect(r.phase).toBe('map');takeRelics(r);
    chooseNode(r,0);win(r);
    const gold=r.heroes[0]!.gold;finishFight(r);expect(r.heroes[0]!.gold).toBe(gold);
    expect(r.mapRewards?.[expeditionNodeId(0,0,0)]).toBe(true);
    for(const h of r.heroes){
      expect(h.bossOffer!.length).toBeGreaterThanOrEqual(3);
      expect(h.bossOffer!.every(o=>o.kind==='spell')).toBe(true);
      expect(metaAction(r,h.owner,{a:'bossreward',idx:0})).toBeNull();
    }
    chooseNode(r,0);win(r);expect(initialRunePending(r)).toHaveLength(2);
    for(const h of r.heroes){
      const o=h.runeOffers![0]!;
      expect(o.runes.every(id=>RUNES2[id]?.rarity==='common')).toBe(true);
      const id=o.runes[0]!,spell=runeSkills(h).find(s=>!placeProblem(RUNES2[id],s.def,h.cls,h.skillRunes?.[s.id]))!.id;
      const action={a:'rune',op:'apply',idx:0,spell,offer:offerKey2(o,h.runeOffers!.length)} as const;
      expect(metaAction(r,h.owner,action)).toBeNull();expect(metaAction(r,h.owner,action)).not.toBeNull();
    }
    expect(initialRunePending(r)).toEqual([]);
  });
  it('tres decisiones de descanso independientes e idempotentes',()=>{
    const r=start(),[a,b]=r.heroes;enterRoom(r,'rest');a!.hp=1;
    const max=heroMaxHp(a!);expect(metaAction(r,a!.owner,{a:'room',op:'rest',idx:0})).toBeNull();
    expect(a!.hp).toBe(1+Math.ceil(max*.3));
    const up=restUpgrades(b!)[0]!;expect(up).toBeDefined();const before=upCount(b!,up.spell);
    expect(metaAction(r,b!.owner,{a:'room',op:'rest',idx:2,...up})).toBeNull();
    expect(upCount(b!,up.spell)).toBe(before+1);expect(metaAction(r,b!.owner,{a:'room',op:'rest',idx:1})).not.toBeNull();
    enterRoom(r,'rest');const old=a!.escofinas??0;expect(metaAction(r,a!.owner,{a:'room',op:'rest',idx:1})).toBeNull();expect(a!.escofinas).toBe(old+2);
  });
  it('las siete salas desconocidas tienen pesos aprobados y no generan élites ni jefes',()=>{
    expect(UNKNOWN_ROOM_WEIGHTS).toEqual({event:60,combat:12,treasure:8,shop:6,rest:5,shrine:5,forge:4});
    expect(EVENT_RARITY_WEIGHTS).toEqual({common:65,rare:30,legendary:5});
    const box={rng:123},seen=new Set(Array.from({length:10000},()=>resolveUnknown(box)));
    expect([...seen].sort()).toEqual(Object.keys(UNKNOWN_ROOM_WEIGHTS).sort());
  });
  it('el resultado de una sala desconocida y el recorrido se guardan por ID estable',()=>{
    const r=start();takeRelics(r);
    const path=allPaths({layers:r.map,links:r.links})[0]!;
    const depth=path.findIndex((i,l)=>r.map[l]![i]==='event');
    r.step=depth;r.at=path[depth-1]!;r.trail=path.slice(0,depth);
    const index=path[depth]!,id=expeditionNodeId(r.zone,depth,index);
    chooseNode(r,index);expect(r.mapResolved?.[id]).toBeDefined();
    expect(r.trail[depth]).toBe(index);const snapshot=JSON.parse(JSON.stringify(r)) as typeof r;
    migrateRun(snapshot);expect(snapshot.mapResolved).toEqual(r.mapResolved);expect(snapshot.trail).toEqual(r.trail);
    const rng=r.rng;chooseNode(r,index);expect(r.rng).toBe(rng);
  });
  for(const cls of PLAYABLE)it(`oferta inicial nueva compatible con ${cls}`,()=>{
    const r=newRun('MAP',321,[{...players[0]!,cls}]);takeRelics(r);chooseNode(r,0);win(r);
    expect(r.heroes[0]!.bossOffer!.length).toBeGreaterThanOrEqual(3);
    expect(r.heroes[0]!.bossOffer!.every(o=>o.kind==='spell')).toBe(true);
  });
});
