import { describe, expect, it } from 'vitest';
import { RELIC_CATALOG, RELIC_LIST } from '../src/core/relicCatalog';
import { relicStats, relicDirectAttack, relicBattle, relicTurnStart, relicTurnEnd, relicKill, relicCast, relicWalk, relicCritical, relicStatus, relicEnemyDeath, relicThreshold } from '../src/core/combat/relicEffects';
import { apCost, cast, createCombat, current, endTurn, heal as engineHeal, strike, summon } from '../src/core/combat/engine';
import { makeHero } from '../src/core/classes/factory';
import { makeEnemy } from '../src/content/enemies';
import { grantRelic, makeRelicOffer, RELIC_WEIGHTS, relicOfferKey, relicPrice, relicExtra, queueRelicOffer,queueExplicitRelicOffer } from '../src/game/relicLoot';
import { advanceZone,chooseNode, finishFight, heroSpec, metaAction, migrateRun, newRun,skillOffer } from '../src/game/run';
import { offerKey2 } from '../src/game/runes2Loot';
import { openMerchant } from '../src/game/merchant';

const player=(owner='a')=>({owner,name:owner,cls:'arquero' as const,routes:['base']});
const run=()=>newRun('relics',123,[player(),player('b')],{legacyMap:true});
const heal=(u:ReturnType<typeof createCombat>['state']['units'][number],n:number)=>{const gain=Math.min(n,u.maxHp-u.hp);u.hp+=gain;return gain;};
function pair(ids:string[]){
  const u={...makeHero({cls:'arquero',name:'A',owner:'a',routes:['base'],pos:{x:0,y:0}}),relics:ids,initiative:999,crit:0};
  const t={...makeHero({cls:'arquero',name:'B',owner:'b',routes:['base'],pos:{x:4,y:0}}),team:'enemy' as const,initiative:0,armor:0,hp:200,maxHp:200,crit:0};
  const {state}=createCombat({seed:321,w:8,h:6,obstacles:[],units:[u,t]});
  return {s:state,u:state.units[0]!,t:state.units[1]!};
}
describe('VS.REL.02',()=>{
  it('conserva los 112 IDs únicos y las probabilidades aprobadas',()=>{
    expect(RELIC_LIST.length).toBe(112);
    expect(new Set(RELIC_LIST.map(r=>r.id)).size).toBe(112);
    expect(RELIC_LIST.filter(r=>r.rarity==='common')).toHaveLength(50);
    expect(RELIC_LIST.filter(r=>r.rarity==='rare')).toHaveLength(40);
    expect(RELIC_LIST.filter(r=>r.rarity==='legendary')).toHaveLength(22);
    expect(RELIC_WEIGHTS).toEqual({start:[67,30,3],elite:[35,60,5],boss:[0,0,100]});
  });
  it('ofertas deterministas, sin duplicados propios; jefe exclusivamente legendario',()=>{
    for(let i=1;i<200;i++){
      const owned=['C01','R01','L01'];
      for(const src of ['start','elite','boss'] as const){
        const o=makeRelicOffer({rng:i},owned,src);
        expect(o).toEqual(makeRelicOffer({rng:i},owned,src));
        expect(o.ids).toHaveLength(src==='boss'?1:3);
        expect(new Set(o.ids).size).toBe(o.ids.length);
        expect(o.ids.some(id=>owned.includes(id))).toBe(false);
        if(src==='boss')expect(RELIC_CATALOG[o.ids[0]!]!.rarity).toBe('legendary');
      }
    }
    expect(makeRelicOffer({rng:10},RELIC_LIST.map(r=>r.id),'boss')).toMatchObject({ids:[],exhausted:['legendary']});
  });
  it('permite propiedad independiente, selección idempotente y rechaza ofertas obsoletas',()=>{
    const r=run(),[a,b]=r.heroes;
    const offer=a!.relicOffers![0]!,key=relicOfferKey(offer,1),id=offer.ids[0]!;
    expect(metaAction(r,a!.owner,{a:'relic',op:'take',key,id})).toBeNull();
    expect(a!.relics).toEqual([id]);expect(b!.relics).toEqual([]);
    expect(metaAction(r,a!.owner,{a:'relic',op:'take',key,id})).not.toBeNull();
    expect(grantRelic(a!,id)).toBe(false);expect(grantRelic(b!,id)).toBe(true);
  });
  it('restaura inventario, acumulación y ofertas con migración idempotente',()=>{
    const r=run(),h=r.heroes[0]!;
    grantRelic(h,'L02');grantRelic(h,'L22');grantRelic(h,'L14');h.relicProgress!.kills=7;
    const restored=JSON.parse(JSON.stringify(r)) as typeof r;
    migrateRun(restored);
    const snapshot=JSON.stringify(restored);
    migrateRun(restored);
    expect(JSON.stringify(restored)).toBe(snapshot);
    expect(restored.heroes[0]!.relics).toEqual(['L02','L22','L14']);
    expect(restored.heroes[0]!.relicProgress!.kills).toBe(7);
    expect(restored.heroes[0]!.relicOffers).toEqual(h.relicOffers);
    expect(heroSpec(restored.heroes[0]!)).toEqual(heroSpec(h));
    expect(relicStats(h.relics)).toMatchObject({hp:30,ap:4,mp:3});
    expect(relicStats(['L22'])).toMatchObject({hp:10,ap:1,mp:1});
  });
  it('C44 aplica descuento personal y C15/R02/R07/R20/L12 suman vida',()=>{
    const h=run().heroes[0]!;
    grantRelic(h,'C44');expect(relicPrice(h,100)).toBe(90);
    expect(relicPrice(undefined,100)).toBe(100);
    expect(relicStats(['C15','R02','R07','R20','L12']).hp).toBe(57);
  });
  it('L19 escala con la vida máxima actual sin acumulación y L02 cuenta sólo bajas propias',()=>{
    const r=run(),h=r.heroes[0]!;
    grantRelic(h,'L19');grantRelic(h,'L02');
    const {state}=createCombat({seed:1,w:6,h:6,obstacles:[],units:[heroSpec(h),{...heroSpec(r.heroes[1]!,{x:1,y:0}),team:'enemy'}]});
    const [u,t]=state.units;
    for(const n of [50,87,100]){
      u!.maxHp=n;
      expect(relicDirectAttack(u!,t!,10,()=>false,true,true,5).raw).toBe(10+Math.floor(n/10));
    }
    relicKill(u!,[],heal);
    expect(u!.relicKills).toBe(1);
    expect(relicDirectAttack(u!,t!,10,()=>false,true,true,5).raw).toBe(22);
  });
  it('L18 cuenta cinco turnos normales y excluye cada turno adicional',()=>{
    const r=run(),h=r.heroes[0]!;grantRelic(h,'L18');
    const {state}=createCombat({seed:1,w:6,h:6,obstacles:[],deploy:true,units:[heroSpec(h),{...heroSpec(r.heroes[1]!,{x:4,y:0}),team:'enemy'}]});
    const u=state.units[0]!;
    for(let i=1;i<=5;i++){relicTurnStart(u,[],heal);expect(relicTurnEnd(u,[],heal)).toBe(i===5);}
    relicTurnStart(u,[],heal);expect(relicBattle(u)!.normalTurns).toBe(5);expect(relicTurnEnd(u,[],heal)).toBe(false);
    for(let i=6;i<=10;i++){relicTurnStart(u,[],heal);expect(relicTurnEnd(u,[],heal)).toBe(i===10);}
  });
  const damageCases=[
    ['C01',1],['C02',1],['C03',1],['C04',3],['C05',2],['C07',2],['C08',1],
    ['C40',2],['C41',1],['C42',1],['R01',3],['R02',2],['R03',4],['R04',4],['R06',1],['R25',3],['R36',2],['L01',4],['L03',8],
  ] as const;
  for(const [id,n] of damageCases)it(`${id} incrementa el daño exactamente ${n}`,()=>{
    const {u,t}=pair([id]);u.hp=10;t.hp=20;t.maxHp=100;t.rank='elite';
    t.statuses={slow:{turns:2,stacks:1},poison:{turns:2,stacks:1},burn:{turns:2,stacks:1}};
    if(id==='C02')t.pos={x:1,y:0};
    if(id==='C07')relicBattle(u)!.turns=3;
    if(id==='R06')relicKill(u,[],heal);
    if(id==='R25')relicWalk(u,3);
    expect(relicDirectAttack(u,t,10,()=>false,true,true,5).raw).toBe(10+n);
  });
  it('C06/C12: el siguiente ataque consume ambos beneficios y no los repite',()=>{
    const {u,t}=pair(['C06','C12']);
    relicKill(u,[],heal);const bonuses:number[]=[];
    expect(relicDirectAttack(u,t,10,b=>{bonuses.push(b);return false;},true,true,5).raw).toBe(12);
    expect(relicDirectAttack(u,t,10,b=>{bonuses.push(b);return false;},true,true,5).raw).toBe(10);
    expect(bonuses).toEqual([15,0]);
  });
  it('R05 cuenta hechizos, no varios impactos del mismo hechizo',()=>{
    const {u,t}=pair(['R05']);
    for(let i=1;i<=3;i++){
      relicCast(u,true,[]);
      expect(relicDirectAttack(u,t,10,()=>false,true,true,5).raw).toBe(i===3?15:10);
      expect(relicDirectAttack(u,t,10,()=>false,true,true,5).raw).toBe(10);
    }
  });
  it('R08 acumula probabilidad hasta crítico y R12 garantiza cada tercer ataque',()=>{
    const {u,t}=pair(['R08','R12']);const b:number[]=[];
    for(let i=1;i<=4;i++)expect(relicDirectAttack(u,t,10,n=>{b.push(n);return false;},true,true,5).crit).toBe(i===3);
    expect(b).toEqual([0,5,0]);
  });
  it('C09/C10/C11/C13/C14/R07/R09/R10/L05/L06/L07: sinergia de críticos con límites',()=>{
    const {u,t}=pair(['C10','C11','C13','C14','R09','R10','L05','L06','L07']);
    u.hp=1;u.ap=0;u.mp=0;
    expect(relicStats(['C09','R07']).crit).toBe(20);
    const first=relicDirectAttack(u,t,10,()=>false,true,true,5);
    expect(first).toMatchObject({crit:true,raw:22});
    for(let i=0;i<4;i++)relicCritical(u,[],heal);
    expect(u.hp).toBe(10);expect(u.ap).toBe(2);expect(u.mp).toBe(2);expect(relicBattle(u)!.gold).toBe(9);
    expect(relicDirectAttack(u,t,10,()=>false,true,true,5).crit).toBe(false);
  });
  it('C16/R14/L08 y R24/L14/L15: estadísticas sumadas sin límites nuevos',()=>{
    expect(relicStats(['C16','R14','L08','R24','L14','L15'])).toMatchObject({armor:7,ap:1,mp:3});
  });
  it('C17/C19/C20/R16/L11: reducción, umbrales y supervivencia una vez por combate real',()=>{
    const {s,u}=pair(['C17','C19','C20','R16','L11']);u.hp=40;u.maxHp=100;
    expect(u.shield).toBe(6);
    strike(s,u,40,[],'prueba',{pierce:true});
    expect(u.hp).toBe(8);expect(u.shield).toBe(21);
    strike(s,u,100,[],'prueba',{pierce:true});
    expect(u.hp).toBe(1);expect(u.shield).toBe(10);
    strike(s,u,100,[],'prueba',{pierce:true});expect(u.hp).toBe(0);
  });
  it('C18/C30/C33/C37/R13/R26/L09 generan escudo por las condiciones aprobadas',()=>{
    const {u}=pair(['C18','C30','C33','C37','R13','R26','L09']);
    expect(u.shield).toBe(12);u.ap=0;relicTurnEnd(u,[],heal);expect(u.shield).toBe(25);
    u.shield=0;relicTurnStart(u,[],heal);relicWalk(u,3);relicBattle(u)!.dealt=true;u.ap=1;
    relicTurnEnd(u,[],heal);expect(u.shield).toBe(15);
  });
  it('C21/C23/R18/R21/L13: muerte compartida y eliminación personal son distintas',()=>{
    const {u}=pair(['C21','C23','R18','R21','L13']);u.hp=1;u.shield=0;
    relicEnemyDeath(u,[],heal);expect(u.shield).toBe(7);expect(u.hp).toBe(13);
    relicKill(u,[],heal);expect(u.hp).toBe(15);
  });
  it('C24 incrementa cada curación efectiva y respeta vida máxima',()=>{
    const {u}=pair(['C24']);u.hp=1;
    expect(engineHeal(u,5,[])).toBe(6);
    u.hp=u.maxHp-1;expect(engineHeal(u,5,[])).toBe(1);
  });
  it('C28/C29/C31/C32/C34/C35/C36/R27/R28/R29/R30/L16/L17: recursos y límites',()=>{
    const {u}=pair(['C28','C29','C31','C32','C34','C35','C36','R27','R28','R29','R30','L16','L17']);
    expect(u.ap).toBe(u.maxAp+6);expect(u.mp).toBe(u.maxMp+3);
    u.hp=u.maxHp/4;const mp=u.mp;relicThreshold(u,u.maxHp,[]);relicThreshold(u,u.maxHp,[]);expect(u.mp).toBe(mp+1);
    const before=u.ap;relicKill(u,[],heal);relicKill(u,[],heal);expect(u.ap).toBe(before+2);expect(u.mp).toBe(mp+4);
    for(let i=0;i<6;i++)relicCast(u,true,[]);expect(u.ap).toBe(before+3);
    u.ap=2;relicTurnEnd(u,[],heal);u.ap=u.maxAp;u.mp=u.maxMp;
    relicTurnStart(u,[],heal);expect(u.ap).toBe(u.maxAp+2);
    u.ap=u.maxAp;u.mp=u.maxMp;relicTurnStart(u,[],heal);expect(u.ap).toBe(u.maxAp+1);expect(u.mp).toBe(u.maxMp+1);
  });
  it('R19/R31 restauran vida al comenzar y terminar sin PA',()=>{
    const {u}=pair(['R19','R31']);u.hp=1;u.ap=0;
    relicTurnEnd(u,[],heal);expect(u.hp).toBe(4);
    relicTurnStart(u,[],heal);expect(u.hp).toBe(7);
  });
  it('C38/C39/R32/R33: acopla acumulación, duración y activación única',()=>{
    const {u}=pair(['C38','C39','R32','R33']);
    expect(relicStatus(u,'poison',2,1)).toEqual({turns:3,stacks:4,burn:false});
    expect(relicStatus(u,'poison',2,1)).toEqual({turns:2,stacks:1,burn:false});
    expect(relicStatus(u,'burn',2,1).burn).toBe(true);
    expect(relicStatus(u,'burn',2,1).burn).toBe(false);
  });
  it('C47/C48/R38/R40 aplican opciones de primera oferta y de todas por zona',()=>{
    const h=run().heroes[0]!;h.relics=['C47','C48','R38','R40'];
    for(const k of ['rune','spell'] as const){expect(relicExtra(h,0,k)).toBe(2);expect(relicExtra(h,0,k)).toBe(1);expect(relicExtra(h,1,k)).toBe(2);}
  });
  it('R39 sólo permite una renovación por zona y no permite reutilizar la clave',()=>{
    const r=run(),h=r.heroes[0]!;h.relics=['R39'];h.relicOffers=[];
    const o=queueRelicOffer(r,h,'elite'),key=relicOfferKey(o,1);
    expect(metaAction(r,h.owner,{a:'relic',op:'reroll',key})).toBeNull();
    expect(h.relicOffers![0]!.ids.every(id=>!o.ids.includes(id))).toBe(true);
    expect(metaAction(r,h.owner,{a:'relic',op:'reroll',key:relicOfferKey(h.relicOffers![0]!,1)})).not.toBeNull();
  });
  it('L20 y L04 funcionan en el lanzamiento real sin coste ni repetición recursiva',()=>{
    const {s,u,t}=pair(['L20','L04']);u.spells=[{id:'flecha',cd:0}];u.ap=6;
    expect(apCost(u,'flecha',s)).toBe(0);
    const first=cast(s,u.id,'flecha',t.pos);expect(first.ok).toBe(true);expect(u.ap).toBe(6);
    if(first.ok)expect(first.events.filter(e=>e.t==='damage'&&e.unit===t.id)).toHaveLength(2);
    expect(apCost(u,'flecha',s)).toBe(3);
    const second=cast(s,u.id,'flecha',t.pos);expect(second.ok).toBe(true);expect(u.ap).toBe(3);
    if(second.ok)expect(second.events.filter(e=>e.t==='damage'&&e.unit===t.id)).toHaveLength(1);
  });
  it('L18 el motor concede el turno adicional y restaura recursos al mismo héroe',()=>{
    const {s,u,t}=pair(['L18']);relicBattle(u)!.normalTurns=5;u.ap=0;u.mp=0;
    expect(current(s)).toBe(u);expect(endTurn(s,u.id).ok).toBe(true);
    expect(current(s)).toBe(u);expect(u.ap).toBe(u.maxAp);expect(u.mp).toBe(u.maxMp);
    expect(endTurn(s,u.id).ok).toBe(true);expect(current(s)).toBe(t);
  });
  it('C26 cura al comienzo del combate aunque el enemigo actúe antes',()=>{
    const r=run(),h=r.heroes[0]!;grantRelic(h,'C26');
    const spec=heroSpec(h);spec.hp=2;spec.initiative=0;
    const foe={...heroSpec(r.heroes[1]!,{x:3,y:0}),team:'enemy' as const,initiative:999};
    const {state}=createCombat({seed:321,w:8,h:6,obstacles:[],units:[spec,foe]});
    expect(current(state)?.team).toBe('enemy');expect(state.units[0]!.hp).toBe(7);
  });
  it('C27, R17, R22: aumentan consumible curativo, escudo y curación de hechizo reales',()=>{
    const {s,u}=pair(['C27','R17','R22']);
    u.spells=[{id:'fervor',cd:0},{id:'escudo_arcano',cd:0},{id:'c_vida',cd:0,charges:1}];
    u.hp=1;u.maxHp=100;u.ap=10;
    expect(cast(s,u.id,'fervor',u.pos).ok).toBe(true);expect(u.hp).toBe(12);
    expect(cast(s,u.id,'escudo_arcano',u.pos).ok).toBe(true);expect(u.shield).toBe(17);
    expect(cast(s,u.id,'c_vida',u.pos).ok).toBe(true);expect(u.hp).toBe(50);
  });
  it('R11/R34/R35 aplican estados durante el primer ataque crítico real y no en el segundo',()=>{
    const {s,u,t}=pair(['R11','R34','R35','L06','C38','C39','R32','R33']);
    u.spells=[{id:'flecha',cd:0}];u.ap=10;
    const first=cast(s,u.id,'flecha',t.pos);expect(first.ok).toBe(true);
    expect(t.statuses.poison).toMatchObject({stacks:5,turns:3});
    expect(t.statuses.burn).toMatchObject({turns:2});expect(t.statuses.slow).toMatchObject({turns:1});
    if(first.ok)expect(first.events.filter(e=>e.t==='damage'&&e.source==='reliquia_ascua')).toHaveLength(1);
    const second=cast(s,u.id,'flecha',t.pos);expect(second.ok).toBe(true);
    if(second.ok)expect(second.events.filter(e=>e.t==='status')).toHaveLength(0);
  });
  it('R15/L10: tres reflejos adyacentes más reflejo legendario sin recursión',()=>{
    const {s,u,t}=pair(['R15','L10']);u.hp=u.maxHp=300;u.armor=0;t.pos={x:1,y:0};
    t.spells=[{id:'tajo',cd:0}];expect(endTurn(s,u.id).ok).toBe(true);
    t.ap=12;
    for(let i=0;i<4;i++){
      const before=t.hp,hit=cast(s,t.id,'tajo',u.pos);expect(hit.ok).toBe(true);expect(before-t.hp).toBe(i===3?4:7);
    }
  });
  function clearOpening(r:ReturnType<typeof run>){for(const h of r.heroes){h.relicOffers=[];h.runeOffers=[];}}
  it('C25/C46/C50 reaccionan a entradas reales de sala',()=>{
    const r=run();clearOpening(r);const h=r.heroes[0]!;h.relics=['C25','C46','C50'];h.hp=1;
    r.map[0]=['rest'];chooseNode(r,0);expect(r.room?.kind).toBe('rest');expect(h.hp).toBe(5);
    const r2=run();clearOpening(r2);const h2=r2.heroes[0]!;h2.relics=['C46','C50'];h2.hp=1;
    const before=h2.gold;r2.map[0]=['event'];chooseNode(r2,0);expect(h2.gold).toBe(before+3);expect(h2.hp).toBe(3);
  });
  it('C45 concede oro al abrir cofre una sola vez',()=>{
    const r=run();clearOpening(r);const h=r.heroes[0]!;h.relics=['C45'];h.gold=0;
    r.phase='room';r.room={kind:'chest',opened:false};r.rng=1;
    const baseline=JSON.parse(JSON.stringify(r)) as typeof r;baseline.heroes[0]!.relics=[];
    expect(metaAction(r,h.owner,{a:'room',op:'open'})).toBeNull();
    expect(metaAction(baseline,h.owner,{a:'room',op:'open'})).toBeNull();
    expect(h.gold-baseline.heroes[0]!.gold).toBe(10);
    const after=h.gold;expect(metaAction(r,h.owner,{a:'room',op:'open'})).not.toBeNull();expect(h.gold).toBe(after);
  });
  it('C44 aparece en los precios personales del mercader real',()=>{
    const r=run(),h=r.heroes[0]!;h.relics=['C44'];
    const discount=openMerchant(r).offers[h.owner]!;
    h.relics=[];const normal=openMerchant(r).offers[h.owner]!;
    expect(discount.map(o=>o.price)).toEqual(normal.map(o=>Math.round(o.price*.9)));
  });
  it('C49 renueva las runas reales y bloquea reintentos de la misma zona',()=>{
    const r=run(),h=r.heroes[0]!;h.relics=['C49'];
    const o=h.runeOffers![0]!,key=offerKey2(o,1);
    expect(metaAction(r,h.owner,{a:'rune-reroll',key})).toBeNull();
    expect(h.runeOffers![0]!.runes.every(id=>!o.runes.includes(id))).toBe(true);
    expect(metaAction(r,h.owner,{a:'rune-reroll',key:offerKey2(h.runeOffers![0]!,1)})).not.toBeNull();
  });
  function victory(kind:'combat'|'elite'|'boss',ids:string[]){
    const r=run();clearOpening(r);const h=r.heroes[0]!;
    h.relics=ids;
    const units=r.heroes.map(hero=>heroSpec(hero));
    const enemy={...heroSpec(r.heroes[1]!,{x:3,y:0}),team:'enemy' as const,owner:null};
    const {state}=createCombat({seed:321,w:8,h:6,obstacles:[],units:[...units,enemy]});
    state.units[0]!.hp=5;state.units[2]!.hp=0;state.over='win';
    r.kind=kind;r.phase='combat';r.combat=state;
    finishFight(r);return r;
  }
  it('C22/R23/C43/R37/L21: recompensa, curación y duplicación de oro al finalizar combate',()=>{
    const base=victory('combat',[]),r=victory('combat',['C22','R23','C43','R37','L21']);
    expect(r.heroes[0]!.hp).toBe(base.heroes[0]!.hp+13);
    expect(r.heroes[0]!.gold).toBe(2*base.heroes[0]!.gold+20);
    expect(r.heroes[1]!.gold).toBe(base.heroes[1]!.gold);
  });
  it('élite ofrece tres opciones a cada héroe y jefe otorga una legendaria automáticamente',()=>{
    const elite=victory('elite',[]);
    expect(elite.heroes.every(h=>h.relicOffers?.[0]?.source==='elite'&&h.relicOffers[0].ids.length===3)).toBe(true);
    const boss=victory('boss',[]);
    expect(boss.heroes.every(h=>h.relics.length===1&&RELIC_CATALOG[h.relics[0]!]!.rarity==='legendary')).toBe(true);
    expect(boss.heroes.every(h=>!h.relicOffers?.length)).toBe(true);
  });
  const classes=[
    ['zorro','z2_llama',3],['esferas','o2_pulso',3],['acechador','s2_incision',3],['carcelero','k2_cadena',3],
    ['barbaro','b2_desgarrar',1],['arquitecto','a2_lanza',3],['pistolero','p2_disparo',3],['arquero','r2_perforante',3],
  ] as const;
  for(const [cls,spell,x] of classes)it(`la reliquia L06 funciona con el ataque inicial real de ${cls}`,()=>{
    const r=newRun('REL',123,[{...player(),cls}]),h=r.heroes[0]!;
    h.relics=['C01','L06'];const spec=heroSpec(h);spec.initiative=999;spec.crit=0;
    const enemy=makeEnemy('esqueleto',{x,y:0});enemy.initiative=0;enemy.hp=enemy.maxHp=500;enemy.armor=0;enemy.traits=[];
    const {state:s}=createCombat({seed:321,w:8,h:6,obstacles:[],units:[spec,enemy]});
    const u=s.units[0]!,t=s.units[1]!;u.ap=20;
    const result=cast(s,u.id,spell,t.pos);
    expect(result.ok).toBe(true);
    if(result.ok)expect(result.events.some(e=>e.t==='damage'&&e.unit===t.id&&e.crit)).toBe(true);
    expect(relicBattle(u)!.turnAttacks).toBeGreaterThan(0);
  });
  it('L04 sólo repite el objetivo principal de un área y no reproduce estados',()=>{
    const {s,u,t}=pair(['L04']);u.spells=[{id:'bola',cd:0}];u.ap=10;
    const extra={...t,id:3,pos:{x:4,y:1},statuses:{},spells:[],hp:200,maxHp:200};
    s.units.push(extra);s.order.push(extra.id);
    const r=cast(s,u.id,'bola',t.pos);expect(r.ok).toBe(true);
    if(r.ok){
      const repeats=r.events.filter(e=>e.t==='damage'&&e.source==='reliquia_espejo');
      expect(repeats).toHaveLength(1);expect(repeats[0]).toMatchObject({unit:t.id});
      expect(r.events.filter(e=>e.t==='status'&&e.unit===t.id&&e.kind==='burn')).toHaveLength(1);
    }
  });
  for(const [spell,x] of [['escudo_arcano',0],['fervor',0],['m_parpadeo',1]] as const)it(`L20 primer hechizo no ofensivo ${spell} es gratuito`,()=>{
    const {s,u}=pair(['L20']);u.spells=[{id:spell,cd:0}];u.ap=4;u.hp=1;
    expect(cast(s,u.id,spell,{x,y:0}).ok).toBe(true);expect(u.ap).toBe(4);
    expect(u.firstCast).toBe(true);expect(u.spells[0]!.cd).toBeGreaterThan(0);
  });
  it('L20 no elimina el coste de furia de un hechizo',()=>{
    const {s,u}=pair(['L20']);u.spells=[{id:'b_piel',cd:0}];u.ap=4;u.fury=0;
    expect(cast(s,u.id,'b_piel',u.pos).ok).toBe(false);expect(u.ap).toBe(4);expect(u.firstCast).toBeFalsy();
    u.fury=40;expect(cast(s,u.id,'b_piel',u.pos).ok).toBe(true);expect(u.ap).toBe(4);expect(u.fury).toBe(0);
  });
  it('L02: baja propia real, muerte ajena y acumulación guardada al finalizar',()=>{
    const r=run();clearOpening(r);
    for(const h of r.heroes){h.relics=['L02','C21'];h.relicProgress!.kills=4;}
    const a=heroSpec(r.heroes[0]!,{x:0,y:0}),b=heroSpec(r.heroes[1]!,{x:0,y:1});
    a.initiative=999;a.spells=[{id:'flecha',cd:0}];a.crit=0;
    const enemy=makeEnemy('esqueleto',{x:3,y:0});enemy.hp=1;enemy.initiative=0;
    const {state:s}=createCombat({seed:32,w:8,h:6,obstacles:[],units:[a,b,enemy]});
    const [u,v,t]=s.units;u!.ap=10;
    expect(cast(s,u!.id,'flecha',t!.pos).ok).toBe(true);
    expect(u!.relicKills).toBe(5);expect(v!.relicKills).toBe(4);
    expect(u!.shield).toBe(2);expect(v!.shield).toBe(2);
    r.phase='combat';r.combat=s;finishFight(r);
    expect(r.heroes.map(h=>h.relicProgress!.kills)).toEqual([5,4]);
    expect(heroSpec(r.heroes[0]!).relicKills).toBe(5);
  });
  const statCases=[
    ['C09','crit',5],['C15','hp',8],['C16','armor',1],['R02','hp',6],['R07','crit',15],['R07','hp',-5],
    ['R14','armor',2],['R20','hp',18],['R24','mp',1],['L08','armor',4],['L12','hp',30],['L14','ap',1],['L15','mp',2],
  ] as const;
  for(const [id,key,value] of statCases)it(`${id} modifica individualmente ${key} en ${value}`,()=>expect(relicStats([id])[key]).toBe(value));
  const criticalCases=[
    ['C11',0,0,0,6],['C13',2,0,0,0],['C14',0,0,1,0],['R09',4,0,0,0],['R10',0,1,0,0],['L07',3,1,1,0],
  ] as const;
  for(const [id,hp,ap,mp,gold] of criticalCases)it(`${id} beneficio crítico propio y frecuencia`,()=>{
    const {u}=pair([id]);u.hp=1;u.ap=0;u.mp=0;
    relicCritical(u,[],heal);relicCritical(u,[],heal);
    expect([u.hp-1,u.ap,u.mp,relicBattle(u)!.gold]).toEqual([hp,ap,mp,gold]);
  });
  for(const [id,damage] of [['C10',17],['L05',20]] as const)it(`${id} daño crítico exacto`,()=>{
    const {u,t}=pair([id]);expect(relicDirectAttack(u,t,10,()=>true,true,true,5).raw).toBe(damage);
  });
  for(const [id,scope,hp,shield,ap,mp] of [
    ['C21','enemy',0,2,0,0],['C23','kill',2,0,0,0],['C32','kill',0,0,0,1],
    ['R18','enemy',0,5,0,0],['R21','enemy',4,0,0,0],['R27','kill',0,0,0,2],
    ['L13','enemy',8,0,0,0],['L16','kill',0,0,2,0],
  ] as const)it(`${id} responde a su evento de muerte exacto`,()=>{
    const {u}=pair([id]);u.hp=1;u.shield=0;u.ap=0;u.mp=0;
    (scope==='enemy'?relicEnemyDeath:relicKill)(u,[],heal);
    expect([u.hp-1,u.shield,u.ap,u.mp]).toEqual([hp,shield,ap,mp]);
  });
  for(const [id,value] of [['C17',6],['R13',4],['L09',8]] as const)it(`${id} escudo inicial exacto`,()=>{
    const {u}=pair([id]);expect(u.shield).toBe(value);
  });
  for(const [id,shield,mp] of [['C20',6,0],['R16',15,0],['C31',0,1]] as const)it(`${id} umbral único de vida`,()=>{
    const {u}=pair([id]);u.maxHp=100;u.hp=20;u.shield=0;u.mp=0;
    relicThreshold(u,100,[]);relicThreshold(u,100,[]);
    expect([u.shield,u.mp]).toEqual([shield,mp]);
  });
  for(const [id,walked,ap,dealt,value] of [
    ['C18',0,1,false,3],['C30',3,1,true,3],['C33',0,1,true,2],['C37',0,0,true,2],['R26',0,1,true,6],
  ] as const)it(`${id} condición de fin de turno aislada`,()=>{
    const {u}=pair([id]);u.shield=0;u.ap=ap;relicWalk(u,walked);relicBattle(u)!.dealt=dealt;
    relicTurnEnd(u,[],heal);expect(u.shield).toBe(value);
  });
  for(const [id,turn,nAp,nMp] of [
    ['C28',1,0,1],['C29',3,0,1],['C34',1,1,0],['C35',3,1,0],['R28',1,2,0],['R30',2,1,0],['L17',1,3,2],
  ] as const)it(`${id} recursos exactos del turno ${turn}`,()=>{
    const {u}=pair([id]);
    for(let i=2;i<=turn;i++){u.ap=u.maxAp;u.mp=u.maxMp;relicTurnStart(u,[],heal);}
    expect([u.ap-u.maxAp,u.mp-u.maxMp]).toEqual([nAp,nMp]);
  });
  for(const [id,kind,turns,stacks,burn] of [
    ['C38','poison',2,2,false],['C39','burn',2,1,true],['R32','slow',3,1,false],['R33','poison',2,3,false],
  ] as const)it(`${id} aplicación de estado independiente`,()=>{
    const {u}=pair([id]);expect(relicStatus(u,kind,2,1)).toEqual({turns,stacks,burn});
  });
  for(const [id,kind,second] of [['C47','rune',0],['C48','spell',0],['R38','rune',1],['R40','spell',1]] as const)it(`${id} tamaño de oferta independiente`,()=>{
    const h=run().heroes[0]!;h.relics=[id];
    expect(relicExtra(h,0,kind)).toBe(1);expect(relicExtra(h,0,kind)).toBe(second);expect(relicExtra(h,1,kind)).toBe(1);
  });
  for(const [id,life,gold,mult] of [['C22',3,0,1],['R23',10,0,1],['C43',0,5,1],['R37',0,15,1],['L21',0,0,2]] as const)it(`${id} recompensa de victoria independiente`,()=>{
    const base=victory('combat',[]),r=victory('combat',[id]);
    expect(r.heroes[0]!.hp).toBe(base.heroes[0]!.hp+life);
    expect(r.heroes[0]!.gold).toBe(base.heroes[0]!.gold*mult+gold);
  });
  it('guarda el catálogo nuevo aunque falte el marcador de una partida intermedia',()=>{
    const r=run(),h=r.heroes[0]!;h.relics=['L02','C15','C15'];h.relicProgress!.kills=9;delete h.relicV;
    const gold=h.gold;migrateRun(r);expect(h.relicV).toBe(1);
    expect(h.relics).toEqual(['L02','C15']);expect(h.relicProgress!.kills).toBe(9);expect(h.gold).toBe(gold);
    const copy=JSON.stringify(r);migrateRun(r);expect(JSON.stringify(r)).toBe(copy);
  });
  it('las fuentes explícitas de eventos/tesoros no inventan probabilidades ni duplicados',()=>{
    const r=run(),h=r.heroes[0]!;h.relics=['C01'];h.relicOffers=[];
    expect(queueExplicitRelicOffer(r,h,'event',['C01','C02','C02','incorrecta'])?.ids).toEqual(['C02']);
    expect(queueExplicitRelicOffer(r,h,'chest',['C01'])).toBeNull();
  });
  it('no se generan eventos de reliquia colectiva en una expedición nueva',()=>{
    const r=victory('boss',[]);advanceZone(r);
    expect(r.event?.id.startsWith('reliquia_')).not.toBe(true);
    expect(r.room?.kind==='blessing'&&r.room.relic).toBeFalsy();
  });
  it('las invocaciones no heredan estado ni inventario personal; un nuevo combate reinicia límites',()=>{
    const {s,u,t}=pair(['C17','L11']);u.relicKills=7;u.relicBattle!.combat.push('L11');
    const pet=summon(s,{...u,owner:null,summoner:u.id},u.pos,[])!;
    expect(pet.relics).toBeUndefined();expect(pet.relicBattle).toBeUndefined();expect(pet.relicKills).toBeUndefined();
    const next=createCombat({seed:321,w:8,h:6,obstacles:[],units:[u,t]}).state.units[0]!;
    expect(next.relicBattle?.combat).not.toContain('L11');expect(next.relicKills).toBe(7);
  });
  it('C47 al obtenerse al inicio aumenta la oferta inicial real de runas',()=>{
    const r=run(),h=r.heroes[0]!;const offer=h.relicOffers![0]!;offer.ids=['C47'];
    const before=h.runeOffers![0]!.runes.length;
    expect(metaAction(r,h.owner,{a:'relic',op:'take',key:relicOfferKey(offer,1),id:'C47'})).toBeNull();
    expect(h.runeOffers![0]!.runes).toHaveLength(before+1);
  });
  it('C48 y R40 aumentan realmente las elecciones de hechizos',()=>{
    const r=run(),h=r.heroes[0]!;h.relics=['C48','R40'];
    expect(skillOffer(r,h,3)).toHaveLength(5);expect(skillOffer(r,h,3)).toHaveLength(4);
  });
  it('el nuevo azar no modifica mapa, combate ni orden de recompensas previas',()=>{
    const a=run(),b=newRun('relics',123,[player(),player('b')],{relics:false,legacyMap:true});
    expect(a.map).toEqual(b.map);expect(a.links).toEqual(b.links);expect(a.rng).toBe(b.rng);
    expect(a.heroes.map(h=>h.runeOffers)).toEqual(b.heroes.map(h=>h.runeOffers));
  });
  for(const [cls,aux,first] of [['pistolero','p2_inicial','p2_disparo'],['carcelero','k2_inicial','k2_cadena']] as const)it(`L20 no se consume al preparar la mecánica inicial de ${cls}`,()=>{
    const r=newRun('REL',123,[{...player(),cls}]);r.heroes[0]!.relics=['L20','R29'];
    const actor=heroSpec(r.heroes[0]!);actor.initiative=999;
    const enemy=makeEnemy('esqueleto',{x:3,y:0});enemy.initiative=0;
    const {state:s}=createCombat({seed:321,w:8,h:6,obstacles:[],units:[actor,enemy]});
    const u=s.units[0]!,t=s.units[1]!;
    expect(cast(s,u.id,aux,u.pos,cls==='pistolero'?{ammo:['fire','ice']}:{soul:'vital'}).ok).toBe(true);
    expect(relicBattle(u)!.spells).toBe(0);
    expect(apCost(u,first,s)).toBe(0);
    expect(cast(s,u.id,first,t.pos).ok).toBe(true);expect(relicBattle(u)!.spells).toBe(1);
    expect(apCost(u,first,s)).toBeGreaterThan(0);
  });
  it('L22 se recalcula al obtenerse con legendarias anteriores y al adquirir otras; compañero independiente',()=>{
    const r=run(),[a,b]=r.heroes;const original=heroSpec(a!);
    a!.relics=['L02','L03'];
    const before=heroSpec(a!);
    grantRelic(a!,'L22');const after=heroSpec(a!);
    expect([after.maxHp-before.maxHp,after.maxAp-before.maxAp,after.maxMp-before.maxMp]).toEqual([30,3,3]);
    grantRelic(a!,'L04');const next=heroSpec(a!);
    expect([next.maxHp-after.maxHp,next.maxAp-after.maxAp,next.maxMp-after.maxMp]).toEqual([10,1,1]);
    expect(heroSpec(b!).maxHp).toBe(original.maxHp);
    expect(heroSpec(a!)).toEqual(heroSpec(a!));
  });
  it('la migración antigua conserva la conversión histórica y no cambia una segunda vez',()=>{
    const r=newRun('OLD',123,[player()],{rhythm:'classic'});const h=r.heroes[0]!;
    h.relics=['corazon'];migrateRun(r);expect(h.relics).toEqual([]);
    expect(h.runes).toContain('corazon_piedra');expect(h.relicV).toBeUndefined();
    const snapshot=JSON.stringify(r);migrateRun(r);expect(JSON.stringify(r)).toBe(snapshot);
  });
});
