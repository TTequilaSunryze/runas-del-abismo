/** ART.SPELL.01/02 — previsualización efectiva mediante los mismos caminos de la partida. */
import { SPELLS, type SpellDef } from '../core/classes/spells';
import { spellOf } from '../core/combat/engine';
import { UPGRADES, MAX_SPELL_UPS } from '../core/upgrades';
import { BOON_MODS } from '../core/boonmods';
import { applyLearnedSpell, applySpellUpgrade, heroSpec, upCount, type HeroSave, type BossOption } from '../game/run';
import { KIND_NAME, spellEffects, spellKind, spellRows } from './spellicons';
import { spellMasterData } from './spellMasterCard';
import { iconUrl } from './gameicons';
import type { MasterCardData } from './masterCard';

const effective=(h:HeroSave,id:string)=>spellOf(heroSpec(h),id)??SPELLS[id]!;
/** Proporción que usa el motor fuera del objetivo central (no se modifica la resolución). */
const areaFraction=(d:SpellDef)=>d.range[1]===0||d.line||d.cone||d.special==='singularity'?1:(d.areaPct??(d.fullArea?1:.5));
function accurateDamage(value:string,d:SpellDef){
  return value.replace('50% al resto del área',`${Math.round(areaFraction(d)*100)}% al resto del área`)
    .replace(/×(\d+) \(ida y vuelta\)/,(_,n)=>`· ${n} pasadas (desde la segunda, al 50%)`);
}
export function spellRewardRows(d:SpellDef){return spellRows(d).flatMap(([label,value]):[string,string][]=>{
  if(label==='Zona'&&d.special&&d.target==='cell'&&!d.summon&&!d.teleport&&!d.snare)return [];
  if(label==='Recarga')return [[label,d.cd?`${d.cd+1} turnos`:'Ninguna']];
  return [[label==='Daño'&&d.special==='p2shot'?'Daño con bala':label,label==='Daño'?accurateDamage(value,d):value]];
});}
function effects(d:SpellDef){return [...spellEffects(d),...(d.selfBuff2?.kind==='empower'?[`Ganas +${d.selfBuff2.stacks??1} de daño durante ${d.selfBuff2.turns} t.`]:[])];}
/** Copia aislada y aplicación de la acción real: no consume una oferta ni avanza azar. */
export function upgradePreview(h:HeroSave,spell:string,up:string){
  const before=effective(h,spell),copy=structuredClone(h);applySpellUpgrade(copy,spell,up);const after=effective(copy,spell);
  const previous=new Map(spellRewardRows(before)),next=new Map(spellRewardRows(after));
  const comparison=[...new Set([...previous.keys(),...next.keys()])].filter(label=>previous.get(label)!==next.get(label)).map(label=>({label,before:previous.get(label)??'No tenía',after:next.get(label)??'Ya no tiene'}));
  const oldEffects=effects(before),newEffects=effects(after);
  const removed=oldEffects.filter(e=>!newEffects.includes(e)),added=newEffects.filter(e=>!oldEffects.includes(e));
  if(removed.length||added.length)comparison.push({label:'Efectos',before:removed.join(' · ')||'Sin efecto adicional',after:added.join(' · ')||'Sin efecto adicional'});
  return {before,after,comparison};
}
function detail(d:SpellDef){return [...spellRewardRows(d).map(([label,value])=>`${label}: ${value}`),...effects(d),d.text];}

export function spellRewardData(h:HeroSave,option:BossOption,index:number):MasterCardData{
  if(option.kind==='gold'||option.kind==='heal'){
    const gold=option.kind==='gold';return {id:`fallback-${index}`,variant:'spell',presentation:'ornamental',name:gold?'Oro':'Curación',category:'Recompensa alternativa',art:iconUrl(gold?'oro':'curacion'),description:gold?`Recibes ${option.amount} de oro.`:'Recuperas el 50% de tu vida máxima.',actionLabel:'Elegir'};
  }
  if(option.kind==='up'){
    const {before,after,comparison}=upgradePreview(h,option.spell,option.up),upgrade=UPGRADES[option.up]??BOON_MODS[option.up];
    const data=spellMasterData(after,{role:'Mejora',sockets:null});
    const additional=[...(option.more==='max'?['Mejoras aleatorias adicionales hasta el máximo compatible.']:option.more?[`Hasta ${option.more} mejoras aleatorias adicionales.`]:[]),...(option.chain?[`Después elegirás ${option.chain.count} mejora(s) adicional(es) en otros hechizos.`]:[]),...(option.rune?['Incluye una recompensa rúnica asociada.']:[])];
    const benefit=option.up==='pot'?[['daño',before.dmg?.[0],after.dmg?.[0]],['curación',before.heal,after.heal],['escudo',before.shield,after.shield],['daño del cepo',before.snare?.dmg,after.snare?.dmg]].flatMap(([label,a,b])=>typeof a==='number'&&typeof b==='number'&&a!==b?[`${b-a>0?'+':''}${b-a} de ${label}`]:[]).join(' · '):'';
    return {...data,presentation:'ornamental',category:'Mejora de hechizo',upgradeName:upgrade?.name??option.up,
      description:benefit||upgrade?.text||'',metrics:undefined,stats:undefined,conditions:[...(comparison.length?[]:['Sin diferencias en la resolución efectiva actual.']),...additional],detail:undefined,comparison,
      progressTrack:{current:upCount(h,option.spell),total:MAX_SPELL_UPS},actionLabel:'Mejorar',
      fullDetails:[upgrade?.text??'','Estado actual',...detail(before),'Estado mejorado (mejora conocida, sin sortear las adicionales)',...detail(after)]};
  }
  const copy=structuredClone(h);applyLearnedSpell(copy,option.id);const d=effective(copy,option.id),data=spellMasterData(d,{role:'Avanzado',sockets:null});
  const type=data.category.split(' · ').at(-1)??KIND_NAME[spellKind(d)];
  const conditions=[...(d.cd?[`Recarga: ${d.cd+1} turnos`]:[]),...(d.perTurn?[`Usos: ${d.perTurn} por turno`]:[]),...(d.los&&d.range[1]>1?['Necesita línea de visión']:[]),...(d.straight?['En línea recta']:[]),...(d.range[0]>=2?['No a objetivos adyacentes']:[]),...(d.range[1]===0?['Desde tu casilla']:[]),...(option.lv?[`Hasta ${option.lv} mejoras aleatorias al aprender.`]:[]),...(option.swap?['Requiere sustituir una habilidad aprendida.']:[]),...(option.keepLv?['Conserva las mejoras del hechizo sustituido mediante nuevas mejoras aleatorias.']:[])];
  return {...data,presentation:'ornamental',category:'Hechizo avanzado',abilityType:type,conditions,metrics:data.metrics?.filter(m=>m.key!=='range'||d.range[1]>0).map(m=>m.key==='damage'&&m.detail?{...m,detail:accurateDamage(m.detail,d)}:m),detail:undefined,actionLabel:'Aprender',fullDetails:detail(d)};
}
