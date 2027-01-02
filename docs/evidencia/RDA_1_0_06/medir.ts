import { newRun, buildFight, zoneOpts } from '../../../src/game/run';
import { makeEnemy } from '../../../src/content/enemies';
import { createCombat, current, endTurn } from '../../../src/core/combat/engine';
import { runAiTurn } from '../../../src/core/combat/ai';

const run = (n: number) => newRun('MED', 77, Array.from({length:n}, (_,i)=>({owner:'p'+i, name:'P', cls:'arquero' as const, routes:['base']})));
for (const n of [1,2,3,4]) {
  const values = [];
  for (const zone of [0,1,2,3]) for (const pick of [0,1]) {
    const r = run(n);
    r.zone = zone; r.kind = 'boss'; r.zoneFight = 5; r.bossPick[zone] = pick;
    const f = buildFight(r);
    const enemies = [...f.units,...(f.waves??[]).flatMap(w=>w.units)].filter(u=>u.team==='enemy');
    const boss = enemies.find(u=>u.ai==='boss')!;
    values.push(boss.kind+' '+boss.maxHp+'/'+enemies.reduce((a,e)=>a+e.maxHp,0));
  }
  console.log(n,values.join(' '));
}
// Blanco inmóvil sin armadura. Incluye la quemadura y el terreno al pasar turno.
for (const id of ['arquero','piromante','tirador','forjador']) {
  let total=0, turns=0;
  for(let seed=1;seed<=60;seed++){
    const hero=buildFight(run(1)).units.find(u=>u.owner==='p0')!;
    hero.maxHp=hero.hp=10000; hero.armor=0; hero.pos={x:1,y:3};
    const foe=makeEnemy(id,{x:3+seed%5,y:3},0,1,zoneOpts(id==='arquero'?0:2,0,1,id));
    const s=createCombat({seed,w:10,h:7,obstacles:[],units:[hero,foe]}).state;
    for(let i=0;i<20;i++) {
      const u=current(s)!;
      if(u.ai){runAiTurn(s); turns++;} else endTurn(s,u.id);
    }
    total+=10000-s.units.find(u=>u.owner==='p0')!.hp;
  }
  console.log(id, turns,(total/turns).toFixed(2));
}
