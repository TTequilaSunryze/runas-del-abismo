import { describe, expect, it } from 'vitest';
import { makeEnemy } from '../src/content/enemies';
import { cast, createCombat, current, endTurn, move, spellOf } from '../src/core/combat/engine';
import { shotPlan } from '../src/core/combat/ballistics';
import { canExtract } from '../src/core/combat/prison';
import { burnPending } from '../src/core/combat/alchemy';
import type { TacticalOpts } from '../src/core/combat/tacticalTypes';
import { RUNE2_LIST } from '../src/core/runes2';
import { evolutionsOf } from '../src/core/evolutions';
import type { ClassId, Pos } from '../src/core/state';
import { heroSpec, newRun, type HeroSave } from '../src/game/run';
import { aimConditions, aimProblem, aimRange } from '../src/render/targeting';

const p=(x:number,y:number):Pos=>({x,y});
const hero=(cls:ClassId,owner='a')=>({owner,name:owner,cls,routes:['base']});
function arena(cls:ClassId, targets=[p(3,2),p(4,2),p(6,2)], walls:Pos[]=[], tune?:(h:HeroSave)=>void) {
  const run=newRun('TACT',9,[hero(cls),hero('guerrero','b')]);
  tune?.(run.heroes[0]!);
  const {state:s}=createCombat({seed:9,w:10,h:7,obstacles:walls,units:[
    heroSpec(run.heroes[0]!,p(1,2)),heroSpec(run.heroes[1]!,p(1,3)),...targets.map((at)=>makeEnemy('esqueleto',at))
  ]});
  s.deploy=null;
  const [u,ally,...foes]=s.units;
  s.turn=s.order.indexOf(u!.id);
  Object.assign(u!,{ap:30,crit:0});
  Object.assign(ally!,{ap:30,crit:0});
  for (const f of foes) Object.assign(f,{hp:200,maxHp:200,armor:0,shield:0,statuses:{},traits:[]});
  const use=(spell:string,at=u!.pos,opts:TacticalOpts={})=>cast(s,u!.id,spell,at,opts);
  const cycle=()=>{
    do endTurn(s,current(s)!.id); while(current(s)!==u&&!s.over);
    u!.ap=30;
  };
  return {run,s,u:u!,ally:ally!,foes,use,cycle};
}

describe('kits versionados',()=>{
  for(const [cls,first,legacy] of [['carcelero','k2_cadena','k_sentencia'],['arquero','r2_perforante','flecha'],['zorro','z2_llama','z_orbe']] as const) {
    it('habilidades, runas, evoluciones y guardados de '+cls,()=>{
      const {run,u}=arena(cls);
      expect(u.spells[0]?.id).toBe(first);
      expect(RUNE2_LIST.filter((r)=>r.category==='exclusive'&&r.classes?.includes(cls))).toHaveLength(9);
      expect(evolutionsOf(cls)).toHaveLength(3);
      delete run.heroes[0]!.classV;
      expect(heroSpec(run.heroes[0]!).spells.map((sp)=>sp.id)).toContain(legacy);
    });
  }
});

describe('selección táctica en el tablero', () => {
  it('distingue enemigos sin estado, inmunes y compatibles con Transmutación', () => {
    const { s, u, foes } = arena('zorro');
    const def = spellOf(u, 'z2_transmutacion')!;
    const [empty, immune, mixed] = foes;
    immune!.statuses = { slow: { turns: 2, stacks: 1 }, immune: { turns: 1, stacks: 1 } };
    mixed!.statuses = { ...immune!.statuses, burn: { turns: 2, stacks: 1 } };
    const before = structuredClone(s);
    expect(aimProblem(s, u, def, empty!.pos, {})).toBe('No tiene estados compatibles');
    expect(aimProblem(s, u, def, immune!.pos, {})).toBe('El objetivo resiste la inmovilización');
    expect(aimProblem(s, u, def, mixed!.pos, {})).toBeNull();
    expect(aimConditions(s, u, def, mixed!.pos, {})).toEqual(['burn']);
    expect(s).toEqual(before);
  });

  it('resuelve el alcance de Paso kitsune con la runa equipada', () => {
    const { s, u } = arena('zorro', [p(6, 2)], [], (h) => {
      h.skillRunes = { z2_paso: { mod: 'r2_z2_ligero' } };
    });
    const def = spellOf(u, 'z2_paso')!;
    expect(aimRange(u, def)).toBe(4);
    expect(aimProblem(s, u, def, p(5, 2), {})).toBeNull();
    expect(aimProblem(s, u, def, p(5, 3), {})).toBe('Fuera de alcance');
  });
});

