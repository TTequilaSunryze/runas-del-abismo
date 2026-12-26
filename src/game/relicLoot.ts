/** Ofertas personales, azar separado y validación por identidad. */
import { RELIC_CATALOG, RELIC_LIST, type RelicRarity } from '../core/relicCatalog';
import { pick, rand, seedFrom, type RngBox } from '../core/rng';
import { REDESIGNS, skillsOf } from '../core/classes/redesign';
import { SPELLS } from '../core/classes/spells';
import { tuned } from '../core/upgrades';
import type { HeroSave, RunState } from './run';

export type RelicSource = 'start'|'elite'|'boss'|'event'|'chest';
export interface RelicOffer { source:RelicSource; ids:string[]; nonce:number; exhausted:RelicRarity[] }
export interface RelicProgress { kills:number; runeExtraZone?:number; spellExtraZone?:number; runeRerollZone?:number; relicRerollZone?:number }
export const RELIC_WEIGHTS = { start:[67,30,3], elite:[35,60,5], boss:[0,0,100] } as const;
export const RELIC_OPTIONS = {start:3,elite:3,boss:1} as const;
export const relicPrice=(h:Pick<HeroSave,'relics'|'relicV'>|undefined,base:number):number=>h?.relicV===1&&h.relics.includes('C44')?Math.round(base*.9):base;
export const relicHealing=(h:Pick<HeroSave,'relics'|'relicV'>,base:number):number=>base>0&&h.relicV===1&&h.relics.includes('C24')?base+1:base;
const rarities:RelicRarity[]=['common','rare','legendary'];
export const relicOfferKey=(o:RelicOffer,queued:number)=>[o.source,o.nonce,o.ids.join(','),queued].join(':');
export function relicBox(run:RunState):RngBox {
  run.relicRng ??= (seedFrom('reliquias') ^ (run.seed0??run.rng))>>>0;
  return {get rng(){return run.relicRng!;},set rng(x){run.relicRng=x;}};
}
export function makeRelicOffer(box:RngBox,owned:readonly string[],source:keyof typeof RELIC_WEIGHTS,exclude:readonly string[]=[]):RelicOffer {
  const ids:string[]=[], exhausted:RelicRarity[]=[];
  const w=RELIC_WEIGHTS[source];
  for(let i=0;i<RELIC_OPTIONS[source];i++){
    const n=rand(box)*100, rarity=rarities[n<w[0]?0:n<w[0]+w[1]?1:2]!;
    const pool=RELIC_LIST.filter(r=>r.rarity===rarity&&!owned.includes(r.id)&&!ids.includes(r.id)&&!exclude.includes(r.id));
    if(!pool.length){exhausted.push(rarity);continue;}
    ids.push(pick(box,pool).id);
  }
  return {source,ids,nonce:box.rng,exhausted};
}
/** Reliquias que solo actúan sobre enemigos envenenados o al envenenar. */
const POISON_RELICS=['C38','R33','C41'] as const;
/** ¿Puede el héroe envenenar con lo que tiene ahora? (hechizo o mejora con veneno, o Herida profunda) */
const canPoison=(h:HeroSave):boolean=>h.relics.includes('R11')||[...(REDESIGNS[h.cls]&&h.classV===2?skillsOf(h):[]),...h.routes,...Object.keys(h.ups)].some(id=>{
  const def=SPELLS[id],d=def&&tuned(def,{ups:h.ups[id]});
  return !!d&&[d.status,d.extraStatus].some(st=>st?.kind==='poison');
});
/**
 * RDA-CONT-304: reliquias que este héroe no podría activar hoy en esta expedición, así que no se le ofrecen. Los ids siguen
 * en el catálogo (hay partidas guardadas que las llevan) y vuelven a salir en cuanto se cumple su condición.
 */
export function idleRelics(run:RunState,h:HeroSave):string[] {
  return [...(run.noTreasure===1?['C45']:[]),...(h.classV===2&&!canPoison(h)?POISON_RELICS:[])];
}
export function grantRelic(h:HeroSave,id:string):boolean {
  if(h.relicV!==1||!RELIC_CATALOG[id]||h.relics.includes(id))return false;
  if(id==='L02')relicProgress(h).kills=0;
  h.relics.push(id);return true;
}
/** Fuentes futuras: sólo conceden opciones explícitas, sin inventar probabilidades ni sustituciones. */
export function queueExplicitRelicOffer(run:RunState,h:HeroSave,source:'event'|'chest',candidates:readonly string[]):RelicOffer|null {
  if(h.relicV!==1)return null;
  const ids=[...new Set(candidates)].filter(id=>RELIC_CATALOG[id]&&!h.relics.includes(id));
  if(!ids.length)return null;
  const box=relicBox(run);rand(box);
  const offer={source,ids,nonce:box.rng,exhausted:[]};
  (h.relicOffers??=[]).push(offer);return offer;
}
export function queueRelicOffer(run:RunState,h:HeroSave,source:keyof typeof RELIC_WEIGHTS):RelicOffer {
  const offer=makeRelicOffer(relicBox(run),h.relics,source,idleRelics(run,h));
  if(offer.exhausted.length)(h.relicExhausted??=[]).push(...offer.exhausted);
  if(offer.ids.length)(h.relicOffers??=[]).push(offer);
  return offer;
}
export function relicProgress(h:HeroSave):RelicProgress { return h.relicProgress??={kills:0}; }
export function relicExtra(h:HeroSave,zone:number,kind:'rune'|'spell'):number {
  const p=relicProgress(h), first=kind==='rune'?'C47':'C48', all=kind==='rune'?'R38':'R40';
  const key=kind==='rune'?'runeExtraZone':'spellExtraZone';
  let n=Number(h.relics.includes(all));
  if(h.relics.includes(first)&&p[key]!==zone){p[key]=zone;n++;}
  return n;
}
export function relicAction(run:RunState,h:HeroSave,op:'take'|'reroll',key:string,id?:string):string|null {
  const offer=h.relicOffers?.[0];
  if(!offer||relicOfferKey(offer,h.relicOffers!.length)!==key)return 'La recompensa ha cambiado';
  if(op==='take'){
    if(!id||!offer.ids.includes(id)||!grantRelic(h,id))return 'Reliquia no válida o ya obtenida';
    h.relicOffers!.shift();return null;
  }
  if(op!=='reroll')return 'Acción de reliquia desconocida';
  const p=relicProgress(h);
  if(!h.relics.includes('R39')||p.relicRerollZone===run.zone)return 'Renovación no disponible';
  if(offer.source!=='start'&&offer.source!=='elite')return 'Esta oferta no admite renovación';
  const source=relicBox(run),box={rng:source.rng};
  const refreshed=makeRelicOffer(box,h.relics,offer.source,[...offer.ids,...idleRelics(run,h)]);
  if(!refreshed.ids.length)return 'No hay reliquias disponibles para renovar';
  source.rng=box.rng;
  if(refreshed.exhausted.length)(h.relicExhausted??=[]).push(...refreshed.exhausted);
  h.relicOffers![0]=refreshed;p.relicRerollZone=run.zone;return null;
}