describe('Prisión de condenados',()=>{
  it('selecciona alma inicial, marca, extrae y gasta cualquier tipo en orden libre',()=>{
    const {s,u,ally,foes,use}=arena('carcelero');
    expect(use('k2_inicial',u.pos,{soul:'vital'}).ok).toBe(true);
    expect(use('k2_inicial',u.pos,{soul:'vital'}).ok).toBe(false);
    expect(use('k2_cadena',foes[0]!.pos).ok).toBe(true);
    expect(u.prison2!.marks).toEqual([foes[0]!.id]);
    expect(use('k2_cadena',foes[0]!.pos).ok).toBe(true);
    expect(u.prison2!.marks).toEqual([]);
    expect(u.prison2!.souls).toEqual(['vital','atormentada']);
    expect(canExtract(s,u,foes[0]!)).toBe(false);
    expect(use('k2_liberacion',ally.pos,{soul:'atormentada'}).ok).toBe(false);
    expect(use('k2_liberacion',foes[1]!.pos,{soul:'atormentada'}).ok).toBe(true);
    expect(u.prison2!.souls).toEqual(['vital']);
    expect(foes[1]!.hp).toBe(176);
  });
  it('captura al morir por un aliado y respeta el límite de cuatro',()=>{
    const {s,u,ally,foes,use}=arena('carcelero',[p(2,2),p(4,2)]);
    use('k2_cadena',foes[0]!.pos);
    foes[0]!.hp=1;
    s.turn=s.order.indexOf(ally.id);
    ally.pos=p(2,3);
    const known=ally.spells.find((sp)=>spellOf(ally,sp.id)?.target==='enemy')!;
    expect(cast(s,ally.id,known.id,foes[0]!.pos).ok).toBe(true);
    expect(u.prison2!.souls).toEqual(['atormentada']);
    s.turn=s.order.indexOf(u.id);
    u.prison2!.souls=['vital','vital','vital','vital'];
    delete u.spells.find((sp)=>sp.id==='k2_cadena')!.uses;
    use('k2_cadena',foes[1]!.pos); use('k2_cadena',foes[1]!.pos);
    expect(u.prison2!.souls).toHaveLength(4);
    expect(u.prison2!.marks).toContain(foes[1]!.id);
    expect(canExtract(s,u,foes[1]!)).toBe(true);
  });
  it('conserva los vínculos en JSON y reduce PM solo en el movimiento voluntario',()=>{
    const {s,u,foes,use}=arena('carcelero',[p(3,2),p(3,3),p(7,5)],[],(h)=>{h.boons=['k2_destino','k2_prision','k2_pacto'];});
    use('k2_inicial',u.pos,{soul:'protectora'});
    expect(use('k2_destino',foes[0]!.pos,{anchor:foes[1]!.pos}).ok).toBe(true);
    expect(use('k2_cadena',foes[0]!.pos).ok).toBe(true);
    expect(foes[1]!.hp).toBe(195);
    expect(JSON.parse(JSON.stringify(foes[0]!)).soulBond.other).toBe(foes[1]!.id);
    expect(use('k2_prision',foes[0]!.pos,{soul:'protectora'}).ok).toBe(true);
    s.turn=s.order.indexOf(foes[0]!.id);
    foes[0]!.mp=3;
    u.pos=p(0,0);
    expect(move(s,foes[0]!.id,p(5,2)).ok).toBe(true);
    expect(foes[0]!.pos).toEqual(p(4,2));
    expect(foes[0]!.mp).toBe(0);
  });
});

describe('Balística imposible',()=>{
  it('comparte geometría y daño decreciente y activa la pasiva una sola vez',()=>{
    const {s,u,foes,use}=arena('arquero');
    const plan=shotPlan(s,u,spellOf(u,'r2_perforante')!,p(7,2))!;
    expect(plan.hits.map((x)=>x.damage)).toEqual([20,14,10]);
    expect(use('r2_perforante',p(7,2)).ok).toBe(true);
    expect(foes.map((f)=>f.hp)).toEqual([174,186,190]);
    use('r2_perforante',p(7,2));
    expect(foes.map((f)=>f.hp)).toEqual([154,172,180]);
  });
  it('rebota en superficie real y no atraviesa paredes',()=>{
    const {s,u,foes,use}=arena('arquero',[p(3,4),p(7,2)],[p(4,2)]);
    const plan=shotPlan(s,u,spellOf(u,'r2_rebote')!,p(3,5),{anchor:p(4,2)})!;
    expect(plan.bounces).toEqual([p(4,2)]);
    expect(plan.hits[0]!.unit).toBe(foes[0]);
    expect(use('r2_rebote',p(3,5),{anchor:p(4,2)}).ok).toBe(true);
    expect(foes[0]!.hp).toBe(172);
    expect(shotPlan(s,u,spellOf(u,'r2_perforante')!,p(8,2))!.hits).toEqual([]);
  });
  it('intercepta al entrar, sin daño inmediato al preparar, y devuelve PA al siguiente turno',()=>{
    const {s,u,foes,use}=arena('arquero',[p(4,3),p(7,5)],[],(h)=>{h.evolutions=['r2_cazador'];});
    expect(use('r2_ejecucion',p(6,2)).ok).toBe(true);
    expect(foes[0]!.hp).toBe(200);
    s.turn=s.order.indexOf(foes[0]!.id);
    foes[0]!.mp=4;
    expect(move(s,foes[0]!.id,p(4,2)).ok).toBe(true);
    expect(foes[0]!.hp).toBe(174);
    expect(foes[0]!.mp).toBe(2);
    expect(u.ballistics2!.lines).toEqual([]);
    do endTurn(s,current(s)!.id); while(current(s)!==u&&!s.over);
    expect(u.ap).toBe(u.maxAp+1);
  });
});

describe('Alquimia espiritual',()=>{
  it('consume la Quemadura pendiente de un aliado, devuelve PA y exige elección si hay varios estados',()=>{
    const {u,foes,use}=arena('zorro');
    const t=foes[0]!;
    t.statuses.burn={turns:3,stacks:2,from:99};
    t.statuses.slow={turns:2,stacks:1};
    expect(burnPending(t)).toBe(15);
    expect(use('z2_transmutacion',t.pos).ok).toBe(false);
    expect(use('z2_transmutacion',t.pos,{condition:'burn'}).ok).toBe(true);
    expect(t.hp).toBe(185); expect(t.statuses.burn).toBeUndefined();
    expect(t.statuses.slow).toBeDefined(); expect(u.ap).toBe(29);
    expect(use('z2_transmutacion',t.pos,{condition:'slow'}).ok).toBe(false);
  });
  it('Eclipse cuenta tres transmutaciones, devuelve PA una vez y potencia el siguiente ataque',()=>{
    const {u,foes,use}=arena('zorro',[p(3,2),p(3,3),p(4,2)],[],(h)=>{h.boons=['z2_eclipse'];});
    for (const f of foes) f.statuses.vuln={turns:2,stacks:1};
    expect(use('z2_eclipse',p(3,2),{conditions:foes.map((f)=>({unit:f.id,condition:'vuln'}))}).ok).toBe(true);
    expect(foes.map((f)=>f.hp)).toEqual([184,184,184]);
    expect(u.ap).toBe(27);
    expect(u.alchemy2!.bonus).toBe(true);
    use('z2_llama',foes[0]!.pos);
    expect(foes[0]!.hp).toBe(160);
    expect(u.alchemy2!.bonus).toBe(false);
  });
  it('traslada un estado conservando potencia y duración sin duplicarlo',()=>{
    const {foes,use}=arena('zorro',undefined,[],(h)=>{h.boons=['z2_maldicion'];});
    const status={turns:3,stacks:2,from:99};
    foes[0]!.statuses.poison=status;
    expect(use('z2_maldicion',foes[1]!.pos,{anchor:foes[0]!.pos,condition:'poison'}).ok).toBe(true);
    expect(foes[0]!.statuses.poison).toBeUndefined();
    expect(foes[1]!.statuses.poison).toEqual(status);
  });
});

describe('runas aprobadas de la Hechicera', () => {
  it('Brasa eterna alarga la Quemadura y Fuego espectral se propaga sin recursión', () => {
    const { foes, use } = arena('zorro', [p(3, 2), p(4, 2), p(5, 2)], [], (h) => {
      h.skillRunes = { z2_llama: { mod: 'r2_z2_brasa', tf: 'r2_z2_espectral' } };
    });
    const [a, b, c] = foes;
    expect(use('z2_llama', a!.pos).ok).toBe(true);
    expect(a!.statuses.burn?.turns).toBe(3);
    a!.hp = 1;
    use('z2_llama', a!.pos);
    expect(b!.statuses.burn?.turns).toBe(1);
    b!.hp = 1;
    use('z2_llama', b!.pos);
    expect(c!.statuses.burn).toBeUndefined();
  });
  it('Incendio solo se activa tras aplicar la primera Quemadura con éxito', () => {
    const { foes, use } = arena('zorro', [p(2, 2), p(3, 2), p(4, 2), p(5, 2)], [], (h) => {
      h.skillRunes = { z2_llama: { tf: 'r2_z2_incendio' } };
    });
    foes[0]!.traits = ['ignifugo'];
    use('z2_llama', foes[0]!.pos);
    expect(foes[1]!.statuses.burn).toBeUndefined();
    use('z2_llama', foes[1]!.pos);
    expect(foes[2]!.statuses.burn?.turns).toBe(2);
    use('z2_llama', foes[2]!.pos);
    expect(foes[3]!.statuses.burn).toBeUndefined();
  });
  it('Esencia y Dualidad descuentan un solo tic de Combustión y conservan un residuo no reutilizable', () => {
    const { foes, use } = arena('zorro', undefined, [], (h) => {
      h.skillRunes = { z2_transmutacion: { mod: 'r2_z2_foco', tf: 'r2_z2_amplificada' } };
    });
    const t = foes[0]!;
    t.statuses.burn = { turns: 3, stacks: 2 };
    const tick = burnPending(t) / 3, hp = t.hp;
    expect(use('z2_transmutacion', t.pos, { condition: 'burn' }).ok).toBe(true);
    expect(hp - t.hp).toBe(2 * tick + 2);
    expect(t.statuses.burn).toEqual({ turns: 1, stacks: 2, alchemyResidual: true });
  });
  it('Alquimia prohibida valida dos estados distintos y cuenta dos éxitos con una devolución de PA', () => {
    const { s, u, foes, use } = arena('zorro', undefined, [], (h) => {
      h.skillRunes = { z2_transmutacion: { tf: 'r2_z2_fragmento' } };
    });
    const t = foes[0]!, ap = u.ap;
    t.statuses = { burn: { turns: 2, stacks: 1 }, slow: { turns: 2, stacks: 1 } };
    const before = structuredClone(s);
    const burn = { unit: t.id, condition: 'burn' } as const;
    const slow = { unit: t.id, condition: 'slow' } as const;
    expect(use('z2_transmutacion', t.pos, { conditions: [burn, burn] }).ok).toBe(false);
    expect(use('z2_transmutacion', t.pos, { conditions: [burn, { ...slow, unit: foes[1]!.id }] }).ok).toBe(false);
    expect(s).toEqual(before);
    expect(use('z2_transmutacion', t.pos, { conditions: [burn, slow] }).ok).toBe(true);
    expect(t.statuses.burn).toBeUndefined();
    expect(t.statuses.rooted?.turns).toBe(1);
    expect(u.alchemy2?.count).toBe(2);
    expect(u.ap).toBe(ap - 1);
  });
  it('Rastro ralentiza origen y destino y Nueve caminos da un paso libre tras el primer éxito', () => {
    const targets = [p(1, 1), p(2, 2), p(3, 1)];
    const rare = arena('zorro', targets, [], (h) => { h.skillRunes = { z2_paso: { tf: 'r2_z2_onda' } }; });
    const step = rare.use('z2_paso', p(3, 2));
    expect(step.ok && step.events.filter((ev) => ev.t === 'status' && ev.kind === 'slow')).toHaveLength(3);
    const { u, foes, use } = arena('zorro', targets, [], (h) => { h.skillRunes = { z2_paso: { tf: 'r2_z2_estela' } }; });
    expect(use('z2_nueve_caminos', p(1, 3)).ok).toBe(false);
    expect(use('z2_paso', p(3, 2)).ok).toBe(true);
    expect(use('z2_nueve_caminos', p(3, 3)).ok).toBe(false);
    foes[0]!.statuses.vuln = { turns: 1, stacks: 1 };
    expect(use('z2_transmutacion', foes[0]!.pos).ok).toBe(true);
    const ap = u.ap, mp = u.mp;
    expect(use('z2_nueve_caminos', p(2, 2)).ok).toBe(false);
    const move = use('z2_nueve_caminos', p(3, 3));
    expect(move.ok && move.events.some((ev) => ev.t === 'move')).toBe(true);
    expect([u.ap, u.mp]).toEqual([ap, mp]);
    expect(use('z2_nueve_caminos', p(3, 4)).ok).toBe(false);
  });
});
